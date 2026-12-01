import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { dashboardApi, warehousesApi, inventoryApi } from '../../api/client';
import { useApp } from '../../contexts/AppContext';
import PageHeader from '../../components/ui/PageHeader';
import EmptyState from '../../components/ui/EmptyState';
import { TableSkeleton, CardGridSkeleton } from '../../components/ui/TableSkeleton';

const formatFaNumber = (val, decimals = 0) => {
  const num = Number(val ?? 0);
  if (Number.isNaN(num)) return '۰';
  return new Intl.NumberFormat('fa-IR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(num);
};

const DashboardPage = () => {
  const navigate = useNavigate();
  const { showToast } = useApp();
  const [stats, setStats] = useState(null);
  const [warehouses, setWarehouses] = useState([]);
  const [recentStocks, setRecentStocks] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const [statsRes, whRes, stockRes] = await Promise.all([
        dashboardApi.getStats(),
        warehousesApi.getWarehouses(),
        inventoryApi.getStocks({ limit: 6 }),
      ]);
      setStats(statsRes.data);
      setWarehouses(whRes.data);
      setRecentStocks(stockRes.data.slice(0, 6));
    } catch (err) {
      console.error('Error loading dashboard:', err);
      showToast('خطا در دریافت اطلاعات پیشخوان', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const valuationBillions = (Number(stats?.total_valuation ?? 5478850000) || 0) / 1000000000;

  return (
    <div className="space-y-6">
      <PageHeader
        icon="fa-gauge-high"
        tone="blue"
        title="پیشخوان عملیات و پایش انبار امدادی"
        subtitle="قرارگاه مرکزی لجستیک | وضعیت آماده‌باش اضطراری و پایش برخط زنجیره تأمین"
        actions={
          <>
            <button
              type="button"
              onClick={loadData}
              disabled={loading}
              className="px-3.5 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-60 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition whitespace-nowrap"
            >
              <i className={`fa-solid fa-rotate-right ${loading ? 'animate-spin' : ''}`} aria-hidden="true"></i>
              <span>بروزرسانی داده‌ها</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/dispatch-new-request')}
              className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow-xs shadow-rose-600/20 whitespace-nowrap"
            >
              <i className="fa-solid fa-plus text-[11px]" aria-hidden="true"></i>
              <span>ثبت درخواست اضطراری</span>
            </button>
          </>
        }
      />

      {/* 4 KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">موجودی اقلام امدادی</span>
            <div className="text-xl font-black text-slate-900 dark:text-white mt-1.5 tabular-nums">
              {loading && !stats ? '...' : formatFaNumber(stats?.total_units ?? 4783)}{' '}
              <span className="text-xs font-medium text-slate-400">واحد</span>
            </div>
            <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-bold mt-1.5 flex items-center gap-1">
              <i className="fa-solid fa-arrow-trend-up" aria-hidden="true"></i>
              <span>پوشش کامل مناطق هدف</span>
            </div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-lg shrink-0">
            <i className="fa-solid fa-boxes-stacked" aria-hidden="true"></i>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">ارزش کل موجودی انبار</span>
            <div className="text-xl font-black text-slate-900 dark:text-white mt-1.5 tabular-nums">
              {loading && !stats ? '...' : formatFaNumber(valuationBillions, 2)}
              <span className="text-xs font-medium text-slate-400 mr-1.5">میلیارد تومان</span>
            </div>
            <div className="text-[11px] text-blue-600 dark:text-blue-400 font-bold mt-1.5 flex items-center gap-1">
              <i className="fa-solid fa-shield-halved" aria-hidden="true"></i>
              <span>بیمه جامع بحران فعال</span>
            </div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/70 text-blue-600 dark:text-blue-400 flex items-center justify-center text-lg shrink-0">
            <i className="fa-solid fa-coins" aria-hidden="true"></i>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">ضریب اشغال فضای قفسه‌ها</span>
            <div className="text-xl font-black text-slate-900 dark:text-white mt-1.5 tabular-nums">
              {loading && !stats ? '...' : `${formatFaNumber(stats?.capacity_percentage ?? 6.6, 1)}٪`}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5 tabular-nums">
              {formatFaNumber(stats?.used_capacity ?? 762)} از {formatFaNumber(stats?.total_capacity ?? 11500)} پالت
            </div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center text-lg shrink-0">
            <i className="fa-solid fa-dolly" aria-hidden="true"></i>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">درخواست‌های فعال و قرنطینه</span>
            <div className="text-xl font-black text-rose-600 dark:text-rose-400 mt-1.5 tabular-nums">
              {loading && !stats ? '...' : formatFaNumber(stats?.pending_requests ?? 2)}{' '}
              <span className="text-xs font-medium text-slate-400">درخواست بحرانی</span>
            </div>
            <div className="text-[11px] text-amber-600 dark:text-amber-400 font-bold mt-1.5">
              {formatFaNumber(stats?.quarantined_items ?? 2)} قلم در قرنطینه فنی
            </div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/70 text-rose-600 dark:text-rose-400 flex items-center justify-center text-lg shrink-0">
            <i className="fa-solid fa-triangle-exclamation" aria-hidden="true"></i>
          </div>
        </div>
      </div>

      {/* Quick Action Shortcuts */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => navigate('/receiving-new')}
          className="p-4 bg-white dark:bg-slate-900 hover:bg-emerald-50/60 dark:hover:bg-emerald-950/30 border border-slate-200/90 dark:border-slate-800 hover:border-emerald-300 dark:hover:border-emerald-800 rounded-2xl text-right transition group shadow-xs flex items-center sm:block gap-3"
        >
          <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-sm sm:mb-2.5 group-hover:scale-105 transition shrink-0">
            <i className="fa-solid fa-truck-ramp-box" aria-hidden="true"></i>
          </div>
          <div>
            <div className="font-black text-xs text-slate-800 dark:text-white">ورود محموله جدید</div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">صدور رسید انبار و بارنامه</div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/putaway-execution')}
          className="p-4 bg-white dark:bg-slate-900 hover:bg-blue-50/60 dark:hover:bg-blue-950/30 border border-slate-200/90 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-800 rounded-2xl text-right transition group shadow-xs flex items-center sm:block gap-3"
        >
          <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center text-sm sm:mb-2.5 group-hover:scale-105 transition shrink-0">
            <i className="fa-solid fa-qrcode" aria-hidden="true"></i>
          </div>
          <div>
            <div className="font-black text-xs text-slate-800 dark:text-white">کارتابل جانمایی</div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">چیدمان هوشمند در قفسه‌ها</div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/dispatch-allocation')}
          className="p-4 bg-white dark:bg-slate-900 hover:bg-rose-50/60 dark:hover:bg-rose-950/30 border border-slate-200/90 dark:border-slate-800 hover:border-rose-300 dark:hover:border-rose-800 rounded-2xl text-right transition group shadow-xs flex items-center sm:block gap-3"
        >
          <div className="w-9 h-9 rounded-xl bg-rose-100 dark:bg-rose-950 text-rose-600 dark:text-rose-400 flex items-center justify-center text-sm sm:mb-2.5 group-hover:scale-105 transition shrink-0">
            <i className="fa-solid fa-boxes-packing" aria-hidden="true"></i>
          </div>
          <div>
            <div className="font-black text-xs text-slate-800 dark:text-white">تخصیص سهمیه امدادی</div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">سهمیه‌بندی FEFO و صدور حواله</div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/picking-execution')}
          className="p-4 bg-white dark:bg-slate-900 hover:bg-purple-50/60 dark:hover:bg-purple-950/30 border border-slate-200/90 dark:border-slate-800 hover:border-purple-300 dark:hover:border-purple-800 rounded-2xl text-right transition group shadow-xs flex items-center sm:block gap-3"
        >
          <div className="w-9 h-9 rounded-xl bg-purple-100 dark:bg-purple-950 text-purple-600 dark:text-purple-400 flex items-center justify-center text-sm sm:mb-2.5 group-hover:scale-105 transition shrink-0">
            <i className="fa-solid fa-barcode" aria-hidden="true"></i>
          </div>
          <div>
            <div className="font-black text-xs text-slate-800 dark:text-white">کارتابل برداشت کالا</div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">جمع‌آوری سفارشات بر اساس نقشه</div>
          </div>
        </button>
      </div>

      {/* Warehouses Capacity Status */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-black text-sm text-slate-800 dark:text-white flex items-center gap-2">
            <i className="fa-solid fa-warehouse text-blue-600 dark:text-blue-400" aria-hidden="true"></i>
            <span>وضعیت سوله‌ها و ظرفیت فیزیکی انبارها</span>
          </h2>
          <button
            type="button"
            onClick={() => navigate('/locations')}
            className="text-xs text-blue-600 dark:text-blue-400 hover:underline font-bold"
          >
            مدیریت کامل نقشه‌ها و قفسه‌ها &larr;
          </button>
        </div>

        {loading ? (
          <CardGridSkeleton count={3} />
        ) : warehouses.length === 0 ? (
          <EmptyState
            compact
            icon="fa-warehouse"
            title="انباری ثبت نشده است"
            description="هنوز سوله یا انبار فعالی در سیستم دریافت نشد."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {warehouses.map((wh) => {
              const capacityPct = Math.min(
                100,
                Math.round(((wh.used_capacity || 0) / (wh.total_capacity || 1)) * 100)
              );
              return (
                <div
                  key={wh.id}
                  className="p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-3 flex flex-col justify-between"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-black text-xs text-slate-800 dark:text-white leading-snug">
                        {wh.name}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{wh.warehouse_type}</div>
                    </div>
                    <span
                      dir="ltr"
                      className="text-[10px] px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-mono font-bold whitespace-nowrap shrink-0"
                    >
                      {wh.code}
                    </span>
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] mb-1.5">
                      <span className="text-slate-500 dark:text-slate-400">ظرفیت اشغال‌شده:</span>
                      <span className="font-bold text-slate-700 dark:text-slate-200 tabular-nums">
                        {formatFaNumber(wh.used_capacity || 0)} از {formatFaNumber(wh.total_capacity)} پالت ({formatFaNumber(capacityPct)}٪)
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          capacityPct >= 85 ? 'bg-rose-600' : capacityPct >= 60 ? 'bg-amber-500' : 'bg-blue-600'
                        }`}
                        style={{ width: `${capacityPct}%` }}
                      ></div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-200/80 dark:border-slate-700/70">
                    <span className="shrink-0">دمای استاندارد:</span>
                    <span className="font-bold text-slate-700 dark:text-slate-300 text-left truncate">
                      {wh.temperature_condition}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Recent Stock Batches Snapshot */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-black text-sm text-slate-800 dark:text-white flex items-center gap-2">
            <i className="fa-solid fa-list-check text-emerald-600 dark:text-emerald-400" aria-hidden="true"></i>
            <span>آخرین اقلام و محموله‌های فعال در انبار</span>
          </h2>
          <button
            type="button"
            onClick={() => navigate('/inventory')}
            className="text-xs text-blue-600 dark:text-blue-400 hover:underline font-bold"
          >
            مشاهده کامل کاردکس موجودی &larr;
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-bold">
              <tr>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">کد SKU</th>
                <th scope="col" className="py-3 px-4">نام قلم</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">قفسه</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">شماره بچ</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">موجودی</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">ارزش تخمینی (تومان)</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">انقضا</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">وضعیت</th>
              </tr>
            </thead>
            {loading ? (
              <TableSkeleton rows={5} cols={8} />
            ) : recentStocks.length === 0 ? (
              <tbody>
                <tr>
                  <td colSpan={8}>
                    <EmptyState
                      compact
                      icon="fa-boxes-stacked"
                      title="موجودی فعالی ثبت نشده است"
                      description="پس از ثبت رسید ورود یا موجودی اولیه، اقلام اینجا نمایش داده می‌شوند."
                    />
                  </td>
                </tr>
              </tbody>
            ) : (
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {recentStocks.map((stk) => (
                  <tr key={stk.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition">
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap" dir="ltr">
                      {stk.sku}
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-800 dark:text-slate-100 min-w-[180px]">
                      {stk.item_name}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        dir="ltr"
                        className="inline-block px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-md font-mono text-[11px]"
                      >
                        {stk.location_label || 'قفسه آزاد'}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-500 dark:text-slate-400 text-[11px] whitespace-nowrap" dir="ltr">
                      {stk.batch_number}
                    </td>
                    <td className="py-3 px-4 font-black text-slate-900 dark:text-white whitespace-nowrap tabular-nums">
                      {formatFaNumber(stk.quantity)}{' '}
                      <span className="font-normal text-slate-400">{stk.uom_name}</span>
                    </td>
                    <td className="py-3 px-4 text-slate-700 dark:text-slate-300 font-bold whitespace-nowrap tabular-nums">
                      {formatFaNumber(stk.total_value || 0)}
                    </td>
                    <td className="py-3 px-4 text-slate-500 dark:text-slate-400 font-mono text-[11px] whitespace-nowrap" dir="ltr">
                      {stk.expiry_date || 'نامحدود'}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          stk.status === 'quarantine'
                            ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/80 dark:text-rose-300'
                            : stk.status === 'reserved'
                            ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/80 dark:text-amber-300'
                            : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300'
                        }`}
                      >
                        {stk.status === 'quarantine'
                          ? 'قرنطینه'
                          : stk.status === 'reserved'
                          ? 'رزرو شده'
                          : 'قابل تخصیص'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            )}
          </table>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
