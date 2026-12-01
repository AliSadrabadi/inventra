from rest_framework import serializers
from django.db import transaction
from .models import SupplierDonor, ReceivingDocument, ReceivingItem
from apps.putaway.models import PutawayQueueItem


class SupplierDonorSerializer(serializers.ModelSerializer):
    class Meta:
        model = SupplierDonor
        fields = '__all__'


class ReceivingItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = ReceivingItem
        fields = '__all__'


class NestedReceivingItemSerializer(ReceivingItemSerializer):
    """Serializer for nested items inside ReceivingDocument creation without requiring parent FK."""
    class Meta(ReceivingItemSerializer.Meta):
        extra_kwargs = {
            'receiving_document': {'read_only': True},
        }


class ReceivingDocumentSerializer(serializers.ModelSerializer):
    items = NestedReceivingItemSerializer(many=True, required=False)
    warehouse_name = serializers.CharField(source='warehouse.name', read_only=True)
    supplier_name = serializers.SerializerMethodField()
    total_quantity = serializers.ReadOnlyField()
    total_amount = serializers.ReadOnlyField()

    class Meta:
        model = ReceivingDocument
        fields = '__all__'

    def get_supplier_name(self, obj):
        return obj.supplier_name_raw or (obj.supplier.name if obj.supplier else 'نامشخص')

    @transaction.atomic
    def create(self, validated_data):
        items_data = validated_data.pop('items', [])
        doc = ReceivingDocument.objects.create(**validated_data)
        for item_data in items_data:
            item = ReceivingItem.objects.create(receiving_document=doc, **item_data)
            if doc.status == 'putaway_pending' and item.qc_status != 'quarantined':
                sku_val = item.sku_raw or (item.catalog_item.sku if item.catalog_item else f'SKU-{item.id}')
                PutawayQueueItem.objects.create(
                    receiving_item=item,
                    doc_number=doc.doc_number,
                    sku=sku_val,
                    item_name=item.item_name_raw,
                    batch_number=item.batch_number,
                    quantity=item.quantity,
                    uom=item.uom,
                    target_warehouse=doc.warehouse,
                    status='pending',
                )
        return doc
