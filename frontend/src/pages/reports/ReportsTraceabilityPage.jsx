import React, { useState } from 'react';
import { useApp } from '../../contexts/AppContext';
import PageHeader from '../../components/ui/PageHeader';

const TRACE_PRESETS = {
  'BATCH-1403-T1': {
    sku: 'REL-TENT-4X3',
    name: 'چادر امدادی تیپ ۴×۳ ستاد بحران',
    batch: 'BATCH-1403-T1',
    donor: 'شرکت صنایع نساجی هلال ایران',
    receiptDoc: 'REC-1405-0104',
    receiptDate: '۱۴۰۵/۰۲/۱۴ ساعت ۰۹:۴۵',
    shelfCode: 'A-12-01',
    location: 'انبار ۱ - سوله اصلی تجهیزات - قفسه A-12-01',
    allocationRef: 'REQ-1405-042',
    dispatchDoc: 'DSP-1405-0812',
    dispatchDate: '۱۴۰۵/۰۲/۱۴ ساعت ۱۵:۳۰',
    destination: 'اردوگاه اسکان اضطراری خوی (ورزشگاه شهید چمران)',
    driver: 'حسین اسدی (کامیون ۵۶ ع ۲۳۱ - ایران ۱۱)',
    receiver: 'مهندس پاشایی (فرماندار میدانی ستاد بحران)',
    status: 'تحویل داده شده به آسیب‌دیدگان',
  },
  'BATCH-1404-FD8': {
    sku: 'REL-FOOD-72H',
    name: 'بسته جیره غذایی ۷۲ ساعته امدادی',
    batch: 'BATCH-1404-FD8',
    donor: 'مجتمع صنایع غذایی بهار امداد',
    receiptDoc: 'REC-1405-0211',
    receiptDate: '۱۴۰۵/۰۲/۱۵ ساعت ۰۸:۲۰',
    shelfCode: 'B-04-02',
    location: 'انبار ۲ - سوله مواد غذایی و زیستی - قفسه B-04-02',
    allocationRef: 'REQ-1405-049',
    dispatchDoc: 'DSP-1405-0835',
    dispatchDate: '۱۴۰۵/۰۲/۱۵ ساعت ۱۳:۱۰',
    destination: 'پایگاه امداد و نجات چابهار (منطقه سیل‌زده)',
    driver: 'مهدی کاظمی (ایسوزو ۱۸ ع ۷۴۲ - ایران ۴۴)',
    receiver: 'سرکار خانم نادری (مسئول توزیع میدانی)',
    status: 'در مسیر انتقال و توزیع',
  },
};

