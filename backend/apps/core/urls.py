from django.urls import path
from apps.core.views import AuditLogView, MetricsView, TriggerEvaluationView, LatestEvaluationView

urlpatterns = [
    path('audit-logs/', AuditLogView.as_view(), name='audit_log_list'),
    path('metrics/', MetricsView.as_view(), name='metrics'),
    path('evals/run/', TriggerEvaluationView.as_view(), name='trigger_eval'),
    path('evals/latest/', LatestEvaluationView.as_view(), name='latest_eval'),
]
