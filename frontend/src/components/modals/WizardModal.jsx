import React, { useState, useEffect } from 'react';
import { useApp } from '../../contexts/AppContext';
import { authApi } from '../../api/client';

const WizardModal = () => {
  const { isWizardOpen, setIsWizardOpen, orgConfig, setOrgConfig, showToast } = useApp();
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    org_name: '',
    branch_name: '',
    org_char: 'پ',
    phone: '',
    emergency_hotline: '۱۱۲',
    address: '',
    stamp_title: '',
    alert_threshold_low: 20,
    alert_threshold_expiry_days: 30,
    auto_fefo_enabled: true,
    sms_alerts_enabled: true,
  });

  useEffect(() => {
    if (orgConfig) {
      setFormData({
        org_name: orgConfig.org_name || '',
        branch_name: orgConfig.branch_name || '',
        org_char: orgConfig.org_char || 'پ',
        phone: orgConfig.phone || '',
        emergency_hotline: orgConfig.emergency_hotline || '۱۱۲',
        address: orgConfig.address || '',
        stamp_title: orgConfig.stamp_title || '',
        alert_threshold_low: orgConfig.alert_threshold_low || 20,
        alert_threshold_expiry_days: orgConfig.alert_threshold_expiry_days || 30,
        auto_fefo_enabled: orgConfig.auto_fefo_enabled ?? true,
        sms_alerts_enabled: orgConfig.sms_alerts_enabled ?? true,
      });
    }
  }, [orgConfig]);

  useEffect(() => {
    if (!isWizardOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setIsWizardOpen(false);
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isWizardOpen, setIsWizardOpen]);

  if (!isWizardOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await authApi.updateOrgConfig(orgConfig?.id || 1, formData);
      setOrgConfig(res.data);
      showToast('مشخصات و پیکربندی پایگاه امدادی با موفقیت در پایگاه داده ذخیره شد.');
      setIsWizardOpen(false);
    } catch (err) {
      console.error(err);
      showToast('خطا در ذخیره پیکربندی پایگاه', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="wizard-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) setIsWizardOpen(false);
      }}
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <i className="fa-solid fa-wand-magic-sparkles" aria-hidden="true"></i>
            </div>
            <div>
              <h3 id="wizard-modal-title" className="font-black text-sm text-slate-900 dark:text-white">
                پیکربندی هوشمند پایگاه امدادی
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                تنظیم مشخصات حقوقی، آدرس، سرخط هشدارها و قواعد تخصیص انبار
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsWizardOpen(false)}
            aria-label="بستن پنجره پیکربندی"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <i className="fa-solid fa-xmark text-sm" aria-hidden="true"></i>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="wiz-org-name" className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                نام سازمان / قرارگاه
              </label>
              <input
                id="wiz-org-name"
                type="text"
                required
                value={formData.org_name}
                onChange={(e) => setFormData({ ...formData, org_name: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-blue-500 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="wiz-branch-name" className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                نام شعبه یا قرارگاه عملیاتی
              </label>
              <input
                id="wiz-branch-name"
                type="text"
                required
                value={formData.branch_name}
                onChange={(e) => setFormData({ ...formData, branch_name: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-blue-500 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="wiz-org-char" className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                حرف نشان لوگو
              </label>
              <input
                id="wiz-org-char"
                type="text"
                maxLength={2}
                value={formData.org_char}
                onChange={(e) => setFormData({ ...formData, org_char: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-blue-500 text-center font-bold dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="wiz-phone" className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                تلفن ثابت قرارگاه
              </label>
              <input
                id="wiz-phone"
                type="text"
                dir="ltr"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-blue-500 font-mono text-left dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="wiz-hotline" className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                خط اضطراری بحران
              </label>
              <input
                id="wiz-hotline"
                type="text"
                dir="ltr"
                value={formData.emergency_hotline}
                onChange={(e) => setFormData({ ...formData, emergency_hotline: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-blue-500 font-mono text-center dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label htmlFor="wiz-address" className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              آدرس قرارگاه لجستیک مرکزی
            </label>
            <textarea
              id="wiz-address"
              rows={2}
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-blue-500 dark:text-slate-100"
            ></textarea>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="wiz-stamp" className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                عنوان مهر رسمی حواله‌ها
              </label>
              <input
                id="wiz-stamp"
                type="text"
                value={formData.stamp_title}
                onChange={(e) => setFormData({ ...formData, stamp_title: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-blue-500 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="wiz-threshold" className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                آستانه هشدار کم‌موجودی (٪)
              </label>
              <input
                id="wiz-threshold"
                type="number"
                value={formData.alert_threshold_low}
                onChange={(e) => setFormData({ ...formData, alert_threshold_low: Number(e.target.value) })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-blue-500 font-mono text-center dark:text-slate-100"
              />
            </div>
          </div>

          <div className="p-3.5 bg-slate-100 dark:bg-slate-800/70 rounded-xl space-y-2.5 border border-slate-200/70 dark:border-slate-700/70">
            <label htmlFor="fefo-toggle" className="flex items-center gap-2.5 font-bold text-slate-700 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                id="fefo-toggle"
                checked={formData.auto_fefo_enabled}
                onChange={(e) => setFormData({ ...formData, auto_fefo_enabled: e.target.checked })}
                className="w-4 h-4 rounded accent-blue-600"
              />
              <span>فعال‌سازی تخصیص هوشمند بر مبنای FEFO (نزدیک‌ترین تاریخ انقضا در اولویت خروج)</span>
            </label>
            <label htmlFor="sms-toggle" className="flex items-center gap-2.5 font-bold text-slate-700 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                id="sms-toggle"
                checked={formData.sms_alerts_enabled}
                onChange={(e) => setFormData({ ...formData, sms_alerts_enabled: e.target.checked })}
                className="w-4 h-4 rounded accent-blue-600"
              />
              <span>ارسال پیامک هشدارهای بحران به سرپرستان شیفت و رانندگان ناوگان</span>
            </label>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setIsWizardOpen(false)}
              className="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold transition"
            >
              انصراف
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white rounded-xl font-bold flex items-center gap-2 transition shadow-sm"
            >
              <i className="fa-solid fa-check" aria-hidden="true"></i>
              <span>{saving ? 'در حال ذخیره...' : 'ذخیره و اعمال تنظیمات پایگاه'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default WizardModal;
