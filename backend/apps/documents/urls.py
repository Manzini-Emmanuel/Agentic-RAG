from django.urls import path
from apps.documents.views import DocumentUploadView, DocumentListView, DocumentDetailView

urlpatterns = [
    path('upload/', DocumentUploadView.as_view(), name='document_upload'),
    path('documents/', DocumentListView.as_view(), name='document_list'),
    path('documents/<uuid:pk>/', DocumentDetailView.as_view(), name='document_detail'),
]

