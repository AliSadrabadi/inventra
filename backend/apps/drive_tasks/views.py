from rest_framework import viewsets, permissions
from .models import ArchiveDocument, ReliefTask, InternalComment
from .serializers import ArchiveDocumentSerializer, ReliefTaskSerializer, InternalCommentSerializer

class ArchiveDocumentViewSet(viewsets.ModelViewSet):
    queryset = ArchiveDocument.objects.all().order_by('-id')
    serializer_class = ArchiveDocumentSerializer
    permission_classes = [permissions.AllowAny]


class ReliefTaskViewSet(viewsets.ModelViewSet):
    queryset = ReliefTask.objects.all().order_by('id')
    serializer_class = ReliefTaskSerializer
    permission_classes = [permissions.AllowAny]


class InternalCommentViewSet(viewsets.ModelViewSet):
    queryset = InternalComment.objects.all().order_by('-created_at')
    serializer_class = InternalCommentSerializer
    permission_classes = [permissions.AllowAny]
