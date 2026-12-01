from .models import RoleDefinition, RolePermission

ALL_OPERATIONAL_PAGES = [
    'dashboard',
    'dispatch-new-request',
    'dispatch-allocation',
    'dispatch-delivery-list',
    'dispatch-returns',
    'dispatch-destinations',
    'receiving-new',
    'receiving-list',
    'suppliers-donors',
    'putaway-queue',
    'putaway-execution',
    'picking-execution',
    'picking-monitor',
    'quarantine-inbound',
    'quarantine-returns',
    'quarantine-stock',
    'inventory',
    'inventory-catalog',
    'locations',
    'reports-valuation',
    'reports-turnover-alerts',
    'reports-traceability',
    'reports-audit-log',
    'finance-budget-accounts',
    'finance-procurement',
    'finance-petty-cash',
    'tasks',
    'comments',
    'drive',
]

SETTINGS_PAGES = [
    'settings-base',
    'settings-users',
    'settings-roles',
]

ALL_PAGES = ALL_OPERATIONAL_PAGES + SETTINGS_PAGES

ALL_ACTION_KEYS = [
    'addSection',
    'addShelf',
    'addStockItem',
    'manageCatalog',
    'approveAllocation',
    'resolveDiscrepancy',
    'manageBudgetPettyCash',
    'confirmReceiving',
    'approveQuarantineDisposal',
    'issueDispatch',
    'wizardConfig',
    'manageArchiveLock',
    'manageSettings',
    'manageUsers',
    'manageRoles',
]

DEFAULT_ROLE_TEMPLATES = [
    {
        'key': 'manager',
        'name': 'مدیر سامانه',
        'description': 'دسترسی کامل خواندنی و عملیاتی به تمامی ماژول‌ها، تنظیمات پایه، کاربران و ماتریس دسترسی.',
        'color': 'slate',
        'is_system': True,
        'is_locked': True,
        'sort_order': 1,
        'page_permissions': ALL_PAGES,
        'action_permissions': {k: True for k in ALL_ACTION_KEYS},
    },
    {
        'key': 'storekeeper',
        'name': 'انباردار ارشد',
        'description': 'مدیریت عملیات ورود کالا، جانمایی، موجودی و کاردکس، برداشت، تخصیص سهمیه و صدور بارنامه.',
        'color': 'blue',
        'is_system': True,
        'is_locked': False,
        'sort_order': 2,
        'page_permissions': ALL_OPERATIONAL_PAGES,
        'action_permissions': {
            **{k: True for k in ALL_ACTION_KEYS},
            'manageSettings': False,
            'manageUsers': False,
            'manageRoles': False,
        },
    },
    {
        'key': 'operator',
        'name': 'اپراتور عملیات میدانی',
        'description': 'اجرای جانمایی قفسه، برداشت کالا با اسکن، مشاهده نقشه قفسه‌ها و پیگیری وظایف شیفت.',
        'color': 'emerald',
        'is_system': True,
        'is_locked': False,
        'sort_order': 3,
        'page_permissions': ['dashboard', 'putaway-execution', 'picking-execution', 'locations', 'tasks', 'comments'],
        'action_permissions': {k: False for k in ALL_ACTION_KEYS},
    },
    {
        'key': 'auditor',
        'name': 'بازرس و ممیز',
        'description': 'بازبینی گزارش‌ها، رهگیری زنجیره کالا، تاریخچه ممیزی و پایش قرنطینه و مغایرت‌ها.',
        'color': 'amber',
        'is_system': True,
        'is_locked': False,
        'sort_order': 4,
        'page_permissions': [
            'dashboard',
            'inventory',
            'picking-monitor',
            'quarantine-inbound',
            'quarantine-returns',
            'quarantine-stock',
            'reports-valuation',
            'reports-turnover-alerts',
            'reports-traceability',
            'reports-audit-log',
            'drive',
        ],
        'action_permissions': {k: False for k in ALL_ACTION_KEYS},
    },
    {
        'key': 'finance',
        'name': 'امور مالی و تنخواه‌دار',
        'description': 'مدیریت حساب‌های بانکی و کدینگ، اسناد خرید، تنخواه پایگاه و گزارش ارزش‌گذاری موجودی.',
        'color': 'purple',
        'is_system': True,
        'is_locked': False,
        'sort_order': 5,
        'page_permissions': [
            'dashboard',
            'reports-valuation',
            'finance-budget-accounts',
            'finance-procurement',
            'finance-petty-cash',
            'drive',
        ],
        'action_permissions': {
            **{k: False for k in ALL_ACTION_KEYS},
            'manageBudgetPettyCash': True,
        },
    },
]


def sync_role_permissions_table(role_def: RoleDefinition) -> None:
    """Keep legacy RolePermission rows synchronized with RoleDefinition."""
    RolePermission.objects.filter(role=role_def.key).delete()
    rows = [
        RolePermission(role=role_def.key, permission_key=page_key, allowed=True)
        for page_key in (role_def.page_permissions or [])
    ]
    for action_key, allowed in (role_def.action_permissions or {}).items():
        rows.append(
            RolePermission(role=role_def.key, permission_key=f'action:{action_key}', allowed=bool(allowed))
        )
    if rows:
        RolePermission.objects.bulk_create(rows, ignore_conflicts=True)


def ensure_default_roles(reset_existing: bool = False) -> None:
    """Ensure starter roles exist in RoleDefinition; optionally restore system defaults."""
    if not reset_existing and RoleDefinition.objects.exists():
        return
    for tpl in DEFAULT_ROLE_TEMPLATES:
        if reset_existing:
            role_obj, _ = RoleDefinition.objects.update_or_create(
                key=tpl['key'],
                defaults=tpl,
            )
        else:
            role_obj, _ = RoleDefinition.objects.get_or_create(
                key=tpl['key'],
                defaults=tpl,
            )
        sync_role_permissions_table(role_obj)
