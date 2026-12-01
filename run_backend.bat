@echo off
chcp 65001 > nul
title Inventra - Django Backend Server
color 0B

echo ========================================================
echo    سامانه هوشمند مدیریت انبار و لجستیک بحران مهررایا
echo              Inventra - Django REST Backend
echo ========================================================
echo.

cd /d "%~dp0backend"

echo [1/3] بررسی محیط مجازی پایتون (venv)...
if not exist "venv\Scripts\activate.bat" (
    echo [خطا] پوشه venv یافت نشد! لطفاً دستور ایجاد محیط مجازی را اجرا کنید.
    pause
    exit /b 1
)

call venv\Scripts\activate.bat

echo [2/3] اعمال مایگریشن‌های پایگاه داده PostgreSQL...
python manage.py migrate --noinput
if errorlevel 1 (
    echo [هشدار] مایگریشن با خطا مواجه شد. اطمینان حاصل کنید سرویس PostgreSQL در حال اجراست.
)

echo [3/3] اجرای سرور توسعه جنگو در http://127.0.0.1:8000 ...
echo مستندات خودکار سواگر API: http://127.0.0.1:8000/api/docs/
echo.
python manage.py runserver 127.0.0.1:8000
pause
