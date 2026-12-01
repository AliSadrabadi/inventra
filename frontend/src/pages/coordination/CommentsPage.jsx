import React, { useState, useEffect } from 'react';
import { useApp } from '../../contexts/AppContext';
import { driveTasksApi } from '../../api/client';
import { MessageSquare, Send, Pin, Search, User, Edit2, Trash2 } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Modal from '../../components/ui/Modal';
import ConfirmModal from '../../components/ui/ConfirmModal';
import EmptyState from '../../components/ui/EmptyState';
import { CardGridSkeleton } from '../../components/ui/TableSkeleton';

const sampleComments = [
  {
    id: 1,
    title: 'اعزام و خروج',
    topic: 'اعزام و خروج',
    urgency: 'اضطراری',
    is_pinned: true,
    author_name: 'دکتر سارا امینی',
    author_role: 'manager',
    text: 'دستور اعزام کاروان امدادی به خوی صادر گردید. کلیه اقلام گروه دارویی و چادرهای امدادی با اولویت اول FEFO تخصیص یابد. اپراتورهای کشیک تا ساعت ۲۲ در حالت آماده‌باش خواهند بود.',
    created_at: '2026-11-28T14:30:00Z',
  },
  {
    id: 2,
    title: 'تحویل ورودی',
    topic: 'تحویل ورودی',
    urgency: 'فوری',
    is_pinned: false,
    author_name: 'مسعود دهقان',
    author_role: 'storekeeper',
    text: 'محموله اهدایی هلال احمر ترکیه وارد پایگاه شد. ۵ پالت چادر برزنتی به سالن ۱ قفسه R-01 منتقل گردید و نمونه آزمایشگاهی به قرنطینه ارسال شد.',
    created_at: '2026-11-28T11:15:00Z',
  },
  {
    id: 3,
    title: 'هماهنگی شیفت',
    topic: 'هماهنگی شیفت',
    urgency: 'عادی',
    is_pinned: false,
    author_name: 'مهندس حمید رضایی',
    author_role: 'operator',
    text: 'لیفتراک شماره ۲ نیاز به بررسی روغن هیدرولیک دارد. درخواست سرویس دوره‌ای در دفتر ثبت گردید.',
    created_at: '2026-11-27T18:00:00Z',
  },
];

const normalizeComment = (c) => ({
  ...c,
  author_name: c.author_name || c.author || 'کاربر سیستم',
  author_role: c.author_role || (c.role_label === 'مدیر' ? 'manager' : c.role_label === 'اپراتور' ? 'operator' : 'storekeeper'),
  text: c.text || c.message || c.content || '',
  topic: c.topic || c.channel || c.title || 'هماهنگی شیفت',
  urgency: c.urgency || 'عادی',
});

