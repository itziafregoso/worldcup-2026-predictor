@echo off
echo ============================================
echo  WorldCup 2026 Predictor - Frontend React
echo ============================================
cd /d "%~dp0frontend"
echo Instalando dependencias npm...
npm install
echo.
echo Iniciando servidor Vite en http://localhost:5173
echo.
npm run dev
pause
