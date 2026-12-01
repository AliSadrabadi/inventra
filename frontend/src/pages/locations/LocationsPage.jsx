import React, { useState, useEffect } from 'react';
import { warehousesApi, inventoryApi } from '../../api/client';
import { useApp } from '../../contexts/AppContext';
import PageHeader from '../../components/ui/PageHeader';
import Modal from '../../components/ui/Modal';
import ConfirmModal from '../../components/ui/ConfirmModal';
import EmptyState from '../../components/ui/EmptyState';
import { CardGridSkeleton, TableSkeleton } from '../../components/ui/TableSkeleton';

const INITIAL_SHELF = {
  code: '',
  name: '',
  levels: 4,
  total_capacity: 120,
  aisle: '',
};

const LocationsPage = () => {
  const { showToast } = useApp();
  const [warehouses, setWarehouses] = useState([]);
  const [activeWarehouseId, setActiveWarehouseId] = useState(null);
  const [shelves, setShelves] = useState([]);
  const [selectedShelf, setSelectedShelf] = useState(null);
  const [shelfItems, setShelfItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingShelfItems, setLoadingShelfItems] = useState(false);
  const [isAddShelfModal, setIsAddShelfModal] = useState(false);
  const [editingShelf, setEditingShelf] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [newShelf, setNewShelf] = useState(INITIAL_SHELF);

  const loadData = async () => {
    setLoading(true);
    try {
      const [whRes, shRes] = await Promise.all([
        warehousesApi.getWarehouses(),
        warehousesApi.getShelves(),
      ]);
      setWarehouses(whRes.data);
      setShelves(shRes.data);
      if (whRes.data.length > 0 && !activeWarehouseId) {
        setActiveWarehouseId(whRes.data[0].id);
      }
    } catch (err) {
      console.error(err);
      showToast('خطا در بارگذاری ساختار انبارها', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSelectWarehouse = (whId) => {
    setActiveWarehouseId(whId);
    setSelectedShelf(null);
    setShelfItems([]);
  };

  const handleShelfClick = async (shelf) => {
    setSelectedShelf(shelf);
    setShelfItems([]);
    setLoadingShelfItems(true);
    try {
      const res = await inventoryApi.getStocks({ search: shelf.code });
      setShelfItems(res.data);
    } catch (err) {
      console.error(err);
      showToast('خطا در بارگذاری اقلام قفسه', 'error');
    } finally {
      setLoadingShelfItems(false);
    }
  };

  const openAddShelfModal = () => {
    const currentWh = warehouses.find((w) => w.id === activeWarehouseId) || warehouses[0];
    const firstAisle = currentWh?.halls?.[0]?.aisles?.[0]?.id || '';
    setEditingShelf(null);
    setNewShelf({ ...INITIAL_SHELF, aisle: firstAisle });
    setIsAddShelfModal(true);
  };

  const openEditShelfModal = (shelf) => {
    setEditingShelf(shelf);
    setNewShelf({
      code: shelf.code || '',
      name: shelf.name || '',
      levels: shelf.levels ?? 4,
      total_capacity: shelf.total_capacity ?? 120,
      aisle: shelf.aisle || '',
    });
    setIsAddShelfModal(true);
  };

  const handleSaveShelf = async (e) => {
    e.preventDefault();
    try {
      if (editingShelf) {
        const res = await warehousesApi.updateShelf(editingShelf.id, newShelf);
        setSelectedShelf(res.data);
        showToast(`اطلاعات قفسه "${newShelf.code}" ویرایش شد.`);
      } else {
        await warehousesApi.createShelf(newShelf);
        showToast(`قفسه جدید "${newShelf.code}" با موفقیت تعریف شد.`);
      }
      setIsAddShelfModal(false);
      setEditingShelf(null);
      setNewShelf(INITIAL_SHELF);
      loadData();
    } catch (err) {
      console.error(err);
      showToast(editingShelf ? 'خطا در ویرایش قفسه' : 'خطا در تعریف قفسه', 'error');
    }
  };

  const handleDeleteShelf = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await warehousesApi.deleteShelf(deleteTarget.id);
      showToast(`قفسه «${deleteTarget.code}» حذف شد.`, 'info');
      if (selectedShelf?.id === deleteTarget.id) {
        setSelectedShelf(null);
        setShelfItems([]);
      }
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      console.error(err);
      showToast('امکان حذف این قفسه وجود ندارد', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const currentWh = warehouses.find((w) => w.id === activeWarehouseId) || warehouses[0];
  const whShelves = shelves.filter((s) => s.warehouse_id === activeWarehouseId);

  return (
    <div className="space-y-6">
      <PageHeader
        icon="fa-network-wired"
        tone="teal"
        title="مکان‌ها و قفسه‌بندی فیزیکی انبارها"
        subtitle="نقشه سه‌بعدی جایگذاری، مدیریت راهروها، قفسه‌ها، طبقات و بارکدهای آدرس فیزیکی"
        actions={
          <button
            type="button"
            onClick={openAddShelfModal}
            className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow-xs whitespace-nowrap"
          >
            <i className="fa-solid fa-plus text-[11px]" aria-hidden="true"></i>
            <span>تعریف قفسه یا سلول جدید</span>
          </button>
        }
      />

      {/* Warehouse Selector Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3" role="tablist" aria-label="انتخاب انبار">
        {warehouses.map((wh) => (
          <button
            key={wh.id}
            type="button"
            role="tab"
            aria-selected={activeWarehouseId === wh.id}
            onClick={() => handleSelectWarehouse(wh.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 border ${
              activeWarehouseId === wh.id
                ? 'bg-blue-600 border-blue-600 text-white shadow-xs'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <i className="fa-solid fa-warehouse text-xs" aria-hidden="true"></i>
            <span>{wh.name}</span>
            <span
              dir="ltr"
              className={`text-[10px] px-1.5 py-0.5 rounded-md font-mono ${
                activeWarehouseId === wh.id
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
              }`}
            >
              {wh.code}
            </span>
          </button>
        ))}
      </div>

      {/* Warehouse Summary Info Banner */}
      {currentWh && (
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div>
            <span className="text-slate-400">نوع سوله:</span>
            <div className="font-bold text-slate-800 dark:text-slate-200 mt-1">{currentWh.warehouse_type}</div>
          </div>
          <div>
            <span className="text-slate-400">سرپرست سوله:</span>
            <div className="font-bold text-slate-800 dark:text-slate-200 mt-1">{currentWh.manager || 'مهندس رضایی'}</div>
          </div>
          <div>
            <span className="text-slate-400">ظرفیت اشغال‌شده:</span>
            <div className="font-bold text-blue-600 dark:text-blue-400 mt-1 tabular-nums">
              {(currentWh.used_capacity || 0).toLocaleString('fa-IR')} از {(currentWh.total_capacity || 0).toLocaleString('fa-IR')} پالت
            </div>
          </div>
          <div>
            <span className="text-slate-400">شرایط محیطی:</span>
            <div className="font-bold text-emerald-600 dark:text-emerald-400 mt-1">{currentWh.temperature_condition}</div>
          </div>
        </div>
      )}

      {/* Visual Shelves Rack Grid */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-black text-sm text-slate-800 dark:text-white flex items-center gap-2">
            <i className="fa-solid fa-boxes-packing text-teal-600 dark:text-teal-400" aria-hidden="true"></i>
            <span>نقشه قفسه‌ها و جانمایی در {currentWh?.name}</span>
          </h2>
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span> آزاد / فعال
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span> نیمه‌پر
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span> تکمیل ظرفیت
            </span>
          </div>
        </div>

        {loading ? (
          <CardGridSkeleton count={6} colsClass="grid-cols-2 sm:grid-cols-4 md:grid-cols-6" />
        ) : whShelves.length === 0 ? (
          <EmptyState
            icon="fa-cubes"
            title={`هنوز قفسه‌ای برای ${currentWh?.name || 'این انبار'} ثبت نشده است`}
            description="برای شروع چیدمان فیزیکی اقلام در این سوله، اولین قفسه یا سلول نگهداری را تعریف کنید."
            action={
              <button
                type="button"
                onClick={openAddShelfModal}
                className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition"
              >
                <i className="fa-solid fa-plus text-[11px]" aria-hidden="true"></i>
                <span>تعریف اولین قفسه</span>
              </button>
            }
          />
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8 gap-3">
            {whShelves.map((shelf) => {
              const usagePercent = Math.min(
                100,
                Math.round(((shelf.used_capacity || 0) / (shelf.total_capacity || 1)) * 100)
              );
              const isSelected = selectedShelf?.id === shelf.id;
              return (
                <button
                  key={shelf.id}
                  type="button"
                  onClick={() => handleShelfClick(shelf)}
                  aria-pressed={isSelected}
                  className={`p-3 rounded-2xl border text-right transition-all ${
                    isSelected
                      ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/60 shadow-md ring-2 ring-blue-500/20'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span dir="ltr" className="font-mono font-black text-xs text-slate-900 dark:text-white">
                      {shelf.code}
                    </span>
                    <span
                      className={`w-2 h-2 rounded-full ${
                        usagePercent >= 90
                          ? 'bg-rose-500'
                          : usagePercent >= 50
                          ? 'bg-amber-500'
                          : 'bg-emerald-500'
                      }`}
                    ></span>
                  </div>

                  <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate mb-2">
                    {shelf.name || 'قفسه استاندارد'}
                  </div>

                  <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden mb-1.5">
                    <div
                      className={`h-full rounded-full ${
                        usagePercent >= 90 ? 'bg-rose-600' : usagePercent >= 50 ? 'bg-amber-500' : 'bg-emerald-600'
                      }`}
                      style={{ width: `${usagePercent}%` }}
                    ></div>
                  </div>

                  <div className="flex justify-between text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
                    <span>{(shelf.used_capacity || 0).toLocaleString('fa-IR')} پالت</span>
                    <span>{usagePercent.toLocaleString('fa-IR')}٪</span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Selected Shelf Details Drawer / Table */}
      {selectedShelf && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="font-black text-sm text-slate-800 dark:text-white">
                اقلام مستقر در قفسه <span dir="ltr" className="font-mono">{selectedShelf.code}</span>
              </span>
              <span
                dir="ltr"
                className="text-xs px-2 py-0.5 rounded-md bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-mono font-bold"
              >
                LOC-{selectedShelf.code}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => openEditShelfModal(selectedShelf)}
                className="px-3 py-1.5 rounded-lg text-xs font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition inline-flex items-center gap-1.5"
              >
                <i className="fa-solid fa-pen-to-square" aria-hidden="true"></i>
                <span>ویرایش قفسه</span>
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget(selectedShelf)}
                className="px-3 py-1.5 rounded-lg text-xs font-bold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-900/60 transition inline-flex items-center gap-1.5"
              >
                <i className="fa-solid fa-trash-can" aria-hidden="true"></i>
                <span>حذف قفسه</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedShelf(null)}
                aria-label="بستن جزئیات قفسه"
                className="px-2.5 py-1.5 rounded-lg text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                بستن پنل &times;
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-bold">
                <tr>
                  <th scope="col" className="py-3 px-4 whitespace-nowrap">کد SKU</th>
                  <th scope="col" className="py-3 px-4">نام کالا</th>
                  <th scope="col" className="py-3 px-4 whitespace-nowrap">شماره بچ</th>
                  <th scope="col" className="py-3 px-4 whitespace-nowrap">موجودی</th>
                  <th scope="col" className="py-3 px-4 whitespace-nowrap">انقضا</th>
                  <th scope="col" className="py-3 px-4 whitespace-nowrap">وضعیت</th>
                </tr>
              </thead>
              {loadingShelfItems ? (
                <TableSkeleton rows={3} cols={6} />
              ) : shelfItems.length === 0 ? (
                <tbody>
                  <tr>
                    <td colSpan={6}>
                      <EmptyState
                        compact
                        icon="fa-box-open"
                        title="قفسه خالی است"
                        description="در حال حاضر قلمی در این قفسه ثبت نشده و ظرفیت آن آزاد است."
                      />
                    </td>
                  </tr>
                </tbody>
              ) : (
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {shelfItems.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-4 font-mono text-[11px] text-blue-600 dark:text-blue-400 font-bold whitespace-nowrap" dir="ltr">
                        {item.sku}
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">{item.item_name}</td>
                      <td className="py-3 px-4 font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap" dir="ltr">
                        {item.batch_number}
                      </td>
                      <td className="py-3 px-4 font-black text-slate-900 dark:text-white whitespace-nowrap tabular-nums">
                        {item.quantity?.toLocaleString('fa-IR')} {item.uom_name}
                      </td>
                      <td className="py-3 px-4 text-slate-500 dark:text-slate-400 font-mono text-[11px] whitespace-nowrap" dir="ltr">
                        {item.expiry_date || 'نامحدود'}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300">
                          موجود
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              )}
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Shelf Modal */}
      <Modal
        open={isAddShelfModal}
        onClose={() => {
          setIsAddShelfModal(false);
          setEditingShelf(null);
        }}
        title={editingShelf ? `ویرایش قفسه «${editingShelf.code}»` : 'تعریف قفسه / موقعیت فیزیکی جدید'}
        maxWidth="md"
      >
        <form onSubmit={handleSaveShelf} className="space-y-3.5 text-xs">
          <div>
            <label htmlFor="sh-code" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              کد موقعیت فیزیکی (مثال: A-12-05)
            </label>
            <input
              id="sh-code"
              type="text"
              dir="ltr"
              required
              placeholder="A-12-05"
              value={newShelf.code}
              onChange={(e) => setNewShelf({ ...newShelf, code: e.target.value })}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-teal-500 font-mono text-left dark:text-slate-100"
            />
          </div>

          <div>
            <label htmlFor="sh-name" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              عنوان توصیفی
            </label>
            <input
              id="sh-name"
              type="text"
              placeholder="طبقه ۵ چادرها"
              value={newShelf.name}
              onChange={(e) => setNewShelf({ ...newShelf, name: e.target.value })}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-teal-500 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="sh-levels" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                تعداد طبقات (Levels)
              </label>
              <input
                id="sh-levels"
                type="number"
                min={1}
                value={newShelf.levels}
                onChange={(e) => setNewShelf({ ...newShelf, levels: Number(e.target.value) })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-teal-500 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="sh-cap" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                ظرفیت کل (پالت/کارتن)
              </label>
              <input
                id="sh-cap"
                type="number"
                min={1}
                value={newShelf.total_capacity}
                onChange={(e) => setNewShelf({ ...newShelf, total_capacity: Number(e.target.value) })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-teal-500 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setIsAddShelfModal(false);
                setEditingShelf(null);
              }}
              className="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold transition"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl font-bold transition"
            >
              {editingShelf ? 'ذخیره تغییرات قفسه' : 'ایجاد قفسه'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteShelf}
        loading={deleting}
        title="حذف قفسه فیزیکی"
        message={
          deleteTarget
            ? `آیا از حذف قفسه «${deleteTarget.code}» (${deleteTarget.name || 'قفسه استاندارد'}) اطمینان دارید؟`
            : ''
        }
      />
    </div>
  );
};

export default LocationsPage;
