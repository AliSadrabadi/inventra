from django.db import models
from apps.inbound.models import ReceivingItem
from apps.warehouses.models import Warehouse, Shelf

class PutawayQueueItem(models.Model):
    STATUS_CHOICES = [
        ('pending', 'در صف جانمایی'),
        ('in_progress', 'در حال انتقال'),
        ('completed', 'جانمایی تکمیل شده'),
        ('discrepancy', 'دارای مغایرت فیزیکی'),
    ]
    PRIORITY_CHOICES = [
        ('normal', 'عادی'),
        ('urgent', 'فوری / اضطراری'),
    ]
    receiving_item = models.ForeignKey(ReceivingItem, on_delete=models.SET_NULL, null=True, blank=True, related_name='putaway_tasks')
    doc_number = models.CharField(max_length=50, blank=True)
    sku = models.CharField(max_length=60)
    item_name = models.CharField(max_length=200)
    batch_number = models.CharField(max_length=100)
    quantity = models.IntegerField(default=1)
    uom = models.CharField(max_length=50, default='عدد')
    target_warehouse = models.ForeignKey(Warehouse, on_delete=models.CASCADE, related_name='putaway_items')
    suggested_shelf = models.ForeignKey(Shelf, on_delete=models.SET_NULL, null=True, blank=True, related_name='suggested_putaways')
    suggested_location_label = models.CharField(max_length=100, blank=True) # e.g. A-12-04
    actual_shelf = models.ForeignKey(Shelf, on_delete=models.SET_NULL, null=True, blank=True, related_name='actual_putaways')
    actual_location_label = models.CharField(max_length=100, blank=True)
    assigned_operator = models.CharField(max_length=100, default='اپراتور شیفت ۱')
    priority = models.CharField(max_length=20, choices=PRIORITY_CHOICES, default='normal')
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='pending')
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    completed_at = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return f"{self.item_name} -> {self.suggested_location_label} ({self.get_status_display()})"


class PutawayOperatorAlert(models.Model):
    title = models.CharField(max_length=200)
    message = models.TextField()
    level = models.CharField(max_length=20, default='info') # info, warning, danger
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"[{self.level}] {self.title}"
