@echo off
title Server Lokal KDMP TUKUM MART
cd /d "%~dp0\.."

echo ==================================================
echo   KDMP TUKUM MART - SERVER LOKAL OFFLINE
echo ==================================================
echo.

if not exist "server.js" (
  echo [INFO] File production belum dibangun. Menjalankan build...
  call npm run build
  if %errorlevel% neq 0 (
    echo [ERROR] Build gagal. Periksa pesan error di atas.
    pause
    exit /b 1
  )
)

set NODE_ENV=production
echo Menjalankan server lokal di http://localhost:3000 ...
echo Jangan tutup jendela ini selama toko sedang beroperasi.
echo.

start "" /b cmd /c "timeout /t 2 /nobreak >nul && start http://localhost:3000"
node server.js
pause
