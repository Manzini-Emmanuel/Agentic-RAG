from django.urls import path
from apps.documents.views import DocumentUploadView, DocumentListView, DocumentDetailView, AdminDocumentListView

urlpatterns = [
    path('upload/', DocumentUploadView.as_view(), name='document_upload'),
    path('documents/', DocumentListView.as_view(), name='document_list'),
    path('documents/all/', AdminDocumentListView.as_view(), name='admin_document_list'),
    path('documents/<uuid:pk>/', DocumentDetailView.as_view(), name='document_detail'),
]
