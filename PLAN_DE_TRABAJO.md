# Plan de Trabajo – Sistema de Gestión Veterinaria Multi-Sucursal (Bolivia)

**Stack:** Laravel 12 (API REST) · React 18 + TypeScript (SPA) · MySQL 8
**Entorno:** 100% Web · Despliegue Local (Servidor en red local / Laragon / XAMPP / Docker)
**País y Moneda:** Bolivia (Bolivianos `Bs.`, identificación `NIT / CI`, impuestos `IVA 13% / IT 3%`)

---

## 1. Decisiones de Negocio Definidas

| Aspecto | Definición adoptada |
|---|---|
| **País y normativa** | **Bolivia**: moneda en Bolivianos (`Bs.`), registro de **NIT / CI** y Razón Social en clientes y proveedores, soporte para Recibo/Nota de Venta interna y estructura lista para Facturación SIAT (SIN). |
| **Sucursales y almacenes** | **Creación dinámica ilimitada** de sucursales y almacenes (con opción de marcar un almacén como *Almacén Central*). Asignación de usuarios a una o varias sucursales y almacenes con roles específicos. |
| **Precios y costos** | **Precio de venta único** a nivel empresa + registro obligatorio del **precio de compra** en cada producto y en cada entrada de proveedor (con historial de costos y cálculo automático de margen de ganancia). |
| **Costeo y salida de stock** | **Costo Promedio Ponderado (CPP)** para valorización contable (estándar aceptado en Bolivia) combinado con **FEFO** (*First Expired, First Out*: primero en vencer, primero en salir) para medicamentos y vacunas. |
| **Conectividad** | **100% Web** (sin complejidad de sincronización offline). |
| **Portal de clientes** | **Excluido** de este alcance (enfocado 100% en la operación interna de la veterinaria). |
| **Infraestructura** | **Local** (desarrollo y despliegue inicial en servidor local / LAN de la veterinaria, fácil de migrar a VPS/Nube en el futuro). |

---

## 2. Arquitectura Técnica (Entorno Local)

```mermaid
flowchart LR
    U["PCs / Tablets en Sucursales (Navegador Web)"] -->|"HTTP/HTTPS (Red Local / VPN)"| FE["React 18 SPA (Vite + TypeScript)"]
    FE -->|"REST API + Sanctum"| BE["Laravel 12 API (PHP 8.3)"]
    BE --> DB[("MySQL 8 (InnoDB)")]
    BE --> FS["Storage Local (Radiografías, PDFs, Recetas)"]
```

| Capa | Tecnología | Justificación para despliegue local |
|---|---|---|
| **Backend** | Laravel 12, PHP 8.3 | API REST modular, colas en base de datos (`database` driver) para no depender de Redis en local |
| **Autenticación y Permisos** | Laravel Sanctum + `spatie/laravel-permission` | Control de acceso por rol y asignación por sucursal/almacén |
| **Auditoría** | `spatie/laravel-activitylog` | Bitácora de cambios en precios de compra/venta, ajustes de stock y anulaciones |
| **PDF y Reportes** | `barryvdh/laravel-dompdf` + `maatwebsite/excel` | Recetas, carnet de vacunas, órdenes de compra, kardex y reportes en PDF/Excel |
| **Frontend** | React 18 + TypeScript + Vite | SPA rápida y ligera |
| **Estado y Formularios** | TanStack Query + Zustand + React Hook Form + Zod | Manejo de caché, sucursal activa y validación estricta |
| **UI** | Tailwind CSS + shadcn/ui + FullCalendar + Recharts | Tablas rápidas, agenda visual de citas y gráficos gerenciales |
| **Base de Datos** | MySQL 8 | Transacciones ACID y bloqueo de filas (`FOR UPDATE`) para exactitud del stock |
| **Servidor Local** | Laragon / XAMPP o Docker Compose | Fácil instalación y respaldo en máquina Windows o Linux local |

