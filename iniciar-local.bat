@echo off
title VetERP Bolivia - Servidor Local (Laravel + React)
echo =========================================================
echo   Iniciando VetERP Bolivia Multi-Sucursal en Local
echo =========================================================
echo.
echo [1/2] Iniciando API Backend Laravel en http://127.0.0.1:8000 ...
start "VetERP Backend Laravel" cmd /k "cd /d %~dp0backend && php artisan serve --host=127.0.0.1 --port=8000"

echo [2/2] Iniciando Frontend React en http://localhost:5173 ...
start "VetERP Frontend React" cmd /k "cd /d %~dp0frontend && npm run dev"

echo.
echo Listo! Abre tu navegador en: http://localhost:5173
pause

