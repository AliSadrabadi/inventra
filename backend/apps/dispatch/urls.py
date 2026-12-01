from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    ReliefDestinationViewSet, AllocationRequestViewSet,
    DispatchDocumentViewSet, MissionReturnViewSet
)

router = DefaultRouter()
router.register(r'destinations', ReliefDestinationViewSet)
router.register(r'requests', AllocationRequestViewSet)
router.register(r'dispatches', DispatchDocumentViewSet)
router.register(r'returns', MissionReturnViewSet)

urlpatterns = [
    path('', include(router.urls)),
]
