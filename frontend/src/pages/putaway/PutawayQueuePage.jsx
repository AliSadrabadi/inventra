import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { putawayApi } from '../../api/client';
import { useApp } from '../../contexts/AppContext';
import PageHeader from '../../components/ui/PageHeader';
import Modal from '../../components/ui/Modal';
import ConfirmModal from '../../components/ui/ConfirmModal';
import EmptyState from '../../components/ui/EmptyState';
import { TableSkeleton } from '../../components/ui/TableSkeleton';

const PutawayQueuePage = () => {
  const navigate = useNavigate();
  const { showToast } = useApp();
  const [queue, setQueue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [editingItem, setEditingItem] = useState(null);
  const [editForm, setEditForm] = useState({ suggested_location_label: '', assigned_operator: '', priority: 'normal', status: 'pending' });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await putawayApi.getQueue();
      setQueue(res.data);
    } catch (err) {
      console.error(err);
      showToast('خطا در بارگذاری صف جانمایی', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openEditModal = (item) => {
    setEditingItem(item);
    setEditForm({
      suggested_location_label: item.suggested_location_label || '',
      assigned_operator: item.assigned_operator || 'اپراتور شیفت ۱',
      priority: item.priority || 'normal',
      status: item.status || 'pending',
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingItem) return;
    try {
      await putawayApi.updateQueueItem(editingItem.id, editForm);
      showToast(`ردیف جانمایی «${editingItem.item_name}» ویرایش شد.`);
      setEditingItem(null);
      loadData();
    } catch (err) {
      console.error(err);
      showToast('خطا در ویرایش صف جانمایی', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await putawayApi.deleteQueueItem(deleteTarget.id);
      showToast(`ردیف «${deleteTarget.item_name}» از صف جانمایی حذف شد.`, 'info');
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      console.error(err);
      showToast('خطا در حذف ردیف جانمایی', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const q = search.toLowerCase();
  const filtered = queue.filter(
    (item) =>
      (item.item_name || '').toLowerCase().includes(q) ||
      (item.batch_number || '').toLowerCase().includes(q) ||
      (item.suggested_location_label || '').toLowerCase().includes(q)
  );

  return (
    <div className="space-y-6">
      <PageHeader
        icon="fa-list-check"
        tone="indigo"
        title="صف اقلام در انتظار جانمایی (Putaway Queue)"
        subtitle="فهرست محموله‌های تخلیه‌شده در بارانداز نیازمند انتقال و چیدمان درون قفسه‌ها"
        actions={
          <button
            type="button"
            onClick={() => navigate('/putaway-execution')}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow-xs whitespace-nowrap"
          >
            <i className="fa-solid fa-qrcode text-[11px]" aria-hidden="true"></i>
            <span>ورود به کارتابل اجرای جانمایی</span>
          </button>
        }
      />

      {/* Search Bar */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <input
            type="text"
            aria-label="جستجو در نام کالا، شماره بچ یا قفسه پیشنهادی"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجو در نام کالا، شماره سند رسید یا قفسه پیشنهادی..."
            className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70 focus:border-indigo-500 rounded-xl pr-8 pl-3 py-2 outline-none text-slate-700 dark:text-slate-200"
          />
          <i className="fa-solid fa-magnifying-glass absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" aria-hidden="true"></i>
        </div>
        <div className="text-slate-500 dark:text-slate-400 font-bold tabular-nums">
          اقلام در انتظار: {filtered.length.toLocaleString('fa-IR')} ردیف
        </div>
      </div>

      {/* Queue Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-bold">
              <tr>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">شماره سند ورود</th>
                <th scope="col" className="py-3 px-4">نام قلم کالا</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">شماره بچ</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">تعداد</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">انبار مقصد</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">قفسه پیشنهادی سیستم</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">اپراتور مسئول</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">اولویت</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">وضعیت</th>
                <th scope="col" className="py-3 px-4 text-center whitespace-nowrap">عملیات</th>
              </tr>
            </thead>
            {loading ? (
              <TableSkeleton rows={5} cols={10} />
            ) : filtered.length === 0 ? (
              <tbody>
                <tr>
                  <td colSpan={10}>
                    <EmptyState
                      icon="fa-list-check"
                      title="صف جانمایی خالی است"
                      description="تمامی محموله‌های ورودی جانمایی شده‌اند یا موردی مطابق جستجو یافت نشد."
                    />
                  </td>
                </tr>
              </tbody>
            ) : (
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition">
                    <td className="py-3 px-4 font-mono font-bold text-slate-600 dark:text-slate-300 whitespace-nowrap" dir="ltr">
                      {item.doc_number || 'REC-1405'}
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-900 dark:text-white min-w-[180px]">
                      {item.item_name}
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap" dir="ltr">
                      {item.batch_number}
                    </td>
                    <td className="py-3 px-4 font-black text-slate-900 dark:text-white whitespace-nowrap tabular-nums">
                      {item.quantity?.toLocaleString('fa-IR')} {item.uom}
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {item.warehouse_name}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        dir="ltr"
                        className="inline-block px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 font-mono font-bold text-xs"
                      >
                        {item.suggested_location_label || 'A-12-04'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {item.assigned_operator || 'علی کریمی'}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          item.priority === 'urgent'
                            ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/80 dark:text-rose-300'
                            : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {item.priority === 'urgent' ? 'فوری بحرانی' : 'عادی'}
                      </span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          item.status === 'completed'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300'
                            : 'bg-amber-100 text-amber-700 dark:bg-amber-950/80 dark:text-amber-300'
                        }`}
                      >
                        {item.status === 'completed' ? 'تکمیل شد' : 'در صف انتقال'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      <div className="inline-flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => navigate('/putaway-execution', { state: { taskId: item.id } })}
                          className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold text-xs inline-flex items-center gap-1.5 transition"
                        >
                          <i className="fa-solid fa-dolly" aria-hidden="true"></i>
                          <span>اجرای چینش</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          aria-label={`ویرایش ${item.item_name}`}
                          title="ویرایش اولویت و قفسه پیشنهادی"
                          className="w-8 h-8 inline-flex items-center justify-center text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition"
                        >
                          <i className="fa-solid fa-pen-to-square" aria-hidden="true"></i>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          aria-label={`حذف ${item.item_name}`}
                          title="حذف از صف جانمایی"
                          className="w-8 h-8 inline-flex items-center justify-center text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition"
                        >
                          <i className="fa-solid fa-trash-can" aria-hidden="true"></i>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            )}
          </table>
        </div>
      </div>

      {/* Edit Queue Item Modal */}
      <Modal
        open={Boolean(editingItem)}
        onClose={() => setEditingItem(null)}
        title={editingItem ? `ویرایش ردیف جانمایی «${editingItem.item_name}»` : ''}
        maxWidth="md"
      >
        <form onSubmit={handleSaveEdit} className="space-y-3.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="pq-loc" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                قفسه پیشنهادی
              </label>
              <input
                id="pq-loc"
                type="text"
                dir="ltr"
                value={editForm.suggested_location_label}
                onChange={(e) => setEditForm({ ...editForm, suggested_location_label: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-indigo-500 font-mono text-left dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="pq-op" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                اپراتور مسئول
              </label>
              <input
                id="pq-op"
                type="text"
                value={editForm.assigned_operator}
                onChange={(e) => setEditForm({ ...editForm, assigned_operator: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-indigo-500 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="pq-prio" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                اولویت
              </label>
              <select
                id="pq-prio"
                value={editForm.priority}
                onChange={(e) => setEditForm({ ...editForm, priority: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-indigo-500 font-bold dark:text-slate-100"
              >
                <option value="normal">عادی</option>
                <option value="urgent">فوری / اضطراری</option>
              </select>
            </div>
            <div>
              <label htmlFor="pq-status" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                وضعیت
              </label>
              <select
                id="pq-status"
                value={editForm.status}
                onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-indigo-500 font-bold dark:text-slate-100"
              >
                <option value="pending">در صف جانمایی</option>
                <option value="in_progress">در حال انتقال</option>
                <option value="completed">جانمایی تکمیل شده</option>
                <option value="discrepancy">دارای مغایرت فیزیکی</option>
              </select>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingItem(null)}
              className="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold transition"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold transition"
            >
              ذخیره تغییرات
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="حذف از صف جانمایی"
        message={
          deleteTarget
            ? `آیا از حذف «${deleteTarget.item_name}» (بچ ${deleteTarget.batch_number}) از صف انتظار جانمایی اطمینان دارید؟`
            : ''
        }
      />
    </div>
  );
};

export default PutawayQueuePage;
