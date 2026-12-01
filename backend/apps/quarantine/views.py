from rest_framework import viewsets, permissions
from .models import QuarantineRecord
from .serializers import QuarantineRecordSerializer

class QuarantineRecordViewSet(viewsets.ModelViewSet):
    queryset = QuarantineRecord.objects.all().order_by('-id')
    serializer_class = QuarantineRecordSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        qs = super().get_queryset()
        source = self.request.query_params.get('source')
        if source:
            qs = qs.filter(source_type=source)
        return qs
