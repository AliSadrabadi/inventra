from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from apps.core.models import BaseOrganizationConfig, RolePermission, AuditLogEntry
from apps.warehouses.models import Warehouse, Hall, Aisle, Shelf
from apps.inventory.models import StorageCategory, UomType, ItemCatalog, StockItem, InventoryCardex
from apps.inbound.models import SupplierDonor, ReceivingDocument, ReceivingItem
from apps.putaway.models import PutawayQueueItem, PutawayOperatorAlert
from apps.dispatch.models import ReliefDestination, AllocationRequest, AllocationItem, DispatchDocument, DispatchItem, MissionReturn
from apps.picking.models import PickingTask, PickingTaskItem
from apps.quarantine.models import QuarantineRecord
from apps.finance.models import ReliefBankAccount, ChartOfAccount, ProcurementDocument, PettyCashLog
from apps.drive_tasks.models import ArchiveDocument, ReliefTask, InternalComment

User = get_user_model()

class Command(BaseCommand):
    help = 'Populates the PostgreSQL database with full initial prototype seed data.'

    def handle(self, *args, **options):
        self.stdout.write(self.style.NOTICE('Starting database seed...'))

        # 1. Base Organization Config
        org_config, created = BaseOrganizationConfig.objects.get_or_create(
            id=1,
            defaults={
                'org_name': 'سامانه هوشمند انبار امدادی مهررایا',
                'branch_name': 'شعبه مرکزی و قرارگاه لجستیک بحران',
                'org_char': 'پ',
                'phone': '۰۲۱-۸۸۹۹۰۰۱۱',
                'emergency_hotline': '۱۱۲',
                'address': 'تهران، بزرگراه شهید همت، قرارگاه مرکزی مدیریت بحران و پدافند غیرعامل',
                'stamp_title': 'مهررایا - لجستیک بحران کشور',
                'alert_threshold_low': 25,
                'alert_threshold_expiry_days': 45,
                'auto_fefo_enabled': True,
                'sms_alerts_enabled': True,
            }
        )
        self.stdout.write(self.style.SUCCESS('BaseOrganizationConfig seeded.'))

        # 2. System Users
        users_data = [
            ('admin', 'admin123', 'مدیر', 'سامانه امینی', 'manager', 'دکتر سارا امینی', 'س', '۰۹۱۲۱۱۱۱۱۱۱'),
            ('storekeeper', 'store123', 'مهدی', 'رضایی', 'storekeeper', 'مهندس مهدی رضایی', 'م', '۰۹۱۲۲۲۲۲۲۲۲'),
            ('operator', 'oper123', 'علی', 'کریمی', 'operator', 'علی کریمی', 'ع', '۰۹۱۲۳۳۳۳۳۳۳'),
            ('auditor', 'audit123', 'مریم', 'صادقی', 'auditor', 'دکتر مریم صادقی', 'ص', '۰۹۱۲۴۴۴۴۴۴۴'),
            ('finance', 'fin123', 'مرتضی', 'کمالی', 'finance', 'حاج مرتضی کمالی', 'ک', '۰۹۱۲۵۵۵۵۵۵۵'),
        ]
        created_users = {}
        for username, password, fname, lname, role, full_label, av, phone in users_data:
            user, u_created = User.objects.get_or_create(
                username=username,
                defaults={
                    'first_name': fname,
                    'last_name': lname,
                    'role': role,
                    'avatar_char': av,
                    'phone': phone,
                    'is_staff': True,
                    'is_superuser': (role == 'manager'),
                }
            )
            if u_created:
                user.set_password(password)
                user.save()
            created_users[username] = user
        self.stdout.write(self.style.SUCCESS(f'{len(created_users)} Users created/verified.'))

        # 3. RBAC Permissions
        rbac_seed = [
            ('manager', 'all', True),
            ('storekeeper', 'dashboard', True),
            ('storekeeper', 'inventory', True),
            ('storekeeper', 'locations', True),
            ('storekeeper', 'receiving-new', True),
            ('storekeeper', 'receiving-list', True),
            ('storekeeper', 'putaway-queue', True),
            ('storekeeper', 'putaway-execution', True),
            ('storekeeper', 'dispatch-allocation', True),
            ('storekeeper', 'dispatch-delivery-list', True),
            ('storekeeper', 'picking-execution', True),
            ('storekeeper', 'quarantine-inbound', True),
            ('operator', 'putaway-execution', True),
            ('operator', 'picking-execution', True),
            ('operator', 'tasks', True),
        ]
        for role, pkey, allow in rbac_seed:
            RolePermission.objects.get_or_create(role=role, permission_key=pkey, defaults={'allowed': allow})

        # 4. Warehouses & Shelves
        wh1, _ = Warehouse.objects.get_or_create(
            code='WH-01',
            defaults={
                'name': 'انبار شماره ۱ - مرکزی امدادی (تجهیزات و اسکان)',
                'warehouse_type': 'سوله اصلی تجهیزات سنگین و چادر',
                'manager': 'مهندس مهدی رضایی',
                'temperature_condition': 'معمولی (۲۰ درجه)',
                'address': 'سوله A1 - ضلع شمالی قرارگاه',
                'total_capacity': 5000,
            }
        )
        wh2, _ = Warehouse.objects.get_or_create(
            code='WH-02',
            defaults={
                'name': 'انبار شماره ۲ - مواد غذایی و زیستی',
                'warehouse_type': 'سوله مجهز به سیستم تهویه و کنترل رطوبت',
                'manager': 'آقای شریفی',
                'temperature_condition': 'خنک (۱۵ الی ۱۸ درجه)',
                'address': 'سوله B2 - ضلع شرقی قرارگاه',
                'total_capacity': 4000,
            }
        )
        wh3, _ = Warehouse.objects.get_or_create(
            code='WH-03',
            defaults={
                'name': 'انبار شماره ۳ - اقلام دارویی، سرم و تجهیزات پزشکی',
                'warehouse_type': 'سوله کلین‌روم دارویی و زنجیره سرد',
                'manager': 'دکتر مهدوی',
                'temperature_condition': 'زنجیره سرد (۲ الی ۸ درجه و ۱۵ الی ۲۵)',
                'address': 'سوله C1 - بخش بهداشت و درمان',
                'total_capacity': 2500,
            }
        )

        # Halls & Aisles & Shelves
        hall1, _ = Hall.objects.get_or_create(warehouse=wh1, code='H-01', defaults={'name': 'سالن اصلی تجهیزات اسکان'})
        hall2, _ = Hall.objects.get_or_create(warehouse=wh2, code='H-02', defaults={'name': 'سالن اقلام غذایی و بقا'})

        aisle_a, _ = Aisle.objects.get_or_create(hall=hall1, code='AISLE-A', defaults={'name': 'راهرو چادرها و پتوها'})
        aisle_b, _ = Aisle.objects.get_or_create(hall=hall1, code='AISLE-B', defaults={'name': 'راهرو موتور برق و فنی'})
        aisle_c, _ = Aisle.objects.get_or_create(hall=hall2, code='AISLE-C', defaults={'name': 'راهرو کنسروجات و جیره'})

        shelves_config = [
            (aisle_a, 'A-12-01', 'طبقه ۱ چادرها', 120, 85, 'active'),
            (aisle_a, 'A-12-02', 'طبقه ۲ چادرها', 120, 110, 'active'),
            (aisle_a, 'A-12-03', 'طبقه ۳ چادرها', 120, 95, 'active'),
            (aisle_a, 'A-12-04', 'طبقه ۴ چادرها', 120, 20, 'active'),
            (aisle_b, 'B-05-01', 'سکوی ژنراتورها', 50, 32, 'active'),
            (aisle_b, 'B-05-02', 'سکوی پروژکتورها', 80, 50, 'active'),
            (aisle_c, 'C-01-01', 'پالت جیره‌های غذایی', 200, 180, 'active'),
            (aisle_c, 'C-01-02', 'پالت آب و آبمیوه', 250, 190, 'active'),
        ]
        created_shelves = {}
        for aisle, code, name, tot, used, st in shelves_config:
            sh, _ = Shelf.objects.get_or_create(
                code=code,
                defaults={
                    'aisle': aisle,
                    'name': name,
                    'levels': 4,
                    'total_capacity': tot,
                    'used_capacity': used,
                    'status': st,
                }
            )
            created_shelves[code] = sh

        self.stdout.write(self.style.SUCCESS('Warehouses, Halls, Aisles & Shelves created.'))

        # 5. Categories & UOMs
        cat_data = [
            ('اسکان و سرپناه', 'bg-blue-100 text-blue-800 border-blue-200', 'چادرها، زیرانداز، کیسه‌خواب و ابزار برپایی'),
            ('مواد غذایی و زیستی', 'bg-emerald-100 text-emerald-800 border-emerald-200', 'جیره‌های ۷۲ ساعته، کنسرو، آب و خرما'),
            ('بهداشت و درمان', 'bg-rose-100 text-rose-800 border-rose-200', 'دارو، سرم، ست تروما و لوازم پانسمان'),
            ('تجهیزات فنی و امدادی', 'bg-amber-100 text-amber-800 border-amber-200', 'موتور برق، پمپ تخلیه لجن، روشنایی'),
            ('پوشاک و پتو', 'bg-indigo-100 text-indigo-800 border-indigo-200', 'پتوی پشمی، کاپشن بادگیر، چکمه'),
        ]
        cats = {}
        for cname, cclass, cdesc in cat_data:
            c, _ = StorageCategory.objects.get_or_create(name=cname, defaults={'color_class': cclass, 'description': cdesc})
            cats[cname] = c

        uoms = {}
        for u in ['تخته', 'بسته', 'قوطی', 'کارتن', 'بطری', 'دستگاه', 'عدد', 'کیلوگرم', 'رول', 'پالت']:
            obj, _ = UomType.objects.get_or_create(name=u)
            uoms[u] = obj

        # 6. Item Catalog
        catalog_items_data = [
            ('REL-TENT-4X3', 'چادر امدادی تیپ ۴×۳ ستاد بحران', 'اسکان و سرپناه', 'تخته', 50, 1000, '626019283746', 42.0, 1, 4500000),
            ('REL-BLNK-WOOL', 'پتوی امدادی دولایه ضدحریق گلبافت', 'پوشاک و پتو', 'تخته', 200, 5000, '626019283750', 2.5, 10, 380000),
            ('REL-FOOD-72H', 'بسته جیره غذایی ۷۲ ساعته امدادی استاندارد', 'مواد غذایی و زیستی', 'بسته', 100, 3000, '626019283762', 4.8, 4, 650000),
            ('REL-MED-KIT', 'کیت امدادی ترومای اورژانس و کمک اولیه', 'بهداشت و درمان', 'بسته', 30, 800, '626019283775', 3.0, 5, 1200000),
            ('REL-GEN-5KW', 'موتور برق بنزینی پرتابل ۵ کیلووات استارتی', 'تجهیزات فنی و امدادی', 'دستگاه', 10, 100, '626019283789', 55.0, 1, 32000000),
            ('REL-WATER-CAN', 'گالن آب ۲۰ لیتری تاشو آنتی‌باکتریال', 'مواد غذایی و زیستی', 'عدد', 150, 2500, '626019283793', 0.6, 20, 140000),
            ('REL-HEATER-KER', 'بخاری نفتی تیوپی پرتابل امدادی', 'اسکان و سرپناه', 'دستگاه', 40, 600, '626019283801', 7.5, 1, 2800000),
            ('REL-LIGHT-SOL', 'پروژکتور خورشیدی کمپینگی سیار ۵۰ وات', 'تجهیزات فنی و امدادی', 'دستگاه', 25, 400, '626019283815', 3.8, 4, 1750000),
            ('REL-HYG-FAM', 'بسته بهداشتی اختصاصی خانواده ۵ نفره', 'بهداشت و درمان', 'بسته', 100, 2000, '626019283829', 5.2, 5, 420000),
            ('REL-STRETCHER', 'برانکارد تاشو آلومینیومی صحرایی', 'بهداشت و درمان', 'عدد', 20, 300, '626019283833', 6.0, 2, 3200000),
        ]
        cat_items = {}
        for sku, name, c_name, u_name, min_s, max_s, bcode, w, p_qty, price in catalog_items_data:
            item, _ = ItemCatalog.objects.get_or_create(
                sku=sku,
                defaults={
                    'name': name,
                    'category': cats.get(c_name),
                    'uom': uoms.get(u_name),
                    'min_stock': min_s,
                    'max_stock': max_s,
                    'barcode': bcode,
                    'weight_kg': w,
                    'standard_pack_qty': p_qty,
                    'unit_price': price,
                }
            )
            cat_items[sku] = item

        self.stdout.write(self.style.SUCCESS(f'{len(cat_items)} Master Catalog Items created.'))

        # 7. Physical Stock Items (Batches)
        stock_seed = [
            ('REL-TENT-4X3', wh1, 'A-12-01', 'BATCH-1403-T1', 340, 20, 4500000, '1403/05/10', '1410/05/10', 'شرکت نساجی هلال ایران', 'available'),
            ('REL-TENT-4X3', wh1, 'A-12-02', 'BATCH-1404-T2', 210, 0, 4500000, '1404/01/15', '1411/01/15', 'شرکت نساجی هلال ایران', 'available'),
            ('REL-BLNK-WOOL', wh1, 'A-12-03', 'BATCH-1404-B1', 1250, 150, 380000, '1404/02/01', '1412/02/01', 'صنایع پتو بافی گلبافت', 'available'),
            ('REL-FOOD-72H', wh2, 'C-01-01', 'BATCH-1404-FD8', 850, 50, 650000, '1404/06/10', '1406/06/10', 'شرکت صنایع غذایی طبیعت', 'available'),
            ('REL-FOOD-72H', wh2, 'C-01-02', 'BATCH-1403-FD1', 120, 0, 650000, '1403/02/10', '1405/03/15', 'شرکت صنایع غذایی طبیعت', 'available'),
            ('REL-MED-KIT', wh3, 'M-01-01', 'BATCH-1404-MD4', 310, 15, 1200000, '1404/04/01', '1407/04/01', 'جمعیت هلال احمر تجهیزات پزشکی', 'available'),
            ('REL-GEN-5KW', wh1, 'B-05-01', 'BATCH-1404-GN1', 28, 4, 32000000, '1404/01/10', '', 'صنایع الکتریک توان سازان', 'available'),
            ('REL-WATER-CAN', wh2, 'C-01-02', 'BATCH-1404-WT3', 950, 0, 140000, '1404/03/12', '', 'پلیمر گستران کویر', 'available'),
            ('REL-LIGHT-SOL', wh1, 'B-05-02', 'BATCH-1404-LS2', 145, 10, 1750000, '1404/05/20', '', 'خیرین مجمع انرژی سبز', 'available'),
            ('REL-HYG-FAM', wh3, 'M-02-01', 'BATCH-1404-HG6', 580, 40, 420000, '1404/03/15', '1407/03/15', 'شرکت بهداشتی گلرنگ', 'available'),
        ]
        created_stocks = []
        for sku, wh, loc, batch, qty, res, price, p_date, exp_date, donor, st in stock_seed:
            item = cat_items.get(sku)
            if item:
                shelf = created_shelves.get(loc)
                stk, _ = StockItem.objects.get_or_create(
                    catalog_item=item,
                    warehouse=wh,
                    batch_number=batch,
                    defaults={
                        'shelf': shelf,
                        'location_label': loc,
                        'quantity': qty,
                        'reserved_quantity': res,
                        'unit_price': price,
                        'production_date': p_date,
                        'expiry_date': exp_date,
                        'donor_supplier': donor,
                        'status': st,
                    }
                )
                created_stocks.append(stk)

        self.stdout.write(self.style.SUCCESS(f'{len(created_stocks)} Physical Stock Batches created.'))

        # 8. Suppliers & Donors
        suppliers_seed = [
            ('شرکت صنایع نساجی هلال ایران', 'official_supplier', 'مهندس باقری', '۰۲۱-۶۶۴۴۵۵۶۶', '۱۰۱۰۰۹۸۷۶۵۴', 'تهران، کیلومتر ۱۴ جاده مخصوص کرج', 4.9, 14500000000),
            ('شرکت صنایع غذایی طبیعت سبز میهن', 'official_supplier', 'آقای صادق‌زاده', '۰۲۱-۴۴۹۹۱۱۰۰', '۱۰۱۰۲۲۳۳۴۴۵', 'تهران، شهرک صنعتی سیمین‌دشت', 4.8, 9800000000),
            ('مجمع خیرین سلامت و بحران کشور', 'donor_charity', 'دکتر اسماعیلی', '۰۲۱-۸۸۷۷۶۶۵۵', '۱۰۳۲۰۰۱۱۴۴۰', 'تهران، خیابان ولیعصر، بالاتر از توانیر', 5.0, 24000000000),
            ('بنیاد نیکوکاری برکت ستاد اجرایی', 'donor_charity', 'مهندس احمدیان', '۰۲۱-۸۸۲۲۳۳۴۴', '۱۰۱۰۰۵۵۶۶۷۷', 'تهران، خیابان شهید مطهری', 4.9, 31000000000),
            ('کمیته بین‌المللی صلیب سرخ (ICRC)', 'international_org', 'خانم هلنا دورانت', '۰۲۱-۲۲۰۰۹۹۸۸', '۹۹۰۰۱۱۲۲۳۳', 'تهران، خیابان پاسداران، بوستان دوم', 5.0, 48000000000),
        ]
        suppliers = {}
        for sname, cat, cp, ph, nid, addr, rate, tot_val in suppliers_seed:
            s, _ = SupplierDonor.objects.get_or_create(
                name=sname,
                defaults={
                    'category': cat,
                    'contact_person': cp,
                    'phone': ph,
                    'national_id': nid,
                    'address': addr,
                    'reliability_rating': rate,
                    'total_value_toman': tot_val,
                }
            )
            suppliers[sname] = s

        # 9. Receiving Documents
        rec1, _ = ReceivingDocument.objects.get_or_create(
            doc_number='REC-1405-0104',
            defaults={
                'receiving_date': '1405/02/14',
                'receiving_time': '۰۹:۴۵',
                'supplier': suppliers.get('شرکت صنایع نساجی هلال ایران'),
                'supplier_name_raw': 'شرکت صنایع نساجی هلال ایران',
                'warehouse': wh1,
                'waybill_number': 'BL-IR-998231',
                'driver_name': 'رضا احمدی‌پور',
                'driver_phone': '۰۹۱۲۵۵۵۴۳۲۱',
                'vehicle_plate': '۴۴ ع ۲۱۸ - ایران ۶۸',
                'qc_passed': True,
                'status': 'putaway_pending',
                'notes': 'محموله با رعایت کامل پروتکل رطوبتی تحویل و شمارش اولیه انجام شد.',
            }
        )
        ReceivingItem.objects.get_or_create(
            receiving_document=rec1,
            item_name_raw='چادر امدادی تیپ ۴×۳ ستاد بحران',
            batch_number='BATCH-1404-T2',
            defaults={
                'catalog_item': cat_items.get('REL-TENT-4X3'),
                'sku_raw': 'REL-TENT-4X3',
                'quantity': 210,
                'uom': 'تخته',
                'unit_price': 4500000,
                'qc_status': 'passed',
                'putaway_completed': False,
            }
        )

        rec2, _ = ReceivingDocument.objects.get_or_create(
            doc_number='REC-1405-0105',
            defaults={
                'receiving_date': '1405/02/15',
                'receiving_time': '۱۱:۲۰',
                'supplier': suppliers.get('شرکت صنایع غذایی طبیعت سبز میهن'),
                'supplier_name_raw': 'شرکت صنایع غذایی طبیعت سبز میهن',
                'warehouse': wh2,
                'waybill_number': 'BL-TAB-4401',
                'driver_name': 'محمد قنبری',
                'driver_phone': '۰۹۱۸۴۴۴۹۹۰۰',
                'vehicle_plate': '۱۱ ل ۳۴۵ - ایران ۲۱',
                'qc_passed': True,
                'status': 'completed',
                'notes': 'جیره ۷۲ ساعته دارای گواهی بهداشت و نمونه آزمایشگاهی سالم.',
            }
        )
        ReceivingItem.objects.get_or_create(
            receiving_document=rec2,
            item_name_raw='بسته جیره غذایی ۷۲ ساعته امدادی استاندارد',
            batch_number='BATCH-1404-FD8',
            defaults={
                'catalog_item': cat_items.get('REL-FOOD-72H'),
                'sku_raw': 'REL-FOOD-72H',
                'quantity': 850,
                'uom': 'بسته',
                'unit_price': 650000,
                'qc_status': 'passed',
                'putaway_completed': True,
            }
        )

        # 10. Putaway Queue
        PutawayQueueItem.objects.get_or_create(
            doc_number='REC-1405-0104',
            batch_number='BATCH-1404-T2',
            defaults={
                'sku': 'REL-TENT-4X3',
                'item_name': 'چادر امدادی تیپ ۴×۳ ستاد بحران',
                'quantity': 210,
                'uom': 'تخته',
                'target_warehouse': wh1,
                'suggested_shelf': created_shelves.get('A-12-04'),
                'suggested_location_label': 'A-12-04',
                'assigned_operator': 'علی کریمی (اپراتور لیفتراک)',
                'priority': 'urgent',
                'status': 'pending',
                'notes': 'انتقال با پالت‌تراک به قفسه ردیف ۴ راهرو A پیشنهاد شده است.',
            }
        )

        # 11. Relief Destinations
        destinations_seed = [
            ('اردوگاه اسکان اضطراری خوی', 'آذربایجان غربی', 'مهندس پاشایی', '۰۴۴-۳۶۲۲۰۰۱۱', 1200, 'critical', 'فعال و پذیرش اسکان زلزله', 'خوی، ورزشگاه شهید چمران'),
            ('بیمارستان صحرایی شهدای سلامت پل‌دختر', 'لرستان', 'دکتر مرادی', '۰۶۶-۴۲۲۲۳۳۴۴', 600, 'critical', 'آماده‌باش سیلاب فصلی', 'پل‌دختر، مجاورت جاده اصلی'),
            ('پایگاه امداد و نجات کوهستان سرپل ذهاب', 'کرمانشاه', 'آقای رستمی', '۰۸۳-۴۲۲۲۰۰۹۹', 450, 'medium', 'پایش دوره‌ای و اسکان پشتیبان', 'سرپل ذهاب، ابتدای محور بازی‌دراز'),
            ('کمپ اسکان موقت زلزله‌زدگان قطور', 'آذربایجان غربی', 'آقای خلیلی', '۰۴۴-۳۶۳۳۴۴۵۵', 800, 'high', 'توزیع اقلام زیستی و وسایل گرمایشی', 'منطقه مرزی قطور'),
            ('مرکز امداد و تدارکات سیلاب دشتیاری', 'سیستان و بلوچستان', 'مهندس بلوچ', '۰۵۴-۳۸۲۲۰۰۱۱', 1500, 'high', 'امدادرسانی روستاهای محاصره در آب', 'چابهار، بخش دشتیاری'),
        ]
        dests = {}
        for dname, reg, cp, ph, cap, urg, cur_st, addr in destinations_seed:
            d, _ = ReliefDestination.objects.get_or_create(
                name=dname,
                defaults={
                    'region': reg,
                    'contact_person': cp,
                    'phone': ph,
                    'capacity_families': cap,
                    'urgency_level': urg,
                    'current_status': cur_st,
                    'address': addr,
                }
            )
            dests[dname] = d

        # 12. Allocation Requests
        req1, _ = AllocationRequest.objects.get_or_create(
            request_number='REQ-1405-042',
            defaults={
                'destination': dests.get('اردوگاه اسکان اضطراری خوی'),
                'destination_name_raw': 'اردوگاه اسکان اضطراری خوی',
                'request_date': '1405/02/14',
                'urgency': 'critical',
                'status': 'allocated',
                'allocation_method': 'FEFO',
                'notes': 'نیاز فوری به چادر و وسایل گرمایشی جهت زلزله‌زدگان سرمای شبانه.',
            }
        )
        AllocationItem.objects.get_or_create(
            allocation_request=req1,
            item_name_raw='چادر امدادی تیپ ۴×۳ ستاد بحران',
            defaults={
                'catalog_item': cat_items.get('REL-TENT-4X3'),
                'sku_raw': 'REL-TENT-4X3',
                'requested_quantity': 100,
                'allocated_quantity': 100,
                'uom': 'تخته',
            }
        )
        AllocationItem.objects.get_or_create(
            allocation_request=req1,
            item_name_raw='پتوی امدادی دولایه ضدحریق گلبافت',
            defaults={
                'catalog_item': cat_items.get('REL-BLNK-WOOL'),
                'sku_raw': 'REL-BLNK-WOOL',
                'requested_quantity': 400,
                'allocated_quantity': 400,
                'uom': 'تخته',
            }
        )

        req2, _ = AllocationRequest.objects.get_or_create(
            request_number='REQ-1405-043',
            defaults={
                'destination': dests.get('مرکز امداد و تدارکات سیلاب دشتیاری'),
                'destination_name_raw': 'مرکز امداد و تدارکات سیلاب دشتیاری',
                'request_date': '1405/02/15',
                'urgency': 'high',
                'status': 'pending',
                'allocation_method': 'FEFO',
                'notes': 'درخواست آب آشامیدنی، جیره غذایی و کیت‌های بهداشتی.',
            }
        )
        AllocationItem.objects.get_or_create(
            allocation_request=req2,
            item_name_raw='بسته جیره غذایی ۷۲ ساعته امدادی استاندارد',
            defaults={
                'catalog_item': cat_items.get('REL-FOOD-72H'),
                'sku_raw': 'REL-FOOD-72H',
                'requested_quantity': 500,
                'allocated_quantity': 0,
                'uom': 'بسته',
            }
        )

        # 13. Dispatch Documents
        disp1, _ = DispatchDocument.objects.get_or_create(
            dispatch_number='DSP-1405-0812',
            defaults={
                'dispatch_date': '1405/02/14',
                'dispatch_time': '۱۵:۳۰',
                'request': req1,
                'destination': dests.get('اردوگاه اسکان اضطراری خوی'),
                'destination_name_raw': 'اردوگاه اسکان اضطراری خوی',
                'vehicle_type': 'کامیون ۱۰ تن ده چرخ هلال احمر',
                'vehicle_plate': '۵۶ ع ۲۳۱ - ایران ۱۱',
                'driver_name': 'حسین اسدی',
                'driver_phone': '۰۹۱۲۴۴۴۵۵۶۶',
                'receiver_name': 'مهندس پاشایی (فرماندار میدانی)',
                'warehouse': wh1,
                'status': 'in_transit',
                'notes': 'بارنامه رسمی و پلمب محموله انجام شد. مسیر اتوبان قزوین-زنجان-تبریز.',
            }
        )
        DispatchItem.objects.get_or_create(
            dispatch_document=disp1,
            item_name_raw='چادر امدادی تیپ ۴×۳ ستاد بحران',
            batch_number='BATCH-1403-T1',
            defaults={
                'catalog_item': cat_items.get('REL-TENT-4X3'),
                'sku_raw': 'REL-TENT-4X3',
                'quantity': 100,
                'uom': 'تخته',
                'unit_price': 4500000,
            }
        )
        DispatchItem.objects.get_or_create(
            dispatch_document=disp1,
            item_name_raw='پتوی امدادی دولایه ضدحریق گلبافت',
            batch_number='BATCH-1404-B1',
            defaults={
                'catalog_item': cat_items.get('REL-BLNK-WOOL'),
                'sku_raw': 'REL-BLNK-WOOL',
                'quantity': 400,
                'uom': 'تخته',
                'unit_price': 380000,
            }
        )

        # 14. Mission Returns
        MissionReturn.objects.get_or_create(
            return_number='RET-1405-019',
            defaults={
                'dispatch_ref': 'DSP-1405-0790',
                'destination': 'اردوگاه سرپل ذهاب',
                'return_date': '1405/02/10',
                'reason': 'مازاد بر نیاز پس از پایان فاز اسکان',
                'status': 'inspection_pending',
                'item_name': 'پتوی امدادی دولایه ضدحریق گلبافت',
                'sku': 'REL-BLNK-WOOL',
                'batch_number': 'BATCH-1404-B1',
                'quantity': 150,
                'uom': 'تخته',
                'inspected_by': 'کارشناس کیفی انبار',
                'notes': 'بسته‌بندی‌ها سالم و بدون نفوذ رطوبت گزارش شده است.',
            }
        )

        # 15. Picking Task
        ptask, _ = PickingTask.objects.get_or_create(
            task_number='PICK-1405-021',
            defaults={
                'allocation_request': req1,
                'assigned_picker': 'علی کریمی (اپراتور شیفت ۱)',
                'status': 'completed',
                'notes': 'تمام اقلام با موفقیت جمع‌آوری و به سکوی بارگیری هدایت شدند.',
            }
        )
        PickingTaskItem.objects.get_or_create(
            task=ptask,
            item_name='چادر امدادی تیپ ۴×۳ ستاد بحران',
            batch_number='BATCH-1403-T1',
            defaults={
                'sku': 'REL-TENT-4X3',
                'location_label': 'A-12-01',
                'requested_qty': 100,
                'picked_qty': 100,
                'uom': 'تخته',
                'is_scanned': True,
            }
        )
        PickingTaskItem.objects.get_or_create(
            task=ptask,
            item_name='پتوی امدادی دولایه ضدحریق گلبافت',
            batch_number='BATCH-1404-B1',
            defaults={
                'sku': 'REL-BLNK-WOOL',
                'location_label': 'A-12-03',
                'requested_qty': 400,
                'picked_qty': 400,
                'uom': 'تخته',
                'is_scanned': True,
            }
        )

        # 16. Quarantine Records
        QuarantineRecord.objects.get_or_create(
            qc_number='QC-1405-008',
            defaults={
                'source_type': 'inbound',
                'reference_doc': 'REC-1405-0098',
                'catalog_item': cat_items.get('REL-FOOD-72H'),
                'item_name': 'بسته جیره غذایی ۷۲ ساعته امدادی استاندارد',
                'sku': 'REL-FOOD-72H',
                'batch_number': 'BATCH-1403-FD1',
                'quantity': 120,
                'uom': 'بسته',
                'quarantine_date': '1405/02/08',
                'reason': 'نزدیک شدن به مهلت انقضا (زیر ۳۰ روز) و پارگی کارتن‌های جانبی بر اثر فشار باربری',
                'location_label': 'سوله قرنطینه - زون Q1',
                'assigned_expert': 'دکتر مهدوی (کارشناس کیفی)',
                'status': 'testing',
                'notes': 'نمونه‌برداری جهت آزمایش عدم فساد بیولوژیک انجام گردید.',
            }
        )
        QuarantineRecord.objects.get_or_create(
            qc_number='QC-1405-009',
            defaults={
                'source_type': 'returns',
                'reference_doc': 'RET-1405-015',
                'catalog_item': cat_items.get('REL-TENT-4X3'),
                'item_name': 'چادر امدادی تیپ ۴×۳ ستاد بحران',
                'sku': 'REL-TENT-4X3',
                'batch_number': 'BATCH-1402-T9',
                'quantity': 14,
                'uom': 'تخته',
                'quarantine_date': '1405/02/12',
                'reason': 'شکستگی میله‌های فلزی بر اثر طوفان شدید در ماموریت میدانی',
                'location_label': 'سوله قرنطینه - کارگاه تعمیرات Q3',
                'assigned_expert': 'مهندس کاظمی',
                'status': 'pending_decision',
                'notes': 'بررسی امکان بازسازی میله‌ها در کارگاه هلال احمر.',
            }
        )

        # 17. Relief Bank Accounts
        bank_gov, _ = ReliefBankAccount.objects.get_or_create(
            name='حساب اعتبارات دولتی ستاد مدیریت بحران',
            defaults={
                'bank_name': 'بانک ملی ایران - شعبه مرکزی',
                'account_number': '۰۱۱۰۹۹۸۸۷۷۰۰۲',
                'card_number': '۶۰۳۷-۹۹۷۵-۱۱۲۲-۳۳۴۴',
                'iban': 'IR120170000000110998877002',
                'balance': 85400000000,
            }
        )
        bank_charity, _ = ReliefBankAccount.objects.get_or_create(
            name='حساب وجوه امانی خیرین و کمک‌های مردمی',
            defaults={
                'bank_name': 'بانک ملت - شعبه اسکان',
                'account_number': '۴۴۱۱۲۲۳۳۹۹',
                'card_number': '۶۱۰۴-۳۳۷۸-۹۹۰۰-۱۱۲۲',
                'iban': 'IR980120000000004411223399',
                'balance': 42800000000,
            }
        )
        bank_petty, _ = ReliefBankAccount.objects.get_or_create(
            name='حساب تنخواه عملیاتی و فوری پایگاه',
            defaults={
                'bank_name': 'بانک صادرات ایران - شعبه بهار',
                'account_number': '۰۳۰۴۴۵۵۶۶۱۰۰۹',
                'card_number': '۶۰۳۷-۶۹۱۱-۵۵۴۴-۳۳۲۲',
                'iban': 'IR450190000000003044556610',
                'balance': 350000000,
            }
        )

        # 18. Chart of Accounts
        coa_seed = [
            ('۱۰۱۰', 'موجودی وجوه نقد و حساب‌های بانکی', 'asset', 'debtor', 128550000000, bank_gov),
            ('۱۰۲۰', 'موجودی کالاهای امدادی و زیستی در انبارها', 'asset', 'debtor', 41200000000, None),
            ('۲۰۱۰', 'بستانکاران تجاری و شرکت‌های تأمین‌کننده', 'liability', 'creditor', 6400000000, None),
            ('۳۰۱۰', 'حساب سرمایه و دارایی خالص قرارگاه', 'equity', 'creditor', 150000000000, None),
            ('۴۰۱۰', 'درآمد ناشی از تخصیص بودجه اضطراری کشور', 'income', 'creditor', 80000000000, None),
            ('۴۰۲۰', 'وجوه اهدایی خیرین، اشخاص و سازمان‌های بین‌المللی', 'income', 'creditor', 35000000000, None),
            ('۵۰۱۰', 'هزینه خرید اقلام و تجهیزات امدادی', 'expense', 'debtor', 28500000000, None),
            ('۵۰۲۰', 'هزینه‌های حمل، باربری و ترانزیت بحران', 'expense', 'debtor', 4200000000, None),
            ('۵۰۳۰', 'هزینه‌های تعمیرات، سرویس و نگهداری ناوگان و انبار', 'expense', 'debtor', 1150000000, None),
        ]
        for ccode, cname, ctype, cnat, bal, b_acc in coa_seed:
            ChartOfAccount.objects.get_or_create(
                code=ccode,
                defaults={
                    'name': cname,
                    'account_type': ctype,
                    'nature': cnat,
                    'balance': bal,
                    'bank_account': b_acc,
                }
            )

        # 19. Procurement Documents
        ProcurementDocument.objects.get_or_create(
            doc_number='PUR-1405-0315',
            defaults={
                'doc_type': 'خرید مستقیم اقلام زیستی و چادر',
                'supplier_name': 'شرکت صنایع نساجی هلال ایران',
                'item_name': 'چادر امدادی تیپ ۴×۳ ستاد بحران',
                'invoice_no': 'FAC-1405-8812',
                'amount': 945000000,
                'bank': bank_gov,
                'status': 'paid',
                'date': '1405/02/12',
                'description': 'تسویه کامل صورت‌حساب خرید سری دوم چادرهای ضدآب.',
            }
        )
        ProcurementDocument.objects.get_or_create(
            doc_number='PUR-1405-0316',
            defaults={
                'doc_type': 'خدمات باربری و ترابری ناوگان سنگین',
                'supplier_name': 'شرکت حمل و نقل سراسری ترانزیت بحران',
                'item_name': 'کرایه حمل ۱۰ دستگاه تریلی کفی به مقصد خوی',
                'invoice_no': 'FAC-TR-904',
                'amount': 185000000,
                'bank': bank_gov,
                'status': 'paid',
                'date': '1405/02/14',
                'description': 'کرایه حمل اضطراری محموله اسکان با تایید بارنامه ستاد.',
            }
        )

        # 20. Petty Cash
        PettyCashLog.objects.get_or_create(
            doc_number='PTY-1405-091',
            defaults={
                'tx_type': 'expense',
                'category': 'سوخت و گازوئیل ژنراتورهای پایگاه',
                'person': 'اصغر زمانی (مسئول تأسیسات)',
                'amount': 12500000,
                'description': 'خرید سوخت گازوئیل ژنراتورهای برق اضطراری سوله ۱ و ۲',
                'status': 'approved',
                'date': '1405/02/14',
            }
        )
        PettyCashLog.objects.get_or_create(
            doc_number='PTY-1405-092',
            defaults={
                'tx_type': 'expense',
                'category': 'پذیرایی و تغذیه شیفت شب امدادگران',
                'person': 'علی کریمی (اپراتور شیفت)',
                'amount': 4800000,
                'description': 'تامین وعده غذایی گرم تیم بارگیری شبانه خوی',
                'status': 'approved',
                'date': '1405/02/15',
            }
        )

        # 21. Drive Documents
        ArchiveDocument.objects.get_or_create(
            title='بارنامه رسمی حمل محموله چادر به مقصد خوی (۱۰ تن)',
            defaults={
                'category': 'waybill',
                'file_type': 'PDF',
                'file_size': '۲.۴ MB',
                'reference_doc': 'DSP-1405-0812',
                'uploaded_by': 'مهندس مهدی رضایی',
                'upload_date': '1405/02/14',
            }
        )
        ArchiveDocument.objects.get_or_create(
            title='گواهی کنترل کیفیت و تأییدیه استاندارد بهداشت پتوهای هلال',
            defaults={
                'category': 'certificate',
                'file_type': 'PDF',
                'file_size': '۱.۱ MB',
                'reference_doc': 'REC-1405-0104',
                'uploaded_by': 'دکتر مهدوی',
                'upload_date': '1405/02/14',
            }
        )

        # 22. Relief Tasks
        ReliefTask.objects.get_or_create(
            title='بازرسی سیستم اطفای حریق و کپسول‌های CO2 سوله شماره ۱',
            defaults={
                'description': 'چک کردن فشار مانومتر و تاریخ شارژ تمامی ۲۴ کپسول مستقر در راهروهای A و B.',
                'assigned_to': 'اصغر زمانی (تأسیسات)',
                'priority': 'high',
                'due_date': '1405/02/20',
                'status': 'in_progress',
            }
        )
        ReliefTask.objects.get_or_create(
            title='انبارگردانی دوره‌ای قفسه‌های راهروی C (مواد غذایی)',
            defaults={
                'description': 'شمارش دقیق پالت‌های جیره ۷۲ ساعته و تطبیق با کاردکس سامانه.',
                'assigned_to': 'مهندس مهدی رضایی',
                'priority': 'medium',
                'due_date': '1405/02/25',
                'status': 'todo',
            }
        )

        # 23. Internal Comments
        InternalComment.objects.get_or_create(
            author='مهندس مهدی رضایی',
            message='بارگیری محموله چادرهای زلزله خوی با موفقیت به پایان رسید و خودرو ساعت ۱۵:۳۰ حرکت کرد.',
            defaults={
                'role_label': 'انباردار ارشد',
                'channel': 'عملیات بارگیری خوی',
            }
        )
        InternalComment.objects.get_or_create(
            author='علی کریمی',
            message='قفسه ردیف ۴ در راهروی A آماده چیدمان محموله جدید است و پالت‌تراک شارژ کامل دارد.',
            defaults={
                'role_label': 'اپراتور شیفت ۱',
                'channel': 'جانمایی و قفسه‌بندی',
            }
        )

        # 24. Audit Log Entries
        AuditLogEntry.objects.get_or_create(
            module='سامانه اصلی',
            action='راه‌اندازی اولیه و ورود به سیستم',
            defaults={
                'user': created_users.get('admin'),
                'user_name': 'دکتر سارا امینی',
                'role': 'مدیر سامانه',
                'details': 'ورود موفق به سامانه و پایش داشبورد وضعیت اضطراری.',
                'ip_address': '127.0.0.1',
            }
        )
        AuditLogEntry.objects.get_or_create(
            module='خروج و اعزام',
            action='صدور حواله خروج شماره DSP-1405-0812',
            defaults={
                'user': created_users.get('storekeeper'),
                'user_name': 'مهندس مهدی رضایی',
                'role': 'انباردار ارشد',
                'details': 'ثبت بارنامه و حواله خروج ۱۰۰ تخته چادر و ۴۰۰ تخته پتو به مقصد خوی.',
                'ip_address': '127.0.0.1',
            }
        )

        self.stdout.write(self.style.SUCCESS('*** SEED COMPLETED SUCCESSFULLY! All mock data stored in PostgreSQL! ***'))
