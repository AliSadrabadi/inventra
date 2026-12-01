import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../../contexts/AppContext';
import { useNavigate } from 'react-router-dom';

const QUICK_ROUTES = [
  { path: '/dashboard', label: 'پیشخوان عملیات و پایش', keywords: 'داشبورد پیشخوان وضعیت کل', icon: 'fa-gauge-high' },
  { path: '/inventory', label: 'موجودی اقلام انبار', keywords: 'موجودی کاردکس کالا بچ قفسه', icon: 'fa-warehouse' },
  { path: '/inventory-catalog', label: 'کاتالوگ جامع اقلام', keywords: 'کاتالوگ sku تعریف کالا', icon: 'fa-book-bookmark' },
  { path: '/locations', label: 'ساختار و جانمایی قفسه‌ها', keywords: 'نقشه قفسه سالن سوله انبار', icon: 'fa-network-wired' },
  { path: '/receiving-new', label: 'ثبت محموله جدید (رسید)', keywords: 'ورود محموله رسید بارنامه جدید', icon: 'fa-plus-circle' },
  { path: '/receiving-list', label: 'اسناد ورود و رسیدها', keywords: 'رسید ورود بارنامه', icon: 'fa-file-invoice' },
  { path: '/suppliers-donors', label: 'تأمین‌کنندگان و اهداکنندگان', keywords: 'تامین اهدا خیر شرکت', icon: 'fa-handshake-angle' },
  { path: '/putaway-queue', label: 'صف انتظار جانمایی', keywords: 'صف جانمایی چیدمان', icon: 'fa-list-check' },
  { path: '/putaway-execution', label: 'کارتابل اجرای جانمایی', keywords: 'جانمایی اسکن قفسه', icon: 'fa-qrcode' },
  { path: '/dispatch-new-request', label: 'ثبت درخواست امدادی', keywords: 'درخواست امدادی بحران اعزام', icon: 'fa-clipboard-question' },
  { path: '/dispatch-allocation', label: 'کارتابل تخصیص سهمیه', keywords: 'تخصیص سهمیه حواله خروج', icon: 'fa-boxes-packing' },
  { path: '/dispatch-delivery-list', label: 'اسناد خروج و بارنامه‌ها', keywords: 'بارنامه حواله خروج ناوگان', icon: 'fa-receipt' },
  { path: '/dispatch-returns', label: 'بازگشت کالا از مأموریت', keywords: 'مرجوعی بازگشت ماموریت', icon: 'fa-arrow-rotate-left' },
  { path: '/dispatch-destinations', label: 'پایگاه‌ها و مقاصد امدادی', keywords: 'مقصد اردوگاه بیمارستان', icon: 'fa-map-location-dot' },
  { path: '/picking-execution', label: 'کارتابل اجرای برداشت', keywords: 'برداشت پیکینگ اسکن بارکد', icon: 'fa-barcode' },
  { path: '/picking-monitor', label: 'پایش و مغایرت‌گیری برداشت', keywords: 'مانیتور برداشت مغایرت', icon: 'fa-desktop' },
  { path: '/quarantine-inbound', label: 'قرنطینه محموله ورودی', keywords: 'قرنطینه کنترل کیفیت ورودی', icon: 'fa-triangle-exclamation' },
  { path: '/quarantine-returns', label: 'قرنطینه مرجوعی‌ها', keywords: 'قرنطینه مرجوعی', icon: 'fa-arrow-rotate-left' },
  { path: '/quarantine-stock', label: 'قرنطینه موجودی انبار', keywords: 'قرنطینه انبار اسقاط', icon: 'fa-box-tissue' },
  { path: '/reports-valuation', label: 'گزارش ارزش موجودی و بودجه', keywords: 'ارزش ریالی گزارش مالی', icon: 'fa-coins' },
  { path: '/reports-turnover-alerts', label: 'گزارش گردش و هشدار انقضا', keywords: 'هشدار انقضا کمبود موجودی', icon: 'fa-clock-rotate-left' },
  { path: '/reports-traceability', label: 'رهگیری زنجیره کالا', keywords: 'رهگیری بچ زنجیره تامین', icon: 'fa-route' },
  { path: '/reports-audit-log', label: 'تاریخچه ممیزی سامانه', keywords: 'لاگ ممیزی امنیت', icon: 'fa-user-shield' },
  { path: '/finance-budget-accounts', label: 'حساب‌های بانکی و کدینگ', keywords: 'بانک حساب سرفصل کدینگ', icon: 'fa-money-check-dollar' },
  { path: '/finance-procurement', label: 'اسناد خرید و پرداختی‌ها', keywords: 'خرید فاکتور تدارکات', icon: 'fa-cart-shopping' },
  { path: '/finance-petty-cash', label: 'تنخواه و هزینه‌های پایگاه', keywords: 'تنخواه هزینه سوخت', icon: 'fa-wallet' },
  { path: '/tasks', label: 'یادآور وظایف و کنترل‌ها', keywords: 'وظایف تسک چک لیست', icon: 'fa-list-ul' },
  { path: '/comments', label: 'یادداشت‌ها و هماهنگی تیمی', keywords: 'یادداشت پیام شیفت هماهنگی', icon: 'fa-comments' },
  { path: '/drive', label: 'بایگانی دیجیتال اسناد', keywords: 'بایگانی درایو فایل زونکن', icon: 'fa-folder-open' },
  { path: '/settings-base', label: 'پیکربندی پایگاه امدادی', keywords: 'تنظیمات پایگاه سربرگ', icon: 'fa-sliders' },
  { path: '/settings-users', label: 'کاربران و پرسنل', keywords: 'کاربران پرسنل دسترسی', icon: 'fa-users' },
  { path: '/settings-roles', label: 'نقش‌ها و ماتریس دسترسی', keywords: 'نقش ماتریس دسترسی', icon: 'fa-shield-virus' },
];

