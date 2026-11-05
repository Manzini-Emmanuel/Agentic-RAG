import os
from rest_framework import serializers
from apps.documents.models import Document
from apps.core.models import SME

ALLOWED_DOCUMENT_EXTENSIONS = {'.pdf', '.docx', '.doc', '.txt', '.csv', '.xlsx', '.xls'}
ALLOWED_PICTURE_EXTENSIONS = {'.png', '.jpg', '.jpeg', '.webp', '.bmp', '.tiff', '.tif', '.svg'}
ALLOWED_EXTENSIONS = ALLOWED_DOCUMENT_EXTENSIONS | ALLOWED_PICTURE_EXTENSIONS

MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024  # 25 MB

class DocumentUploadSerializer(serializers.Serializer):
    file = serializers.FileField()
    doc_type = serializers.ChoiceField(choices=Document.DOC_TYPES, default='other')
    sme_id = serializers.UUIDField()

    def validate_file(self, value):
        filename = value.name
        ext = os.path.splitext(filename)[1].lower()

        # 1. Reject empty files
        if value.size == 0:
            raise serializers.ValidationError("The uploaded file is empty (0 bytes).")

        # 2. Reject oversized files
        if value.size > MAX_FILE_SIZE_BYTES:
            size_mb = value.size / (1024 * 1024)
            raise serializers.ValidationError(
                f"File size ({size_mb:.1f}MB) exceeds the maximum limit of 25MB."
            )

        # 3. Restrict strictly to documents and pictures
        if ext not in ALLOWED_EXTENSIONS:
            allowed_docs = ", ".join(sorted(ALLOWED_DOCUMENT_EXTENSIONS))
            allowed_pics = ", ".join(sorted(ALLOWED_PICTURE_EXTENSIONS))
            raise serializers.ValidationError(
                f"Invalid file format '{ext}'. Only documents ({allowed_docs}) and pictures ({allowed_pics}) are permitted. Executables, scripts, and other file types are strictly prohibited."
            )

        return value

    def validate_sme_id(self, value):
        try:
            sme = SME.objects.get(id=value)
            return sme
        except SME.DoesNotExist:
            raise serializers.ValidationError("Business (SME) not found.")

class DocumentSerializer(serializers.ModelSerializer):
    file_url = serializers.SerializerMethodField()
    has_file = serializers.SerializerMethodField()

    class Meta:
        model = Document
        fields = ['id', 'sme', 'filename', 'doc_type', 'vector_ids', 'uploaded_at', 'file_url', 'has_file']
        read_only_fields = ['id', 'sme', 'filename', 'vector_ids', 'uploaded_at', 'file_url', 'has_file']

    def get_file_url(self, obj):
        if obj.file:
            return f"/api/documents/{obj.id}/file/"
        return None

    def get_has_file(self, obj):
        if not obj.file:
            return False
        try:
            return obj.file.storage.exists(obj.file.name)
        except Exception:
            return False
