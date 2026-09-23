from django.urls import path
from apps.core.views import AuditLogView, MetricsView

urlpatterns = [
    path('audit-logs/', AuditLogView.as_view(), name='audit_log_list'),
    path('metrics/', MetricsView.as_view(), name='metrics'),
]
