from django.db import models

class Warehouse(models.Model):
    code = models.CharField(max_length=50, unique=True)
    name = models.CharField(max_length=150)
    warehouse_type = models.CharField(max_length=100, default='سوله اصلی')
    manager = models.CharField(max_length=100, blank=True)
    temperature_condition = models.CharField(max_length=100, default='معمولی (۱۸ الی ۲۵ درجه)')
    address = models.TextField(blank=True)
    total_capacity = models.IntegerField(default=1000)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    @property
    def used_capacity(self):
        # Calculated from shelves
        total_used = sum(s.used_capacity for s in Shelf.objects.filter(aisle__hall__warehouse=self))
        return total_used

    def __str__(self):
        return f"{self.name} ({self.code})"


class Hall(models.Model):
    warehouse = models.ForeignKey(Warehouse, on_delete=models.CASCADE, related_name='halls')
    code = models.CharField(max_length=50)
    name = models.CharField(max_length=100)
    description = models.TextField(blank=True)

    class Meta:
        unique_together = ('warehouse', 'code')

    def __str__(self):
        return f"{self.warehouse.name} -> {self.name} ({self.code})"


class Aisle(models.Model):
    hall = models.ForeignKey(Hall, on_delete=models.CASCADE, related_name='aisles')
    code = models.CharField(max_length=50)
    name = models.CharField(max_length=100)

    class Meta:
        unique_together = ('hall', 'code')

    def __str__(self):
        return f"{self.hall.name} -> {self.name}"


class Shelf(models.Model):
    STATUS_CHOICES = [
        ('active', 'فعال و آزاد'),
        ('full', 'تکمیل ظرفیت'),
        ('quarantine', 'قرنطینه'),
        ('maintenance', 'در دست تعمیر'),
    ]
    aisle = models.ForeignKey(Aisle, on_delete=models.CASCADE, related_name='shelves')
    code = models.CharField(max_length=50, unique=True)
    name = models.CharField(max_length=100, blank=True)
    levels = models.IntegerField(default=4)
    total_capacity = models.IntegerField(default=100)
    used_capacity = models.IntegerField(default=0)
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='active')
    barcode = models.CharField(max_length=100, blank=True)
    qr_code = models.CharField(max_length=100, blank=True)

    def save(self, *args, **kwargs):
        if not self.barcode:
            self.barcode = self.code
        if not self.qr_code:
            self.qr_code = f"LOC-{self.code}"
        super().save(*args, **kwargs)

    def __str__(self):
        return f"قفسه {self.code} ({self.aisle.hall.warehouse.name})"
