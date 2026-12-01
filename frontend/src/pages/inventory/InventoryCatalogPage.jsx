import React, { useState, useEffect } from 'react';
import { inventoryApi } from '../../api/client';
import { useApp } from '../../contexts/AppContext';
import PageHeader from '../../components/ui/PageHeader';
import Modal from '../../components/ui/Modal';
import ConfirmModal from '../../components/ui/ConfirmModal';
import EmptyState from '../../components/ui/EmptyState';
import { TableSkeleton } from '../../components/ui/TableSkeleton';

const INITIAL_NEW_ITEM = {
  sku: '',
  name: '',
  category: '',
  uom: '',
  min_stock: 50,
  max_stock: 1000,
  weight_kg: 2.5,
  unit_price: 500000,
  barcode: '',
  storage_condition: 'دمای محیط و خشک',
};

const InventoryCatalogPage = () => {
  const { showToast } = useApp();
  const [catalog, setCatalog] = useState([]);
  const [categories, setCategories] = useState([]);
  const [uoms, setUoms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [newItem, setNewItem] = useState(INITIAL_NEW_ITEM);

  const loadData = async () => {
    setLoading(true);
    try {
      const [catRes, catgRes, uomRes] = await Promise.all([
        inventoryApi.getCatalog(),
        inventoryApi.getCategories(),
        inventoryApi.getUoms(),
      ]);
      setCatalog(catRes.data);
      setCategories(catgRes.data);
      setUoms(uomRes.data);
      setNewItem((prev) => ({
        ...prev,
        category: prev.category || catgRes.data[0]?.id || '',
        uom: prev.uom || uomRes.data[0]?.id || '',
      }));
    } catch (err) {
      console.error(err);
      showToast('خطا در بارگذاری کاتالوگ اقلام', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreateModal = () => {
    setEditingItem(null);
    setNewItem({
      ...INITIAL_NEW_ITEM,
      category: categories[0]?.id || '',
      uom: uoms[0]?.id || '',
    });
    setIsAddModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setNewItem({
      sku: item.sku || '',
      name: item.name || '',
      category: item.category || categories[0]?.id || '',
      uom: item.uom || uoms[0]?.id || '',
      min_stock: item.min_stock ?? 50,
      max_stock: item.max_stock ?? 1000,
      weight_kg: item.weight_kg ?? 1,
      unit_price: item.unit_price ?? 0,
      barcode: item.barcode || '',
      storage_condition: item.storage_condition || 'دمای محیط و خشک',
    });
    setIsAddModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editingItem) {
        await inventoryApi.updateCatalogItem(editingItem.id, newItem);
        showToast(`مشخصات کالای «${newItem.name}» ویرایش شد.`);
      } else {
        await inventoryApi.createCatalogItem(newItem);
        showToast('قلم استاندارد کاتالوگ با موفقیت تعریف شد.');
      }
      setIsAddModalOpen(false);
      setEditingItem(null);
      setNewItem({
        ...INITIAL_NEW_ITEM,
        category: categories[0]?.id || '',
        uom: uoms[0]?.id || '',
      });
      loadData();
    } catch (err) {
      console.error(err);
      showToast(editingItem ? 'خطا در ویرایش قلم کاتالوگ' : 'خطا در تعریف قلم کاتالوگ', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await inventoryApi.deleteCatalogItem(deleteTarget.id);
      showToast(`کالای «${deleteTarget.name}» از کاتالوگ حذف شد.`, 'info');
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      console.error(err);
      showToast('امکان حذف این قلم کاتالوگ وجود ندارد (ممکن است موجودی فعال داشته باشد).', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const q = search.toLowerCase();
  const filtered = catalog.filter(
    (item) =>
      (item.name || '').toLowerCase().includes(q) ||
      (item.sku || '').toLowerCase().includes(q)
  );

  return (
    <div className="space-y-6">
      <PageHeader
        icon="fa-book-bookmark"
        tone="indigo"
        title="کاتالوگ اقلام و تعاریف پایه (Master Data)"
        subtitle="کدینگ استاندارد اقلام، آستانه حداقل و حداکثر ذخیره استراتژیک، وزن و ابعاد بسته‌بندی"
        actions={
          <button
            type="button"
            onClick={openCreateModal}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow-xs whitespace-nowrap"
          >
            <i className="fa-solid fa-plus text-[11px]" aria-hidden="true"></i>
            <span>تعریف کالای استاندارد جدید</span>
          </button>
        }
      />

      {/* Search */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <input
            type="text"
            aria-label="جستجوی عنوان یا کد SKU در کاتالوگ"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجوی عنوان یا کد SKU در کاتالوگ..."
            className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70 focus:border-indigo-500 rounded-xl pr-8 pl-3 py-2 outline-none text-slate-700 dark:text-slate-200"
          />
          <i className="fa-solid fa-magnifying-glass absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" aria-hidden="true"></i>
        </div>
        <div className="text-slate-500 dark:text-slate-400 font-bold tabular-nums">
          تعداد اقلام ثبت‌شده: {filtered.length.toLocaleString('fa-IR')}
        </div>
      </div>

      {/* Catalog Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-bold">
              <tr>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">کد SKU</th>
                <th scope="col" className="py-3 px-4">نام قلم کالا</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">دسته‌بندی</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">واحد سنجش</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">حداقل (Min)</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">حداکثر (Max)</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">موجودی فیزیکی کل</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">نرخ مصوب (تومان)</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">بارکد ملی</th>
                <th scope="col" className="py-3 px-4 text-center whitespace-nowrap">عملیات</th>
              </tr>
            </thead>
            {loading ? (
              <TableSkeleton rows={6} cols={10} />
            ) : filtered.length === 0 ? (
              <tbody>
                <tr>
                  <td colSpan={10}>
                    <EmptyState
                      icon="fa-book-bookmark"
                      title="قلمی در کاتالوگ یافت نشد"
                      description="عبارت جستجو را تغییر دهید یا کالای جدیدی در کاتالوگ تعریف کنید."
                    />
                  </td>
                </tr>
              </tbody>
            ) : (
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition">
                    <td className="py-3 px-4 font-mono font-bold text-indigo-600 dark:text-indigo-400 whitespace-nowrap" dir="ltr">
                      {item.sku}
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-900 dark:text-white min-w-[180px]">
                      {item.name}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="inline-block px-2.5 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        {item.category_name || 'تجهیزات'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {item.uom_name || 'عدد'}
                    </td>
                    <td className="py-3 px-4 text-rose-600 dark:text-rose-400 font-bold whitespace-nowrap tabular-nums">
                      {(item.min_stock ?? 0).toLocaleString('fa-IR')}
                    </td>
                    <td className="py-3 px-4 text-slate-500 dark:text-slate-400 font-bold whitespace-nowrap tabular-nums">
                      {(item.max_stock ?? 0).toLocaleString('fa-IR')}
                    </td>
                    <td className="py-3 px-4 font-black text-slate-900 dark:text-white whitespace-nowrap tabular-nums">
                      {(item.total_stock ?? 0).toLocaleString('fa-IR')}
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-700 dark:text-slate-300 whitespace-nowrap tabular-nums">
                      {(item.unit_price ?? 0).toLocaleString('fa-IR')}
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap" dir="ltr">
                      {item.barcode || item.sku}
                    </td>
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      <div className="inline-flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          aria-label={`ویرایش ${item.name}`}
                          title="ویرایش قلم کاتالوگ"
                          className="w-8 h-8 inline-flex items-center justify-center text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition"
                        >
                          <i className="fa-solid fa-pen-to-square" aria-hidden="true"></i>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          aria-label={`حذف ${item.name}`}
                          title="حذف قلم کاتالوگ"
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

      {/* Add / Edit Item Modal */}
      <Modal
        open={isAddModalOpen}
        onClose={() => {
          setIsAddModalOpen(false);
          setEditingItem(null);
        }}
        title={editingItem ? `ویرایش کالای «${editingItem.name}»` : 'تعریف کالای کاتالوگ جدید'}
        maxWidth="lg"
      >
        <form onSubmit={handleSave} className="space-y-3.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="cat-sku" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                کد SKU استاندارد
              </label>
              <input
                id="cat-sku"
                type="text"
                dir="ltr"
                required
                placeholder="REL-ITEM-01"
                value={newItem.sku}
                onChange={(e) => setNewItem({ ...newItem, sku: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-indigo-500 font-mono text-left dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="cat-name" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                نام رسمی کالا
              </label>
              <input
                id="cat-name"
                type="text"
                required
                value={newItem.name}
                onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-indigo-500 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="cat-category" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                دسته‌بندی
              </label>
              <select
                id="cat-category"
                value={newItem.category}
                onChange={(e) => setNewItem({ ...newItem, category: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-indigo-500 dark:text-slate-100"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="cat-uom" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                واحد سنجش
              </label>
              <select
                id="cat-uom"
                value={newItem.uom}
                onChange={(e) => setNewItem({ ...newItem, uom: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-indigo-500 dark:text-slate-100"
              >
                {uoms.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="cat-min" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                حداقل موجودی هشدار (Min)
              </label>
              <input
                id="cat-min"
                type="number"
                required
                value={newItem.min_stock}
                onChange={(e) => setNewItem({ ...newItem, min_stock: Number(e.target.value) })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-indigo-500 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="cat-max" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                حداکثر سقف مجاز (Max)
              </label>
              <input
                id="cat-max"
                type="number"
                required
                value={newItem.max_stock}
                onChange={(e) => setNewItem({ ...newItem, max_stock: Number(e.target.value) })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-indigo-500 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="cat-price" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                نرخ مصوب ارزش‌گذاری (تومان)
              </label>
              <input
                id="cat-price"
                type="number"
                required
                value={newItem.unit_price}
                onChange={(e) => setNewItem({ ...newItem, unit_price: Number(e.target.value) })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-indigo-500 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="cat-weight" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                وزن تقریبی (کیلوگرم)
              </label>
              <input
                id="cat-weight"
                type="number"
                step="0.1"
                value={newItem.weight_kg}
                onChange={(e) => setNewItem({ ...newItem, weight_kg: Number(e.target.value) })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-indigo-500 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setIsAddModalOpen(false);
                setEditingItem(null);
              }}
              className="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold transition"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold transition"
            >
              {editingItem ? 'ذخیره تغییرات' : 'ذخیره در کاتالوگ'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="حذف قلم از کاتالوگ"
        message={
          deleteTarget
            ? `آیا از حذف کالای «${deleteTarget.name}» (${deleteTarget.sku}) از کاتالوگ پایه اطمینان دارید؟`
            : ''
        }
      />
    </div>
  );
};

export default InventoryCatalogPage;
