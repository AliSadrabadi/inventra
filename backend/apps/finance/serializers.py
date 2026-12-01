from rest_framework import serializers
from .models import ReliefBankAccount, ChartOfAccount, ProcurementDocument, PettyCashLog

class ReliefBankAccountSerializer(serializers.ModelSerializer):
    class Meta:
        model = ReliefBankAccount
        fields = '__all__'


class ChartOfAccountSerializer(serializers.ModelSerializer):
    bank_account_name = serializers.CharField(source='bank_account.name', read_only=True)

    class Meta:
        model = ChartOfAccount
        fields = '__all__'


class ProcurementDocumentSerializer(serializers.ModelSerializer):
    bank_name = serializers.CharField(source='bank.name', read_only=True)

    class Meta:
        model = ProcurementDocument
        fields = '__all__'


class PettyCashLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = PettyCashLog
        fields = '__all__'
