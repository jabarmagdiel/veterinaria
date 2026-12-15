<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Appointment;
use App\Models\Branch;
use App\Models\CashMovement;
use App\Models\CashRegister;
use App\Models\Category;
use App\Models\Client;
use App\Models\Consultation;
use App\Models\ConsultationItem;
use App\Models\InventoryMovement;
use App\Models\Pet;
use App\Models\Product;
use App\Models\PurchaseEntry;
use App\Models\Role;
use App\Models\Sale;
use App\Models\SaleItem;
use App\Models\Setting;
use App\Models\StockTransfer;
use App\Models\Supplier;
use App\Models\User;
use App\Models\Warehouse;
use App\Models\WarehouseStock;
use App\Services\InventoryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use InvalidArgumentException;

class VeterinaryErpController extends Controller
{
    public function __construct(private readonly InventoryService $inventoryService)
    {
    }

    private function resolveUser(Request $request): ?User
    {
        $token = $request->bearerToken();
        if ($token) {
            $user = User::where('api_token', $token)->first();
            if ($user) {
                return $user;
            }
        }
        return User::first();
    }

    private function resolveBranchId(Request $request): ?int
    {
        $branchId = $request->header('X-Branch-Id') ?? $request->query('branch_id');
        if ($branchId && $branchId !== 'all') {
            return (int) $branchId;
        }
        return null;
    }