export default function CommentsPage() {
  const { activeRole, currentUser, showToast } = useApp();
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Form state
  const [message, setMessage] = useState('');
  const [topic, setTopic] = useState('هماهنگی شیفت');
  const [urgency, setUrgency] = useState('عادی');
  const [isPinned, setIsPinned] = useState(false);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [filterUrgency, setFilterUrgency] = useState('all');

  // Edit / Delete
  const [editingComment, setEditingComment] = useState(null);
  const [editForm, setEditForm] = useState({ channel: 'هماهنگی شیفت', message: '' });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadComments = async () => {
    setLoading(true);
    try {
      const res = await driveTasksApi.getComments();
      const data = res.data?.results || res.data;
      if (Array.isArray(data) && data.length > 0) {
        setComments(data.map(normalizeComment));
      } else {
        setComments(sampleComments);
      }
    } catch {
      setComments(sampleComments);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadComments();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!message.trim()) return;
    setSubmitting(true);
    try {
      const authorName = currentUser?.first_name
        ? `${currentUser.first_name} ${currentUser.last_name}`.trim()
        : activeRole === 'manager'
        ? 'دکتر سارا امینی'
        : 'مسعود دهقان';

      const roleLabel = activeRole === 'manager' ? 'مدیر' : activeRole === 'storekeeper' ? 'انباردار' : 'اپراتور';

      const backendPayload = {
        author: authorName,
        role_label: roleLabel,
        message: message.trim(),
        channel: topic,
      };

      const uiComment = {
        id: Date.now(),
        title: topic,
        text: message.trim(),
        topic,
        urgency,
        author_name: authorName,
        author_role: activeRole,
        is_pinned: isPinned,
        created_at: new Date().toISOString(),
      };

      try {
        const res = await driveTasksApi.createComment(backendPayload);
        setComments((prev) => [{ ...uiComment, ...normalizeComment(res.data) }, ...prev]);
      } catch {
        setComments((prev) => [uiComment, ...prev]);
      }

      setMessage('');
      setIsPinned(false);
      showToast('یادداشت عملیاتی با موفقیت در تابلو اعلان ثبت شد.');
    } catch {
      showToast('خطا در ثبت یادداشت', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (comment) => {
    setEditingComment(comment);
    setEditForm({
      channel: comment.topic || comment.channel || 'هماهنگی شیفت',
      message: comment.text || comment.message || '',
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingComment || !editForm.message.trim()) return;
    try {
      await driveTasksApi.updateComment(editingComment.id, {
        channel: editForm.channel,
        message: editForm.message.trim(),
      });
    } catch {
      // Fallback local update for sample entries
    }
    setComments((prev) =>
      prev.map((c) =>
        c.id === editingComment.id
          ? { ...c, topic: editForm.channel, channel: editForm.channel, text: editForm.message.trim(), message: editForm.message.trim() }
          : c
      )
    );
    setEditingComment(null);
    showToast('یادداشت با موفقیت ویرایش شد.');
  };

  const handleDeleteComment = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await driveTasksApi.deleteComment(deleteTarget.id);
    } catch {
      // Fallback local delete for sample entries
    } finally {
      setComments((prev) => prev.filter((c) => c.id !== deleteTarget.id));
      setDeleteTarget(null);
      setDeleting(false);
      showToast('یادداشت حذف شد.', 'info');
    }
  };

  const q = searchQuery.toLowerCase();
  const filteredComments = comments.filter((c) => {
    const text = (c.text || c.title || '').toLowerCase();
    const author = (c.author_name || '').toLowerCase();
    const matchesSearch = text.includes(q) || author.includes(q);
    const matchesUrgency = filterUrgency === 'all' || c.urgency === filterUrgency;
    return matchesSearch && matchesUrgency;
  });

  return (
    <div className="space-y-6">
      <PageHeader
        icon="fa-comments"
        tone="blue"
        title="یادداشت‌ها و هماهنگی تیمی عملیات"
        badge="کانال ارتباط شیفت‌ها"
        subtitle="گفتگوها و گزارش‌های هماهنگی تیمی پیرامون محموله‌های ورودی، مغایرت‌ها و مأموریت‌های اعزام"
      />

      {/* Post New Comment Box */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2 font-black text-slate-900 dark:text-white">
            <MessageSquare className="w-4 h-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            <span>ارسال پیام و یادداشت شیفت جدید</span>
          </div>
          <label
            htmlFor="comment-pin-toggle"
            className="flex items-center gap-2 cursor-pointer text-slate-600 dark:text-slate-300 font-bold select-none"
          >
            <input
              id="comment-pin-toggle"
              type="checkbox"
              checked={isPinned}
              onChange={(e) => setIsPinned(e.target.checked)}
              className="w-4 h-4 accent-amber-600 rounded"
            />
            <Pin className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
            <span>سنجاق اطلاعیه مهم</span>
          </label>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="comment-topic" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                موضوع یادداشت
              </label>
              <select
                id="comment-topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 font-bold outline-none focus:border-blue-500 dark:text-slate-100"
              >
                <option value="هماهنگی شیفت">هماهنگی شیفت و تعویض کشیک</option>
                <option value="تحویل ورودی">ورود محموله و تخلیه بار</option>
                <option value="اعزام و خروج">اعزام و بارگیری اضطراری</option>
                <option value="کنترل کیفی/قرنطینه">کنترل کیفیت و آزمایش محموله</option>
                <option value="اداری و مالی">مستندات، صورت‌جلسه و تنخواه</option>
              </select>
            </div>
            <div>
              <label htmlFor="comment-urgency" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                فوریت عملیاتی
              </label>
              <select
                id="comment-urgency"
                value={urgency}
                onChange={(e) => setUrgency(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 font-bold outline-none focus:border-blue-500 dark:text-slate-100"
              >
                <option value="عادی">عادی (اطلاع‌رسانی عمومی)</option>
                <option value="فوری">فوری (نیاز به اقدام شیفت جاری)</option>
                <option value="اضطراری">اضطراری و بحرانی (اقدام آنی)</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="comment-message" className="sr-only">
              متن گزارش یا یادداشت هماهنگی
            </label>
            <textarea
              id="comment-message"
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="متن گزارش یا یادداشت هماهنگی را بنویسید (مثال: تخلیه کانتینر سرم نمکی در راهرو ۴ آغاز شد، لطفاً پالت‌تراک شارژ شود)..."
              required
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-3 outline-none focus:border-blue-500 resize-none font-medium leading-relaxed dark:text-slate-100"
            ></textarea>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting || !message.trim()}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl font-bold shadow-xs transition flex items-center gap-2"
            >
              <Send className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{submitting ? 'در حال ثبت...' : 'ارسال به تابلوی اعلان'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative w-full sm:w-64">
            <input
              type="text"
              aria-label="جستجو در پیام‌ها یا نویسنده"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="جستجو در پیام‌ها یا نویسنده..."
              className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70 focus:border-blue-500 rounded-xl pr-8 pl-3 py-2 outline-none text-slate-700 dark:text-slate-200"
            />
            <Search className="w-4 h-4 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
          </div>
          <select
            aria-label="فیلتر بر اساس فوریت"
            value={filterUrgency}
            onChange={(e) => setFilterUrgency(e.target.value)}
            className="bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-blue-500 font-bold text-slate-700 dark:text-slate-200"
          >
            <option value="all">همه اولویت‌ها</option>
            <option value="عادی">عادی</option>
            <option value="فوری">فوری</option>
            <option value="اضطراری">اضطراری</option>
          </select>
        </div>
        <div className="text-slate-500 dark:text-slate-400 font-bold tabular-nums">
          {filteredComments.length.toLocaleString('fa-IR')} پیام ثبت‌شده
        </div>
      </div>

      {/* Comments List */}
      {loading ? (
        <CardGridSkeleton count={3} colsClass="grid-cols-1" />
      ) : filteredComments.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs">
          <EmptyState
            icon="fa-comments"
            title="هیچ پیامی با این مشخصات یافت نشد"
            description="عبارت جستجو یا فیلتر اولویت را تغییر دهید یا اولین یادداشت را ارسال کنید."
          />
        </div>
      ) : (
        <div className="space-y-3">
          {filteredComments.map((c, idx) => {
            const isAlert = c.urgency === 'اضطراری';
            const isWarn = c.urgency === 'فوری';
            const cardSurface = c.is_pinned
              ? 'border-amber-300 dark:border-amber-700/80 bg-amber-50/40 dark:bg-amber-950/20'
              : isAlert
              ? 'border-rose-300 dark:border-rose-800/80 bg-rose-50/35 dark:bg-rose-950/20'
              : 'border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900';

            return (
              <div
                key={c.id || idx}
                className={`rounded-2xl border p-4 sm:p-5 shadow-xs transition space-y-2.5 ${cardSurface}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 dark:border-slate-800 pb-2.5">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center font-bold text-slate-700 dark:text-slate-300 text-xs">
                      <User className="w-4 h-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                    </div>
                    <div>
                      <span className="font-bold text-slate-900 dark:text-white text-xs">{c.author_name}</span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 mr-2">
                        {c.author_role === 'manager'
                          ? 'مدیر ارشد'
                          : c.author_role === 'storekeeper'
                          ? 'انباردار'
                          : 'اپراتور'}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {c.is_pinned && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 flex items-center gap-1">
                        <Pin className="w-2.5 h-2.5" aria-hidden="true" />
                        سنجاق‌شده
                      </span>
                    )}
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        isAlert
                          ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300'
                          : isWarn
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300'
                          : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {c.urgency || 'عادی'}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300">
                      {c.topic}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono tabular-nums">
                      {c.created_at ? new Date(c.created_at).toLocaleDateString('fa-IR') : 'امروز'}
                    </span>
                    <button
                      type="button"
                      onClick={() => openEditModal(c)}
                      aria-label={`ویرایش پیام ${c.author_name}`}
                      title="ویرایش یادداشت"
                      className="p-1 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                    >
                      <Edit2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(c)}
                      aria-label={`حذف پیام ${c.author_name}`}
                      title="حذف یادداشت"
                      className="p-1 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed font-medium">
                  {c.text}
                </p>
              </div>
            );
          })}
        </div>
      )}

      {/* Edit Comment Modal */}
      <Modal
        open={Boolean(editingComment)}
        onClose={() => setEditingComment(null)}
        title="ویرایش یادداشت هماهنگی"
        maxWidth="md"
      >
        <form onSubmit={handleSaveEdit} className="space-y-3.5 text-xs">
          <div>
            <label htmlFor="edit-comment-topic" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              موضوع یادداشت
            </label>
            <select
              id="edit-comment-topic"
              value={editForm.channel}
              onChange={(e) => setEditForm({ ...editForm, channel: e.target.value })}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 font-bold outline-none focus:border-blue-500 dark:text-slate-100"
            >
              <option value="هماهنگی شیفت">هماهنگی شیفت و تعویض کشیک</option>
              <option value="تحویل ورودی">ورود محموله و تخلیه بار</option>
              <option value="اعزام و خروج">اعزام و بارگیری اضطراری</option>
              <option value="کنترل کیفی/قرنطینه">کنترل کیفیت و آزمایش محموله</option>
              <option value="اداری و مالی">مستندات، صورت‌جلسه و تنخواه</option>
            </select>
          </div>
          <div>
            <label htmlFor="edit-comment-msg" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              متن یادداشت
            </label>
            <textarea
              id="edit-comment-msg"
              rows={3}
              required
              value={editForm.message}
              onChange={(e) => setEditForm({ ...editForm, message: e.target.value })}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-3 outline-none focus:border-blue-500 dark:text-slate-100"
            />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setEditingComment(null)}
              className="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold transition"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold transition"
            >
              ذخیره تغییرات
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteComment}
        loading={deleting}
        title="حذف یادداشت"
        message="آیا از حذف این یادداشت از تابلوی هماهنگی اطمینان دارید؟"
      />
    </div>
  );
}
