import React, { useState, useEffect } from 'react';
import { reportsApi } from '../../api/client';
import { useApp } from '../../contexts/AppContext';
import PageHeader from '../../components/ui/PageHeader';
import EmptyState from '../../components/ui/EmptyState';
import { TableSkeleton } from '../../components/ui/TableSkeleton';

const ReportsTurnoverAlertsPage = () => {
  const { showToast } = useApp();
  const [alerts, setAlerts] = useState({ low_stock_items: [], expiring_items: [] });
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await reportsApi.getTurnoverAlerts();
      setAlerts(res.data);
    } catch (err) {
      console.error(err);
      showToast('خطا در دریافت هشدارهای گردش و انقضا', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const lowStockItems = alerts.low_stock_items || [];
  const expiringItems = alerts.expiring_items || [];

  return (
    <div className="space-y-6">
      <PageHeader
        icon="fa-clock-rotate-left"
        tone="amber"
        title="گزارش گردش، کم‌موجودی و هشدارهای انقضا"
        subtitle="سامانه پیش‌هشدار اتمام موجودی استراتژیک و پایش انقضای داروها و جیره‌های غذایی"
        actions={
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow-xs whitespace-nowrap no-print"
          >
            <i className="fa-solid fa-print" aria-hidden="true"></i>
            <span>چاپ گزارش هشدارها</span>
          </button>
        }
      />

      {/* Critical Low Stock Section */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-black text-xs text-slate-800 dark:text-white flex items-center gap-2">
            <i className="fa-solid fa-triangle-exclamation text-rose-600 dark:text-rose-400" aria-hidden="true"></i>
            <span>اقلام با موجودی بحرانی یا کمتر از حد ذخیره استراتژیک (Min Stock)</span>
          </h2>
          <span className="text-xs px-2.5 py-0.5 rounded-md bg-rose-100 dark:bg-rose-950/80 text-rose-700 dark:text-rose-300 font-bold tabular-nums">
            {lowStockItems.length.toLocaleString('fa-IR')} قلم در وضعیت قرمز
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-bold">
              <tr>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">کد SKU</th>
                <th scope="col" className="py-3 px-4">نام قلم کالا</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">گروه</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">موجودی فعلی</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">حداقل مجاز (نقطه سفارش)</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">وضعیت بحران</th>
              </tr>
            </thead>
            {loading ? (
              <TableSkeleton rows={4} cols={6} />
            ) : lowStockItems.length === 0 ? (
              <tbody>
                <tr>
                  <td colSpan={6}>
                    <EmptyState
                      compact
                      icon="fa-circle-check"
                      title="اقلامی در وضعیت کم‌موجودی بحرانی نیستند"
                      description="موجودی کلیه اقلام استراتژیک بالاتر از حداقل ذخیره مجاز است."
                    />
                  </td>
                </tr>
              </tbody>
            ) : (
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {lowStockItems.map((item, idx) => (
                  <tr key={item.sku || idx} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition">
                    <td className="py-3 px-4 font-mono font-bold text-slate-600 dark:text-slate-300 whitespace-nowrap" dir="ltr">
                      {item.sku}
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-900 dark:text-white min-w-[170px]">{item.name}</td>
                    <td className="py-3 px-4 text-slate-500 dark:text-slate-400 whitespace-nowrap">{item.category}</td>
                    <td className="py-3 px-4 font-black text-rose-600 dark:text-rose-400 text-sm whitespace-nowrap tabular-nums">
                      {(item.current_stock ?? 0).toLocaleString('fa-IR')} واحد
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-400 font-bold whitespace-nowrap tabular-nums">
                      {(item.min_stock ?? 0).toLocaleString('fa-IR')} واحد
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700 dark:bg-rose-950/80 dark:text-rose-300">
                        {item.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            )}
          </table>
        </div>
      </div>

      {/* Near-Expiry Batches Section */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-black text-xs text-slate-800 dark:text-white flex items-center gap-2">
            <i className="fa-solid fa-hourglass-half text-amber-500 dark:text-amber-400" aria-hidden="true"></i>
            <span>پایش تاریخ انقضای محموله‌های فعال در انبار (FEFO Priority)</span>
          </h2>
          <span className="text-xs px-2.5 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/80 text-amber-700 dark:text-amber-300 font-bold tabular-nums">
            {expiringItems.length.toLocaleString('fa-IR')} بچ دارای تاریخ انقضا
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-bold">
              <tr>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">کد کالا</th>
                <th scope="col" className="py-3 px-4">نام کالا</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">شماره بچ</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">محل نگهداری</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">موجودی بچ</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">تاریخ انقضا</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">اولویت خروج</th>
              </tr>
            </thead>
            {loading ? (
              <TableSkeleton rows={4} cols={7} />
            ) : expiringItems.length === 0 ? (
              <tbody>
                <tr>
                  <td colSpan={7}>
                    <EmptyState
                      compact
                      icon="fa-hourglass-half"
                      title="محموله نزدیک به انقضا یافت نشد"
                      description="بچ دارای تاریخ انقضای نزدیک در سیستم ثبت نشده است."
                    />
                  </td>
                </tr>
              </tbody>
            ) : (
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {expiringItems.map((b, idx) => (
                  <tr key={b.batch_number || idx} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition">
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap" dir="ltr">
                      {b.sku}
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-900 dark:text-white min-w-[170px]">{b.name}</td>
                    <td className="py-3 px-4 font-mono font-bold text-slate-700 dark:text-slate-300 whitespace-nowrap" dir="ltr">
                      {b.batch_number}
                    </td>
                    <td className="py-3 px-4 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {b.warehouse} - <span dir="ltr" className="font-mono">{b.location}</span>
                    </td>
                    <td className="py-3 px-4 font-black whitespace-nowrap tabular-nums">
                      {(b.quantity ?? 0).toLocaleString('fa-IR')} واحد
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-amber-600 dark:text-amber-400 whitespace-nowrap" dir="ltr">
                      {b.expiry_date}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="inline-block px-2.5 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 dark:bg-amber-950/80 text-amber-700 dark:text-amber-300">
                        اولویت FEFO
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

export default ReportsTurnoverAlertsPage;