    // =========================================================================
    // 1. AUTENTICACIÓN & CONTEXTO MULTI-SUCURSAL
    // =========================================================================
    public function login(Request $request): JsonResponse
    {
        $request->validate([
            'email' => 'required|email',
            'password' => 'required|string',
        ]);

        $user = User::with(['branches.warehouses', 'defaultBranch'])->where('email', $request->email)->first();

        if (!$user || !Hash::check($request->password, $user->password)) {
            return response()->json(['message' => 'Credenciales incorrectas'], 401);
        }

        if (!$user->is_active) {
            return response()->json(['message' => 'Usuario deshabilitado'], 403);
        }

        if (!$user->api_token) {
            $user->api_token = Str::random(60);
            $user->save();
        }

        $accessibleBranches = $user->role === 'super_admin'
            ? Branch::with('warehouses')->where('is_active', true)->get()
            : $user->branches()->with('warehouses')->where('is_active', true)->get();

        return response()->json([
            'token' => $user->api_token,
            'user' => $user,
            'branches' => $accessibleBranches,
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        $user = $this->resolveUser($request);
        if (!$user) {
            return response()->json(['message' => 'No autenticado'], 401);
        }
        $user->load(['branches.warehouses', 'defaultBranch']);
        $accessibleBranches = $user->role === 'super_admin'
            ? Branch::with('warehouses')->where('is_active', true)->get()
            : $user->branches()->with('warehouses')->where('is_active', true)->get();

        return response()->json([
            'user' => $user,
            'branches' => $accessibleBranches,
        ]);
    }

    // =========================================================================
    // 2. DASHBOARD & REPORTES GERENCIALES
    // =========================================================================
    public function dashboard(Request $request): JsonResponse
    {
        $branchId = $this->resolveBranchId($request);

        $salesQuery = Sale::where('status', 'completed');
        $purchasesQuery = PurchaseEntry::query();
        $appointmentsQuery = Appointment::with(['pet', 'client', 'branch', 'veterinarian']);
        $consultationsQuery = Consultation::query();

        if ($branchId) {
            $salesQuery->where('branch_id', $branchId);
            $purchasesQuery->where('branch_id', $branchId);
            $appointmentsQuery->where('branch_id', $branchId);
            $consultationsQuery->where('branch_id', $branchId);
        }

        $totalSales = (float) (clone $salesQuery)->sum('total');
        $totalCost = (float) (clone $salesQuery)->sum('total_cost');
        $grossProfit = round($totalSales - $totalCost, 2);
        $totalPurchases = (float) (clone $purchasesQuery)->sum('total_amount');

        // Valorización del inventario a costo de compra y precio de venta
        $stocksQuery = WarehouseStock::with(['product', 'warehouse', 'lot'])->where('quantity', '>', 0);
        if ($branchId) {
            $warehouseIds = Warehouse::where('branch_id', $branchId)->pluck('id');
            $stocksQuery->whereIn('warehouse_id', $warehouseIds);
        }
        $activeStocks = $stocksQuery->get();

        $inventoryCostValue = 0;
        $inventorySaleValue = 0;
        foreach ($activeStocks as $st) {
            if ($st->product) {
                $cost = $st->product->average_cost > 0 ? $st->product->average_cost : $st->product->purchase_price;
                $inventoryCostValue += $st->quantity * $cost;
                $inventorySaleValue += $st->quantity * $st->product->sale_price;
            }
        }

        // Productos con bajo stock
        $products = Product::with(['stocks' => function ($q) use ($branchId) {
            if ($branchId) {
                $warehouseIds = Warehouse::where('branch_id', $branchId)->pluck('id');
                $q->whereIn('warehouse_id', $warehouseIds);
            }
        }])->where('type', 'product')->where('is_active', true)->get();

        $lowStockProducts = [];
        foreach ($products as $prod) {
            $qty = (float) $prod->stocks->sum('quantity');
            if ($qty <= $prod->min_stock) {
                $lowStockProducts[] = [
                    'id' => $prod->id,
                    'sku' => $prod->sku,
                    'name' => $prod->name,
                    'current_stock' => $qty,
                    'min_stock' => $prod->min_stock,
                    'purchase_price' => $prod->purchase_price,
                    'sale_price' => $prod->sale_price,
                ];
            }
        }

        // Lotes próximos a vencer (90 días)
        $expiringLots = WarehouseStock::with(['product', 'warehouse.branch', 'lot'])
            ->where('quantity', '>', 0)
            ->whereHas('lot', function ($q) {
                $q->whereNotNull('expiration_date')
                  ->where('expiration_date', '<=', now()->addDays(90)->toDateString());
            })
            ->when($branchId, function ($q) use ($branchId) {
                $warehouseIds = Warehouse::where('branch_id', $branchId)->pluck('id');
                $q->whereIn('warehouse_id', $warehouseIds);
            })
            ->get();

        // Resumen por sucursal
        $branchSummary = Branch::with('warehouses')->get()->map(function (Branch $branch) {
            $sales = (float) Sale::where('branch_id', $branch->id)->where('status', 'completed')->sum('total');
            $cost = (float) Sale::where('branch_id', $branch->id)->where('status', 'completed')->sum('total_cost');
            $whIds = $branch->warehouses->pluck('id');
            $stockItems = (float) WarehouseStock::whereIn('warehouse_id', $whIds)->sum('quantity');
            return [
                'id' => $branch->id,
                'code' => $branch->code,
                'name' => $branch->name,
                'city' => $branch->city,
                'warehouses_count' => $branch->warehouses->count(),
                'total_sales' => round($sales, 2),
                'gross_profit' => round($sales - $cost, 2),
                'total_stock_units' => round($stockItems, 2),
            ];
        });

        return response()->json([
            'kpis' => [
                'total_sales_bs' => round($totalSales, 2),
                'gross_profit_bs' => $grossProfit,
                'total_purchases_bs' => round($totalPurchases, 2),
                'inventory_cost_value_bs' => round($inventoryCostValue, 2),
                'inventory_sale_value_bs' => round($inventorySaleValue, 2),
                'branches_count' => Branch::where('is_active', true)->count(),
                'warehouses_count' => Warehouse::where('is_active', true)->count(),
                'clients_count' => Client::count(),
                'pets_count' => Pet::count(),
                'consultations_count' => (clone $consultationsQuery)->count(),
            ],
            'branch_summary' => $branchSummary,
            'low_stock_products' => $lowStockProducts,
            'expiring_lots' => $expiringLots,
            'upcoming_appointments' => $appointmentsQuery->orderBy('scheduled_at', 'asc')->limit(8)->get(),
            'recent_sales' => $salesQuery->with(['branch', 'client', 'items.product'])->orderBy('id', 'desc')->limit(6)->get(),
        ]);
    }

    // =========================================================================
    // 3. SUCURSALES, ALMACENES Y GESTIÓN DE USUARIOS
    // =========================================================================
    public function branches(): JsonResponse
    {
        $branches = Branch::with(['warehouses', 'users:id,name,email,role'])->orderBy('is_main', 'desc')->orderBy('id')->get();
        return response()->json($branches);
    }

    public function storeBranch(Request $request): JsonResponse
    {
        $data = $request->validate([
            'code' => 'required|string|max:20|unique:branches,code',
            'name' => 'required|string|max:255',
            'nit' => 'nullable|string|max:30',
            'city' => 'required|string|max:80',
            'address' => 'nullable|string|max:255',
            'phone' => 'nullable|string|max:50',
            'manager_name' => 'nullable|string|max:120',
            'is_main' => 'boolean',
            'create_default_warehouse' => 'boolean',
            'default_warehouse_name' => 'nullable|string|max:255',
        ]);

        return DB::transaction(function () use ($data) {
            $branch = Branch::create([
                'code' => strtoupper($data['code']),
                'name' => $data['name'],
                'nit' => $data['nit'] ?? null,
                'city' => $data['city'],
                'address' => $data['address'] ?? null,
                'phone' => $data['phone'] ?? null,
                'manager_name' => $data['manager_name'] ?? null,
                'is_main' => $data['is_main'] ?? false,
                'is_active' => true,
            ]);

            if ($data['create_default_warehouse'] ?? true) {
                Warehouse::create([
                    'branch_id' => $branch->id,
                    'code' => 'ALM-' . $branch->code,
                    'name' => $data['default_warehouse_name'] ?? ('Almacén ' . $branch->name),
                    'type' => ($data['is_main'] ?? false) ? 'central' : 'farmacia',
                    'description' => 'Almacén principal de ' . $branch->name,
                    'is_central' => $data['is_main'] ?? false,
                    'is_active' => true,
                ]);
            }

            // Asignar automáticamente al Super Admin
            $admins = User::where('role', 'super_admin')->get();
            foreach ($admins as $admin) {
                $branch->users()->syncWithoutDetaching([$admin->id => ['branch_role' => 'super_admin']]);
            }

            return response()->json($branch->load(['warehouses', 'users']), 201);
        });
    }

    public function updateBranch(Request $request, Branch $branch): JsonResponse
    {
        $data = $request->validate([
            'name' => 'required|string|max:255',
            'nit' => 'nullable|string|max:30',
            'city' => 'required|string|max:80',
            'address' => 'nullable|string|max:255',
            'phone' => 'nullable|string|max:50',
            'manager_name' => 'nullable|string|max:120',
            'is_main' => 'boolean',
            'is_active' => 'boolean',
        ]);
        $branch->update($data);
        return response()->json($branch->load(['warehouses', 'users']));
    }

    public function warehouses(Request $request): JsonResponse
    {
        $branchId = $this->resolveBranchId($request);
        $query = Warehouse::with('branch')->withSum('stocks as total_units', 'quantity');
        if ($branchId && $request->boolean('only_branch')) {
            $query->where('branch_id', $branchId);
        }
        return response()->json($query->orderBy('is_central', 'desc')->orderBy('id')->get());
    }

    public function storeWarehouse(Request $request): JsonResponse
    {
        $data = $request->validate([
            'branch_id' => 'required|exists:branches,id',
            'code' => 'required|string|max:25|unique:warehouses,code',
            'name' => 'required|string|max:255',
            'type' => 'required|string|in:central,farmacia,consultorio,deposito',
            'description' => 'nullable|string|max:255',
            'is_central' => 'boolean',
        ]);

        $warehouse = Warehouse::create([
            'branch_id' => $data['branch_id'],
            'code' => strtoupper($data['code']),
            'name' => $data['name'],
            'image' => $data['image'] ?? null,
            'type' => $data['type'],
            'description' => $data['description'] ?? null,
            'is_central' => $data['is_central'] ?? ($data['type'] === 'central'),
            'is_active' => true,
        ]);

        return response()->json($warehouse->load('branch'), 201);
    }

    public function updateWarehouse(Request $request, Warehouse $warehouse): JsonResponse
    {
        $data = $request->validate([
            'branch_id' => 'required|exists:branches,id',
            'name' => 'required|string|max:255',
            'type' => 'required|string|in:central,farmacia,consultorio,deposito',
            'description' => 'nullable|string|max:255',
            'is_central' => 'boolean',
            'is_active' => 'boolean',
        ]);

        $warehouse->update([
            'branch_id' => $data['branch_id'],
            'name' => $data['name'],
            'type' => $data['type'],
            'description' => $data['description'] ?? null,
            'is_central' => $data['is_central'] ?? ($data['type'] === 'central'),
            'is_active' => $data['is_active'] ?? true,
        ]);

        return response()->json($warehouse->load('branch'));
    }

    public function users(): JsonResponse
    {
        $users = User::with(['branches', 'defaultBranch'])->orderBy('id')->get();
        return response()->json($users);
    }

    public function storeUser(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|unique:users,email',
            'password' => 'required|string|min:6',
            'role' => 'required|string|in:super_admin,gerente_sucursal,veterinario,almacenero,cajero,peluquero',
            'phone' => 'nullable|string|max:40',
            'ci_nit' => 'nullable|string|max:30',
            'default_branch_id' => 'required|exists:branches,id',
            'branch_ids' => 'required|array|min:1',
            'branch_ids.*' => 'exists:branches,id',
        ]);

        return DB::transaction(function () use ($data) {
            $user = User::create([
                'name' => $data['name'],
                'email' => $data['email'],
                'password' => Hash::make($data['password']),
                'role' => $data['role'],
                'phone' => $data['phone'] ?? null,
                'ci_nit' => $data['ci_nit'] ?? null,
                'default_branch_id' => $data['default_branch_id'],
                'is_active' => true,
                'api_token' => Str::random(60),
            ]);

            $syncData = [];
            foreach ($data['branch_ids'] as $bId) {
                $syncData[$bId] = ['branch_role' => $data['role']];
            }
            $user->branches()->sync($syncData);

            return response()->json($user->load(['branches', 'defaultBranch']), 201);
        });
    }

