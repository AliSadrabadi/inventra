from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import ArchiveDocumentViewSet, ReliefTaskViewSet, InternalCommentViewSet

router = DefaultRouter()
router.register(r'drive', ArchiveDocumentViewSet)
router.register(r'tasks', ReliefTaskViewSet)
router.register(r'comments', InternalCommentViewSet)

urlpatterns = [
    path('', include(router.urls)),
]
