from django.db import models

class ArchiveDocument(models.Model):
    CATEGORY_CHOICES = [
        ('waybill', 'بارنامه و حواله خروج'),
        ('contract', 'قرارداد خرید و فاکتور رسمی'),
        ('certificate', 'گواهی استاندارد و بهداشت'),
        ('minutes', 'صورت‌جلسه تحویل و بازرسی'),
        ('other', 'سایر مستندات امدادی'),
    ]
    title = models.CharField(max_length=200)
    category = models.CharField(max_length=30, choices=CATEGORY_CHOICES, default='waybill')
    file_type = models.CharField(max_length=20, default='PDF')
    file_size = models.CharField(max_length=30, default='۱.۲ MB')
    file_url = models.CharField(max_length=500, blank=True)
    reference_doc = models.CharField(max_length=100, blank=True)
    uploaded_by = models.CharField(max_length=100, default='مسئول دبیرخانه انبار')
    upload_date = models.CharField(max_length=20)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.title} ({self.file_type})"


class ReliefTask(models.Model):
    STATUS_CHOICES = [
        ('todo', 'در انتظار انجام'),
        ('in_progress', 'در حال انجام'),
        ('done', 'انجام شده و تایید شده'),
    ]
    PRIORITY_CHOICES = [
        ('high', 'فوری و حیاتی'),
        ('medium', 'متوسط'),
        ('low', 'عادی'),
    ]
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    assigned_to = models.CharField(max_length=100, default='انباردار شیفت ۱')
    priority = models.CharField(max_length=20, choices=PRIORITY_CHOICES, default='medium')
    due_date = models.CharField(max_length=20)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='todo')
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.title} ({self.get_status_display()})"


class InternalComment(models.Model):
    author = models.CharField(max_length=100)
    role_label = models.CharField(max_length=50, default='انباردار')
    message = models.TextField()
    channel = models.CharField(max_length=50, default='عملیات و هماهنگی شیفت')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.author}: {self.message[:40]}"
