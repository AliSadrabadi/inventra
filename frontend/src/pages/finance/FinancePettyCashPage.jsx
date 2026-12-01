import React, { useState, useEffect } from 'react';
import { financeApi } from '../../api/client';
import { useApp } from '../../contexts/AppContext';
import PageHeader from '../../components/ui/PageHeader';
import Modal from '../../components/ui/Modal';
import ConfirmModal from '../../components/ui/ConfirmModal';
import EmptyState from '../../components/ui/EmptyState';
import { TableSkeleton } from '../../components/ui/TableSkeleton';

const createInitialPettyLog = () => ({
  doc_number: `PTY-1405-0${Math.floor(100 + Math.random() * 900)}`,
  tx_type: 'expense',
  category: 'سوخت و ترابری',
  person: 'اصغر زمانی (مسئول تأسیسات)',
  amount: 5000000,
  description: 'تامین گازوئیل ژنراتور برق اضطراری سوله ۱',
  status: 'approved',
  date: '1405/02/16',
});

const FinancePettyCashPage = () => {
  const { showToast } = useApp();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [isAddModal, setIsAddModal] = useState(false);
  const [editingLog, setEditingLog] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [newLog, setNewLog] = useState(createInitialPettyLog);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await financeApi.getPettyCash();
      setLogs(res.data);
    } catch (err) {
      console.error(err);
      showToast('خطا در بارگذاری دفاتر تنخواه‌گردان', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreateModal = () => {
    setEditingLog(null);
    setNewLog(createInitialPettyLog());
    setIsAddModal(true);
  };

  const openEditModal = (log) => {
    setEditingLog(log);
    setNewLog({
      doc_number: log.doc_number || '',
      tx_type: log.tx_type || 'expense',
      category: log.category || 'سوخت و ترابری',
      person: log.person || '',
      amount: log.amount ?? 0,
      description: log.description || '',
      status: log.status || 'approved',
      date: log.date || '1405/02/16',
    });
    setIsAddModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editingLog) {
        await financeApi.updatePettyCash(editingLog.id, newLog);
        showToast(`سند تنخواه «${newLog.doc_number}» با موفقیت ویرایش شد.`);
      } else {
        await financeApi.createPettyCash(newLog);
        showToast(`سند تنخواه شماره ${newLog.doc_number} با موفقیت ثبت شد.`);
      }
      setIsAddModal(false);
      setEditingLog(null);
      setNewLog(createInitialPettyLog());
      loadData();
    } catch (err) {
      console.error(err);
      showToast(editingLog ? 'خطا در ویرایش سند تنخواه' : 'خطا در ثبت سند تنخواه', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await financeApi.deletePettyCash(deleteTarget.id);
      showToast(`سند تنخواه «${deleteTarget.doc_number}» حذف شد.`, 'info');
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      console.error(err);
      showToast('خطا در حذف سند تنخواه', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const q = search.toLowerCase();
  const filtered = logs.filter(
    (l) =>
      (l.doc_number || '').toLowerCase().includes(q) ||
      (l.person || '').toLowerCase().includes(q) ||
      (l.category || '').toLowerCase().includes(q)
  );

  return (
    <div className="space-y-6">
      <PageHeader
        icon="fa-wallet"
        tone="emerald"
        title="تنخواه‌گردان و هزینه‌های عملیاتی پایگاه (Petty Cash)"
        subtitle="مدیریت هزینه‌های فوری سوخت، تعمیرات اضطراری بالابر، پذیرایی امدادگران و اسناد خرد"
        actions={
          <button
            type="button"
            onClick={openCreateModal}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow-xs whitespace-nowrap"
          >
            <i className="fa-solid fa-plus text-[11px]" aria-hidden="true"></i>
            <span>ثبت هزینه / شارژ تنخواه</span>
          </button>
        }
      />

      {/* Search */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <input
            type="text"
            aria-label="جستجو در شرح هزینه یا مسئول تنخواه"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجو در شرح هزینه، مسئول تنخواه..."
            className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70 focus:border-emerald-500 rounded-xl pr-8 pl-3 py-2 outline-none text-slate-700 dark:text-slate-200"
          />
          <i className="fa-solid fa-magnifying-glass absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" aria-hidden="true"></i>
        </div>
        <div className="text-slate-500 dark:text-slate-400 font-bold tabular-nums">
          تعداد اسناد: {filtered.length.toLocaleString('fa-IR')}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-bold">
              <tr>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">شماره سند</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">نوع تراکنش</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">دسته‌بندی هزینه</th>
                <th scope="col" className="py-3 px-4">شرح هزینه</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">مسئول هزینه / مجری</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">مبلغ (تومان)</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">تاریخ</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">وضعیت تأیید</th>
                <th scope="col" className="py-3 px-4 text-center whitespace-nowrap">عملیات</th>
              </tr>
            </thead>
            {loading ? (
              <TableSkeleton rows={5} cols={9} />
            ) : filtered.length === 0 ? (
              <tbody>
                <tr>
                  <td colSpan={9}>
                    <EmptyState
                      icon="fa-wallet"
                      title="سند تنخواهی یافت نشد"
                      description="موردی مطابق فیلتر جستجو در دفاتر تنخواه‌گردان ثبت نشده است."
                    />
                  </td>
                </tr>
              </tbody>
            ) : (
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {filtered.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition">
                    <td className="py-3 px-4 font-mono font-bold text-emerald-600 dark:text-emerald-400 whitespace-nowrap" dir="ltr">
                      {log.doc_number}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-md text-[10px] font-bold ${
                          log.tx_type === 'topup'
                            ? 'bg-blue-100 text-blue-700 dark:bg-blue-950/80 dark:text-blue-300'
                            : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {log.tx_type === 'topup' ? 'شارژ تنخواه' : 'پرداخت هزینه'}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-800 dark:text-slate-200 whitespace-nowrap">{log.category}</td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300 max-w-xs">{log.description}</td>
                    <td className="py-3 px-4 text-slate-700 dark:text-slate-300 whitespace-nowrap">{log.person}</td>
                    <td className="py-3 px-4 font-black text-slate-900 dark:text-white whitespace-nowrap tabular-nums">
                      {(log.amount || 0).toLocaleString('fa-IR')}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-500 dark:text-slate-400 text-[11px] whitespace-nowrap" dir="ltr">
                      {log.date}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          log.status === 'approved'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300'
                            : 'bg-amber-100 text-amber-700 dark:bg-amber-950/80 dark:text-amber-300'
                        }`}
                      >
                        {log.status === 'approved' ? 'تأییدشده' : 'در انتظار تأیید'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      <div className="inline-flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(log)}
                          aria-label={`ویرایش سند ${log.doc_number}`}
                          title="ویرایش سند تنخواه"
                          className="w-8 h-8 inline-flex items-center justify-center text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition"
                        >
                          <i className="fa-solid fa-pen-to-square" aria-hidden="true"></i>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(log)}
                          aria-label={`حذف سند ${log.doc_number}`}
                          title="حذف سند تنخواه"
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

      {/* Add / Edit Petty Cash Modal */}
      <Modal
        open={isAddModal}
        onClose={() => {
          setIsAddModal(false);
          setEditingLog(null);
        }}
        title={editingLog ? `ویرایش سند تنخواه «${editingLog.doc_number}»` : 'ثبت سند هزینه تنخواه‌گردان'}
        maxWidth="md"
      >
        <form onSubmit={handleSave} className="space-y-3.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="pty-no" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                شماره سند
              </label>
              <input
                id="pty-no"
                type="text"
                dir="ltr"
                required
                value={newLog.doc_number}
                onChange={(e) => setNewLog({ ...newLog, doc_number: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-emerald-500 font-mono text-left dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="pty-type" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                نوع عملیات
              </label>
              <select
                id="pty-type"
                value={newLog.tx_type}
                onChange={(e) => setNewLog({ ...newLog, tx_type: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-emerald-500 dark:text-slate-100"
              >
                <option value="expense">پرداخت هزینه عملیاتی</option>
                <option value="topup">شارژ صندوق تنخواه</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="pty-cat" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                دسته‌بندی
              </label>
              <select
                id="pty-cat"
                value={newLog.category}
                onChange={(e) => setNewLog({ ...newLog, category: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-emerald-500 dark:text-slate-100"
              >
                <option value="سوخت و ترابری">سوخت و گازوئیل ژنراتور</option>
                <option value="پذیرایی امدادگران">تغذیه و پذیرایی شیفت</option>
                <option value="تعمیرات فوری بالابر و جرثقیل">تعمیرات فوری تجهیزات</option>
                <option value="ملزومات اداری و بسته‌بندی">ملزومات و بسته‌بندی</option>
              </select>
            </div>
            <div>
              <label htmlFor="pty-amt" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                مبلغ (تومان)
              </label>
              <input
                id="pty-amt"
                type="number"
                required
                value={newLog.amount}
                onChange={(e) => setNewLog({ ...newLog, amount: Number(e.target.value) })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-emerald-500 font-bold dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label htmlFor="pty-person" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              مسئول هزینه / تحویل‌گیرنده
            </label>
            <input
              id="pty-person"
              type="text"
              required
              value={newLog.person}
              onChange={(e) => setNewLog({ ...newLog, person: e.target.value })}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-emerald-500 dark:text-slate-100"
            />
          </div>

          <div>
            <label htmlFor="pty-desc" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              شرح دقیق هزینه
            </label>
            <textarea
              id="pty-desc"
              rows={2}
              required
              value={newLog.description}
              onChange={(e) => setNewLog({ ...newLog, description: e.target.value })}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-emerald-500 dark:text-slate-100"
            ></textarea>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setIsAddModal(false);
                setEditingLog(null);
              }}
              className="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold transition"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold transition"
            >
              {editingLog ? 'ذخیره تغییرات' : 'ثبت هزینه تنخواه'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="حذف سند تنخواه"
        message={
          deleteTarget
            ? `آیا از حذف سند تنخواه شماره «${deleteTarget.doc_number}» اطمینان دارید؟`
            : ''
        }
      />
    </div>
  );
};

export default FinancePettyCashPage;
