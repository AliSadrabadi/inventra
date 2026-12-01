from django.test import TestCase
from rest_framework import status
from rest_framework.test import APIClient
from apps.warehouses.models import Warehouse
from .models import AllocationRequest, AllocationItem, DispatchDocument, DispatchItem, ReliefDestination


class DispatchNestedAPITests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.warehouse = Warehouse.objects.create(code='WH-DISP-1', name='انبار اعزام')
        self.destination = ReliefDestination.objects.create(name='مقصد تست', region='تهران')

    def test_create_allocation_request_with_nested_items(self):
        payload = {
            'request_number': 'REQ-TEST-1',
            'destination': self.destination.id,
            'request_date': '1405/02/16',
            'items': [
                {
                    'item_name_raw': 'چادر امدادی',
                    'sku_raw': 'REL-TENT-4X3',
                    'requested_quantity': 15,
                    'uom': 'تخته',
                }
            ],
        }
        response = self.client.post('/api/dispatch/requests/', payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.data)
        self.assertEqual(AllocationRequest.objects.count(), 1)
        self.assertEqual(AllocationItem.objects.count(), 1)

    def test_create_dispatch_document_with_nested_items(self):
        payload = {
            'dispatch_number': 'DSP-TEST-1',
            'dispatch_date': '1405/02/16',
            'warehouse': self.warehouse.id,
            'destination': self.destination.id,
            'items': [
                {
                    'item_name_raw': 'چادر امدادی',
                    'sku_raw': 'REL-TENT-4X3',
                    'batch_number': 'B-1',
                    'quantity': 10,
                    'uom': 'تخته',
                    'unit_price': 4500000,
                }
            ],
        }
        response = self.client.post('/api/dispatch/dispatches/', payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.data)
        self.assertEqual(DispatchDocument.objects.count(), 1)
        self.assertEqual(DispatchItem.objects.count(), 1)
