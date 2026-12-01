from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    ReliefBankAccountViewSet, ChartOfAccountViewSet,
    ProcurementDocumentViewSet, PettyCashLogViewSet
)

router = DefaultRouter()
router.register(r'banks', ReliefBankAccountViewSet)
router.register(r'coa', ChartOfAccountViewSet)
router.register(r'procurements', ProcurementDocumentViewSet)
router.register(r'petty-cash', PettyCashLogViewSet)

urlpatterns = [
    path('', include(router.urls)),
]
