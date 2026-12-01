from rest_framework import serializers
from .models import StorageCategory, UomType, ItemCatalog, StockItem, InventoryCardex

class StorageCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = StorageCategory
        fields = '__all__'


class UomTypeSerializer(serializers.ModelSerializer):
    class Meta:
        model = UomType
        fields = '__all__'


class ItemCatalogSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True)
    category_color = serializers.CharField(source='category.color_class', read_only=True)
    uom_name = serializers.CharField(source='uom.name', read_only=True)
    total_stock = serializers.SerializerMethodField()

    class Meta:
        model = ItemCatalog
        fields = '__all__'

    def get_total_stock(self, obj):
        return sum(s.quantity for s in obj.stock_batches.all())


class StockItemSerializer(serializers.ModelSerializer):
    item_name = serializers.CharField(source='catalog_item.name', read_only=True)
    sku = serializers.CharField(source='catalog_item.sku', read_only=True)
    category_name = serializers.CharField(source='catalog_item.category.name', read_only=True)
    category_color = serializers.CharField(source='catalog_item.category.color_class', read_only=True)
    uom_name = serializers.CharField(source='catalog_item.uom.name', read_only=True)
    warehouse_name = serializers.CharField(source='warehouse.name', read_only=True)
    available_quantity = serializers.ReadOnlyField()
    total_value = serializers.ReadOnlyField()

    class Meta:
        model = StockItem
        fields = '__all__'


class InventoryCardexSerializer(serializers.ModelSerializer):
    item_name = serializers.CharField(source='stock_item.catalog_item.name', read_only=True)
    sku = serializers.CharField(source='stock_item.catalog_item.sku', read_only=True)
    batch_number = serializers.CharField(source='stock_item.batch_number', read_only=True)

    class Meta:
        model = InventoryCardex
        fields = '__all__'
