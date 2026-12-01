from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import ReliefDestination, AllocationRequest, AllocationItem, DispatchDocument, DispatchItem, MissionReturn
from .serializers import (
    ReliefDestinationSerializer, AllocationRequestSerializer,
    AllocationItemSerializer, DispatchDocumentSerializer,
    DispatchItemSerializer, MissionReturnSerializer
)

class ReliefDestinationViewSet(viewsets.ModelViewSet):
    queryset = ReliefDestination.objects.all().order_by('-id')
    serializer_class = ReliefDestinationSerializer
    permission_classes = [permissions.AllowAny]


class AllocationRequestViewSet(viewsets.ModelViewSet):
    queryset = AllocationRequest.objects.all().order_by('-id')
    serializer_class = AllocationRequestSerializer
    permission_classes = [permissions.AllowAny]

    @action(detail=True, methods=['post'])
    def auto_allocate(self, request, pk=None):
        req = self.get_object()
        for item in req.items.all():
            item.allocated_quantity = item.requested_quantity
            item.save()
        req.status = 'allocated'
        req.save()
        return Response({'status': 'allocated', 'request': AllocationRequestSerializer(req).data})


class DispatchDocumentViewSet(viewsets.ModelViewSet):
    queryset = DispatchDocument.objects.all().order_by('-id')
    serializer_class = DispatchDocumentSerializer
    permission_classes = [permissions.AllowAny]


class MissionReturnViewSet(viewsets.ModelViewSet):
    queryset = MissionReturn.objects.all().order_by('-id')
    serializer_class = MissionReturnSerializer
    permission_classes = [permissions.AllowAny]
