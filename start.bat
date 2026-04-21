@echo off
title Convergy Rep Command Center
echo.
echo  ========================================
echo   Convergy Rep Command Center v1.0
echo   Iniciando servidor local...
echo  ========================================
echo.

cd /d "%~dp0"

:: Abre o browser automaticamente depois de 2 segundos
start "" cmd /c "timeout /t 2 /nobreak >nul & start http://localhost:3000"

:: Inicia o servidor (bypass de execution policy)
powershell -ExecutionPolicy Bypass -Command "npx -y serve . -l 3000 -s"
