from rest_framework import viewsets, permissions, status
from rest_framework.decorators import api_view, permission_classes, action
from rest_framework.response import Response
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from .models import User, RoleDefinition, RolePermission, BaseOrganizationConfig, AuditLogEntry
from .serializers import (
    UserSerializer,
    RoleDefinitionSerializer,
    RolePermissionSerializer,
    BaseOrganizationConfigSerializer,
    AuditLogEntrySerializer,
)
from .rbac import ensure_default_roles


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        data = super().validate(attrs)
        data['user'] = UserSerializer(self.user).data
        return data


class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer


class UserViewSet(viewsets.ModelViewSet):
    queryset = User.objects.all().order_by('id')
    serializer_class = UserSerializer
    permission_classes = [permissions.AllowAny]


class RoleDefinitionViewSet(viewsets.ModelViewSet):
    queryset = RoleDefinition.objects.all().order_by('sort_order', 'id')
    serializer_class = RoleDefinitionSerializer
    permission_classes = [permissions.AllowAny]

    def list(self, request, *args, **kwargs):
        ensure_default_roles(reset_existing=False)
        return super().list(request, *args, **kwargs)

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        if instance.is_locked:
            return Response(
                {'detail': 'نقش مدیر سامانه قفل است و امکان حذف آن وجود ندارد.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        assigned_count = User.objects.filter(role=instance.key).count()
        if assigned_count > 0:
            return Response(
                {'detail': f'{assigned_count} کاربر به این نقش اختصاص داده شده‌اند. ابتدا نقش کاربران را تغییر دهید.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        RolePermission.objects.filter(role=instance.key).delete()
        return super().destroy(request, *args, **kwargs)

    @action(detail=False, methods=['post'], url_path='reset-defaults')
    def reset_defaults(self, request):
        ensure_default_roles(reset_existing=True)
        roles = self.get_queryset()
        return Response(RoleDefinitionSerializer(roles, many=True).data)


class RolePermissionViewSet(viewsets.ModelViewSet):
    queryset = RolePermission.objects.all()
    serializer_class = RolePermissionSerializer
    permission_classes = [permissions.AllowAny]


class BaseOrganizationConfigViewSet(viewsets.ModelViewSet):
    queryset = BaseOrganizationConfig.objects.all()
    serializer_class = BaseOrganizationConfigSerializer
    permission_classes = [permissions.AllowAny]

    def list(self, request, *args, **kwargs):
        if not BaseOrganizationConfig.objects.exists():
            BaseOrganizationConfig.objects.create(id=1)
        return super().list(request, *args, **kwargs)


class AuditLogEntryViewSet(viewsets.ModelViewSet):
    queryset = AuditLogEntry.objects.all().order_by('-created_at')
    serializer_class = AuditLogEntrySerializer
    permission_classes = [permissions.AllowAny]


@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def current_user_view(request):
    # Support prototype active role switching
    role = request.query_params.get('role', 'manager')
    user = User.objects.filter(role=role).first() or User.objects.first()
    return Response(UserSerializer(user).data)
