import React, { useState, useEffect } from 'react';
import { inventoryApi, warehousesApi } from '../../api/client';
import { useApp } from '../../contexts/AppContext';
import PageHeader from '../../components/ui/PageHeader';
import Modal from '../../components/ui/Modal';
import ConfirmModal from '../../components/ui/ConfirmModal';
import EmptyState from '../../components/ui/EmptyState';
import { TableSkeleton } from '../../components/ui/TableSkeleton';

const INITIAL_NEW_STOCK = {
  catalog_item: '',
  warehouse: '',
  location_label: 'A-12-01',
  batch_number: '',
  quantity: 100,
  unit_price: 500000,
  expiry_date: '1407/01/01',
  donor_supplier: 'تأمین‌کننده رسمی',
  status: 'available',
};

const InventoryStockPage = () => {
  const { showToast } = useApp();
  const [stocks, setStocks] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [catalogItems, setCatalogItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const [filterWarehouse, setFilterWarehouse] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [search, setSearch] = useState('');

  const [selectedStock, setSelectedStock] = useState(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingStock, setEditingStock] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [newStock, setNewStock] = useState(INITIAL_NEW_STOCK);

  const loadData = async () => {
    setLoading(true);
    try {
      const [stockRes, whRes, catRes, catItemsRes] = await Promise.all([
        inventoryApi.getStocks({
          warehouse: filterWarehouse || undefined,
          category: filterCategory !== 'all' ? filterCategory : undefined,
          status: filterStatus !== 'all' ? filterStatus : undefined,
          search: search || undefined,
        }),
        warehousesApi.getWarehouses(),
        inventoryApi.getCategories(),
        inventoryApi.getCatalog(),
      ]);
      setStocks(stockRes.data);
      setWarehouses(whRes.data);
      setCategories(catRes.data);
      setCatalogItems(catItemsRes.data);
      setNewStock((prev) => ({
        ...prev,
        warehouse: prev.warehouse || whRes.data[0]?.id || '',
        catalog_item: prev.catalog_item || catItemsRes.data[0]?.id || '',
      }));
    } catch (err) {
      console.error(err);
      showToast('خطا در بارگذاری موجودی انبار', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [filterWarehouse, filterCategory, filterStatus, search]);

  const openCreateModal = () => {
    setEditingStock(null);
    setNewStock({
      ...INITIAL_NEW_STOCK,
      warehouse: warehouses[0]?.id || '',
      catalog_item: catalogItems[0]?.id || '',
    });
    setIsAddModalOpen(true);
  };

  const openEditModal = (stk) => {
    setEditingStock(stk);
    setNewStock({
      catalog_item: stk.catalog_item || catalogItems[0]?.id || '',
      warehouse: stk.warehouse || warehouses[0]?.id || '',
      location_label: stk.location_label || '',
      batch_number: stk.batch_number || '',
      quantity: stk.quantity ?? 0,
      unit_price: stk.unit_price ?? 0,
      expiry_date: stk.expiry_date || '',
      donor_supplier: stk.donor_supplier || '',
      status: stk.status || 'available',
    });
    setIsAddModalOpen(true);
  };

  const handleSaveStock = async (e) => {
    e.preventDefault();
    try {
      if (editingStock) {
        await inventoryApi.updateStock(editingStock.id, newStock);
        showToast('اطلاعات موجودی با موفقیت ویرایش شد.');
      } else {
        await inventoryApi.createStock(newStock);
        showToast('قلم جدید با موفقیت به موجودی انبار افزوده شد.');
      }
      setIsAddModalOpen(false);
      setEditingStock(null);
      setNewStock({
        ...INITIAL_NEW_STOCK,
        warehouse: warehouses[0]?.id || '',
        catalog_item: catalogItems[0]?.id || '',
      });
      loadData();
    } catch (err) {
      console.error(err);
      showToast(editingStock ? 'خطا در ویرایش موجودی' : 'خطا در ثبت موجودی', 'error');
    }
  };

  const handleDeleteStock = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await inventoryApi.deleteStock(deleteTarget.id);
      showToast(`قلم «${deleteTarget.item_name}» از موجودی حذف شد.`, 'info');
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      console.error(err);
      showToast('خطا در حذف ردیف موجودی', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon="fa-boxes-stacked"
        tone="blue"
        title="اقلام موجودی انبار امدادی"
        subtitle="کاردکس موجودی فیزیکی، آدرس‌دهی دقیق قفسه‌ها، وضعیت بچ و ارزش‌گذاری ریالی"
        actions={
          <button
            type="button"
            onClick={openCreateModal}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow-xs shadow-blue-600/20 whitespace-nowrap"
          >
            <i className="fa-solid fa-plus text-[11px]" aria-hidden="true"></i>
            <span>افزودن موجودی دستی</span>
          </button>
        }
      />

      {/* Filters Toolbar */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-wrap items-center gap-3 text-xs">
        <div className="relative flex-1 min-w-[210px]">
          <input
            type="text"
            aria-label="جستجو در نام کالا، شماره بچ یا قفسه"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجو در نام کالا، شماره بچ، قفسه..."
            className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70 focus:border-blue-500 rounded-xl pr-8 pl-3 py-2 outline-none text-slate-700 dark:text-slate-200"
          />
          <i className="fa-solid fa-magnifying-glass absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" aria-hidden="true"></i>
        </div>

        <select
          aria-label="فیلتر بر اساس انبار"
          value={filterWarehouse}
          onChange={(e) => setFilterWarehouse(e.target.value)}
          className="bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none font-bold text-slate-700 dark:text-slate-200 focus:border-blue-500"
        >
          <option value="">همه انبارها</option>
          {warehouses.map((wh) => (
            <option key={wh.id} value={wh.id}>
              {wh.name}
            </option>
          ))}
        </select>

        <select
          aria-label="فیلتر بر اساس دسته‌بندی"
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none font-bold text-slate-700 dark:text-slate-200 focus:border-blue-500"
        >
          <option value="all">همه دسته‌بندی‌ها</option>
          {categories.map((c) => (
            <option key={c.id} value={c.name}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          aria-label="فیلتر بر اساس وضعیت"
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none font-bold text-slate-700 dark:text-slate-200 focus:border-blue-500"
        >
          <option value="all">همه وضعیت‌ها</option>
          <option value="available">موجود و آزاد</option>
          <option value="reserved">رزرو شده</option>
          <option value="quarantine">تحت قرنطینه</option>
        </select>

        <span className="text-slate-500 dark:text-slate-400 font-bold mr-auto whitespace-nowrap tabular-nums">
          تعداد ردیف: {stocks.length.toLocaleString('fa-IR')}
        </span>
      </div>

      {/* Stocks Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-bold">
              <tr>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">کد QR / شناسه</th>
                <th scope="col" className="py-3 px-4">نام قلم کالا</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">دسته‌بندی</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">انبار و قفسه</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">شماره بچ</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">موجودی کل</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">رزرو</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">آزاد</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">ارزش کل (تومان)</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">انقضا</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">وضعیت</th>
                <th scope="col" className="py-3 px-4 text-center whitespace-nowrap">عملیات</th>
              </tr>
            </thead>

            {loading ? (
              <TableSkeleton rows={6} cols={12} />
            ) : stocks.length === 0 ? (
              <tbody>
                <tr>
                  <td colSpan={12}>
                    <EmptyState
                      icon="fa-boxes-stacked"
                      title="قلمی مطابق فیلترهای انتخابی یافت نشد"
                      description="معیارهای جستجو یا فیلتر انبار و وضعیت را تغییر دهید یا موجودی جدید ثبت کنید."
                    />
                  </td>
                </tr>
              </tbody>
            ) : (
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {stocks.map((stk) => (
                  <tr key={stk.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition">
                    <td className="py-3 px-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedStock(stk);
                          setIsQrModalOpen(true);
                        }}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-mono text-[11px] transition whitespace-nowrap"
                        title="مشاهده و چاپ بارکد و QR"
                      >
                        <i className="fa-solid fa-qrcode text-blue-600 dark:text-blue-400" aria-hidden="true"></i>
                        <span dir="ltr">{stk.sku}</span>
                      </button>
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-900 dark:text-white min-w-[180px]">
                      {stk.item_name}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="inline-block px-2.5 py-0.5 rounded-md text-[10px] font-bold bg-blue-50 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300">
                        {stk.category_name || 'تجهیزات'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-400">
                      <div className="truncate max-w-[180px]" title={stk.warehouse_name}>
                        {stk.warehouse_name}
                      </div>
                      <span dir="ltr" className="font-mono text-[11px] font-bold text-slate-800 dark:text-slate-200">
                        {stk.location_label || 'نامشخص'}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-500 dark:text-slate-400 text-[11px] whitespace-nowrap" dir="ltr">
                      {stk.batch_number}
                    </td>
                    <td className="py-3 px-4 font-black text-slate-900 dark:text-white whitespace-nowrap tabular-nums">
                      {stk.quantity?.toLocaleString('fa-IR')}{' '}
                      <span className="font-normal text-slate-400">{stk.uom_name}</span>
                    </td>
                    <td className="py-3 px-4 text-rose-600 dark:text-rose-400 font-bold whitespace-nowrap tabular-nums">
                      {(stk.reserved_quantity || 0).toLocaleString('fa-IR')}
                    </td>
                    <td className="py-3 px-4 text-emerald-600 dark:text-emerald-400 font-black whitespace-nowrap tabular-nums">
                      {(stk.available_quantity ?? 0).toLocaleString('fa-IR')}
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-700 dark:text-slate-300 whitespace-nowrap tabular-nums">
                      {(stk.total_value || 0).toLocaleString('fa-IR')}
                    </td>
                    <td className="py-3 px-4 text-slate-500 dark:text-slate-400 font-mono text-[11px] whitespace-nowrap" dir="ltr">
                      {stk.expiry_date || 'نامحدود'}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black ${
                          stk.status === 'available'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300'
                            : stk.status === 'reserved'
                            ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/80 dark:text-amber-300'
                            : 'bg-rose-100 text-rose-700 dark:bg-rose-950/80 dark:text-rose-300'
                        }`}
                      >
                        {stk.status === 'available' ? 'موجود و آزاد' : stk.status === 'reserved' ? 'رزرو سفارش' : 'قرنطینه'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      <div className="inline-flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => setSelectedStock(stk)}
                          aria-label={`جزئیات ${stk.item_name}`}
                          title="جزئیات قلم"
                          className="w-8 h-8 inline-flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition"
                        >
                          <i className="fa-solid fa-eye" aria-hidden="true"></i>
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(stk)}
                          aria-label={`ویرایش ${stk.item_name}`}
                          title="ویرایش موجودی"
                          className="w-8 h-8 inline-flex items-center justify-center text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition"
                        >
                          <i className="fa-solid fa-pen-to-square" aria-hidden="true"></i>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(stk)}
                          aria-label={`حذف ${stk.item_name}`}
                          title="حذف ردیف موجودی"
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

      {/* Stock Details Modal */}
      <Modal
        open={Boolean(selectedStock && !isQrModalOpen)}
        onClose={() => setSelectedStock(null)}
        title="جزئیات شناسنامه کالا و کاردکس"
        maxWidth="lg"
      >
        {selectedStock && (
          <div className="space-y-4">
            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between gap-4 py-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">نام کامل کالا:</span>
                <span className="font-bold text-slate-900 dark:text-slate-100 text-left">{selectedStock.item_name}</span>
              </div>
              <div className="flex justify-between gap-4 py-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">کد استاندارد SKU:</span>
                <span dir="ltr" className="font-mono font-bold text-blue-600 dark:text-blue-400">{selectedStock.sku}</span>
              </div>
              <div className="flex justify-between gap-4 py-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">شماره بچ / لات:</span>
                <span dir="ltr" className="font-mono font-bold text-slate-800 dark:text-slate-200">{selectedStock.batch_number}</span>
              </div>
              <div className="flex justify-between gap-4 py-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">محل استقرار:</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">
                  {selectedStock.warehouse_name} - قفسه <span dir="ltr" className="font-mono">{selectedStock.location_label}</span>
                </span>
              </div>
              <div className="flex justify-between gap-4 py-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">موجودی آزاد / کل:</span>
                <span className="font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {selectedStock.available_quantity?.toLocaleString('fa-IR')} از {selectedStock.quantity?.toLocaleString('fa-IR')} {selectedStock.uom_name}
                </span>
              </div>
              <div className="flex justify-between gap-4 py-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">ارزش کل ریالی:</span>
                <span className="font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                  {(selectedStock.total_value || 0).toLocaleString('fa-IR')} تومان
                </span>
              </div>
              <div className="flex justify-between gap-4 py-2">
                <span className="text-slate-500 dark:text-slate-400">اهداکننده / تأمین‌کننده:</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">{selectedStock.donor_supplier || 'نامشخص'}</span>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsQrModalOpen(true)}
                className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition"
              >
                <i className="fa-solid fa-qrcode" aria-hidden="true"></i>
                <span>چاپ لیبل QR</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedStock(null)}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition"
              >
                بستن
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* QR & Barcode Label Modal */}
      <Modal
        open={Boolean(isQrModalOpen && selectedStock)}
        onClose={() => setIsQrModalOpen(false)}
        title="لیبل شناسایی کالا و بارکد"
        maxWidth="sm"
        printable
      >
        {selectedStock && (
          <div className="text-center space-y-4">
            <div className="p-5 bg-white border-2 border-dashed border-slate-300 rounded-xl inline-block shadow-inner text-slate-900">
              <div className="mb-2">
                <i className="fa-solid fa-qrcode text-6xl text-slate-900" aria-hidden="true"></i>
              </div>
              <div dir="ltr" className="font-mono font-bold text-xs text-slate-800 tracking-wider">
                {selectedStock.qr_code || `STK-${selectedStock.sku}`}
              </div>
              <div className="text-xs font-bold text-slate-900 mt-2">{selectedStock.item_name}</div>
              <div className="text-[11px] text-slate-500 font-mono mt-1">
                بچ: <span dir="ltr">{selectedStock.batch_number}</span> | انقضا: <span dir="ltr">{selectedStock.expiry_date || 'نامحدود'}</span>
              </div>
            </div>
            <div className="flex items-center justify-center gap-2 no-print">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold flex items-center gap-1.5 text-xs transition"
              >
                <i className="fa-solid fa-print" aria-hidden="true"></i>
                <span>ارسال به چاپگر لیبل</span>
              </button>
              <button
                type="button"
                onClick={() => setIsQrModalOpen(false)}
                className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl font-bold text-xs transition"
              >
                بستن
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Add / Edit Stock Modal */}
      <Modal
        open={isAddModalOpen}
        onClose={() => {
          setIsAddModalOpen(false);
          setEditingStock(null);
        }}
        title={editingStock ? `ویرایش موجودی «${editingStock.item_name}»` : 'افزودن بچ موجودی به انبار'}
        maxWidth="md"
      >
        <form onSubmit={handleSaveStock} className="space-y-3.5 text-xs">
          <div>
            <label htmlFor="stk-catalog" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              انتخاب قلم کاتالوگ
            </label>
            <select
              id="stk-catalog"
              value={newStock.catalog_item}
              onChange={(e) => setNewStock({ ...newStock, catalog_item: e.target.value })}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-blue-500 dark:text-slate-100"
              required
            >
              {catalogItems.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.sku})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="stk-warehouse" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              انبار هدف
            </label>
            <select
              id="stk-warehouse"
              value={newStock.warehouse}
              onChange={(e) => setNewStock({ ...newStock, warehouse: e.target.value })}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-blue-500 dark:text-slate-100"
              required
            >
              {warehouses.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="stk-batch" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                شماره بچ (Batch)
              </label>
              <input
                id="stk-batch"
                type="text"
                dir="ltr"
                required
                placeholder="BATCH-1405-01"
                value={newStock.batch_number}
                onChange={(e) => setNewStock({ ...newStock, batch_number: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-blue-500 font-mono text-left dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="stk-loc" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                آدرس قفسه
              </label>
              <input
                id="stk-loc"
                type="text"
                dir="ltr"
                required
                value={newStock.location_label}
                onChange={(e) => setNewStock({ ...newStock, location_label: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-blue-500 font-mono text-left dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="stk-qty" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                تعداد موجودی
              </label>
              <input
                id="stk-qty"
                type="number"
                required
                min={1}
                value={newStock.quantity}
                onChange={(e) => setNewStock({ ...newStock, quantity: Number(e.target.value) })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-blue-500 font-bold dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="stk-price" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                ارزش واحد (تومان)
              </label>
              <input
                id="stk-price"
                type="number"
                required
                value={newStock.unit_price}
                onChange={(e) => setNewStock({ ...newStock, unit_price: Number(e.target.value) })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-blue-500 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="stk-expiry" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                تاریخ انقضا
              </label>
              <input
                id="stk-expiry"
                type="text"
                dir="ltr"
                placeholder="1407/05/20"
                value={newStock.expiry_date}
                onChange={(e) => setNewStock({ ...newStock, expiry_date: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-blue-500 font-mono text-left dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="stk-supplier" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                تأمین‌کننده / اهداکننده
              </label>
              <input
                id="stk-supplier"
                type="text"
                value={newStock.donor_supplier}
                onChange={(e) => setNewStock({ ...newStock, donor_supplier: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-blue-500 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label htmlFor="stk-status" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              وضعیت موجودی
            </label>
            <select
              id="stk-status"
              value={newStock.status}
              onChange={(e) => setNewStock({ ...newStock, status: e.target.value })}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-blue-500 dark:text-slate-100"
            >
              <option value="available">موجود و آزاد</option>
              <option value="reserved">رزرو شده</option>
              <option value="quarantine">تحت قرنطینه</option>
            </select>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setIsAddModalOpen(false);
                setEditingStock(null);
              }}
              className="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold transition"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold flex items-center gap-1.5 transition"
            >
              <i className="fa-solid fa-check" aria-hidden="true"></i>
              <span>{editingStock ? 'ذخیره تغییرات' : 'ثبت موجودی'}</span>
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteStock}
        loading={deleting}
        title="حذف ردیف موجودی"
        message={
          deleteTarget
            ? `آیا از حذف بچ «${deleteTarget.batch_number}» مربوط به «${deleteTarget.item_name}» اطمینان دارید؟`
            : ''
        }
      />
    </div>
  );
};

export default InventoryStockPage;
