<?php

use App\Http\Controllers\Api\VeterinaryErpController;
use Illuminate\Support\Facades\Route;

Route::post('/login', [VeterinaryErpController::class, 'login']);
Route::get('/me', [VeterinaryErpController::class, 'me']);

Route::get('/dashboard', [VeterinaryErpController::class, 'dashboard']);

// Sucursales, Almacenes y Usuarios
Route::get('/branches', [VeterinaryErpController::class, 'branches']);
Route::post('/branches', [VeterinaryErpController::class, 'storeBranch']);
Route::put('/branches/{branch}', [VeterinaryErpController::class, 'updateBranch']);

Route::get('/warehouses', [VeterinaryErpController::class, 'warehouses']);
Route::post('/warehouses', [VeterinaryErpController::class, 'storeWarehouse']);
Route::put('/warehouses/{warehouse}', [VeterinaryErpController::class, 'updateWarehouse']);

Route::get('/users', [VeterinaryErpController::class, 'users']);
Route::post('/users', [VeterinaryErpController::class, 'storeUser']);
Route::put('/users/{user}', [VeterinaryErpController::class, 'updateUser']);

// Catálogo de Productos y Servicios (Precio Compra + Precio Venta Único)
Route::get('/categories', [VeterinaryErpController::class, 'categories']);
Route::post('/categories', [VeterinaryErpController::class, 'storeCategory']);
Route::get('/products', [VeterinaryErpController::class, 'products']);
Route::post('/products', [VeterinaryErpController::class, 'storeProduct']);
Route::put('/products/{product}', [VeterinaryErpController::class, 'updateProduct']);
Route::delete('/products/{product}', [VeterinaryErpController::class, 'destroyProduct']);

// Proveedores y Entradas de Proveedor
Route::get('/suppliers', [VeterinaryErpController::class, 'suppliers']);
Route::post('/suppliers', [VeterinaryErpController::class, 'storeSupplier']);
Route::get('/purchase-entries', [VeterinaryErpController::class, 'purchaseEntries']);
Route::post('/purchase-entries', [VeterinaryErpController::class, 'storePurchaseEntry']);

// Inventario, Kardex, Ajustes y Transferencias entre Almacenes
Route::get('/warehouse-stocks', [VeterinaryErpController::class, 'warehouseStocks']);
Route::get('/kardex', [VeterinaryErpController::class, 'kardex']);
Route::get('/stock-transfers', [VeterinaryErpController::class, 'stockTransfers']);
Route::post('/stock-transfers', [VeterinaryErpController::class, 'storeStockTransfer']);
Route::post('/stock-adjustments', [VeterinaryErpController::class, 'adjustStock']);

// Clientes, Mascotas, Agenda y Clínica
Route::get('/clients', [VeterinaryErpController::class, 'clients']);
Route::post('/clients', [VeterinaryErpController::class, 'storeClient']);
Route::get('/pets', [VeterinaryErpController::class, 'pets']);
Route::post('/pets', [VeterinaryErpController::class, 'storePet']);

Route::get('/appointments', [VeterinaryErpController::class, 'appointments']);
Route::post('/appointments', [VeterinaryErpController::class, 'storeAppointment']);
Route::patch('/appointments/{appointment}/status', [VeterinaryErpController::class, 'updateAppointmentStatus']);

Route::get('/consultations', [VeterinaryErpController::class, 'consultations']);
Route::post('/consultations', [VeterinaryErpController::class, 'storeConsultation']);

// Punto de Venta (POS) y Caja
Route::get('/sales', [VeterinaryErpController::class, 'sales']);
Route::post('/sales', [VeterinaryErpController::class, 'storeSale']);
Route::get('/cash-registers', [VeterinaryErpController::class, 'cashRegisters']);
Route::post('/cash-registers/open', [VeterinaryErpController::class, 'openCashRegister']);
Route::post('/cash-registers/{cashRegister}/close', [VeterinaryErpController::class, 'closeCashRegister']);
Route::get('/cash-movements', [VeterinaryErpController::class, 'cashMovements']);
Route::post('/cash-movements', [VeterinaryErpController::class, 'storeCashMovement']);

// Roles y Permisos Granulares
Route::get('/roles', [VeterinaryErpController::class, 'roles']);
Route::post('/roles', [VeterinaryErpController::class, 'storeRole']);
Route::put('/roles/{role}', [VeterinaryErpController::class, 'updateRole']);
Route::delete('/roles/{role}', [VeterinaryErpController::class, 'destroyRole']);

// Configuración de Métodos de Pago y QR Simple
Route::get('/settings/qr', [VeterinaryErpController::class, 'getQrSettings']);
Route::post('/settings/qr', [VeterinaryErpController::class, 'saveQrSettings']);

