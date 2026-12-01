import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { inboundApi, warehousesApi, inventoryApi } from '../../api/client';
import { useApp } from '../../contexts/AppContext';
import PageHeader from '../../components/ui/PageHeader';

const ReceivingNewPage = () => {
  const navigate = useNavigate();
  const { showToast } = useApp();
  const [suppliers, setSuppliers] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [catalogItems, setCatalogItems] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const [headerForm, setHeaderForm] = useState({
    doc_number: `REC-1405-0${Math.floor(100 + Math.random() * 900)}`,
    receiving_date: '1405/02/16',
    receiving_time: '10:30',
    supplier: '',
    warehouse: '',
    waybill_number: 'BL-99238',
    driver_name: '',
    driver_phone: '',
    vehicle_plate: '۳۴ ع ۱۱۲ - ایران ۲۱',
    notes: 'تخلیه با رعایت کلیه الزامات استاندارد و ایمنی انجام شد.',
  });

  const [items, setItems] = useState([
    {
      item_name_raw: 'چادر امدادی تیپ ۴×۳ ستاد بحران',
      sku_raw: 'REL-TENT-4X3',
      batch_number: 'BATCH-1405-T9',
      quantity: 50,
      uom: 'تخته',
      unit_price: 4500000,
      expiry_date: '1412/01/01',
    },
  ]);

  useEffect(() => {
    Promise.all([
      inboundApi.getSuppliers(),
      warehousesApi.getWarehouses(),
      inventoryApi.getCatalog(),
    ])
      .then(([supRes, whRes, catRes]) => {
        setSuppliers(supRes.data);
        setWarehouses(whRes.data);
        setCatalogItems(catRes.data);
        setHeaderForm((prev) => ({
          ...prev,
          supplier: prev.supplier || supRes.data[0]?.id || '',
          warehouse: prev.warehouse || whRes.data[0]?.id || '',
        }));
      })
      .catch((err) => {
        console.error(err);
        showToast('خطا در دریافت اطلاعات پایه رسید ورود', 'error');
      });
  }, []);

  const handleAddItemRow = () => {
    const defaultCat = catalogItems[0] || {
      name: 'پتوی امدادی دولایه',
      sku: 'REL-BLNK-WOOL',
      uom_name: 'تخته',
      unit_price: 380000,
    };
    setItems((prev) => [
      ...prev,
      {
        item_name_raw: defaultCat.name,
        sku_raw: defaultCat.sku,
        batch_number: `BATCH-1405-B${prev.length + 1}`,
        quantity: 100,
        uom: defaultCat.uom_name || 'تخته',
        unit_price: defaultCat.unit_price || 380000,
        expiry_date: '1410/01/01',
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
            nextRow.unit_price = found.unit_price;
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
      const res = await inboundApi.createReceipt(payload);
      showToast(`رسید ورود محموله شماره ${res.data.doc_number} با موفقیت ثبت و به صف جانمایی اضافه شد.`);
      navigate('/receiving-list');
    } catch (err) {
      console.error(err);
      showToast('خطا در ثبت رسید ورود', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon="fa-plus-circle"
        tone="emerald"
        title="ثبت ورود محموله جدید (رسید انبار و بارنامه)"
        subtitle="ثبت اطلاعات ناوگان حمل، بارنامه رسمی، بازرسی اولیه و انتقال مستقیم به صف جانمایی"
        actions={
          <button
            type="button"
            onClick={() => navigate('/receiving-list')}
            className="px-3.5 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition whitespace-nowrap"
          >
            فهرست اسناد ورود &larr;
          </button>
        }
      />

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Document Header Details */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-4">
          <h2 className="font-black text-xs text-slate-800 dark:text-slate-200 flex items-center gap-2">
            <i className="fa-solid fa-file-invoice text-emerald-600 dark:text-emerald-400" aria-hidden="true"></i>
            <span>مشخصات سند و ناوگان ترابری</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div>
              <label htmlFor="rec-doc-no" className="block font-bold text-slate-600 dark:text-slate-300 mb-1">
                شماره سند رسید
              </label>
              <input
                id="rec-doc-no"
                type="text"
                dir="ltr"
                required
                value={headerForm.doc_number}
                onChange={(e) => setHeaderForm({ ...headerForm, doc_number: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-emerald-500 font-mono font-bold text-left dark:text-slate-100"
              />
            </div>

            <div>
              <label htmlFor="rec-supplier" className="block font-bold text-slate-600 dark:text-slate-300 mb-1">
                تأمین‌کننده / خیر
              </label>
              <select
                id="rec-supplier"
                value={headerForm.supplier}
                onChange={(e) => setHeaderForm({ ...headerForm, supplier: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-emerald-500 font-bold dark:text-slate-100"
              >
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="rec-warehouse" className="block font-bold text-slate-600 dark:text-slate-300 mb-1">
                انبار مقصد تخلیه
              </label>
              <select
                id="rec-warehouse"
                value={headerForm.warehouse}
                onChange={(e) => setHeaderForm({ ...headerForm, warehouse: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-emerald-500 font-bold dark:text-slate-100"
              >
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="rec-waybill" className="block font-bold text-slate-600 dark:text-slate-300 mb-1">
                شماره بارنامه رسمی
              </label>
              <input
                id="rec-waybill"
                type="text"
                dir="ltr"
                value={headerForm.waybill_number}
                onChange={(e) => setHeaderForm({ ...headerForm, waybill_number: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-emerald-500 font-mono text-left dark:text-slate-100"
              />
            </div>

            <div>
              <label htmlFor="rec-driver" className="block font-bold text-slate-600 dark:text-slate-300 mb-1">
                نام راننده
              </label>
              <input
                id="rec-driver"
                type="text"
                placeholder="رضا احمدی"
                value={headerForm.driver_name}
                onChange={(e) => setHeaderForm({ ...headerForm, driver_name: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-emerald-500 dark:text-slate-100"
              />
            </div>

            <div>
              <label htmlFor="rec-plate" className="block font-bold text-slate-600 dark:text-slate-300 mb-1">
                شماره پلاک خودرو
              </label>
              <input
                id="rec-plate"
                type="text"
                value={headerForm.vehicle_plate}
                onChange={(e) => setHeaderForm({ ...headerForm, vehicle_plate: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-emerald-500 font-mono dark:text-slate-100"
              />
            </div>

            <div>
              <label htmlFor="rec-date" className="block font-bold text-slate-600 dark:text-slate-300 mb-1">
                تاریخ رسید
              </label>
              <input
                id="rec-date"
                type="text"
                dir="ltr"
                value={headerForm.receiving_date}
                onChange={(e) => setHeaderForm({ ...headerForm, receiving_date: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-emerald-500 font-mono text-left dark:text-slate-100"
              />
            </div>

            <div>
              <label htmlFor="rec-time" className="block font-bold text-slate-600 dark:text-slate-300 mb-1">
                ساعت ورود
              </label>
              <input
                id="rec-time"
                type="text"
                dir="ltr"
                value={headerForm.receiving_time}
                onChange={(e) => setHeaderForm({ ...headerForm, receiving_time: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-emerald-500 font-mono text-left dark:text-slate-100"
              />
            </div>
          </div>
        </div>

        {/* Inbound Items Repeater Table */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-black text-xs text-slate-800 dark:text-slate-200 flex items-center gap-2">
              <i className="fa-solid fa-list-ol text-emerald-600 dark:text-emerald-400" aria-hidden="true"></i>
              <span>فهرست اقلام تخلیه‌شده در محموله</span>
            </h2>
            <button
              type="button"
              onClick={handleAddItemRow}
              className="px-3 py-1.5 bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 rounded-xl text-xs font-bold flex items-center gap-1.5 transition"
            >
              <i className="fa-solid fa-plus text-[10px]" aria-hidden="true"></i>
              <span>افزودن ردیف کالا</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-bold">
                <tr>
                  <th scope="col" className="py-2.5 px-3">نام قلم کالا</th>
                  <th scope="col" className="py-2.5 px-3 whitespace-nowrap">کد SKU</th>
                  <th scope="col" className="py-2.5 px-3 whitespace-nowrap">شماره بچ (Batch)</th>
                  <th scope="col" className="py-2.5 px-3 whitespace-nowrap">تعداد</th>
                  <th scope="col" className="py-2.5 px-3 whitespace-nowrap">واحد</th>
                  <th scope="col" className="py-2.5 px-3 whitespace-nowrap">ارزش واحد (تومان)</th>
                  <th scope="col" className="py-2.5 px-3 whitespace-nowrap">انقضا</th>
                  <th scope="col" className="py-2.5 px-3 text-center whitespace-nowrap">حذف</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {items.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                    <td className="py-2 px-3 min-w-[200px]">
                      <select
                        aria-label={`انتخاب قلم کالا ردیف ${idx + 1}`}
                        value={row.item_name_raw}
                        onChange={(e) => handleItemChange(idx, 'item_name_raw', e.target.value)}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 outline-none focus:border-emerald-500 font-bold text-slate-800 dark:text-slate-200"
                      >
                        {catalogItems.map((c) => (
                          <option key={c.id} value={c.name}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2 px-3 min-w-[130px]">
                      <input
                        type="text"
                        dir="ltr"
                        aria-label={`کد SKU ردیف ${idx + 1}`}
                        value={row.sku_raw}
                        onChange={(e) => handleItemChange(idx, 'sku_raw', e.target.value)}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 outline-none focus:border-emerald-500 font-mono text-[11px] text-left dark:text-slate-100"
                      />
                    </td>
                    <td className="py-2 px-3 min-w-[140px]">
                      <input
                        type="text"
                        dir="ltr"
                        aria-label={`شماره بچ ردیف ${idx + 1}`}
                        value={row.batch_number}
                        onChange={(e) => handleItemChange(idx, 'batch_number', e.target.value)}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 outline-none focus:border-emerald-500 font-mono text-[11px] text-left dark:text-slate-100"
                      />
                    </td>
                    <td className="py-2 px-3">
                      <input
                        type="number"
                        min={1}
                        aria-label={`تعداد ردیف ${idx + 1}`}
                        value={row.quantity}
                        onChange={(e) => handleItemChange(idx, 'quantity', Number(e.target.value))}
                        className="w-24 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 outline-none focus:border-emerald-500 font-bold dark:text-slate-100"
                      />
                    </td>
                    <td className="py-2 px-3 text-slate-500 dark:text-slate-400 whitespace-nowrap">{row.uom}</td>
                    <td className="py-2 px-3">
                      <input
                        type="number"
                        aria-label={`ارزش واحد ردیف ${idx + 1}`}
                        value={row.unit_price}
                        onChange={(e) => handleItemChange(idx, 'unit_price', Number(e.target.value))}
                        className="w-28 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 outline-none focus:border-emerald-500 dark:text-slate-100"
                      />
                    </td>
                    <td className="py-2 px-3">
                      <input
                        type="text"
                        dir="ltr"
                        aria-label={`تاریخ انقضا ردیف ${idx + 1}`}
                        value={row.expiry_date}
                        onChange={(e) => handleItemChange(idx, 'expiry_date', e.target.value)}
                        className="w-28 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 outline-none focus:border-emerald-500 font-mono text-[11px] text-left dark:text-slate-100"
                      />
                    </td>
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

        {/* Submit Actions */}
        <div className="flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => navigate('/receiving-list')}
            className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold text-xs transition"
          >
            انصراف
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white rounded-xl font-bold text-xs flex items-center gap-2 shadow-sm shadow-emerald-600/20 transition"
          >
            <i className="fa-solid fa-check" aria-hidden="true"></i>
            <span>{submitting ? 'در حال ثبت...' : 'تایید و صدور رسید انبار (اضافه به صف جانمایی)'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};

export default ReceivingNewPage;
