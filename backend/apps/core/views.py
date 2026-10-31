import logging
from django.utils import timezone
from datetime import timedelta
from collections import defaultdict
from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAdminUser
from apps.core.models import QueryLog, SME, EvaluationRun
from apps.documents.models import Document
from agent.evals.evaluator import run_rag_evaluation
from agent.sql.schema import has_business_data

logger = logging.getLogger(__name__)


class SMEListView(APIView):
    """
    GET  /api/core/smes/  Lists the SME tenants with document and member counts.
    POST /api/core/smes/  Creates a new SME from {"name": "..."}.
    Admin-only.
    """
    permission_classes = [IsAdminUser]

    @staticmethod
    def _serialize(sme):
        return {
            'id': str(sme.id),
            'name': sme.name,
            'created_at': sme.created_at.isoformat(),
            'document_count': sme.documents.count(),
            'member_count': sme.members.count(),
            'has_sql_data': has_business_data(sme.id),
        }

    def get(self, request):
        smes = SME.objects.order_by('name')
        return Response([self._serialize(s) for s in smes])

    def post(self, request):
        name = (request.data.get('name') or '').strip()
        if not name:
            return Response({'detail': 'A business name is required.'}, status=status.HTTP_400_BAD_REQUEST)
        if len(name) > 255:
            return Response({'detail': 'The name must be 255 characters or fewer.'}, status=status.HTTP_400_BAD_REQUEST)
        if SME.objects.filter(name__iexact=name).exists():
            return Response({'detail': 'A business with this name already exists.'}, status=status.HTTP_400_BAD_REQUEST)
        return Response(self._serialize(SME.objects.create(name=name)), status=status.HTTP_201_CREATED)


class MetricsView(APIView):
    """
    GET /api/core/metrics/
    Returns real computed system metrics from QueryLog and Document models,
    plus the latest Atlan / Ragas RAG Triad evaluation scores.
    Admin-only.
    """
    permission_classes = [IsAdminUser]

    def get(self, request):
        now = timezone.now()
        today = now.date()

        # ── Total queries ──────────────────────────────────────────────
        all_logs = QueryLog.objects.all()
        total_queries = all_logs.count()

        # Queries this week vs last week (for trend)
        week_start = now - timedelta(days=7)
        last_week_start = now - timedelta(days=14)
        this_week_count = all_logs.filter(created_at__gte=week_start).count()
        last_week_count = all_logs.filter(
            created_at__gte=last_week_start, created_at__lt=week_start
        ).count()
        if last_week_count > 0:
            queries_trend = round(((this_week_count - last_week_count) / last_week_count) * 100, 1)
        else:
            queries_trend = 100.0 if this_week_count > 0 else 0.0

        # ── Average response time (latency) ────────────────────────────
        from django.db.models import Avg
        avg_latency_result = all_logs.aggregate(avg=Avg('latency_ms'))
        avg_latency = round(avg_latency_result['avg'] or 0)

        # Last 7 days vs previous 7 days latency
        this_week_avg = all_logs.filter(created_at__gte=week_start).aggregate(avg=Avg('latency_ms'))['avg'] or 0
        last_week_avg = all_logs.filter(
            created_at__gte=last_week_start, created_at__lt=week_start
        ).aggregate(avg=Avg('latency_ms'))['avg'] or 0
        latency_trend = round(this_week_avg - last_week_avg)

        # ── Intent breakdown: used for routing accuracy proxy ──────────
        intent_counts = defaultdict(int)
        for log in all_logs:
            intent_counts[log.intent] += 1

        # ── Daily query volume — last 14 days ──────────────────────────
        daily_volume = []
        for i in range(13, -1, -1):
            day = today - timedelta(days=i)
            count = all_logs.filter(
                created_at__date=day
            ).count()
            daily_volume.append({
                'day': day.strftime('%d %b'),
                'queries': count
            })

        # ── Daily avg latency — last 7 days (for response time chart) ──
        daily_latency = []
        for i in range(6, -1, -1):
            day = today - timedelta(days=i)
            day_avg = all_logs.filter(created_at__date=day).aggregate(avg=Avg('latency_ms'))['avg']
            daily_latency.append({
                'day': day.strftime('%d %b'),
                'ms': round(day_avg) if day_avg else 0
            })

        # ── Intent distribution per day (last 7 days) for accuracy chart ─
        daily_accuracy = []
        for i in range(6, -1, -1):
            day = today - timedelta(days=i)
            day_logs = all_logs.filter(created_at__date=day)
            total_day = day_logs.count()
            clarify_day = day_logs.filter(intent='clarify').count()
            routed = total_day - clarify_day
            accuracy = round((routed / total_day) * 100, 1) if total_day > 0 else None
            daily_accuracy.append({
                'name': day.strftime('%a'),
                'accuracy': accuracy,
                'target': 85
            })

        total_docs = Document.objects.count()
        total_smes = SME.objects.count()

        # ── Atlan RAG Triad Latest Evaluation Record ──────────────────
        latest_eval_record = EvaluationRun.objects.order_by('-created_at').first()
        latest_eval = None
        if latest_eval_record:
            latest_eval = {
                'id': str(latest_eval_record.id),
                'created_at': latest_eval_record.created_at.strftime('%Y-%m-%d %H:%M:%S'),
                'model_name': latest_eval_record.model_name,
                'provider': latest_eval_record.provider,
                'faithfulness': latest_eval_record.faithfulness,
                'context_relevance': latest_eval_record.context_relevance,
                'answer_relevance': latest_eval_record.answer_relevance,
                'intent_accuracy': latest_eval_record.intent_accuracy,
                'sql_accuracy': latest_eval_record.sql_accuracy,
                'overall_score': latest_eval_record.overall_score,
                'avg_latency_ms': latest_eval_record.avg_latency_ms,
                'test_cases_count': latest_eval_record.test_cases_count,
                'results': latest_eval_record.results
            }

        return Response({
            'total_queries': total_queries,
            'queries_trend': f'{queries_trend:+.1f}%',
            'avg_response_time_ms': avg_latency,
            'response_trend_ms': latency_trend,
            'total_documents': total_docs,
            'total_smes': total_smes,
            'intent_breakdown': dict(intent_counts),
            'daily_query_volume': daily_volume,
            'daily_latency': daily_latency,
            'daily_accuracy': daily_accuracy,
            'latest_eval': latest_eval,
        })


