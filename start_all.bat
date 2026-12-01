@echo off
chcp 65001 > nul
title Inventra - Launcher
color 0E

echo =======================================================================
echo          سامانه هوشمند مدیریت انبار و لجستیک بحران مهررایا
echo                     Inventra Full-Stack Runner
echo =======================================================================
echo.
echo در حال راه‌اندازی همزمان سرور جنگو (Backend) و فرانت‌اند ری‌اکت (Frontend)...
echo.

start "Inventra - Django Backend (Port 8000)" "%~dp0run_backend.bat"
timeout /t 3 /nobreak > nul

start "Inventra - React Frontend (Port 5173)" "%~dp0run_frontend.bat"
timeout /t 4 /nobreak > nul

echo باز کردن مرورگر در آدرس سامانه...
start http://localhost:5173

echo.
echo =======================================================================
echo [موفق] سامانه‌ها با موفقیت فراخوانی شدند:
echo  - آدرس رابط کاربری (React): http://localhost:5173
echo  - مستندات تعاملی API (Swagger): http://127.0.0.1:8000/api/docs/
echo  - پنل مدیریت جنگو (Admin): http://127.0.0.1:8000/admin/
echo =======================================================================
echo.
