from rest_framework import serializers
from django.db import transaction
from .models import ReliefDestination, AllocationRequest, AllocationItem, DispatchDocument, DispatchItem, MissionReturn

class ReliefDestinationSerializer(serializers.ModelSerializer):
    class Meta:
        model = ReliefDestination
        fields = '__all__'


class AllocationItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = AllocationItem
        fields = '__all__'


class NestedAllocationItemSerializer(AllocationItemSerializer):
    """Serializer for nested items inside AllocationRequest creation without requiring parent FK."""
    class Meta(AllocationItemSerializer.Meta):
        extra_kwargs = {
            'allocation_request': {'read_only': True},
        }


class AllocationRequestSerializer(serializers.ModelSerializer):
    items = NestedAllocationItemSerializer(many=True, required=False)
    destination_name = serializers.SerializerMethodField()
    destination_region = serializers.CharField(source='destination.region', read_only=True)
    total_requested_items = serializers.ReadOnlyField()
    total_allocated_items = serializers.ReadOnlyField()

    class Meta:
        model = AllocationRequest
        fields = '__all__'

    def get_destination_name(self, obj):
        return obj.destination_name_raw or (obj.destination.name if obj.destination else 'نامشخص')

    @transaction.atomic
    def create(self, validated_data):
        items_data = validated_data.pop('items', [])
        req = AllocationRequest.objects.create(**validated_data)
        for item_data in items_data:
            AllocationItem.objects.create(allocation_request=req, **item_data)
        return req


class DispatchItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = DispatchItem
        fields = '__all__'


class NestedDispatchItemSerializer(DispatchItemSerializer):
    """Serializer for nested items inside DispatchDocument creation without requiring parent FK."""
    class Meta(DispatchItemSerializer.Meta):
        extra_kwargs = {
            'dispatch_document': {'read_only': True},
        }


class DispatchDocumentSerializer(serializers.ModelSerializer):
    items = NestedDispatchItemSerializer(many=True, required=False)
    destination_name = serializers.SerializerMethodField()
    warehouse_name = serializers.CharField(source='warehouse.name', read_only=True)
    total_quantity = serializers.ReadOnlyField()
    total_amount = serializers.ReadOnlyField()

    class Meta:
        model = DispatchDocument
        fields = '__all__'

    def get_destination_name(self, obj):
        return obj.destination_name_raw or (obj.destination.name if obj.destination else 'نامشخص')

    @transaction.atomic
    def create(self, validated_data):
        items_data = validated_data.pop('items', [])
        doc = DispatchDocument.objects.create(**validated_data)
        for item_data in items_data:
            DispatchItem.objects.create(dispatch_document=doc, **item_data)
        return doc


class MissionReturnSerializer(serializers.ModelSerializer):
    class Meta:
        model = MissionReturn
        fields = '__all__'
