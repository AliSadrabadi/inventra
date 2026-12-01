from rest_framework import serializers
from .models import ArchiveDocument, ReliefTask, InternalComment

class ArchiveDocumentSerializer(serializers.ModelSerializer):
    class Meta:
        model = ArchiveDocument
        fields = '__all__'


class ReliefTaskSerializer(serializers.ModelSerializer):
    class Meta:
        model = ReliefTask
        fields = '__all__'


class InternalCommentSerializer(serializers.ModelSerializer):
    class Meta:
        model = InternalComment
        fields = '__all__'
