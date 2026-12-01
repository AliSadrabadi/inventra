from django.test import TestCase
from rest_framework import status
from rest_framework.test import APIClient
from apps.warehouses.models import Warehouse
from apps.putaway.models import PutawayQueueItem
from .models import ReceivingDocument, ReceivingItem, SupplierDonor


class ReceivingDocumentAPITests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.warehouse = Warehouse.objects.create(code='WH-TEST-1', name='انبار تست')
        self.supplier = SupplierDonor.objects.create(name='تأمین‌کننده تست')

    def test_create_receipt_with_nested_items_creates_putaway_queue(self):
        payload = {
            'doc_number': 'RCV-TEST-3333',
            'receiving_date': '1405/02/16',
            'receiving_time': '10:30',
            'supplier': self.supplier.id,
            'warehouse': self.warehouse.id,
            'waybill_number': '444',
            'driver_name': 'راننده تست',
            'vehicle_plate': '۳۴ ع ۱۱۲ - ایران ۲۱',
            'status': 'putaway_pending',
            'items': [
                {
                    'item_name_raw': 'چادر امدادی تیپ ۳×۴ ستاد',
                    'sku_raw': 'REL-TENT-4X3',
                    'batch_number': 'BATCH-1405-T9',
                    'quantity': 50,
                    'uom': 'تخته',
                    'unit_price': 4500000,
                    'expiry_date': '1412/01/01',
                }
            ],
        }
        response = self.client.post('/api/inbound/receipts/', payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.data)
        self.assertEqual(ReceivingDocument.objects.count(), 1)
        self.assertEqual(ReceivingItem.objects.count(), 1)
        self.assertEqual(PutawayQueueItem.objects.count(), 1)

        doc = ReceivingDocument.objects.first()
        item = doc.items.first()
        queue_item = PutawayQueueItem.objects.first()
        self.assertEqual(item.receiving_document_id, doc.id)
        self.assertEqual(queue_item.receiving_item_id, item.id)
        self.assertEqual(queue_item.doc_number, 'RCV-TEST-3333')
        self.assertEqual(queue_item.target_warehouse_id, self.warehouse.id)

    def test_create_draft_receipt_skips_putaway_queue(self):
        payload = {
            'doc_number': 'RCV-TEST-DRAFT',
            'receiving_date': '1405/02/16',
            'warehouse': self.warehouse.id,
            'status': 'draft',
            'items': [
                {
                    'item_name_raw': 'پتو امدادی',
                    'sku_raw': 'REL-BLK-01',
                    'batch_number': 'BATCH-1',
                    'quantity': 10,
                    'uom': 'تخته',
                    'unit_price': 500000,
                }
            ],
        }
        response = self.client.post('/api/inbound/receipts/', payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.data)
        self.assertEqual(ReceivingItem.objects.count(), 1)
        self.assertEqual(PutawayQueueItem.objects.count(), 0)

    def test_direct_receipt_item_endpoint_still_accepts_receiving_document(self):
        doc = ReceivingDocument.objects.create(
            doc_number='RCV-DIRECT-1',
            receiving_date='1405/02/16',
            warehouse=self.warehouse,
        )
        payload = {
            'receiving_document': doc.id,
            'item_name_raw': 'بسته غذایی',
            'sku_raw': 'FOOD-01',
            'batch_number': 'B-100',
            'quantity': 20,
            'uom': 'بسته',
            'unit_price': 100000,
        }
        response = self.client.post('/api/inbound/receipt-items/', payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.data)
        self.assertEqual(doc.items.count(), 1)
