from django.test import TestCase
from rest_framework import status
from rest_framework.test import APIClient
from .models import BaseOrganizationConfig, RoleDefinition, RolePermission, User


class CoreSettingsAndRBACTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.org = BaseOrganizationConfig.objects.create(id=1, org_name='پایگاه تست')

    def test_roles_endpoint_auto_seeds_defaults_and_creates_custom_role(self):
        list_res = self.client.get('/api/auth/roles/')
        self.assertEqual(list_res.status_code, status.HTTP_200_OK)
        keys = {r['key'] for r in list_res.data}
        self.assertTrue({'manager', 'storekeeper', 'operator', 'auditor', 'finance'}.issubset(keys))

        create_res = self.client.post(
            '/api/auth/roles/',
            {
                'key': 'qc_supervisor',
                'name': 'سرپرست کنترل کیفیت',
                'description': 'نظارت بر قرنطینه و تایید سلامت کالا',
                'color': 'teal',
                'page_permissions': ['dashboard', 'quarantine-inbound', 'quarantine-stock'],
                'action_permissions': {'approveQuarantineDisposal': True},
            },
            format='json',
        )
        self.assertEqual(create_res.status_code, status.HTTP_201_CREATED, create_res.data)
        self.assertTrue(
            RolePermission.objects.filter(role='qc_supervisor', permission_key='quarantine-inbound', allowed=True).exists()
        )

        # Assign a user to the custom role
        user_res = self.client.post(
            '/api/auth/users/',
            {
                'username': 'qc_lead_1',
                'first_name': 'نازنین',
                'last_name': 'فرهادی',
                'role': 'qc_supervisor',
                'branch': 'انبار ۱',
            },
            format='json',
        )
        self.assertEqual(user_res.status_code, status.HTTP_201_CREATED, user_res.data)
        self.assertEqual(user_res.data['role_name'], 'سرپرست کنترل کیفیت')

        # Cannot delete role while users are assigned to it
        role_id = create_res.data['id']
        del_blocked = self.client.delete(f'/api/auth/roles/{role_id}/')
        self.assertEqual(del_blocked.status_code, status.HTTP_400_BAD_REQUEST)

        # Reassign user, then deletion succeeds
        self.client.patch(f"/api/auth/users/{user_res.data['id']}/", {'role': 'operator'}, format='json')
        del_ok = self.client.delete(f'/api/auth/roles/{role_id}/')
        self.assertEqual(del_ok.status_code, status.HTTP_204_NO_CONTENT)

    def test_locked_manager_role_cannot_be_deleted_or_restricted(self):
        self.client.get('/api/auth/roles/')
        mgr = RoleDefinition.objects.get(key='manager')
        del_res = self.client.delete(f'/api/auth/roles/{mgr.id}/')
        self.assertEqual(del_res.status_code, status.HTTP_400_BAD_REQUEST)

        patch_res = self.client.patch(
            f'/api/auth/roles/{mgr.id}/',
            {'page_permissions': ['dashboard']},
            format='json',
        )
        self.assertEqual(patch_res.status_code, status.HTTP_200_OK)
        self.assertIn('settings-roles', patch_res.data['page_permissions'])

    def test_extended_organization_settings_persist(self):
        res = self.client.patch(
            f'/api/auth/organization/{self.org.id}/',
            {
                'base_code': 'IR-REL-99',
                'commander_name': 'مهندس کریمی',
                'default_allocation_method': 'FIFO',
                'receipt_prefix': 'INB',
                'session_timeout_minutes': 90,
                'require_qc_before_putaway': False,
                'maintenance_mode': True,
            },
            format='json',
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK, res.data)
        self.org.refresh_from_db()
        self.assertEqual(self.org.base_code, 'IR-REL-99')
        self.assertEqual(self.org.default_allocation_method, 'FIFO')
        self.assertEqual(self.org.receipt_prefix, 'INB')
        self.assertFalse(self.org.require_qc_before_putaway)
        self.assertTrue(self.org.maintenance_mode)
