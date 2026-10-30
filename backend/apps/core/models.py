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

class EvaluationRun(models.Model):
    """Stores benchmark evaluation results using the Atlan / Ragas RAG Triad framework."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)
    model_name = models.CharField(max_length=100)
    provider = models.CharField(max_length=50)

    # RAG Triad Core Metrics (0.0% to 100.0%)
    faithfulness = models.FloatField(default=0.0)
    context_relevance = models.FloatField(default=0.0)
    answer_relevance = models.FloatField(default=0.0)

    # Complementary Agentic Metrics
    intent_accuracy = models.FloatField(default=0.0)
    sql_accuracy = models.FloatField(default=0.0)
    overall_score = models.FloatField(default=0.0)

    avg_latency_ms = models.IntegerField(default=0)
    test_cases_count = models.IntegerField(default=0)
    results = models.JSONField(default=list)  # Detailed per-test-case metrics

    def __str__(self):
        return f"Eval Run {self.id} ({self.model_name}) - Score: {self.overall_score:.1f}%"
