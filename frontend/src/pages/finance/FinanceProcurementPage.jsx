import React, { useState, useEffect } from 'react';
import { financeApi, inboundApi } from '../../api/client';
import { useApp } from '../../contexts/AppContext';
import PageHeader from '../../components/ui/PageHeader';
import Modal from '../../components/ui/Modal';
import ConfirmModal from '../../components/ui/ConfirmModal';
import EmptyState from '../../components/ui/EmptyState';
import { TableSkeleton } from '../../components/ui/TableSkeleton';

const createInitialDoc = (defaultBankId = '') => ({
  doc_number: `PUR-1405-0${Math.floor(100 + Math.random() * 900)}`,
  doc_type: 'خرید مستقیم اقلام زیستی و چادر',
  supplier_name: 'شرکت صنایع نساجی هلال ایران',
  item_name: 'چادر امدادی تیپ ۴×۳ ستاد بحران',
  invoice_no: 'FAC-1405-901',
  amount: 950000000,
  bank: defaultBankId,
  status: 'paid',
  date: '1405/02/16',
  description: 'تسویه رسمی فاکتور تأمین اقلام امدادی ستاد بحران.',
});

const FinanceProcurementPage = () => {
  const { showToast } = useApp();
  const [procurements, setProcurements] = useState([]);
  const [banks, setBanks] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [isAddModal, setIsAddModal] = useState(false);
  const [editingDoc, setEditingDoc] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [newDoc, setNewDoc] = useState(() => createInitialDoc(''));

  const loadData = async () => {
    setLoading(true);
    try {
      const [pRes, bRes, sRes] = await Promise.all([
        financeApi.getProcurements(),
        financeApi.getBanks(),
        inboundApi.getSuppliers(),
      ]);
      setProcurements(pRes.data);
      setBanks(bRes.data);
      setSuppliers(sRes.data);
      if (bRes.data.length > 0) {
        setNewDoc((prev) => ({ ...prev, bank: prev.bank || bRes.data[0].id }));
      }
    } catch (err) {
      console.error(err);
      showToast('خطا در بارگذاری اسناد خرید', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreateModal = () => {
    setEditingDoc(null);
    setNewDoc(createInitialDoc(banks[0]?.id || ''));
    setIsAddModal(true);
  };

  const openEditModal = (doc) => {
    setEditingDoc(doc);
    setNewDoc({
      doc_number: doc.doc_number || '',
      doc_type: doc.doc_type || 'خرید مستقیم اقلام زیستی و چادر',
      supplier_name: doc.supplier_name || '',
      item_name: doc.item_name || '',
      invoice_no: doc.invoice_no || '',
      amount: doc.amount ?? 0,
      bank: doc.bank || banks[0]?.id || '',
      status: doc.status || 'paid',
      date: doc.date || '1405/02/16',
      description: doc.description || '',
    });
    setIsAddModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editingDoc) {
        await financeApi.updateProcurement(editingDoc.id, newDoc);
        showToast(`سند خرید «${newDoc.doc_number}» با موفقیت ویرایش شد.`);
      } else {
        await financeApi.createProcurement(newDoc);
        showToast(`سند خرید شماره ${newDoc.doc_number} با موفقیت ثبت شد.`);
      }
      setIsAddModal(false);
      setEditingDoc(null);
      setNewDoc(createInitialDoc(banks[0]?.id || ''));
      loadData();
    } catch (err) {
      console.error(err);
      showToast(editingDoc ? 'خطا در ویرایش سند خرید' : 'خطا در ثبت سند خرید', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await financeApi.deleteProcurement(deleteTarget.id);
      showToast(`سند خرید «${deleteTarget.doc_number}» حذف شد.`, 'info');
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      console.error(err);
      showToast('خطا در حذف سند خرید', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const q = search.toLowerCase();
  const filtered = procurements.filter(
    (p) =>
      (p.doc_number || '').toLowerCase().includes(q) ||
      (p.supplier_name || '').toLowerCase().includes(q) ||
      (p.item_name || '').toLowerCase().includes(q)
  );

  return (
    <div className="space-y-6">
      <PageHeader
        icon="fa-cart-shopping"
        tone="emerald"
        title="اسناد خرید از شرکت‌ها و پرداختی‌های رسمی (Procurement)"
        subtitle="فاکتورهای رسمی، وضعیت تخصیص اعتبارات دولتی، شماره فاکتور مالیاتی و کنترل بدهی به تأمین‌کنندگان"
        actions={
          <button
            type="button"
            onClick={openCreateModal}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow-xs whitespace-nowrap"
          >
            <i className="fa-solid fa-plus text-[11px]" aria-hidden="true"></i>
            <span>ثبت سند خرید جدید</span>
          </button>
        }
      />

      {/* Search */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <input
            type="text"
            aria-label="جستجو در شماره سند، شرکت تأمین‌کننده یا کالا"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجو در شماره سند، شرکت تأمین‌کننده، کالا..."
            className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70 focus:border-emerald-500 rounded-xl pr-8 pl-3 py-2 outline-none text-slate-700 dark:text-slate-200"
          />
          <i className="fa-solid fa-magnifying-glass absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" aria-hidden="true"></i>
        </div>
        <div className="text-slate-500 dark:text-slate-400 font-bold tabular-nums">
          تعداد اسناد خرید: {filtered.length.toLocaleString('fa-IR')}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-bold">
              <tr>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">شماره سند</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">نوع خرید</th>
                <th scope="col" className="py-3 px-4">شرکت طرف قرارداد</th>
                <th scope="col" className="py-3 px-4">شرح قلم / خدمت</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">شماره فاکتور رسمی</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">مبلغ سند (تومان)</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">حساب بانکی مبدأ</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">تاریخ</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">وضعیت تسویه</th>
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
                      icon="fa-cart-shopping"
                      title="سند خریدی یافت نشد"
                      description="هنوز فاکتور یا سند خریدی مطابق جستجوی شما ثبت نشده است."
                    />
                  </td>
                </tr>
              </tbody>
            ) : (
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {filtered.map((doc) => (
                  <tr key={doc.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition">
                    <td className="py-3 px-4 font-mono font-bold text-emerald-600 dark:text-emerald-400 whitespace-nowrap" dir="ltr">
                      {doc.doc_number}
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">{doc.doc_type}</td>
                    <td className="py-3 px-4 font-bold text-slate-900 dark:text-white min-w-[160px]">{doc.supplier_name}</td>
                    <td className="py-3 px-4 text-slate-700 dark:text-slate-200 min-w-[160px]">{doc.item_name}</td>
                    <td className="py-3 px-4 font-mono text-slate-500 dark:text-slate-400 text-[11px] whitespace-nowrap" dir="ltr">
                      {doc.invoice_no}
                    </td>
                    <td className="py-3 px-4 font-black text-slate-900 dark:text-white whitespace-nowrap tabular-nums">
                      {(doc.amount || 0).toLocaleString('fa-IR')}
                    </td>
                    <td className="py-3 px-4 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {doc.bank_name || 'حساب ستاد بحران'}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-500 dark:text-slate-400 text-[11px] whitespace-nowrap" dir="ltr">
                      {doc.date}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          doc.status === 'paid'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300'
                            : 'bg-amber-100 text-amber-700 dark:bg-amber-950/80 dark:text-amber-300'
                        }`}
                      >
                        {doc.status === 'paid' ? 'پرداخت و تسویه شد' : 'در انتظار تخصیص'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      <div className="inline-flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(doc)}
                          aria-label={`ویرایش سند ${doc.doc_number}`}
                          title="ویرایش سند خرید"
                          className="w-8 h-8 inline-flex items-center justify-center text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition"
                        >
                          <i className="fa-solid fa-pen-to-square" aria-hidden="true"></i>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(doc)}
                          aria-label={`حذف سند ${doc.doc_number}`}
                          title="حذف سند خرید"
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

      {/* Add / Edit Procurement Modal */}
      <Modal
        open={isAddModal}
        onClose={() => {
          setIsAddModal(false);
          setEditingDoc(null);
        }}
        title={editingDoc ? `ویرایش سند خرید «${editingDoc.doc_number}»` : 'ثبت فاکتور رسمی و سند خرید'}
        maxWidth="md"
      >
        <form onSubmit={handleSave} className="space-y-3.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="pur-no" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                شماره سند خرید
              </label>
              <input
                id="pur-no"
                type="text"
                dir="ltr"
                required
                value={newDoc.doc_number}
                onChange={(e) => setNewDoc({ ...newDoc, doc_number: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-emerald-500 font-mono text-left dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="pur-type" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                نوع خرید
              </label>
              <select
                id="pur-type"
                value={newDoc.doc_type}
                onChange={(e) => setNewDoc({ ...newDoc, doc_type: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-emerald-500 dark:text-slate-100"
              >
                <option value="خرید مستقیم اقلام زیستی و چادر">خرید مستقیم اقلام و چادر</option>
                <option value="خدمات باربری و ترابری ناوگان سنگین">خدمات باربری و ترانزیت</option>
                <option value="تجهیزات فنی و ژنراتور برق">تجهیزات فنی و ژنراتور</option>
                <option value="دارو و اقلام بهداشتی و درمانی">دارو و اقلام درمانی</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="pur-sup" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              شرکت طرف قرارداد
            </label>
            <input
              id="pur-sup"
              type="text"
              list="procurement-suppliers"
              required
              value={newDoc.supplier_name}
              onChange={(e) => setNewDoc({ ...newDoc, supplier_name: e.target.value })}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-emerald-500 dark:text-slate-100"
            />
            <datalist id="procurement-suppliers">
              {suppliers.map((s) => (
                <option key={s.id} value={s.name} />
              ))}
            </datalist>
          </div>

          <div>
            <label htmlFor="pur-item" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              شرح اقلام فاکتور
            </label>
            <input
              id="pur-item"
              type="text"
              required
              value={newDoc.item_name}
              onChange={(e) => setNewDoc({ ...newDoc, item_name: e.target.value })}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-emerald-500 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="pur-inv" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                شماره فاکتور
              </label>
              <input
                id="pur-inv"
                type="text"
                dir="ltr"
                required
                value={newDoc.invoice_no}
                onChange={(e) => setNewDoc({ ...newDoc, invoice_no: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-emerald-500 font-mono text-left dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="pur-amt" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                مبلغ سند (تومان)
              </label>
              <input
                id="pur-amt"
                type="number"
                required
                value={newDoc.amount}
                onChange={(e) => setNewDoc({ ...newDoc, amount: Number(e.target.value) })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-emerald-500 font-bold dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="pur-bank" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                حساب بانکی پرداخت
              </label>
              <select
                id="pur-bank"
                value={newDoc.bank}
                onChange={(e) => setNewDoc({ ...newDoc, bank: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-emerald-500 dark:text-slate-100"
              >
                {banks.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="pur-status" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                وضعیت پرداخت
              </label>
              <select
                id="pur-status"
                value={newDoc.status}
                onChange={(e) => setNewDoc({ ...newDoc, status: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-emerald-500 font-bold dark:text-slate-100"
              >
                <option value="paid">پرداخت‌شده و تسویه قطعی</option>
                <option value="pending">در انتظار تخصیص اعتبار</option>
              </select>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setIsAddModal(false);
                setEditingDoc(null);
              }}
              className="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold transition"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold transition"
            >
              {editingDoc ? 'ذخیره تغییرات' : 'ثبت سند خرید'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="حذف سند خرید"
        message={
          deleteTarget
            ? `آیا از حذف سند خرید شماره «${deleteTarget.doc_number}» اطمینان دارید؟`
            : ''
        }
      />
    </div>
  );
};

export default FinanceProcurementPage;
