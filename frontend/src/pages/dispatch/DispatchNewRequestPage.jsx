import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { dispatchApi, inventoryApi } from '../../api/client';
import { useApp } from '../../contexts/AppContext';
import PageHeader from '../../components/ui/PageHeader';

const DispatchNewRequestPage = () => {
  const navigate = useNavigate();
  const { showToast } = useApp();
  const [destinations, setDestinations] = useState([]);
  const [catalogItems, setCatalogItems] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const [headerForm, setHeaderForm] = useState({
    request_number: `REQ-1405-0${Math.floor(100 + Math.random() * 900)}`,
    destination: '',
    request_date: '1405/02/16',
    urgency: 'critical',
    allocation_method: 'FEFO',
    notes: 'نیاز فوری و اورژانسی برای اسکان و تغذیه آسیب‌دیدگان بحران.',
  });

  const [items, setItems] = useState([
    {
      item_name_raw: 'چادر امدادی تیپ ۴×۳ ستاد بحران',
      sku_raw: 'REL-TENT-4X3',
      requested_quantity: 50,
      uom: 'تخته',
    },
    {
      item_name_raw: 'پتوی امدادی دولایه ضدحریق گلبافت',
      sku_raw: 'REL-BLNK-WOOL',
      requested_quantity: 200,
      uom: 'تخته',
    },
  ]);

  useEffect(() => {
    Promise.all([
      dispatchApi.getDestinations(),
      inventoryApi.getCatalog(),
    ])
      .then(([destRes, catRes]) => {
        setDestinations(destRes.data);
        setCatalogItems(catRes.data);
        if (destRes.data.length > 0) {
          setHeaderForm((prev) => ({ ...prev, destination: prev.destination || destRes.data[0].id }));
        }
      })
      .catch((err) => {
        console.error(err);
        showToast('خطا در بارگذاری مقاصد و کاتالوگ اقلام', 'error');
      });
  }, []);

  const handleAddItemRow = () => {
    const defaultCat = catalogItems[2] || catalogItems[0] || {
      name: 'بسته جیره غذایی ۷۲ ساعته امدادی',
      sku: 'REL-FOOD-72H',
      uom_name: 'بسته',
    };
    setItems((prev) => [
      ...prev,
      {
        item_name_raw: defaultCat.name,
        sku_raw: defaultCat.sku,
        requested_quantity: 100,
        uom: defaultCat.uom_name || 'بسته',
      },
    ]);
  };

  const handleRemoveRow = (index) => {
    if (items.length > 1) {
      setItems((prev) => prev.filter((_, i) => i !== index));
    }
  };

  const handleItemChange = (index, field, value) => {
    setItems((prev) =>
      prev.map((row, i) => {
        if (i !== index) return row;
        const nextRow = { ...row, [field]: value };
        if (field === 'item_name_raw') {
          const found = catalogItems.find((c) => c.name === value);
          if (found) {
            nextRow.sku_raw = found.sku;
            if (found.uom_name) nextRow.uom = found.uom_name;
          }
        }
        return nextRow;
      })
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        ...headerForm,
        items,
      };
      const res = await dispatchApi.createRequest(payload);
      showToast(`درخواست امدادی شماره ${res.data.request_number} با اولویت بحرانی ثبت شد و در کارتابل تخصیص قرار گرفت.`);
      navigate('/dispatch-allocation');
    } catch (err) {
      console.error(err);
      showToast('خطا در ثبت درخواست امدادی', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon="fa-clipboard-question"
        tone="rose"
        title="ثبت درخواست امدادی جدید (مناطق بحران‌زده)"
        subtitle="ثبت نیاز پایگاه‌های میدانی، بیمارستان‌های صحرایی و تعیین سطح اولویت اعزام اقلام"
        actions={
          <button
            type="button"
            onClick={() => navigate('/dispatch-allocation')}
            className="px-3.5 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition whitespace-nowrap"
          >
            کارتابل تخصیص سهمیه &larr;
          </button>
        }
      />

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Request Header Details */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-4">
          <h2 className="font-black text-xs text-slate-800 dark:text-slate-200 flex items-center gap-2">
            <i className="fa-solid fa-location-crosshairs text-rose-600 dark:text-rose-400" aria-hidden="true"></i>
            <span>مشخصات منطقه و فوریت امداد</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div>
              <label htmlFor="req-no" className="block font-bold text-slate-600 dark:text-slate-300 mb-1">
                شماره درخواست
              </label>
              <input
                id="req-no"
                type="text"
                dir="ltr"
                required
                value={headerForm.request_number}
                onChange={(e) => setHeaderForm({ ...headerForm, request_number: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-rose-500 font-mono font-bold text-left dark:text-slate-100"
              />
            </div>

            <div>
              <label htmlFor="req-dest" className="block font-bold text-slate-600 dark:text-slate-300 mb-1">
                مقصد امدادی / پایگاه هدف
              </label>
              <select
                id="req-dest"
                value={headerForm.destination}
                onChange={(e) => setHeaderForm({ ...headerForm, destination: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-rose-500 font-bold dark:text-slate-100"
              >
                {destinations.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.region})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="req-urgency" className="block font-bold text-slate-600 dark:text-slate-300 mb-1">
                سطح فوریت و بحران
              </label>
              <select
                id="req-urgency"
                value={headerForm.urgency}
                onChange={(e) => setHeaderForm({ ...headerForm, urgency: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-rose-500 font-bold text-rose-600 dark:text-rose-400"
              >
                <option value="critical">بحرانی (زیر ۲ ساعت)</option>
                <option value="high">فوری (زیر ۶ ساعت)</option>
                <option value="medium">متوسط (ارسال روزانه)</option>
                <option value="low">عادی</option>
              </select>
            </div>

            <div>
              <label htmlFor="req-method" className="block font-bold text-slate-600 dark:text-slate-300 mb-1">
                روش تخصیص هوشمند
              </label>
              <select
                id="req-method"
                value={headerForm.allocation_method}
                onChange={(e) => setHeaderForm({ ...headerForm, allocation_method: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-blue-500 font-bold text-blue-600 dark:text-blue-400"
              >
                <option value="FEFO">FEFO (نزدیک‌ترین انقضا در اولویت)</option>
                <option value="FIFO">FIFO (قدیمی‌ترین ورود)</option>
                <option value="Manual">دستی توسط سرپرست</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="req-notes" className="block font-bold text-slate-600 dark:text-slate-300 mb-1">
              توضیحات و گزارش میدانی حادثه
            </label>
            <textarea
              id="req-notes"
              rows={2}
              value={headerForm.notes}
              onChange={(e) => setHeaderForm({ ...headerForm, notes: e.target.value })}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-rose-500 text-xs dark:text-slate-100"
            ></textarea>
          </div>
        </div>

        {/* Items Table */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-black text-xs text-slate-800 dark:text-slate-200 flex items-center gap-2">
              <i className="fa-solid fa-boxes-packing text-rose-600 dark:text-rose-400" aria-hidden="true"></i>
              <span>فهرست اقلام و سهمیه مورد نیاز</span>
            </h2>
            <button
              type="button"
              onClick={handleAddItemRow}
              className="px-3 py-1.5 bg-rose-50 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 hover:bg-rose-100 dark:hover:bg-rose-900/60 rounded-xl text-xs font-bold flex items-center gap-1.5 transition"
            >
              <i className="fa-solid fa-plus text-[10px]" aria-hidden="true"></i>
              <span>افزودن قلم امدادی</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-bold">
                <tr>
                  <th scope="col" className="py-2.5 px-3">نام کالا</th>
                  <th scope="col" className="py-2.5 px-3 whitespace-nowrap">کد SKU</th>
                  <th scope="col" className="py-2.5 px-3 whitespace-nowrap">تعداد درخواستی</th>
                  <th scope="col" className="py-2.5 px-3 whitespace-nowrap">واحد</th>
                  <th scope="col" className="py-2.5 px-3 text-center whitespace-nowrap">حذف</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {items.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                    <td className="py-2 px-3 min-w-[200px]">
                      <select
                        aria-label={`انتخاب کالا ردیف ${idx + 1}`}
                        value={row.item_name_raw}
                        onChange={(e) => handleItemChange(idx, 'item_name_raw', e.target.value)}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 outline-none focus:border-rose-500 font-bold text-slate-800 dark:text-slate-200"
                      >
                        {catalogItems.map((c) => (
                          <option key={c.id} value={c.name}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2 px-3 min-w-[140px]">
                      <input
                        type="text"
                        dir="ltr"
                        aria-label={`کد SKU ردیف ${idx + 1}`}
                        value={row.sku_raw}
                        onChange={(e) => handleItemChange(idx, 'sku_raw', e.target.value)}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 outline-none focus:border-rose-500 font-mono text-[11px] text-left dark:text-slate-100"
                      />
                    </td>
                    <td className="py-2 px-3">
                      <input
                        type="number"
                        min={1}
                        aria-label={`تعداد درخواستی ردیف ${idx + 1}`}
                        value={row.requested_quantity}
                        onChange={(e) => handleItemChange(idx, 'requested_quantity', Number(e.target.value))}
                        className="w-28 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 outline-none focus:border-rose-500 font-bold dark:text-slate-100"
                      />
                    </td>
                    <td className="py-2 px-3 text-slate-500 dark:text-slate-400 whitespace-nowrap">{row.uom}</td>
                    <td className="py-2 px-3 text-center">
                      <button
                        type="button"
                        onClick={() => handleRemoveRow(idx)}
                        disabled={items.length <= 1}
                        aria-label={`حذف ردیف ${idx + 1}`}
                        className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 disabled:opacity-30 transition"
                      >
                        <i className="fa-solid fa-trash-can" aria-hidden="true"></i>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Submit */}
        <div className="flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => navigate('/dispatch-allocation')}
            className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold text-xs transition"
          >
            انصراف
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-2.5 bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white rounded-xl font-bold text-xs flex items-center gap-2 shadow-sm shadow-rose-600/20 transition"
          >
            <i className="fa-solid fa-paper-plane" aria-hidden="true"></i>
            <span>{submitting ? 'در حال ثبت...' : 'ثبت نهایی درخواست و ارسال به کارتابل تخصیص'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};

export default DispatchNewRequestPage;
