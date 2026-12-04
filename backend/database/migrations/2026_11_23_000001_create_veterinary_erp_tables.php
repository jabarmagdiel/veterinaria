<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Branches (Sucursales)
        Schema::create('branches', function (Blueprint $table) {
            $table->id();
            $table->string('code', 20)->unique();
            $table->string('name');
            $table->string('nit', 30)->nullable();
            $table->string('city', 80)->default('Santa Cruz');
            $table->string('address')->nullable();
            $table->string('phone', 50)->nullable();
            $table->string('manager_name')->nullable();
            $table->boolean('is_main')->default(false);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        // Extend users with role, phone, active status, default_branch_id, api_token
        Schema::table('users', function (Blueprint $table) {
            $table->string('role', 40)->default('veterinario')->after('email'); // super_admin, gerente_sucursal, veterinario, almacenero, cajero, peluquero
            $table->string('phone', 40)->nullable()->after('role');
            $table->string('ci_nit', 30)->nullable()->after('phone');
            $table->foreignId('default_branch_id')->nullable()->after('ci_nit')->constrained('branches')->nullOnDelete();
            $table->boolean('is_active')->default(true)->after('default_branch_id');
            $table->string('api_token', 80)->nullable()->unique()->after('remember_token');
        });

        // Pivot: Usuarios asignados a sucursales
        Schema::create('branch_user', function (Blueprint $table) {
            $table->id();
            $table->foreignId('branch_id')->constrained('branches')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('branch_role', 40)->nullable();
            $table->timestamps();
            $table->unique(['branch_id', 'user_id']);
        });

        // 2. Warehouses (Almacenes por sucursal o almacén central)
        Schema::create('warehouses', function (Blueprint $table) {
            $table->id();
            $table->foreignId('branch_id')->constrained('branches')->cascadeOnDelete();
            $table->string('code', 25)->unique();
            $table->string('name');
            $table->string('type', 30)->default('sucursal'); // central, farmacia, consultorio, deposito
            $table->string('description')->nullable();
            $table->boolean('is_central')->default(false);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        // 3. Categories & Products / Services (Precio venta único + Precio compra)
        Schema::create('categories', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('type', 20)->default('product'); // product, service
            $table->string('description')->nullable();
            $table->timestamps();
        });

        Schema::create('products', function (Blueprint $table) {
            $table->id();
            $table->foreignId('category_id')->nullable()->constrained('categories')->nullOnDelete();
            $table->string('sku', 40)->unique();
            $table->string('barcode', 60)->nullable()->index();
            $table->string('name');
            $table->string('type', 20)->default('product'); // product, service
            $table->string('brand')->nullable();
            $table->string('active_ingredient')->nullable();
            $table->string('unit', 30)->default('Unidad'); // Unidad, Frasco, Caja, Dosis, Kg, Servicio
            $table->decimal('purchase_price', 14, 2)->default(0); // Último precio de compra (Bs.)
            $table->decimal('average_cost', 14, 2)->default(0);   // Costo promedio ponderado (Bs.)
            $table->decimal('sale_price', 14, 2)->default(0);     // Precio de venta único (Bs.)
            $table->integer('min_stock')->default(5);
            $table->boolean('track_lot')->default(true);
            $table->boolean('requires_prescription')->default(false);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        // 4. Product Lots & Stock per Warehouse
        Schema::create('product_lots', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_id')->constrained('products')->cascadeOnDelete();
            $table->string('lot_number', 60);
            $table->date('expiration_date')->nullable();
            $table->decimal('unit_purchase_price', 14, 2)->default(0);
            $table->timestamps();
            $table->unique(['product_id', 'lot_number']);
        });

        Schema::create('warehouse_stocks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('warehouse_id')->constrained('warehouses')->cascadeOnDelete();
            $table->foreignId('product_id')->constrained('products')->cascadeOnDelete();
            $table->foreignId('product_lot_id')->nullable()->constrained('product_lots')->nullOnDelete();
            $table->decimal('quantity', 14, 2)->default(0);
            $table->timestamps();
            $table->index(['warehouse_id', 'product_id']);
        });

        // 5. Suppliers (Proveedores) & Purchase Entries (Registro de entradas de proveedor)
        Schema::create('suppliers', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('business_name')->nullable(); // Razón Social
            $table->string('nit', 30)->nullable();
            $table->string('contact_name')->nullable();
            $table->string('phone', 50)->nullable();
            $table->string('email')->nullable();
            $table->string('city', 80)->default('Santa Cruz');
            $table->string('address')->nullable();
            $table->integer('credit_days')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('purchase_entries', function (Blueprint $table) {
            $table->id();
            $table->string('code', 30)->unique();
            $table->foreignId('supplier_id')->constrained('suppliers')->restrictOnDelete();
            $table->foreignId('warehouse_id')->constrained('warehouses')->restrictOnDelete();
            $table->foreignId('branch_id')->constrained('branches')->restrictOnDelete();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('invoice_number', 50)->nullable(); // Nro Factura/Nota Proveedor
            $table->date('entry_date');
            $table->string('payment_method', 30)->default('Contado'); // Contado, Crédito, Transferencia, QR
            $table->string('payment_status', 20)->default('paid'); // paid, pending, partial
            $table->decimal('total_amount', 14, 2)->default(0);
            $table->decimal('paid_amount', 14, 2)->default(0);
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('purchase_entry_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('purchase_entry_id')->constrained('purchase_entries')->cascadeOnDelete();
            $table->foreignId('product_id')->constrained('products')->restrictOnDelete();
            $table->foreignId('product_lot_id')->nullable()->constrained('product_lots')->nullOnDelete();
            $table->string('lot_number', 60)->nullable();
            $table->date('expiration_date')->nullable();
            $table->decimal('quantity', 14, 2);
            $table->decimal('bonus_quantity', 14, 2)->default(0);
            $table->decimal('unit_purchase_price', 14, 2); // Precio de compra registrado (Bs.)
            $table->decimal('previous_purchase_price', 14, 2)->default(0);
            $table->decimal('new_sale_price', 14, 2)->nullable();
            $table->decimal('subtotal', 14, 2);
            $table->timestamps();
        });

        // 6. Stock Transfers between Warehouses / Branches
        Schema::create('stock_transfers', function (Blueprint $table) {
            $table->id();
            $table->string('code', 30)->unique();
            $table->foreignId('from_warehouse_id')->constrained('warehouses')->restrictOnDelete();
            $table->foreignId('to_warehouse_id')->constrained('warehouses')->restrictOnDelete();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('received_by')->nullable()->constrained('users')->nullOnDelete();
            $table->date('transfer_date');
            $table->string('status', 25)->default('completed'); // in_transit, completed, cancelled
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('stock_transfer_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('stock_transfer_id')->constrained('stock_transfers')->cascadeOnDelete();
            $table->foreignId('product_id')->constrained('products')->restrictOnDelete();
            $table->foreignId('product_lot_id')->nullable()->constrained('product_lots')->nullOnDelete();
            $table->decimal('quantity', 14, 2);
            $table->decimal('unit_cost', 14, 2)->default(0);
            $table->timestamps();
        });

        // 7. Kardex (Inventory Movements)
        Schema::create('inventory_movements', function (Blueprint $table) {
            $table->id();
            $table->foreignId('warehouse_id')->constrained('warehouses')->cascadeOnDelete();
            $table->foreignId('product_id')->constrained('products')->cascadeOnDelete();
            $table->foreignId('product_lot_id')->nullable()->constrained('product_lots')->nullOnDelete();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('type', 30); // purchase_entry, sale, clinical_use, transfer_out, transfer_in, adjustment_in, adjustment_out
            $table->decimal('quantity', 14, 2); // + entrada, - salida
            $table->decimal('unit_cost', 14, 2)->default(0);
            $table->decimal('balance_after', 14, 2)->default(0);
            $table->string('reference_code', 50)->nullable();
            $table->string('notes')->nullable();
            $table->timestamps();
            $table->index(['warehouse_id', 'product_id', 'created_at']);
        });

        // 8. Clients (Propietarios) & Pets (Pacientes)
        Schema::create('clients', function (Blueprint $table) {
            $table->id();
            $table->foreignId('registered_branch_id')->nullable()->constrained('branches')->nullOnDelete();
            $table->string('name');
            $table->string('ci_nit', 30)->nullable()->index();
            $table->string('business_name')->nullable(); // Razón social para factura
            $table->string('phone', 50)->nullable();
            $table->string('email')->nullable();
            $table->string('address')->nullable();
            $table->string('city', 80)->default('Santa Cruz');
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('pets', function (Blueprint $table) {
            $table->id();
            $table->string('code', 25)->unique();
            $table->foreignId('client_id')->constrained('clients')->cascadeOnDelete();
            $table->string('name');
            $table->string('species', 40)->default('Canino'); // Canino, Felino, Ave, Exótico
            $table->string('breed', 80)->nullable();
            $table->string('sex', 15)->default('Macho'); // Macho, Hembra
            $table->date('birth_date')->nullable();
            $table->decimal('weight_kg', 8, 2)->nullable();
            $table->string('color', 60)->nullable();
            $table->string('microchip', 60)->nullable();
            $table->boolean('is_sterilized')->default(false);
            $table->text('allergies')->nullable();
            $table->string('status', 20)->default('activo'); // activo, hospitalizado, fallecido
            $table->timestamps();
        });

        // 9. Appointments (Agenda de Citas & Peluquería)
        Schema::create('appointments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('branch_id')->constrained('branches')->cascadeOnDelete();
            $table->foreignId('client_id')->constrained('clients')->cascadeOnDelete();
            $table->foreignId('pet_id')->constrained('pets')->cascadeOnDelete();
            $table->foreignId('veterinarian_id')->nullable()->constrained('users')->nullOnDelete();
            $table->dateTime('scheduled_at');
            $table->integer('duration_minutes')->default(30);
            $table->string('type', 30)->default('consulta'); // consulta, vacuna, cirugia, peluqueria, control, emergencia
            $table->string('status', 25)->default('programada'); // programada, en_espera, en_atencion, atendida, cancelada
            $table->string('reason')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        // 10. Clinical Consultations (SOAP + Vacunas + Insumos consumidos)
        Schema::create('consultations', function (Blueprint $table) {
            $table->id();
            $table->string('code', 30)->unique();
            $table->foreignId('branch_id')->constrained('branches')->restrictOnDelete();
            $table->foreignId('warehouse_id')->nullable()->constrained('warehouses')->nullOnDelete();
            $table->foreignId('pet_id')->constrained('pets')->cascadeOnDelete();
            $table->foreignId('client_id')->constrained('clients')->cascadeOnDelete();
            $table->foreignId('veterinarian_id')->nullable()->constrained('users')->nullOnDelete();
            $table->dateTime('consultation_date');
            $table->string('visit_type', 30)->default('consulta'); // consulta, vacunacion, desparasitacion, cirugia, hospitalizacion
            // Signos vitales
            $table->decimal('weight_kg', 8, 2)->nullable();
            $table->decimal('temperature_c', 5, 2)->nullable();
            $table->integer('heart_rate')->nullable();
            $table->integer('respiratory_rate')->nullable();
            // SOAP
            $table->text('reason')->nullable();
            $table->text('anamnesis')->nullable();
            $table->text('physical_exam')->nullable();
            $table->text('diagnosis')->nullable();
            $table->text('treatment')->nullable();
            $table->text('prescription')->nullable();
            $table->date('next_visit_date')->nullable();
            $table->string('next_visit_reason')->nullable();
            $table->boolean('billed')->default(false);
            $table->timestamps();
        });

        Schema::create('consultation_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('consultation_id')->constrained('consultations')->cascadeOnDelete();
            $table->foreignId('product_id')->constrained('products')->restrictOnDelete();
            $table->foreignId('product_lot_id')->nullable()->constrained('product_lots')->nullOnDelete();
            $table->decimal('quantity', 14, 2);
            $table->decimal('unit_price', 14, 2);
            $table->decimal('subtotal', 14, 2);
            $table->string('dosage')->nullable();
            $table->timestamps();
        });

        // 11. Cash Registers (Cajas por sucursal) & Sales (POS)
        Schema::create('cash_registers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('branch_id')->constrained('branches')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->restrictOnDelete();
            $table->dateTime('opened_at');
            $table->dateTime('closed_at')->nullable();
            $table->decimal('opening_amount', 14, 2)->default(0);
            $table->decimal('cash_sales', 14, 2)->default(0);
            $table->decimal('qr_sales', 14, 2)->default(0);
            $table->decimal('card_sales', 14, 2)->default(0);
            $table->decimal('transfer_sales', 14, 2)->default(0);
            $table->decimal('expenses_amount', 14, 2)->default(0);
            $table->decimal('closing_amount', 14, 2)->nullable();
            $table->string('status', 20)->default('open'); // open, closed
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('sales', function (Blueprint $table) {
            $table->id();
            $table->string('receipt_number', 30)->unique();
            $table->foreignId('branch_id')->constrained('branches')->restrictOnDelete();
            $table->foreignId('warehouse_id')->constrained('warehouses')->restrictOnDelete();
            $table->foreignId('cash_register_id')->nullable()->constrained('cash_registers')->nullOnDelete();
            $table->foreignId('client_id')->nullable()->constrained('clients')->nullOnDelete();
            $table->foreignId('pet_id')->nullable()->constrained('pets')->nullOnDelete();
            $table->foreignId('consultation_id')->nullable()->constrained('consultations')->nullOnDelete();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('client_name')->default('Sin Nombre');
            $table->string('client_nit', 30)->default('0');
            $table->dateTime('sale_date');
            $table->string('document_type', 25)->default('Nota de Venta'); // Nota de Venta, Factura
            $table->string('payment_method', 25)->default('Efectivo'); // Efectivo, QR Simple, Transferencia, Tarjeta
            $table->decimal('subtotal', 14, 2)->default(0);
            $table->decimal('discount', 14, 2)->default(0);
            $table->decimal('total', 14, 2)->default(0);
            $table->decimal('total_cost', 14, 2)->default(0); // Costo de venta para calcular ganancia
            $table->string('status', 20)->default('completed'); // completed, cancelled
            $table->timestamps();
        });

        Schema::create('sale_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('sale_id')->constrained('sales')->cascadeOnDelete();
            $table->foreignId('product_id')->constrained('products')->restrictOnDelete();
            $table->foreignId('product_lot_id')->nullable()->constrained('product_lots')->nullOnDelete();
            $table->decimal('quantity', 14, 2);
            $table->decimal('unit_cost', 14, 2)->default(0);  // Costo al momento de vender
            $table->decimal('unit_price', 14, 2);             // Precio de venta único
            $table->decimal('subtotal', 14, 2);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('sale_items');
        Schema::dropIfExists('sales');
        Schema::dropIfExists('cash_registers');
        Schema::dropIfExists('consultation_items');
        Schema::dropIfExists('consultations');
        Schema::dropIfExists('appointments');
        Schema::dropIfExists('pets');
        Schema::dropIfExists('clients');
        Schema::dropIfExists('inventory_movements');
        Schema::dropIfExists('stock_transfer_items');
        Schema::dropIfExists('stock_transfers');
        Schema::dropIfExists('purchase_entry_items');
        Schema::dropIfExists('purchase_entries');
        Schema::dropIfExists('suppliers');
        Schema::dropIfExists('warehouse_stocks');
        Schema::dropIfExists('product_lots');
        Schema::dropIfExists('products');
        Schema::dropIfExists('categories');
        Schema::dropIfExists('warehouses');
        Schema::dropIfExists('branch_user');
        Schema::table('users', function (Blueprint $table) {
            $table->dropConstrainedForeignId('default_branch_id');
            $table->dropColumn(['role', 'phone', 'ci_nit', 'is_active', 'api_token']);
        });
        Schema::dropIfExists('branches');
    }
};