class TriggerEvaluationView(APIView):
    """
    POST /api/core/evals/run/
    Runs the automated Atlan / Ragas RAG Triad benchmark suite.
    Admin-only.
    """
    permission_classes = [IsAdminUser]

    def post(self, request):
        try:
            results = run_rag_evaluation()
            return Response(results)
        except Exception as e:
            logger.error(f"RAG Evaluation failed: {e}", exc_info=True)
            return Response({"detail": f"Evaluation error: {str(e)}"}, status=500)


class LatestEvaluationView(APIView):
    """
    GET /api/core/evals/latest/
    Returns the most recent RAG Triad benchmark run.
    Admin-only.
    """
    permission_classes = [IsAdminUser]

    def get(self, request):
        record = EvaluationRun.objects.order_by('-created_at').first()
        if not record:
            return Response({"detail": "No evaluation runs recorded yet."}, status=404)

        return Response({
            'id': str(record.id),
            'created_at': record.created_at.strftime('%Y-%m-%d %H:%M:%S'),
            'model_name': record.model_name,
            'provider': record.provider,
            'faithfulness': record.faithfulness,
            'context_relevance': record.context_relevance,
            'answer_relevance': record.answer_relevance,
            'intent_accuracy': record.intent_accuracy,
            'sql_accuracy': record.sql_accuracy,
            'overall_score': record.overall_score,
            'avg_latency_ms': record.avg_latency_ms,
            'test_cases_count': record.test_cases_count,
            'results': record.results
        })


class AuditLogView(APIView):
    """
    GET /api/core/audit-logs/
    Returns real system events derived from QueryLog and Document records.
    Admin-only.
    """
    permission_classes = [IsAdminUser]

    def get(self, request):
        events = []

        query_logs = QueryLog.objects.select_related('sme').order_by('-created_at')[:40]
        for log in query_logs:
            intent_label = log.get_intent_display()
            status = 'Success'
            if log.intent == 'clarify':
                status = 'Warning'
            events.append({
                'id': str(log.id),
                'action': f'Agent Query ({intent_label})',
                'user': log.sme.name,
                'resource': (log.user_query[:60] + '…') if len(log.user_query) > 60 else log.user_query,
                'ip': '127.0.0.1',
                'timestamp': log.created_at.strftime('%Y-%m-%d %H:%M:%S'),
                'status': status,
                'latency_ms': log.latency_ms,
                'intent': log.intent,
            })

        documents = Document.objects.select_related('sme').order_by('-uploaded_at')[:15]
        for doc in documents:
            events.append({
                'id': str(doc.id),
                'action': 'Document Upload',
                'user': doc.sme.name,
                'resource': doc.filename,
                'ip': '127.0.0.1',
                'timestamp': doc.uploaded_at.strftime('%Y-%m-%d %H:%M:%S'),
                'status': 'Success',
                'latency_ms': None,
                'intent': None,
            })

        events.sort(key=lambda e: e['timestamp'], reverse=True)
        return Response(events[:50])
