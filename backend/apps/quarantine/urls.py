from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import QuarantineRecordViewSet

router = DefaultRouter()
router.register(r'records', QuarantineRecordViewSet)

urlpatterns = [
    path('', include(router.urls)),
]
