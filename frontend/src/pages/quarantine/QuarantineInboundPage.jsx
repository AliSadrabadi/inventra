import React from 'react';
import QuarantineView from './QuarantineView';

const QuarantineInboundPage = () => {
  return (
    <QuarantineView
      source="inbound"
      title="قرنطینه محموله‌های ورودی (Inbound QC)"
      subtitle="کنترل کیفیت اقلام وارده، نمونه‌برداری آزمایشگاهی و جداسازی اقلام نامنطبق پیش از ورود به چرخه انبار"
    />
  );
};

export default QuarantineInboundPage;
