import uuid
from django.db import models
from apps.core.models import SME

class Document(models.Model):
    """Uploaded document for Agentic RAG extraction."""
    DOC_TYPES = [
        ('invoice', 'Invoice'),
        ('report', 'Report'),
        ('policy', 'Policy'),
        ('picture', 'Picture / Receipt'),
        ('other', 'Other'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    sme = models.ForeignKey(SME, on_delete=models.CASCADE, related_name='documents')
    filename = models.CharField(max_length=255)
    file = models.FileField(upload_to='documents/', null=True, blank=True)
    doc_type = models.CharField(max_length=20, choices=DOC_TYPES)
    vector_ids = models.JSONField(default=list, blank=True)  # chunk IDs in vector store
    uploaded_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.filename} ({self.doc_type})"
