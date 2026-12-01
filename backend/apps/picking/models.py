from django.db import models
from apps.dispatch.models import AllocationRequest, AllocationItem
from apps.inventory.models import StockItem

class PickingTask(models.Model):
    STATUS_CHOICES = [
        ('pending', 'آماده شروع برداشت'),
        ('in_progress', 'در حال جمع‌آوری در راهروها'),
        ('completed', 'تکمیل شده و تحویل به سکوی بارگیری'),
        ('discrepancy', 'دارای مغایرت (کسری موجودی فیزیکی)'),
    ]
    task_number = models.CharField(max_length=50, unique=True)
    allocation_request = models.ForeignKey(AllocationRequest, on_delete=models.CASCADE, related_name='picking_tasks')
    assigned_picker = models.CharField(max_length=100, default='مسئول پیکینگ انبار ۱')
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='pending')
    started_at = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    @property
    def total_items(self):
        return sum(item.requested_qty for item in self.items.all())

    @property
    def picked_items(self):
        return sum(item.picked_qty for item in self.items.all())

    def __str__(self):
        return f"برداشت {self.task_number} ({self.get_status_display()})"


class PickingTaskItem(models.Model):
    task = models.ForeignKey(PickingTask, on_delete=models.CASCADE, related_name='items')
    allocation_item = models.ForeignKey(AllocationItem, on_delete=models.SET_NULL, null=True, blank=True)
    stock_item = models.ForeignKey(StockItem, on_delete=models.SET_NULL, null=True, blank=True)
    item_name = models.CharField(max_length=200)
    sku = models.CharField(max_length=60)
    location_label = models.CharField(max_length=100) # e.g. A-12-03
    batch_number = models.CharField(max_length=100)
    requested_qty = models.IntegerField(default=1)
    picked_qty = models.IntegerField(default=0)
    uom = models.CharField(max_length=50, default='عدد')
    is_scanned = models.BooleanField(default=False)
    discrepancy_reason = models.CharField(max_length=200, blank=True)

    @property
    def is_completed(self):
        return self.picked_qty >= self.requested_qty

    def __str__(self):
        return f"{self.item_name} @ {self.location_label} ({self.picked_qty}/{self.requested_qty})"
