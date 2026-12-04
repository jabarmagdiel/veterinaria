<?php

namespace App\Services;

use App\Models\InventoryMovement;
use App\Models\Product;
use App\Models\ProductLot;
use App\Models\PurchaseEntry;
use App\Models\PurchaseEntryItem;
use App\Models\StockTransfer;
use App\Models\StockTransferItem;
use App\Models\Warehouse;
use App\Models\WarehouseStock;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

class InventoryService
{
    /**
     * Registra una entrada de proveedor, actualiza stock por almacén y lote,
     * registra el precio de compra, recalcula el Costo Promedio Ponderado (CPP)
     * y deja trazabilidad en el Kardex.
     */
    public function registerPurchaseEntry(array $data, ?int $userId = null): PurchaseEntry
    {
        return DB::transaction(function () use ($data, $userId) {
            $warehouse = Warehouse::findOrFail($data['warehouse_id']);
            $code = 'COMP-' . str_pad((string) (PurchaseEntry::count() + 1), 5, '0', STR_PAD_LEFT);

            $entry = PurchaseEntry::create([
                'code' => $code,
                'supplier_id' => $data['supplier_id'],
                'warehouse_id' => $warehouse->id,
                'branch_id' => $warehouse->branch_id,
                'user_id' => $userId,
                'invoice_number' => $data['invoice_number'] ?? null,
                'entry_date' => $data['entry_date'] ?? now()->toDateString(),
                'payment_method' => $data['payment_method'] ?? 'Contado',
                'payment_status' => ($data['payment_method'] ?? 'Contado') === 'Crédito' ? 'pending' : 'paid',
                'total_amount' => 0,
                'paid_amount' => 0,
                'notes' => $data['notes'] ?? null,
            ]);

            $totalAmount = 0;

            foreach ($data['items'] as $itemData) {
                $product = Product::lockForUpdate()->findOrFail($itemData['product_id']);
                $qty = (float) $itemData['quantity'];
                $bonusQty = (float) ($itemData['bonus_quantity'] ?? 0);
                $totalIncomingQty = $qty + $bonusQty;
                $unitPurchasePrice = (float) $itemData['unit_purchase_price'];
                $subtotal = round($qty * $unitPurchasePrice, 2);
                $totalAmount += $subtotal;

                // Stock actual global antes de la entrada para Costo Promedio Ponderado
                $currentGlobalQty = (float) WarehouseStock::where('product_id', $product->id)->sum('quantity');
                $currentAvgCost = $product->average_cost > 0 ? (float) $product->average_cost : (float) $product->purchase_price;

                if ($currentGlobalQty + $totalIncomingQty > 0) {
                    $newAvgCost = round(
                        (($currentGlobalQty * $currentAvgCost) + ($qty * $unitPurchasePrice)) / ($currentGlobalQty + $totalIncomingQty),
                        2
                    );
                } else {
                    $newAvgCost = $unitPurchasePrice;
                }

                $previousPurchasePrice = (float) $product->purchase_price;
                $product->purchase_price = $unitPurchasePrice;
                $product->average_cost = $newAvgCost;
                if (!empty($itemData['new_sale_price']) && (float) $itemData['new_sale_price'] > 0) {
                    $product->sale_price = (float) $itemData['new_sale_price'];
                }
                $product->save();

                // Lote y vencimiento
                $lotId = null;
                $lotNumber = !empty($itemData['lot_number']) ? trim($itemData['lot_number']) : 'LOTE-' . now()->format('Ym');
                if ($product->type === 'product') {
                    $lot = ProductLot::firstOrCreate(
                        [
                            'product_id' => $product->id,
                            'lot_number' => $lotNumber,
                        ],
                        [
                            'expiration_date' => $itemData['expiration_date'] ?? null,
                            'unit_purchase_price' => $unitPurchasePrice,
                        ]
                    );
                    if (!empty($itemData['expiration_date'])) {
                        $lot->expiration_date = $itemData['expiration_date'];
                    }
                    $lot->unit_purchase_price = $unitPurchasePrice;
                    $lot->save();
                    $lotId = $lot->id;
                }

                PurchaseEntryItem::create([
                    'purchase_entry_id' => $entry->id,
                    'product_id' => $product->id,
                    'product_lot_id' => $lotId,
                    'lot_number' => $lotNumber,
                    'expiration_date' => $itemData['expiration_date'] ?? null,
                    'quantity' => $qty,
                    'bonus_quantity' => $bonusQty,
                    'unit_purchase_price' => $unitPurchasePrice,
                    'previous_purchase_price' => $previousPurchasePrice,
                    'new_sale_price' => $itemData['new_sale_price'] ?? $product->sale_price,
                    'subtotal' => $subtotal,
                ]);

                $this->addStock(
                    $warehouse->id,
                    $product->id,
                    $lotId,
                    $totalIncomingQty,
                    $unitPurchasePrice,
                    'purchase_entry',
                    $entry->code,
                    'Entrada proveedor Fact/Nota: ' . ($entry->invoice_number ?: 'S/N'),
                    $userId
                );
            }

            $entry->total_amount = round($totalAmount, 2);
            $entry->paid_amount = $entry->payment_status === 'paid' ? $entry->total_amount : (float) ($data['paid_amount'] ?? 0);
            $entry->save();

            return $entry->load(['supplier', 'warehouse.branch', 'items.product', 'user']);
        });
    }