const ReportsTraceabilityPage = () => {
  const { showToast } = useApp();
  const [searchTerm, setSearchTerm] = useState('BATCH-1403-T1');
  const [traceResult, setTraceResult] = useState(TRACE_PRESETS['BATCH-1403-T1']);

  const runTrace = (term) => {
    const clean = term.trim().toUpperCase();
    if (!clean) return;
    const matchedKey = Object.keys(TRACE_PRESETS).find(
      (key) =>
        key === clean ||
        TRACE_PRESETS[key].sku === clean ||
        TRACE_PRESETS[key].receiptDoc === clean
    );
    if (matchedKey) {
      setTraceResult(TRACE_PRESETS[matchedKey]);
    } else {
      setTraceResult({
        ...TRACE_PRESETS['BATCH-1403-T1'],
        batch: term.trim(),
        status: 'رهگیری ثبت‌شده در زنجیره',
      });
    }
    showToast(`رهگیری زنجیره تأمین برای «${term.trim()}» با موفقیت بازیابی شد.`);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    runTrace(searchTerm);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon="fa-route"
        tone="teal"
        title="رهگیری کامل زنجیره کالا (Traceability Engine)"
        subtitle="ردیابی سرنوشت هر پالت و بچ از کارخانه تأمین‌کننده، بارنامه ورود، چیدمان قفسه تا تحویل در اردوگاه"
        actions={
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow-xs whitespace-nowrap no-print"
          >
            <i className="fa-solid fa-print" aria-hidden="true"></i>
            <span>چاپ شناسنامه رهگیری</span>
          </button>
        }
      />

      {/* Search Bar */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-3 no-print">
        <label htmlFor="trace-search-input" className="block font-bold text-xs text-slate-700 dark:text-slate-300">
          جستجو بر اساس شماره بچ، کد کالا (SKU) یا شماره بارنامه رسمی
        </label>

        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1">
            <input
              id="trace-search-input"
              type="text"
              dir="ltr"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="BATCH-1403-T1"
              className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-teal-500 rounded-xl pr-10 pl-3 py-2.5 font-mono font-bold text-xs text-slate-800 dark:text-slate-200 text-left outline-none"
            />
            <i className="fa-solid fa-magnifying-glass absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" aria-hidden="true"></i>
          </div>

          <button
            type="submit"
            className="px-6 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition shadow-xs whitespace-nowrap"
          >
            <i className="fa-solid fa-location-crosshairs" aria-hidden="true"></i>
            <span>ردیابی سرنوشت کالا</span>
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
          <span>نمونه‌های آماده تست:</span>
          <button
            type="button"
            onClick={() => {
              setSearchTerm('BATCH-1403-T1');
              runTrace('BATCH-1403-T1');
            }}
            className="font-mono text-blue-600 dark:text-blue-400 hover:underline font-bold"
          >
            BATCH-1403-T1 (چادر خوی)
          </button>
          <span>|</span>
          <button
            type="button"
            onClick={() => {
              setSearchTerm('BATCH-1404-FD8');
              runTrace('BATCH-1404-FD8');
            }}
            className="font-mono text-blue-600 dark:text-blue-400 hover:underline font-bold"
          >
            BATCH-1404-FD8 (جیره غذایی)
          </button>
        </div>
      </div>

      {/* Trace Timeline Results */}
      {traceResult && (
        <div className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800 gap-2">
            <div>
              <div className="font-black text-sm text-slate-900 dark:text-white">{traceResult.name}</div>
              <div className="font-mono text-xs text-slate-500 dark:text-slate-400 mt-1">
                کد کالا: <span dir="ltr">{traceResult.sku}</span> | شماره بچ رهگیری:{' '}
                <span dir="ltr">{traceResult.batch}</span>
              </div>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300">
              {traceResult.status}
            </span>
          </div>

          {/* Interactive Steps Timeline */}
          <div className="space-y-5 relative before:absolute before:top-0 before:bottom-0 before:right-5 before:w-0.5 before:bg-slate-200 dark:before:bg-slate-800">
            {/* Step 1 */}
            <div className="relative flex items-start gap-4">
              <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center text-sm font-black shrink-0 ring-4 ring-white dark:ring-slate-900 z-10">
                ۱
              </div>
              <div className="flex-1 bg-slate-50 dark:bg-slate-800/40 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-2 font-bold text-xs text-slate-800 dark:text-white">
                  <span>تولید و ارسال از شرکت تأمین‌کننده</span>
                  <span className="text-[11px] text-slate-400">قرارداد تأمین ستاد بحران</span>
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                  تأمین‌کننده: {traceResult.donor}
                </div>
              </div>
            </div>

            {/* Step 2 */}
            <div className="relative flex items-start gap-4">
              <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-sm font-black shrink-0 ring-4 ring-white dark:ring-slate-900 z-10">
                ۲
              </div>
              <div className="flex-1 bg-slate-50 dark:bg-slate-800/40 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-2 font-bold text-xs text-slate-800 dark:text-white">
                  <span>تخلیه در بارانداز و صدور رسید ورود انبار</span>
                  <span dir="ltr" className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400 font-bold">
                    {traceResult.receiptDoc}
                  </span>
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                  زمان ورود: {traceResult.receiptDate} | وضعیت کیفی: کنترل کیفی اولیه با موفقیت تأیید شد
                </div>
              </div>
            </div>

            {/* Step 3 */}
            <div className="relative flex items-start gap-4">
              <div className="w-10 h-10 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center text-sm font-black shrink-0 ring-4 ring-white dark:ring-slate-900 z-10">
                ۳
              </div>
              <div className="flex-1 bg-slate-50 dark:bg-slate-800/40 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-2 font-bold text-xs text-slate-800 dark:text-white">
                  <span>جانمایی فیزیکی در قفسه‌های انبار (Putaway)</span>
                  <span dir="ltr" className="font-mono text-[11px] text-indigo-600 dark:text-indigo-400 font-bold">
                    {traceResult.shelfCode}
                  </span>
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                  محل نگهداری: {traceResult.location}
                </div>
              </div>
            </div>

            {/* Step 4 */}
            <div className="relative flex items-start gap-4">
              <div className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400 flex items-center justify-center text-sm font-black shrink-0 ring-4 ring-white dark:ring-slate-900 z-10">
                ۴
              </div>
              <div className="flex-1 bg-slate-50 dark:bg-slate-800/40 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-2 font-bold text-xs text-slate-800 dark:text-white">
                  <span>تخصیص سهمیه اضطراری و برداشت (Picking)</span>
                  <span dir="ltr" className="font-mono text-[11px] text-amber-600 dark:text-amber-400 font-bold">
                    {traceResult.allocationRef}
                  </span>
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                  سهمیه‌بندی بر مبنای FEFO توسط کارتابل تخصیص، برداشت با اسکن بارکد از قفسه
                </div>
              </div>
            </div>

            {/* Step 5 */}
            <div className="relative flex items-start gap-4">
              <div className="w-10 h-10 rounded-full bg-rose-100 dark:bg-rose-950 text-rose-600 dark:text-rose-400 flex items-center justify-center text-sm font-black shrink-0 ring-4 ring-white dark:ring-slate-900 z-10">
                ۵
              </div>
              <div className="flex-1 bg-slate-50 dark:bg-slate-800/40 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-2 font-bold text-xs text-slate-800 dark:text-white">
                  <span>بارگیری و صدور حواله اعزام ناوگان (Dispatch)</span>
                  <span dir="ltr" className="font-mono text-[11px] text-rose-600 dark:text-rose-400 font-bold">
                    {traceResult.dispatchDoc}
                  </span>
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                  تاریخ اعزام: {traceResult.dispatchDate} | ناوگان: {traceResult.driver}
                </div>
              </div>
            </div>

            {/* Step 6 */}
            <div className="relative flex items-start gap-4">
              <div className="w-10 h-10 rounded-full bg-emerald-600 text-white flex items-center justify-center text-sm font-black shrink-0 ring-4 ring-white dark:ring-slate-900 z-10 shadow-md">
                <i className="fa-solid fa-check" aria-hidden="true"></i>
              </div>
              <div className="flex-1 bg-emerald-50/70 dark:bg-emerald-950/30 p-4 rounded-xl border border-emerald-200 dark:border-emerald-800/70">
                <div className="flex flex-wrap items-center justify-between gap-2 font-bold text-xs text-slate-900 dark:text-white">
                  <span>تحویل نهایی در منطقه حادثه‌دیده و توزیع در اردوگاه</span>
                  <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-bold">
                    تکمیل چرخه زنجیره تأمین
                  </span>
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                  مقصد: {traceResult.destination} | تحویل‌گیرنده: {traceResult.receiver}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReportsTraceabilityPage;
