import logging
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from apps.accounts.tenancy import resolve_request_sme, NO_BUSINESS_MESSAGE
from apps.core.models import QueryLog
from agent.orchestrator import process_query

logger = logging.getLogger(__name__)

class QueryView(APIView):
    """
    POST /api/query
    Accepts natural language user queries, invokes the orchestrator, logs history, and returns agentic response.

    Requires login. The query runs against the caller's own business. Staff may pass
    `sme_id` to query a different business; other users may only name their own.
    """
    permission_classes = [IsAuthenticated]

    def post(self, request, *args, **kwargs):
        user_query = request.data.get('query')
        session_id = request.data.get('session_id') # Optional tracking

        if not user_query:
            return Response({"error": "Missing 'query' field."}, status=status.HTTP_400_BAD_REQUEST)

        sme = resolve_request_sme(request.user, request.data.get('sme_id'))
        if sme is None:
            return Response(
                {"error": NO_BUSINESS_MESSAGE},
                status=status.HTTP_400_BAD_REQUEST,
            )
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
    Fetches the historical queries for the caller's business.

    Requires login. `sme_id` is optional; the same access rules as QueryView apply.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request, *args, **kwargs):
        sme = resolve_request_sme(request.user, request.query_params.get('sme_id'))
        if sme is None:
            return Response([], status=status.HTTP_200_OK)

        logs = QueryLog.objects.filter(sme=sme).order_by('-created_at')[:20]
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
