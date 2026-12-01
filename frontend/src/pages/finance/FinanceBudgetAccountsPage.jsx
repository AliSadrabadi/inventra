import React, { useState, useEffect } from 'react';
import { financeApi } from '../../api/client';
import { useApp } from '../../contexts/AppContext';
import PageHeader from '../../components/ui/PageHeader';
import Modal from '../../components/ui/Modal';
import ConfirmModal from '../../components/ui/ConfirmModal';
import EmptyState from '../../components/ui/EmptyState';
import { CardGridSkeleton, TableSkeleton } from '../../components/ui/TableSkeleton';

const INITIAL_BANK = {
  name: '',
  bank_name: 'بانک ملی ایران',
  account_number: '',
  card_number: '',
  iban: '',
  balance: 100000000,
};

const INITIAL_COA = {
  code: '',
  name: '',
  account_type: 'asset',
  nature: 'debtor',
  balance: 0,
};

const FinanceBudgetAccountsPage = () => {
  const { showToast } = useApp();
  const [banks, setBanks] = useState([]);
  const [coa, setCoa] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isAddBankModal, setIsAddBankModal] = useState(false);
  const [isAddCoaModal, setIsAddCoaModal] = useState(false);
  const [editingBank, setEditingBank] = useState(null);
  const [editingCoa, setEditingCoa] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null); // { type: 'bank' | 'coa', item }
  const [deleting, setDeleting] = useState(false);
  const [newBank, setNewBank] = useState(INITIAL_BANK);
  const [newCoa, setNewCoa] = useState(INITIAL_COA);

  const loadData = async () => {
    setLoading(true);
    try {
      const [bankRes, coaRes] = await Promise.all([
        financeApi.getBanks(),
        financeApi.getCoa(),
      ]);
      setBanks(bankRes.data);
      setCoa(coaRes.data);
    } catch (err) {
      console.error(err);
      showToast('خطا در بارگذاری اطلاعات مالی', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreateBankModal = () => {
    setEditingBank(null);
    setNewBank(INITIAL_BANK);
    setIsAddBankModal(true);
  };

  const openEditBankModal = (bank) => {
    setEditingBank(bank);
    setNewBank({
      name: bank.name || '',
      bank_name: bank.bank_name || '',
      account_number: bank.account_number || '',
      card_number: bank.card_number || '',
      iban: bank.iban || '',
      balance: bank.balance ?? 0,
    });
    setIsAddBankModal(true);
  };

  const openCreateCoaModal = () => {
    setEditingCoa(null);
    setNewCoa(INITIAL_COA);
    setIsAddCoaModal(true);
  };

  const openEditCoaModal = (item) => {
    setEditingCoa(item);
    setNewCoa({
      code: item.code || '',
      name: item.name || '',
      account_type: item.account_type || 'asset',
      nature: item.nature || 'debtor',
      balance: item.balance ?? 0,
    });
    setIsAddCoaModal(true);
  };

  const handleSaveBank = async (e) => {
    e.preventDefault();
    try {
      if (editingBank) {
        await financeApi.updateBank(editingBank.id, newBank);
        showToast('اطلاعات حساب بانکی با موفقیت ویرایش شد.');
      } else {
        await financeApi.createBank(newBank);
        showToast('حساب بانکی جدید با موفقیت اضافه شد.');
      }
      setIsAddBankModal(false);
      setEditingBank(null);
      setNewBank(INITIAL_BANK);
      loadData();
    } catch (err) {
      console.error(err);
      showToast(editingBank ? 'خطا در ویرایش حساب بانکی' : 'خطا در ایجاد حساب بانکی', 'error');
    }
  };

  const handleSaveCoa = async (e) => {
    e.preventDefault();
    try {
      if (editingCoa) {
        await financeApi.updateCoa(editingCoa.id, newCoa);
        showToast(`سرفصل «${newCoa.name}» با موفقیت ویرایش شد.`);
      } else {
        await financeApi.createCoa(newCoa);
        showToast(`سرفصل حسابداری «${newCoa.name}» با موفقیت تعریف شد.`);
      }
      setIsAddCoaModal(false);
      setEditingCoa(null);
      setNewCoa(INITIAL_COA);
      loadData();
    } catch (err) {
      console.error(err);
      showToast(editingCoa ? 'خطا در ویرایش سرفصل حسابداری' : 'خطا در تعریف سرفصل حسابداری', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.type === 'bank') {
        await financeApi.deleteBank(deleteTarget.item.id);
        showToast(`حساب بانکی «${deleteTarget.item.name}» حذف شد.`, 'info');
      } else {
        await financeApi.deleteCoa(deleteTarget.item.id);
        showToast(`سرفصل «${deleteTarget.item.name}» حذف شد.`, 'info');
      }
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      console.error(err);
      showToast('خطا در حذف مورد انتخاب‌شده', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon="fa-money-check-dollar"
        tone="emerald"
        title="حساب‌های بانکی، بودجه و کدینگ مالی (Chart of Accounts)"
        subtitle="سرفصل‌های حسابداری سازمانی، حساب‌های امانی خیرین، اعتبارات دولتی بحران و دفاتر معین"
        actions={
          <>
            <button
              type="button"
              onClick={openCreateBankModal}
              className="px-3.5 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap"
            >
              <i className="fa-solid fa-plus text-[10px]" aria-hidden="true"></i>
              <span>افزودن حساب بانکی</span>
            </button>
            <button
              type="button"
              onClick={openCreateCoaModal}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow-xs whitespace-nowrap"
            >
              <i className="fa-solid fa-plus text-[11px]" aria-hidden="true"></i>
              <span>تعریف سرفصل حسابداری</span>
            </button>
          </>
        }
      />

      {/* Bank Accounts Cards */}
      {loading ? (
        <CardGridSkeleton count={3} />
      ) : banks.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs">
          <EmptyState
            compact
            icon="fa-building-columns"
            title="حساب بانکی ثبت نشده است"
            description="برای مدیریت منابع مالی و اعتبارات امدادی، یک حساب بانکی جدید اضافه کنید."
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {banks.map((b) => (
            <div
              key={b.id}
              className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-[11px] font-bold text-slate-400">{b.bank_name}</span>
                  <div className="font-black text-xs text-slate-900 dark:text-white mt-0.5 leading-snug">{b.name}</div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditBankModal(b)}
                    aria-label={`ویرایش حساب ${b.name}`}
                    title="ویرایش حساب بانکی"
                    className="w-8 h-8 rounded-lg text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center transition"
                  >
                    <i className="fa-solid fa-pen-to-square text-xs" aria-hidden="true"></i>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget({ type: 'bank', item: b })}
                    aria-label={`حذف حساب ${b.name}`}
                    title="حذف حساب بانکی"
                    className="w-8 h-8 rounded-lg text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center transition"
                  >
                    <i className="fa-solid fa-trash-can text-xs" aria-hidden="true"></i>
                  </button>
                </div>
              </div>

              <div className="text-xl font-black text-emerald-600 dark:text-emerald-400 pt-1 tabular-nums">
                {(b.balance || 0).toLocaleString('fa-IR')}{' '}
                <span className="text-xs font-normal text-slate-400">تومان</span>
              </div>

              <div className="space-y-1.5 text-[11px] text-slate-500 dark:text-slate-400 pt-2.5 border-t border-slate-100 dark:border-slate-800">
                <div className="flex justify-between gap-2">
                  <span>شماره حساب:</span>
                  <span dir="ltr" className="font-mono font-bold text-slate-700 dark:text-slate-300">{b.account_number}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span>شماره شبا:</span>
                  <span dir="ltr" className="font-mono text-slate-600 dark:text-slate-400 truncate">{b.iban || '-'}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span>شماره کارت:</span>
                  <span dir="ltr" className="font-mono text-slate-600 dark:text-slate-400">{b.card_number || '-'}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Chart of Accounts Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 font-black text-xs text-slate-800 dark:text-white flex items-center justify-between">
          <span>کدینگ سرفصل‌های حسابداری و مانده دفاتر معین</span>
          <span className="text-slate-500 dark:text-slate-400 text-[11px] tabular-nums">
            تعداد سرفصل‌ها: {coa.length.toLocaleString('fa-IR')}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-bold">
              <tr>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">کد سرفصل</th>
                <th scope="col" className="py-3 px-4">نام حساب معین</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">گروه دسته‌بندی</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">ماهیت حساب</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">حساب بانکی متصل</th>
                <th scope="col" className="py-3 px-4 whitespace-nowrap">مانده تراز (تومان)</th>
                <th scope="col" className="py-3 px-4 text-center whitespace-nowrap">عملیات</th>
              </tr>
            </thead>
            {loading ? (
              <TableSkeleton rows={5} cols={7} />
            ) : coa.length === 0 ? (
              <tbody>
                <tr>
                  <td colSpan={7}>
                    <EmptyState
                      compact
                      icon="fa-book"
                      title="سرفصل حسابداری تعریف نشده است"
                      description="اولین سرفصل حساب معین را از دکمه بالای صفحه ثبت کنید."
                    />
                  </td>
                </tr>
              </tbody>
            ) : (
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {coa.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition">
                    <td className="py-3 px-4 font-mono font-bold text-blue-600 dark:text-blue-400 whitespace-nowrap" dir="ltr">
                      {item.code}
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-900 dark:text-white min-w-[180px]">{item.name}</td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="inline-block px-2.5 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        {item.account_type === 'asset'
                          ? 'دارایی'
                          : item.account_type === 'liability'
                          ? 'بدهی'
                          : item.account_type === 'income'
                          ? 'درآمد و کمک‌ها'
                          : item.account_type === 'expense'
                          ? 'هزینه عملیاتی'
                          : 'سرمایه'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {item.nature === 'debtor' ? 'بدهکار' : 'بستانکار'}
                    </td>
                    <td className="py-3 px-4 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {item.bank_account_name || '-'}
                    </td>
                    <td className="py-3 px-4 font-black text-slate-900 dark:text-white whitespace-nowrap tabular-nums">
                      {(item.balance || 0).toLocaleString('fa-IR')}
                    </td>
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      <div className="inline-flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditCoaModal(item)}
                          aria-label={`ویرایش سرفصل ${item.name}`}
                          title="ویرایش سرفصل"
                          className="w-8 h-8 inline-flex items-center justify-center text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition"
                        >
                          <i className="fa-solid fa-pen-to-square" aria-hidden="true"></i>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget({ type: 'coa', item })}
                          aria-label={`حذف سرفصل ${item.name}`}
                          title="حذف سرفصل"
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

      {/* Add / Edit Bank Modal */}
      <Modal
        open={isAddBankModal}
        onClose={() => {
          setIsAddBankModal(false);
          setEditingBank(null);
        }}
        title={editingBank ? `ویرایش حساب «${editingBank.name}»` : 'افزودن حساب بانکی سازمانی'}
        maxWidth="md"
      >
        <form onSubmit={handleSaveBank} className="space-y-3.5 text-xs">
          <div>
            <label htmlFor="bnk-name" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              عنوان حساب
            </label>
            <input
              id="bnk-name"
              type="text"
              required
              placeholder="حساب ستاد بحران..."
              value={newBank.name}
              onChange={(e) => setNewBank({ ...newBank, name: e.target.value })}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-emerald-500 font-bold dark:text-slate-100"
            />
          </div>

          <div>
            <label htmlFor="bnk-bank" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              نام بانک عامل
            </label>
            <input
              id="bnk-bank"
              type="text"
              required
              value={newBank.bank_name}
              onChange={(e) => setNewBank({ ...newBank, bank_name: e.target.value })}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-emerald-500 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="bnk-acc" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                شماره حساب
              </label>
              <input
                id="bnk-acc"
                type="text"
                dir="ltr"
                required
                value={newBank.account_number}
                onChange={(e) => setNewBank({ ...newBank, account_number: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-emerald-500 font-mono text-left dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="bnk-bal" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                موجودی اولیه (تومان)
              </label>
              <input
                id="bnk-bal"
                type="number"
                value={newBank.balance}
                onChange={(e) => setNewBank({ ...newBank, balance: Number(e.target.value) })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-emerald-500 font-bold dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label htmlFor="bnk-iban" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              شماره شبا (IBAN)
            </label>
            <input
              id="bnk-iban"
              type="text"
              dir="ltr"
              placeholder="IR..."
              value={newBank.iban}
              onChange={(e) => setNewBank({ ...newBank, iban: e.target.value })}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-emerald-500 font-mono text-left dark:text-slate-100"
            />
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setIsAddBankModal(false);
                setEditingBank(null);
              }}
              className="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold transition"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold transition"
            >
              {editingBank ? 'ذخیره تغییرات' : 'افزودن حساب'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Add / Edit COA Modal */}
      <Modal
        open={isAddCoaModal}
        onClose={() => {
          setIsAddCoaModal(false);
          setEditingCoa(null);
        }}
        title={editingCoa ? `ویرایش سرفصل «${editingCoa.name}»` : 'تعریف سرفصل حسابداری جدید'}
        maxWidth="md"
      >
        <form onSubmit={handleSaveCoa} className="space-y-3.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="coa-code" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                کد سرفصل (مثلاً ۵۰۴۰)
              </label>
              <input
                id="coa-code"
                type="text"
                dir="ltr"
                required
                value={newCoa.code}
                onChange={(e) => setNewCoa({ ...newCoa, code: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-emerald-500 font-mono text-left dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="coa-nature" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                ماهیت حساب
              </label>
              <select
                id="coa-nature"
                value={newCoa.nature}
                onChange={(e) => setNewCoa({ ...newCoa, nature: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-emerald-500 font-bold dark:text-slate-100"
              >
                <option value="debtor">بدهکار</option>
                <option value="creditor">بستانکار</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="coa-name" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              نام و عنوان حساب معین
            </label>
            <input
              id="coa-name"
              type="text"
              required
              placeholder="هزینه‌های اقلام امدادی..."
              value={newCoa.name}
              onChange={(e) => setNewCoa({ ...newCoa, name: e.target.value })}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-emerald-500 font-bold dark:text-slate-100"
            />
          </div>

          <div>
            <label htmlFor="coa-type" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              گروه سرفصل
            </label>
            <select
              id="coa-type"
              value={newCoa.account_type}
              onChange={(e) => setNewCoa({ ...newCoa, account_type: e.target.value })}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-emerald-500 dark:text-slate-100"
            >
              <option value="asset">دارایی جاری و ثابت</option>
              <option value="liability">بدهی‌ها و تعهدات</option>
              <option value="income">درآمد و کمک‌های اهدایی</option>
              <option value="expense">هزینه‌های عملیاتی و لجستیک</option>
              <option value="equity">سرمایه و منابع خالص</option>
            </select>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setIsAddCoaModal(false);
                setEditingCoa(null);
              }}
              className="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold transition"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold transition"
            >
              {editingCoa ? 'ذخیره تغییرات' : 'ثبت سرفصل'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title={deleteTarget?.type === 'bank' ? 'حذف حساب بانکی' : 'حذف سرفصل حسابداری'}
        message={
          deleteTarget
            ? `آیا از حذف «${deleteTarget.item.name}» اطمینان دارید؟`
            : ''
        }
      />
    </div>
  );
};

export default FinanceBudgetAccountsPage;
