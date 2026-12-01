from rest_framework import serializers
from .models import PickingTask, PickingTaskItem

class PickingTaskItemSerializer(serializers.ModelSerializer):
    is_completed = serializers.ReadOnlyField()

    class Meta:
        model = PickingTaskItem
        fields = '__all__'


class PickingTaskSerializer(serializers.ModelSerializer):
    items = PickingTaskItemSerializer(many=True, read_only=True)
    total_items = serializers.ReadOnlyField()
    picked_items = serializers.ReadOnlyField()
    destination_name = serializers.CharField(source='allocation_request.destination_name_raw', read_only=True)

    class Meta:
        model = PickingTask
        fields = '__all__'
