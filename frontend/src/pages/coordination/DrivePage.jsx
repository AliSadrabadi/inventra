import React, { useState, useEffect } from 'react';
import { useApp } from '../../contexts/AppContext';
import { driveTasksApi } from '../../api/client';
import {
  FolderTree,
  FileWarning,
  ShieldCheck,
  Search,
  Download,
  Upload,
  Eye,
  Edit2,
  Lock,
  Unlock,
  Trash2,
  FileText,
} from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Modal from '../../components/ui/Modal';
import ConfirmModal from '../../components/ui/ConfirmModal';
import EmptyState from '../../components/ui/EmptyState';
import { TableSkeleton } from '../../components/ui/TableSkeleton';

const sampleDocs = [
  {
    id: 1,
    doc_code: 'DOC-1405-01',
    title: 'رسید و بارنامه ورود محموله چادر اهدایی ترکیه',
    doc_type: 'رسید و بارنامه ورود',
    ref_document: 'REC-1405-01',
    warehouse: 'انبار ۱',
    binder_code: 'BND-IN-101',
    uploaded_by: 'مسعود دهقان',
    status: 'تکمیل‌شده',
    filename: 'turkey_tents_waybill.pdf',
    filesize: '1.8 MB',
    created_at: '2026-11-20T10:00:00Z',
  },
  {
    id: 2,
    doc_code: 'DOC-1405-02',
    title: 'گواهی سلامت و آنالیز آزمایشگاهی سرم سدیم کلراید',
    doc_type: 'گواهی سلامت و انقضا',
    ref_document: 'QC-1405-01',
    warehouse: 'انبار ۱',
    binder_code: 'BND-MED-44',
    uploaded_by: 'دکتر سارا امینی',
    status: 'قفل ممیزی',
    filename: 'saline_lab_cert.pdf',
    filesize: '2.4 MB',
    created_at: '2026-11-21T12:00:00Z',
  },
  {
    id: 3,
    doc_code: 'DOC-1405-03',
    title: 'بارنامه امضاشده تحویل کاروان امدادی زلزله خوی',
    doc_type: 'بارنامه تحویل مقصد',
    ref_document: 'DSP-1405-01',
    warehouse: 'انبار ۲',
    binder_code: 'BND-OUT-210',
    uploaded_by: 'مسعود دهقان',
    status: 'در انتظار پیوست',
    filename: '',
    filesize: '',
    created_at: '2026-11-22T08:30:00Z',
  },
];

const CATEGORY_TO_DOC_TYPE = {
  waybill: 'رسید و بارنامه ورود',
  contract: 'سند خرید و تنخواه',
  certificate: 'گواهی سلامت و انقضا',
  minutes: 'صورت‌جلسه مغایرت و اسقاط',
  other: 'بخشنامه و دستورالعمل',
};

const DOC_TYPE_TO_CATEGORY = {
  'رسید و بارنامه ورود': 'waybill',
  'بارنامه تحویل مقصد': 'waybill',
  'گواهی سلامت و انقضا': 'certificate',
  'صورت‌جلسه مغایرت و اسقاط': 'minutes',
  'سند خرید و تنخواه': 'contract',
  'بخشنامه و دستورالعمل': 'other',
};

const normalizeDoc = (d) => ({
  ...d,
  doc_code: d.doc_code || `DOC-${d.id}`,
  doc_type: d.doc_type || CATEGORY_TO_DOC_TYPE[d.category] || 'رسید و بارنامه ورود',
  ref_document: d.ref_document ?? d.reference_doc ?? '',
  warehouse: d.warehouse || 'انبار ۱',
  binder_code: d.binder_code || `BND-${d.id || 101}`,
  filename: d.filename || d.file_url || '',
  filesize: d.filesize || d.file_size || '',
  status: d.status || (d.file_url || d.filename ? 'تکمیل‌شده' : 'در انتظار پیوست'),
});

