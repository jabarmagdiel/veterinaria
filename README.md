# Sistema ERP Veterinaria Multi-Sucursal

Sistema integral para gestión clínica veterinaria, agenda de citas, inventario FEFO por lotes y almacenes, compras a proveedores, punto de venta (POS) con QR Simple, cajas y control de roles/permisos.

- **Frontend**: React 19 + TypeScript + Vite + Tailwind CSS (`frontend/`)
- **Backend**: Laravel 13 + PHP 8.3 API REST (`backend/`)

---

## Despliegue Gratuito (Vercel + Render)

### 1. Desplegar Backend en Render
1. Ingresa a [Render.com](https://render.com) e inicia sesión con tu cuenta de GitHub.
2. Haz clic en **New +** $\rightarrow$ **Blueprint** (recomendado) y selecciona el repositorio `jabarmagdiel/veterinaria`.
   - Render leerá automáticamente `render.yaml` y configurará el servicio Docker desde la carpeta `backend/`.
   - Si prefieres crearlo manualmente (**New +** $\rightarrow$ **Web Service**):
     - **Runtime**: `Docker`
     - **Root Directory**: `backend`
     - **Plan**: `Free`
     - **Health Check Path**: `/up`
3. **Base de datos (Opcional para persistencia permanente)**:
   - Por defecto el contenedor crea la base SQLite y ejecuta migraciones y datos demo automáticamente en el arranque.
   - Como el plan gratuito de Render reinicia el disco local cuando el servicio entra en reposo o se redespliega, si deseas **persistencia permanente gratuita** crea una base PostgreSQL gratuita en [Neon.tech](https://neon.tech) o [Supabase](https://supabase.com) y pega su cadena de conexión en la variable de entorno `DATABASE_URL` dentro de Render (el sistema detectará PostgreSQL automáticamente).
4. Copia la URL pública que te asigna Render (ejemplo: `https://veterinaria-backend.onrender.com`).

---

### 2. Desplegar Frontend en Vercel
1. Ingresa a [Vercel.com](https://vercel.com) e inicia sesión con GitHub.
2. Haz clic en **Add New...** $\rightarrow$ **Project** e importa el repositorio `jabarmagdiel/veterinaria`.
3. En la configuración del proyecto:
   - **Root Directory**: `frontend`
   - **Framework Preset**: `Vite`
4. En **Environment Variables**, agrega:
   - **Name**: `VITE_API_URL`
   - **Value**: `https://tu-servicio-en-render.onrender.com/api` *(reemplaza con tu URL real de Render)*
5. Haz clic en **Deploy**.