    /**
     * Suma stock en un almacén y registra en Kardex.
     */
    public function addStock(
        int $warehouseId,
        int $productId,
        ?int $lotId,
        float $quantity,
        float $unitCost,
        string $type,
        ?string $referenceCode = null,
        ?string $notes = null,
        ?int $userId = null
    ): void {
        $stock = WarehouseStock::lockForUpdate()->firstOrCreate(
            [
                'warehouse_id' => $warehouseId,
                'product_id' => $productId,
                'product_lot_id' => $lotId,
            ],
            ['quantity' => 0]
        );

        $stock->quantity = round($stock->quantity + $quantity, 2);
        $stock->save();

        $totalBalanceInWarehouse = (float) WarehouseStock::where('warehouse_id', $warehouseId)
            ->where('product_id', $productId)
            ->sum('quantity');

        InventoryMovement::create([
            'warehouse_id' => $warehouseId,
            'product_id' => $productId,
            'product_lot_id' => $lotId,
            'user_id' => $userId,
            'type' => $type,
            'quantity' => $quantity,
            'unit_cost' => $unitCost,
            'balance_after' => $totalBalanceInWarehouse,
            'reference_code' => $referenceCode,
            'notes' => $notes,
        ]);
    }

    /**
     * Descuenta stock usando FEFO (First Expired, First Out) si no se especifica lote,
     * y registra en Kardex.
     */
    public function deductStock(
        int $warehouseId,
        int $productId,
        float $quantity,
        string $type,
        ?string $referenceCode = null,
        ?string $notes = null,
        ?int $preferredLotId = null,
        ?int $userId = null
    ): ?int {
        $product = Product::findOrFail($productId);
        if ($product->type === 'service') {
            return null;
        }

        $available = (float) WarehouseStock::where('warehouse_id', $warehouseId)
            ->where('product_id', $productId)
            ->sum('quantity');

        if ($available < $quantity) {
            throw new InvalidArgumentException("Stock insuficiente de '{$product->name}' en el almacén seleccionado (Disponible: {$available}, Solicitado: {$quantity}).");
        }

        $remaining = $quantity;
        $usedLotId = $preferredLotId;

        $stocksQuery = WarehouseStock::where('warehouse_stocks.warehouse_id', $warehouseId)
            ->where('warehouse_stocks.product_id', $productId)
            ->where('warehouse_stocks.quantity', '>', 0)
            ->leftJoin('product_lots', 'warehouse_stocks.product_lot_id', '=', 'product_lots.id')
            ->select('warehouse_stocks.*')
            ->orderByRaw('CASE WHEN product_lots.expiration_date IS NULL THEN 1 ELSE 0 END')
            ->orderBy('product_lots.expiration_date', 'asc')
            ->lockForUpdate();

        if ($preferredLotId) {
            $stocksQuery->orderByRaw('CASE WHEN warehouse_stocks.product_lot_id = ? THEN 0 ELSE 1 END', [$preferredLotId]);
        }

        $stocks = $stocksQuery->get();

        foreach ($stocks as $stock) {
            if ($remaining <= 0) {
                break;
            }
            $take = min($remaining, (float) $stock->quantity);
            $stock->quantity = round($stock->quantity - $take, 2);
            $stock->save();

            $remaining = round($remaining - $take, 2);
            $usedLotId = $stock->product_lot_id;

            $totalBalanceInWarehouse = (float) WarehouseStock::where('warehouse_id', $warehouseId)
                ->where('product_id', $productId)
                ->sum('quantity');

            InventoryMovement::create([
                'warehouse_id' => $warehouseId,
                'product_id' => $productId,
                'product_lot_id' => $stock->product_lot_id,
                'user_id' => $userId,
                'type' => $type,
                'quantity' => -$take,
                'unit_cost' => $product->average_cost ?: $product->purchase_price,
                'balance_after' => $totalBalanceInWarehouse,
                'reference_code' => $referenceCode,
                'notes' => $notes,
            ]);
        }

        return $usedLotId;
    }