### 2.1 Estrategia Multi-Sucursal y Gestión de Usuarios
1. **Gestión dinámica de Sucursales (`branches`)**: Un administrador puede crear/editar/activar sucursales en cualquier momento (nombre, código, NIT, dirección, teléfono, ciudad, si es casa matriz).
2. **Gestión dinámica de Almacenes (`warehouses`)**: Cada sucursal puede tener **1 o más almacenes** (ej. *Almacén Central*, *Farmacia Sucursal Norte*, *Consultorio 1*).
3. **Asignación Usuario ↔ Sucursales (`branch_user`)**:
   - Al crear un usuario se le asigna su **rol** (Administrador, Encargado de Sucursal, Veterinario, Cajero, Almacenero, Recepcionista, Groomer) y **a qué sucursales tiene acceso**, definiendo una sucursal por defecto.
   - Si un usuario tiene acceso a varias sucursales, verá un **selector de sucursal activa** en la barra superior de React (enviando el header `X-Branch-Id` en cada petición).
   - El Administrador General puede ver cualquier sucursal o el **consolidado de todas**.

---

## 3. Mapa de Módulos del Sistema

```mermaid
flowchart TB
    subgraph Base["1. Núcleo y Seguridad"]
        M1["M1. Usuarios, Roles y Asignación de Sucursales"]
        M2["M2. Gestión de Sucursales y Almacenes"]
    end
    subgraph Logistica["2. Inventario y Proveedores"]
        M3["M3. Catálogo de Productos (Precio Compra/Venta) y Servicios"]
        M4["M4. Proveedores, Órdenes de Compra y Entradas"]
        M5["M5. Inventario por Almacén, Lotes, Vencimientos y Kardex"]
        M6["M6. Transferencias entre Almacenes/Sucursales"]
    end
    subgraph Clinica["3. Área Clínica y Servicios"]
        M7["M7. Clientes (NIT/CI) y Mascotas"]
        M8["M8. Agenda de Citas y Sala de Espera"]
        M9["M9. Historia Clínica, Recetas e Insumos"]
        M10["M10. Vacunación y Desparasitación"]
        M11["M11. Hospitalización, Cirugías y Laboratorio"]
        M12["M12. Peluquería (Grooming) y Guardería"]
    end
    subgraph Comercial["4. Ventas, Caja y Reportes"]
        M13["M13. Punto de Venta (POS) y Comprobantes"]
        M14["M14. Caja Chica, Arqueo y Cuentas por Cobrar/Pagar"]
        M15["M15. Dashboard y Reportes Gerenciales"]
    end

    M4 -->|"Actualiza stock y precio de compra"| M5
    M5 <-->|"Envío / Recepción"| M6
    M9 -->|"Descuenta insumos y genera cargo"| M13
    M13 -->|"Descuenta stock"| M5
    M13 -->|"Registra ingreso"| M14
```

### 3.1 Detalle Funcional por Módulo

#### M1. Seguridad, Usuarios y Permisos por Sucursal
- CRUD de usuarios con asignación a **una o múltiples sucursales**.
- Roles predefinidos y personalizables: *Super Admin*, *Gerente de Sucursal*, *Veterinario*, *Almacenero*, *Cajero/Recepcionista*, *Peluquero*.
- Restricción automática: un usuario solo puede vender, mover stock o atender citas en las sucursales que tiene asignadas.
- Auditoría completa de acciones críticas.

#### M2. Sucursales y Almacenes
- Creación y configuración de sucursales (Casa Matriz, Sucursal 1, Sucursal 2, etc.).
- Creación de almacenes vinculados a una sucursal (tipo: *Central/Distribuidor*, *Tienda/Farmacia*, *Interno/Consultorio*).
- Configuración de datos de la empresa en Bolivia (NIT, Razón Social, moneda `Bs.`, logos para recetas y comprobantes).

