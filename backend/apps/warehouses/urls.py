from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import WarehouseViewSet, HallViewSet, AisleViewSet, ShelfViewSet

router = DefaultRouter()
router.register(r'warehouses', WarehouseViewSet)
router.register(r'halls', HallViewSet)
router.register(r'aisles', AisleViewSet)
router.register(r'shelves', ShelfViewSet)

urlpatterns = [
    path('', include(router.urls)),
]