    /**
     * Transfiere mercadería entre almacenes (ej. Almacén Central -> Almacén Sucursal).
     */
    public function transferBetweenWarehouses(array $data, ?int $userId = null): StockTransfer
    {
        return DB::transaction(function () use ($data, $userId) {
            $fromId = (int) $data['from_warehouse_id'];
            $toId = (int) $data['to_warehouse_id'];

            if ($fromId === $toId) {
                throw new InvalidArgumentException('El almacén de origen y destino deben ser diferentes.');
            }

            $fromWarehouse = Warehouse::findOrFail($fromId);
            $toWarehouse = Warehouse::findOrFail($toId);
            $code = 'TRAS-' . str_pad((string) (StockTransfer::count() + 1), 5, '0', STR_PAD_LEFT);

            $transfer = StockTransfer::create([
                'code' => $code,
                'from_warehouse_id' => $fromWarehouse->id,
                'to_warehouse_id' => $toWarehouse->id,
                'user_id' => $userId,
                'received_by' => $userId,
                'transfer_date' => $data['transfer_date'] ?? now()->toDateString(),
                'status' => 'completed',
                'notes' => $data['notes'] ?? null,
            ]);

            foreach ($data['items'] as $item) {
                $product = Product::findOrFail($item['product_id']);
                $qty = (float) $item['quantity'];
                $unitCost = (float) ($product->average_cost ?: $product->purchase_price);

                $usedLotId = $this->deductStock(
                    $fromWarehouse->id,
                    $product->id,
                    $qty,
                    'transfer_out',
                    $code,
                    "Traspaso hacia {$toWarehouse->name}",
                    $item['product_lot_id'] ?? null,
                    $userId
                );

                $this->addStock(
                    $toWarehouse->id,
                    $product->id,
                    $usedLotId,
                    $qty,
                    $unitCost,
                    'transfer_in',
                    $code,
                    "Traspaso desde {$fromWarehouse->name}",
                    $userId
                );

                StockTransferItem::create([
                    'stock_transfer_id' => $transfer->id,
                    'product_id' => $product->id,
                    'product_lot_id' => $usedLotId,
                    'quantity' => $qty,
                    'unit_cost' => $unitCost,
                ]);
            }

            return $transfer->load(['fromWarehouse.branch', 'toWarehouse.branch', 'items.product', 'items.lot', 'user']);
        });
    }
}

