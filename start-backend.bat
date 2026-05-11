@echo off
echo ============================================
echo  WorldCup 2026 Predictor - Backend Flask
echo ============================================
cd /d "%~dp0backend"
echo Instalando dependencias Python...
pip install -r requirements.txt
echo.
echo Iniciando servidor Flask en http://localhost:5000
echo (El primer inicio puede tardar 1-2 minutos mientras entrena la IA)
echo.
python app.py
pause
