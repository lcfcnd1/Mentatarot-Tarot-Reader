@echo off
setlocal
cd /d "%~dp0"
where node.exe >nul 2>nul || (
  echo Instala Node.js para iniciar MentaTarot.
  pause
  exit /b 1
)
if /i "%~1"=="iniciar" goto run
if /i "%~1"=="parar" goto run
if /i "%~1"=="estado" goto run
:menu
echo.
echo   MentaTarot - http://localhost:5173
echo   1. Iniciar y abrir en el navegador
echo   2. Parar
echo   3. Ver estado
echo   4. Salir del menu sin apagar la app
echo.
choice /c 1234 /n /m "Elegi una opcion: "
if errorlevel 4 exit /b
if errorlevel 3 (
  node scripts/local.mjs estado
) else if errorlevel 2 (
  node scripts/local.mjs parar
) else (
  node scripts/local.mjs iniciar && start "" "http://localhost:5173"
)
goto menu
:run
node scripts/local.mjs "%~1"
exit /b %errorlevel%
