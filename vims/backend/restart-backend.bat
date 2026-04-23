@echo off
echo ========================================
echo   Restarting VIMS Backend Server
echo ========================================
echo.

echo Stopping existing Node processes...
taskkill /IM node.exe /F 2>nul
if %errorlevel% == 0 (
    echo Node processes stopped.
) else (
    echo No Node processes found running.
)

echo.
echo Waiting 2 seconds...
timeout /t 2 /nobreak >nul

echo.
echo Starting backend server...
echo.
npm start
