from django.db import models
from apps.warehouses.models import Warehouse, Shelf

class StorageCategory(models.Model):
    name = models.CharField(max_length=100, unique=True)
    color_class = models.CharField(max_length=100, default='bg-blue-100 text-blue-800')
    description = models.TextField(blank=True)

    def __str__(self):
        return self.name


class UomType(models.Model):
    name = models.CharField(max_length=50, unique=True)
    description = models.CharField(max_length=100, blank=True)

    def __str__(self):
        return self.name


class ItemCatalog(models.Model):
    sku = models.CharField(max_length=60, unique=True)
    name = models.CharField(max_length=200)
    category = models.ForeignKey(StorageCategory, on_delete=models.SET_NULL, null=True, blank=True, related_name='items')
    uom = models.ForeignKey(UomType, on_delete=models.SET_NULL, null=True, blank=True, related_name='items')
    min_stock = models.IntegerField(default=10)
    max_stock = models.IntegerField(default=1000)
    barcode = models.CharField(max_length=100, blank=True)
    weight_kg = models.DecimalField(max_digits=10, decimal_places=2, default=0.0)
    dimensions = models.CharField(max_length=100, blank=True)
    standard_pack_qty = models.IntegerField(default=1)
    storage_condition = models.CharField(max_length=150, default='دمای خشک و خنک')
    is_critical_relief = models.BooleanField(default=True)
    unit_price = models.BigIntegerField(default=0) # Price in Tomans

    def save(self, *args, **kwargs):
        if not self.barcode:
            self.barcode = self.sku
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.name} ({self.sku})"


class StockItem(models.Model):
    STATUS_CHOICES = [
        ('available', 'موجود و قابل تخصیص'),
        ('reserved', 'رزرو شده'),
        ('quarantine', 'تحت قرنطینه'),
        ('expired', 'منقضی شده'),
        ('dispatched', 'خارج شده'),
    ]
    catalog_item = models.ForeignKey(ItemCatalog, on_delete=models.CASCADE, related_name='stock_batches')
    warehouse = models.ForeignKey(Warehouse, on_delete=models.CASCADE, related_name='stocks')
    shelf = models.ForeignKey(Shelf, on_delete=models.SET_NULL, null=True, blank=True, related_name='stocks')
    location_label = models.CharField(max_length=100, blank=True) # e.g. A-12-03
    batch_number = models.CharField(max_length=100)
    quantity = models.IntegerField(default=0)
    reserved_quantity = models.IntegerField(default=0)
    unit_price = models.BigIntegerField(default=0) # Toman
    production_date = models.CharField(max_length=20, blank=True)
    expiry_date = models.CharField(max_length=20, blank=True)
    donor_supplier = models.CharField(max_length=150, blank=True)
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='available')
    qr_code = models.CharField(max_length=150, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    @property
    def available_quantity(self):
        return max(0, self.quantity - self.reserved_quantity)

    @property
    def total_value(self):
        return self.quantity * self.unit_price

    def save(self, *args, **kwargs):
        if not self.location_label and self.shelf:
            self.location_label = self.shelf.code
        if not self.qr_code:
            self.qr_code = f"STK-{self.catalog_item.sku}-{self.batch_number}"
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.catalog_item.name} - بچ {self.batch_number} ({self.quantity})"


class InventoryCardex(models.Model):
    MOVEMENT_TYPES = [
        ('inbound', 'ورود محموله (رسید)'),
        ('outbound', 'خروج امدادی (حواله)'),
        ('putaway', 'جانمایی و جابجایی قفسه'),
        ('quarantine_in', 'انتقال به قرنطینه'),
        ('quarantine_out', 'ترخیص از قرنطینه'),
        ('return', 'مرجوعی میدانی'),
        ('adjustment', 'تعدیل انبارگردانی'),
    ]
    stock_item = models.ForeignKey(StockItem, on_delete=models.CASCADE, related_name='cardex_entries')
    movement_type = models.CharField(max_length=30, choices=MOVEMENT_TYPES)
    quantity = models.IntegerField()
    balance_after = models.IntegerField()
    reference_document = models.CharField(max_length=100, blank=True) # e.g. REC-1405-01
    operator_name = models.CharField(max_length=100, default='سیستم')
    notes = models.TextField(blank=True)
    timestamp = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-timestamp']

    def __str__(self):
        return f"{self.stock_item.catalog_item.name} ({self.movement_type}): {self.quantity}"
