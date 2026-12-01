from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import PickingTask, PickingTaskItem
from .serializers import PickingTaskSerializer, PickingTaskItemSerializer

class PickingTaskViewSet(viewsets.ModelViewSet):
    queryset = PickingTask.objects.all().order_by('-id')
    serializer_class = PickingTaskSerializer
    permission_classes = [permissions.AllowAny]

    @action(detail=True, methods=['post'])
    def scan_item(self, request, pk=None):
        task = self.get_object()
        item_id = request.data.get('item_id')
        qty = int(request.data.get('quantity', 1))
        
        task_item = task.items.filter(id=item_id).first()
        if task_item:
            task_item.picked_qty = min(task_item.requested_qty, task_item.picked_qty + qty)
            task_item.is_scanned = True
            task_item.save()
            
            # Check if all items picked
            if all(i.is_completed for i in task.items.all()):
                task.status = 'completed'
                task.save()
            else:
                task.status = 'in_progress'
                task.save()

        return Response(PickingTaskSerializer(task).data)


class PickingTaskItemViewSet(viewsets.ModelViewSet):
    queryset = PickingTaskItem.objects.all().order_by('id')
    serializer_class = PickingTaskItemSerializer
    permission_classes = [permissions.AllowAny]
