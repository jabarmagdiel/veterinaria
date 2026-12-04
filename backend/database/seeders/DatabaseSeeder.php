<?php

namespace Database\Seeders;

use App\Models\Appointment;
use App\Models\Branch;
use App\Models\CashRegister;
use App\Models\Category;
use App\Models\Client;
use App\Models\Consultation;
use App\Models\ConsultationItem;
use App\Models\Pet;
use App\Models\Product;
use App\Models\Sale;
use App\Models\SaleItem;
use App\Models\Supplier;
use App\Models\User;
use App\Models\Warehouse;
use App\Services\InventoryService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $inventoryService = app(InventoryService::class);

        // 1. Sucursales en Bolivia
        $branchCentral = Branch::create([
            'code' => 'SUC-CENTRAL',
            'name' => 'Casa Matriz Equipetrol (Santa Cruz)',
            'nit' => '1028495023',
            'city' => 'Santa Cruz',
            'address' => 'Av. San Martín #450, Equipetrol Norte',
            'phone' => '3-3459810 / 77012345',
            'manager_name' => 'Dr. Miguel Ángel Rojas',
            'is_main' => true,
            'is_active' => true,
        ]);

        $branchNorte = Branch::create([
            'code' => 'SUC-NORTE',
            'name' => 'Sucursal Av. Banzer Km 5 (Santa Cruz)',
            'nit' => '1028495023',
            'city' => 'Santa Cruz',
            'address' => 'Av. Cristo Redentor entre 4to y 5to Anillo',
            'phone' => '3-3421190 / 76054321',
            'manager_name' => 'Dra. Carla Méndez',
            'is_main' => false,
            'is_active' => true,
        ]);

        $branchSur = Branch::create([
            'code' => 'SUC-LPZ',
            'name' => 'Sucursal Calacoto (La Paz)',
            'nit' => '1028495023',
            'city' => 'La Paz',
            'address' => 'Av. Ballivián #1240, Calle 18 Calacoto',
            'phone' => '2-2794410 / 71598765',
            'manager_name' => 'Dr. Rodrigo Vargas',
            'is_main' => false,
            'is_active' => true,
        ]);

        // 2. Almacenes por sucursal (Almacén Central + almacenes de sucursales)
        $whCentral = Warehouse::create([
            'branch_id' => $branchCentral->id,
            'code' => 'ALM-CENTRAL',
            'name' => 'Almacén Central Distribuidor',
            'type' => 'central',
            'description' => 'Recepción principal de proveedores y distribución a sucursales',
            'is_central' => true,
            'is_active' => true,
        ]);

        $whFarmaciaMatriz = Warehouse::create([
            'branch_id' => $branchCentral->id,
            'code' => 'ALM-MATRIZ-FARM',
            'name' => 'Farmacia & Consultorio Casa Matriz',
            'type' => 'farmacia',
            'description' => 'Stock de venta POS e insumos clínicos de Casa Matriz',
            'is_central' => false,
            'is_active' => true,
        ]);

        $whNorte = Warehouse::create([
            'branch_id' => $branchNorte->id,
            'code' => 'ALM-NORTE',
            'name' => 'Almacén & Farmacia Sucursal Banzer',
            'type' => 'farmacia',
            'description' => 'Stock operativo Sucursal Norte',
            'is_central' => false,
            'is_active' => true,
        ]);

        $whSur = Warehouse::create([
            'branch_id' => $branchSur->id,
            'code' => 'ALM-CALACOTO',
            'name' => 'Almacén & Farmacia Sucursal Calacoto',
            'type' => 'farmacia',
            'description' => 'Stock operativo Sucursal La Paz',
            'is_central' => false,
            'is_active' => true,
        ]);

        // 3. Usuarios y asignación a Sucursales
        $admin = User::create([
            'name' => 'Dr. Miguel Rojas (Admin General)',
            'email' => 'admin@vetbolivia.bo',
            'password' => Hash::make('admin123'),
            'role' => 'super_admin',
            'phone' => '77012345',
            'ci_nit' => '6284910 SC',
            'default_branch_id' => $branchCentral->id,
            'is_active' => true,
            'api_token' => 'demo-admin-token-bolivia-vet-2026',
        ]);
        $admin->branches()->sync([
            $branchCentral->id => ['branch_role' => 'super_admin'],
            $branchNorte->id => ['branch_role' => 'super_admin'],
            $branchSur->id => ['branch_role' => 'super_admin'],
        ]);

        $vetNorte = User::create([
            'name' => 'Dra. Carla Méndez (Vet. Sucursal Norte)',
            'email' => 'carla@vetbolivia.bo',
            'password' => Hash::make('vet123'),
            'role' => 'veterinario',
            'phone' => '76054321',
            'ci_nit' => '5819204 SC',
            'default_branch_id' => $branchNorte->id,
            'is_active' => true,
            'api_token' => Str::random(60),
        ]);
        $vetNorte->branches()->sync([
            $branchCentral->id => ['branch_role' => 'veterinario'],
            $branchNorte->id => ['branch_role' => 'gerente_sucursal'],
        ]);

        $almacenero = User::create([
            'name' => 'Lic. Fernando Gutiérrez (Jefe de Almacén)',
            'email' => 'almacen@vetbolivia.bo',
            'password' => Hash::make('almacen123'),
            'role' => 'almacenero',
            'phone' => '70811223',
            'ci_nit' => '4928172 SC',
            'default_branch_id' => $branchCentral->id,
            'is_active' => true,
            'api_token' => Str::random(60),
        ]);
        $almacenero->branches()->sync([
            $branchCentral->id => ['branch_role' => 'almacenero'],
            $branchNorte->id => ['branch_role' => 'almacenero'],
            $branchSur->id => ['branch_role' => 'almacenero'],
        ]);

        $cajero = User::create([
            'name' => 'Ana María Suárez (Caja & Recepción)',
            'email' => 'caja@vetbolivia.bo',
            'password' => Hash::make('caja123'),
            'role' => 'cajero',
            'phone' => '75099887',
            'ci_nit' => '7823411 SC',
            'default_branch_id' => $branchCentral->id,
            'is_active' => true,
            'api_token' => Str::random(60),
        ]);
        $cajero->branches()->sync([
            $branchCentral->id => ['branch_role' => 'cajero'],
        ]);

        // 4. Categorías y Catálogo de Productos / Servicios (Precios únicos en Bs. + Precio de compra)
        $catVacunas = Category::create(['name' => 'Vacunas y Biológicos', 'type' => 'product']);
        $catMedicamentos = Category::create(['name' => 'Medicamentos y Antibióticos', 'type' => 'product']);
        $catAntiparasitarios = Category::create(['name' => 'Antiparasitarios Internos/Externos', 'type' => 'product']);
        $catAlimentos = Category::create(['name' => 'Alimentos Balanceados & Dietas', 'type' => 'product']);
        $catInsumos = Category::create(['name' => 'Insumos Quirúrgicos y Descartables', 'type' => 'product']);
        $catServicios = Category::create(['name' => 'Servicios Clínicos y Peluquería', 'type' => 'service']);

        $prodVacunaSextuple = Product::create([
            'category_id' => $catVacunas->id,
            'sku' => 'VAC-SEXT-01',
            'barcode' => '7770001001',
            'name' => 'Vacuna Séxtuple Canina Nobivac DHPPi+L',
            'type' => 'product',
            'brand' => 'MSD Animal Health',
            'active_ingredient' => 'Distemper, Adenovirus, Parvovirus, Parainfluenza, Leptospira',
            'unit' => 'Dosis',
            'purchase_price' => 45.00,
            'average_cost' => 45.00,
            'sale_price' => 110.00,
            'min_stock' => 15,
            'track_lot' => true,
        ]);

        $prodVacunaAntirrabica = Product::create([
            'category_id' => $catVacunas->id,
            'sku' => 'VAC-RAB-02',
            'barcode' => '7770001002',
            'name' => 'Vacuna Antirrábica Defensor 1 Dosis',
            'type' => 'product',
            'brand' => 'Zoetis',
            'active_ingredient' => 'Virus Rabia Inactivado',
            'unit' => 'Dosis',
            'purchase_price' => 28.00,
            'average_cost' => 28.00,
            'sale_price' => 75.00,
            'min_stock' => 20,
            'track_lot' => true,
        ]);

        $prodBravecto = Product::create([
            'category_id' => $catAntiparasitarios->id,
            'sku' => 'ANT-BRAV-1020',
            'barcode' => '7770002001',
            'name' => 'Bravecto 10-20 Kg Comprimido Masticable',
            'type' => 'product',
            'brand' => 'MSD Animal Health',
            'active_ingredient' => 'Fluralaner 500 mg',
            'unit' => 'Caja',
            'purchase_price' => 165.00,
            'average_cost' => 165.00,
            'sale_price' => 260.00,
            'min_stock' => 10,
            'track_lot' => true,
        ]);

        $prodAmoxicilina = Product::create([
            'category_id' => $catMedicamentos->id,
            'sku' => 'MED-SYNUL-50',
            'barcode' => '7770003001',
            'name' => 'Synulox Amoxicilina + Ác. Clavulánico 250mg (x10 comp)',
            'type' => 'product',
            'brand' => 'Zoetis',
            'active_ingredient' => 'Amoxicilina 200mg + Ácido Clavulánico 50mg',
            'unit' => 'Caja',
            'purchase_price' => 58.00,
            'average_cost' => 58.00,
            'sale_price' => 105.00,
            'min_stock' => 12,
            'track_lot' => true,
            'requires_prescription' => true,
        ]);

        $prodMeloxicam = Product::create([
            'category_id' => $catMedicamentos->id,
            'sku' => 'MED-MELOX-20ML',
            'barcode' => '7770003005',
            'name' => 'Meloxicam Inyectable 0.5% Frasco 20 ml',
            'type' => 'product',
            'brand' => 'Agrovet Market',
            'active_ingredient' => 'Meloxicam 5 mg/ml',
            'unit' => 'Frasco',
            'purchase_price' => 42.00,
            'average_cost' => 42.00,
            'sale_price' => 85.00,
            'min_stock' => 8,
            'track_lot' => true,
        ]);

        $prodRoyalCanin = Product::create([
            'category_id' => $catAlimentos->id,
            'sku' => 'ALI-RC-GASTRO-2KG',
            'barcode' => '7770004001',
            'name' => 'Royal Canin Vet Diet Gastrointestinal Canine 2 Kg',
            'type' => 'product',
            'brand' => 'Royal Canin',
            'active_ingredient' => 'Dieta Medicada Digestiva',
            'unit' => 'Bolsa',
            'purchase_price' => 145.00,
            'average_cost' => 145.00,
            'sale_price' => 220.00,
            'min_stock' => 8,
            'track_lot' => true,
        ]);

        $prodCateter = Product::create([
            'category_id' => $catInsumos->id,
            'sku' => 'INS-CAT-22G',
            'barcode' => '7770005001',
            'name' => 'Catéter Intravenoso 22G Estéril',
            'type' => 'product',
            'brand' => 'Nipro',
            'unit' => 'Unidad',
            'purchase_price' => 4.50,
            'average_cost' => 4.50,
            'sale_price' => 15.00,
            'min_stock' => 30,
            'track_lot' => true,
        ]);

        // Servicios (Precio único)
        $srvConsulta = Product::create([
            'category_id' => $catServicios->id,
            'sku' => 'SRV-CONS-GEN',
            'name' => 'Consulta Médica Veterinaria General',
            'type' => 'service',
            'unit' => 'Servicio',
            'purchase_price' => 0,
            'average_cost' => 0,
            'sale_price' => 80.00,
            'min_stock' => 0,
            'track_lot' => false,
        ]);

        $srvEco = Product::create([
            'category_id' => $catServicios->id,
            'sku' => 'SRV-ECO-ABD',
            'name' => 'Ecografía Abdominal Diagnóstica',
            'type' => 'service',
            'unit' => 'Servicio',
            'purchase_price' => 0,
            'average_cost' => 0,
            'sale_price' => 180.00,
            'min_stock' => 0,
            'track_lot' => false,
        ]);

        $srvBano = Product::create([
            'category_id' => $catServicios->id,
            'sku' => 'SRV-GROOM-MED',
            'name' => 'Baño Medicado + Corte Higiénico y Uñas',
            'type' => 'service',
            'unit' => 'Servicio',
            'purchase_price' => 0,
            'average_cost' => 0,
            'sale_price' => 120.00,
            'min_stock' => 0,
            'track_lot' => false,
        ]);

        // 5. Proveedores Bolivianos
        $supAgrovet = Supplier::create([
            'name' => 'Agrovet Bolivia S.R.L.',
            'business_name' => 'Importadora Agrovet Bolivia S.R.L.',
            'nit' => '1015482029',
            'contact_name' => 'Ing. Roberto Saucedo',
            'phone' => '3-3521000 / 77391020',
            'email' => 'ventas@agrovetbolivia.bo',
            'city' => 'Santa Cruz',
            'address' => 'Parque Industrial Mz. 14',
            'credit_days' => 30,
        ]);

        $supPetsabol = Supplier::create([
            'name' => 'Distribuidora VetPharma & Royal Canin Bolivia',
            'business_name' => 'VetPharma Boliviana S.A.',
            'nit' => '1020948021',
            'contact_name' => 'Lic. Patricia Justiniano',
            'phone' => '3-3419080 / 76010922',
            'email' => 'pedidos@vetpharma.com.bo',
            'city' => 'Santa Cruz',
            'address' => 'Av. Grigotá 3er Anillo Externo',
            'credit_days' => 15,
        ]);

        // 6. Registro de Entradas de Proveedor al Almacén Central (con lotes y precio de compra)
        $inventoryService->registerPurchaseEntry([
            'supplier_id' => $supAgrovet->id,
            'warehouse_id' => $whCentral->id,
            'invoice_number' => 'FAC-004821',
            'entry_date' => now()->subDays(10)->toDateString(),
            'payment_method' => 'Contado',
            'notes' => 'Abastecimiento mensual de vacunas y antiparasitarios al Almacén Central',
            'items' => [
                [
                    'product_id' => $prodVacunaSextuple->id,
                    'quantity' => 80,
                    'bonus_quantity' => 5,
                    'unit_purchase_price' => 45.00,
                    'new_sale_price' => 110.00,
                    'lot_number' => 'MSD-2026-A8',
                    'expiration_date' => now()->addMonths(10)->toDateString(),
                ],
                [
                    'product_id' => $prodVacunaAntirrabica->id,
                    'quantity' => 60,
                    'bonus_quantity' => 0,
                    'unit_purchase_price' => 28.00,
                    'new_sale_price' => 75.00,
                    'lot_number' => 'ZOE-9910',
                    'expiration_date' => now()->addMonths(8)->toDateString(),
                ],
                [
                    'product_id' => $prodBravecto->id,
                    'quantity' => 35,
                    'bonus_quantity' => 2,
                    'unit_purchase_price' => 165.00,
                    'new_sale_price' => 260.00,
                    'lot_number' => 'BRV-5021',
                    'expiration_date' => now()->addMonths(14)->toDateString(),
                ],
                [
                    'product_id' => $prodMeloxicam->id,
                    'quantity' => 20,
                    'bonus_quantity' => 0,
                    'unit_purchase_price' => 42.00,
                    'new_sale_price' => 85.00,
                    'lot_number' => 'MLX-2026-V1',
                    'expiration_date' => now()->addDays(45)->toDateString(), // Próximo a vencer para alerta FEFO
                ],
            ],
        ], $almacenero->id);

        $inventoryService->registerPurchaseEntry([
            'supplier_id' => $supPetsabol->id,
            'warehouse_id' => $whCentral->id,
            'invoice_number' => 'FAC-019204',
            'entry_date' => now()->subDays(5)->toDateString(),
            'payment_method' => 'Crédito',
            'notes' => 'Ingreso de antibióticos, alimento medicado e insumos descartables',
            'items' => [
                [
                    'product_id' => $prodAmoxicilina->id,
                    'quantity' => 40,
                    'bonus_quantity' => 0,
                    'unit_purchase_price' => 58.00,
                    'new_sale_price' => 105.00,
                    'lot_number' => 'SYN-7741',
                    'expiration_date' => now()->addMonths(12)->toDateString(),
                ],
                [
                    'product_id' => $prodRoyalCanin->id,
                    'quantity' => 25,
                    'bonus_quantity' => 0,
                    'unit_purchase_price' => 145.00,
                    'new_sale_price' => 220.00,
                    'lot_number' => 'RC-GAST-91',
                    'expiration_date' => now()->addMonths(9)->toDateString(),
                ],
                [
                    'product_id' => $prodCateter->id,
                    'quantity' => 100,
                    'bonus_quantity' => 10,
                    'unit_purchase_price' => 4.50,
                    'new_sale_price' => 15.00,
                    'lot_number' => 'NIP-22G-09',
                    'expiration_date' => now()->addMonths(24)->toDateString(),
                ],
            ],
        ], $almacenero->id);

        // 7. Transferencias del Almacén Central a Farmacia Casa Matriz, Sucursal Norte y Sucursal La Paz
        $inventoryService->transferBetweenWarehouses([
            'from_warehouse_id' => $whCentral->id,
            'to_warehouse_id' => $whFarmaciaMatriz->id,
            'transfer_date' => now()->subDays(4)->toDateString(),
            'notes' => 'Reposición interna para Farmacia y Consultorios de Casa Matriz',
            'items' => [
                ['product_id' => $prodVacunaSextuple->id, 'quantity' => 30],
                ['product_id' => $prodVacunaAntirrabica->id, 'quantity' => 20],
                ['product_id' => $prodBravecto->id, 'quantity' => 12],
                ['product_id' => $prodAmoxicilina->id, 'quantity' => 15],
                ['product_id' => $prodMeloxicam->id, 'quantity' => 8],
                ['product_id' => $prodRoyalCanin->id, 'quantity' => 10],
                ['product_id' => $prodCateter->id, 'quantity' => 40],
            ],
        ], $almacenero->id);

        $inventoryService->transferBetweenWarehouses([
            'from_warehouse_id' => $whCentral->id,
            'to_warehouse_id' => $whNorte->id,
            'transfer_date' => now()->subDays(3)->toDateString(),
            'notes' => 'Envío de stock quincenal a Sucursal Av. Banzer',
            'items' => [
                ['product_id' => $prodVacunaSextuple->id, 'quantity' => 20],
                ['product_id' => $prodVacunaAntirrabica->id, 'quantity' => 15],
                ['product_id' => $prodBravecto->id, 'quantity' => 10],
                ['product_id' => $prodAmoxicilina->id, 'quantity' => 10],
                ['product_id' => $prodRoyalCanin->id, 'quantity' => 8],
            ],
        ], $almacenero->id);

        $inventoryService->transferBetweenWarehouses([
            'from_warehouse_id' => $whCentral->id,
            'to_warehouse_id' => $whSur->id,
            'transfer_date' => now()->subDays(2)->toDateString(),
            'notes' => 'Envío aéreo de biológicos y farmacia a Sucursal Calacoto (La Paz)',
            'items' => [
                ['product_id' => $prodVacunaSextuple->id, 'quantity' => 15],
                ['product_id' => $prodBravecto->id, 'quantity' => 8],
                ['product_id' => $prodAmoxicilina->id, 'quantity' => 8],
            ],
        ], $almacenero->id);

        // 8. Clientes y Mascotas
        $client1 = Client::create([
            'registered_branch_id' => $branchCentral->id,
            'name' => 'Carlos Alberto Paz Rivero',
            'ci_nit' => '4682910015',
            'business_name' => 'Paz Rivero Consultores S.R.L.',
            'phone' => '77088112',
            'email' => 'cpaz@gmail.com',
            'address' => 'Condominio Las Palmas Casa #18',
            'city' => 'Santa Cruz',
        ]);

        $pet1 = Pet::create([
            'code' => 'PAC-0001',
            'client_id' => $client1->id,
            'name' => 'Thor',
            'species' => 'Canino',
            'breed' => 'Golden Retriever',
            'sex' => 'Macho',
            'birth_date' => '2023-05-14',
            'weight_kg' => 28.5,
            'color' => 'Dorado',
            'microchip' => 'BOL-98102000192',
            'is_sterilized' => true,
            'allergies' => 'Ninguna conocida',
            'status' => 'activo',
        ]);

        $client2 = Client::create([
            'registered_branch_id' => $branchNorte->id,
            'name' => 'Mariana Cronenbold Saucedo',
            'ci_nit' => '6321894',
            'business_name' => 'Cronenbold Saucedo',
            'phone' => '76312094',
            'email' => 'mariana.cs@hotmail.com',
            'address' => 'Av. Banzer Km 6 Cond. Jardines del Norte',
            'city' => 'Santa Cruz',
        ]);

        $pet2 = Pet::create([
            'code' => 'PAC-0002',
            'client_id' => $client2->id,
            'name' => 'Mishi',
            'species' => 'Felino',
            'breed' => 'Siamés',
            'sex' => 'Hembra',
            'birth_date' => '2024-02-10',
            'weight_kg' => 3.8,
            'color' => 'Crema y café',
            'is_sterilized' => true,
            'status' => 'activo',
        ]);

        $pet3 = Pet::create([
            'code' => 'PAC-0003',
            'client_id' => $client2->id,
            'name' => 'Rocky',
            'species' => 'Canino',
            'breed' => 'Bulldog Francés',
            'sex' => 'Macho',
            'birth_date' => '2022-09-20',
            'weight_kg' => 12.4,
            'color' => 'Atigrado',
            'is_sterilized' => false,
            'allergies' => 'Sensibilidad alimentaria al pollo',
            'status' => 'activo',
        ]);

        // 9. Citas en Agenda
        Appointment::create([
            'branch_id' => $branchCentral->id,
            'client_id' => $client1->id,
            'pet_id' => $pet1->id,
            'veterinarian_id' => $admin->id,
            'scheduled_at' => now()->addHours(2),
            'duration_minutes' => 30,
            'type' => 'vacuna',
            'status' => 'programada',
            'reason' => 'Refuerzo anual Vacuna Séxtuple + Control de peso',
        ]);

        Appointment::create([
            'branch_id' => $branchNorte->id,
            'client_id' => $client2->id,
            'pet_id' => $pet3->id,
            'veterinarian_id' => $vetNorte->id,
            'scheduled_at' => now()->addHours(4),
            'duration_minutes' => 45,
            'type' => 'consulta',
            'status' => 'en_espera',
            'reason' => 'Dermatitis alérgica y control digestivo',
        ]);

        Appointment::create([
            'branch_id' => $branchCentral->id,
            'client_id' => $client1->id,
            'pet_id' => $pet1->id,
            'veterinarian_id' => $admin->id,
            'scheduled_at' => now()->addDays(1)->setTime(9, 0),
            'duration_minutes' => 90,
            'type' => 'cirugia',
            'status' => 'confirmada',
            'reason' => 'Cirugía Ovariohisterectomía (Esterilización Quirúrgica)',
            'notes' => 'Quirófano 1 Central. Ayuno de 12 horas confirmado.',
        ]);

        Appointment::create([
            'branch_id' => $branchNorte->id,
            'client_id' => $client2->id,
            'pet_id' => $pet3->id,
            'veterinarian_id' => $vetNorte->id,
            'scheduled_at' => now()->addDays(2)->setTime(10, 30),
            'duration_minutes' => 60,
            'type' => 'cirugia',
            'status' => 'programada',
            'reason' => 'Limpieza Dental Ultrasónica y Profilaxis',
            'notes' => 'Quirófano Sucursal Norte. Requiere sedación monitoreada.',
        ]);

        Appointment::create([
            'branch_id' => $branchCentral->id,
            'client_id' => $client1->id,
            'pet_id' => $pet1->id,
            'veterinarian_id' => $admin->id,
            'scheduled_at' => now()->addDays(3)->setTime(15, 0),
            'duration_minutes' => 45,
            'type' => 'estetica',
            'status' => 'programada',
            'reason' => 'Corte Higiénico y Baño Medicado Antiparasitario',
            'notes' => 'Peluquería Canina.',
        ]);

        Appointment::create([
            'branch_id' => $branchCentral->id,
            'client_id' => $client1->id,
            'pet_id' => $pet1->id,
            'veterinarian_id' => $admin->id,
            'scheduled_at' => now()->addDays(4)->setTime(11, 0),
            'duration_minutes' => 30,
            'type' => 'consulta',
            'status' => 'confirmada',
            'reason' => 'Control Post-Cirugía y Evaluación de Cicatrización',
            'notes' => 'Consultorio 2.',
        ]);

        Appointment::create([
            'branch_id' => $branchNorte->id,
            'client_id' => $client2->id,
            'pet_id' => $pet3->id,
            'veterinarian_id' => $vetNorte->id,
            'scheduled_at' => now()->addDays(5)->setTime(16, 30),
            'duration_minutes' => 45,
            'type' => 'cirugia',
            'status' => 'programada',
            'reason' => 'Ecografía Abdominal y Diagnóstico Gestacional',
            'notes' => 'Sala de Imagenología y Ecografía.',
        ]);

        // 10. Historia Clínica de ejemplo con consumo de vacuna del almacén
        $lotVacuna = $inventoryService->deductStock(
            $whFarmaciaMatriz->id,
            $prodVacunaSextuple->id,
            1,
            'clinical_use',
            'HC-00001',
            'Vacunación paciente Thor',
            null,
            $admin->id
        );

        $consultation = Consultation::create([
            'code' => 'HC-00001',
            'branch_id' => $branchCentral->id,
            'warehouse_id' => $whFarmaciaMatriz->id,
            'pet_id' => $pet1->id,
            'client_id' => $client1->id,
            'veterinarian_id' => $admin->id,
            'consultation_date' => now()->subDay(),
            'visit_type' => 'vacunacion',
            'weight_kg' => 28.5,
            'temperature_c' => 38.4,
            'heart_rate' => 92,
            'respiratory_rate' => 24,
            'reason' => 'Inmunización anual y chequeo general',
            'anamnesis' => 'Paciente activo, apetito normal, desparasitado hace 15 días.',
            'physical_exam' => 'Mucosas rosadas, TLLC < 2 seg, ganglios normales, auscultación cardiopulmonar limpia.',
            'diagnosis' => 'Paciente clínicamente sano apto para inmunización.',
            'treatment' => 'Aplicación subcutánea de Vacuna Séxtuple Nobivac DHPPi+L.',
            'prescription' => 'Reposo relativo por 24 horas. Observar zona de aplicación.',
            'next_visit_date' => now()->addDays(21)->toDateString(),
            'next_visit_reason' => 'Vacuna Antirrábica anual',
            'billed' => true,
        ]);

        ConsultationItem::create([
            'consultation_id' => $consultation->id,
            'product_id' => $prodVacunaSextuple->id,
            'product_lot_id' => $lotVacuna,
            'quantity' => 1,
            'unit_price' => $prodVacunaSextuple->sale_price,
            'subtotal' => $prodVacunaSextuple->sale_price,
            'dosage' => '1 dosis SC (Lote MSD-2026-A8)',
        ]);

        // 11. Apertura de Caja y Ventas de ejemplo en Casa Matriz y Sucursal Norte
        $cashCentral = CashRegister::create([
            'branch_id' => $branchCentral->id,
            'user_id' => $cajero->id,
            'opened_at' => now()->startOfDay()->addHours(8),
            'opening_amount' => 500.00,
            'cash_sales' => 190.00,
            'qr_sales' => 480.00,
            'status' => 'open',
            'notes' => 'Turno mañana Casa Matriz Equipetrol',
        ]);

        $sale1 = Sale::create([
            'receipt_number' => 'VEN-00001',
            'branch_id' => $branchCentral->id,
            'warehouse_id' => $whFarmaciaMatriz->id,
            'cash_register_id' => $cashCentral->id,
            'client_id' => $client1->id,
            'pet_id' => $pet1->id,
            'consultation_id' => $consultation->id,
            'user_id' => $cajero->id,
            'client_name' => $client1->business_name,
            'client_nit' => $client1->ci_nit,
            'sale_date' => now()->subDay(),
            'document_type' => 'Factura',
            'payment_method' => 'Efectivo',
            'subtotal' => 190.00,
            'discount' => 0,
            'total' => 190.00,
            'total_cost' => 45.00,
            'status' => 'completed',
        ]);

        SaleItem::create([
            'sale_id' => $sale1->id,
            'product_id' => $srvConsulta->id,
            'quantity' => 1,
            'unit_cost' => 0,
            'unit_price' => 80.00,
            'subtotal' => 80.00,
        ]);

        SaleItem::create([
            'sale_id' => $sale1->id,
            'product_id' => $prodVacunaSextuple->id,
            'product_lot_id' => $lotVacuna,
            'quantity' => 1,
            'unit_cost' => 45.00,
            'unit_price' => 110.00,
            'subtotal' => 110.00,
        ]);

        // Venta en Sucursal Norte
        $lotBravNorte = $inventoryService->deductStock(
            $whNorte->id,
            $prodBravecto->id,
            1,
            'sale',
            'VEN-00002',
            'Venta POS Sucursal Banzer',
            null,
            $vetNorte->id
        );

        $sale2 = Sale::create([
            'receipt_number' => 'VEN-00002',
            'branch_id' => $branchNorte->id,
            'warehouse_id' => $whNorte->id,
            'client_id' => $client2->id,
            'pet_id' => $pet3->id,
            'user_id' => $vetNorte->id,
            'client_name' => $client2->name,
            'client_nit' => $client2->ci_nit,
            'sale_date' => now()->subHours(5),
            'document_type' => 'Nota de Venta',
            'payment_method' => 'QR Simple',
            'subtotal' => 380.00,
            'discount' => 0,
            'total' => 380.00,
            'total_cost' => 165.00,
            'status' => 'completed',
        ]);

        SaleItem::create([
            'sale_id' => $sale2->id,
            'product_id' => $prodBravecto->id,
            'product_lot_id' => $lotBravNorte,
            'quantity' => 1,
            'unit_cost' => 165.00,
            'unit_price' => 260.00,
            'subtotal' => 260.00,
        ]);

        SaleItem::create([
            'sale_id' => $sale2->id,
            'product_id' => $srvBano->id,
            'quantity' => 1,
            'unit_cost' => 0,
            'unit_price' => 120.00,
            'subtotal' => 120.00,
        ]);
    }
}
