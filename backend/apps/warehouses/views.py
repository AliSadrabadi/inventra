from rest_framework import viewsets, permissions
from .models import Warehouse, Hall, Aisle, Shelf
from .serializers import WarehouseSerializer, HallSerializer, AisleSerializer, ShelfSerializer

class WarehouseViewSet(viewsets.ModelViewSet):
    queryset = Warehouse.objects.all().order_by('id')
    serializer_class = WarehouseSerializer
    permission_classes = [permissions.AllowAny]


class HallViewSet(viewsets.ModelViewSet):
    queryset = Hall.objects.all().order_by('id')
    serializer_class = HallSerializer
    permission_classes = [permissions.AllowAny]


class AisleViewSet(viewsets.ModelViewSet):
    queryset = Aisle.objects.all().order_by('id')
    serializer_class = AisleSerializer
    permission_classes = [permissions.AllowAny]


class ShelfViewSet(viewsets.ModelViewSet):
    queryset = Shelf.objects.all().order_by('id')
    serializer_class = ShelfSerializer
    permission_classes = [permissions.AllowAny]
