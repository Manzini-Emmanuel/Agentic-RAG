from rest_framework import viewsets, status
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from .models import ChatSession, ChatMessage
from .serializers import ChatSessionSerializer, ChatMessageSerializer
from rest_framework.decorators import action
from agent.orchestrator import process_query
from apps.accounts.tenancy import get_user_sme, NO_BUSINESS_MESSAGE

class ChatSessionViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]
    serializer_class = ChatSessionSerializer

    def get_queryset(self):
        return ChatSession.objects.filter(user=self.request.user)

    def create(self, request, *args, **kwargs):
        if get_user_sme(request.user) is None:
            return Response(
                {"error": NO_BUSINESS_MESSAGE},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return super().create(request, *args, **kwargs)

    def perform_create(self, serializer):
        # The business always comes from the user's account, never from the request.
        serializer.save(user=self.request.user, sme=get_user_sme(self.request.user))

    @action(detail=True, methods=['post'])
    def message(self, request, pk=None):
        session = self.get_object()
        user_query = request.data.get('query')
        
        if not user_query:
            return Response({"error": "Missing 'query' field."}, status=status.HTTP_400_BAD_REQUEST)
            
        # Create user message
        user_msg = ChatMessage.objects.create(session=session, role='user', content=user_query)
        
        # Format history for process_query
        # The orchestrator might need a specific format for history, or it might just take session_id and use the core.Session.
        # Let's pass the string session.id as session_id to process_query so it can maintain context if it uses it.
        # But wait, orchestrator uses core.Session internally. Let's look at orchestrator later to see if it needs update.
        # For now, we will pass session.id as string.
        sme_id = str(session.sme.id) if session.sme else None
        
        try:
            result_payload = process_query(user_query=user_query, sme_id=sme_id, session_id=str(session.id))
            agent_response = result_payload.get('answer', '')
            
            # Create assistant message with metadata
            assistant_msg = ChatMessage.objects.create(
                session=session,
                role='assistant',
                content=agent_response,
                metadata={
                    'intent': result_payload.get('intent'),
                    'sql_generated': result_payload.get('sql_generated'),
                    'sources': result_payload.get('sources'),
                    'confidence': result_payload.get('confidence'),
                    'latency_ms': result_payload.get('latency_ms'),
                    'follow_up': result_payload.get('follow_up'),
                }
            )
            
            # Update session title if first message
            if session.messages.count() == 2:
                session.title = user_query[:50]
                session.save()
                
            return Response({
                'user_message': ChatMessageSerializer(user_msg).data,
                'assistant_message': ChatMessageSerializer(assistant_msg).data,
                'result': result_payload
            })
            
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
