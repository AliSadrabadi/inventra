import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { putawayApi, warehousesApi } from '../../api/client';
import { useApp } from '../../contexts/AppContext';
import PageHeader from '../../components/ui/PageHeader';
import { CardGridSkeleton } from '../../components/ui/TableSkeleton';

const PutawayExecutionPage = () => {
  const { showToast } = useApp();
  const location = useLocation();
  const [tasks, setTasks] = useState([]);
  const [activeTask, setActiveTask] = useState(null);
  const [scannedShelf, setScannedShelf] = useState('');
  const [shelves, setShelves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isExecuting, setIsExecuting] = useState(false);

  const loadData = async (preferredTaskId = null) => {
    setLoading(true);
    try {
      const [qRes, shRes] = await Promise.all([
        putawayApi.getQueue(),
        warehousesApi.getShelves(),
      ]);
      const pendingTasks = qRes.data.filter((t) => t.status !== 'completed');
      setTasks(pendingTasks);
      setShelves(shRes.data);
      if (pendingTasks.length > 0) {
        const chosen =
          (preferredTaskId && pendingTasks.find((t) => t.id === preferredTaskId)) ||
          pendingTasks[0];
        setActiveTask(chosen);
        setScannedShelf(chosen.suggested_location_label || '');
      } else {
        setActiveTask(null);
        setScannedShelf('');
      }
    } catch (err) {
      console.error(err);
      showToast('خطا در بارگذاری کارتابل جانمایی', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(location.state?.taskId);
  }, [location.state?.taskId]);

  const handleExecute = async () => {
    if (!activeTask || !scannedShelf) return;
    setIsExecuting(true);
    try {
      await putawayApi.executePutaway(activeTask.id, { shelf_code: scannedShelf });
      showToast(
        `جانمایی ${activeTask.quantity} واحد از «${activeTask.item_name}» در قفسه ${scannedShelf} با موفقیت تایید و ثبت شد.`
      );
      loadData();
    } catch (err) {
      console.error(err);
      showToast('خطا در اجرای جانمایی', 'error');
    } finally {
      setIsExecuting(false);
    }
  };

  const currentIndex = activeTask ? tasks.findIndex((t) => t.id === activeTask.id) : -1;
  const hasNextTask = currentIndex >= 0 && currentIndex < tasks.length - 1;

  return (
    <div className="space-y-6">
      <PageHeader
        icon="fa-qrcode"
        tone="indigo"
        title="کارتابل اجرای جانمایی و اسکن بارکد قفسه"
        subtitle="دستیار عملیاتی اپراتور لیفتراک، اعتبارسنجی بارکد موقعیت فیزیکی و تایید استقرار پالت"
        actions={
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
            تسک‌های باقیمانده:{' '}
            <span className="font-stat text-indigo-600 dark:text-indigo-400 font-black tabular-nums">
              {tasks.length.toLocaleString('fa-IR')}
            </span>
          </span>
        }
      />

      {loading ? (
        <CardGridSkeleton count={2} colsClass="grid-cols-1 lg:grid-cols-2" />
      ) : !activeTask ? (
        <div className="bg-white dark:bg-slate-900 p-10 sm:p-12 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs text-center space-y-3">
          <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto text-2xl">
            <i className="fa-solid fa-circle-check" aria-hidden="true"></i>
          </div>
          <h2 className="text-base font-black text-slate-800 dark:text-white">
            کلیه اقلام تخلیه‌شده با موفقیت در قفسه‌ها چیدمان شدند!
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
            در حال حاضر قلم جدیدی در صف انتظار قرار ندارد. به محض ثبت رسید انبار جدید، وظایف در اینجا نمایش داده خواهند شد.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Execution Card */}
          <div className="lg:col-span-2 bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
              <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/70 px-2.5 py-1 rounded-lg">
                تسک فعال جانمایی #{activeTask.id}
              </span>
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                سند ورود: <span dir="ltr">{activeTask.doc_number}</span>
              </span>
            </div>

            {/* Item Info Box */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-black text-sm text-slate-900 dark:text-white">{activeTask.item_name}</h3>
                  <div className="font-mono text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    کد استاندارد: <span dir="ltr">{activeTask.sku}</span>
                  </div>
                </div>
                <div className="text-left sm:text-right">
                  <div className="font-black text-xl text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {activeTask.quantity?.toLocaleString('fa-IR')}{' '}
                    <span className="text-xs font-normal text-slate-400">{activeTask.uom}</span>
                  </div>
                  <span className="text-[11px] font-mono text-slate-400">
                    بچ: <span dir="ltr">{activeTask.batch_number}</span>
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-2 border-t border-slate-200 dark:border-slate-700">
                <div>
                  <span className="text-slate-400">انبار مقصد:</span>
                  <div className="font-bold text-slate-700 dark:text-slate-200 mt-0.5">{activeTask.warehouse_name}</div>
                </div>
                <div>
                  <span className="text-slate-400">قفسه بهینه پیشنهادی:</span>
                  <div dir="ltr" className="font-mono font-bold text-indigo-600 dark:text-indigo-400 mt-0.5 text-right">
                    {activeTask.suggested_location_label || 'A-12-04'}
                  </div>
                </div>
              </div>
            </div>

            {/* Scan / Target Shelf Form */}
            <div className="space-y-2.5">
              <label htmlFor="putaway-shelf-input" className="block font-bold text-xs text-slate-700 dark:text-slate-300">
                اسکن بارکد قفسه فیزیکی یا انتخاب محل نهایی چیدمان
              </label>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <div className="relative flex-1">
                  <input
                    id="putaway-shelf-input"
                    type="text"
                    dir="ltr"
                    value={scannedShelf}
                    onChange={(e) => setScannedShelf(e.target.value)}
                    placeholder="A-12-04"
                    className="w-full bg-slate-100 dark:bg-slate-800 border-2 border-indigo-200 dark:border-indigo-900 focus:border-indigo-500 rounded-xl pr-10 pl-3 py-2.5 font-mono font-black text-sm text-slate-800 dark:text-slate-100 text-left outline-none"
                  />
                  <i className="fa-solid fa-barcode absolute right-3 top-1/2 -translate-y-1/2 text-indigo-500 text-base pointer-events-none" aria-hidden="true"></i>
                </div>

                <select
                  aria-label="انتخاب سریع قفسه"
                  value={scannedShelf}
                  onChange={(e) => setScannedShelf(e.target.value)}
                  className="bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-3 text-xs font-bold outline-none focus:border-indigo-500 dark:text-slate-100"
                >
                  <option value="">انتخاب سریع قفسه...</option>
                  {shelves.map((sh) => (
                    <option key={sh.id} value={sh.code}>
                      قفسه {sh.code} ({sh.used_capacity}/{sh.total_capacity})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                disabled={!hasNextTask}
                onClick={() => {
                  if (hasNextTask) {
                    const nextTask = tasks[currentIndex + 1];
                    setActiveTask(nextTask);
                    setScannedShelf(nextTask.suggested_location_label || '');
                  }
                }}
                className="px-4 py-2.5 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white disabled:opacity-40 text-xs font-bold transition"
              >
                تسک بعدی &larr;
              </button>

              <button
                type="button"
                onClick={handleExecute}
                disabled={isExecuting || !scannedShelf}
                className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black flex items-center gap-2 transition shadow-sm shadow-emerald-600/20 disabled:opacity-50"
              >
                <i className={`fa-solid ${isExecuting ? 'fa-spinner animate-spin' : 'fa-check-double'}`} aria-hidden="true"></i>
                <span>تایید استقرار در قفسه و ثبت نهایی در انبار</span>
              </button>
            </div>
          </div>

          {/* Queue Sidebar list */}
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-3">
            <h3 className="font-black text-xs text-slate-800 dark:text-white flex items-center justify-between">
              <span>صف انتظار چیدمان ({tasks.length.toLocaleString('fa-IR')})</span>
              <span className="text-[10px] text-slate-400">کلیک برای انتخاب</span>
            </h3>

            <div className="space-y-2 max-h-[500px] overflow-y-auto">
              {tasks.map((task) => (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => {
                    setActiveTask(task);
                    setScannedShelf(task.suggested_location_label || '');
                  }}
                  className={`w-full text-right p-3 rounded-xl border text-xs transition ${
                    activeTask?.id === task.id
                      ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/70'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-800 dark:text-slate-100 truncate">{task.item_name}</span>
                    <span className="font-black text-indigo-600 dark:text-indigo-400 shrink-0 tabular-nums">
                      {task.quantity?.toLocaleString('fa-IR')} {task.uom}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400 mt-1">
                    <span>پیشنهاد: <span dir="ltr" className="font-mono">{task.suggested_location_label}</span></span>
                    <span dir="ltr" className="font-mono text-[10px]">{task.batch_number}</span>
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

export default PutawayExecutionPage;
