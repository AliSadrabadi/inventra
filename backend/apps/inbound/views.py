from rest_framework import viewsets, permissions
from .models import SupplierDonor, ReceivingDocument, ReceivingItem
from .serializers import SupplierDonorSerializer, ReceivingDocumentSerializer, ReceivingItemSerializer

class SupplierDonorViewSet(viewsets.ModelViewSet):
    queryset = SupplierDonor.objects.all().order_by('-id')
    serializer_class = SupplierDonorSerializer
    permission_classes = [permissions.AllowAny]


class ReceivingDocumentViewSet(viewsets.ModelViewSet):
    queryset = ReceivingDocument.objects.all().order_by('-id')
    serializer_class = ReceivingDocumentSerializer
    permission_classes = [permissions.AllowAny]


class ReceivingItemViewSet(viewsets.ModelViewSet):
    queryset = ReceivingItem.objects.all().order_by('-id')
    serializer_class = ReceivingItemSerializer
    permission_classes = [permissions.AllowAny]
