import React from 'react';
import QuarantineView from './QuarantineView';

const QuarantineStockPage = () => {
  return (
    <QuarantineView
      source="stock"
      title="قرنطینه ادواری موجودی انبارها"
      subtitle="جداسازی کالاهای با انقضای سپری‌شده، ضربه‌خورده یا نیازمند نمونه‌برداری مجدد در انبار"
    />
  );
};

export default QuarantineStockPage;
