import re
from rest_framework import serializers
from .models import User, RoleDefinition, RolePermission, BaseOrganizationConfig, AuditLogEntry
from .rbac import ALL_PAGES, ALL_ACTION_KEYS, sync_role_permissions_table


class UserSerializer(serializers.ModelSerializer):
    role_name = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id',
            'username',
            'first_name',
            'last_name',
            'role',
            'role_name',
            'branch',
            'phone',
            'avatar_char',
            'is_active_personnel',
        ]

    def get_role_name(self, obj):
        role_def = RoleDefinition.objects.filter(key=obj.role).first()
        if role_def:
            return role_def.name
        return dict(User.ROLE_CHOICES).get(obj.role, obj.role)

    def create(self, validated_data):
        user = User(**validated_data)
        user.set_unusable_password()
        user.save()
        return user


class RoleDefinitionSerializer(serializers.ModelSerializer):
    user_count = serializers.SerializerMethodField()

    class Meta:
        model = RoleDefinition
        fields = [
            'id',
            'key',
            'name',
            'description',
            'color',
            'is_system',
            'is_locked',
            'page_permissions',
            'action_permissions',
            'sort_order',
            'user_count',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['is_system', 'is_locked', 'created_at', 'updated_at']

    def get_user_count(self, obj):
        return User.objects.filter(role=obj.key).count()

    def validate_key(self, value):
        cleaned = value.strip().lower()
        if not re.match(r'^[a-z0-9_-]{2,50}$', cleaned):
            raise serializers.ValidationError('کد نقش باید فقط شامل حروف انگلیسی، خط تیره یا زیرخط (حداقل ۲ کاراکتر) باشد.')
        return cleaned

    def create(self, validated_data):
        role_obj = RoleDefinition.objects.create(**validated_data)
        sync_role_permissions_table(role_obj)
        return role_obj

    def update(self, instance, validated_data):
        # Locked roles (manager) keep full permissions and key immutable
        if instance.is_locked:
            validated_data.pop('key', None)
            validated_data['page_permissions'] = ALL_PAGES
            validated_data['action_permissions'] = {k: True for k in ALL_ACTION_KEYS}
        elif 'key' in validated_data and validated_data['key'] != instance.key:
            old_key = instance.key
            new_key = validated_data['key']
            User.objects.filter(role=old_key).update(role=new_key)
            RolePermission.objects.filter(role=old_key).delete()

        for attr, val in validated_data.items():
            setattr(instance, attr, val)
        instance.save()
        sync_role_permissions_table(instance)
        return instance


class RolePermissionSerializer(serializers.ModelSerializer):
    class Meta:
        model = RolePermission
        fields = '__all__'


class BaseOrganizationConfigSerializer(serializers.ModelSerializer):
    class Meta:
        model = BaseOrganizationConfig
        fields = '__all__'


class AuditLogEntrySerializer(serializers.ModelSerializer):
    class Meta:
        model = AuditLogEntry
        fields = '__all__'
