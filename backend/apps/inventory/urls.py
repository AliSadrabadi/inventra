from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    StorageCategoryViewSet, UomTypeViewSet, ItemCatalogViewSet,
    StockItemViewSet, InventoryCardexViewSet
)

router = DefaultRouter()
router.register(r'categories', StorageCategoryViewSet)
router.register(r'uom', UomTypeViewSet)
router.register(r'catalog', ItemCatalogViewSet)
router.register(r'stocks', StockItemViewSet)
router.register(r'cardex', InventoryCardexViewSet)

urlpatterns = [
    path('', include(router.urls)),
]
