from django.db import models
from django.contrib.auth.models import AbstractUser

class User(AbstractUser):
    ROLE_CHOICES = [
        ('manager', 'مدیر سامانه'),
        ('storekeeper', 'انباردار ارشد'),
        ('operator', 'اپراتور عملیات میدانی'),
        ('auditor', 'بازرس و ممیز'),
        ('finance', 'امور مالی و تنخواه‌دار'),
    ]
    role = models.CharField(max_length=50, default='storekeeper')
    branch = models.CharField(max_length=100, default='شعبه مرکزی')
    phone = models.CharField(max_length=20, blank=True, null=True)
    avatar_char = models.CharField(max_length=5, default='ک')
    is_active_personnel = models.BooleanField(default=True)

    def save(self, *args, **kwargs):
        if not self.avatar_char and self.first_name:
            self.avatar_char = self.first_name[0]
        elif not self.avatar_char and self.username:
            self.avatar_char = self.username[0]
        super().save(*args, **kwargs)

    def __str__(self):
        role_label = dict(self.ROLE_CHOICES).get(self.role, self.role)
        return f"{self.get_full_name() or self.username} ({role_label})"


class RoleDefinition(models.Model):
    COLOR_CHOICES = [
        ('slate', 'خاکستری تیره'),
        ('indigo', 'نیلی'),
        ('blue', 'آبی'),
        ('emerald', 'سبز زمردی'),
        ('amber', 'کهربایی'),
        ('rose', 'سرخابی / قرمز'),
        ('purple', 'بنفش'),
        ('teal', 'فیروزه‌ای'),
    ]
    key = models.CharField(max_length=50, unique=True)
    name = models.CharField(max_length=100)
    description = models.TextField(blank=True, default='')
    color = models.CharField(max_length=20, choices=COLOR_CHOICES, default='blue')
    is_system = models.BooleanField(default=False)
    is_locked = models.BooleanField(default=False)
    page_permissions = models.JSONField(default=list, blank=True)
    action_permissions = models.JSONField(default=dict, blank=True)
    sort_order = models.IntegerField(default=100)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['sort_order', 'id']

    def __str__(self):
        return f"{self.name} ({self.key})"


class RolePermission(models.Model):
    role = models.CharField(max_length=50)
    permission_key = models.CharField(max_length=100) # page key or action key
    allowed = models.BooleanField(default=True)

    class Meta:
        unique_together = ('role', 'permission_key')

    def __str__(self):
        return f"{self.role} -> {self.permission_key}: {self.allowed}"


class BaseOrganizationConfig(models.Model):
    ALLOCATION_CHOICES = [
        ('FEFO', 'FEFO (اولویت تاریخ انقضای نزدیک‌تر)'),
        ('FIFO', 'FIFO (اولین ورودی، اولین خروجی)'),
        ('Manual', 'انتخاب دستی توسط انباردار'),
    ]
    CALENDAR_CHOICES = [
        ('jalali', 'هجری شمسی'),
        ('gregorian', 'میلادی'),
    ]
    org_name = models.CharField(max_length=150, default='سامانه هوشمند انبار امدادی')
    branch_name = models.CharField(max_length=100, default='شعبه مرکزی')
    base_code = models.CharField(max_length=50, default='IR-REL-01')
    province_city = models.CharField(max_length=100, default='تهران / ری')
    commander_name = models.CharField(max_length=100, default='دکتر سارا امینی')
    org_char = models.CharField(max_length=5, default='پ')
    phone = models.CharField(max_length=30, default='۰۲۱-۸۸۹۹۰۰۱۱')
    emergency_hotline = models.CharField(max_length=20, default='۱۱۲')
    address = models.TextField(default='تهران، بزرگراه شهید همت، ستاد مدیریت بحران و پدافند غیرعامل')
    stamp_title = models.CharField(max_length=100, default='مهررایا - لجستیک بحران')
    alert_threshold_low = models.IntegerField(default=20)
    alert_threshold_expiry_days = models.IntegerField(default=30)
    capacity_warning_pct = models.IntegerField(default=85)
    auto_fefo_enabled = models.BooleanField(default=True)
    default_allocation_method = models.CharField(max_length=20, choices=ALLOCATION_CHOICES, default='FEFO')
    require_qc_before_putaway = models.BooleanField(default=True)
    receipt_prefix = models.CharField(max_length=20, default='RCV')
    dispatch_prefix = models.CharField(max_length=20, default='DSP')
    request_prefix = models.CharField(max_length=20, default='REQ')
    calendar_type = models.CharField(max_length=20, choices=CALENDAR_CHOICES, default='jalali')
    currency_label = models.CharField(max_length=20, default='تومان')
    sms_alerts_enabled = models.BooleanField(default=True)
    email_alerts_enabled = models.BooleanField(default=False)
    audit_logging_enabled = models.BooleanField(default=True)
    session_timeout_minutes = models.IntegerField(default=120)
    maintenance_mode = models.BooleanField(default=False)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.org_name} ({self.branch_name})"


class AuditLogEntry(models.Model):
    created_at = models.DateTimeField(auto_now_add=True)
    user = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='audit_logs')
    user_name = models.CharField(max_length=100, default='سیستم')
    role = models.CharField(max_length=50, default='system')
    module = models.CharField(max_length=100)
    action = models.CharField(max_length=150)
    details = models.TextField(blank=True, default='')
    ip_address = models.CharField(max_length=50, default='127.0.0.1')

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"[{self.created_at}] {self.user_name} - {self.action} ({self.module})"
