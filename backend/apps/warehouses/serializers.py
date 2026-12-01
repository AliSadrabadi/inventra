from rest_framework import serializers
from .models import Warehouse, Hall, Aisle, Shelf

class ShelfSerializer(serializers.ModelSerializer):
    hall_id = serializers.IntegerField(source='aisle.hall.id', read_only=True)
    hall_name = serializers.CharField(source='aisle.hall.name', read_only=True)
    warehouse_id = serializers.IntegerField(source='aisle.hall.warehouse.id', read_only=True)
    warehouse_name = serializers.CharField(source='aisle.hall.warehouse.name', read_only=True)

    class Meta:
        model = Shelf
        fields = '__all__'


class AisleSerializer(serializers.ModelSerializer):
    shelves = ShelfSerializer(many=True, read_only=True)

    class Meta:
        model = Aisle
        fields = '__all__'


class HallSerializer(serializers.ModelSerializer):
    aisles = AisleSerializer(many=True, read_only=True)

    class Meta:
        model = Hall
        fields = '__all__'


class WarehouseSerializer(serializers.ModelSerializer):
    halls = HallSerializer(many=True, read_only=True)
    used_capacity = serializers.ReadOnlyField()

    class Meta:
        model = Warehouse
        fields = '__all__'
