from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import SupplierDonorViewSet, ReceivingDocumentViewSet, ReceivingItemViewSet

router = DefaultRouter()
router.register(r'suppliers', SupplierDonorViewSet)
router.register(r'receipts', ReceivingDocumentViewSet)
router.register(r'receipt-items', ReceivingItemViewSet)

urlpatterns = [
    path('', include(router.urls)),
]
