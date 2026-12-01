import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { dispatchApi } from '../../api/client';
import { useApp } from '../../contexts/AppContext';
import PageHeader from '../../components/ui/PageHeader';
import Modal from '../../components/ui/Modal';
import ConfirmModal from '../../components/ui/ConfirmModal';
import EmptyState from '../../components/ui/EmptyState';
import { TableSkeleton } from '../../components/ui/TableSkeleton';

const DispatchDeliveryListPage = () => {
  const navigate = useNavigate();
  const { showToast, orgConfig } = useApp();
  const [dispatches, setDispatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [editingDoc, setEditingDoc] = useState(null);
  const [editForm, setEditForm] = useState({ status: 'in_transit', driver_name: '', vehicle_plate: '', receiver_name: '', notes: '' });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [search, setSearch] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await dispatchApi.getDispatches();
      setDispatches(res.data);
    } catch (err) {
      console.error(err);
      showToast('خطا در بارگذاری اسناد خروج', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openEditModal = (doc) => {
    setEditingDoc(doc);
    setEditForm({
      status: doc.status || 'in_transit',
      driver_name: doc.driver_name || '',
      vehicle_plate: doc.vehicle_plate || '',
      receiver_name: doc.receiver_name || '',
      notes: doc.notes || '',
    });
  };

  const handleUpdateDoc = async (e) => {
    e.preventDefault();
    if (!editingDoc) return;
    try {
      await dispatchApi.updateDispatch(editingDoc.id, editForm);
      showToast(`سند خروج «${editingDoc.dispatch_number}» با موفقیت ویرایش شد.`);
      setEditingDoc(null);
      loadData();
    } catch (err) {
      console.error(err);
      showToast('خطا در ویرایش حواله خروج', 'error');
    }
  };

  const handleDeleteDoc = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await dispatchApi.deleteDispatch(deleteTarget.id);
      showToast(`حواله خروج «${deleteTarget.dispatch_number}» حذف شد.`, 'info');
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      console.error(err);
      showToast('خطا در حذف حواله خروج', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const q = search.toLowerCase();
  const filtered = dispatches.filter(
    (d) =>
      (d.dispatch_number || '').toLowerCase().includes(q) ||
      (d.destination_name || '').toLowerCase().includes(q) ||
      (d.driver_name || '').toLowerCase().includes(q)
  );

  return (
    <div className="space-y-6">
      <PageHeader
        icon="fa-receipt"
        tone="rose"
        title="فهرست اسناد خروج، بارنامه‌ها و کاروان‌های امدادی"
        subtitle="رهگیری لحظه‌ای ناوگان اعزامی، وضعیت ترانزیت، تحویل به مقاصد بحران و چاپ رسمی بارنامه"
        actions={
          <button
            type="button"
            onClick={() => navigate('/dispatch-new-request')}
            className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow-xs whitespace-nowrap"
          >
            <i className="fa-solid fa-plus text-[11px]" aria-hidden="true"></i>
            <span>ثبت درخواست جدید</span>
          </button>
        }
      />

      {/* Search Bar */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <input
            type="text"
            aria-label="جستجو در شماره حواله، مقصد یا راننده"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجو در شماره حواله، مقصد، راننده..."
            className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70 focus:border-rose-500 rounded-xl pr-8 pl-3 py-2 outline-none text-slate-700 dark:text-slate-200"
          />
          <i className="fa-solid fa-magnifying-glass absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" aria-hidden="true"></i>
        </div>
        <div className="text-slate-500 dark:text-slate-400 font-bold tabular-nums">
          اسناد خروج: {filtered.length.toLocaleString('fa-IR')} مورد
        </div>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-bold">
              <tr>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">شماره حواله</th>
                <th scope="col" className="py-3 px-4">مقصد امدادی</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">خودرو و پلاک</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">راننده ناوگان</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">تحویل‌گیرنده مقصد</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">تاریخ اعزام</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">حجم اقلام</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">وضعیت ناوگان</th>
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
                      icon="fa-receipt"
                      title="سند خروجی یافت نشد"
                      description="هنوز حواله یا بارنامه‌ای مطابق عبارت جستجو صادر نشده است."
                    />
                  </td>
                </tr>
              </tbody>
            ) : (
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {filtered.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition">
                    <td className="py-3 px-4 font-mono font-bold text-rose-600 dark:text-rose-400 whitespace-nowrap" dir="ltr">
                      {d.dispatch_number}
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-900 dark:text-white min-w-[160px]">
                      {d.destination_name}
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      <div>{d.vehicle_type}</div>
                      <span className="font-mono text-[10px] text-slate-400">{d.vehicle_plate}</span>
                    </td>
                    <td className="py-3 px-4 text-slate-700 dark:text-slate-200 whitespace-nowrap">
                      <div>{d.driver_name}</div>
                      <span dir="ltr" className="font-mono text-[10px] text-slate-400">{d.driver_phone}</span>
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {d.receiver_name || 'مسئول میدانی'}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-500 dark:text-slate-400 text-[11px] whitespace-nowrap" dir="ltr">
                      {d.dispatch_date} - {d.dispatch_time}
                    </td>
                    <td className="py-3 px-4 font-black text-slate-900 dark:text-white whitespace-nowrap tabular-nums">
                      {(d.total_quantity || 0).toLocaleString('fa-IR')} واحد
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          d.status === 'delivered'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300'
                            : 'bg-blue-100 text-blue-700 dark:bg-blue-950/80 dark:text-blue-300'
                        }`}
                      >
                        {d.status === 'delivered' ? 'تحویل قطعی در مقصد' : 'در حال حمل در مسیر'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      <div className="inline-flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => setSelectedDoc(d)}
                          className="px-2.5 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg font-bold inline-flex items-center gap-1.5 transition"
                        >
                          <i className="fa-solid fa-eye text-rose-600 dark:text-rose-400" aria-hidden="true"></i>
                          <span>بارنامه رسمی</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(d)}
                          aria-label={`ویرایش حواله ${d.dispatch_number}`}
                          title="ویرایش حواله خروج"
                          className="w-8 h-8 inline-flex items-center justify-center text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition"
                        >
                          <i className="fa-solid fa-pen-to-square" aria-hidden="true"></i>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(d)}
                          aria-label={`حذف حواله ${d.dispatch_number}`}
                          title="حذف حواله خروج"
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

      {/* Printable Dispatch Document Modal */}
      <Modal
        open={Boolean(selectedDoc)}
        onClose={() => setSelectedDoc(null)}
        title="حواله خروج رسمی و بارنامه حمل کاروان امدادی"
        maxWidth="2xl"
        printable
        headerBadge={
          selectedDoc && (
            <span
              dir="ltr"
              className="font-mono text-xs px-2.5 py-0.5 bg-rose-100 dark:bg-rose-950/80 text-rose-700 dark:text-rose-300 rounded-md font-bold"
            >
              {selectedDoc.dispatch_number}
            </span>
          )
        }
      >
        {selectedDoc && (
          <div className="space-y-4">
            <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-5 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 space-y-4 print:border-none">
              <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800 gap-4">
                <div>
                  <div className="font-black text-base">{orgConfig?.org_name || 'سامانه هوشمند لجستیک بحران مهررایا'}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">حواله رسمی خروج کالا و اقلام اسکان اضطراری</div>
                </div>
                <div className="text-left font-mono text-xs space-y-0.5">
                  <div>شماره: <span dir="ltr">{selectedDoc.dispatch_number}</span></div>
                  <div>تاریخ: <span dir="ltr">{selectedDoc.dispatch_date}</span></div>
                  <div>ساعت: <span dir="ltr">{selectedDoc.dispatch_time}</span></div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-slate-400">مقصد اعزام محموله:</span>
                  <div className="font-bold text-rose-600 dark:text-rose-400 mt-0.5">{selectedDoc.destination_name}</div>
                </div>
                <div>
                  <span className="text-slate-400">انبار مبدأ بارگیری:</span>
                  <div className="font-bold mt-0.5">{selectedDoc.warehouse_name}</div>
                </div>
                <div>
                  <span className="text-slate-400">ناوگان و پلاک ترانزیت:</span>
                  <div className="font-bold mt-0.5">{selectedDoc.vehicle_type} ({selectedDoc.vehicle_plate})</div>
                </div>
                <div>
                  <span className="text-slate-400">راننده اعزامی:</span>
                  <div className="font-bold mt-0.5">
                    {selectedDoc.driver_name} - <span dir="ltr" className="font-mono">{selectedDoc.driver_phone}</span>
                  </div>
                </div>
              </div>

              <div className="pt-2 overflow-x-auto">
                <table className="w-full text-right text-xs border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                  <thead className="bg-slate-100 dark:bg-slate-800 font-bold text-slate-600 dark:text-slate-300">
                    <tr>
                      <th scope="col" className="p-2.5 border-b border-slate-200 dark:border-slate-700">ردیف</th>
                      <th scope="col" className="p-2.5 border-b border-slate-200 dark:border-slate-700">شرح قلم کالا</th>
                      <th scope="col" className="p-2.5 border-b border-slate-200 dark:border-slate-700">شماره بچ / لات</th>
                      <th scope="col" className="p-2.5 border-b border-slate-200 dark:border-slate-700">تعداد حواله‌شده</th>
                      <th scope="col" className="p-2.5 border-b border-slate-200 dark:border-slate-700">واحد</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(selectedDoc.items || []).map((item, idx) => (
                      <tr key={idx} className="border-b border-slate-200 dark:border-slate-800 last:border-none">
                        <td className="p-2.5 tabular-nums">{(idx + 1).toLocaleString('fa-IR')}</td>
                        <td className="p-2.5 font-bold">{item.item_name_raw}</td>
                        <td className="p-2.5 font-mono text-[11px]" dir="ltr">{item.batch_number || 'BATCH-1404'}</td>
                        <td className="p-2.5 font-black text-rose-600 dark:text-rose-400 tabular-nums">
                          {item.quantity?.toLocaleString('fa-IR')}
                        </td>
                        <td className="p-2.5 text-slate-500 dark:text-slate-400">{item.uom}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="pt-6 grid grid-cols-3 gap-4 text-center text-xs border-t border-slate-200 dark:border-slate-800">
                <div>
                  <div className="font-bold text-slate-500 dark:text-slate-400 mb-6">امضای انباردار صادرکننده</div>
                  <div className="text-[11px] text-slate-400">{orgConfig?.stamp_title || 'مهندس مهدی رضایی'}</div>
                </div>
                <div>
                  <div className="font-bold text-slate-500 dark:text-slate-400 mb-6">امضای راننده و متعهد حمل</div>
                  <div className="text-[11px] text-slate-400">{selectedDoc.driver_name || 'امضا'}</div>
                </div>
                <div>
                  <div className="font-bold text-slate-500 dark:text-slate-400 mb-6">امضا و تایید دریافت در مقصد</div>
                  <div className="text-[11px] text-slate-400">{selectedDoc.receiver_name || 'فرماندار میدانی'}</div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 no-print">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition"
              >
                <i className="fa-solid fa-print" aria-hidden="true"></i>
                <span>چاپ رسمی حواله خروج</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedDoc(null)}
                className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold transition"
              >
                بستن
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Edit Dispatch Modal */}
      <Modal
        open={Boolean(editingDoc)}
        onClose={() => setEditingDoc(null)}
        title={editingDoc ? `ویرایش حواله خروج «${editingDoc.dispatch_number}»` : ''}
        maxWidth="md"
      >
        <form onSubmit={handleUpdateDoc} className="space-y-3.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="dsp-edit-status" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                وضعیت ناوگان و تحویل
              </label>
              <select
                id="dsp-edit-status"
                value={editForm.status}
                onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-rose-500 font-bold dark:text-slate-100"
              >
                <option value="loading">آماده بارگیری در انبار</option>
                <option value="in_transit">در حال حمل در مسیر</option>
                <option value="delivered">تحویل داده شده به مقصد</option>
                <option value="confirmed">رسید نهایی تایید شد</option>
                <option value="returned">مرجوعی میدانی ثبت شد</option>
              </select>
            </div>
            <div>
              <label htmlFor="dsp-edit-receiver" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                تحویل‌گیرنده مقصد
              </label>
              <input
                id="dsp-edit-receiver"
                type="text"
                value={editForm.receiver_name}
                onChange={(e) => setEditForm({ ...editForm, receiver_name: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-rose-500 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="dsp-edit-driver" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                نام راننده
              </label>
              <input
                id="dsp-edit-driver"
                type="text"
                value={editForm.driver_name}
                onChange={(e) => setEditForm({ ...editForm, driver_name: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-rose-500 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="dsp-edit-plate" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                شماره پلاک
              </label>
              <input
                id="dsp-edit-plate"
                type="text"
                value={editForm.vehicle_plate}
                onChange={(e) => setEditForm({ ...editForm, vehicle_plate: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-rose-500 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label htmlFor="dsp-edit-notes" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              توضیحات بارنامه
            </label>
            <textarea
              id="dsp-edit-notes"
              rows={2}
              value={editForm.notes}
              onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-rose-500 dark:text-slate-100"
            />
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingDoc(null)}
              className="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold transition"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold transition"
            >
              ذخیره تغییرات
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteDoc}
        loading={deleting}
        title="حذف حواله خروج"
        message={
          deleteTarget
            ? `آیا از حذف حواله خروج شماره «${deleteTarget.dispatch_number}» اطمینان دارید؟`
            : ''
        }
      />
    </div>
  );
};

export default DispatchDeliveryListPage;
