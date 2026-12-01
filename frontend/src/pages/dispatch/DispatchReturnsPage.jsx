import React, { useState, useEffect } from 'react';
import { dispatchApi } from '../../api/client';
import { useApp } from '../../contexts/AppContext';
import PageHeader from '../../components/ui/PageHeader';
import Modal from '../../components/ui/Modal';
import ConfirmModal from '../../components/ui/ConfirmModal';
import EmptyState from '../../components/ui/EmptyState';
import { TableSkeleton } from '../../components/ui/TableSkeleton';

const createInitialReturn = () => ({
  return_number: `RET-1405-0${Math.floor(100 + Math.random() * 900)}`,
  dispatch_ref: 'DSP-1405-0812',
  destination: 'اردوگاه اسکان اضطراری خوی',
  return_date: '1405/02/16',
  reason: 'مازاد توزیع میدانی پس از پایان فاز اسکان',
  item_name: 'پتوی امدادی دولایه ضدحریق گلبافت',
  sku: 'REL-BLNK-WOOL',
  batch_number: 'BATCH-1404-B1',
  quantity: 50,
  uom: 'تخته',
  status: 'inspection_pending',
  inspected_by: 'کارشناس کیفی انبار',
});

const DispatchReturnsPage = () => {
  const { showToast } = useApp();
  const [returns, setReturns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [isAddModal, setIsAddModal] = useState(false);
  const [editingReturn, setEditingReturn] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [newReturn, setNewReturn] = useState(createInitialReturn);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await dispatchApi.getReturns();
      setReturns(res.data);
    } catch (err) {
      console.error(err);
      showToast('خطا در بارگذاری کالاهای مرجوعی', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreateModal = () => {
    setEditingReturn(null);
    setNewReturn(createInitialReturn());
    setIsAddModal(true);
  };

  const openEditModal = (ret) => {
    setEditingReturn(ret);
    setNewReturn({
      return_number: ret.return_number || '',
      dispatch_ref: ret.dispatch_ref || '',
      destination: ret.destination || '',
      return_date: ret.return_date || '1405/02/16',
      reason: ret.reason || '',
      item_name: ret.item_name || '',
      sku: ret.sku || '',
      batch_number: ret.batch_number || '',
      quantity: ret.quantity ?? 1,
      uom: ret.uom || 'عدد',
      status: ret.status || 'inspection_pending',
      inspected_by: ret.inspected_by || 'کارشناس کیفی انبار',
    });
    setIsAddModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editingReturn) {
        await dispatchApi.updateReturn(editingReturn.id, newReturn);
        showToast(`سند مرجوعی «${newReturn.return_number}» با موفقیت ویرایش شد.`);
      } else {
        await dispatchApi.createReturn(newReturn);
        showToast(`سند بازگشت کالا شماره ${newReturn.return_number} با موفقیت ثبت شد.`);
      }
      setIsAddModal(false);
      setEditingReturn(null);
      setNewReturn(createInitialReturn());
      loadData();
    } catch (err) {
      console.error(err);
      showToast(editingReturn ? 'خطا در ویرایش مرجوعی' : 'خطا در ثبت مرجوعی', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await dispatchApi.deleteReturn(deleteTarget.id);
      showToast(`سند مرجوعی «${deleteTarget.return_number}» حذف شد.`, 'info');
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      console.error(err);
      showToast('خطا در حذف سند مرجوعی', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const q = search.toLowerCase();
  const filtered = returns.filter(
    (r) =>
      (r.return_number || '').toLowerCase().includes(q) ||
      (r.item_name || '').toLowerCase().includes(q) ||
      (r.destination || '').toLowerCase().includes(q)
  );

  return (
    <div className="space-y-6">
      <PageHeader
        icon="fa-arrow-rotate-left"
        tone="amber"
        title="بازگشت کالا از مأموریت بحران (مرجوعی میدانی)"
        subtitle="مدیریت اقلام مازاد، ارزیابی سلامت فیزیکی بسته‌بندی، تصمیم‌گیری جهت بازگشت به انبار یا قرنطینه"
        actions={
          <button
            type="button"
            onClick={openCreateModal}
            className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow-xs whitespace-nowrap"
          >
            <i className="fa-solid fa-plus text-[11px]" aria-hidden="true"></i>
            <span>ثبت مرجوعی جدید</span>
          </button>
        }
      />

      {/* Search */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <input
            type="text"
            aria-label="جستجو در شماره مرجوعی، نام قلم یا پایگاه بازگرداننده"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجو در شماره مرجوعی، نام قلم یا پایگاه بازگرداننده..."
            className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70 focus:border-amber-500 rounded-xl pr-8 pl-3 py-2 outline-none text-slate-700 dark:text-slate-200"
          />
          <i className="fa-solid fa-magnifying-glass absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" aria-hidden="true"></i>
        </div>
        <div className="text-slate-500 dark:text-slate-400 font-bold tabular-nums">
          تعداد موارد: {filtered.length.toLocaleString('fa-IR')}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-bold">
              <tr>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">شماره مرجوعی</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">حواله اعزام مرجع</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">پایگاه بازگرداننده</th>
                <th scope="col" className="py-3 px-4">شرح قلم کالا</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">شماره بچ</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">تعداد بازگشتی</th>
                <th scope="col" className="py-3 px-4">علت بازگشت</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">وضعیت بازرسی</th>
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
                      icon="fa-arrow-rotate-left"
                      title="مورد مرجوعی یافت نشد"
                      description="تاکنون کالای بازگشتی مطابق عبارت جستجو ثبت نشده است."
                    />
                  </td>
                </tr>
              </tbody>
            ) : (
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {filtered.map((ret) => (
                  <tr key={ret.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition">
                    <td className="py-3 px-4 font-mono font-bold text-amber-600 dark:text-amber-400 whitespace-nowrap" dir="ltr">
                      {ret.return_number}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap" dir="ltr">
                      {ret.dispatch_ref || '-'}
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-800 dark:text-slate-200 min-w-[150px]">
                      {ret.destination}
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-900 dark:text-white min-w-[170px]">
                      {ret.item_name}
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap" dir="ltr">
                      {ret.batch_number}
                    </td>
                    <td className="py-3 px-4 font-black text-slate-900 dark:text-white whitespace-nowrap tabular-nums">
                      {ret.quantity?.toLocaleString('fa-IR')} {ret.uom}
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-400 max-w-xs">{ret.reason}</td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          ret.status === 'restocked'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300'
                            : ret.status === 'quarantined'
                            ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/80 dark:text-rose-300'
                            : 'bg-amber-100 text-amber-700 dark:bg-amber-950/80 dark:text-amber-300'
                        }`}
                      >
                        {ret.status === 'restocked'
                          ? 'تایید و بازگشت به انبار'
                          : ret.status === 'quarantined'
                          ? 'ارجاع به قرنطینه'
                          : 'در انتظار بازرسی فنی'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      <div className="inline-flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(ret)}
                          aria-label={`ویرایش مرجوعی ${ret.return_number}`}
                          title="ویرایش مرجوعی"
                          className="w-8 h-8 inline-flex items-center justify-center text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition"
                        >
                          <i className="fa-solid fa-pen-to-square" aria-hidden="true"></i>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(ret)}
                          aria-label={`حذف مرجوعی ${ret.return_number}`}
                          title="حذف مرجوعی"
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

      {/* Add / Edit Return Modal */}
      <Modal
        open={isAddModal}
        onClose={() => {
          setIsAddModal(false);
          setEditingReturn(null);
        }}
        title={editingReturn ? `ویرایش مرجوعی «${editingReturn.return_number}»` : 'ثبت مرجوعی کالا از مأموریت'}
        maxWidth="md"
      >
        <form onSubmit={handleSave} className="space-y-3.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="ret-no" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                شماره سند مرجوعی
              </label>
              <input
                id="ret-no"
                type="text"
                dir="ltr"
                required
                value={newReturn.return_number}
                onChange={(e) => setNewReturn({ ...newReturn, return_number: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-amber-500 font-mono text-left dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="ret-dsp" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                حواله خروج مبنا
              </label>
              <input
                id="ret-dsp"
                type="text"
                dir="ltr"
                value={newReturn.dispatch_ref}
                onChange={(e) => setNewReturn({ ...newReturn, dispatch_ref: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-amber-500 font-mono text-left dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label htmlFor="ret-dest" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              پایگاه یا منطقه بازگرداننده
            </label>
            <input
              id="ret-dest"
              type="text"
              required
              value={newReturn.destination}
              onChange={(e) => setNewReturn({ ...newReturn, destination: e.target.value })}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-amber-500 dark:text-slate-100"
            />
          </div>

          <div>
            <label htmlFor="ret-item" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              نام قلم کالا
            </label>
            <input
              id="ret-item"
              type="text"
              required
              value={newReturn.item_name}
              onChange={(e) => setNewReturn({ ...newReturn, item_name: e.target.value })}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-amber-500 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="ret-qty" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                تعداد بازگشتی
              </label>
              <input
                id="ret-qty"
                type="number"
                min={1}
                value={newReturn.quantity}
                onChange={(e) => setNewReturn({ ...newReturn, quantity: Number(e.target.value) })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-amber-500 font-bold dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="ret-batch" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                شماره بچ
              </label>
              <input
                id="ret-batch"
                type="text"
                dir="ltr"
                value={newReturn.batch_number}
                onChange={(e) => setNewReturn({ ...newReturn, batch_number: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-amber-500 font-mono text-left dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label htmlFor="ret-reason" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              علت مرجوعی
            </label>
            <input
              id="ret-reason"
              type="text"
              value={newReturn.reason}
              onChange={(e) => setNewReturn({ ...newReturn, reason: e.target.value })}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-amber-500 dark:text-slate-100"
            />
          </div>

          <div>
            <label htmlFor="ret-status" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              وضعیت بازرسی
            </label>
            <select
              id="ret-status"
              value={newReturn.status}
              onChange={(e) => setNewReturn({ ...newReturn, status: e.target.value })}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-amber-500 font-bold dark:text-slate-100"
            >
              <option value="inspection_pending">در انتظار بازرسی فنی</option>
              <option value="restocked">تایید سالم و برگشت به موجودی</option>
              <option value="quarantined">ارجاع به انبار قرنطینه</option>
              <option value="scrapped">اسقاط و انهدام</option>
            </select>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setIsAddModal(false);
                setEditingReturn(null);
              }}
              className="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold transition"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-bold transition"
            >
              {editingReturn ? 'ذخیره تغییرات' : 'ثبت مرجوعی'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="حذف سند مرجوعی"
        message={
          deleteTarget
            ? `آیا از حذف سند مرجوعی شماره «${deleteTarget.return_number}» اطمینان دارید؟`
            : ''
        }
      />
    </div>
  );
};

export default DispatchReturnsPage;
