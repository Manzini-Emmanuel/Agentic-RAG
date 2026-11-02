import logging
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status, parsers
from rest_framework.permissions import IsAdminUser
from apps.documents.serializers import DocumentUploadSerializer, DocumentSerializer
from apps.documents.models import Document
from apps.core.models import SME
from agent.rag.ingestion import ingest_document, delete_document_vectors

logger = logging.getLogger(__name__)

class DocumentUploadView(APIView):
    """
    POST /api/upload
    Receives file, parses it, chunks it, and ingests into Chroma vector database.
    """
    permission_classes = [IsAdminUser]
    parser_classes = [parsers.MultiPartParser, parsers.FormParser]

    def post(self, request, *args, **kwargs):
        serializer = DocumentUploadSerializer(data=request.data)
        
        if not serializer.is_valid():
            error_message = "Validation failed"
            if 'file' in serializer.errors:
                err_val = serializer.errors['file']
                error_message = err_val[0] if isinstance(err_val, list) else str(err_val)
            elif 'sme_id' in serializer.errors:
                error_message = "Selected Business (SME) was not found."
            else:
                for k, v in serializer.errors.items():
                    error_message = f"{k}: {v[0] if isinstance(v, list) else v}"
                    break
            return Response({"error": error_message, "details": serializer.errors}, status=status.HTTP_400_BAD_REQUEST)
        
        uploaded_file = serializer.validated_data['file']
        sme_instance = serializer.validated_data['sme_id']
        doc_type = serializer.validated_data['doc_type']
        
        try:
            # 1. Create Document model instance without vector IDs initially
            document = Document.objects.create(
                sme=sme_instance,
                filename=uploaded_file.name,
                doc_type=doc_type,
            )
            
            # 2. Extract, chunk, and embed into Vector DB
            # Use original file pointer
            vector_ids = ingest_document(uploaded_file, document)
            
            # 3. Save vector ids
            document.vector_ids = vector_ids
            document.save()
            
            # Return success
            response_serializer = DocumentSerializer(document)
            return Response(response_serializer.data, status=status.HTTP_201_CREATED)

        except Exception as e:
            logger.error(f"Error during document processing: {str(e)}")
            # Cleanup document if vector ingestion fails
            if 'document' in locals() and document.id:
                document.delete()
            return Response({"error": f"Failed to process document: {str(e)}"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class DocumentListView(APIView):
    """
    GET /api/documents/?sme_id=xxx
    """
    permission_classes = [IsAdminUser]
    
    def get(self, request, *args, **kwargs):
        sme_id = request.query_params.get('sme_id')
        if not sme_id:
            return Response({"error": "sme_id parameter is required"}, status=status.HTTP_400_BAD_REQUEST)
        
        documents = Document.objects.filter(sme_id=sme_id)
        serializer = DocumentSerializer(documents, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

class DocumentDetailView(APIView):
    """
    DELETE /api/documents/<uuid:pk>/
    Deletes the document instance and removes its corresponding vectors from Chroma vector database.
    """
    permission_classes = [IsAdminUser]

    def delete(self, request, pk, *args, **kwargs):
        try:
            document = Document.objects.get(id=pk)
        except Document.DoesNotExist:
            return Response({"error": "Document not found."}, status=status.HTTP_404_NOT_FOUND)
            
        try:
            # 1. Delete associated vectors from Chroma if they exist
            if document.vector_ids:
                delete_document_vectors(document.vector_ids)
                
            # 2. Delete the Document record from Django DB
            document.delete()
            return Response(status=status.HTTP_204_NO_CONTENT)
            
        except Exception as e:
            logger.error(f"Error during document deletion: {str(e)}")
            return Response({"error": f"Failed to delete document: {str(e)}"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class AdminDocumentListView(APIView):
    """
    GET /api/documents/all/
    Returns all documents in the system for the Admin Dashboard.
    """
    permission_classes = [IsAdminUser]

    def get(self, request, *args, **kwargs):
        documents = Document.objects.all().order_by('-uploaded_at')
        serializer = DocumentSerializer(documents, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)
