from django.db import models
from apps.warehouses.models import Warehouse
from apps.inventory.models import ItemCatalog, StockItem

class ReliefDestination(models.Model):
    URGENCY_CHOICES = [
        ('critical', 'بحرانی / سطح قرمز'),
        ('high', 'بالا / سطح نارنجی'),
        ('medium', 'متوسط / سطح زرد'),
        ('normal', 'عادی / پایدار'),
    ]
    name = models.CharField(max_length=200)
    region = models.CharField(max_length=100) # Province / District
    contact_person = models.CharField(max_length=100, blank=True)
    phone = models.CharField(max_length=50, blank=True)
    capacity_families = models.IntegerField(default=500)
    urgency_level = models.CharField(max_length=20, choices=URGENCY_CHOICES, default='high')
    current_status = models.CharField(max_length=50, default='فعال و در حال خدمت‌رسانی')
    address = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.name} - {self.region}"


class AllocationRequest(models.Model):
    STATUS_CHOICES = [
        ('pending', 'در انتظار بررسی و تخصیص'),
        ('allocated', 'تخصیص سهمیه انجام شد'),
        ('picking', 'در حال جمع‌آوری اقلام (Picking)'),
        ('dispatched', 'ارسال شده به مقصد'),
        ('rejected', 'رد شده / لغو'),
    ]
    URGENCY_CHOICES = [
        ('critical', 'بحرانی (ارسال زیر ۲ ساعت)'),
        ('high', 'فوری (ارسال زیر ۶ ساعت)'),
        ('medium', 'اولویت معمول'),
        ('low', 'کم‌اهمیت'),
    ]
    request_number = models.CharField(max_length=50, unique=True)
    destination = models.ForeignKey(ReliefDestination, on_delete=models.SET_NULL, null=True, blank=True, related_name='requests')
    destination_name_raw = models.CharField(max_length=200, blank=True)
    request_date = models.CharField(max_length=20)
    urgency = models.CharField(max_length=20, choices=URGENCY_CHOICES, default='high')
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='pending')
    allocation_method = models.CharField(max_length=30, default='FEFO') # FEFO, FIFO, Manual
    notes = models.TextField(blank=True)
    created_by = models.CharField(max_length=100, default='مدیریت بحران')
    created_at = models.DateTimeField(auto_now_add=True)

    @property
    def total_requested_items(self):
        return sum(item.requested_quantity for item in self.items.all())

    @property
    def total_allocated_items(self):
        return sum(item.allocated_quantity for item in self.items.all())

    def __str__(self):
        return f"درخواست {self.request_number} - {self.destination_name_raw or (self.destination.name if self.destination else '')}"


class AllocationItem(models.Model):
    allocation_request = models.ForeignKey(AllocationRequest, on_delete=models.CASCADE, related_name='items')
    catalog_item = models.ForeignKey(ItemCatalog, on_delete=models.SET_NULL, null=True, blank=True)
    item_name_raw = models.CharField(max_length=200)
    sku_raw = models.CharField(max_length=60, blank=True)
    requested_quantity = models.IntegerField(default=1)
    allocated_quantity = models.IntegerField(default=0)
    uom = models.CharField(max_length=50, default='عدد')
    assigned_stock_batch = models.ForeignKey(StockItem, on_delete=models.SET_NULL, null=True, blank=True)

    def __str__(self):
        return f"{self.item_name_raw}: درخواستی {self.requested_quantity} / تخصیص {self.allocated_quantity}"


class DispatchDocument(models.Model):
    STATUS_CHOICES = [
        ('loading', 'آماده بارگیری در انبار'),
        ('in_transit', 'در حال حمل در مسیر'),
        ('delivered', 'تحویل داده شده به مقصد'),
        ('confirmed', 'رسید نهایی تایید شد'),
        ('returned', 'مرجوعی میدانی ثبت شد'),
    ]
    dispatch_number = models.CharField(max_length=50, unique=True)
    dispatch_date = models.CharField(max_length=20)
    dispatch_time = models.CharField(max_length=10, default='14:00')
    request = models.ForeignKey(AllocationRequest, on_delete=models.SET_NULL, null=True, blank=True, related_name='dispatches')
    destination = models.ForeignKey(ReliefDestination, on_delete=models.SET_NULL, null=True, blank=True, related_name='dispatches')
    destination_name_raw = models.CharField(max_length=200, blank=True)
    vehicle_type = models.CharField(max_length=100, default='کامیون ۱۰ تن هلال احمر')
    vehicle_plate = models.CharField(max_length=50, blank=True)
    driver_name = models.CharField(max_length=100, blank=True)
    driver_phone = models.CharField(max_length=50, blank=True)
    receiver_name = models.CharField(max_length=100, blank=True)
    receiver_phone = models.CharField(max_length=50, blank=True)
    warehouse = models.ForeignKey(Warehouse, on_delete=models.CASCADE, related_name='dispatches')
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='in_transit')
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    @property
    def total_quantity(self):
        return sum(item.quantity for item in self.items.all())

    @property
    def total_amount(self):
        return sum(item.total_price for item in self.items.all())

    def __str__(self):
        return f"حواله خروج {self.dispatch_number} به مقصد {self.destination_name_raw}"


class DispatchItem(models.Model):
    dispatch_document = models.ForeignKey(DispatchDocument, on_delete=models.CASCADE, related_name='items')
    catalog_item = models.ForeignKey(ItemCatalog, on_delete=models.SET_NULL, null=True, blank=True)
    stock_item = models.ForeignKey(StockItem, on_delete=models.SET_NULL, null=True, blank=True)
    item_name_raw = models.CharField(max_length=200)
    sku_raw = models.CharField(max_length=60, blank=True)
    batch_number = models.CharField(max_length=100, blank=True)
    quantity = models.IntegerField(default=1)
    uom = models.CharField(max_length=50, default='عدد')
    unit_price = models.BigIntegerField(default=0) # Toman

    @property
    def total_price(self):
        return self.quantity * self.unit_price

    def __str__(self):
        return f"{self.item_name_raw} ({self.quantity} {self.uom})"


class MissionReturn(models.Model):
    STATUS_CHOICES = [
        ('inspection_pending', 'در انتظار بازرسی فنی'),
        ('restocked', 'تایید سالم و برگشت به موجودی'),
        ('quarantined', 'ارجاع به انبار قرنطینه'),
        ('scrapped', 'اسقاط و انهدام'),
    ]
    return_number = models.CharField(max_length=50, unique=True)
    dispatch_ref = models.CharField(max_length=50, blank=True)
    destination = models.CharField(max_length=200)
    return_date = models.CharField(max_length=20)
    reason = models.CharField(max_length=200, default='مازاد توزیع میدانی')
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='inspection_pending')
    item_name = models.CharField(max_length=200)
    sku = models.CharField(max_length=60, blank=True)
    batch_number = models.CharField(max_length=100, blank=True)
    quantity = models.IntegerField(default=1)
    uom = models.CharField(max_length=50, default='عدد')
    inspected_by = models.CharField(max_length=100, blank=True)
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"مرجوعی {self.return_number} - {self.item_name} ({self.get_status_display()})"
