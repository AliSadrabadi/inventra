from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import PickingTaskViewSet, PickingTaskItemViewSet

router = DefaultRouter()
router.register(r'tasks', PickingTaskViewSet)
router.register(r'items', PickingTaskItemViewSet)

urlpatterns = [
    path('', include(router.urls)),
]
