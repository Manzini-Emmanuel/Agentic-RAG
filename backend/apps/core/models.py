import uuid
from django.db import models

class SME(models.Model):
    """SME tenant for multi-tenancy architecture."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=255)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name

class Session(models.Model):
    """Conversation session containing short-term memory."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    sme = models.ForeignKey(SME, on_delete=models.CASCADE, related_name='sessions')
    messages = models.JSONField(default=list)  # [{role, content}]
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Session {self.id} for {self.sme.name}"

class QueryLog(models.Model):
    """Log of all queries made to the orchestrator agent."""
    INTENT_CHOICES = [
        ('rag', 'RAG'),
        ('sql', 'SQL'),
        ('hybrid', 'Hybrid'),
        ('clarify', 'Clarify'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    sme = models.ForeignKey(SME, on_delete=models.CASCADE, related_name='queries')
    user_query = models.TextField()
    intent = models.CharField(max_length=20, choices=INTENT_CHOICES)
    agent_response = models.TextField()
    sql_generated = models.TextField(null=True, blank=True)
    sources = models.JSONField(null=True, blank=True)
    confidence = models.FloatField(null=True, blank=True)
    latency_ms = models.IntegerField()
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Query {self.id} ({self.intent}) - {self.sme.name}"