#### M3. Catálogo de Productos y Servicios (Precio Único + Precio de Compra)
- **Productos**: SKU, código de barras, nombre comercial, principio activo, categoría (medicamento, vacuna, alimento, accesorio, insumo médico), laboratorio/marca, unidad de medida.
- **Precios y costos**:
  - `purchase_price` (**Precio de compra referencial / último costo** en Bs.).
  - `average_cost` (**Costo promedio ponderado** calculado automáticamente en cada entrada).
  - `sale_price` (**Precio de venta único** en Bs. para todas las sucursales).
  - Visualización automática del **% de margen de utilidad** y alerta si el precio de compra sube y reduce el margen.
- Flags: controla lote/vencimiento, uso interno clínico, stock mínimo global y por almacén.
- **Servicios**: consultas, cirugías, ecografías, baños, cortes, internación por día (precio único en Bs.).

#### M4. Proveedores y Registro de Entradas de Mercancía
- **Proveedores**: Razón social, **NIT**, nombre de contacto, teléfono/WhatsApp, dirección, ciudad, días de crédito, catálogo de productos que provee.
- **Orden de Compra (OC)** (opcional o previa a la entrada): selección de proveedor, almacén destino, productos, cantidades y precio de compra pactado.
- **Registro de Entrada de Proveedor (Recepción / Compra)**:
  - Puede hacerse a partir de una Orden de Compra o como **entrada directa** con la factura/nota del proveedor.
  - Selección del **almacén receptor** (ej. Almacén Central o directo a una sucursal).
  - Número de factura/nota de remisión del proveedor y fecha.
  - Por cada ítem ingresado: **cantidad, bonificación (si aplica), precio de compra unitario en Bs., descuento, número de lote y fecha de vencimiento**.
  - Al confirmar la entrada:
    1. Suma el stock en el almacén y lote correspondiente.
    2. Actualiza el **último precio de compra** y recalcula el **costo promedio ponderado** del producto.
    3. Guarda el **historial de precios de compra** por proveedor.
    4. Registra el movimiento en el **Kardex**.
    5. Genera la **Cuenta por Pagar** (si fue a crédito) o el pago al contado.
- **Devoluciones a proveedor** por productos dañados o vencidos.

#### M5. Inventario por Almacén, Lotes y Kardex
- Consulta de stock en tiempo real filtrada por sucursal, almacén, categoría, lote y estado de vencimiento.
- **Semáforo de vencimientos**: vencidos (rojo), por vencer en ≤ 30/60/90 días (amarillo), vigentes (verde).
- **Kardex físico y valorado** por producto y almacén (entradas, salidas, costo unitario, costo total y saldo).
- **Ajustes de inventario** (entradas/salidas por merma, rotura, vencimiento o conteo físico) con motivo obligatorio y usuario responsable.
- Alertas de **stock mínimo / reposición** por almacén.

#### M6. Transferencias entre Almacenes y Sucursales
- Flujo completo para abastecer sucursales desde el Almacén Central (o entre sucursales):
  1. **Solicitud / Envío**: el almacén origen selecciona productos, lotes y cantidades → el stock pasa a estado *En Tránsito*.
  2. **Recepción en destino**: el usuario asignado a la sucursal destino verifica y confirma la recepción (total o con observaciones) → el stock ingresa al almacén destino.
- Documento PDF de guía de traspaso con firmas de entregado/recibido.

#### M7. Clientes (Propietarios) y Pacientes (Mascotas)
- **Propietario**: nombres, apellidos, **CI / NIT**, Razón Social para facturación, teléfono/WhatsApp, dirección, zona/ciudad.
- **Mascota**: nombre, especie (canino, felino, exótico, etc.), raza, sexo, fecha de nacimiento/edad, peso actual, color, microchip, esterilizado, alergias, foto y estado (activo/fallecido).
- Historial unificado accesible desde **cualquier sucursal**.

