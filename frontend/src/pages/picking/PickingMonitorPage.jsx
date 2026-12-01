import React, { useState, useEffect } from 'react';
import { pickingApi } from '../../api/client';
import { useApp } from '../../contexts/AppContext';
import PageHeader from '../../components/ui/PageHeader';
import EmptyState from '../../components/ui/EmptyState';
import { TableSkeleton } from '../../components/ui/TableSkeleton';

const PickingMonitorPage = () => {
  const { showToast } = useApp();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await pickingApi.getTasks();
      setTasks(res.data);
    } catch (err) {
      console.error(err);
      showToast('خطا در بارگذاری مانیتورینگ برداشت', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === 'completed').length;
  const pendingTasks = tasks.filter((t) => t.status !== 'completed').length;

  return (
    <div className="space-y-6">
      <PageHeader
        icon="fa-desktop"
        tone="amber"
        title="پایش عملیات برداشت و مدیریت مغایرت‌ها (Picking Monitor)"
        subtitle="نظارت برخط بر سرعت جمع‌آوری سفارشات در سوله‌ها، عملکرد تیم پیکینگ و ثبت کسری موجودی فیزیکی"
        actions={
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="px-3.5 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-60 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap"
          >
            <i className={`fa-solid fa-rotate-right ${loading ? 'animate-spin' : ''}`} aria-hidden="true"></i>
            <span>بروزرسانی وضعیت</span>
          </button>
        }
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">کل سفارشات برداشت</span>
            <div className="text-xl font-black text-slate-900 dark:text-white mt-1 tabular-nums">
              {totalTasks.toLocaleString('fa-IR')} دستور
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/70 text-blue-600 dark:text-blue-400 flex items-center justify-center text-base">
            <i className="fa-solid fa-clipboard-list" aria-hidden="true"></i>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">تکمیل‌شده و بارگیری</span>
            <div className="text-xl font-black text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">
              {completedTasks.toLocaleString('fa-IR')} دستور
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-base">
            <i className="fa-solid fa-check-circle" aria-hidden="true"></i>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">در حال جمع‌آوری در راهروها</span>
            <div className="text-xl font-black text-amber-600 dark:text-amber-400 mt-1 tabular-nums">
              {pendingTasks.toLocaleString('fa-IR')} دستور
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/70 text-amber-600 dark:text-amber-400 flex items-center justify-center text-base">
            <i className="fa-solid fa-person-walking-luggage" aria-hidden="true"></i>
          </div>
        </div>
      </div>

      {/* Picking Monitor Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 font-black text-xs text-slate-800 dark:text-white">
          وضعیت پیشرفت آنلاین کلیه تسک‌های برداشت فعال
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-bold">
              <tr>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">شماره دستور</th>
                <th scope="col" className="py-3 px-4">مقصد اعزام</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">اپراتور مسئول</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">کل اقلام</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">اقلام برداشته‌شده</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">درصد پیشرفت</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">وضعیت</th>
              </tr>
            </thead>
            {loading ? (
              <TableSkeleton rows={5} cols={7} />
            ) : tasks.length === 0 ? (
              <tbody>
                <tr>
                  <td colSpan={7}>
                    <EmptyState
                      icon="fa-desktop"
                      title="دستور برداشتی برای پایش وجود ندارد"
                      description="تمامی عملیات برداشت فعلی به اتمام رسیده‌اند یا هنوز دستوری صادر نشده است."
                    />
                  </td>
                </tr>
              </tbody>
            ) : (
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {tasks.map((task) => {
                  const percent = Math.min(100, Math.round(((task.picked_items || 0) / (task.total_items || 1)) * 100));
                  return (
                    <tr key={task.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition">
                      <td className="py-3 px-4 font-mono font-bold text-amber-600 dark:text-amber-400 whitespace-nowrap" dir="ltr">
                        {task.task_number}
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-900 dark:text-white min-w-[160px]">
                        {task.destination_name || 'مقصد عملیات'}
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {task.assigned_picker || 'انباردار ۱'}
                      </td>
                      <td className="py-3 px-4 font-bold whitespace-nowrap tabular-nums">
                        {(task.total_items || 0).toLocaleString('fa-IR')} واحد
                      </td>
                      <td className="py-3 px-4 font-bold text-emerald-600 dark:text-emerald-400 whitespace-nowrap tabular-nums">
                        {(task.picked_items || 0).toLocaleString('fa-IR')} واحد
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <div className="w-24 h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-amber-500 rounded-full"
                              style={{ width: `${percent}%` }}
                            ></div>
                          </div>
                          <span className="font-stat text-[11px] font-bold text-slate-600 dark:text-slate-300 tabular-nums">
                            {percent.toLocaleString('fa-IR')}٪
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            task.status === 'completed'
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300'
                              : 'bg-amber-100 text-amber-700 dark:bg-amber-950/80 dark:text-amber-300'
                          }`}
                        >
                          {task.status === 'completed' ? 'تکمیل شد' : 'در حال اجرا'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            )}
          </table>
        </div>
      </div>
    </div>
  );
};

export default PickingMonitorPage;
