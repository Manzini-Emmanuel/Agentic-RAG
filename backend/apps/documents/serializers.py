from rest_framework import serializers
from apps.documents.models import Document
from apps.core.models import SME

class DocumentUploadSerializer(serializers.Serializer):
    file = serializers.FileField()
    doc_type = serializers.ChoiceField(choices=Document.DOC_TYPES)
    sme_id = serializers.UUIDField()

    def validate_sme_id(self, value):
        try:
            sme = SME.objects.get(id=value)
            return sme
        except SME.DoesNotExist:
            raise serializers.ValidationError("SME not found.")

class DocumentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Document
        fields = ['id', 'sme', 'filename', 'doc_type', 'vector_ids', 'uploaded_at']
        read_only_fields = ['id', 'sme', 'filename', 'vector_ids', 'uploaded_at']
