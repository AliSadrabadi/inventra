from rest_framework import viewsets, permissions
from .models import ReliefBankAccount, ChartOfAccount, ProcurementDocument, PettyCashLog
from .serializers import (
    ReliefBankAccountSerializer, ChartOfAccountSerializer,
    ProcurementDocumentSerializer, PettyCashLogSerializer
)

class ReliefBankAccountViewSet(viewsets.ModelViewSet):
    queryset = ReliefBankAccount.objects.all().order_by('id')
    serializer_class = ReliefBankAccountSerializer
    permission_classes = [permissions.AllowAny]


class ChartOfAccountViewSet(viewsets.ModelViewSet):
    queryset = ChartOfAccount.objects.all().order_by('code')
    serializer_class = ChartOfAccountSerializer
    permission_classes = [permissions.AllowAny]


class ProcurementDocumentViewSet(viewsets.ModelViewSet):
    queryset = ProcurementDocument.objects.all().order_by('-id')
    serializer_class = ProcurementDocumentSerializer
    permission_classes = [permissions.AllowAny]


class PettyCashLogViewSet(viewsets.ModelViewSet):
    queryset = PettyCashLog.objects.all().order_by('-id')
    serializer_class = PettyCashLogSerializer
    permission_classes = [permissions.AllowAny]
