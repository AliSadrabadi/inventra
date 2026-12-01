import React, { useState, useEffect } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../../contexts/AppContext';

const ROUTE_TO_GROUP = {
  '/inventory': 'inventory_grp',
  '/inventory-catalog': 'inventory_grp',
  '/locations': 'inventory_grp',
  '/receiving-new': 'inbound_grp',
  '/receiving-list': 'inbound_grp',
  '/suppliers-donors': 'inbound_grp',
  '/putaway-queue': 'putaway_grp',
  '/putaway-execution': 'putaway_grp',
  '/dispatch-new-request': 'dispatch_grp',
  '/dispatch-allocation': 'dispatch_grp',
  '/dispatch-delivery-list': 'dispatch_grp',
  '/dispatch-returns': 'dispatch_grp',
  '/dispatch-destinations': 'dispatch_grp',
  '/picking-execution': 'picking_grp',
  '/picking-monitor': 'picking_grp',
  '/quarantine-inbound': 'quarantine_grp',
  '/quarantine-returns': 'quarantine_grp',
  '/quarantine-stock': 'quarantine_grp',
  '/reports-valuation': 'reports_grp',
  '/reports-turnover-alerts': 'reports_grp',
  '/reports-traceability': 'reports_grp',
  '/reports-audit-log': 'reports_grp',
  '/finance-budget-accounts': 'finance_grp',
  '/finance-procurement': 'finance_grp',
  '/finance-petty-cash': 'finance_grp',
  '/tasks': 'coord_grp',
  '/comments': 'coord_grp',
  '/drive': 'coord_grp',
  '/settings-base': 'settings_grp',
  '/settings-users': 'settings_grp',
  '/settings-roles': 'settings_grp',
};

