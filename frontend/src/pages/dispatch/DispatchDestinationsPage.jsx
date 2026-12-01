import React, { useState, useEffect } from 'react';
import { dispatchApi } from '../../api/client';
import { useApp } from '../../contexts/AppContext';
import PageHeader from '../../components/ui/PageHeader';
import Modal from '../../components/ui/Modal';
import ConfirmModal from '../../components/ui/ConfirmModal';
import EmptyState from '../../components/ui/EmptyState';
import { CardGridSkeleton } from '../../components/ui/TableSkeleton';

const INITIAL_DEST = {
  name: '',
  region: 'آذربایجان غربی',
  contact_person: '',
  phone: '',
  capacity_families: 1000,
  urgency_level: 'critical',
  current_status: 'فعال و پذیرش اسکان',
  address: '',
};

const DispatchDestinationsPage = () => {
  const { showToast } = useApp();
  const [destinations, setDestinations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [isAddModal, setIsAddModal] = useState(false);
  const [editingDest, setEditingDest] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [newDest, setNewDest] = useState(INITIAL_DEST);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await dispatchApi.getDestinations();
      setDestinations(res.data);
    } catch (err) {
      console.error(err);
      showToast('خطا در بارگذاری مقاصد امدادی', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreateModal = () => {
    setEditingDest(null);
    setNewDest(INITIAL_DEST);
    setIsAddModal(true);
  };

  const openEditModal = (dest) => {
    setEditingDest(dest);
    setNewDest({
      name: dest.name || '',
      region: dest.region || '',
      contact_person: dest.contact_person || '',
      phone: dest.phone || '',
      capacity_families: dest.capacity_families ?? 500,
      urgency_level: dest.urgency_level || 'high',
      current_status: dest.current_status || 'فعال و در حال خدمت‌رسانی',
      address: dest.address || '',
    });
    setIsAddModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editingDest) {
        await dispatchApi.updateDestination(editingDest.id, newDest);
        showToast(`اطلاعات پایگاه «${newDest.name}» ویرایش شد.`);
      } else {
        await dispatchApi.createDestination(newDest);
        showToast(`پایگاه امدادی «${newDest.name}» با موفقیت تعریف شد.`);
      }
      setIsAddModal(false);
      setEditingDest(null);
      setNewDest(INITIAL_DEST);
      loadData();
    } catch (err) {
      console.error(err);
      showToast(editingDest ? 'خطا در ویرایش مقصد امدادی' : 'خطا در ثبت مقصد امدادی', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await dispatchApi.deleteDestination(deleteTarget.id);
      showToast(`پایگاه «${deleteTarget.name}» حذف شد.`, 'info');
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      console.error(err);
      showToast('خطا در حذف پایگاه امدادی', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const q = search.toLowerCase();
  const filtered = destinations.filter(
    (d) =>
      (d.name || '').toLowerCase().includes(q) ||
      (d.region || '').toLowerCase().includes(q)
  );

  return (
    <div className="space-y-6">
      <PageHeader
        icon="fa-map-location-dot"
        tone="rose"
        title="پایگاه‌ها، اردوگاه‌ها و مقاصد امدادی بحران"
        subtitle="مدیریت اردوگاه‌های اسکان اضطراری، بیمارستان‌های صحرایی، ظرفیت پذیرش خانوار و مسئولان میدانی"
        actions={
          <button
            type="button"
            onClick={openCreateModal}
            className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow-xs whitespace-nowrap"
          >
            <i className="fa-solid fa-plus text-[11px]" aria-hidden="true"></i>
            <span>تعریف اردوگاه / پایگاه جدید</span>
          </button>
        }
      />

      {/* Search */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <input
            type="text"
            aria-label="جستجو در نام اردوگاه، استان یا شهرستان"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجو در نام اردوگاه، استان یا شهرستان..."
            className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70 focus:border-rose-500 rounded-xl pr-8 pl-3 py-2 outline-none text-slate-700 dark:text-slate-200"
          />
          <i className="fa-solid fa-magnifying-glass absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" aria-hidden="true"></i>
        </div>
        <div className="text-slate-500 dark:text-slate-400 font-bold tabular-nums">
          تعداد پایگاه‌ها: {filtered.length.toLocaleString('fa-IR')}
        </div>
      </div>

      {/* Grid of Destinations */}
      {loading ? (
        <CardGridSkeleton count={6} colsClass="grid-cols-1 md:grid-cols-2 lg:grid-cols-3" />
      ) : filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs">
          <EmptyState
            icon="fa-map-location-dot"
            title="پایگاه یا مقصدی یافت نشد"
            description="فیلتر جستجو را تغییر دهید یا پایگاه امدادی جدیدی تعریف کنید."
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((d) => (
            <div
              key={d.id}
              className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-3 hover:border-rose-300 dark:hover:border-rose-700 transition flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-black text-sm text-slate-900 dark:text-white leading-snug">{d.name}</div>
                    <div className="text-xs text-rose-600 dark:text-rose-400 font-bold mt-0.5">{d.region}</div>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap shrink-0 ${
                      d.urgency_level === 'critical'
                        ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/80 dark:text-rose-300'
                        : 'bg-amber-100 text-amber-700 dark:bg-amber-950/80 dark:text-amber-300'
                    }`}
                  >
                    {d.urgency_level === 'critical' ? 'سطح قرمز / بحرانی' : 'اولویت بالا'}
                  </span>
                </div>

                <div className="space-y-1.5 text-xs py-2.5 border-t border-b border-slate-100 dark:border-slate-800">
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-400">ظرفیت اسکان:</span>
                    <span className="font-black text-slate-800 dark:text-slate-200 tabular-nums">
                      {(d.capacity_families || 0).toLocaleString('fa-IR')} خانوار
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-400">فرمانده / رابط میدانی:</span>
                    <span className="font-bold text-slate-700 dark:text-slate-200">{d.contact_person || 'سرپرست هلال احمر'}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-400">تلفن هماهنگی:</span>
                    <span dir="ltr" className="font-mono text-slate-700 dark:text-slate-200">{d.phone || '-'}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1 min-w-0">
                  <i className="fa-solid fa-location-dot ml-1.5 text-slate-400" aria-hidden="true"></i>
                  <span>{d.address || 'آدرس اردوگاه ثبت شده است.'}</span>
                </div>
                <div className="inline-flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditModal(d)}
                    aria-label={`ویرایش ${d.name}`}
                    title="ویرایش پایگاه"
                    className="w-7 h-7 inline-flex items-center justify-center text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition"
                  >
                    <i className="fa-solid fa-pen-to-square text-xs" aria-hidden="true"></i>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(d)}
                    aria-label={`حذف ${d.name}`}
                    title="حذف پایگاه"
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

      {/* Add / Edit Destination Modal */}
      <Modal
        open={isAddModal}
        onClose={() => {
          setIsAddModal(false);
          setEditingDest(null);
        }}
        title={editingDest ? `ویرایش پایگاه «${editingDest.name}»` : 'تعریف پایگاه یا اردوگاه امدادی جدید'}
        maxWidth="md"
      >
        <form onSubmit={handleSave} className="space-y-3.5 text-xs">
          <div>
            <label htmlFor="dest-name" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              نام پایگاه / اردوگاه
            </label>
            <input
              id="dest-name"
              type="text"
              required
              placeholder="اردوگاه اسکان اضطراری ..."
              value={newDest.name}
              onChange={(e) => setNewDest({ ...newDest, name: e.target.value })}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-rose-500 font-bold dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="dest-region" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                استان / منطقه بحران
              </label>
              <input
                id="dest-region"
                type="text"
                required
                value={newDest.region}
                onChange={(e) => setNewDest({ ...newDest, region: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-rose-500 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="dest-cap" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                ظرفیت اسکان (خانوار)
              </label>
              <input
                id="dest-cap"
                type="number"
                min={1}
                value={newDest.capacity_families}
                onChange={(e) => setNewDest({ ...newDest, capacity_families: Number(e.target.value) })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-rose-500 font-bold dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="dest-contact" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                نام مسئول پایگاه
              </label>
              <input
                id="dest-contact"
                type="text"
                value={newDest.contact_person}
                onChange={(e) => setNewDest({ ...newDest, contact_person: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-rose-500 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="dest-phone" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                تلفن اضطراری
              </label>
              <input
                id="dest-phone"
                type="text"
                dir="ltr"
                value={newDest.phone}
                onChange={(e) => setNewDest({ ...newDest, phone: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-rose-500 font-mono text-left dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label htmlFor="dest-address" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              آدرس دقیق جغرافیایی
            </label>
            <textarea
              id="dest-address"
              rows={2}
              value={newDest.address}
              onChange={(e) => setNewDest({ ...newDest, address: e.target.value })}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-rose-500 dark:text-slate-100"
            ></textarea>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setIsAddModal(false);
                setEditingDest(null);
              }}
              className="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold transition"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold transition"
            >
              {editingDest ? 'ذخیره تغییرات' : 'ایجاد پایگاه'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="حذف پایگاه امدادی"
        message={
          deleteTarget
            ? `آیا از حذف پایگاه «${deleteTarget.name}» (${deleteTarget.region}) اطمینان دارید؟`
            : ''
        }
      />
    </div>
  );
};

export default DispatchDestinationsPage;
