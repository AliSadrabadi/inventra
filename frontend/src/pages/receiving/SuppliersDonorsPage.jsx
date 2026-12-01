import React, { useState, useEffect } from 'react';
import { inboundApi } from '../../api/client';
import { useApp } from '../../contexts/AppContext';
import PageHeader from '../../components/ui/PageHeader';
import Modal from '../../components/ui/Modal';
import ConfirmModal from '../../components/ui/ConfirmModal';
import EmptyState from '../../components/ui/EmptyState';
import { CardGridSkeleton } from '../../components/ui/TableSkeleton';

const INITIAL_SUPPLIER = {
  name: '',
  category: 'official_supplier',
  contact_person: '',
  phone: '',
  national_id: '',
  address: '',
  reliability_rating: 5.0,
  total_value_toman: 0,
};

const CATEGORY_LABELS = {
  official_supplier: 'تأمین‌کننده رسمی',
  donor_charity: 'اهداکننده و خیریه',
  international_org: 'سازمان بین‌المللی و امدادی',
  government: 'نهاد دولتی و امدادی',
};

const SuppliersDonorsPage = () => {
  const { showToast } = useApp();
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [isAddModal, setIsAddModal] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [newSupplier, setNewSupplier] = useState(INITIAL_SUPPLIER);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await inboundApi.getSuppliers();
      setSuppliers(res.data);
    } catch (err) {
      console.error(err);
      showToast('خطا در بارگذاری تأمین‌کنندگان', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreateModal = () => {
    setEditingSupplier(null);
    setNewSupplier(INITIAL_SUPPLIER);
    setIsAddModal(true);
  };

  const openEditModal = (sup) => {
    setEditingSupplier(sup);
    setNewSupplier({
      name: sup.name || '',
      category: sup.category || 'official_supplier',
      contact_person: sup.contact_person || '',
      phone: sup.phone || '',
      national_id: sup.national_id || '',
      address: sup.address || '',
      reliability_rating: sup.reliability_rating ?? 5.0,
      total_value_toman: sup.total_value_toman ?? 0,
    });
    setIsAddModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editingSupplier) {
        await inboundApi.updateSupplier(editingSupplier.id, newSupplier);
        showToast(`اطلاعات «${newSupplier.name}» با موفقیت ویرایش شد.`);
      } else {
        await inboundApi.createSupplier(newSupplier);
        showToast(`تأمین‌کننده / خیر «${newSupplier.name}» با موفقیت افزوده شد.`);
      }
      setIsAddModal(false);
      setEditingSupplier(null);
      setNewSupplier(INITIAL_SUPPLIER);
      loadData();
    } catch (err) {
      console.error(err);
      showToast(editingSupplier ? 'خطا در ویرایش اطلاعات' : 'خطا در ثبت اطلاعات', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await inboundApi.deleteSupplier(deleteTarget.id);
      showToast(`«${deleteTarget.name}» از فهرست تأمین‌کنندگان حذف شد.`, 'info');
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      console.error(err);
      showToast('خطا در حذف تأمین‌کننده', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const q = search.toLowerCase();
  const filtered = suppliers.filter(
    (s) =>
      (s.name || '').toLowerCase().includes(q) ||
      (s.contact_person || '').toLowerCase().includes(q)
  );

  return (
    <div className="space-y-6">
      <PageHeader
        icon="fa-handshake-angle"
        tone="teal"
        title="تأمین‌کنندگان، اهداکنندگان و خیرین"
        subtitle="مدیریت زنجیره اهدا و تأمین، ارزیابی اعتبار، سوابق ارزش کمک‌ها و راه‌های ارتباطی"
        actions={
          <button
            type="button"
            onClick={openCreateModal}
            className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow-xs whitespace-nowrap"
          >
            <i className="fa-solid fa-plus text-[11px]" aria-hidden="true"></i>
            <span>ثبت تأمین‌کننده / خیر جدید</span>
          </button>
        }
      />

      {/* Search */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <input
            type="text"
            aria-label="جستجو در نام شرکت، بنیاد یا نام رابط"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجو در نام شرکت، بنیاد یا نام رابط..."
            className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70 focus:border-teal-500 rounded-xl pr-8 pl-3 py-2 outline-none text-slate-700 dark:text-slate-200"
          />
          <i className="fa-solid fa-magnifying-glass absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" aria-hidden="true"></i>
        </div>
        <div className="text-slate-500 dark:text-slate-400 font-bold tabular-nums">
          تعداد مراکز ثبت‌شده: {filtered.length.toLocaleString('fa-IR')}
        </div>
      </div>

      {/* Grid of Suppliers Cards */}
      {loading ? (
        <CardGridSkeleton count={6} colsClass="grid-cols-1 md:grid-cols-2 lg:grid-cols-3" />
      ) : filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs">
          <EmptyState
            icon="fa-handshake-angle"
            title="مرکز یا تأمین‌کننده‌ای یافت نشد"
            description="فیلتر جستجو را تغییر دهید یا تأمین‌کننده جدیدی ثبت کنید."
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((s) => (
            <div
              key={s.id}
              className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-4 hover:border-teal-300 dark:hover:border-teal-700 transition flex flex-col justify-between"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-black text-sm text-slate-900 dark:text-white leading-snug">{s.name}</div>
                    <div className="text-[11px] text-teal-600 dark:text-teal-400 font-bold mt-1">
                      {CATEGORY_LABELS[s.category] || 'سازمان بین‌المللی و امدادی'}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/70 text-amber-600 dark:text-amber-400 text-xs font-black shrink-0 tabular-nums">
                    <i className="fa-solid fa-star text-[10px]" aria-hidden="true"></i>
                    <span>{s.reliability_rating}</span>
                  </div>
                </div>

                <div className="space-y-2 text-xs border-t border-b border-slate-100 dark:border-slate-800 py-3">
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-400">مسئول ارتباط:</span>
                    <span className="font-bold text-slate-700 dark:text-slate-200">{s.contact_person || 'نامشخص'}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-400">تلفن تماس:</span>
                    <span dir="ltr" className="font-mono font-bold text-slate-700 dark:text-slate-200">{s.phone || '-'}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-400">شناسه ملی / ثبت:</span>
                    <span dir="ltr" className="font-mono text-slate-500 dark:text-slate-400">{s.national_id || '-'}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-400">ارزش کل مراودات:</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                      {s.total_value_toman
                        ? `${(s.total_value_toman / 1000000000).toLocaleString('fa-IR', { maximumFractionDigits: 1 })} میلیارد تومان`
                        : 'ثبت نشده'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1 min-w-0">
                  <i className="fa-solid fa-location-dot ml-1.5 text-slate-400" aria-hidden="true"></i>
                  <span>{s.address || 'آدرس ثبت نشده است.'}</span>
                </div>
                <div className="inline-flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditModal(s)}
                    aria-label={`ویرایش ${s.name}`}
                    title="ویرایش تأمین‌کننده"
                    className="w-7 h-7 inline-flex items-center justify-center text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition"
                  >
                    <i className="fa-solid fa-pen-to-square text-xs" aria-hidden="true"></i>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(s)}
                    aria-label={`حذف ${s.name}`}
                    title="حذف تأمین‌کننده"
                    className="w-7 h-7 inline-flex items-center justify-center text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition"
                  >
                    <i className="fa-solid fa-trash-can text-xs" aria-hidden="true"></i>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Supplier Modal */}
      <Modal
        open={isAddModal}
        onClose={() => {
          setIsAddModal(false);
          setEditingSupplier(null);
        }}
        title={editingSupplier ? `ویرایش «${editingSupplier.name}»` : 'ثبت تأمین‌کننده یا خیر جدید'}
        maxWidth="md"
      >
        <form onSubmit={handleSave} className="space-y-3.5 text-xs">
          <div>
            <label htmlFor="sup-name" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              نام سازمان / شرکت / خیر
            </label>
            <input
              id="sup-name"
              type="text"
              required
              value={newSupplier.name}
              onChange={(e) => setNewSupplier({ ...newSupplier, name: e.target.value })}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-teal-500 font-bold dark:text-slate-100"
            />
          </div>

          <div>
            <label htmlFor="sup-cat" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              دسته‌بندی حقوقی
            </label>
            <select
              id="sup-cat"
              value={newSupplier.category}
              onChange={(e) => setNewSupplier({ ...newSupplier, category: e.target.value })}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-teal-500 dark:text-slate-100"
            >
              <option value="official_supplier">تأمین‌کنندگان رسمی</option>
              <option value="donor_charity">اهداکنندگان و خیرین</option>
              <option value="international_org">سازمان‌های بین‌المللی و صلیب سرخ</option>
              <option value="government">نهادهای دولتی و امدادی</option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="sup-contact" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                نام نماینده / رابط
              </label>
              <input
                id="sup-contact"
                type="text"
                value={newSupplier.contact_person}
                onChange={(e) => setNewSupplier({ ...newSupplier, contact_person: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-teal-500 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="sup-phone" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                تلفن تماس
              </label>
              <input
                id="sup-phone"
                type="text"
                dir="ltr"
                value={newSupplier.phone}
                onChange={(e) => setNewSupplier({ ...newSupplier, phone: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-teal-500 font-mono text-left dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label htmlFor="sup-address" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              آدرس کامل و انبار مرکزی
            </label>
            <textarea
              id="sup-address"
              rows={2}
              value={newSupplier.address}
              onChange={(e) => setNewSupplier({ ...newSupplier, address: e.target.value })}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-teal-500 dark:text-slate-100"
            ></textarea>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setIsAddModal(false);
                setEditingSupplier(null);
              }}
              className="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold transition"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl font-bold transition"
            >
              {editingSupplier ? 'ذخیره تغییرات' : 'ذخیره اطلاعات'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="حذف تأمین‌کننده / خیر"
        message={
          deleteTarget
            ? `آیا از حذف «${deleteTarget.name}» از فهرست تأمین‌کنندگان اطمینان دارید؟`
            : ''
        }
      />
    </div>
  );
};

export default SuppliersDonorsPage;
