from django.db import models
from apps.inventory.models import ItemCatalog, StockItem

class QuarantineRecord(models.Model):
    SOURCE_CHOICES = [
        ('inbound', 'قرنطینه محموله ورودی'),
        ('returns', 'قرنطینه بازگشت از مأموریت بحران'),
        ('stock', 'قرنطینه بازرسی ادواری موجودی انبار'),
    ]
    STATUS_CHOICES = [
        ('testing', 'تحت آزمایش و نمونه‌برداری'),
        ('pending_decision', 'در انتظار تصمیم کمیته فنی'),
        ('scrapped', 'مردود، اسقاط و انهدام بهداشتی'),
        ('conditional_release', 'ترخیص مشروط با تایید فنی'),
        ('returned_to_vendor', 'مرجوعی رسمی به تأمین‌کننده'),
    ]
    qc_number = models.CharField(max_length=50, unique=True)
    source_type = models.CharField(max_length=30, choices=SOURCE_CHOICES, default='inbound')
    reference_doc = models.CharField(max_length=100, blank=True)
    catalog_item = models.ForeignKey(ItemCatalog, on_delete=models.SET_NULL, null=True, blank=True)
    stock_item = models.ForeignKey(StockItem, on_delete=models.SET_NULL, null=True, blank=True)
    item_name = models.CharField(max_length=200)
    sku = models.CharField(max_length=60, blank=True)
    batch_number = models.CharField(max_length=100, blank=True)
    quantity = models.IntegerField(default=1)
    uom = models.CharField(max_length=50, default='عدد')
    quarantine_date = models.CharField(max_length=20)
    reason = models.TextField()
    location_label = models.CharField(max_length=100, default='سوله قرنطینه - بخش Q1')
    assigned_expert = models.CharField(max_length=100, default='دکتر مهدوی (کارشناس کیفی)')
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='testing')
    final_decision = models.TextField(blank=True)
    decision_date = models.CharField(max_length=20, blank=True)
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"قرنطینه {self.qc_number} - {self.item_name} ({self.get_status_display()})"
