import React, { useState, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../contexts/AppContext';
import { warehousesApi } from '../../api/client';
import {
  Building2,
  Sliders,
  Printer,
  CheckCircle,
  Save,
  FileText,
  ShieldAlert,
  Download,
  Users,
  ShieldCheck,
  Warehouse as WarehouseIcon,
} from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';

const normalizePhoneInput = (raw = '') => String(raw).replace(/^\+98/, '').replace(/^0/, '');

const SETTINGS_TABS = [
  { id: 'organization', label: 'هویت و اطلاعات پایگاه', icon: Building2 },
  { id: 'warehouse', label: 'عملیات انبار و هشدارها', icon: WarehouseIcon },
  { id: 'documents', label: 'اسناد و شماره‌گذاری', icon: FileText },
  { id: 'security', label: 'اعلان‌ها، امنیت و پشتیبان', icon: ShieldAlert },
];

export default function SettingsBasePage() {
  const {
    orgConfig,
    updateOrgConfig,
    warehouses,
    refreshWarehouses,
    roles,
    showToast,
  } = useApp();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('organization');
  const [saving, setSaving] = useState(false);
  const [togglingWhId, setTogglingWhId] = useState(null);
  const [draftEdits, setDraftEdits] = useState({});
  const tabRefs = useRef([]);

  const form = useMemo(() => {
    const base = {
      org_name: orgConfig?.org_name || 'سامانه هوشمند انبار امدادی مهررایا',
      branch_name: orgConfig?.branch_name || 'شعبه مرکزی و قرارگاه لجستیک بحران',
      base_code: orgConfig?.base_code || 'IR-REL-01',
      province_city: orgConfig?.province_city || 'تهران / ری',
      commander_name: orgConfig?.commander_name || 'دکتر سارا امینی',
      org_char: orgConfig?.org_char || 'م',
      phone: normalizePhoneInput(orgConfig?.phone) || '9123456789',
      emergency_hotline: orgConfig?.emergency_hotline || '۱۱۲',
      address: orgConfig?.address || 'تهران، بزرگراه شهید همت، ستاد مدیریت بحران و پدافند غیرعامل',
      stamp_title: orgConfig?.stamp_title || 'مهررایا - لجستیک بحران',
      alert_threshold_low: Number(orgConfig?.alert_threshold_low ?? 20),
      alert_threshold_expiry_days: Number(orgConfig?.alert_threshold_expiry_days ?? 30),
      capacity_warning_pct: Number(orgConfig?.capacity_warning_pct ?? 85),
      auto_fefo_enabled: orgConfig?.auto_fefo_enabled ?? true,
      default_allocation_method: orgConfig?.default_allocation_method || 'FEFO',
      require_qc_before_putaway: orgConfig?.require_qc_before_putaway ?? true,
      receipt_prefix: orgConfig?.receipt_prefix || 'RCV',
      dispatch_prefix: orgConfig?.dispatch_prefix || 'DSP',
      request_prefix: orgConfig?.request_prefix || 'REQ',
      calendar_type: orgConfig?.calendar_type || 'jalali',
      currency_label: orgConfig?.currency_label || 'تومان',
      sms_alerts_enabled: orgConfig?.sms_alerts_enabled ?? true,
      email_alerts_enabled: orgConfig?.email_alerts_enabled ?? false,
      audit_logging_enabled: orgConfig?.audit_logging_enabled ?? true,
      session_timeout_minutes: Number(orgConfig?.session_timeout_minutes ?? 120),
      maintenance_mode: orgConfig?.maintenance_mode ?? false,
    };
    return { ...base, ...draftEdits };
  }, [orgConfig, draftEdits]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setDraftEdits((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : type === 'number' ? Number(value) : value,
    }));
  };

  const handleTabKeyDown = (e, idx) => {
    // In RTL layout, ArrowLeft moves forward and ArrowRight moves backward
    let nextIdx = null;
    if (e.key === 'ArrowLeft') nextIdx = (idx + 1) % SETTINGS_TABS.length;
    else if (e.key === 'ArrowRight') nextIdx = (idx - 1 + SETTINGS_TABS.length) % SETTINGS_TABS.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = SETTINGS_TABS.length - 1;

    if (nextIdx !== null) {
      e.preventDefault();
      setActiveTab(SETTINGS_TABS[nextIdx].id);
      tabRefs.current[nextIdx]?.focus();
    }
  };

  const handleToggleWarehouse = async (wh) => {
    setTogglingWhId(wh.id);
    try {
      await warehousesApi.updateWarehouse(wh.id, { is_active: !wh.is_active });
      await refreshWarehouses();
      showToast(`وضعیت انبار «${wh.name}» به ${!wh.is_active ? 'فعال' : 'غیرفعال'} تغییر یافت.`, 'info');
    } catch {
      showToast('خطا در تغییر وضعیت انبار', 'error');
    } finally {
      setTogglingWhId(null);
    }
  };

  const handleExportBackup = () => {
    const backup = {
      exported_at: new Date().toISOString(),
      organization_config: form,
      roles,
      warehouses: warehouses.map(({ id, code, name, is_active, total_capacity }) => ({
        id,
        code,
        name,
        is_active,
        total_capacity,
      })),
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `inventra-settings-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    showToast('فایل پشتیبان تنظیمات و نقش‌ها دانلود شد.');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const cleanPhone = normalizePhoneInput(form.phone);
      const payload = {
        ...form,
        phone: cleanPhone ? `+98${cleanPhone}` : '',
        receipt_prefix: (form.receipt_prefix || 'RCV').toUpperCase(),
        dispatch_prefix: (form.dispatch_prefix || 'DSP').toUpperCase(),
        request_prefix: (form.request_prefix || 'REQ').toUpperCase(),
      };
      await updateOrgConfig(payload);
      setDraftEdits({});
      showToast('تمام تنظیمات سامانه با موفقیت در پایگاه داده ذخیره و همگام شد.');
    } catch {
      showToast('خطا در ذخیره تنظیمات روی سرور؛ تغییرات محلی اعمال شد.', 'warning');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon="fa-sliders"
        tone="indigo"
        title="تنظیمات عمومی و پیکربندی سامانه"
        badge="مدیریت متمرکز"
        subtitle="پیکربندی هویت سازمانی، سیاست‌های انبار و هشدارها، الگوی شماره‌گذاری اسناد، امنیت و دسترسی‌های سیستمی"
        actions={
          <>
            <button
              type="button"
              onClick={() => navigate('/settings-users')}
              className="px-3.5 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap"
            >
              <Users className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              <span>کاربران</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/settings-roles')}
              className="px-3.5 py-2 border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 rounded-xl text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap"
            >
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>مدیریت نقش‌ها و دسترسی</span>
            </button>
            <button
              type="submit"
              form="settings-base-form"
              disabled={saving}
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-xs transition flex items-center gap-2 whitespace-nowrap"
            >
              <Save className="w-4 h-4" aria-hidden="true" />
              <span>{saving ? 'در حال ذخیره...' : 'ذخیره تنظیمات'}</span>
            </button>
          </>
        }
      />

      {/* Maintenance Warning Banner */}
      {form.maintenance_mode && (
        <div
          role="status"
          className="bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 rounded-2xl p-3.5 flex items-center justify-between gap-3 text-xs text-amber-900 dark:text-amber-200"
        >
          <div className="flex items-center gap-2 font-bold">
            <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
            <span>حالت نگهداری سامانه فعال است — عملیات حساس تا زمان غیرفعال‌سازی با هشدار همراه خواهد بود.</span>
          </div>
          <button
            type="button"
            onClick={() => setDraftEdits((prev) => ({ ...prev, maintenance_mode: false }))}
            className="px-3 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold shrink-0 transition"
          >
            غیرفعال‌سازی
          </button>
        </div>
      )}

      {/* Horizontal Tablist (single-row scrolling, ARIA compliant) */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 px-3 pt-2 shadow-xs">
        <div
          role="tablist"
          aria-label="بخش‌های تنظیمات سامانه"
          className="flex items-center gap-1 overflow-x-auto no-scrollbar border-b border-slate-200 dark:border-slate-800"
        >
          {SETTINGS_TABS.map((tab, idx) => {
            const Icon = tab.icon;
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                ref={(el) => (tabRefs.current[idx] = el)}
                id={`tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={isSelected}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => setActiveTab(tab.id)}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
                className={`relative shrink-0 flex items-center gap-2 px-4 py-3 text-xs font-bold transition border-b-2 whitespace-nowrap ${
                  isSelected
                    ? 'text-indigo-600 dark:text-indigo-400 border-indigo-600 dark:border-indigo-400'
                    : 'text-slate-500 dark:text-slate-400 border-transparent hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Settings Form */}
      <form id="settings-base-form" onSubmit={handleSubmit} className="text-xs">
        {/* TAB 1: Organization Identity */}
        <div
          role="tabpanel"
          aria-labelledby="tab-organization"
          hidden={activeTab !== 'organization'}
        >
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <fieldset className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs space-y-4">
              <legend className="sr-only">اطلاعات هویتی و فرماندهی پایگاه</legend>
              <h2 className="font-black text-sm text-slate-900 dark:text-white flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                <Building2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                <span>اطلاعات هویتی و فرماندهی پایگاه مرکزی</span>
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="org_name" className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    نام سازمان / پایگاه مرکزی <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    id="org_name"
                    name="org_name"
                    required
                    value={form.org_name}
                    onChange={handleChange}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 font-bold outline-none focus:border-indigo-500 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label htmlFor="branch_name" className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    شعبه / منطقه عملیاتی <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    id="branch_name"
                    name="branch_name"
                    required
                    value={form.branch_name}
                    onChange={handleChange}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 font-bold outline-none focus:border-indigo-500 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label htmlFor="base_code" className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    کد یکتای پایگاه امدادی <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    id="base_code"
                    name="base_code"
                    required
                    dir="ltr"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    value={form.base_code}
                    onChange={handleChange}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 font-mono font-bold text-center outline-none focus:border-indigo-500 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label htmlFor="province_city" className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    استان / شهر
                  </label>
                  <input
                    type="text"
                    id="province_city"
                    name="province_city"
                    value={form.province_city}
                    onChange={handleChange}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 outline-none focus:border-indigo-500 font-medium dark:text-slate-100"
                  />
                </div>
                <div>
                  <label htmlFor="commander_name" className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    نام فرمانده / مسئول پایگاه
                  </label>
                  <input
                    type="text"
                    id="commander_name"
                    name="commander_name"
                    value={form.commander_name}
                    onChange={handleChange}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 font-bold outline-none focus:border-indigo-500 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label htmlFor="phone" className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    شماره تماس کشیک
                  </label>
                  <div
                    dir="ltr"
                    className="flex items-stretch w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden focus-within:border-indigo-500"
                  >
                    <span className="inline-flex items-center px-3 bg-slate-100 dark:bg-slate-700/80 text-slate-600 dark:text-slate-200 font-mono font-bold border-r border-slate-200 dark:border-slate-600 select-none shrink-0">
                      +98
                    </span>
                    <input
                      type="tel"
                      id="phone"
                      name="phone"
                      dir="ltr"
                      value={form.phone}
                      onChange={handleChange}
                      placeholder="9123456789"
                      className="w-full min-w-0 bg-transparent p-2.5 font-mono text-center outline-none font-bold dark:text-slate-100"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="emergency_hotline" className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    شماره خط اضطراری / ستاد بحران
                  </label>
                  <input
                    type="text"
                    id="emergency_hotline"
                    name="emergency_hotline"
                    dir="ltr"
                    value={form.emergency_hotline}
                    onChange={handleChange}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 font-mono font-bold text-center outline-none focus:border-indigo-500 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label htmlFor="stamp_title" className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    عنوان مهر و سربرگ چاپی
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      id="org_char"
                      name="org_char"
                      maxLength={2}
                      aria-label="نشانه تک‌حرفی سازمان"
                      value={form.org_char}
                      onChange={handleChange}
                      className="w-12 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 font-black text-center outline-none focus:border-indigo-500 dark:text-slate-100 shrink-0"
                    />
                    <input
                      type="text"
                      id="stamp_title"
                      name="stamp_title"
                      value={form.stamp_title}
                      onChange={handleChange}
                      className="flex-1 min-w-0 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 font-bold outline-none focus:border-indigo-500 dark:text-slate-100"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label htmlFor="address" className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  نشانی کامل پایگاه
                </label>
                <textarea
                  id="address"
                  name="address"
                  rows={2}
                  value={form.address}
                  onChange={handleChange}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 outline-none focus:border-indigo-500 dark:text-slate-100"
                />
              </div>
            </fieldset>

            {/* Right Column: Live Print Preview */}
            <div className="space-y-4">
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs space-y-3">
                <h2 className="font-black text-sm text-slate-900 dark:text-white flex items-center gap-2">
                  <Printer className="w-4 h-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                  <span>پیش‌نمایش زنده سربرگ چاپ اسناد</span>
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  این سربرگ به‌صورت خودکار در چاپ «رسید انبار» و «بارنامه و حواله خروج» درج می‌شود.
                </p>
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-dashed border-slate-300 dark:border-slate-700 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-6 h-6 rounded-md bg-blue-600 text-white flex items-center justify-center font-black text-xs shrink-0">
                        {form.org_char || 'م'}
                      </span>
                      <strong className="text-slate-900 dark:text-white font-bold truncate">{form.org_name}</strong>
                    </div>
                    <span
                      dir="ltr"
                      className="px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-mono text-[10px] font-bold shrink-0"
                    >
                      {form.base_code || 'IR-REL-01'}
                    </span>
                  </div>
                  <div className="text-slate-600 dark:text-slate-300 text-[11px]">
                    {form.branch_name} • {form.province_city}
                  </div>
                  <div className="text-slate-500 dark:text-slate-400 text-[10px]">
                    مهر رسمی: {form.stamp_title} • خط اضطراری: {form.emergency_hotline}
                  </div>
                  <div className="text-slate-400 text-[10px] font-mono">
                    مسئول: {form.commander_name} • <span dir="ltr">+98{normalizePhoneInput(form.phone)}</span>
                  </div>
                </div>
              </div>

              <div className="bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/70 rounded-2xl p-4 space-y-2 text-[11px] text-indigo-900 dark:text-indigo-200">
                <div className="font-black flex items-center gap-1.5">
                  <CheckCircle className="w-4 h-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                  <span>همگام‌سازی سراسری با پایگاه داده</span>
                </div>
                <p className="leading-relaxed">
                  کلیه تغییرات این فرم پس از ذخیره در سرور ثبت شده و بلافاصله در هدر، گزارش‌ها و اسناد چاپی اعمال می‌شوند.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* TAB 2: Warehouse Operations & Alerts */}
        <div
          role="tabpanel"
          aria-labelledby="tab-warehouse"
          hidden={activeTab !== 'warehouse'}
        >
          <div className="space-y-5">
            <fieldset className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs space-y-4">
              <legend className="sr-only">قواعد عملیات انبار و آستانه‌های هشدار</legend>
              <h2 className="font-black text-sm text-slate-900 dark:text-white flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                <Sliders className="w-4 h-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                <span>قواعد تخصیص، کنترل کیفیت و آستانه‌های هشدار موجودی</span>
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label htmlFor="default_allocation_method" className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    روش پیش‌فرض تخصیص خروج
                  </label>
                  <select
                    id="default_allocation_method"
                    name="default_allocation_method"
                    value={form.default_allocation_method}
                    onChange={handleChange}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 font-bold outline-none focus:border-indigo-500 dark:text-slate-100"
                  >
                    <option value="FEFO">FEFO (انقضای نزدیک‌تر اول)</option>
                    <option value="FIFO">FIFO (اولین ورودی اول)</option>
                    <option value="Manual">انتخاب دستی انباردار</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="alert_threshold_low" className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    آستانه هشدار کمبود موجودی (تعداد)
                  </label>
                  <input
                    type="number"
                    id="alert_threshold_low"
                    name="alert_threshold_low"
                    min={1}
                    max={10000}
                    value={form.alert_threshold_low}
                    onChange={handleChange}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 font-mono font-bold text-center outline-none focus:border-indigo-500 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label htmlFor="alert_threshold_expiry_days" className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    آستانه هشدار نزدیک به انقضا (روز)
                  </label>
                  <input
                    type="number"
                    id="alert_threshold_expiry_days"
                    name="alert_threshold_expiry_days"
                    min={7}
                    max={365}
                    value={form.alert_threshold_expiry_days}
                    onChange={handleChange}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 font-mono font-bold text-center outline-none focus:border-indigo-500 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label htmlFor="capacity_warning_pct" className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    آستانه هشدار تکمیل ظرفیت (%)
                  </label>
                  <input
                    type="number"
                    id="capacity_warning_pct"
                    name="capacity_warning_pct"
                    min={50}
                    max={100}
                    value={form.capacity_warning_pct}
                    onChange={handleChange}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 font-mono font-bold text-center outline-none focus:border-indigo-500 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                <label
                  htmlFor="auto_fefo_enabled"
                  className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 cursor-pointer"
                >
                  <div>
                    <div className="font-bold text-slate-800 dark:text-slate-100">تخصیص خودکار FEFO برای کالاهای تاریخ‌دار</div>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      انتخاب خودکار بچ با نزدیک‌ترین تاریخ انقضا هنگام ایجاد حواله خروج
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    id="auto_fefo_enabled"
                    name="auto_fefo_enabled"
                    checked={form.auto_fefo_enabled}
                    onChange={handleChange}
                    className="w-4 h-4 accent-indigo-600 rounded shrink-0"
                  />
                </label>

                <label
                  htmlFor="require_qc_before_putaway"
                  className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 cursor-pointer"
                >
                  <div>
                    <div className="font-bold text-slate-800 dark:text-slate-100">الزام کنترل کیفیت (QC) پیش از جانمایی</div>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      محموله‌های ورودی قبل از تأیید سلامت فنی به صف جانمایی منتقل نشوند
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    id="require_qc_before_putaway"
                    name="require_qc_before_putaway"
                    checked={form.require_qc_before_putaway}
                    onChange={handleChange}
                    className="w-4 h-4 accent-indigo-600 rounded shrink-0"
                  />
                </label>
              </div>
            </fieldset>

            {/* Real Warehouses Activation List */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                <h2 className="font-black text-sm text-slate-900 dark:text-white flex items-center gap-2">
                  <WarehouseIcon className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  <span>وضعیت انبارهای ثبت‌شده در پایگاه</span>
                </h2>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  تغییر وضعیت مستقیماً در پایگاه داده ثبت می‌شود
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {warehouses.map((wh) => (
                  <div
                    key={wh.id}
                    className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 dark:text-white truncate">{wh.name}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-2">
                        <span className="font-mono" dir="ltr">{wh.code}</span>
                        <span>•</span>
                        <span>ظرفیت: {Number(wh.total_capacity || 0).toLocaleString('fa-IR')}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={togglingWhId === wh.id}
                      onClick={() => handleToggleWarehouse(wh)}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition shrink-0 ${
                        wh.is_active
                          ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200 dark:bg-emerald-950/80 dark:text-emerald-300'
                          : 'bg-slate-200 text-slate-700 hover:bg-slate-300 dark:bg-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {togglingWhId === wh.id ? '...' : wh.is_active ? 'فعال' : 'غیرفعال'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* TAB 3: Document Numbering & Localization */}
        <div
          role="tabpanel"
          aria-labelledby="tab-documents"
          hidden={activeTab !== 'documents'}
        >
          <fieldset className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs space-y-5">
            <legend className="sr-only">شماره‌گذاری اسناد، تقویم و واحد پولی</legend>
            <h2 className="font-black text-sm text-slate-900 dark:text-white flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <FileText className="w-4 h-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              <span>الگوی پیشوند شماره اسناد و استانداردهای نمایش</span>
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label htmlFor="receipt_prefix" className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  پیشوند سند رسید ورود
                </label>
                <input
                  type="text"
                  id="receipt_prefix"
                  name="receipt_prefix"
                  dir="ltr"
                  maxLength={12}
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={form.receipt_prefix}
                  onChange={handleChange}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 font-mono font-bold text-center uppercase outline-none focus:border-indigo-500 dark:text-slate-100"
                />
                <span className="text-[11px] text-slate-400 mt-1 block font-mono text-center" dir="ltr">
                  نمونه: {(form.receipt_prefix || 'RCV').toUpperCase()}-1405-001
                </span>
              </div>

              <div>
                <label htmlFor="dispatch_prefix" className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  پیشوند حواله خروج و بارنامه
                </label>
                <input
                  type="text"
                  id="dispatch_prefix"
                  name="dispatch_prefix"
                  dir="ltr"
                  maxLength={12}
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={form.dispatch_prefix}
                  onChange={handleChange}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 font-mono font-bold text-center uppercase outline-none focus:border-indigo-500 dark:text-slate-100"
                />
                <span className="text-[11px] text-slate-400 mt-1 block font-mono text-center" dir="ltr">
                  نمونه: {(form.dispatch_prefix || 'DSP').toUpperCase()}-1405-001
                </span>
              </div>

              <div>
                <label htmlFor="request_prefix" className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  پیشوند درخواست امدادی
                </label>
                <input
                  type="text"
                  id="request_prefix"
                  name="request_prefix"
                  dir="ltr"
                  maxLength={12}
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={form.request_prefix}
                  onChange={handleChange}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 font-mono font-bold text-center uppercase outline-none focus:border-indigo-500 dark:text-slate-100"
                />
                <span className="text-[11px] text-slate-400 mt-1 block font-mono text-center" dir="ltr">
                  نمونه: {(form.request_prefix || 'REQ').toUpperCase()}-1405-001
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div>
                <label htmlFor="calendar_type" className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  تقویم رسمی سامانه و اسناد
                </label>
                <select
                  id="calendar_type"
                  name="calendar_type"
                  value={form.calendar_type}
                  onChange={handleChange}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 font-bold outline-none focus:border-indigo-500 dark:text-slate-100"
                >
                  <option value="jalali">هجری شمسی (پیش‌فرض ایران)</option>
                  <option value="gregorian">میلادی (استاندارد بین‌المللی)</option>
                </select>
              </div>

              <div>
                <label htmlFor="currency_label" className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  واحد پولی ارزش‌گذاری موجودی
                </label>
                <select
                  id="currency_label"
                  name="currency_label"
                  value={form.currency_label}
                  onChange={handleChange}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 font-bold outline-none focus:border-indigo-500 dark:text-slate-100"
                >
                  <option value="تومان">تومان</option>
                  <option value="ریال">ریال</option>
                </select>
              </div>
            </div>
          </fieldset>
        </div>

        {/* TAB 4: Notifications, Security & Backup */}
        <div
          role="tabpanel"
          aria-labelledby="tab-security"
          hidden={activeTab !== 'security'}
        >
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <fieldset className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs space-y-4">
              <legend className="sr-only">تنظیمات اعلان‌ها و امنیت سامانه</legend>
              <h2 className="font-black text-sm text-slate-900 dark:text-white flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                <ShieldAlert className="w-4 h-4 text-rose-600 dark:text-rose-400" aria-hidden="true" />
                <span>اعلان‌های هشدار، نشست کاربری و ثبت ممیزی</span>
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <label
                  htmlFor="sms_alerts_enabled"
                  className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 cursor-pointer"
                >
                  <div>
                    <div className="font-bold text-slate-800 dark:text-slate-100">ارسال هشدار پیامکی بحران (SMS)</div>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      اطلاع‌رسانی کسری موجودی یا درخواست‌های فوری
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    id="sms_alerts_enabled"
                    name="sms_alerts_enabled"
                    checked={form.sms_alerts_enabled}
                    onChange={handleChange}
                    className="w-4 h-4 accent-indigo-600 rounded shrink-0"
                  />
                </label>

                <label
                  htmlFor="email_alerts_enabled"
                  className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 cursor-pointer"
                >
                  <div>
                    <div className="font-bold text-slate-800 dark:text-slate-100">گزارش‌های خلاصه ایمیلی</div>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      ارسال گزارش روزانه انقضا و گردش کالا به مدیران
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    id="email_alerts_enabled"
                    name="email_alerts_enabled"
                    checked={form.email_alerts_enabled}
                    onChange={handleChange}
                    className="w-4 h-4 accent-indigo-600 rounded shrink-0"
                  />
                </label>

                <label
                  htmlFor="audit_logging_enabled"
                  className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 cursor-pointer"
                >
                  <div>
                    <div className="font-bold text-slate-800 dark:text-slate-100">ثبت کامل رویدادها در لاگ ممیزی</div>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      ثبت تغییرات دسترسی، اسناد ورود/خروج و اصلاحات انبار
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    id="audit_logging_enabled"
                    name="audit_logging_enabled"
                    checked={form.audit_logging_enabled}
                    onChange={handleChange}
                    className="w-4 h-4 accent-indigo-600 rounded shrink-0"
                  />
                </label>

                <label
                  htmlFor="maintenance_mode"
                  className="flex items-center justify-between p-3.5 rounded-xl bg-rose-50/60 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/60 cursor-pointer"
                >
                  <div>
                    <div className="font-bold text-rose-800 dark:text-rose-200">حالت نگهداری و تعمیرات سامانه</div>
                    <span className="text-[11px] text-rose-600/90 dark:text-rose-300/80">
                      اعلام هشدار نگهداری برای اپراتورها در سطح سامانه
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    id="maintenance_mode"
                    name="maintenance_mode"
                    checked={form.maintenance_mode}
                    onChange={handleChange}
                    className="w-4 h-4 accent-rose-600 rounded shrink-0"
                  />
                </label>
              </div>

              <div className="pt-2 max-w-xs">
                <label htmlFor="session_timeout_minutes" className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  مدت اعتبار نشست کاربری (دقیقه)
                </label>
                <input
                  type="number"
                  id="session_timeout_minutes"
                  name="session_timeout_minutes"
                  min={15}
                  max={1440}
                  value={form.session_timeout_minutes}
                  onChange={handleChange}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 font-mono font-bold text-center outline-none focus:border-indigo-500 dark:text-slate-100"
                />
              </div>
            </fieldset>

            <div className="space-y-4">
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs space-y-3">
                <h2 className="font-black text-sm text-slate-900 dark:text-white flex items-center gap-2">
                  <Download className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  <span>پشتیبان‌گیری از پیکربندی</span>
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  دریافت خروجی JSON از تنظیمات پایگاه، نقش‌های تعریف‌شده و ماتریس سطوح دسترسی برای نگهداری یا انتقال.
                </p>
                <button
                  type="button"
                  onClick={handleExportBackup}
                  className="w-full py-2.5 px-4 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 rounded-xl font-bold transition flex items-center justify-center gap-2"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>دانلود پشتیبان تنظیمات (JSON)</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
