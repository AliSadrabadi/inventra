import React, { useState, useEffect } from 'react';
import { authApi } from '../../api/client';
import { useApp } from '../../contexts/AppContext';
import PageHeader from '../../components/ui/PageHeader';
import EmptyState from '../../components/ui/EmptyState';
import { TableSkeleton } from '../../components/ui/TableSkeleton';

const ReportsAuditLogPage = () => {
  const { showToast } = useApp();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await authApi.getAuditLogs();
      setLogs(res.data);
    } catch (err) {
      console.error(err);
      showToast('خطا در بارگذاری لاگ حسابرسی', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const q = search.toLowerCase();
  const filtered = logs.filter(
    (l) =>
      (l.user_name || '').toLowerCase().includes(q) ||
      (l.action || '').toLowerCase().includes(q) ||
      (l.module || '').toLowerCase().includes(q)
  );

  const formatTimestamp = (ts) => {
    if (!ts) return '-';
    const dt = new Date(ts);
    return Number.isNaN(dt.getTime()) ? String(ts) : dt.toLocaleString('fa-IR');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon="fa-user-shield"
        tone="slate"
        title="تاریخچه ممیزی و رویدادهای امنیتی (Audit Log)"
        subtitle="ردپای غیرقابل دستکاری کلیه عملیات ورود، ثبت رسید، تخصیص، تغییرات سطوح دسترسی و اعزام"
        actions={
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="px-3.5 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-60 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap"
          >
            <i className={`fa-solid fa-rotate-right ${loading ? 'animate-spin' : ''}`} aria-hidden="true"></i>
            <span>بروزرسانی لاگ‌ها</span>
          </button>
        }
      />

      {/* Search */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <input
            type="text"
            aria-label="جستجو در نام کاربر، شرح عملیات یا ماژول"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجو در نام کاربر، شرح عملیات یا ماژول..."
            className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70 focus:border-blue-500 rounded-xl pr-8 pl-3 py-2 outline-none text-slate-700 dark:text-slate-200"
          />
          <i className="fa-solid fa-magnifying-glass absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" aria-hidden="true"></i>
        </div>
        <div className="text-slate-500 dark:text-slate-400 font-bold tabular-nums">
          تعداد رویدادها: {filtered.length.toLocaleString('fa-IR')}
        </div>
      </div>

      {/* Audit Logs Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-bold">
              <tr>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">زمان رویداد</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">کاربر مجری</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">نقش سازمانی</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">ماژول سیستم</th>
                <th scope="col" className="py-3 px-4">عملیات انجام‌شده</th>
                <th scope="col" className="py-3 px-4">جزئیات فنی</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">آدرس IP</th>
              </tr>
            </thead>
            {loading ? (
              <TableSkeleton rows={6} cols={7} />
            ) : filtered.length === 0 ? (
              <tbody>
                <tr>
                  <td colSpan={7}>
                    <EmptyState
                      icon="fa-user-shield"
                      title="رویداد ممیزی یافت نشد"
                      description="هیچ لاگ امنیتی مطابق فیلتر جستجو ثبت نشده است."
                    />
                  </td>
                </tr>
              </tbody>
            ) : (
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {filtered.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition">
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap tabular-nums">
                      {formatTimestamp(log.created_at)}
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-900 dark:text-white whitespace-nowrap">
                      {log.user_name}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        {log.role}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-bold text-blue-600 dark:text-blue-400 whitespace-nowrap">
                      {log.module}
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-800 dark:text-slate-200 min-w-[160px]">
                      {log.action}
                    </td>
                    <td className="py-3 px-4 text-slate-500 dark:text-slate-400">
                      <div className="line-clamp-2 max-w-sm">{log.details || '-'}</div>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-400 whitespace-nowrap" dir="ltr">
                      {log.ip_address}
                    </td>
                  </tr>
                ))}
              </tbody>
            )}
          </table>
        </div>
      </div>
    </div>
  );
};

export default ReportsAuditLogPage;
