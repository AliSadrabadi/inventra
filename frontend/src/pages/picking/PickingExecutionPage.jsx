import React, { useState, useEffect } from 'react';
import { pickingApi } from '../../api/client';
import { useApp } from '../../contexts/AppContext';
import PageHeader from '../../components/ui/PageHeader';
import EmptyState from '../../components/ui/EmptyState';
import { CardGridSkeleton } from '../../components/ui/TableSkeleton';

const PickingExecutionPage = () => {
  const { showToast } = useApp();
  const [tasks, setTasks] = useState([]);
  const [activeTask, setActiveTask] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadData = async (keepTaskId = null) => {
    setLoading(true);
    try {
      const res = await pickingApi.getTasks();
      setTasks(res.data);
      if (res.data.length > 0) {
        const targetId = keepTaskId ?? activeTask?.id;
        const matched = targetId ? res.data.find((t) => t.id === targetId) : null;
        setActiveTask(matched || res.data[0]);
      } else {
        setActiveTask(null);
      }
    } catch (err) {
      console.error(err);
      showToast('خطا در بارگذاری کارتابل برداشت', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleScanItem = async (itemId) => {
    if (!activeTask) return;
    try {
      const res = await pickingApi.scanItem(activeTask.id, { item_id: itemId, quantity: 10 });
      setActiveTask(res.data);
      showToast('بارکد قلم تأیید شد و تعداد برداشتی به‌روزرسانی گردید.');
      loadData(activeTask.id);
    } catch (err) {
      console.error(err);
      showToast('خطا در ثبت اسکن قلم', 'error');
    }
  };

  const progressPct = activeTask
    ? Math.min(100, Math.round(((activeTask.picked_items || 0) / (activeTask.total_items || 1)) * 100))
    : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        icon="fa-barcode"
        tone="amber"
        title="کارتابل اجرای جمع‌آوری کالا (Picking Execution)"
        subtitle="راهنمای گام‌به‌گام انباردار، مسیریابی در راهروها و اسکن بارکد اقلام بر اساس لیست تخصیص"
        actions={
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
            سفارش فعال:{' '}
            <span dir="ltr" className="font-mono text-amber-600 dark:text-amber-400 font-black">
              {activeTask?.task_number || 'ندارد'}
            </span>
          </span>
        }
      />

      {loading && tasks.length === 0 ? (
        <CardGridSkeleton count={2} colsClass="grid-cols-1 lg:grid-cols-2" />
      ) : !activeTask ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs">
          <EmptyState
            icon="fa-barcode"
            title="تسک برداشتی در حال حاضر وجود ندارد"
            description="به محض صدور دستور برداشت یا تخصیص حواله جدید، فهرست اقلام اینجا نمایش داده می‌شود."
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Picking Task Workbench */}
          <div className="lg:col-span-2 bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
              <div>
                <span className="text-xs font-black text-slate-900 dark:text-white">
                  دستور جمع‌آوری <span dir="ltr" className="font-mono">{activeTask.task_number}</span>
                </span>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  مقصد اعزام: {activeTask.destination_name || 'مقصد عملیات'}
                </div>
              </div>
              <span
                className={`px-3 py-1 rounded-xl text-xs font-bold ${
                  activeTask.status === 'completed'
                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300'
                    : 'bg-amber-100 text-amber-700 dark:bg-amber-950/80 dark:text-amber-300'
                }`}
              >
                {activeTask.status === 'completed' ? 'تکمیل و تحویل به سکو' : 'در حال جمع‌آوری'}
              </span>
            </div>

            {/* Overall Progress */}
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="font-bold text-slate-600 dark:text-slate-400">پیشرفت جمع‌آوری سفارش:</span>
                <span className="font-stat font-black text-amber-600 dark:text-amber-400 tabular-nums">
                  {(activeTask.picked_items || 0).toLocaleString('fa-IR')} از {(activeTask.total_items || 0).toLocaleString('fa-IR')} واحد ({progressPct.toLocaleString('fa-IR')}٪)
                </span>
              </div>
              <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-amber-500 rounded-full transition-all"
                  style={{ width: `${progressPct}%` }}
                ></div>
              </div>
            </div>

            {/* Items Checklist to Pick */}
            <div className="space-y-3">
              <h3 className="font-bold text-xs text-slate-700 dark:text-slate-300">
                اقلام مندرج در لیست خروج (به ترتیب راهرو و قفسه)
              </h3>

              <div className="space-y-3">
                {(activeTask.items || []).map((item) => (
                  <div
                    key={item.id}
                    className={`p-4 rounded-xl border transition ${
                      item.is_completed
                        ? 'border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/50 dark:bg-emerald-950/20'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            dir="ltr"
                            className="font-mono text-xs px-2 py-0.5 rounded-md bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-bold"
                          >
                            {item.location_label}
                          </span>
                          <span className="font-black text-sm text-slate-900 dark:text-white">
                            {item.item_name}
                          </span>
                        </div>
                        <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                          بچ: <span dir="ltr">{item.batch_number}</span> | SKU: <span dir="ltr">{item.sku}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 self-stretch sm:self-auto justify-between sm:justify-start shrink-0">
                        <div className="text-right tabular-nums">
                          <div className="font-black text-base text-slate-900 dark:text-white">
                            {item.picked_qty} / {item.requested_qty}
                          </div>
                          <span className="text-[10px] text-slate-400">{item.uom}</span>
                        </div>

                        {!item.is_completed ? (
                          <button
                            type="button"
                            onClick={() => handleScanItem(item.id)}
                            className="px-3.5 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow-xs shadow-amber-500/20 whitespace-nowrap"
                          >
                            <i className="fa-solid fa-barcode" aria-hidden="true"></i>
                            <span>اسکن و برداشت</span>
                          </button>
                        ) : (
                          <span className="px-3 py-1.5 bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300 rounded-xl text-xs font-bold flex items-center gap-1 whitespace-nowrap">
                            <i className="fa-solid fa-check" aria-hidden="true"></i>
                            <span>برداشت شد</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Picking Tasks Sidebar List */}
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-3">
            <h3 className="font-black text-xs text-slate-800 dark:text-white">دستورهای برداشت باز</h3>
            <div className="space-y-2">
              {tasks.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTask(t)}
                  className={`w-full text-right p-3 rounded-xl border text-xs transition ${
                    activeTask?.id === t.id
                      ? 'border-amber-500 bg-amber-50/70 dark:bg-amber-950/70'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-center justify-between font-bold gap-2">
                    <span dir="ltr" className="font-mono text-slate-800 dark:text-slate-100">{t.task_number}</span>
                    <span className="font-mono text-amber-600 dark:text-amber-400 tabular-nums">
                      {t.picked_items}/{t.total_items}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">
                    {t.assigned_picker || 'انباردار ۱'}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PickingExecutionPage;