const Sidebar = () => {
  const { hasPageAccess, mobileSidebarOpen, setMobileSidebarOpen } = useApp();
  const location = useLocation();
  const navigate = useNavigate();

  // Track accordion open/close state
  const [openGroups, setOpenGroups] = useState({
    inventory_grp: true,
    inbound_grp: true,
    putaway_grp: true,
    dispatch_grp: true,
    picking_grp: true,
    quarantine_grp: false,
    reports_grp: false,
    finance_grp: false,
    coord_grp: false,
    settings_grp: true,
  });

  // Auto-close mobile drawer on route change & auto-expand active group
  useEffect(() => {
    setMobileSidebarOpen(false);
    const activeGroup = ROUTE_TO_GROUP[location.pathname];
    if (activeGroup) {
      setOpenGroups((prev) => (prev[activeGroup] ? prev : { ...prev, [activeGroup]: true }));
    }
  }, [location.pathname, setMobileSidebarOpen]);

  // Close mobile drawer on Escape key
  useEffect(() => {
    if (!mobileSidebarOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setMobileSidebarOpen(false);
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [mobileSidebarOpen, setMobileSidebarOpen]);

  const toggleGroup = (grp) => {
    setOpenGroups((prev) => ({ ...prev, [grp]: !prev[grp] }));
  };

  const isLinkActive = (path) => {
    if (path === '/dashboard' && location.pathname === '/') return true;
    return location.pathname === path;
  };

  const navItemClass = (path) =>
    `flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition ${
      isLinkActive(path)
        ? 'nav-item-active'
        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-slate-100'
    }`;

  const canSeeSettings =
    hasPageAccess('settings-base') ||
    hasPageAccess('settings-users') ||
    hasPageAccess('settings-roles');

  const renderGroupButton = (grpKey, iconClass, iconColor, label) => (
    <button
      type="button"
      onClick={() => toggleGroup(grpKey)}
      aria-expanded={!!openGroups[grpKey]}
      className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/80 transition"
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <i className={`fa-solid ${iconClass} text-sm w-4 text-center ${iconColor} shrink-0`} aria-hidden="true"></i>
        <span className="truncate">{label}</span>
      </div>
      <i
        aria-hidden="true"
        className={`fa-solid fa-chevron-down text-[10px] text-slate-400 transition-transform duration-200 shrink-0 ${
          openGroups[grpKey] ? 'rotate-180' : ''
        }`}
      ></i>
    </button>
  );

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileSidebarOpen && (
        <div
          onClick={() => setMobileSidebarOpen(false)}
          aria-hidden="true"
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-xs lg:hidden"
        />
      )}

      <aside
        id="sidebar"
        aria-label="منوی اصلی سامانه"
        className={`${
          mobileSidebarOpen
            ? 'fixed inset-y-0 right-0 z-50 flex flex-col w-72 shadow-2xl'
            : 'hidden lg:block lg:w-64'
        } bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 p-3 space-y-1.5 shrink-0 select-none`}
      >
        {/* Mobile Drawer Header + Role Switcher */}
        <div className="lg:hidden pb-3 mb-2 border-b border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-black text-xs text-slate-800 dark:text-white">منوی عملیات انبار</span>
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(false)}
              aria-label="بستن منو"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <i className="fa-solid fa-xmark text-sm" aria-hidden="true"></i>
            </button>
          </div>

          <button
            type="button"
            onClick={() => navigate('/dispatch-new-request')}
            className="w-full py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition"
          >
            <i className="fa-solid fa-plus text-[10px]" aria-hidden="true"></i>
            <span>ثبت درخواست امدادی</span>
          </button>
        </div>

        {/* 1. Dashboard */}
        <NavLink to="/dashboard" className={navItemClass('/dashboard')}>
          <i className="fa-solid fa-gauge-high text-sm w-4 text-center" aria-hidden="true"></i>
          <span>پیشخوان عملیات و پایش</span>
        </NavLink>

        {/* 2. Inventory Group */}
        <div>
          {renderGroupButton('inventory_grp', 'fa-boxes-stacked', 'text-blue-500', 'موجودی و اقلام امدادی')}
          {openGroups.inventory_grp && (
            <div className="mr-3 pr-2.5 border-r border-slate-200 dark:border-slate-800 space-y-1 mt-1">
              <NavLink to="/inventory" className={navItemClass('/inventory')}>
                <i className="fa-solid fa-warehouse text-xs w-4 text-center" aria-hidden="true"></i>
                <span>موجودی اقلام انبار</span>
              </NavLink>
              <NavLink to="/inventory-catalog" className={navItemClass('/inventory-catalog')}>
                <i className="fa-solid fa-book-bookmark text-xs w-4 text-center" aria-hidden="true"></i>
                <span>کاتالوگ جامع اقلام</span>
              </NavLink>
              <NavLink to="/locations" className={navItemClass('/locations')}>
                <i className="fa-solid fa-network-wired text-xs w-4 text-center" aria-hidden="true"></i>
                <span>ساختار و جانمایی قفسه‌ها</span>
              </NavLink>
            </div>
          )}
        </div>

        {/* 3. Inbound Group */}
        <div>
          {renderGroupButton('inbound_grp', 'fa-truck-ramp-box', 'text-emerald-500', 'ورود کالا و تأمین (Inbound)')}
          {openGroups.inbound_grp && (
            <div className="mr-3 pr-2.5 border-r border-slate-200 dark:border-slate-800 space-y-1 mt-1">
              <NavLink to="/receiving-new" className={navItemClass('/receiving-new')}>
                <i className="fa-solid fa-plus-circle text-xs w-4 text-center" aria-hidden="true"></i>
                <span>ثبت محموله جدید (رسید)</span>
              </NavLink>
              <NavLink to="/receiving-list" className={navItemClass('/receiving-list')}>
                <i className="fa-solid fa-file-invoice text-xs w-4 text-center" aria-hidden="true"></i>
                <span>اسناد ورود و رسیدها</span>
              </NavLink>
              <NavLink to="/suppliers-donors" className={navItemClass('/suppliers-donors')}>
                <i className="fa-solid fa-handshake-angle text-xs w-4 text-center" aria-hidden="true"></i>
                <span>تأمین‌کنندگان و اهداکنندگان</span>
              </NavLink>
            </div>
          )}
        </div>

        {/* 4. Putaway Group */}
        <div>
          {renderGroupButton('putaway_grp', 'fa-dolly', 'text-indigo-500', 'جانمایی و قفسه‌بندی (Putaway)')}
          {openGroups.putaway_grp && (
            <div className="mr-3 pr-2.5 border-r border-slate-200 dark:border-slate-800 space-y-1 mt-1">
              <NavLink to="/putaway-queue" className={navItemClass('/putaway-queue')}>
                <i className="fa-solid fa-list-check text-xs w-4 text-center" aria-hidden="true"></i>
                <span>صف انتظار جانمایی</span>
              </NavLink>
              <NavLink to="/putaway-execution" className={navItemClass('/putaway-execution')}>
                <i className="fa-solid fa-qrcode text-xs w-4 text-center" aria-hidden="true"></i>
                <span>کارتابل اجرای جانمایی</span>
              </NavLink>
            </div>
          )}
        </div>

        {/* 5. Dispatch Group */}
        <div>
          {renderGroupButton('dispatch_grp', 'fa-truck-fast', 'text-rose-500', 'خروج، تخصیص و اعزام')}
          {openGroups.dispatch_grp && (
            <div className="mr-3 pr-2.5 border-r border-slate-200 dark:border-slate-800 space-y-1 mt-1">
              <NavLink to="/dispatch-new-request" className={navItemClass('/dispatch-new-request')}>
                <i className="fa-solid fa-clipboard-question text-xs w-4 text-center" aria-hidden="true"></i>
                <span>ثبت درخواست امدادی</span>
              </NavLink>
              <NavLink to="/dispatch-allocation" className={navItemClass('/dispatch-allocation')}>
                <i className="fa-solid fa-boxes-packing text-xs w-4 text-center" aria-hidden="true"></i>
                <span>کارتابل تخصیص سهمیه</span>
              </NavLink>
              <NavLink to="/dispatch-delivery-list" className={navItemClass('/dispatch-delivery-list')}>
                <i className="fa-solid fa-receipt text-xs w-4 text-center" aria-hidden="true"></i>
                <span>اسناد خروج و بارنامه‌ها</span>
              </NavLink>
              <NavLink to="/dispatch-returns" className={navItemClass('/dispatch-returns')}>
                <i className="fa-solid fa-arrow-rotate-left text-xs w-4 text-center" aria-hidden="true"></i>
                <span>بازگشت کالا از مأموریت</span>
              </NavLink>
              <NavLink to="/dispatch-destinations" className={navItemClass('/dispatch-destinations')}>
                <i className="fa-solid fa-map-location-dot text-xs w-4 text-center" aria-hidden="true"></i>
                <span>پایگاه‌ها و مقاصد امدادی</span>
              </NavLink>
            </div>
          )}
        </div>

        {/* 6. Picking Group */}
        <div>
          {renderGroupButton('picking_grp', 'fa-hand-holding-hand', 'text-amber-500', 'برداشت کالا (Picking)')}
          {openGroups.picking_grp && (
            <div className="mr-3 pr-2.5 border-r border-slate-200 dark:border-slate-800 space-y-1 mt-1">
              <NavLink to="/picking-execution" className={navItemClass('/picking-execution')}>
                <i className="fa-solid fa-barcode text-xs w-4 text-center" aria-hidden="true"></i>
                <span>کارتابل اجرای برداشت</span>
              </NavLink>
              <NavLink to="/picking-monitor" className={navItemClass('/picking-monitor')}>
                <i className="fa-solid fa-desktop text-xs w-4 text-center" aria-hidden="true"></i>
                <span>پایش و مغایرت‌گیری</span>
              </NavLink>
            </div>
          )}
        </div>

        {/* 7. Quarantine Group */}
        <div>
          {renderGroupButton('quarantine_grp', 'fa-shield-halved', 'text-orange-500', 'کنترل کیفیت و قرنطینه')}
          {openGroups.quarantine_grp && (
            <div className="mr-3 pr-2.5 border-r border-slate-200 dark:border-slate-800 space-y-1 mt-1">
              <NavLink to="/quarantine-inbound" className={navItemClass('/quarantine-inbound')}>
                <i className="fa-solid fa-triangle-exclamation text-xs w-4 text-center" aria-hidden="true"></i>
                <span>قرنطینه محموله ورودی</span>
              </NavLink>
              <NavLink to="/quarantine-returns" className={navItemClass('/quarantine-returns')}>
                <i className="fa-solid fa-arrow-rotate-left text-xs w-4 text-center" aria-hidden="true"></i>
                <span>قرنطینه مرجوعی‌ها</span>
              </NavLink>
              <NavLink to="/quarantine-stock" className={navItemClass('/quarantine-stock')}>
                <i className="fa-solid fa-box-tissue text-xs w-4 text-center" aria-hidden="true"></i>
                <span>قرنطینه موجودی انبار</span>
              </NavLink>
            </div>
          )}
        </div>

        {/* 8. Reports Group */}
        <div>
          {renderGroupButton('reports_grp', 'fa-chart-pie', 'text-teal-500', 'گزارش‌ها و ممیزی')}
          {openGroups.reports_grp && (
            <div className="mr-3 pr-2.5 border-r border-slate-200 dark:border-slate-800 space-y-1 mt-1">
              <NavLink to="/reports-valuation" className={navItemClass('/reports-valuation')}>
                <i className="fa-solid fa-coins text-xs w-4 text-center" aria-hidden="true"></i>
                <span>ارزش موجودی و بودجه</span>
              </NavLink>
              <NavLink to="/reports-turnover-alerts" className={navItemClass('/reports-turnover-alerts')}>
                <i className="fa-solid fa-clock-rotate-left text-xs w-4 text-center" aria-hidden="true"></i>
                <span>گردش و هشدار انقضا</span>
              </NavLink>
              <NavLink to="/reports-traceability" className={navItemClass('/reports-traceability')}>
                <i className="fa-solid fa-route text-xs w-4 text-center" aria-hidden="true"></i>
                <span>رهگیری زنجیره کالا</span>
              </NavLink>
              <NavLink to="/reports-audit-log" className={navItemClass('/reports-audit-log')}>
                <i className="fa-solid fa-user-shield text-xs w-4 text-center" aria-hidden="true"></i>
                <span>تاریخچه ممیزی سامانه</span>
              </NavLink>
            </div>
          )}
        </div>

        {/* 9. Finance Group */}
        <div>
          {renderGroupButton('finance_grp', 'fa-vault', 'text-emerald-600', 'امور مالی و تنخواه‌گردان')}
          {openGroups.finance_grp && (
            <div className="mr-3 pr-2.5 border-r border-slate-200 dark:border-slate-800 space-y-1 mt-1">
              <NavLink to="/finance-budget-accounts" className={navItemClass('/finance-budget-accounts')}>
                <i className="fa-solid fa-money-check-dollar text-xs w-4 text-center" aria-hidden="true"></i>
                <span>حساب‌های بانکی و کدینگ</span>
              </NavLink>
              <NavLink to="/finance-procurement" className={navItemClass('/finance-procurement')}>
                <i className="fa-solid fa-cart-shopping text-xs w-4 text-center" aria-hidden="true"></i>
                <span>اسناد خرید و پرداختی‌ها</span>
              </NavLink>
              <NavLink to="/finance-petty-cash" className={navItemClass('/finance-petty-cash')}>
                <i className="fa-solid fa-wallet text-xs w-4 text-center" aria-hidden="true"></i>
                <span>تنخواه و هزینه‌های پایگاه</span>
              </NavLink>
            </div>
          )}
        </div>

        {/* 10. Tasks, Comments & Drive */}
        <div>
          {renderGroupButton('coord_grp', 'fa-clipboard-check', 'text-purple-500', 'وظایف، هماهنگی و اسناد')}
          {openGroups.coord_grp && (
            <div className="mr-3 pr-2.5 border-r border-slate-200 dark:border-slate-800 space-y-1 mt-1">
              <NavLink to="/tasks" className={navItemClass('/tasks')}>
                <i className="fa-solid fa-list-ul text-xs w-4 text-center" aria-hidden="true"></i>
                <span>یادآور وظایف و کنترل‌ها</span>
              </NavLink>
              <NavLink to="/comments" className={navItemClass('/comments')}>
                <i className="fa-solid fa-comments text-xs w-4 text-center" aria-hidden="true"></i>
                <span>یادداشت‌ها و هماهنگی تیمی</span>
              </NavLink>
              <NavLink to="/drive" className={navItemClass('/drive')}>
                <i className="fa-solid fa-folder-open text-xs w-4 text-center" aria-hidden="true"></i>
                <span>بایگانی دیجیتال اسناد</span>
              </NavLink>
            </div>
          )}
        </div>

        {/* 11. Settings & RBAC Group */}
        {canSeeSettings && (
          <div>
            {renderGroupButton('settings_grp', 'fa-gears', 'text-indigo-500', 'تنظیمات و سطوح دسترسی')}
            {openGroups.settings_grp && (
              <div className="mr-3 pr-2.5 border-r border-slate-200 dark:border-slate-800 space-y-1 mt-1">
                {hasPageAccess('settings-base') && (
                  <NavLink to="/settings-base" className={navItemClass('/settings-base')}>
                    <i className="fa-solid fa-sliders text-xs w-4 text-center" aria-hidden="true"></i>
                    <span>تنظیمات عمومی سامانه</span>
                  </NavLink>
                )}
                {hasPageAccess('settings-users') && (
                  <NavLink to="/settings-users" className={navItemClass('/settings-users')}>
                    <i className="fa-solid fa-users text-xs w-4 text-center" aria-hidden="true"></i>
                    <span>کاربران و پرسنل</span>
                  </NavLink>
                )}
                {hasPageAccess('settings-roles') && (
                  <NavLink to="/settings-roles" className={navItemClass('/settings-roles')}>
                    <i className="fa-solid fa-shield-virus text-xs w-4 text-center" aria-hidden="true"></i>
                    <span>مدیریت نقش‌ها و دسترسی</span>
                  </NavLink>
                )}
              </div>
            )}
          </div>
        )}
      </aside>
    </>
  );
};

export default Sidebar;