export default function DrivePage() {
  const { activeRole, showToast } = useApp();
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [whFilter, setWhFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [formData, setFormData] = useState({
    doc_type: 'رسید و بارنامه ورود',
    title: '',
    ref_document: '',
    warehouse: 'انبار ۱',
    binder_code: 'BND-IN-101',
    filename: '',
    filesize: '',
    notes: '',
  });

  const loadDocuments = async () => {
    setLoading(true);
    try {
      const res = await driveTasksApi.getArchive();
      const data = res.data?.results || res.data;
      if (Array.isArray(data) && data.length > 0) {
        setDocuments(data.map(normalizeDoc));
      } else {
        setDocuments(sampleDocs);
      }
    } catch {
      setDocuments(sampleDocs);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDocuments();
  }, []);

  const handleSaveDoc = async (e) => {
    e.preventDefault();
    if (!formData.title || !formData.binder_code) {
      showToast('لطفاً عنوان مدرک و کد زونکن را تکمیل کنید', 'error');
      return;
    }

    const uploadedBy = activeRole === 'manager' ? 'دکتر سارا امینی' : 'مسعود دهقان';
    const payload = {
      ...formData,
      status: formData.filename ? 'تکمیل‌شده' : 'در انتظار پیوست',
      uploaded_by: uploadedBy,
      created_at: editingDoc?.created_at || new Date().toISOString(),
    };

    try {
      const backendPayload = {
        title: formData.title,
        category: DOC_TYPE_TO_CATEGORY[formData.doc_type] || 'other',
        file_type: formData.filename?.split('.').pop()?.toUpperCase() || 'PDF',
        file_size: formData.filesize || '۱.۲ MB',
        file_url: formData.filename || '',
        reference_doc: formData.ref_document || '',
        uploaded_by: uploadedBy,
        upload_date: new Date().toLocaleDateString('fa-IR'),
      };

      if (editingDoc) {
        try {
          await driveTasksApi.updateArchive(editingDoc.id, backendPayload);
        } catch {
          // Local fallback if sample item
        }
        setDocuments((prev) => prev.map((d) => (d.id === editingDoc.id ? { ...d, ...payload } : d)));
        showToast('مدرک بایگانی با موفقیت به‌روزرسانی شد.');
      } else {
        try {
          const res = await driveTasksApi.createArchive(backendPayload);
          setDocuments((prev) => [{ ...payload, ...normalizeDoc(res.data) }, ...prev]);
        } catch {
          const localDoc = {
            ...payload,
            id: Date.now(),
            doc_code: `DOC-${Math.floor(1000 + Math.random() * 9000)}`,
          };
          setDocuments((prev) => [localDoc, ...prev]);
        }
        showToast('سند جدید در بایگانی امدادی ثبت گردید.');
      }
      closeModal();
    } catch {
      showToast('خطا در ذخیره مدرک', 'error');
    }
  };

  const handleToggleLock = (doc) => {
    const newStatus = doc.status === 'قفل ممیزی' ? 'تکمیل‌شده' : 'قفل ممیزی';
    setDocuments((prev) => prev.map((d) => (d.id === doc.id ? { ...d, status: newStatus } : d)));
    showToast(`وضعیت سند به «${newStatus}» تغییر یافت.`, 'info');
  };

  const handleConfirmDeleteDoc = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await driveTasksApi.deleteArchive(deleteTarget.id);
    } catch {
      // Local fallback if sample item
    } finally {
      setDocuments((prev) => prev.filter((d) => d.id !== deleteTarget.id));
      setDeleteTarget(null);
      setDeleting(false);
      showToast('سند از بایگانی حذف گردید.', 'info');
    }
  };

  // Calculate KPIs
  const totalDocs = documents.length;
  const incompleteDocs = documents.filter((d) => d.status === 'در انتظار پیوست').length;
  const lockedDocs = documents.filter((d) => d.status === 'قفل ممیزی').length;

  // Filter documents
  const q = searchQuery.toLowerCase();
  const filteredDocs = documents.filter((d) => {
    const matchesSearch =
      (d.title || '').toLowerCase().includes(q) ||
      (d.doc_code || '').toLowerCase().includes(q) ||
      (d.binder_code || '').toLowerCase().includes(q) ||
      (d.ref_document || '').toLowerCase().includes(q);
    const matchesType = typeFilter === 'all' || d.doc_type === typeFilter;
    const matchesWh = whFilter === 'all' || d.warehouse === whFilter;
    const matchesStatus = statusFilter === 'all' || d.status === statusFilter;
    return matchesSearch && matchesType && matchesWh && matchesStatus;
  });

  const exportToCSV = () => {
    const headers = ['کد سند', 'عنوان مدرک', 'نوع مدرک', 'سند مرجع', 'انبار', 'زونکن فیزیکی', 'وضعیت', 'کاربر'];
    const rows = filteredDocs.map((d) => [
      d.doc_code || d.id,
      d.title,
      d.doc_type,
      d.ref_document || '-',
      d.warehouse || '-',
      d.binder_code,
      d.status,
      d.uploaded_by || '-',
    ]);
    const csvContent =
      '\uFEFF' + [headers.join(','), ...rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Inventra_Archive_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const openModal = (doc = null) => {
    if (doc) {
      setEditingDoc(doc);
      setFormData({
        doc_type: doc.doc_type || 'رسید و بارنامه ورود',
        title: doc.title || '',
        ref_document: doc.ref_document || '',
        warehouse: doc.warehouse || 'انبار ۱',
        binder_code: doc.binder_code || '',
        filename: doc.filename || '',
        filesize: doc.filesize || '',
        notes: doc.notes || '',
      });
    } else {
      setEditingDoc(null);
      setFormData({
        doc_type: 'رسید و بارنامه ورود',
        title: '',
        ref_document: 'REC-1405-01',
        warehouse: 'انبار ۱',
        binder_code: `BND-${Math.floor(100 + Math.random() * 900)}`,
        filename: '',
        filesize: '',
        notes: '',
      });
    }
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingDoc(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon="fa-folder-open"
        tone="amber"
        title="بایگانی اسناد و مستندات امدادی"
        badge="مرکز مستندات زنجیره تأمین"
        subtitle="بایگانی یکپارچه تصاویر رسیدها، بارنامه‌های امضاشده مقصد، گواهی سلامت کالا، صورت‌جلسه‌های مغایرت و کد زونکن آرشیو فیزیکی بحران"
        actions={
          <>
            <button
              type="button"
              onClick={exportToCSV}
              className="px-3.5 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-2xs whitespace-nowrap"
            >
              <Download className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <span>خروجی اکسل</span>
            </button>
            <button
              type="button"
              onClick={() => openModal(null)}
              className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold shadow-xs transition flex items-center gap-1.5 whitespace-nowrap"
            >
              <Upload className="w-4 h-4" aria-hidden="true" />
              <span>ثبت و پیوست مدرک جدید</span>
            </button>
          </>
        }
      />

      {/* 3 KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-4 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-slate-500 dark:text-slate-400 font-bold block">کل مستندات ثبت‌شده</span>
            <strong className="text-xl font-black text-slate-900 dark:text-white font-stat mt-1 block tabular-nums">
              {totalDocs.toLocaleString('fa-IR')} سند
            </strong>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/70 text-blue-600 dark:text-blue-400 flex items-center justify-center">
            <FolderTree className="w-5 h-5" aria-hidden="true" />
          </div>
        </div>

        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === 'در انتظار پیوست' ? 'all' : 'در انتظار پیوست')}
          aria-pressed={statusFilter === 'در انتظار پیوست'}
          title="کلیک برای فیلتر پرونده‌های ناقص"
          className={`text-right rounded-2xl border p-4 shadow-xs flex items-center justify-between transition ${
            statusFilter === 'در انتظار پیوست'
              ? 'bg-rose-100/80 dark:bg-rose-950/50 border-rose-400 dark:border-rose-600 ring-2 ring-rose-500/20'
              : 'bg-rose-50/70 dark:bg-rose-950/25 border-rose-200 dark:border-rose-800/70 hover:border-rose-400'
          }`}
        >
          <div>
            <span className="text-rose-700 dark:text-rose-300 font-bold block">پرونده‌های ناقص (در انتظار پیوست)</span>
            <strong className="text-xl font-black text-rose-600 dark:text-rose-400 font-stat mt-1 block tabular-nums">
              {incompleteDocs.toLocaleString('fa-IR')} پرونده
            </strong>
          </div>
          <div className="w-10 h-10 rounded-xl bg-rose-100 dark:bg-rose-900/60 text-rose-600 dark:text-rose-400 flex items-center justify-center">
            <FileWarning className="w-5 h-5" aria-hidden="true" />
          </div>
        </button>

        <div className="bg-emerald-50/60 dark:bg-emerald-950/25 rounded-2xl border border-emerald-200 dark:border-emerald-800/70 p-4 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-emerald-700 dark:text-emerald-300 font-bold block">اسناد تأییدشده و قفل ممیزی</span>
            <strong className="text-xl font-black text-emerald-700 dark:text-emerald-400 font-stat mt-1 block tabular-nums">
              {lockedDocs.toLocaleString('fa-IR')} سند
            </strong>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-900/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" aria-hidden="true" />
          </div>
        </div>
      </div>

      {/* Filter Bar & Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden text-xs">
        <div className="p-4 bg-slate-50/60 dark:bg-slate-800/40 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px] sm:max-w-xs">
            <input
              type="text"
              aria-label="جستجوی عنوان، کد سند مرجع یا زونکن"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="جستجوی عنوان، کد سند مرجع یا زونکن..."
              className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:border-amber-500 rounded-xl pr-8 pl-3 py-2 outline-none text-xs dark:text-slate-100"
            />
            <Search className="w-4 h-4 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
          </div>

          <select
            aria-label="فیلتر نوع مدرک"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:border-amber-500 rounded-xl px-3 py-2 outline-none font-bold dark:text-slate-100"
          >
            <option value="all">همه انواع مدارک</option>
            <option value="رسید و بارنامه ورود">رسید و بارنامه ورود</option>
            <option value="بارنامه تحویل مقصد">بارنامه تحویل مقصد</option>
            <option value="گواهی سلامت و انقضا">گواهی سلامت و انقضا</option>
            <option value="صورت‌جلسه مغایرت و اسقاط">صورت‌جلسه مغایرت و اسقاط</option>
            <option value="سند خرید و تنخواه">سند خرید و تنخواه</option>
            <option value="بخشنامه و دستورالعمل">بخشنامه و دستورالعمل</option>
          </select>

          <select
            aria-label="فیلتر انبار"
            value={whFilter}
            onChange={(e) => setWhFilter(e.target.value)}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:border-amber-500 rounded-xl px-3 py-2 outline-none font-bold dark:text-slate-100"
          >
            <option value="all">همه انبارها</option>
            <option value="انبار ۱">انبار ۱</option>
            <option value="انبار ۲">انبار ۲</option>
            <option value="همه انبارها">سراسری (همه انبارها)</option>
          </select>

          <select
            aria-label="فیلتر وضعیت"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:border-amber-500 rounded-xl px-3 py-2 outline-none font-bold dark:text-slate-100"
          >
            <option value="all">همه وضعیت‌ها</option>
            <option value="در انتظار پیوست">در انتظار پیوست (ناقص)</option>
            <option value="تکمیل‌شده">تکمیل‌شده</option>
            <option value="قفل ممیزی">قفل شده</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-50/80 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th scope="col" className="p-3.5 font-bold">کد و عنوان سند</th>
                <th scope="col" className="p-3.5 font-bold text-center whitespace-nowrap">نوع مدرک</th>
                <th scope="col" className="p-3.5 font-bold text-center whitespace-nowrap">سند مرجع متصل</th>
                <th scope="col" className="p-3.5 font-bold text-center whitespace-nowrap">زونکن و انبار</th>
                <th scope="col" className="p-3.5 font-bold whitespace-nowrap">بارگذار و زمان</th>
                <th scope="col" className="p-3.5 font-bold text-center whitespace-nowrap">وضعیت اعتبارسنجی</th>
                <th scope="col" className="p-3.5 font-bold text-center whitespace-nowrap">عملیات</th>
              </tr>
            </thead>
            {loading ? (
              <TableSkeleton rows={4} cols={7} />
            ) : filteredDocs.length === 0 ? (
              <tbody>
                <tr>
                  <td colSpan={7}>
                    <EmptyState
                      icon="fa-folder-open"
                      title="هیچ سندی با معیارهای انتخابی یافت نشد"
                      description="فیلترها را تغییر دهید یا مدرک جدیدی در بایگانی ثبت کنید."
                    />
                  </td>
                </tr>
              </tbody>
            ) : (
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                {filteredDocs.map((doc) => {
                  const isLocked = doc.status === 'قفل ممیزی';
                  const isIncomplete = doc.status === 'در انتظار پیوست';
                  return (
                    <tr key={doc.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition">
                      <td className="p-3.5 min-w-[220px]">
                        <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                          <FileText className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
                          <span>{doc.title}</span>
                        </div>
                        <div dir="ltr" className="text-[10px] text-slate-400 font-mono mt-0.5 text-right">
                          {doc.doc_code || `DOC-${doc.id}`}
                        </div>
                      </td>
                      <td className="p-3.5 text-center whitespace-nowrap">
                        <span className="inline-block px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                          {doc.doc_type}
                        </span>
                      </td>
                      <td className="p-3.5 text-center font-mono font-bold text-blue-600 dark:text-blue-400 whitespace-nowrap" dir="ltr">
                        {doc.ref_document || '-'}
                      </td>
                      <td className="p-3.5 text-center whitespace-nowrap">
                        <span dir="ltr" className="font-mono font-bold text-slate-800 dark:text-slate-200">
                          {doc.binder_code}
                        </span>
                        <div className="text-[10px] text-slate-400">{doc.warehouse}</div>
                      </td>
                      <td className="p-3.5 whitespace-nowrap">
                        <div className="text-slate-800 dark:text-slate-200 font-bold">{doc.uploaded_by || 'سیستم'}</div>
                        <div className="text-[10px] text-slate-400 font-mono tabular-nums">
                          {doc.created_at
                            ? new Date(doc.created_at).toLocaleDateString('fa-IR')
                            : doc.upload_date || '۱۴۰۵/۰۲/۱۶'}
                        </div>
                      </td>
                      <td className="p-3.5 text-center whitespace-nowrap">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            isLocked
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300'
                              : isIncomplete
                              ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300'
                              : 'bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300'
                          }`}
                        >
                          {doc.status}
                        </span>
                      </td>
                      <td className="p-3.5 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              showToast(`پیش‌نمایش سند: ${doc.title} (${doc.filename || 'فایل شبیه‌سازی‌شده'})`, 'info')
                            }
                            aria-label={`مشاهده و دانلود ${doc.title}`}
                            title="مشاهده و دانلود"
                            className="p-1.5 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                          >
                            <Eye className="w-4 h-4" aria-hidden="true" />
                          </button>
                          {!isLocked && (
                            <button
                              type="button"
                              onClick={() => openModal(doc)}
                              aria-label={`ویرایش ${doc.title}`}
                              title="ویرایش مدرک"
                              className="p-1.5 text-slate-400 hover:text-amber-600 dark:hover:text-amber-400 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                            >
                              <Edit2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleToggleLock(doc)}
                            aria-label={isLocked ? `باز کردن قفل ${doc.title}` : `قفل ممیزی ${doc.title}`}
                            title={isLocked ? 'باز کردن قفل ممیزی' : 'قفل کردن ممیزی'}
                            className={`p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition ${
                              isLocked ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 hover:text-amber-600'
                            }`}
                          >
                            {isLocked ? <Lock className="w-4 h-4" aria-hidden="true" /> : <Unlock className="w-4 h-4" aria-hidden="true" />}
                          </button>
                          {!isLocked && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(doc)}
                              aria-label={`حذف ${doc.title}`}
                              title="حذف سند"
                              className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          )}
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

      {/* Modal: archive-upload-modal */}
      <Modal
        open={isModalOpen}
        onClose={closeModal}
        title={editingDoc ? 'ویرایش مدرک بایگانی' : 'ثبت و پیوست مدرک در بایگانی امدادی'}
        maxWidth="xl"
      >
        <form onSubmit={handleSaveDoc} className="space-y-3.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="drv-type" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                نوع مدرک <span className="text-rose-500">*</span>
              </label>
              <select
                id="drv-type"
                value={formData.doc_type}
                onChange={(e) => setFormData({ ...formData, doc_type: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 font-bold outline-none focus:border-amber-500 dark:text-slate-100"
              >
                <option value="رسید و بارنامه ورود">رسید و بارنامه ورود</option>
                <option value="بارنامه تحویل مقصد">بارنامه تحویل مقصد</option>
                <option value="گواهی سلامت و انقضا">گواهی سلامت و انقضا</option>
                <option value="صورت‌جلسه مغایرت و اسقاط">صورت‌جلسه مغایرت و اسقاط</option>
                <option value="سند خرید و تنخواه">سند خرید و تنخواه</option>
                <option value="بخشنامه و دستورالعمل">بخشنامه و دستورالعمل</option>
              </select>
            </div>
            <div>
              <label htmlFor="drv-ref" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                سند / پرونده مرجع متصل
              </label>
              <input
                id="drv-ref"
                type="text"
                dir="ltr"
                value={formData.ref_document}
                onChange={(e) => setFormData({ ...formData, ref_document: e.target.value })}
                placeholder="REC-1405-01"
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 font-bold outline-none focus:border-amber-500 font-mono text-left dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label htmlFor="drv-title" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              عنوان مدرک <span className="text-rose-500">*</span>
            </label>
            <input
              id="drv-title"
              type="text"
              required
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="مثلاً: تصویر بارنامه امضاشده تحویل چابهار"
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 font-bold outline-none focus:border-amber-500 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="drv-wh" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                انبار مرتبط
              </label>
              <select
                id="drv-wh"
                value={formData.warehouse}
                onChange={(e) => setFormData({ ...formData, warehouse: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 font-bold outline-none focus:border-amber-500 dark:text-slate-100"
              >
                <option value="انبار ۱">انبار ۱</option>
                <option value="انبار ۲">انبار ۲</option>
                <option value="همه انبارها">همه انبارها</option>
              </select>
            </div>
            <div>
              <label htmlFor="drv-binder" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                کد زونکن / قفسه فیزیکی <span className="text-rose-500">*</span>
              </label>
              <input
                id="drv-binder"
                type="text"
                required
                dir="ltr"
                value={formData.binder_code}
                onChange={(e) => setFormData({ ...formData, binder_code: e.target.value })}
                placeholder="BND-OUT-210"
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 font-mono text-center outline-none focus:border-amber-500 font-bold dark:text-slate-100"
              />
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-dashed border-slate-300 dark:border-slate-700 space-y-2.5">
            <label htmlFor="drv-file" className="block font-bold text-slate-700 dark:text-slate-300">
              انتخاب فایل اسکن یا مستند الکترونیکی (در نبود فایل، به عنوان «در انتظار پیوست» ثبت می‌شود)
            </label>
            <input
              id="drv-file"
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,.xlsx"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  setFormData({
                    ...formData,
                    filename: file.name,
                    filesize: `${(file.size / (1024 * 1024)).toFixed(2)} MB`,
                  });
                }
              }}
              className="w-full text-[11px] text-slate-500 file:ml-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-amber-100 dark:file:bg-amber-950 file:text-amber-800 dark:file:text-amber-300 file:font-bold"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                dir="ltr"
                aria-label="نام فایل پیوست"
                value={formData.filename}
                onChange={(e) => setFormData({ ...formData, filename: e.target.value })}
                placeholder="scan_990.pdf"
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-2 font-mono text-[11px] text-left outline-none dark:text-slate-100"
              />
              <input
                type="text"
                aria-label="حجم فایل"
                value={formData.filesize}
                onChange={(e) => setFormData({ ...formData, filesize: e.target.value })}
                placeholder="حجم (مثلاً ۱.۴ مگابایت)"
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-[11px] outline-none dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label htmlFor="drv-notes" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              توضیحات یا یادداشت نسخه
            </label>
            <textarea
              id="drv-notes"
              rows={2}
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="شرح تغییرات نسخه جدید یا وضعیت اصل مدرک کاغذی..."
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 outline-none focus:border-amber-500 font-medium dark:text-slate-100"
            ></textarea>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={closeModal}
              className="px-4 py-2 rounded-xl font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-bold shadow-xs transition"
            >
              {editingDoc ? 'ذخیره تغییرات مدرک' : 'ثبت مدرک در بایگانی'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDeleteDoc}
        loading={deleting}
        title="حذف سند از بایگانی"
        message={
          deleteTarget
            ? `آیا از حذف سند «${deleteTarget.title}» از بایگانی دیجیتال اطمینان دارید؟`
            : ''
        }
      />
    </div>
  );
}
