import React, { useState, useEffect } from 'react';
import { quarantineApi } from '../../api/client';
import { useApp } from '../../contexts/AppContext';
import PageHeader from '../../components/ui/PageHeader';
import Modal from '../../components/ui/Modal';
import ConfirmModal from '../../components/ui/ConfirmModal';
import EmptyState from '../../components/ui/EmptyState';
import { TableSkeleton } from '../../components/ui/TableSkeleton';

const STATUS_BADGES = {
  conditional_release: {
    label: 'ترخیص مشروط',
    cls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300',
  },
  returned_to_vendor: {
    label: 'مرجوعی به تأمین‌کننده',
    cls: 'bg-blue-100 text-blue-700 dark:bg-blue-950/80 dark:text-blue-300',
  },
  scrapped: {
    label: 'مردود و اسقاط',
    cls: 'bg-rose-100 text-rose-700 dark:bg-rose-950/80 dark:text-rose-300',
  },
  testing: {
    label: 'تحت آزمایش فنی',
    cls: 'bg-amber-100 text-amber-700 dark:bg-amber-950/80 dark:text-amber-300',
  },
};

const QuarantineView = ({ source, title, subtitle }) => {
  const { showToast } = useApp();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [isDecisionModal, setIsDecisionModal] = useState(false);
  const [decision, setDecision] = useState('conditional_release');
  const [decisionNotes, setDecisionNotes] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await quarantineApi.getRecords(source);
      setRecords(res.data);
    } catch (err) {
      console.error(err);
      showToast('خطا در بارگذاری اطلاعات قرنطینه', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [source]);

  const openDecisionModal = (rec) => {
    setSelectedRecord(rec);
    setDecision(rec.status && STATUS_BADGES[rec.status] ? rec.status : 'conditional_release');
    setDecisionNotes(rec.final_decision || '');
    setIsDecisionModal(true);
  };

  const handleApplyDecision = async (e) => {
    e.preventDefault();
    if (!selectedRecord) return;
    try {
      await quarantineApi.updateRecord(selectedRecord.id, {
        status: decision,
        final_decision: decisionNotes,
        decision_date: '1405/02/16',
      });
      showToast(`تصمیم کارشناسی برای پرونده قرنطینه ${selectedRecord.qc_number} با موفقیت ثبت شد.`);
      setIsDecisionModal(false);
      setDecisionNotes('');
      loadData();
    } catch (err) {
      console.error(err);
      showToast('خطا در ثبت تصمیم کمیته', 'error');
    }
  };

  const handleDeleteRecord = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await quarantineApi.deleteRecord(deleteTarget.id);
      showToast(`پرونده قرنطینه «${deleteTarget.qc_number}» حذف شد.`, 'info');
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      console.error(err);
      showToast('خطا در حذف پرونده قرنطینه', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon="fa-shield-halved"
        tone="orange"
        title={title}
        subtitle={subtitle}
        actions={
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
            تعداد پرونده‌های فعال:{' '}
            <span className="font-stat text-orange-600 dark:text-orange-400 font-black tabular-nums">
              {records.length.toLocaleString('fa-IR')}
            </span>
          </span>
        }
      />

      {/* Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-bold">
              <tr>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">شماره پرونده QC</th>
                <th scope="col" className="py-3 px-4">شرح قلم کالا</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">شماره بچ / لات</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">تعداد تحت نظر</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">محل نگهداری</th>
                <th scope="col" className="py-3 px-4">علت انتقال به قرنطینه</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">کارشناس مسئول</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">وضعیت پرونده</th>
                <th scope="col" className="py-3 px-4 text-center whitespace-nowrap">تصمیم فنی</th>
              </tr>
            </thead>
            {loading ? (
              <TableSkeleton rows={5} cols={9} />
            ) : records.length === 0 ? (
              <tbody>
                <tr>
                  <td colSpan={9}>
                    <EmptyState
                      icon="fa-shield-halved"
                      title="پرونده قرنطینه‌ای در این بخش ثبت نشده است"
                      description="در حال حاضر هیچ کالای نامنطبق یا مشکوکی در این کارتابل قرار ندارد."
                    />
                  </td>
                </tr>
              </tbody>
            ) : (
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {records.map((rec) => {
                  const statusInfo = STATUS_BADGES[rec.status] || STATUS_BADGES.testing;
                  return (
                    <tr key={rec.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition">
                      <td className="py-3 px-4 font-mono font-bold text-orange-600 dark:text-orange-400 whitespace-nowrap" dir="ltr">
                        {rec.qc_number}
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-900 dark:text-white min-w-[160px]">
                        {rec.item_name}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-500 dark:text-slate-400 text-[11px] whitespace-nowrap" dir="ltr">
                        {rec.batch_number}
                      </td>
                      <td className="py-3 px-4 font-black text-slate-900 dark:text-white whitespace-nowrap tabular-nums">
                        {rec.quantity?.toLocaleString('fa-IR')} {rec.uom}
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {rec.location_label}
                      </td>
                      <td className="py-3 px-4 text-slate-500 dark:text-slate-400 max-w-xs">{rec.reason}</td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {rec.assigned_expert}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${statusInfo.cls}`}>
                          {statusInfo.label}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <div className="inline-flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => openDecisionModal(rec)}
                            className="px-2.5 py-1.5 bg-orange-600 hover:bg-orange-700 text-white rounded-lg text-xs font-bold transition inline-flex items-center gap-1.5"
                          >
                            <i className="fa-solid fa-gavel text-[10px]" aria-hidden="true"></i>
                            <span>ثبت / ویرایش رأی</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(rec)}
                            aria-label={`حذف پرونده ${rec.qc_number}`}
                            title="حذف پرونده قرنطینه"
                            className="w-8 h-8 inline-flex items-center justify-center text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition"
                          >
                            <i className="fa-solid fa-trash-can" aria-hidden="true"></i>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            )}
          </table>
        </div>
      </div>

      {/* Decision Modal */}
      <Modal
        open={Boolean(isDecisionModal && selectedRecord)}
        onClose={() => setIsDecisionModal(false)}
        title={selectedRecord ? `ثبت رأی کمیته کنترل کیفیت (${selectedRecord.qc_number})` : ''}
        maxWidth="md"
      >
        {selectedRecord && (
          <form onSubmit={handleApplyDecision} className="space-y-3.5 text-xs">
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-1">
              <div className="font-bold text-slate-800 dark:text-white">{selectedRecord.item_name}</div>
              <div className="text-slate-500 dark:text-slate-300">
                بچ: <span dir="ltr" className="font-mono">{selectedRecord.batch_number}</span> | تعداد:{' '}
                {selectedRecord.quantity?.toLocaleString('fa-IR')} {selectedRecord.uom}
              </div>
              <div className="text-slate-400 text-[11px]">علت: {selectedRecord.reason}</div>
            </div>

            <div>
              <label htmlFor="qc-decision" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                تصمیم نهایی کمیته کنترل کیفیت
              </label>
              <select
                id="qc-decision"
                value={decision}
                onChange={(e) => setDecision(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-orange-500 font-bold dark:text-slate-100"
              >
                <option value="conditional_release">ترخیص مشروط و انتقال به انبار اصلی</option>
                <option value="returned_to_vendor">مرجوعی رسمی به شرکت تأمین‌کننده</option>
                <option value="scrapped">مردود، اسقاط و امحاء بهداشتی</option>
                <option value="testing">ادامه آزمایشات تخصصی آزمایشگاهی</option>
              </select>
            </div>

            <div>
              <label htmlFor="qc-notes" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                شرح و صورت‌جلسه کارشناسی
              </label>
              <textarea
                id="qc-notes"
                rows={3}
                required
                placeholder="مستندات آزمایش، تاییدیه سلامت یا صورت‌جلسه امحاء..."
                value={decisionNotes}
                onChange={(e) => setDecisionNotes(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-orange-500 dark:text-slate-100"
              ></textarea>
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsDecisionModal(false)}
                className="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold transition"
              >
                انصراف
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-xl font-bold transition"
              >
                تأیید و اعمال رأی
              </button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteRecord}
        loading={deleting}
        title="حذف پرونده قرنطینه"
        message={
          deleteTarget
            ? `آیا از حذف پرونده قرنطینه «${deleteTarget.qc_number}» (${deleteTarget.item_name}) اطمینان دارید؟`
            : ''
        }
      />
    </div>
  );
};

export default QuarantineView;
