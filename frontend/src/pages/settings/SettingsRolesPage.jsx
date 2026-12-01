import React, { useState, useMemo } from 'react';
import { useApp } from '../../contexts/AppContext';
import { authApi } from '../../api/client';
import {
  RBAC_PAGE_CATALOG,
  RBAC_ACTION_CATALOG,
  ROLE_COLOR_OPTIONS,
  getRoleColorStyle,
} from '../../data/rbacCatalog';
import {
  ShieldCheck,
  Lock,
  RotateCcw,
  Key,
  Layers,
  Plus,
  Edit2,
  Trash2,
  Copy,
  Search,
  Users,
  CheckSquare,
  Square,
  Save,
} from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Modal from '../../components/ui/Modal';

export default function SettingsRolesPage() {
  const { roles, refreshRoles, showToast } = useApp();

  const [selectedRoleKey, setSelectedRoleKey] = useState('storekeeper');
  const [viewTab, setViewTab] = useState('editor'); // 'editor' | 'matrix'
  const [filterQuery, setFilterQuery] = useState('');
  const [savingRoleKey, setSavingRoleKey] = useState(null);
  const [resetting, setResetting] = useState(false);

  // Local editable overrides of role permissions keyed by role.key
  const [draftOverrides, setDraftOverrides] = useState({});

  // Create / Edit Role Modal state
  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState(null);
  const [roleForm, setRoleForm] = useState({
    name: '',
    key: '',
    description: '',
    color: 'blue',
    templateKey: '',
  });
  const [submittingRole, setSubmittingRole] = useState(false);

  const draftPerms = useMemo(() => {
    const map = {};
    for (const r of roles) {
      map[r.key] = draftOverrides[r.key] || {
        page_permissions: [...(r.page_permissions || [])],
        action_permissions: { ...(r.action_permissions || {}) },
      };
    }
    return map;
  }, [roles, draftOverrides]);

  const setDraftPerms = (updater) => {
    setDraftOverrides((prevOverrides) => {
      const base = {};
      for (const r of roles) {
        base[r.key] = prevOverrides[r.key] || {
          page_permissions: [...(r.page_permissions || [])],
          action_permissions: { ...(r.action_permissions || {}) },
        };
      }
      return typeof updater === 'function' ? updater(base) : updater;
    });
  };

  const selectedRole = useMemo(
    () => roles.find((r) => r.key === selectedRoleKey) || roles[0],
    [roles, selectedRoleKey]
  );

  const selectedDraft = useMemo(() => {
    if (!selectedRole) return { page_permissions: [], action_permissions: {} };
    return (
      draftPerms[selectedRole.key] || {
        page_permissions: selectedRole.page_permissions || [],
        action_permissions: selectedRole.action_permissions || {},
      }
    );
  }, [draftPerms, selectedRole]);

  const isDirty = (role) => {
    const draft = draftPerms[role.key];
    if (!draft) return false;
    const origPages = [...(role.page_permissions || [])].sort().join(',');
    const draftPages = [...(draft.page_permissions || [])].sort().join(',');
    if (origPages !== draftPages) return true;
    return JSON.stringify(role.action_permissions || {}) !== JSON.stringify(draft.action_permissions || {});
  };

  // Group pages by module
  const groupedPages = useMemo(() => {
    const q = filterQuery.trim().toLowerCase();
    const groups = [];
    const byModule = new Map();
    for (const pg of RBAC_PAGE_CATALOG) {
      if (q && !pg.label.toLowerCase().includes(q) && !pg.module.toLowerCase().includes(q) && !pg.pageKey.toLowerCase().includes(q)) {
        continue;
      }
      if (!byModule.has(pg.module)) {
        const entry = { module: pg.module, pages: [] };
        byModule.set(pg.module, entry);
        groups.push(entry);
      }
      byModule.get(pg.module).pages.push(pg);
    }
    return groups;
  }, [filterQuery]);

  const filteredActions = useMemo(() => {
    const q = filterQuery.trim().toLowerCase();
    if (!q) return RBAC_ACTION_CATALOG;
    return RBAC_ACTION_CATALOG.filter(
      (a) =>
        a.label.toLowerCase().includes(q) ||
        a.scope.toLowerCase().includes(q) ||
        a.actionKey.toLowerCase().includes(q)
    );
  }, [filterQuery]);

  const togglePageForRole = (roleObj, pageKey) => {
    if (roleObj.is_locked) return;
    setDraftPerms((prev) => {
      const current = prev[roleObj.key] || { page_permissions: [], action_permissions: {} };
      const exists = current.page_permissions.includes(pageKey);
      const updatedPages = exists
        ? current.page_permissions.filter((k) => k !== pageKey)
        : [...current.page_permissions, pageKey];
      return {
        ...prev,
        [roleObj.key]: { ...current, page_permissions: updatedPages },
      };
    });
  };

  const toggleModuleForRole = (roleObj, pages) => {
    if (roleObj.is_locked) return;
    const keys = pages.map((p) => p.pageKey);
    setDraftPerms((prev) => {
      const current = prev[roleObj.key] || { page_permissions: [], action_permissions: {} };
      const allSelected = keys.every((k) => current.page_permissions.includes(k));
      const nextPages = allSelected
        ? current.page_permissions.filter((k) => !keys.includes(k))
        : Array.from(new Set([...current.page_permissions, ...keys]));
      return {
        ...prev,
        [roleObj.key]: { ...current, page_permissions: nextPages },
      };
    });
  };

  const setAllPagesForSelected = (grantAll) => {
    if (!selectedRole || selectedRole.is_locked) return;
    setDraftPerms((prev) => ({
      ...prev,
      [selectedRole.key]: {
        ...(prev[selectedRole.key] || {}),
        page_permissions: grantAll ? RBAC_PAGE_CATALOG.map((p) => p.pageKey) : [],
      },
    }));
  };

  const toggleActionForRole = (roleObj, actionKey) => {
    if (roleObj.is_locked) return;
    setDraftPerms((prev) => {
      const current = prev[roleObj.key] || { page_permissions: [], action_permissions: {} };
      return {
        ...prev,
        [roleObj.key]: {
          ...current,
          action_permissions: {
            ...current.action_permissions,
            [actionKey]: !current.action_permissions?.[actionKey],
          },
        },
      };
    });
  };

  const handleSaveRolePermissions = async (roleObj) => {
    if (!roleObj || roleObj.is_locked) return;
    const payload = draftPerms[roleObj.key];
    if (!payload) return;

    setSavingRoleKey(roleObj.key);
    try {
      await authApi.updateRole(roleObj.id, {
        page_permissions: payload.page_permissions,
        action_permissions: payload.action_permissions,
      });
      await refreshRoles();
      setDraftOverrides((prev) => {
        const next = { ...prev };
        delete next[roleObj.key];
        return next;
      });
      showToast(`سطوح دسترسی نقش «${roleObj.name}» با موفقیت ذخیره شد.`);
    } catch {
      showToast('خطا در ذخیره دسترسی‌های نقش', 'error');
    } finally {
      setSavingRoleKey(null);
    }
  };

  const handleSaveAllDirty = async () => {
    const dirtyRoles = roles.filter((r) => !r.is_locked && isDirty(r));
    if (dirtyRoles.length === 0) {
      showToast('تغییر ذخیره‌نشده‌ای در ماتریس وجود ندارد.', 'info');
      return;
    }
    setSavingRoleKey('__all__');
    try {
      for (const r of dirtyRoles) {
        const payload = draftPerms[r.key];
        await authApi.updateRole(r.id, {
          page_permissions: payload.page_permissions,
          action_permissions: payload.action_permissions,
        });
      }
      await refreshRoles();
      setDraftOverrides({});
      showToast(`تغییرات ${dirtyRoles.length} نقش با موفقیت در پایگاه داده ثبت شد.`);
    } catch {
      showToast('خطا در ذخیره دسته‌ای ماتریس دسترسی', 'error');
    } finally {
      setSavingRoleKey(null);
    }
  };

  const handleResetDefaults = async () => {
    setResetting(true);
    try {
      await authApi.resetDefaultRoles();
      await refreshRoles();
      setDraftOverrides({});
      showToast('نقش‌ها و ماتریس استاندارد سامانه بازنشانی شد.', 'info');
    } catch {
      showToast('خطا در بازنشانی نقش‌های پیش‌فرض', 'error');
    } finally {
      setResetting(false);
    }
  };

  const openCreateRoleModal = (cloneFromRole = null) => {
    setEditingRole(null);
    setRoleForm({
      name: cloneFromRole ? `کپی ${cloneFromRole.name}` : '',
      key: cloneFromRole ? `${cloneFromRole.key}_custom` : '',
      description: cloneFromRole ? cloneFromRole.description : '',
      color: cloneFromRole ? cloneFromRole.color : 'indigo',
      templateKey: cloneFromRole ? cloneFromRole.key : '',
    });
    setRoleModalOpen(true);
  };

  const openEditRoleModal = (roleObj) => {
    setEditingRole(roleObj);
    setRoleForm({
      name: roleObj.name,
      key: roleObj.key,
      description: roleObj.description || '',
      color: roleObj.color || 'blue',
      templateKey: '',
    });
    setRoleModalOpen(true);
  };

  const handleSaveRoleMeta = async (e) => {
    e.preventDefault();
    const trimmedName = roleForm.name.trim();
    const trimmedKey = roleForm.key.trim().toLowerCase();

    if (!trimmedName || !trimmedKey) {
      showToast('لطفاً عنوان فارسی و کد یکتای نقش را وارد کنید.', 'error');
      return;
    }
    if (!/^[a-z0-9_-]{2,50}$/.test(trimmedKey)) {
      showToast('کد نقش باید فقط شامل حروف انگلیسی، عدد، خط تیره یا زیرخط باشد (حداقل ۲ کاراکتر).', 'error');
      return;
    }

    setSubmittingRole(true);
    try {
      if (editingRole) {
        await authApi.updateRole(editingRole.id, {
          name: trimmedName,
          ...(editingRole.is_locked ? {} : { key: trimmedKey }),
          description: roleForm.description.trim(),
          color: roleForm.color,
        });
        await refreshRoles();
        setSelectedRoleKey(editingRole.is_locked ? editingRole.key : trimmedKey);
        showToast(`مشخصات نقش «${trimmedName}» به‌روزرسانی شد.`);
      } else {
        const templateRole = roles.find((r) => r.key === roleForm.templateKey);
        const res = await authApi.createRole({
          name: trimmedName,
          key: trimmedKey,
          description: roleForm.description.trim(),
          color: roleForm.color,
          page_permissions: templateRole ? [...(templateRole.page_permissions || [])] : ['dashboard'],
          action_permissions: templateRole ? { ...(templateRole.action_permissions || {}) } : {},
          sort_order: roles.length + 1,
        });
        await refreshRoles();
        setSelectedRoleKey(res.data.key);
        showToast(`نقش جدید «${trimmedName}» با موفقیت تعریف شد. اکنون دسترسی‌های آن را تنظیم کنید.`);
      }
      setRoleModalOpen(false);
    } catch (err) {
      const detail =
        err?.response?.data?.key?.[0] ||
        err?.response?.data?.detail ||
        'خطا در ثبت اطلاعات نقش (ممکن است کد نقش تکراری باشد)';
      showToast(detail, 'error');
    } finally {
      setSubmittingRole(false);
    }
  };

  const handleDeleteRole = async (roleObj) => {
    if (roleObj.is_locked) return;
    try {
      await authApi.deleteRole(roleObj.id);
      await refreshRoles();
      showToast(`نقش «${roleObj.name}» حذف شد.`, 'info');
    } catch (err) {
      const detail = err?.response?.data?.detail || 'امکان حذف این نقش وجود ندارد.';
      showToast(detail, 'error');
    }
  };

  const dirtyCount = roles.filter((r) => !r.is_locked && isDirty(r)).length;

  return (
    <div className="space-y-6">
      <PageHeader
        icon="fa-shield-virus"
        tone="indigo"
        title="مدیریت نقش‌ها و سطوح دسترسی"
        badge={`${roles.length.toLocaleString('fa-IR')} نقش تعریف‌شده`}
        subtitle="تعریف نقش‌های سازمانی سفارشی، ویرایش دسترسی به صفحات و مجوزهای عملیاتی برای هر نقش و مقایسه ماتریس کل سامانه"
        actions={
          <>
            <button
              type="button"
              disabled={resetting}
              onClick={handleResetDefaults}
              className="px-3.5 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-200 rounded-xl text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>بازنشانی پیش‌فرض‌ها</span>
            </button>
            <button
              type="button"
              onClick={() => openCreateRoleModal(null)}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs transition flex items-center gap-1.5 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>تعریف نقش جدید</span>
            </button>
            {dirtyCount > 0 && (
              <button
                type="button"
                disabled={savingRoleKey === '__all__'}
                onClick={handleSaveAllDirty}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-xs transition flex items-center gap-1.5 whitespace-nowrap"
              >
                <Save className="w-4 h-4" aria-hidden="true" />
                <span>ذخیره همه تغییرات ({dirtyCount.toLocaleString('fa-IR')})</span>
              </button>
            )}
          </>
        }
      />

      {/* Dynamic Role Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 text-xs">
        {roles.map((role) => {
          const style = getRoleColorStyle(role.color);
          const isSelected = selectedRole?.key === role.key;
          const draft = draftPerms[role.key] || role;
          const pagesCount = role.is_locked
            ? RBAC_PAGE_CATALOG.length
            : (draft.page_permissions || []).length;
          const actionsCount = role.is_locked
            ? RBAC_ACTION_CATALOG.length
            : Object.values(draft.action_permissions || {}).filter(Boolean).length;
          const modified = !role.is_locked && isDirty(role);

          return (
            <div
              key={role.key}
              className={`rounded-2xl p-4 border transition flex flex-col justify-between gap-3 ${
                isSelected
                  ? 'bg-indigo-50/40 dark:bg-indigo-950/30 border-indigo-500 ring-2 ring-indigo-500/20 shadow-sm'
                  : `bg-white dark:bg-slate-900 ${style.border} hover:border-indigo-300 dark:hover:border-indigo-700 shadow-xs`
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedRoleKey(role.key)}
                    className="text-right flex-1 min-w-0 group"
                  >
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${style.dot}`} aria-hidden="true" />
                      <span className="font-black text-sm text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition truncate">
                        {role.name}
                      </span>
                      <span dir="ltr" className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                        {role.key}
                      </span>
                    </div>
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    {role.is_locked ? (
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 text-[10px] font-bold flex items-center gap-1">
                        <Lock className="w-3 h-3" aria-hidden="true" /> قفل
                      </span>
                    ) : (
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${style.badge}`}>
                        {role.is_system ? 'سیستمی' : 'سفارشی'}
                      </span>
                    )}
                  </div>
                </div>

                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-2 min-h-[2.25rem]">
                  {role.description || 'بدون توضیح تکمیلی — برای تنظیم سطوح دسترسی این کارت را انتخاب کنید.'}
                </p>
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400 font-bold">
                  <span title="تعداد صفحات مجاز">{pagesCount.toLocaleString('fa-IR')} صفحه</span>
                  <span>•</span>
                  <span title="تعداد مجوزهای عملیاتی">{actionsCount.toLocaleString('fa-IR')} عملیات</span>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1" title="کاربران دارای این نقش">
                    <Users className="w-3 h-3" aria-hidden="true" />
                    {Number(role.user_count || 0).toLocaleString('fa-IR')}
                  </span>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditRoleModal(role)}
                    aria-label={`ویرایش مشخصات ${role.name}`}
                    title="ویرایش عنوان و توضیحات نقش"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                  >
                    <Edit2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openCreateRoleModal(role)}
                    aria-label={`ساخت نقش جدید با الگوی ${role.name}`}
                    title="ایجاد نقش جدید با کپی دسترسی‌های این نقش"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                  >
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  {!role.is_locked && (
                    <button
                      type="button"
                      onClick={() => handleDeleteRole(role)}
                      aria-label={`حذف نقش ${role.name}`}
                      title="حذف نقش"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>

              {modified && (
                <button
                  type="button"
                  disabled={savingRoleKey === role.key}
                  onClick={() => handleSaveRolePermissions(role)}
                  className="w-full py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold transition flex items-center justify-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{savingRoleKey === role.key ? 'در حال ذخیره...' : 'ذخیره تغییرات این نقش'}</span>
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* View Switcher Tablist + Search Toolbar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-3 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div role="tablist" aria-label="حالت ویرایش سطوح دسترسی" className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
          <button
            type="button"
            role="tab"
            id="tab-role-editor"
            aria-selected={viewTab === 'editor'}
            onClick={() => setViewTab('editor')}
            className={`px-3.5 py-1.5 rounded-lg font-bold transition ${
              viewTab === 'editor'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            تنظیم دقیق نقش انتخاب‌شده
          </button>
          <button
            type="button"
            role="tab"
            id="tab-role-matrix"
            aria-selected={viewTab === 'matrix'}
            onClick={() => setViewTab('matrix')}
            className={`px-3.5 py-1.5 rounded-lg font-bold transition ${
              viewTab === 'matrix'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            نمای ماتریس مقایسه‌ای همه نقش‌ها
          </button>
        </div>

        <search className="relative flex-1 min-w-[200px] sm:max-w-xs">
          <input
            type="search"
            aria-label="جستجوی صفحه یا مجوز"
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
            placeholder="جستجو در ماژول‌ها، صفحات یا مجوزها..."
            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-indigo-500 rounded-xl pr-8 pl-3 py-2 outline-none text-xs dark:text-slate-100"
          />
          <Search className="w-4 h-4 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
        </search>
      </div>

      {/* PANEL 1: Single Role Inspector / Editor */}
      {selectedRole && (
        <div role="tabpanel" aria-labelledby="tab-role-editor" hidden={viewTab !== 'editor'}>
          <div className="space-y-5 text-xs">
            {/* Active Role Toolbar */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className={`w-3 h-3 rounded-full ${getRoleColorStyle(selectedRole.color).dot}`} aria-hidden="true" />
                <div>
                  <div className="font-black text-sm text-slate-900 dark:text-white">
                    پیکربندی دسترسی‌های نقش: {selectedRole.name}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {selectedRole.is_locked
                      ? 'این نقش به عنوان مدیر کل قفل شده و همیشه دارای تمام مجوزهای سامانه است.'
                      : 'دسترسی صفحات و مجوزهای عملیاتی مورد نیاز این نقش را انتخاب و ذخیره کنید.'}
                  </div>
                </div>
              </div>

              {!selectedRole.is_locked && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setAllPagesForSelected(true)}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 font-bold text-slate-700 dark:text-slate-200 transition flex items-center gap-1.5"
                  >
                    <CheckSquare className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                    <span>انتخاب همه صفحات</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAllPagesForSelected(false)}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 font-bold text-slate-700 dark:text-slate-200 transition flex items-center gap-1.5"
                  >
                    <Square className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                    <span>پاک کردن همه</span>
                  </button>
                  <button
                    type="button"
                    disabled={savingRoleKey === selectedRole.key}
                    onClick={() => handleSaveRolePermissions(selectedRole)}
                    className="px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold shadow-xs transition flex items-center gap-1.5"
                  >
                    <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                    <span>{savingRoleKey === selectedRole.key ? 'در حال ذخیره...' : `ذخیره دسترسی‌های «${selectedRole.name}»`}</span>
                  </button>
                </div>
              )}
            </div>

            {/* Grouped Pages Checkboxes */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs space-y-4">
              <div className="font-black text-sm text-slate-900 dark:text-white flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                <Layers className="w-4 h-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                <span>الف) دسترسی به صفحات و ماژول‌های سامانه</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {groupedPages.map((grp) => {
                  const allInGroupChecked =
                    selectedRole.is_locked ||
                    grp.pages.every((p) => selectedDraft.page_permissions.includes(p.pageKey));
                  return (
                    <div
                      key={grp.module}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 p-3.5 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/80 dark:border-slate-700/80">
                        <span className="font-black text-slate-800 dark:text-slate-100">{grp.module}</span>
                        <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={allInGroupChecked}
                            disabled={selectedRole.is_locked}
                            onChange={() => toggleModuleForRole(selectedRole, grp.pages)}
                            className="w-3.5 h-3.5 accent-indigo-600 rounded"
                          />
                          <span>همه ماژول</span>
                        </label>
                      </div>

                      <div className="space-y-1.5">
                        {grp.pages.map((pg) => {
                          const checked =
                            selectedRole.is_locked || selectedDraft.page_permissions.includes(pg.pageKey);
                          return (
                            <label
                              key={pg.pageKey}
                              className={`flex items-center justify-between gap-2 p-2 rounded-lg transition ${
                                selectedRole.is_locked
                                  ? 'opacity-80 cursor-not-allowed'
                                  : 'hover:bg-white dark:hover:bg-slate-800 cursor-pointer'
                              }`}
                            >
                              <span className="font-medium text-slate-700 dark:text-slate-200">{pg.label}</span>
                              <input
                                type="checkbox"
                                checked={checked}
                                disabled={selectedRole.is_locked}
                                onChange={() => togglePageForRole(selectedRole, pg.pageKey)}
                                className="w-4 h-4 accent-indigo-600 rounded shrink-0"
                              />
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Operational Actions */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs space-y-4">
              <div className="font-black text-sm text-slate-900 dark:text-white flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                <Key className="w-4 h-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                <span>ب) مجوزهای عملیاتی و کنترلی حساس</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {filteredActions.map((act) => {
                  const checked =
                    selectedRole.is_locked || Boolean(selectedDraft.action_permissions?.[act.actionKey]);
                  return (
                    <label
                      key={act.actionKey}
                      className={`flex items-start justify-between gap-3 p-3 rounded-xl border transition ${
                        checked
                          ? 'bg-indigo-50/40 dark:bg-indigo-950/20 border-indigo-200 dark:border-indigo-800/70'
                          : 'bg-slate-50/60 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800'
                      } ${selectedRole.is_locked ? 'cursor-not-allowed opacity-85' : 'cursor-pointer'}`}
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-slate-800 dark:text-slate-100">{act.label}</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{act.scope}</div>
                      </div>
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={selectedRole.is_locked}
                        onChange={() => toggleActionForRole(selectedRole, act.actionKey)}
                        className="w-4 h-4 accent-indigo-600 rounded mt-0.5 shrink-0"
                      />
                    </label>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PANEL 2: Comparison Matrix Table */}
      <div role="tabpanel" aria-labelledby="tab-role-matrix" hidden={viewTab !== 'matrix'}>
        <div className="space-y-5 text-xs">
          {/* Matrix A: Pages */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="p-4 bg-slate-50/70 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div className="font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                <span>ماتریس مقایسه‌ای دسترسی به صفحات</span>
              </div>
              {dirtyCount > 0 && (
                <button
                  type="button"
                  onClick={handleSaveAllDirty}
                  className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold transition flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>ذخیره تغییرات ماتریس</span>
                </button>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-50/80 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th scope="col" className="p-3.5 font-bold whitespace-nowrap">ماژول</th>
                    <th scope="col" className="p-3.5 font-bold min-w-[200px]">صفحه</th>
                    {roles.map((r) => (
                      <th key={r.key} scope="col" className="p-3.5 font-bold text-center whitespace-nowrap min-w-[110px]">
                        <span>{r.name}</span>
                        {r.is_locked && <Lock className="w-3 h-3 inline mr-1 text-amber-500" aria-hidden="true" />}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                  {RBAC_PAGE_CATALOG.filter((pg) => {
                    const q = filterQuery.trim().toLowerCase();
                    return !q || pg.label.toLowerCase().includes(q) || pg.module.toLowerCase().includes(q);
                  }).map((pg) => (
                    <tr key={pg.pageKey} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition">
                      <td className="p-3 text-slate-500 dark:text-slate-400 whitespace-nowrap">{pg.module}</td>
                      <td className="p-3 font-bold text-slate-800 dark:text-slate-100">{pg.label}</td>
                      {roles.map((r) => {
                        const draft = draftPerms[r.key] || r;
                        const checked = r.is_locked || (draft.page_permissions || []).includes(pg.pageKey);
                        return (
                          <td key={r.key} className="p-3 text-center">
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={r.is_locked}
                              aria-label={`دسترسی ${r.name} به ${pg.label}`}
                              onChange={() => togglePageForRole(r, pg.pageKey)}
                              className={`w-4 h-4 accent-indigo-600 rounded ${
                                r.is_locked ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'
                              }`}
                            />
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Matrix B: Actions */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="p-4 bg-slate-50/70 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Key className="w-4 h-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
              <span>ماتریس مقایسه‌ای مجوزهای عملیاتی</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-50/80 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th scope="col" className="p-3.5 font-bold min-w-[200px]">عملیات / مجوز کلیدی</th>
                    <th scope="col" className="p-3.5 font-bold whitespace-nowrap">دامنه</th>
                    {roles.map((r) => (
                      <th key={r.key} scope="col" className="p-3.5 font-bold text-center whitespace-nowrap min-w-[110px]">
                        {r.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                  {filteredActions.map((act) => (
                    <tr key={act.actionKey} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition">
                      <td className="p-3 font-bold text-slate-800 dark:text-slate-100">{act.label}</td>
                      <td className="p-3 text-slate-500 dark:text-slate-400 whitespace-nowrap">{act.scope}</td>
                      {roles.map((r) => {
                        const draft = draftPerms[r.key] || r;
                        const checked = r.is_locked || Boolean(draft.action_permissions?.[act.actionKey]);
                        return (
                          <td key={r.key} className="p-3 text-center">
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={r.is_locked}
                              aria-label={`مجوز ${r.name} برای ${act.label}`}
                              onChange={() => toggleActionForRole(r, act.actionKey)}
                              className={`w-4 h-4 accent-indigo-600 rounded ${
                                r.is_locked ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'
                              }`}
                            />
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Create / Edit Role Modal */}
      <Modal
        open={roleModalOpen}
        onClose={() => setRoleModalOpen(false)}
        title={editingRole ? `ویرایش نقش «${editingRole.name}»` : 'تعریف نقش جدید در سامانه'}
        maxWidth="md"
      >
        <form onSubmit={handleSaveRoleMeta} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="role-name" className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                عنوان فارسی نقش <span className="text-rose-500">*</span>
              </label>
              <input
                id="role-name"
                name="name"
                type="text"
                required
                placeholder="مثلاً: سرپرست کنترل کیفیت"
                value={roleForm.name}
                onChange={(e) => setRoleForm((prev) => ({ ...prev, name: e.target.value }))}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 font-bold outline-none focus:border-indigo-500 dark:text-slate-100"
              />
            </div>

            <div>
              <label htmlFor="role-key" className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                شناسه یکتا (انگلیسی) <span className="text-rose-500">*</span>
              </label>
              <input
                id="role-key"
                name="key"
                type="text"
                required
                dir="ltr"
                disabled={Boolean(editingRole?.is_locked)}
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="qc_supervisor"
                value={roleForm.key}
                onChange={(e) => setRoleForm((prev) => ({ ...prev, key: e.target.value }))}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 disabled:opacity-60 rounded-xl p-2.5 font-mono font-bold text-center outline-none focus:border-indigo-500 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label htmlFor="role-desc" className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              شرح وظایف و توضیحات
            </label>
            <textarea
              id="role-desc"
              name="description"
              rows={2}
              placeholder="محدوده مسئولیت‌ها و اختیارات این نقش..."
              value={roleForm.description}
              onChange={(e) => setRoleForm((prev) => ({ ...prev, description: e.target.value }))}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 outline-none focus:border-indigo-500 dark:text-slate-100"
            />
          </div>

          <fieldset>
            <legend className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              رنگ نشانگر نقش
            </legend>
            <div className="grid grid-cols-4 gap-2">
              {ROLE_COLOR_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setRoleForm((prev) => ({ ...prev, color: opt.id }))}
                  aria-pressed={roleForm.color === opt.id}
                  className={`flex items-center gap-1.5 px-2.5 py-2 rounded-xl border text-[11px] font-bold transition ${
                    roleForm.color === opt.id
                      ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${opt.dot}`} aria-hidden="true" />
                  <span className="truncate">{opt.label}</span>
                </button>
              ))}
            </div>
          </fieldset>

          {!editingRole && (
            <div>
              <label htmlFor="role-template" className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                الگوی اولیه سطوح دسترسی (اختیاری)
              </label>
              <select
                id="role-template"
                name="templateKey"
                value={roleForm.templateKey}
                onChange={(e) => setRoleForm((prev) => ({ ...prev, templateKey: e.target.value }))}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 font-bold outline-none focus:border-indigo-500 dark:text-slate-100"
              >
                <option value="">شروع پایه (فقط پیشخوان عملیات)</option>
                {roles.map((r) => (
                  <option key={r.key} value={r.key}>
                    کپی از دسترسی‌های «{r.name}»
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setRoleModalOpen(false)}
              className="px-4 py-2 rounded-xl font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              انصراف
            </button>
            <button
              type="submit"
              disabled={submittingRole}
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl font-bold shadow-xs transition"
            >
              {submittingRole ? 'در حال ثبت...' : editingRole ? 'ذخیره تغییرات نقش' : 'ایجاد نقش جدید'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
