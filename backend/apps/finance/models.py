from django.db import models

class ReliefBankAccount(models.Model):
    name = models.CharField(max_length=150)
    bank_name = models.CharField(max_length=100)
    account_number = models.CharField(max_length=50)
    card_number = models.CharField(max_length=30, blank=True)
    iban = models.CharField(max_length=50, blank=True)
    balance = models.BigIntegerField(default=0) # Toman
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.name} - {self.bank_name} ({self.balance:,} تومان)"


class ChartOfAccount(models.Model):
    TYPE_CHOICES = [
        ('asset', 'دارایی جاری و ثابت'),
        ('liability', 'بدهی‌های جاری و تعهدات'),
        ('equity', 'سرمایه و منابع اهدایی'),
        ('income', 'درآمدها و کمک‌های مردمی'),
        ('expense', 'هزینه‌های عملیاتی و لجستیک'),
    ]
    NATURE_CHOICES = [
        ('debtor', 'بدهکار'),
        ('creditor', 'بستانکار'),
    ]
    code = models.CharField(max_length=30, unique=True)
    name = models.CharField(max_length=150)
    account_type = models.CharField(max_length=30, choices=TYPE_CHOICES, default='asset')
    nature = models.CharField(max_length=20, choices=NATURE_CHOICES, default='debtor')
    balance = models.BigIntegerField(default=0)
    bank_account = models.ForeignKey(ReliefBankAccount, on_delete=models.SET_NULL, null=True, blank=True, related_name='chart_accounts')

    def __str__(self):
        return f"{self.code} - {self.name}"


class ProcurementDocument(models.Model):
    STATUS_CHOICES = [
        ('pending', 'در انتظار تخصیص اعتبار و تایید'),
        ('paid', 'پرداخت‌شده و تسویه قطعی'),
        ('cancelled', 'لغو شده'),
    ]
    doc_number = models.CharField(max_length=50, unique=True)
    doc_type = models.CharField(max_length=100, default='خرید مستقیم اقلام')
    supplier_name = models.CharField(max_length=200)
    item_name = models.CharField(max_length=200)
    invoice_no = models.CharField(max_length=100)
    amount = models.BigIntegerField(default=0) # Toman
    bank = models.ForeignKey(ReliefBankAccount, on_delete=models.SET_NULL, null=True, blank=True, related_name='procurements')
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='paid')
    date = models.CharField(max_length=20)
    description = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"خرید {self.doc_number} - {self.supplier_name} ({self.amount:,} تومان)"


class PettyCashLog(models.Model):
    TYPE_CHOICES = [
        ('expense', 'پرداخت هزینه عملیاتی'),
        ('topup', 'شارژ تنخواه انبار'),
    ]
    STATUS_CHOICES = [
        ('approved', 'تأیید‌شده'),
        ('pending', 'در انتظار تأیید سرپرست'),
        ('rejected', 'رد شده'),
    ]
    doc_number = models.CharField(max_length=50, unique=True)
    tx_type = models.CharField(max_length=30, choices=TYPE_CHOICES, default='expense')
    category = models.CharField(max_length=100, default='سوخت و ترابری')
    person = models.CharField(max_length=100)
    amount = models.BigIntegerField(default=0)
    description = models.TextField()
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='approved')
    date = models.CharField(max_length=20)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.doc_number} - {self.category} ({self.amount:,} تومان)"
