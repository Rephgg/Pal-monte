@echo off
chcp 65001 >nul
title Pal' Monte - Inicio
setlocal
cd /d "%~dp0"

echo ============================================
echo   Pal' Monte - Comunidad ciclista de Ibague
echo ============================================
echo.

echo [1/4] Verificando Node.js...
where node >nul 2>&1
if errorlevel 1 (
    echo   [X] Node.js no esta instalado. Descargalo de https://nodejs.org
    goto :fin
)

echo [2/4] Verificando MySQL en el puerto 3306...
powershell -NoProfile -Command "try { (New-Object Net.Sockets.TcpClient).Connect('127.0.0.1', 3306) } catch { exit 1 }" >nul 2>&1
if errorlevel 1 (
    echo   [X] MySQL no esta encendido.
    echo       Inicia el servicio de MySQL, o MySQL desde el panel de XAMPP,
    echo       y vuelve a ejecutar este archivo.
    goto :fin
)

echo [3/4] Preparando el proyecto...
if not exist "backend\.env" call :crear_env
if not exist "frontend\.env" copy "frontend\.env.example" "frontend\.env" >nul
if not exist "backend\node_modules" (
    echo   Instalando dependencias del backend...
    call npm --prefix backend install
    if errorlevel 1 goto :error_npm
)
if not exist "frontend\node_modules" (
    echo   Instalando dependencias del frontend...
    call npm --prefix frontend install
    if errorlevel 1 goto :error_npm
)

echo [4/4] Abriendo la aplicacion...
start "Pal' Monte - API" /d "%~dp0backend" cmd /k npm run dev
start "Pal' Monte - Web" /d "%~dp0frontend" cmd /k npm run dev -- --open

echo.
echo   Web: http://localhost:5173
echo   API: http://localhost:3000/api/health
echo.
echo   Para detenerla, cierra las dos ventanas que se abrieron.
goto :fin

:crear_env
node -e "const f=require('fs'),c=require('crypto');f.writeFileSync('backend/.env',f.readFileSync('backend/.env.example','utf8').replace(/^JWT_SECRET=.*$/m,'JWT_SECRET='+c.randomBytes(48).toString('hex')))"
echo   Se creo backend\.env. Si tu MySQL tiene clave, escribela en DB_PASSWORD.
exit /b

:error_npm
echo   [X] No se pudieron instalar las dependencias. Revisa tu conexion a internet.

:fin
echo.
pause
