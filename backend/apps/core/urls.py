from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView
from .views import (
    UserViewSet, RoleDefinitionViewSet, RolePermissionViewSet, BaseOrganizationConfigViewSet,
    AuditLogEntryViewSet, CustomTokenObtainPairView, current_user_view
)

router = DefaultRouter()
router.register(r'users', UserViewSet)
router.register(r'roles', RoleDefinitionViewSet)
router.register(r'permissions', RolePermissionViewSet)
router.register(r'organization', BaseOrganizationConfigViewSet)
router.register(r'audit-logs', AuditLogEntryViewSet)

urlpatterns = [
    path('token/', CustomTokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('current-user/', current_user_view, name='current_user'),
    path('', include(router.urls)),
]
