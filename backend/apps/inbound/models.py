from django.db import models
from apps.warehouses.models import Warehouse
from apps.inventory.models import ItemCatalog

class SupplierDonor(models.Model):
    CATEGORY_CHOICES = [
        ('official_supplier', 'تأمین‌کنندگان رسمی'),
        ('donor_charity', 'اهداکنندگان و خیرین'),
        ('international_org', 'سازمان‌های بین‌المللی و صلیب سرخ'),
        ('government', 'نهادهای دولتی و امدادی'),
    ]
    name = models.CharField(max_length=200)
    category = models.CharField(max_length=50, choices=CATEGORY_CHOICES, default='official_supplier')
    contact_person = models.CharField(max_length=100, blank=True)
    phone = models.CharField(max_length=50, blank=True)
    national_id = models.CharField(max_length=50, blank=True)
    address = models.TextField(blank=True)
    reliability_rating = models.DecimalField(max_digits=3, decimal_places=1, default=5.0)
    total_value_toman = models.BigIntegerField(default=0)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.name} ({self.get_category_display()})"


class ReceivingDocument(models.Model):
    STATUS_CHOICES = [
        ('draft', 'پیش‌نویس'),
        ('qc_pending', 'در حال بازرسی کیفی'),
        ('putaway_pending', 'در انتظار جانمایی'),
        ('completed', 'تکمیل و بایگانی‌شده'),
        ('quarantined', 'ارجاع به قرنطینه'),
    ]
    doc_number = models.CharField(max_length=50, unique=True)
    receiving_date = models.CharField(max_length=20) # Persian date e.g. 1405/02/15
    receiving_time = models.CharField(max_length=10, default='10:30')
    supplier = models.ForeignKey(SupplierDonor, on_delete=models.SET_NULL, null=True, blank=True, related_name='receipts')
    supplier_name_raw = models.CharField(max_length=200, blank=True) # Fallback string
    warehouse = models.ForeignKey(Warehouse, on_delete=models.CASCADE, related_name='receiving_docs')
    waybill_number = models.CharField(max_length=100, blank=True)
    driver_name = models.CharField(max_length=100, blank=True)
    driver_phone = models.CharField(max_length=50, blank=True)
    vehicle_plate = models.CharField(max_length=50, blank=True)
    qc_passed = models.BooleanField(default=True)
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='putaway_pending')
    registered_by = models.CharField(max_length=100, default='اپراتور انبار')
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    @property
    def total_quantity(self):
        return sum(item.quantity for item in self.items.all())

    @property
    def total_amount(self):
        return sum(item.total_price for item in self.items.all())

    def __str__(self):
        return f"رسید {self.doc_number} - {self.supplier_name_raw or (self.supplier.name if self.supplier else 'نامشخص')}"


class ReceivingItem(models.Model):
    receiving_document = models.ForeignKey(ReceivingDocument, on_delete=models.CASCADE, related_name='items')
    catalog_item = models.ForeignKey(ItemCatalog, on_delete=models.SET_NULL, null=True, blank=True, related_name='received_entries')
    item_name_raw = models.CharField(max_length=200)
    sku_raw = models.CharField(max_length=60, blank=True)
    batch_number = models.CharField(max_length=100)
    quantity = models.IntegerField(default=1)
    uom = models.CharField(max_length=50, default='عدد')
    unit_price = models.BigIntegerField(default=0) # Toman
    production_date = models.CharField(max_length=20, blank=True)
    expiry_date = models.CharField(max_length=20, blank=True)
    qc_status = models.CharField(max_length=30, default='passed') # passed, conditional, quarantined
    putaway_completed = models.BooleanField(default=False)

    @property
    def total_price(self):
        return self.quantity * self.unit_price

    def __str__(self):
        return f"{self.item_name_raw} ({self.quantity} {self.uom})"
