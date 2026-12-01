import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { dispatchApi, warehousesApi } from '../../api/client';
import { useApp } from '../../contexts/AppContext';
import PageHeader from '../../components/ui/PageHeader';
import Modal from '../../components/ui/Modal';
import ConfirmModal from '../../components/ui/ConfirmModal';
import EmptyState from '../../components/ui/EmptyState';
import { TableSkeleton } from '../../components/ui/TableSkeleton';

const DispatchAllocationPage = () => {
  const navigate = useNavigate();
  const { showToast } = useApp();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedReq, setSelectedReq] = useState(null);
  const [warehouses, setWarehouses] = useState([]);
  const [isDispatchModal, setIsDispatchModal] = useState(false);
  const [editingReq, setEditingReq] = useState(null);
  const [reqEditForm, setReqEditForm] = useState({ urgency: 'high', allocation_method: 'FEFO', status: 'pending', notes: '' });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [dispatchForm, setDispatchForm] = useState({
    dispatch_number: `DSP-1405-0${Math.floor(100 + Math.random() * 900)}`,
    dispatch_date: '1405/02/16',
    dispatch_time: '۱۴:۳۰',
    warehouse: '',
    vehicle_type: 'کامیون ۱۰ تن هلال احمر',
    vehicle_plate: '۵۶ ع ۲۳۱ - ایران ۱۱',
    driver_name: 'حسین اسدی',
    driver_phone: '09124445566',
    receiver_name: 'مهندس پاشایی (فرماندار میدانی)',
    notes: 'پلمب محموله با مهر امنیتی قرارگاه مرکزی.',
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [reqRes, whRes] = await Promise.all([
        dispatchApi.getRequests(),
        warehousesApi.getWarehouses(),
      ]);
      setRequests(reqRes.data);
      setWarehouses(whRes.data);
      if (whRes.data.length > 0) {
        setDispatchForm((prev) => ({ ...prev, warehouse: prev.warehouse || whRes.data[0].id }));
      }
    } catch (err) {
      console.error(err);
      showToast('خطا در بارگذاری کارتابل تخصیص', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAutoAllocate = async (reqId) => {
    try {
      await dispatchApi.allocateRequest(reqId);
      showToast('سهمیه اقلام امدادی با الگوریتم FEFO به صورت کامل تخصیص یافت.');
      loadData();
    } catch (err) {
      console.error(err);
      showToast('خطا در تخصیص سهمیه', 'error');
    }
  };

  const handleOpenDispatchModal = (req) => {
    setSelectedReq(req);
    setDispatchForm((prev) => ({
      ...prev,
      dispatch_number: `DSP-1405-0${Math.floor(100 + Math.random() * 900)}`,
    }));
    setIsDispatchModal(true);
  };

  const openEditReqModal = (req) => {
    setEditingReq(req);
    setReqEditForm({
      urgency: req.urgency || 'high',
      allocation_method: req.allocation_method || 'FEFO',
      status: req.status || 'pending',
      notes: req.notes || '',
    });
  };

  const handleUpdateReq = async (e) => {
    e.preventDefault();
    if (!editingReq) return;
    try {
      await dispatchApi.updateRequest(editingReq.id, reqEditForm);
      showToast(`درخواست «${editingReq.request_number}» ویرایش شد.`);
      setEditingReq(null);
      loadData();
    } catch (err) {
      console.error(err);
      showToast('خطا در ویرایش درخواست امدادی', 'error');
    }
  };

  const handleDeleteReq = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await dispatchApi.deleteRequest(deleteTarget.id);
      showToast(`درخواست «${deleteTarget.request_number}» حذف شد.`, 'info');
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      console.error(err);
      showToast('خطا در حذف درخواست امدادی', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleCreateDispatch = async (e) => {
    e.preventDefault();
    if (!selectedReq) return;
    try {
      const itemsPayload = (selectedReq.items || []).map((itm) => ({
        item_name_raw: itm.item_name_raw,
        sku_raw: itm.sku_raw,
        batch_number: 'BATCH-1404-FEFO',
        quantity: itm.allocated_quantity || itm.requested_quantity,
        uom: itm.uom,
        unit_price: 1500000,
      }));

      const payload = {
        ...dispatchForm,
        request: selectedReq.id,
        destination: selectedReq.destination,
        destination_name_raw: selectedReq.destination_name,
        status: 'in_transit',
        items: itemsPayload,
      };

      const res = await dispatchApi.createDispatch(payload);
      showToast(`حواله خروج و بارنامه حمل شماره ${res.data.dispatch_number} صادر شد و به ناوگان اعزام گردید.`);
      setIsDispatchModal(false);
      navigate('/dispatch-delivery-list');
    } catch (err) {
      console.error(err);
      showToast('خطا در صدور حواله خروج', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon="fa-boxes-packing"
        tone="rose"
        title="کارتابل درخواست‌ها و تخصیص هوشمند سهمیه (FEFO)"
        subtitle="بررسی کارتابل درخواست مناطق حادثه‌دیده، اولویت‌بندی بحران و رزرو قطعی موجودی"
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

      {/* Requests Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-bold">
              <tr>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">شماره درخواست</th>
                <th scope="col" className="py-3 px-4">منطقه و پایگاه مقصد</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">تاریخ ثبت</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">سطح فوریت</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">درخواستی</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">تخصیص‌یافته</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">روش</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">وضعیت</th>
                <th scope="col" className="py-3 px-4 text-center whitespace-nowrap">عملیات تخصیص و خروج</th>
              </tr>
            </thead>
            {loading ? (
              <TableSkeleton rows={5} cols={9} />
            ) : requests.length === 0 ? (
              <tbody>
                <tr>
                  <td colSpan={9}>
                    <EmptyState
                      icon="fa-boxes-packing"
                      title="درخواست امدادی فعالی در صف نیست"
                      description="برای شروع فرآیند تخصیص و اعزام، یک درخواست امدادی جدید ثبت کنید."
                    />
                  </td>
                </tr>
              </tbody>
            ) : (
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {requests.map((req) => (
                  <tr key={req.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition">
                    <td className="py-3 px-4 font-mono font-bold text-slate-800 dark:text-slate-200 whitespace-nowrap" dir="ltr">
                      {req.request_number}
                    </td>
                    <td className="py-3 px-4 min-w-[180px]">
                      <div className="font-bold text-slate-900 dark:text-white">{req.destination_name}</div>
                      <span className="text-[10px] text-slate-400">{req.destination_region || 'منطقه بحران'}</span>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-500 dark:text-slate-400 text-[11px] whitespace-nowrap" dir="ltr">
                      {req.request_date}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          req.urgency === 'critical'
                            ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/80 dark:text-rose-300'
                            : 'bg-amber-100 text-amber-700 dark:bg-amber-950/80 dark:text-amber-300'
                        }`}
                      >
                        {req.urgency === 'critical' ? 'سطح قرمز / بحرانی' : 'اولویت بالا'}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-black text-slate-900 dark:text-white whitespace-nowrap tabular-nums">
                      {(req.total_requested_items || 0).toLocaleString('fa-IR')} واحد
                    </td>
                    <td className="py-3 px-4 font-black text-emerald-600 dark:text-emerald-400 whitespace-nowrap tabular-nums">
                      {(req.total_allocated_items || 0).toLocaleString('fa-IR')} واحد
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-blue-600 dark:text-blue-400 text-[11px] whitespace-nowrap" dir="ltr">
                      {req.allocation_method || 'FEFO'}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black ${
                          req.status === 'allocated'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300'
                            : req.status === 'dispatched'
                            ? 'bg-blue-100 text-blue-700 dark:bg-blue-950/80 dark:text-blue-300'
                            : 'bg-amber-100 text-amber-700 dark:bg-amber-950/80 dark:text-amber-300'
                        }`}
                      >
                        {req.status === 'allocated'
                          ? 'تخصیص یافته'
                          : req.status === 'dispatched'
                          ? 'اعزام شده'
                          : 'در انتظار تخصیص'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-1.5">
                        {req.status === 'allocated' ? (
                          <button
                            type="button"
                            onClick={() => handleOpenDispatchModal(req)}
                            className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold transition inline-flex items-center gap-1.5 shadow-xs shadow-rose-600/20"
                          >
                            <i className="fa-solid fa-truck-fast text-[10px]" aria-hidden="true"></i>
                            <span>صدور حواله خروج</span>
                          </button>
                        ) : req.status === 'dispatched' ? (
                          <button
                            type="button"
                            onClick={() => navigate('/dispatch-delivery-list')}
                            className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-bold transition inline-flex items-center gap-1.5"
                          >
                            <i className="fa-solid fa-receipt text-[10px]" aria-hidden="true"></i>
                            <span>مشاهده بارنامه</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleAutoAllocate(req.id)}
                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition inline-flex items-center gap-1.5"
                          >
                            <i className="fa-solid fa-wand-magic-sparkles text-[10px]" aria-hidden="true"></i>
                            <span>تخصیص هوشمند FEFO</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEditReqModal(req)}
                          aria-label={`ویرایش درخواست ${req.request_number}`}
                          title="ویرایش درخواست"
                          className="w-8 h-8 inline-flex items-center justify-center text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition"
                        >
                          <i className="fa-solid fa-pen-to-square" aria-hidden="true"></i>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(req)}
                          aria-label={`حذف درخواست ${req.request_number}`}
                          title="حذف درخواست"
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

      {/* Dispatch Issuance Modal */}
      <Modal
        open={Boolean(isDispatchModal && selectedReq)}
        onClose={() => setIsDispatchModal(false)}
        title="صدور حواله خروج و اعزام ناوگان (Dispatch)"
        maxWidth="lg"
      >
        {selectedReq && (
          <form onSubmit={handleCreateDispatch} className="space-y-3.5 text-xs">
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-[11px] space-y-1.5">
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">مقصد اعزام:</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">{selectedReq.destination_name}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">سند درخواست مرجع:</span>
                <span dir="ltr" className="font-mono font-bold text-blue-600 dark:text-blue-400">{selectedReq.request_number}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">حجم تخصیص‌یافته:</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {selectedReq.total_allocated_items?.toLocaleString('fa-IR')} واحد قلم امدادی
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="dsp-no" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  شماره حواله خروج
                </label>
                <input
                  id="dsp-no"
                  type="text"
                  dir="ltr"
                  required
                  value={dispatchForm.dispatch_number}
                  onChange={(e) => setDispatchForm({ ...dispatchForm, dispatch_number: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-rose-500 font-mono font-bold text-left dark:text-slate-100"
                />
              </div>
              <div>
                <label htmlFor="dsp-wh" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  انبار مبدأ بارگیری
                </label>
                <select
                  id="dsp-wh"
                  value={dispatchForm.warehouse}
                  onChange={(e) => setDispatchForm({ ...dispatchForm, warehouse: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-rose-500 dark:text-slate-100"
                >
                  {warehouses.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="dsp-veh" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  نوع خودروی ناوگان
                </label>
                <input
                  id="dsp-veh"
                  type="text"
                  value={dispatchForm.vehicle_type}
                  onChange={(e) => setDispatchForm({ ...dispatchForm, vehicle_type: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-rose-500 font-bold dark:text-slate-100"
                />
              </div>
              <div>
                <label htmlFor="dsp-plate" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  شماره پلاک
                </label>
                <input
                  id="dsp-plate"
                  type="text"
                  value={dispatchForm.vehicle_plate}
                  onChange={(e) => setDispatchForm({ ...dispatchForm, vehicle_plate: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-rose-500 font-mono dark:text-slate-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="dsp-driver" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  نام راننده اعزامی
                </label>
                <input
                  id="dsp-driver"
                  type="text"
                  value={dispatchForm.driver_name}
                  onChange={(e) => setDispatchForm({ ...dispatchForm, driver_name: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-rose-500 dark:text-slate-100"
                />
              </div>
              <div>
                <label htmlFor="dsp-phone" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  شماره تماس راننده
                </label>
                <input
                  id="dsp-phone"
                  type="text"
                  dir="ltr"
                  value={dispatchForm.driver_phone}
                  onChange={(e) => setDispatchForm({ ...dispatchForm, driver_phone: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-rose-500 font-mono text-left dark:text-slate-100"
                />
              </div>
            </div>

            <div>
              <label htmlFor="dsp-receiver" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                تحویل‌گیرنده در مقصد
              </label>
              <input
                id="dsp-receiver"
                type="text"
                value={dispatchForm.receiver_name}
                onChange={(e) => setDispatchForm({ ...dispatchForm, receiver_name: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-rose-500 dark:text-slate-100"
              />
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsDispatchModal(false)}
                className="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold transition"
              >
                انصراف
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold flex items-center gap-1.5 transition"
              >
                <i className="fa-solid fa-truck-fast" aria-hidden="true"></i>
                <span>تایید و صدور حواله اعزام</span>
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Edit Request Modal */}
      <Modal
        open={Boolean(editingReq)}
        onClose={() => setEditingReq(null)}
        title={editingReq ? `ویرایش درخواست «${editingReq.request_number}»` : ''}
        maxWidth="md"
      >
        <form onSubmit={handleUpdateReq} className="space-y-3.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="req-edit-urgency" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                سطح فوریت
              </label>
              <select
                id="req-edit-urgency"
                value={reqEditForm.urgency}
                onChange={(e) => setReqEditForm({ ...reqEditForm, urgency: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-rose-500 font-bold dark:text-slate-100"
              >
                <option value="critical">بحرانی</option>
                <option value="high">فوری</option>
                <option value="medium">معمول</option>
                <option value="low">کم‌اهمیت</option>
              </select>
            </div>
            <div>
              <label htmlFor="req-edit-method" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                روش تخصیص
              </label>
              <select
                id="req-edit-method"
                value={reqEditForm.allocation_method}
                onChange={(e) => setReqEditForm({ ...reqEditForm, allocation_method: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-rose-500 font-bold dark:text-slate-100"
              >
                <option value="FEFO">FEFO</option>
                <option value="FIFO">FIFO</option>
                <option value="Manual">Manual</option>
              </select>
            </div>
            <div>
              <label htmlFor="req-edit-status" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                وضعیت
              </label>
              <select
                id="req-edit-status"
                value={reqEditForm.status}
                onChange={(e) => setReqEditForm({ ...reqEditForm, status: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-rose-500 font-bold dark:text-slate-100"
              >
                <option value="pending">در انتظار تخصیص</option>
                <option value="allocated">تخصیص یافته</option>
                <option value="picking">در حال جمع‌آوری</option>
                <option value="dispatched">اعزام شده</option>
                <option value="rejected">لغو / رد شده</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="req-edit-notes" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              یادداشت و توضیحات
            </label>
            <textarea
              id="req-edit-notes"
              rows={2}
              value={reqEditForm.notes}
              onChange={(e) => setReqEditForm({ ...reqEditForm, notes: e.target.value })}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-rose-500 dark:text-slate-100"
            />
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingReq(null)}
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
        onConfirm={handleDeleteReq}
        loading={deleting}
        title="حذف درخواست امدادی"
        message={
          deleteTarget
            ? `آیا از حذف درخواست شماره «${deleteTarget.request_number}» اطمینان دارید؟`
            : ''
        }
      />
    </div>
  );
};

export default DispatchAllocationPage;