    public function updateUser(Request $request, User $user): JsonResponse
    {
        $data = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|unique:users,email,' . $user->id,
            'role' => 'required|string|in:super_admin,gerente_sucursal,veterinario,almacenero,cajero,peluquero',
            'phone' => 'nullable|string|max:40',
            'ci_nit' => 'nullable|string|max:30',
            'default_branch_id' => 'required|exists:branches,id',
            'branch_ids' => 'required|array|min:1',
            'branch_ids.*' => 'exists:branches,id',
            'is_active' => 'boolean',
            'password' => 'nullable|string|min:6',
        ]);

        return DB::transaction(function () use ($data, $user) {
            $updateFields = [
                'name' => $data['name'],
                'email' => $data['email'],
                'role' => $data['role'],
                'phone' => $data['phone'] ?? null,
                'ci_nit' => $data['ci_nit'] ?? null,
                'default_branch_id' => $data['default_branch_id'],
                'is_active' => $data['is_active'] ?? $user->is_active,
            ];

            if (!empty($data['password'])) {
                $updateFields['password'] = Hash::make($data['password']);
            }

            $user->update($updateFields);

            $syncData = [];
            foreach ($data['branch_ids'] as $bId) {
                $syncData[$bId] = ['branch_role' => $data['role']];
            }
            $user->branches()->sync($syncData);

            return response()->json($user->load(['branches', 'defaultBranch']));
        });
    }

    // =========================================================================
    // 4. CATÁLOGO DE PRODUCTOS Y SERVICIOS (PRECIO COMPRA + PRECIO VENTA ÚNICO)
    // =========================================================================
    public function categories(): JsonResponse
    {
        return response()->json(Category::withCount('products')->orderBy('name')->get());
    }

    public function storeCategory(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => 'required|string|max:120',
            'type' => 'required|in:product,service',
            'description' => 'nullable|string|max:255',
        ]);

        $category = Category::create($data);
        return response()->json($category, 201);
    }

    public function products(Request $request): JsonResponse
    {
        $branchId = $this->resolveBranchId($request);
        $products = Product::with(['category', 'stocks.warehouse.branch', 'stocks.lot'])
            ->orderBy('name')
            ->get()
            ->map(function (Product $p) use ($branchId) {
                $globalStock = (float) $p->stocks->sum('quantity');
                $branchStock = $branchId
                    ? (float) $p->stocks->filter(fn ($s) => $s->warehouse && $s->warehouse->branch_id === $branchId)->sum('quantity')
                    : $globalStock;

                $cost = $p->average_cost > 0 ? $p->average_cost : $p->purchase_price;
                $marginPercent = $p->sale_price > 0 && $cost > 0
                    ? round((($p->sale_price - $cost) / $p->sale_price) * 100, 1)
                    : 100.0;

                return [
                    'id' => $p->id,
                    'category_id' => $p->category_id,
                    'category' => $p->category,
                    'sku' => $p->sku,
                    'barcode' => $p->barcode,
                    'name' => $p->name,
                    'image' => $p->image,
                    'type' => $p->type,
                    'brand' => $p->brand,
                    'active_ingredient' => $p->active_ingredient,
                    'unit' => $p->unit,
                    'purchase_price' => $p->purchase_price,
                    'average_cost' => $p->average_cost,
                    'sale_price' => $p->sale_price,
                    'margin_percent' => $marginPercent,
                    'min_stock' => $p->min_stock,
                    'track_lot' => $p->track_lot,
                    'requires_prescription' => $p->requires_prescription,
                    'is_active' => $p->is_active,
                    'global_stock' => $globalStock,
                    'branch_stock' => $branchStock,
                    'stocks' => $p->stocks->where('quantity', '>', 0)->values(),
                ];
            });

        return response()->json($products);
    }

    public function storeProduct(Request $request): JsonResponse
    {
        $data = $request->validate([
            'category_id' => 'nullable|exists:categories,id',
            'sku' => 'required|string|max:40|unique:products,sku',
            'barcode' => 'nullable|string|max:60',
            'name' => 'required|string|max:255',
            'image' => 'nullable|string',
            'type' => 'required|in:product,service',
            'brand' => 'nullable|string|max:120',
            'active_ingredient' => 'nullable|string|max:180',
            'unit' => 'required|string|max:30',
            'purchase_price' => 'required|numeric|min:0',
            'sale_price' => 'required|numeric|min:0',
            'min_stock' => 'nullable|integer|min:0',
            'track_lot' => 'boolean',
            'requires_prescription' => 'boolean',
        ]);

        $product = Product::create([
            'category_id' => $data['category_id'] ?? null,
            'sku' => strtoupper($data['sku']),
            'barcode' => $data['barcode'] ?? null,
            'name' => $data['name'],
            'image' => $data['image'] ?? null,
            'type' => $data['type'],
            'brand' => $data['brand'] ?? null,
            'active_ingredient' => $data['active_ingredient'] ?? null,
            'unit' => $data['unit'],
            'purchase_price' => $data['purchase_price'],
            'average_cost' => $data['purchase_price'],
            'sale_price' => $data['sale_price'],
            'min_stock' => $data['min_stock'] ?? 5,
            'track_lot' => $data['type'] === 'product' ? ($data['track_lot'] ?? true) : false,
            'requires_prescription' => $data['requires_prescription'] ?? false,
            'is_active' => true,
        ]);

        return response()->json($product->load('category'), 201);
    }

    public function updateProduct(Request $request, Product $product): JsonResponse
    {
        $data = $request->validate([
            'category_id' => 'nullable|exists:categories,id',
            'name' => 'required|string|max:255',
            'image' => 'nullable|string',
            'barcode' => 'nullable|string|max:60',
            'brand' => 'nullable|string|max:120',
            'active_ingredient' => 'nullable|string|max:180',
            'unit' => 'required|string|max:30',
            'purchase_price' => 'required|numeric|min:0',
            'sale_price' => 'required|numeric|min:0',
            'min_stock' => 'nullable|integer|min:0',
            'track_lot' => 'boolean',
            'is_active' => 'boolean',
        ]);

        $product->update($data);
        return response()->json($product->load('category'));
    }

    public function destroyProduct(Product $product): JsonResponse
    {
        $product->update(['is_active' => false]);
        return response()->json(['message' => 'Producto o arancel dado de baja']);
    }

    // =========================================================================
    // 5. PROVEEDORES Y REGISTRO DE ENTRADAS DE PROVEEDOR
    // =========================================================================
    public function suppliers(): JsonResponse
    {
        $suppliers = Supplier::withCount('purchaseEntries')
            ->withSum('purchaseEntries as total_purchased_bs', 'total_amount')
            ->orderBy('name')
            ->get();
        return response()->json($suppliers);
    }

    public function storeSupplier(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => 'required|string|max:255',
            'business_name' => 'nullable|string|max:255',
            'nit' => 'nullable|string|max:30',
            'contact_name' => 'nullable|string|max:120',
            'phone' => 'nullable|string|max:50',
            'email' => 'nullable|email|max:150',
            'city' => 'required|string|max:80',
            'address' => 'nullable|string|max:255',
            'credit_days' => 'nullable|integer|min:0',
        ]);

        $supplier = Supplier::create($data);
        return response()->json($supplier, 201);
    }

    public function purchaseEntries(Request $request): JsonResponse
    {
        $branchId = $this->resolveBranchId($request);
        $query = PurchaseEntry::with(['supplier', 'warehouse.branch', 'items.product', 'user'])
            ->orderBy('id', 'desc');

        if ($branchId && $request->boolean('only_branch')) {
            $query->where('branch_id', $branchId);
        }

        return response()->json($query->get());
    }

    public function storePurchaseEntry(Request $request): JsonResponse
    {
        $data = $request->validate([
            'supplier_id' => 'required|exists:suppliers,id',
            'warehouse_id' => 'required|exists:warehouses,id',
            'invoice_number' => 'nullable|string|max:50',
            'entry_date' => 'required|date',
            'payment_method' => 'required|string|in:Contado,Crédito,Transferencia,QR Simple',
            'notes' => 'nullable|string',
            'items' => 'required|array|min:1',
            'items.*.product_id' => 'required|exists:products,id',
            'items.*.quantity' => 'required|numeric|min:0.01',
            'items.*.bonus_quantity' => 'nullable|numeric|min:0',
            'items.*.unit_purchase_price' => 'required|numeric|min:0',
            'items.*.new_sale_price' => 'nullable|numeric|min:0',
            'items.*.lot_number' => 'nullable|string|max:60',
            'items.*.expiration_date' => 'nullable|date',
        ]);

        $user = $this->resolveUser($request);
        $entry = $this->inventoryService->registerPurchaseEntry($data, $user?->id);

        return response()->json($entry, 201);
    }

    // =========================================================================
    // 6. INVENTARIO POR ALMACÉN, KARDEX, AJUSTES Y TRANSFERENCIAS
    // =========================================================================
    public function warehouseStocks(Request $request): JsonResponse
    {
        $branchId = $this->resolveBranchId($request);
        $warehouseId = $request->query('warehouse_id');

        $query = WarehouseStock::with(['warehouse.branch', 'product.category', 'lot'])
            ->where('quantity', '>', 0);

        if ($warehouseId) {
            $query->where('warehouse_id', (int) $warehouseId);
        } elseif ($branchId) {
            $warehouseIds = Warehouse::where('branch_id', $branchId)->pluck('id');
            $query->whereIn('warehouse_id', $warehouseIds);
        }

        return response()->json($query->orderBy('warehouse_id')->get());
    }

    public function kardex(Request $request): JsonResponse
    {
        $branchId = $this->resolveBranchId($request);
        $warehouseId = $request->query('warehouse_id');
        $productId = $request->query('product_id');

        $query = InventoryMovement::with(['warehouse.branch', 'product', 'lot', 'user'])
            ->orderBy('id', 'desc')
            ->limit(150);

        if ($warehouseId) {
            $query->where('warehouse_id', (int) $warehouseId);
        } elseif ($branchId) {
            $warehouseIds = Warehouse::where('branch_id', $branchId)->pluck('id');
            $query->whereIn('warehouse_id', $warehouseIds);
        }

        if ($productId) {
            $query->where('product_id', (int) $productId);
        }

        return response()->json($query->get());
    }

    public function stockTransfers(): JsonResponse
    {
        $transfers = StockTransfer::with(['fromWarehouse.branch', 'toWarehouse.branch', 'items.product', 'items.lot', 'user'])
            ->orderBy('id', 'desc')
            ->get();
        return response()->json($transfers);
    }

    public function storeStockTransfer(Request $request): JsonResponse
    {
        $data = $request->validate([
            'from_warehouse_id' => 'required|exists:warehouses,id',
            'to_warehouse_id' => 'required|exists:warehouses,id|different:from_warehouse_id',
            'transfer_date' => 'required|date',
            'notes' => 'nullable|string',
            'items' => 'required|array|min:1',
            'items.*.product_id' => 'required|exists:products,id',
            'items.*.quantity' => 'required|numeric|min:0.01',
            'items.*.product_lot_id' => 'nullable|exists:product_lots,id',
        ]);

        try {
            $user = $this->resolveUser($request);
            $transfer = $this->inventoryService->transferBetweenWarehouses($data, $user?->id);
            return response()->json($transfer, 201);
        } catch (InvalidArgumentException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }
    }

    public function adjustStock(Request $request): JsonResponse
    {
        $data = $request->validate([
            'warehouse_id' => 'required|exists:warehouses,id',
            'product_id' => 'required|exists:products,id',
            'type' => 'required|in:adjustment_in,adjustment_out',
            'quantity' => 'required|numeric|min:0.01',
            'notes' => 'required|string|max:255',
        ]);

        try {
            $user = $this->resolveUser($request);
            $product = Product::findOrFail($data['product_id']);
            $ref = 'AJU-' . now()->format('His');

            if ($data['type'] === 'adjustment_in') {
                $this->inventoryService->addStock(
                    (int) $data['warehouse_id'],
                    $product->id,
                    null,
                    (float) $data['quantity'],
                    (float) ($product->average_cost ?: $product->purchase_price),
                    'adjustment_in',
                    $ref,
                    $data['notes'],
                    $user?->id
                );
            } else {
                $this->inventoryService->deductStock(
                    (int) $data['warehouse_id'],
                    $product->id,
                    (float) $data['quantity'],
                    'adjustment_out',
                    $ref,
                    $data['notes'],
                    null,
                    $user?->id
                );
            }

            return response()->json(['message' => 'Ajuste de inventario registrado correctamente']);
        } catch (InvalidArgumentException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }
    }

    // =========================================================================
    // 7. CLIENTES (PROPIETARIOS), MASCOTAS Y AGENDA DE CITAS
    // =========================================================================
    public function clients(): JsonResponse
    {
        return response()->json(
            Client::with(['pets', 'registeredBranch'])->orderBy('id', 'desc')->get()
        );
    }

    public function storeClient(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => 'required|string|max:255',
            'ci_nit' => 'nullable|string|max:30',
            'business_name' => 'nullable|string|max:255',
            'phone' => 'nullable|string|max:50',
            'email' => 'nullable|email|max:150',
            'address' => 'nullable|string|max:255',
            'city' => 'nullable|string|max:80',
            'notes' => 'nullable|string',
        ]);

        $branchId = $this->resolveBranchId($request) ?? Branch::first()?->id;
        $client = Client::create(array_merge($data, [
            'registered_branch_id' => $branchId,
            'city' => $data['city'] ?? 'Santa Cruz',
        ]));

        return response()->json($client->load('pets'), 201);
    }

    public function pets(): JsonResponse
    {
        return response()->json(
            Pet::with(['client', 'consultations.veterinarian', 'consultations.branch', 'consultations.items.product'])
                ->orderBy('id', 'desc')
                ->get()
        );
    }

    public function storePet(Request $request): JsonResponse
    {
        $data = $request->validate([
            'client_id' => 'required|exists:clients,id',
            'name' => 'required|string|max:120',
            'species' => 'required|string|max:40',
            'breed' => 'nullable|string|max:80',
            'sex' => 'required|string|in:Macho,Hembra',
            'birth_date' => 'nullable|date',
            'weight_kg' => 'nullable|numeric|min:0',
            'color' => 'nullable|string|max:60',
            'microchip' => 'nullable|string|max:60',
            'is_sterilized' => 'boolean',
            'allergies' => 'nullable|string',
        ]);

        $code = 'PAC-' . str_pad((string) (Pet::count() + 1), 4, '0', STR_PAD_LEFT);
        $pet = Pet::create(array_merge($data, ['code' => $code, 'status' => 'activo']));

        return response()->json($pet->load('client'), 201);
    }

    public function appointments(Request $request): JsonResponse
    {
        $branchId = $this->resolveBranchId($request);
        $query = Appointment::with(['branch', 'client', 'pet', 'veterinarian'])->orderBy('scheduled_at', 'asc');
        if ($branchId) {
            $query->where('branch_id', $branchId);
        }
        return response()->json($query->get());
    }

    public function storeAppointment(Request $request): JsonResponse
    {
        $data = $request->validate([
            'branch_id' => 'required|exists:branches,id',
            'client_id' => 'required|exists:clients,id',
            'pet_id' => 'required|exists:pets,id',
            'veterinarian_id' => 'nullable|exists:users,id',
            'scheduled_at' => 'required|date',
            'duration_minutes' => 'nullable|integer|min:10',
            'type' => 'required|string|in:consulta,vacuna,cirugia,peluqueria,control,emergencia',
            'reason' => 'required|string|max:255',
            'notes' => 'nullable|string',
        ]);

        $appointment = Appointment::create(array_merge($data, ['status' => 'programada']));
        return response()->json($appointment->load(['branch', 'client', 'pet', 'veterinarian']), 201);
    }

    public function updateAppointmentStatus(Request $request, Appointment $appointment): JsonResponse
    {
        $data = $request->validate([
            'status' => 'required|string|in:programada,en_espera,en_atencion,atendida,cancelada',
        ]);
        $appointment->update(['status' => $data['status']]);
        return response()->json($appointment->load(['branch', 'client', 'pet', 'veterinarian']));
    }

    // =========================================================================
    // 8. HISTORIA CLÍNICA (SOAP), VACUNACIÓN Y DESCUENTO AUTOMÁTICO DE INSUMOS
    // =========================================================================
    public function consultations(Request $request): JsonResponse
    {
        $branchId = $this->resolveBranchId($request);
        $query = Consultation::with(['branch', 'warehouse', 'pet', 'client', 'veterinarian', 'items.product'])
            ->orderBy('id', 'desc');

        if ($branchId) {
            $query->where('branch_id', $branchId);
        }

        return response()->json($query->get());
    }

    public function storeConsultation(Request $request): JsonResponse
    {
        $data = $request->validate([
            'branch_id' => 'required|exists:branches,id',
            'warehouse_id' => 'nullable|exists:warehouses,id',
            'pet_id' => 'required|exists:pets,id',
            'visit_type' => 'required|string|in:consulta,vacunacion,desparasitacion,cirugia,hospitalizacion',
            'weight_kg' => 'nullable|numeric|min:0',
            'temperature_c' => 'nullable|numeric|min:30|max:45',
            'heart_rate' => 'nullable|integer|min:0',
            'respiratory_rate' => 'nullable|integer|min:0',
            'reason' => 'required|string',
            'anamnesis' => 'nullable|string',
            'physical_exam' => 'nullable|string',
            'diagnosis' => 'required|string',
            'treatment' => 'nullable|string',
            'prescription' => 'nullable|string',
            'next_visit_date' => 'nullable|date',
            'next_visit_reason' => 'nullable|string|max:180',
            'items' => 'nullable|array',
            'items.*.product_id' => 'required|exists:products,id',
            'items.*.quantity' => 'required|numeric|min:0.01',
            'items.*.dosage' => 'nullable|string|max:180',
        ]);

        try {
            return DB::transaction(function () use ($data, $request) {
                $user = $this->resolveUser($request);
                $pet = Pet::findOrFail($data['pet_id']);

                if (!empty($data['weight_kg'])) {
                    $pet->weight_kg = (float) $data['weight_kg'];
                    $pet->save();
                }

                $warehouseId = $data['warehouse_id']
                    ?? Warehouse::where('branch_id', $data['branch_id'])->first()?->id;

                $code = 'HC-' . str_pad((string) (Consultation::count() + 1), 5, '0', STR_PAD_LEFT);

                $consultation = Consultation::create([
                    'code' => $code,
                    'branch_id' => $data['branch_id'],
                    'warehouse_id' => $warehouseId,
                    'pet_id' => $pet->id,
                    'client_id' => $pet->client_id,
                    'veterinarian_id' => $user?->id,
                    'consultation_date' => now(),
                    'visit_type' => $data['visit_type'],
                    'weight_kg' => $data['weight_kg'] ?? $pet->weight_kg,
                    'temperature_c' => $data['temperature_c'] ?? null,
                    'heart_rate' => $data['heart_rate'] ?? null,
                    'respiratory_rate' => $data['respiratory_rate'] ?? null,
                    'reason' => $data['reason'],
                    'anamnesis' => $data['anamnesis'] ?? null,
                    'physical_exam' => $data['physical_exam'] ?? null,
                    'diagnosis' => $data['diagnosis'],
                    'treatment' => $data['treatment'] ?? null,
                    'prescription' => $data['prescription'] ?? null,
                    'next_visit_date' => $data['next_visit_date'] ?? null,
                    'next_visit_reason' => $data['next_visit_reason'] ?? null,
                    'billed' => false,
                ]);

                if (!empty($data['items']) && $warehouseId) {
                    foreach ($data['items'] as $item) {
                        $product = Product::findOrFail($item['product_id']);
                        $qty = (float) $item['quantity'];
                        $usedLotId = null;

                        if ($product->type === 'product') {
                            $usedLotId = $this->inventoryService->deductStock(
                                (int) $warehouseId,
                                $product->id,
                                $qty,
                                'clinical_use',
                                $code,
                                "Insumo clínico en {$pet->name}",
                                null,
                                $user?->id
                            );
                        }

                        ConsultationItem::create([
                            'consultation_id' => $consultation->id,
                            'product_id' => $product->id,
                            'product_lot_id' => $usedLotId,
                            'quantity' => $qty,
                            'unit_price' => $product->sale_price,
                            'subtotal' => round($qty * $product->sale_price, 2),
                            'dosage' => $item['dosage'] ?? null,
                        ]);
                    }
                }

                return response()->json(
                    $consultation->load(['branch', 'warehouse', 'pet', 'client', 'veterinarian', 'items.product']),
                    201
                );
            });
        } catch (InvalidArgumentException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }
    }

    // =========================================================================
    // 9. PUNTO DE VENTA (POS) Y CAJA POR SUCURSAL
    // =========================================================================
    public function sales(Request $request): JsonResponse
    {
        $branchId = $this->resolveBranchId($request);
        $query = Sale::with(['branch', 'warehouse', 'client', 'pet', 'user', 'items.product'])
            ->orderBy('id', 'desc');

        if ($branchId) {
            $query->where('branch_id', $branchId);
        }

        return response()->json($query->get());
    }

    public function storeSale(Request $request): JsonResponse
    {
        $data = $request->validate([
            'branch_id' => 'required|exists:branches,id',
            'warehouse_id' => 'required|exists:warehouses,id',
            'client_id' => 'nullable|exists:clients,id',
            'pet_id' => 'nullable|exists:pets,id',
            'consultation_id' => 'nullable|exists:consultations,id',
            'client_name' => 'nullable|string|max:255',
            'client_nit' => 'nullable|string|max:30',
            'document_type' => 'required|string|in:Nota de Venta,Factura',
            'payment_method' => 'required|string|in:Efectivo,QR Simple,Transferencia,Tarjeta',
            'payment_proof' => 'nullable|string',
            'discount' => 'nullable|numeric|min:0',
            'items' => 'required|array|min:1',
            'items.*.product_id' => 'required|exists:products,id',
            'items.*.quantity' => 'required|numeric|min:0.01',
        ]);

        // Verificación estricta previa de existencias físicas en el almacén seleccionado
        foreach ($data['items'] as $it) {
            $prod = Product::findOrFail($it['product_id']);
            if ($prod->type === 'product') {
                $available = (float) WarehouseStock::where('warehouse_id', $data['warehouse_id'])
                    ->where('product_id', $prod->id)
                    ->sum('quantity');

                if ($available < (float) $it['quantity']) {
                    return response()->json([
                        'message' => "Stock insuficiente de '{$prod->name}' en el almacén seleccionado. Disponible: {$available} {$prod->unit}, solicitado: {$it['quantity']}."
                    ], 422);
                }
            }
        }

        try {
            return DB::transaction(function () use ($data, $request) {
                $user = $this->resolveUser($request);
                $client = !empty($data['client_id']) ? Client::find($data['client_id']) : null;

                $openRegister = CashRegister::where('branch_id', $data['branch_id'])
                    ->where('status', 'open')
                    ->latest('id')
                    ->first();

                $receiptNumber = 'VEN-' . str_pad((string) (Sale::count() + 1), 5, '0', STR_PAD_LEFT);

                $sale = Sale::create([
                    'receipt_number' => $receiptNumber,
                    'branch_id' => $data['branch_id'],
                    'warehouse_id' => $data['warehouse_id'],
                    'cash_register_id' => $openRegister?->id,
                    'client_id' => $client?->id,
                    'pet_id' => $data['pet_id'] ?? null,
                    'consultation_id' => $data['consultation_id'] ?? null,
                    'user_id' => $user?->id,
                    'client_name' => $data['client_name'] ?: ($client?->business_name ?: ($client?->name ?: 'Sin Nombre')),
                    'client_nit' => $data['client_nit'] ?: ($client?->ci_nit ?: '0'),
                    'sale_date' => now(),
                    'document_type' => $data['document_type'],
                    'payment_method' => $data['payment_method'],
                    'payment_proof' => $data['payment_proof'] ?? null,
                    'subtotal' => 0,
                    'discount' => (float) ($data['discount'] ?? 0),
                    'total' => 0,
                    'total_cost' => 0,
                    'status' => 'completed',
                ]);

                $subtotal = 0;
                $totalCost = 0;

                foreach ($data['items'] as $item) {
                    $product = Product::findOrFail($item['product_id']);
                    $qty = (float) $item['quantity'];
                    $unitPrice = (float) $product->sale_price; // Precio único
                    $unitCost = (float) ($product->average_cost > 0 ? $product->average_cost : $product->purchase_price);
                    $lineSubtotal = round($qty * $unitPrice, 2);

                    $usedLotId = null;
                    if ($product->type === 'product') {
                        $usedLotId = $this->inventoryService->deductStock(
                            (int) $data['warehouse_id'],
                            $product->id,
                            $qty,
                            'sale',
                            $receiptNumber,
                            "Venta POS ({$sale->client_name})",
                            null,
                            $user?->id
                        );
                    }

                    SaleItem::create([
                        'sale_id' => $sale->id,
                        'product_id' => $product->id,
                        'product_lot_id' => $usedLotId,
                        'quantity' => $qty,
                        'unit_cost' => $unitCost,
                        'unit_price' => $unitPrice,
                        'subtotal' => $lineSubtotal,
                    ]);

                    $subtotal += $lineSubtotal;
                    $totalCost += round($qty * $unitCost, 2);
                }

                $total = max(0, round($subtotal - $sale->discount, 2));
                $sale->update([
                    'subtotal' => round($subtotal, 2),
                    'total' => $total,
                    'total_cost' => round($totalCost, 2),
                ]);

                if (!empty($data['consultation_id'])) {
                    Consultation::where('id', $data['consultation_id'])->update(['billed' => true]);
                }

                if ($openRegister) {
                    if ($sale->payment_method === 'Efectivo') {
                        $openRegister->increment('cash_sales', $total);
                    } elseif ($sale->payment_method === 'QR Simple') {
                        $openRegister->increment('qr_sales', $total);
                    } elseif ($sale->payment_method === 'Tarjeta') {
                        $openRegister->increment('card_sales', $total);
                    } else {
                        $openRegister->increment('transfer_sales', $total);
                    }
                }

                // Registrar movimiento de ingreso en caja
                CashMovement::create([
                    'branch_id' => $data['branch_id'],
                    'cash_register_id' => $openRegister?->id,
                    'user_id' => $user?->id,
                    'type' => 'ingreso',
                    'category' => 'Venta POS (' . $data['payment_method'] . ')',
                    'amount' => $total,
                    'concept' => 'Cobro de venta ' . $receiptNumber . ' a ' . $sale->client_name,
                    'receipt_number' => $receiptNumber,
                    'voucher_image' => $data['payment_proof'] ?? null,
                    'movement_date' => now(),
                ]);

                return response()->json($sale->load(['branch', 'warehouse', 'client', 'items.product', 'user']), 201);
            });
        } catch (InvalidArgumentException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }
    }

    public function cashRegisters(Request $request): JsonResponse
    {
        $branchId = $this->resolveBranchId($request);
        $query = CashRegister::with(['branch', 'user'])->orderBy('id', 'desc');
        if ($branchId) {
            $query->where('branch_id', $branchId);
        }
        return response()->json($query->get());
    }

    public function openCashRegister(Request $request): JsonResponse
    {
        $data = $request->validate([
            'branch_id' => 'required|exists:branches,id',
            'opening_amount' => 'required|numeric|min:0',
            'notes' => 'nullable|string',
        ]);

        $existing = CashRegister::where('branch_id', $data['branch_id'])->where('status', 'open')->first();
        if ($existing) {
            return response()->json(['message' => 'Ya existe una caja abierta en esta sucursal.'], 422);
        }

        $user = $this->resolveUser($request);
        $register = CashRegister::create([
            'branch_id' => $data['branch_id'],
            'user_id' => $user?->id ?? 1,
            'opened_at' => now(),
            'opening_amount' => $data['opening_amount'],
            'status' => 'open',
            'notes' => $data['notes'] ?? null,
        ]);

        if ((float) $data['opening_amount'] > 0) {
            CashMovement::create([
                'branch_id' => $data['branch_id'],
                'cash_register_id' => $register->id,
                'user_id' => $user?->id,
                'type' => 'ingreso',
                'category' => 'Aporte Inicial de Turno',
                'amount' => (float) $data['opening_amount'],
                'concept' => 'Saldo inicial de apertura de caja - Turno #' . $register->id,
                'movement_date' => now(),
            ]);
        }

        return response()->json($register->load(['branch', 'user']), 201);
    }

    public function cashMovements(Request $request): JsonResponse
    {
        $branchId = $this->resolveBranchId($request);
        $query = CashMovement::with(['branch', 'user', 'cashRegister'])->latest('movement_date');
        if ($branchId) {
            $query->where('branch_id', $branchId);
        }
        if ($request->filled('type') && $request->type !== 'all') {
            $query->where('type', $request->type);
        }
        return response()->json($query->get());
    }

    public function storeCashMovement(Request $request): JsonResponse
    {
        $data = $request->validate([
            'branch_id' => 'required|exists:branches,id',
            'type' => 'required|in:ingreso,egreso',
            'category' => 'required|string|max:80',
            'amount' => 'required|numeric|min:0.01',
            'concept' => 'required|string|max:255',
            'receipt_number' => 'nullable|string|max:50',
            'voucher_image' => 'nullable|string',
        ]);

        $user = $this->resolveUser($request);
        $openRegister = CashRegister::where('branch_id', $data['branch_id'])
            ->where('status', 'open')
            ->latest('id')
            ->first();

        $movement = CashMovement::create([
            'branch_id' => $data['branch_id'],
            'cash_register_id' => $openRegister?->id,
            'user_id' => $user?->id,
            'type' => $data['type'],
            'category' => $data['category'],
            'amount' => (float) $data['amount'],
            'concept' => $data['concept'],
            'receipt_number' => $data['receipt_number'] ?? null,
            'voucher_image' => $data['voucher_image'] ?? null,
            'movement_date' => now(),
        ]);

        if ($openRegister) {
            if ($data['type'] === 'egreso') {
                $openRegister->increment('expenses_amount', (float) $data['amount']);
            } else {
                $openRegister->increment('cash_sales', (float) $data['amount']);
            }
        }

        return response()->json($movement->load(['branch', 'user', 'cashRegister']), 201);
    }

    public function closeCashRegister(Request $request, CashRegister $cashRegister): JsonResponse
    {
        if ($cashRegister->status === 'closed') {
            return response()->json(['message' => 'Esta caja ya fue cerrada anteriormente.'], 422);
        }

        $data = $request->validate([
            'closing_amount' => 'nullable|numeric|min:0',
            'notes' => 'nullable|string',
        ]);

        $expectedCash = (float) $cashRegister->opening_amount
            + (float) $cashRegister->cash_sales
            - (float) $cashRegister->expenses_amount;
        $closingAmount = array_key_exists('closing_amount', $data) && $data['closing_amount'] !== null
            ? (float) $data['closing_amount']
            : max(0, round($expectedCash, 2));

        $cashRegister->update([
            'closed_at' => now(),
            'closing_amount' => $closingAmount,
            'status' => 'closed',
            'notes' => $data['notes'] ?? $cashRegister->notes,
        ]);

        return response()->json($cashRegister->load(['branch', 'user']));
    }

    // =========================================================================
    // 9. CONFIGURACIÓN DE ROLES, PERMISOS Y QR SIMPLE
    // =========================================================================
    public function roles(): JsonResponse
    {
        $defaultRoles = [
            [
                'id' => 1,
                'name' => 'Administrador General',
                'code' => 'admin',
                'description' => 'Acceso total a todas las sucursales, finanzas y configuración',
                'permissions' => ['clinic_view', 'clinic_edit', 'inventory_view', 'inventory_edit', 'pos_view', 'pos_sell', 'purchases_view', 'purchases_edit', 'settings_manage'],
                'is_system' => true,
            ],
            [
                'id' => 2,
                'name' => 'Médico Veterinario',
                'code' => 'veterinario',
                'description' => 'Consultas SOAP, historias clínicas, recetas y vista de stock',
                'permissions' => ['clinic_view', 'clinic_edit', 'inventory_view', 'pos_view'],
                'is_system' => true,
            ],
            [
                'id' => 3,
                'name' => 'Cajero / POS',
                'code' => 'cajero',
                'description' => 'Ventas rápidas, cobro con QR Simple, arqueos y aperturas de caja',
                'permissions' => ['pos_view', 'pos_sell', 'inventory_view'],
                'is_system' => true,
            ],
            [
                'id' => 4,
                'name' => 'Encargado de Almacenes',
                'code' => 'almacenero',
                'description' => 'Entradas de proveedores, trazabilidad por lote, traspasos y kardex',
                'permissions' => ['inventory_view', 'inventory_edit', 'purchases_view', 'purchases_edit'],
                'is_system' => true,
            ],
        ];

        $dbRoles = Role::orderBy('id')->get();
        if ($dbRoles->isEmpty()) {
            foreach ($defaultRoles as $r) {
                Role::create($r);
            }
            $dbRoles = Role::orderBy('id')->get();
        }

        return response()->json($dbRoles);
    }

    public function storeRole(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => 'required|string|max:100',
            'code' => 'required|string|max:50|unique:roles,code',
            'description' => 'nullable|string|max:255',
            'permissions' => 'required|array',
        ]);

        $role = Role::create([
            'name' => $data['name'],
            'code' => Str::slug($data['code']),
            'description' => $data['description'] ?? null,
            'permissions' => $data['permissions'],
            'is_system' => false,
        ]);

        return response()->json($role, 201);
    }

    public function updateRole(Request $request, Role $role): JsonResponse
    {
        $data = $request->validate([
            'name' => 'required|string|max:100',
            'description' => 'nullable|string|max:255',
            'permissions' => 'required|array',
        ]);

        $role->update([
            'name' => $data['name'],
            'description' => $data['description'] ?? $role->description,
            'permissions' => $data['permissions'],
        ]);

        return response()->json($role);
    }

    public function destroyRole(Role $role): JsonResponse
    {
        if ($role->is_system) {
            return response()->json(['message' => 'No se pueden eliminar los roles base del sistema'], 403);
        }
        $role->delete();
        return response()->json(['message' => 'Rol eliminado con éxito']);
    }

    public function getQrSettings(): JsonResponse
    {
        $qrImage = Setting::where('key', 'qr_simple_image')->value('value');
        $bankName = Setting::where('key', 'qr_simple_bank')->value('value') ?? 'Banco Unión / BCP';
        $accountHolder = Setting::where('key', 'qr_simple_holder')->value('value') ?? 'Veterinaria Bolivia S.R.L.';
        $accountNit = Setting::where('key', 'qr_simple_nit')->value('value') ?? '1028495023';

        return response()->json([
            'qr_image' => $qrImage,
            'bank_name' => $bankName,
            'account_holder' => $accountHolder,
            'account_nit' => $accountNit,
        ]);
    }

    public function saveQrSettings(Request $request): JsonResponse
    {
        $data = $request->validate([
            'qr_image' => 'nullable|string',
            'bank_name' => 'nullable|string|max:100',
            'account_holder' => 'nullable|string|max:150',
            'account_nit' => 'nullable|string|max:50',
        ]);

        if (array_key_exists('qr_image', $data)) {
            Setting::updateOrCreate(['key' => 'qr_simple_image'], ['value' => $data['qr_image']]);
        }
        if (array_key_exists('bank_name', $data)) {
            Setting::updateOrCreate(['key' => 'qr_simple_bank'], ['value' => $data['bank_name']]);
        }
        if (array_key_exists('account_holder', $data)) {
            Setting::updateOrCreate(['key' => 'qr_simple_holder'], ['value' => $data['account_holder']]);
        }
        if (array_key_exists('account_nit', $data)) {
            Setting::updateOrCreate(['key' => 'qr_simple_nit'], ['value' => $data['account_nit']]);
        }

        return $this->getQrSettings();
    }
}

