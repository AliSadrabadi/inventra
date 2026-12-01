from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import PutawayQueueItem, PutawayOperatorAlert
from .serializers import PutawayQueueItemSerializer, PutawayOperatorAlertSerializer
from apps.inventory.models import StockItem, ItemCatalog
from apps.warehouses.models import Shelf

class PutawayQueueItemViewSet(viewsets.ModelViewSet):
    queryset = PutawayQueueItem.objects.all().order_by('-id')
    serializer_class = PutawayQueueItemSerializer
    permission_classes = [permissions.AllowAny]

    @action(detail=True, methods=['post'])
    def execute_putaway(self, request, pk=None):
        task = self.get_object()
        shelf_code = request.data.get('shelf_code', task.suggested_location_label)
        shelf = Shelf.objects.filter(code=shelf_code).first()
        
        task.actual_location_label = shelf_code
        task.actual_shelf = shelf
        task.status = 'completed'
        task.save()

        # Update or create stock item
        catalog_item = ItemCatalog.objects.filter(sku=task.sku).first()
        if catalog_item and task.target_warehouse:
            stk, created = StockItem.objects.get_or_create(
                catalog_item=catalog_item,
                warehouse=task.target_warehouse,
                batch_number=task.batch_number,
                defaults={
                    'shelf': shelf,
                    'location_label': shelf_code,
                    'quantity': task.quantity,
                    'status': 'available',
                }
            )
            if not created:
                stk.quantity += task.quantity
                if shelf:
                    stk.shelf = shelf
                    stk.location_label = shelf_code
                stk.save()

        return Response({'status': 'putaway executed', 'task': PutawayQueueItemSerializer(task).data})


class PutawayOperatorAlertViewSet(viewsets.ModelViewSet):
    queryset = PutawayOperatorAlert.objects.all().order_by('-created_at')
    serializer_class = PutawayOperatorAlertSerializer
    permission_classes = [permissions.AllowAny]