#### M8. Agenda de Citas y Sala de Espera
- Calendario diario/semanal por sucursal y por veterinario o peluquero.
- Estados de cita: *Programada*, *En sala de espera*, *En consultorio*, *Finalizada*, *Cancelada*.
- Recordatorios por WhatsApp (enlace directo `wa.me` con plantilla prellenada o API).

#### M9. Historia Clínica, Recetas y Consumo de Insumos
- Atención clínica con formato **SOAP** (Motivo de consulta, Anamnesis, Signos vitales: Peso, T°, FC, FR, Mucosas, TLLC; Examen físico, Diagnóstico, Tratamiento).
- **Descarga de insumos clínicos**: los medicamentos/insumos aplicados en consulta descuentan stock del almacén de la sucursal (sugiriendo el lote más próximo a vencer - FEFO) y se envían como **cargos pendientes de cobro** al POS de esa sucursal.
- **Receta médica en PDF** lista para imprimir o enviar por WhatsApp.
- Adjuntos: imágenes de ecografías, rayos X, PDFs de análisis.

#### M10. Vacunación y Desparasitación
- Registro de vacuna/desparasitante aplicado (vinculado al producto y lote del inventario), peso, fecha de aplicación y **fecha de próxima dosis**.
- Emisión de **Carnet de Vacunación en PDF**.
- Lista diaria de mascotas con vacunas o controles próximos a vencer para seguimiento.

#### M11. Hospitalización, Cirugías y Laboratorio
- **Hospitalización**: control de jaulas/caniles por sucursal, hoja de evolución, medicación por horario e insumos consumidos por día.
- **Cirugías**: protocolo quirúrgico/anestésico, consentimiento informado en PDF para firma e insumos utilizados.
- **Laboratorio / Exámenes**: solicitud y registro de resultados (hemograma, química sanguínea, coproparasitológico, etc.) con plantillas.

#### M12. Peluquería (Grooming) y Guardería/Hotel
- Orden de servicio de baño/corte (estado del pelaje, presencia de parásitos, observaciones, groomer asignado) y envío directo a caja.
- Control de estadía por días en guardería/hotel.

#### M13. Punto de Venta (POS) y Comprobantes
- Pantalla ágil de venta por sucursal (búsqueda por nombre o lector de código de barras).
- Cobro unificado de:
  - Productos de tienda/farmacia (valida stock del almacén de venta de esa sucursal y aplica FEFO).
  - Servicios clínicos, cirugías, hospitalización y peluquería pendientes del cliente.
- Precios de venta únicos con opción de descuento autorizado por rol.
- Métodos de pago usados en Bolivia: **Efectivo (Bs.)**, **QR Simple (banca móvil)**, **Transferencia bancaria**, **Tarjeta** o **Pago mixto**.
- Emisión de **Nota de Venta / Recibo** en formato ticket térmico (80mm) o media carta (y arquitectura desacoplada por si luego conectan facturación electrónica SIAT).

#### M14. Caja y Cuentas por Cobrar / Pagar
- **Apertura y cierre de caja** por turno/usuario en cada sucursal.
- Registro de ingresos/gastos menores de caja chica.
- **Arqueo de caja** separando Efectivo, QR, Transferencias y Tarjetas.
- Control de **Cuentas por Pagar** a proveedores (facturas pendientes de entradas de almacén y registro de pagos).
- Control de **Cuentas por Cobrar** a clientes (atenciones o ventas con saldo pendiente).

#### M15. Dashboard y Reportes Gerenciales
- Filtros por **sucursal individual o consolidado general**, y por rango de fechas:
  - Ventas diarias/mensuales y **utilidad bruta** (`Precio de Venta - Costo Promedio / Precio de Compra`).
  - Inventario valorado por almacén (a costo de compra y a precio de venta).
  - Entradas de proveedores y comparativo de **evolución de precios de compra** por producto/proveedor.
  - Productos con bajo stock y próximos a vencer.
  - Productividad por veterinario/peluquero y servicios más solicitados.