const Header = () => {
  const {
    activeRole,
    activeRoleObj,
    hasPageAccess,
    darkMode,
    toggleDarkMode,
    mobileSidebarOpen,
    setMobileSidebarOpen,
    currentUser,
    orgConfig,
    searchQuery,
    setSearchQuery,
  } = useApp();
  const navigate = useNavigate();
  const [searchFocused, setSearchFocused] = useState(false);
  const searchBoxRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const trimmedQuery = searchQuery.trim().toLowerCase();
  const matchedRoutes = trimmedQuery
    ? QUICK_ROUTES.filter(
        (r) =>
          r.label.toLowerCase().includes(trimmedQuery) ||
          r.keywords.toLowerCase().includes(trimmedQuery)
      ).slice(0, 6)
    : [];

  const displayName = currentUser?.first_name
    ? `${currentUser.first_name} ${currentUser.last_name}`.trim()
    : activeRoleObj?.name || 'کاربر سامانه';

  const roleTitle = activeRoleObj?.name || currentUser?.role_name || activeRole;
  const canOpenSettings = hasPageAccess('settings-base') || hasPageAccess('settings-roles') || hasPageAccess('settings-users');

  return (
    <header className="h-14 sm:h-15 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-3 sm:px-4 flex items-center justify-between gap-2 shrink-0 z-40">
      {/* Right side: Mobile menu + Logo + Org badge */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        <button
          type="button"
          onClick={() => setMobileSidebarOpen(!mobileSidebarOpen)}
          aria-label={mobileSidebarOpen ? 'بستن منوی ناوبری' : 'باز کردن منوی ناوبری'}
          aria-expanded={mobileSidebarOpen}
          className="lg:hidden w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center transition shrink-0"
        >
          <i className={`fa-solid ${mobileSidebarOpen ? 'fa-xmark' : 'fa-bars'} text-sm`} aria-hidden="true"></i>
        </button>

        {/* Logo */}
        <button
          type="button"
          onClick={() => navigate('/dashboard')}
          title="بازگشت به پیشخوان اصلی"
          className="flex items-center gap-2.5 text-right shrink-0 group rounded-xl focus-visible:outline-2"
        >
          <div className="w-9 h-9 rounded-xl bg-emerald-600 group-hover:bg-emerald-700 flex items-center justify-center text-white font-black text-base shadow-sm shadow-emerald-600/20 transition shrink-0">
            <i className="fa-solid fa-layer-group" aria-hidden="true"></i>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 whitespace-nowrap">
              <span className="font-black text-sm sm:text-base tracking-tight text-slate-900 dark:text-white">
                مهررایا
              </span>
              <span className="text-emerald-700 dark:text-emerald-300 text-[10px] font-extrabold px-1.5 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-200 dark:border-emerald-800/80 hidden xs:inline-block">
                لجستیک بحران
              </span>
            </div>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 hidden sm:block whitespace-nowrap">
              مدیریت هوشمند انبار و توزیع بحران (اینونترا)
            </p>
          </div>
        </button>

        <div className="h-6 w-px bg-slate-200 dark:bg-slate-800 mx-1 hidden 2xl:block shrink-0"></div>

        {/* Organization Badge */}
        <div
          className="hidden 2xl:flex items-center gap-2 bg-slate-100 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700/70 px-2.5 py-1 rounded-xl text-xs max-w-[290px]"
          title={`${orgConfig?.org_name || 'سامانه هوشمند انبار امدادی'} | ${orgConfig?.branch_name || 'شعبه مرکزی'}`}
        >
          <span className="w-5 h-5 rounded-md bg-blue-600 text-white flex items-center justify-center text-[11px] font-bold shrink-0">
            {orgConfig?.org_char || 'پ'}
          </span>
          <span className="font-bold text-slate-700 dark:text-slate-200 truncate">
            {orgConfig?.org_name || 'سامانه هوشمند انبار امدادی'}
          </span>
          <span className="text-slate-400 shrink-0">|</span>
          <span className="text-slate-500 dark:text-slate-400 text-[11px] truncate max-w-[100px]">
            {orgConfig?.branch_name || 'شعبه مرکزی'}
          </span>
        </div>
      </div>

      {/* Left side: Search + Tools + Role + User */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {/* Global Quick Jump Search */}
        <div ref={searchBoxRef} className="relative hidden lg:block">
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              aria-label="جستجوی سریع صفحات و ماژول‌ها"
              onFocus={() => setSearchFocused(true)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  setSearchFocused(false);
                } else if (e.key === 'Enter' && matchedRoutes.length > 0) {
                  navigate(matchedRoutes[0].path);
                  setSearchQuery('');
                  setSearchFocused(false);
                }
              }}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchFocused(true);
              }}
              placeholder="پرش سریع به بخش‌ها..."
              className="bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70 focus:border-blue-500 dark:focus:border-blue-400 rounded-xl pr-8 pl-7 py-1.5 text-xs text-slate-700 dark:text-slate-200 placeholder:text-slate-400 outline-none w-44 xl:w-56 focus:w-64 transition-all"
            />
            <i
              aria-hidden="true"
              className="fa-solid fa-magnifying-glass absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs pointer-events-none"
            ></i>
            {searchQuery && (
              <button
                type="button"
                aria-label="پاک کردن جستجو"
                onClick={() => setSearchQuery('')}
                className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <i className="fa-solid fa-xmark text-[11px]" aria-hidden="true"></i>
              </button>
            )}
          </div>

          {searchFocused && trimmedQuery && (
            <div className="absolute top-full right-0 mt-1.5 w-72 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xl py-1.5 z-50">
              {matchedRoutes.length > 0 ? (
                matchedRoutes.map((route) => (
                  <button
                    key={route.path}
                    type="button"
                    onClick={() => {
                      navigate(route.path);
                      setSearchQuery('');
                      setSearchFocused(false);
                    }}
                    className="w-full px-3.5 py-2 text-right text-xs flex items-center gap-2.5 text-slate-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-blue-950/50 hover:text-blue-700 dark:hover:text-blue-300 transition"
                  >
                    <i className={`fa-solid ${route.icon} w-4 text-center text-slate-400`} aria-hidden="true"></i>
                    <span className="font-bold truncate">{route.label}</span>
                  </button>
                ))
              ) : (
                <div className="px-3.5 py-3 text-xs text-slate-400 text-center">
                  صفحه‌ای با عبارت «{searchQuery}» یافت نشد
                </div>
              )}
            </div>
          )}
        </div>

        {/* Quick New Request Button */}
        <button
          type="button"
          onClick={() => navigate('/dispatch-new-request')}
          className="px-2.5 sm:px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold hidden md:flex items-center gap-1.5 transition shadow-xs whitespace-nowrap shrink-0"
          title="ثبت درخواست امدادی جدید"
        >
          <i className="fa-solid fa-plus text-[10px]" aria-hidden="true"></i>
          <span className="hidden xl:inline">ثبت درخواست امدادی</span>
          <span className="xl:hidden">درخواست امدادی</span>
        </button>

        {/* Settings Shortcut */}
        {canOpenSettings && (
          <button
            type="button"
            onClick={() => navigate(hasPageAccess('settings-base') ? '/settings-base' : '/settings-roles')}
            aria-label="تنظیمات و مدیریت سطوح دسترسی"
            title="تنظیمات سامانه و سطوح دسترسی"
            className="w-9 h-9 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-xl bg-slate-100/80 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-700 transition shrink-0"
          >
            <i className="fa-solid fa-gear text-sm" aria-hidden="true"></i>
          </button>
        )}

        {/* Theme Dark/Light Toggle */}
        <button
          type="button"
          onClick={toggleDarkMode}
          aria-label={darkMode ? 'تغییر به حالت روشن' : 'تغییر به حالت تاریک'}
          title={darkMode ? 'حالت روشن (روز)' : 'حالت تاریک (شب)'}
          className="w-9 h-9 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-xl bg-slate-100/80 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-700 transition shrink-0"
        >
          {darkMode ? (
            <i className="fa-solid fa-sun text-amber-400 text-sm" aria-hidden="true"></i>
          ) : (
            <i className="fa-solid fa-moon text-slate-600 text-sm" aria-hidden="true"></i>
          )}
        </button>

        {/* User Profile */}
        <div className="flex items-center gap-2 pr-2 border-r border-slate-200 dark:border-slate-800 shrink-0">
          <div
            className="w-8 h-8 rounded-full bg-blue-600 text-white font-bold text-xs flex items-center justify-center ring-2 ring-blue-100 dark:ring-blue-900/70 shrink-0"
            title={`${displayName} — ${roleTitle}`}
          >
            {currentUser?.avatar_char || (activeRoleObj?.name?.[0] || 'ک')}
          </div>
          <div className="hidden xl:block text-right leading-tight max-w-[125px]">
            <div className="text-[11px] font-black text-slate-800 dark:text-slate-100 truncate">{displayName}</div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{roleTitle}</div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
