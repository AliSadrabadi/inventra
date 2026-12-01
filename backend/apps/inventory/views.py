from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import StorageCategory, UomType, ItemCatalog, StockItem, InventoryCardex
from .serializers import (
    StorageCategorySerializer, UomTypeSerializer, ItemCatalogSerializer,
    StockItemSerializer, InventoryCardexSerializer
)

class StorageCategoryViewSet(viewsets.ModelViewSet):
    queryset = StorageCategory.objects.all().order_by('id')
    serializer_class = StorageCategorySerializer
    permission_classes = [permissions.AllowAny]


class UomTypeViewSet(viewsets.ModelViewSet):
    queryset = UomType.objects.all().order_by('id')
    serializer_class = UomTypeSerializer
    permission_classes = [permissions.AllowAny]


class ItemCatalogViewSet(viewsets.ModelViewSet):
    queryset = ItemCatalog.objects.all().order_by('id')
    serializer_class = ItemCatalogSerializer
    permission_classes = [permissions.AllowAny]


class StockItemViewSet(viewsets.ModelViewSet):
    queryset = StockItem.objects.all().order_by('-id')
    serializer_class = StockItemSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        qs = super().get_queryset()
        warehouse_id = self.request.query_params.get('warehouse')
        category = self.request.query_params.get('category')
        status_filter = self.request.query_params.get('status')
        search = self.request.query_params.get('search')
        if warehouse_id:
            qs = qs.filter(warehouse_id=warehouse_id)
        if category and category != 'all':
            qs = qs.filter(catalog_item__category__name=category)
        if status_filter and status_filter != 'all':
            qs = qs.filter(status=status_filter)
        if search:
            qs = qs.filter(catalog_item__name__icontains=search) | qs.filter(batch_number__icontains=search) | qs.filter(location_label__icontains=search)
        return qs


class InventoryCardexViewSet(viewsets.ModelViewSet):
    queryset = InventoryCardex.objects.all().order_by('-timestamp')
    serializer_class = InventoryCardexSerializer
    permission_classes = [permissions.AllowAny]
