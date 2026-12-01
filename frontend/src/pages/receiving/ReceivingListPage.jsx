import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { inboundApi } from '../../api/client';
import { useApp } from '../../contexts/AppContext';
import PageHeader from '../../components/ui/PageHeader';
import Modal from '../../components/ui/Modal';
import ConfirmModal from '../../components/ui/ConfirmModal';
import EmptyState from '../../components/ui/EmptyState';
import { TableSkeleton } from '../../components/ui/TableSkeleton';

const ReceivingListPage = () => {
  const navigate = useNavigate();
  const { showToast, orgConfig } = useApp();
  const [receipts, setReceipts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const [editingReceipt, setEditingReceipt] = useState(null);
  const [editForm, setEditForm] = useState({ status: 'putaway_pending', waybill_number: '', driver_name: '', vehicle_plate: '', notes: '' });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [search, setSearch] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await inboundApi.getReceipts();
      setReceipts(res.data);
    } catch (err) {
      console.error(err);
      showToast('خطا در بارگذاری اسناد ورود', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openEditModal = (doc) => {
    setEditingReceipt(doc);
    setEditForm({
      status: doc.status || 'putaway_pending',
      waybill_number: doc.waybill_number || '',
      driver_name: doc.driver_name || '',
      vehicle_plate: doc.vehicle_plate || '',
      notes: doc.notes || '',
    });
  };

  const handleUpdateReceipt = async (e) => {
    e.preventDefault();
    if (!editingReceipt) return;
    try {
      await inboundApi.updateReceipt(editingReceipt.id, editForm);
      showToast(`سند رسید «${editingReceipt.doc_number}» با موفقیت ویرایش شد.`);
      setEditingReceipt(null);
      loadData();
    } catch (err) {
      console.error(err);
      showToast('خطا در ویرایش سند رسید', 'error');
    }
  };

  const handleDeleteReceipt = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await inboundApi.deleteReceipt(deleteTarget.id);
      showToast(`سند رسید «${deleteTarget.doc_number}» حذف شد.`, 'info');
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      console.error(err);
      showToast('خطا در حذف سند رسید', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const q = search.toLowerCase();
  const filtered = receipts.filter(
    (r) =>
      (r.doc_number || '').toLowerCase().includes(q) ||
      (r.supplier_name || '').toLowerCase().includes(q) ||
      (r.waybill_number || '').toLowerCase().includes(q)
  );

  return (
    <div className="space-y-6">
      <PageHeader
        icon="fa-file-invoice"
        tone="emerald"
        title="فهرست اسناد ورود (رسیدهای انبار و بارنامه‌ها)"
        subtitle="آرشیو الکترونیک محموله‌های وارده، صورت‌جلسات تخلیه و کنترل کیفیت"
        actions={
          <button
            type="button"
            onClick={() => navigate('/receiving-new')}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow-xs whitespace-nowrap"
          >
            <i className="fa-solid fa-plus text-[11px]" aria-hidden="true"></i>
            <span>ثبت ورود محموله جدید</span>
          </button>
        }
      />

      {/* Search Bar */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <input
            type="text"
            aria-label="جستجو در شماره سند، تأمین‌کننده یا بارنامه"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجو در شماره سند، تأمین‌کننده، بارنامه..."
            className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70 focus:border-emerald-500 rounded-xl pr-8 pl-3 py-2 outline-none text-slate-700 dark:text-slate-200"
          />
          <i className="fa-solid fa-magnifying-glass absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" aria-hidden="true"></i>
        </div>
        <div className="text-slate-500 dark:text-slate-400 font-bold tabular-nums">
          تعداد اسناد: {filtered.length.toLocaleString('fa-IR')}
        </div>
      </div>

      {/* Receipts Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-bold">
              <tr>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">شماره سند</th>
                <th scope="col" className="py-3 px-4">تأمین‌کننده / اهداکننده</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">انبار مقصد</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">شماره بارنامه</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">راننده و پلاک</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">تاریخ و ساعت</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">تعداد اقلام</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">وضعیت</th>
                <th scope="col" className="py-3 px-4 text-center whitespace-nowrap">مشاهده و چاپ</th>
              </tr>
            </thead>
            {loading ? (
              <TableSkeleton rows={5} cols={9} />
            ) : filtered.length === 0 ? (
              <tbody>
                <tr>
                  <td colSpan={9}>
                    <EmptyState
                      icon="fa-file-invoice"
                      title="سند ورودی یافت نشد"
                      description="هنوز رسیدی مطابق عبارت جستجو ثبت نشده است."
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
                    <td className="py-3 px-4 font-bold text-slate-900 dark:text-white min-w-[160px]">
                      {doc.supplier_name}
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {doc.warehouse_name}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-500 dark:text-slate-400 text-[11px] whitespace-nowrap" dir="ltr">
                      {doc.waybill_number || '-'}
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      <div className="font-medium text-slate-700 dark:text-slate-200">{doc.driver_name || 'راننده ستاد'}</div>
                      <span className="font-mono text-[10px] text-slate-400">{doc.vehicle_plate}</span>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-500 dark:text-slate-400 text-[11px] whitespace-nowrap" dir="ltr">
                      {doc.receiving_date} - {doc.receiving_time}
                    </td>
                    <td className="py-3 px-4 font-black text-slate-900 dark:text-white whitespace-nowrap tabular-nums">
                      {(doc.items?.length || 1).toLocaleString('fa-IR')} قلم
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          doc.status === 'completed'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300'
                            : 'bg-blue-100 text-blue-700 dark:bg-blue-950/80 dark:text-blue-300'
                        }`}
                      >
                        {doc.status === 'completed' ? 'جانمایی شد' : 'در انتظار جانمایی'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      <div className="inline-flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => setSelectedReceipt(doc)}
                          className="px-2.5 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg font-bold inline-flex items-center gap-1.5 transition"
                        >
                          <i className="fa-solid fa-eye text-emerald-600 dark:text-emerald-400" aria-hidden="true"></i>
                          <span>سند رسمی</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(doc)}
                          aria-label={`ویرایش سند ${doc.doc_number}`}
                          title="ویرایش سند ورود"
                          className="w-8 h-8 inline-flex items-center justify-center text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition"
                        >
                          <i className="fa-solid fa-pen-to-square" aria-hidden="true"></i>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(doc)}
                          aria-label={`حذف سند ${doc.doc_number}`}
                          title="حذف سند ورود"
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

      {/* Printable Receipt Voucher Modal */}
      <Modal
        open={Boolean(selectedReceipt)}
        onClose={() => setSelectedReceipt(null)}
        title="رسید رسمی ورود و صورت‌جلسه تخلیه کالا"
        maxWidth="2xl"
        printable
        headerBadge={
          selectedReceipt && (
            <span
              dir="ltr"
              className="font-mono text-xs px-2.5 py-0.5 bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 rounded-md font-bold"
            >
              {selectedReceipt.doc_number}
            </span>
          )
        }
      >
        {selectedReceipt && (
          <div className="space-y-4">
            <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-5 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 space-y-4 print:border-none">
              <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800 gap-4">
                <div>
                  <div className="font-black text-base">{orgConfig?.org_name || 'سامانه هوشمند لجستیک مهررایا'}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {orgConfig?.branch_name || 'شعبه مرکزی'} | انبار امدادی بحران
                  </div>
                </div>
                <div className="text-left font-mono text-xs space-y-0.5">
                  <div>شماره: <span dir="ltr">{selectedReceipt.doc_number}</span></div>
                  <div>تاریخ: <span dir="ltr">{selectedReceipt.receiving_date}</span></div>
                  <div>بارنامه: <span dir="ltr">{selectedReceipt.waybill_number || 'ندارد'}</span></div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-slate-400">تأمین‌کننده / مبدأ:</span>
                  <div className="font-bold mt-0.5">{selectedReceipt.supplier_name}</div>
                </div>
                <div>
                  <span className="text-slate-400">انبار مقصد تحویل:</span>
                  <div className="font-bold mt-0.5">{selectedReceipt.warehouse_name}</div>
                </div>
                <div>
                  <span className="text-slate-400">نام راننده:</span>
                  <div className="font-bold mt-0.5">{selectedReceipt.driver_name || 'راننده ناوگان امدادی'}</div>
                </div>
                <div>
                  <span className="text-slate-400">شماره پلاک ناوگان:</span>
                  <div className="font-mono font-bold mt-0.5">{selectedReceipt.vehicle_plate}</div>
                </div>
              </div>

              <div className="pt-2 overflow-x-auto">
                <table className="w-full text-right text-xs border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                  <thead className="bg-slate-100 dark:bg-slate-800 font-bold text-slate-600 dark:text-slate-300">
                    <tr>
                      <th scope="col" className="p-2.5 border-b border-slate-200 dark:border-slate-700">ردیف</th>
                      <th scope="col" className="p-2.5 border-b border-slate-200 dark:border-slate-700">شرح قلم کالا</th>
                      <th scope="col" className="p-2.5 border-b border-slate-200 dark:border-slate-700">شماره بچ</th>
                      <th scope="col" className="p-2.5 border-b border-slate-200 dark:border-slate-700">تعداد</th>
                      <th scope="col" className="p-2.5 border-b border-slate-200 dark:border-slate-700">ارزش واحد (تومان)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(selectedReceipt.items || []).map((item, idx) => (
                      <tr key={idx} className="border-b border-slate-200 dark:border-slate-800 last:border-none">
                        <td className="p-2.5 tabular-nums">{(idx + 1).toLocaleString('fa-IR')}</td>
                        <td className="p-2.5 font-bold">{item.item_name_raw}</td>
                        <td className="p-2.5 font-mono text-[11px]" dir="ltr">{item.batch_number}</td>
                        <td className="p-2.5 font-black tabular-nums">{item.quantity} {item.uom}</td>
                        <td className="p-2.5 font-stat tabular-nums">{(item.unit_price || 0).toLocaleString('fa-IR')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="pt-6 grid grid-cols-2 gap-8 text-center text-xs border-t border-slate-200 dark:border-slate-800">
                <div>
                  <div className="font-bold text-slate-500 dark:text-slate-400 mb-6">امضای راننده و تحویل‌دهنده</div>
                  <div className="text-[11px] text-slate-400">{selectedReceipt.driver_name || 'امضا'}</div>
                </div>
                <div>
                  <div className="font-bold text-slate-500 dark:text-slate-400 mb-6">امضا و مهر سرپرست انبار</div>
                  <div className="text-[11px] text-slate-400">{orgConfig?.stamp_title || 'مهررایا - لجستیک بحران'}</div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 no-print">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition"
              >
                <i className="fa-solid fa-print" aria-hidden="true"></i>
                <span>چاپ رسمی سند (Voucher)</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedReceipt(null)}
                className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold transition"
              >
                بستن
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Edit Receipt Modal */}
      <Modal
        open={Boolean(editingReceipt)}
        onClose={() => setEditingReceipt(null)}
        title={editingReceipt ? `ویرایش سند رسید «${editingReceipt.doc_number}»` : ''}
        maxWidth="md"
      >
        <form onSubmit={handleUpdateReceipt} className="space-y-3.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="rec-edit-status" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                وضعیت سند
              </label>
              <select
                id="rec-edit-status"
                value={editForm.status}
                onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-emerald-500 font-bold dark:text-slate-100"
              >
                <option value="draft">پیش‌نویس</option>
                <option value="qc_pending">در حال بازرسی کیفی</option>
                <option value="putaway_pending">در انتظار جانمایی</option>
                <option value="completed">تکمیل و بایگانی‌شده</option>
                <option value="quarantined">ارجاع به قرنطینه</option>
              </select>
            </div>
            <div>
              <label htmlFor="rec-edit-waybill" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                شماره بارنامه
              </label>
              <input
                id="rec-edit-waybill"
                type="text"
                dir="ltr"
                value={editForm.waybill_number}
                onChange={(e) => setEditForm({ ...editForm, waybill_number: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-emerald-500 font-mono text-left dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="rec-edit-driver" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                نام راننده
              </label>
              <input
                id="rec-edit-driver"
                type="text"
                value={editForm.driver_name}
                onChange={(e) => setEditForm({ ...editForm, driver_name: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-emerald-500 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="rec-edit-plate" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                شماره پلاک خودرو
              </label>
              <input
                id="rec-edit-plate"
                type="text"
                value={editForm.vehicle_plate}
                onChange={(e) => setEditForm({ ...editForm, vehicle_plate: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-emerald-500 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label htmlFor="rec-edit-notes" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              توضیحات سند
            </label>
            <textarea
              id="rec-edit-notes"
              rows={2}
              value={editForm.notes}
              onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-emerald-500 dark:text-slate-100"
            />
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingReceipt(null)}
              className="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold transition"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold transition"
            >
              ذخیره تغییرات
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteReceipt}
        loading={deleting}
        title="حذف سند ورود"
        message={
          deleteTarget
            ? `آیا از حذف سند رسید شماره «${deleteTarget.doc_number}» اطمینان دارید؟`
            : ''
        }
      />
    </div>
  );
};

export default ReceivingListPage;
