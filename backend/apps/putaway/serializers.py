from rest_framework import serializers
from .models import PutawayQueueItem, PutawayOperatorAlert

class PutawayQueueItemSerializer(serializers.ModelSerializer):
    warehouse_name = serializers.CharField(source='target_warehouse.name', read_only=True)

    class Meta:
        model = PutawayQueueItem
        fields = '__all__'


class PutawayOperatorAlertSerializer(serializers.ModelSerializer):
    class Meta:
        model = PutawayOperatorAlert
        fields = '__all__'
