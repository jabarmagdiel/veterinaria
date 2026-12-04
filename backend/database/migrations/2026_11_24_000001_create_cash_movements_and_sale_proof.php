<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Agregar comprobante de pago fotográfico en sales
        if (!Schema::hasColumn('sales', 'payment_proof')) {
            Schema::table('sales', function (Blueprint $table) {
                $table->longText('payment_proof')->nullable()->after('payment_method');
            });
        }

        // 2. Crear tabla de movimientos de caja (Ingresos y Egresos)
        if (!Schema::hasTable('cash_movements')) {
            Schema::create('cash_movements', function (Blueprint $table) {
                $table->id();
                $table->foreignId('branch_id')->constrained('branches')->cascadeOnDelete();
                $table->foreignId('cash_register_id')->nullable()->constrained('cash_registers')->nullOnDelete();
                $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
                $table->string('type', 20); // ingreso, egreso
                $table->string('category', 80)->default('General'); // Venta POS, Gasto operativo, etc.
                $table->decimal('amount', 14, 2);
                $table->string('concept');
                $table->string('receipt_number', 50)->nullable();
                $table->longText('voucher_image')->nullable();
                $table->dateTime('movement_date')->useCurrent();
                $table->timestamps();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('cash_movements');
        if (Schema::hasColumn('sales', 'payment_proof')) {
            Schema::table('sales', function (Blueprint $table) {
                $table->dropColumn('payment_proof');
            });
        }
    }
};

