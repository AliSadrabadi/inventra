@echo off
chcp 65001 > nul
title Inventra - React Vite Frontend
color 0A

echo ========================================================
echo    سامانه هوشمند مدیریت انبار و لجستیک بحران مهررایا
echo              Inventra - React + Vite Frontend
echo ========================================================
echo.

cd /d "%~dp0frontend"

echo [1/2] بررسی وابستگی‌های Node.js...
if not exist "node_modules" (
    echo [اطلاع] وابستگی‌های npm در حال نصب...
    call npm install
)

echo [2/2] اجرای سرور توسعه فرانت‌اند در http://localhost:5173 ...
echo.
call npm run dev
pause