- Exportación a **Excel y PDF**.

---

## 4. Modelo de Datos Principal (MySQL 8)

```mermaid
erDiagram
    USERS ||--o{ BRANCH_USER : "acceso por sucursal"
    BRANCHES ||--o{ BRANCH_USER : "usuarios asignados"
    BRANCHES ||--o{ WAREHOUSES : "tiene almacenes"
    PRODUCTS ||--o{ PRODUCT_LOTS : "controla lotes"
    WAREHOUSES ||--o{ WAREHOUSE_STOCKS : "stock actual"
    PRODUCTS ||--o{ WAREHOUSE_STOCKS : "en almacen"
    PRODUCT_LOTS ||--o{ WAREHOUSE_STOCKS : "por lote"
    SUPPLIERS ||--o{ PURCHASE_ORDERS : "ordenes compra"
    SUPPLIERS ||--o{ PURCHASE_ENTRIES : "entradas proveedor"
    WAREHOUSES ||--o{ PURCHASE_ENTRIES : "ingresa a"
    PURCHASE_ENTRIES ||--o{ PURCHASE_ENTRY_ITEMS : "detalle + precio compra"
    WAREHOUSES ||--o{ INVENTORY_MOVEMENTS : "kardex"
    WAREHOUSES ||--o{ STOCK_TRANSFERS : "origen / destino"
    CLIENTS ||--o{ PETS : "propietario de"
    PETS ||--o{ CONSULTATIONS : "historial clinico"
    BRANCHES ||--o{ SALES : "ventas sucursal"
    BRANCHES ||--o{ CASH_REGISTERS : "cajas sucursal"

    PRODUCTS {
        bigint id PK
        string sku
        string barcode
        string name
        string unit
        decimal purchase_price "Ultimo precio de compra (Bs.)"
        decimal average_cost "Costo promedio ponderado (Bs.)"
        decimal sale_price "Precio de venta unico (Bs.)"
        boolean track_lot
        int min_stock
    }

    PURCHASE_ENTRIES {
        bigint id PK
        bigint supplier_id FK
        bigint warehouse_id FK
        bigint user_id FK
        string invoice_number "Factura/Nota proveedor"
        date entry_date
        decimal total_amount "Total compra (Bs.)"
        string payment_status "paid, pending, partial"
    }

    PURCHASE_ENTRY_ITEMS {
        bigint id PK
        bigint purchase_entry_id FK
        bigint product_id FK
        bigint product_lot_id FK
        string lot_number
        date expiration_date
        decimal quantity
        decimal unit_purchase_price "Precio de compra unitario (Bs.)"
        decimal subtotal
    }
```

---

## 5. Cronograma de Implementación (Por Fases)

Organizado en **6 fases incrementales** para poder probar cada módulo en entorno local conforme se construye:

```mermaid
flowchart LR
    F1["Fase 1: Base, Sucursales y Usuarios (2 sem)"] --> F2["Fase 2: Productos, Proveedores e Inventario (3 sem)"]
    F2 --> F3["Fase 3: Clientes, Mascotas y Clínica (3 sem)"]
    F3 --> F4["Fase 4: POS, Caja y Peluquería (2 sem)"]
    F4 --> F5["Fase 5: Reportes y Dashboard (1.5 sem)"]
    F5 --> F6["Fase 6: Pruebas y Puesta en Marcha Local (1.5 sem)"]
```

