@echo off
title Instalasi Awal - KDMP TUKUM MART
cd /d "%~dp0\.."

echo ==================================================
echo   INSTALASI AWAL KDMP TUKUM MART (WINDOWS)
echo ==================================================
echo.

where node >nul 2>nul
if %errorlevel% neq 0 (
  echo [ERROR] Node.js belum terpasang di komputer ini.
  echo Silakan unduh dan pasang Node.js LTS v20 atau v22 dari https://nodejs.org
  pause
  exit /b 1
)

echo [1/4] Memasang paket aplikasi...
call npm install
if %errorlevel% neq 0 (
  echo [ERROR] Gagal memasang paket aplikasi.
  pause
  exit /b 1
)

echo.
echo [2/4] Membangun aplikasi production...
call npm run build
if %errorlevel% neq 0 (
  echo [ERROR] Build aplikasi gagal.
  pause
  exit /b 1
)

echo.
echo [3/4] Menyiapkan file konfigurasi lokal...
if not exist ".env" (
  copy ".env.example" ".env" >nul
  echo File .env dibuat dari .env.example
)

echo.
echo [4/4] Instalasi selesai!
echo Anda dapat menjalankan aplikasi menggunakan: scripts\start-windows.bat
echo Akun Admin pertama dapat dibuat melalui browser saat pertama kali dibuka
echo atau dengan perintah: npm run init-admin
echo.
pause
