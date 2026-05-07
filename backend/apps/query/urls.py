from django.urls import path
from apps.query.views import QueryView, HistoryView

urlpatterns = [
    path('query/', QueryView.as_view(), name='agent_query'),
    path('history/', HistoryView.as_view(), name='query_history'),
]