| Fase | Módulos a Desarrollar | Duración estimada | Entregable funcional |
|---|---|---|---|
| **Fase 1: Núcleo, Sucursales y Usuarios** | Setup Laravel + React + MySQL; Login; Roles y Permisos; CRUD de Sucursales; CRUD de Almacenes; Asignación de Usuarios a Sucursales; Selector de sucursal activa. | **2 semanas** | Sistema base donde el Admin crea sucursales, almacenes y usuarios con permisos por sucursal. |
| **Fase 2: Catálogo, Proveedores e Inventario** | Productos (precio de compra, costo promedio, precio de venta único) y Servicios; Proveedores (NIT); **Registro de Entradas de Proveedores** (lotes, vencimientos, actualización de precio de compra); Stock por almacén; **Kardex**; Transferencias entre almacenes; Ajustes de stock. | **3 semanas** | Control total de almacenes, ingresos de proveedores, costos de compra y traspasos a sucursales. |
| **Fase 3: Clientes, Pacientes y Clínica** | Clientes (CI/NIT) y Mascotas; Agenda de citas; Historia clínica SOAP; Recetas PDF; Consumo de insumos en consulta; Vacunación y Desparasitación (carnet PDF); Hospitalización y Cirugías. | **3 semanas** | Atención veterinaria completa conectada al inventario de cada sucursal. |
| **Fase 4: Ventas (POS), Caja y Servicios** | Punto de Venta (POS) por sucursal; Cobro de productos y cargos clínicos (Efectivo, QR, Transferencia, Tarjeta); Recibo/Nota de venta en PDF (80mm/Carta); Apertura, arqueo y cierre de Caja; Cuentas por cobrar y por pagar; Peluquería. | **2 semanas** | Facturación/cobro en sucursal, control de caja diario y pago a proveedores. |
| **Fase 5: Reportes y Dashboard** | Dashboard por sucursal y consolidado; Reporte de utilidad (precio venta vs. precio compra); Kardex valorado; Alertas de stock mínimo y vencimientos; Historial de compras por proveedor; Exportación a Excel/PDF. | **1.5 semanas** | Panel gerencial para control financiero y logístico de todas las sucursales. |
| **Fase 6: QA y Despliegue Local** | Pruebas integrales de flujo completo; Carga inicial de catálogo/stock desde Excel; Configuración en el servidor local de la veterinaria y capacitación. | **1.5 semanas** | Sistema listo y operando en red local. |

**Tiempo total estimado:** **13 semanas** (~3 meses de desarrollo enfocado, al no requerir modo offline, precios múltiples ni portal externo de clientes).

---

## 6. Estructura del Proyecto a Construir en tu Workspace

Si deseas que comencemos a programar el sistema ahora mismo en esta carpeta (`c:\Users\migue\Desktop\marketing\veterinaria`), crearemos la siguiente estructura limpia:

```text
veterinaria/
├── backend/                 # Proyecto Laravel 12 (API REST + MySQL)
│   ├── app/
│   │   ├── Models/          # Branch, Warehouse, User, Product, Supplier, PurchaseEntry, Stock...
│   │   ├── Services/        # InventoryService (CPP + FEFO + Kardex transaccional)
│   │   └── Http/Controllers/Api/
│   ├── database/
│   │   ├── migrations/      # Esquema completo MySQL
│   │   └── seeders/         # Roles, Admin inicial, Sucursal Matriz y Almacén Central
├── frontend/                # Proyecto React 18 + TypeScript + Vite + Tailwind
│   └── src/
│       ├── context/         # AuthContext + ActiveBranchContext (selector de sucursal)
│       ├── pages/           # Sucursales, Usuarios, Almacenes, Productos, Compras, Inventario, Clínica, POS...
│       └── services/        # Cliente Axios con interceptor X-Branch-Id
└── PLAN_DE_TRABAJO.md       # Este documento actualizado
```

> [!IMPORTANT]
> **¿Comenzamos con la Fase 1 y Fase 2 en código?**
> Puedes hacer clic en **Proceed** (o indicarme por chat) para que inicialice la estructura del proyecto (`backend` en Laravel y `frontend` en React), configure las migraciones de MySQL (sucursales, usuarios por sucursal, almacenes, productos con precio de compra/venta, entradas de proveedores, inventario y clínica) y deje funcional la base en tu entorno local.
