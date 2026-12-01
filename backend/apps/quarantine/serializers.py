from rest_framework import serializers
from .models import QuarantineRecord

class QuarantineRecordSerializer(serializers.ModelSerializer):
    class Meta:
        model = QuarantineRecord
        fields = '__all__'
