import React, { useState, useEffect } from 'react';
import { reportsApi } from '../../api/client';
import { useApp } from '../../contexts/AppContext';
import PageHeader from '../../components/ui/PageHeader';
import EmptyState from '../../components/ui/EmptyState';
import { TableSkeleton, CardGridSkeleton } from '../../components/ui/TableSkeleton';

const ReportsValuationPage = () => {
  const { showToast } = useApp();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await reportsApi.getValuation();
      setData(res.data);
    } catch (err) {
      console.error(err);
      showToast('خطا در بارگذاری گزارش ارزش‌گذاری', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const totalValuation = data?.total_valuation ?? 0;
  const categories = Object.entries(data?.categories_breakdown || {});
  const warehouses = Object.entries(data?.warehouses_breakdown || {});

  const formatBillion = (val) =>
    (Number(val || 0) / 1000000000).toLocaleString('fa-IR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  return (
    <div className="space-y-6">
      <PageHeader
        icon="fa-coins"
        tone="teal"
        title="گزارش ارزش موجودی انبارها و تراز سرمایه‌ای"
        subtitle="ارزش‌گذاری ریالی دارایی‌های امدادی به تفکیک دسته‌بندی کالاها و انبارهای منطقه‌ای"
        actions={
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow-xs whitespace-nowrap no-print"
          >
            <i className="fa-solid fa-print" aria-hidden="true"></i>
            <span>چاپ گزارش ارزش‌گذاری</span>
          </button>
        }
      />

      {/* KPI Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">ارزش کل دارایی موجود</span>
          <div className="text-2xl font-black text-slate-900 dark:text-white mt-1.5 tabular-nums">
            {loading && !data ? '...' : `${formatBillion(totalValuation)} میلیارد تومان`}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {loading && !data ? 'در حال محاسبه...' : `${totalValuation.toLocaleString('fa-IR')} تومان مصوب`}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">تعداد کل اقلام فیزیکی</span>
          <div className="text-2xl font-black text-teal-600 dark:text-teal-400 mt-1.5 tabular-nums">
            {loading && !data ? '...' : `${(data?.total_quantity ?? 0).toLocaleString('fa-IR')} واحد`}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            در {(warehouses.length || 3).toLocaleString('fa-IR')} انبار فعال بحران
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">روش ارزش‌گذاری حسابداری</span>
          <div className="text-xl font-black text-blue-600 dark:text-blue-400 mt-1.5">میانگین موزون / FIFO</div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">مطابق استانداردهای بخش عمومی</div>
        </div>
      </div>

      {/* Breakdown by Category */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="font-black text-xs text-slate-800 dark:text-slate-200 flex items-center gap-2">
            <i className="fa-solid fa-chart-pie text-teal-600 dark:text-teal-400" aria-hidden="true"></i>
            <span>ارزش دارایی به تفکیک دسته‌بندی کالاهای امدادی</span>
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-bold">
              <tr>
                <th scope="col" className="py-3 px-4">گروه کالا</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">تعداد بچ‌ها</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">تعداد واحد فیزیکی</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">ارزش ریالی (تومان)</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">سهم از کل دارایی</th>
              </tr>
            </thead>
            {loading ? (
              <TableSkeleton rows={4} cols={5} />
            ) : categories.length === 0 ? (
              <tbody>
                <tr>
                  <td colSpan={5}>
                    <EmptyState
                      compact
                      icon="fa-chart-pie"
                      title="اطلاعات تفکیک دسته‌بندی موجود نیست"
                      description="داده‌ای برای ارزش‌گذاری به تفکیک گروه کالا دریافت نشد."
                    />
                  </td>
                </tr>
              </tbody>
            ) : (
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {categories.map(([name, cat]) => {
                  const share = Math.min(100, Math.max(0, Math.round(((cat.value || 0) / (totalValuation || 1)) * 100)));
                  return (
                    <tr key={name} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition">
                      <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">{name}</td>
                      <td className="py-3 px-4 font-stat whitespace-nowrap tabular-nums">
                        {(cat.count || 0).toLocaleString('fa-IR')} بچ
                      </td>
                      <td className="py-3 px-4 font-black whitespace-nowrap tabular-nums">
                        {(cat.quantity || 0).toLocaleString('fa-IR')}
                      </td>
                      <td className="py-3 px-4 font-black text-teal-600 dark:text-teal-400 whitespace-nowrap tabular-nums">
                        {(cat.value || 0).toLocaleString('fa-IR')}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <div className="w-24 h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                            <div className="h-full bg-teal-500 rounded-full" style={{ width: `${share}%` }}></div>
                          </div>
                          <span className="font-stat text-[11px] font-bold tabular-nums">
                            {share.toLocaleString('fa-IR')}٪
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            )}
          </table>
        </div>
      </div>

      {/* Breakdown by Warehouse */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-4">
        <h2 className="font-black text-xs text-slate-800 dark:text-slate-200 flex items-center gap-2">
          <i className="fa-solid fa-warehouse text-blue-600 dark:text-blue-400" aria-hidden="true"></i>
          <span>توزیع ارزش دارایی به تفکیک سوله‌ها و انبارها</span>
        </h2>

        {loading ? (
          <CardGridSkeleton count={3} />
        ) : warehouses.length === 0 ? (
          <EmptyState
            compact
            icon="fa-warehouse"
            title="اطلاعات تفکیک انبارها موجود نیست"
            description="هنوز داده‌ای برای نمایش سهم ارزش هر انبار ثبت نشده است."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {warehouses.map(([name, wh]) => (
              <div
                key={name}
                className="p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-2"
              >
                <div className="font-black text-xs text-slate-900 dark:text-white">{name}</div>
                <div className="text-lg font-black text-blue-600 dark:text-blue-400 tabular-nums">
                  {formatBillion(wh.value)} میلیارد تومان
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  شامل {(wh.quantity || 0).toLocaleString('fa-IR')} واحد کالای ذخیره‌شده
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ReportsValuationPage;
