import logging
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from apps.core.models import SME, QueryLog, Session
from agent.orchestrator import process_query

logger = logging.getLogger(__name__)

class QueryView(APIView):
    """
    POST /api/query
    Accepts natural language user queries, invokes the orchestrator, logs history, and returns agentic response.
    """
    
    def post(self, request, *args, **kwargs):
        user_query = request.data.get('query')
        sme_id = request.data.get('sme_id')
        session_id = request.data.get('session_id') # Optional tracking
        
        if not user_query or not sme_id:
            return Response({"error": "Missing 'query' or 'sme_id' field."}, status=status.HTTP_400_BAD_REQUEST)
            
        try:
            sme = SME.objects.get(id=sme_id)
        except SME.DoesNotExist:
            return Response({"error": "SME tenant not found."}, status=status.HTTP_404_NOT_FOUND)
            
        # Invoke agent
        try:
            result_payload = process_query(user_query=user_query, sme_id=str(sme.id), session_id=session_id)
            
            # Save query log history
            QueryLog.objects.create(
                sme=sme,
                user_query=user_query,
                intent=result_payload.get('intent', 'clarify'),
                agent_response=result_payload.get('answer', ''),
                sql_generated=result_payload.get('sql_generated', None),
                sources=result_payload.get('sources', None),
                confidence=result_payload.get('confidence', 0.0),
                latency_ms=result_payload.get('latency_ms', 0)
            )
            
            return Response(result_payload, status=status.HTTP_200_OK)
            
        except Exception as e:
            logger.error(f"Agent Orchestrator Failure: {e}")
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class HistoryView(APIView):
    """
    GET /api/history?sme_id=xxx
    Fetches the historical queries for the chat session context.
    """
    def get(self, request, *args, **kwargs):
        sme_id = request.query_params.get('sme_id')
        if not sme_id:
             return Response({"error": "Missing sme_id parameter."}, status=status.HTTP_400_BAD_REQUEST)
             
        logs = QueryLog.objects.filter(sme_id=sme_id).order_by('-created_at')[:20]
        data = []
        for log in logs:
            data.append({
                "id": log.id,
                "query": log.user_query,
                "answer": log.agent_response,
                "intent": log.intent,
                "created_at": log.created_at
            })
            
        return Response(data, status=status.HTTP_200_OK)
