import logging
import mimetypes
from django.http import FileResponse
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status, parsers
from rest_framework.permissions import IsAdminUser, AllowAny
from rest_framework_simplejwt.tokens import AccessToken
from apps.documents.serializers import DocumentUploadSerializer, DocumentSerializer
from apps.documents.models import Document
from apps.core.models import SME
from apps.accounts.tenancy import get_user_sme
from agent.rag.ingestion import ingest_document, delete_document_vectors

logger = logging.getLogger(__name__)

class DocumentUploadView(APIView):
    """
    POST /api/upload
    Receives file, saves it to disk for persistent retention, parses it, chunks it,
    and ingests into Chroma vector database.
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
            # 1. Create Document model instance and retain the actual physical file
            document = Document.objects.create(
                sme=sme_instance,
                filename=uploaded_file.name,
                doc_type=doc_type,
                file=uploaded_file,
            )
            
            # 2. Extract, chunk, and embed into Vector DB
            # Seek file pointer to beginning for extraction
            if document.file:
                document.file.seek(0)
                vector_ids = ingest_document(document.file, document)
            else:
                uploaded_file.seek(0)
                vector_ids = ingest_document(uploaded_file, document)
            
            # 3. Save vector ids
            document.vector_ids = vector_ids
            document.save()
            
            # Return success with file details
            response_serializer = DocumentSerializer(document, context={'request': request})
            return Response(response_serializer.data, status=status.HTTP_201_CREATED)

        except Exception as e:
            logger.error(f"Error during document processing: {str(e)}")
            # Cleanup document record and stored file if vector ingestion fails
            if 'document' in locals() and document.id:
                if document.file:
                    try:
                        document.file.delete(save=False)
                    except Exception:
                        pass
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
        serializer = DocumentSerializer(documents, many=True, context={'request': request})
        return Response(serializer.data, status=status.HTTP_200_OK)

class DocumentDetailView(APIView):
    """
    DELETE /api/documents/<uuid:pk>/
    Deletes the document instance, deletes stored physical file,
    and removes its corresponding vectors from Chroma vector database.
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
                
            # 2. Delete physical file from disk storage
            if document.file:
                try:
                    document.file.delete(save=False)
                except Exception as file_err:
                    logger.warning(f"Could not delete physical file for document {pk}: {file_err}")

            # 3. Delete the Document record from Django DB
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
        serializer = DocumentSerializer(documents, many=True, context={'request': request})
        return Response(serializer.data, status=status.HTTP_200_OK)

class DocumentFileView(APIView):
    """
    GET /api/documents/<uuid:pk>/file/
    GET /api/documents/<uuid:pk>/download/
    Streams or downloads the stored physical document file.
    Supports either Authorization: Bearer <token> OR query parameter ?token=<token>
    so it can be clicked directly in a browser tab.
    Ensures multi-tenant security: user can only access documents belonging to their SME,
    unless they are staff/superuser/manager.
    """
    permission_classes = [AllowAny]

    def get(self, request, pk, *args, **kwargs):
        # 1. Authenticate user via request.user or ?token=
        user = request.user
        if not user or not user.is_authenticated:
            token_str = request.query_params.get('token')
            if token_str:
                try:
                    token = AccessToken(token_str)
                    from django.contrib.auth.models import User
                    user = User.objects.get(id=token['user_id'])
                except Exception:
                    return Response({"error": "Invalid or expired authentication token."}, status=status.HTTP_401_UNAUTHORIZED)
            else:
                return Response({"error": "Authentication credentials were not provided."}, status=status.HTTP_401_UNAUTHORIZED)

        # 2. Find document
        try:
            document = Document.objects.get(id=pk)
        except Document.DoesNotExist:
            return Response({"error": "Document not found."}, status=status.HTTP_404_NOT_FOUND)

        # 3. Multi-tenant security check
        user_sme = get_user_sme(user)
        is_admin = user.is_staff or user.is_superuser or getattr(user, 'role', '') in ['admin', 'manager']

        if not is_admin and (not user_sme or str(user_sme.id) != str(document.sme.id)):
            return Response({"error": "You do not have permission to view documents from this business."}, status=status.HTTP_403_FORBIDDEN)

        # 4. Check if physical file exists on disk
        if not document.file:
            return Response(
                {"error": f"The document '{document.filename}' was uploaded prior to file retention or has no physical file stored."},
                status=status.HTTP_404_NOT_FOUND
            )

        try:
            file_exists = document.file.storage.exists(document.file.name)
        except Exception:
            file_exists = False

        if not file_exists:
            return Response(
                {"error": f"The physical file for '{document.filename}' could not be found in storage."},
                status=status.HTTP_404_NOT_FOUND
            )

        # 5. Determine mime type and stream
        content_type, _ = mimetypes.guess_type(document.filename)
        if not content_type:
            content_type = 'application/octet-stream'

        response = FileResponse(document.file.open('rb'), content_type=content_type)
        response['Content-Disposition'] = f'inline; filename="{document.filename}"'
        return response
