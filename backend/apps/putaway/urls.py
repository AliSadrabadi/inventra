from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import PutawayQueueItemViewSet, PutawayOperatorAlertViewSet

router = DefaultRouter()
router.register(r'queue', PutawayQueueItemViewSet)
router.register(r'alerts', PutawayOperatorAlertViewSet)

urlpatterns = [
    path('', include(router.urls)),
]
