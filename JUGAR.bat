@echo off
chcp 65001 >nul
title Rumbo Sonora
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Falta Node.js. Instala la version LTS desde https://nodejs.org y vuelve a abrir este archivo.
  pause
  exit /b 1
)
if not exist node_modules (
  echo Primera vez: instalando dependencias, tarda uno o dos minutos...
  call npm install
  if errorlevel 1 ( pause ^& exit /b 1 )
)
echo Abriendo el juego en tu navegador. Deja esta ventana abierta mientras juegas.
call npm run dev
pause
