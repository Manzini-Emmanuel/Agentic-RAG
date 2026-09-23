from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAdminUser
from django.utils import timezone
import random

class AuditLogView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        logs = [
            {'id': 1, 'action': 'User Login', 'user': 'admin@smerag.com', 'resource': 'Authentication', 'ip': '192.168.1.1', 'timestamp': '2023-11-20 10:45:12', 'status': 'Success'},
            {'id': 2, 'action': 'Document Upload', 'user': 'alice.smith@company.com', 'resource': 'Q3_Financial_Report.pdf', 'ip': '192.168.1.45', 'timestamp': '2023-11-20 10:40:05', 'status': 'Success'},
            {'id': 3, 'action': 'Failed Login Attempt', 'user': 'unknown', 'resource': 'Authentication', 'ip': '203.0.113.42', 'timestamp': '2023-11-20 09:15:33', 'status': 'Warning'},
        ]
        return Response(logs)

class MetricsView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        # Generate some pseudo-random mock data that fluctuates slightly
        base_accuracy = 92.5
        accuracy = base_accuracy + (random.random() * 4 - 2)
        
        data = {
            'accuracy': round(accuracy, 1),
            'accuracy_trend': '+2.4%',
            'avg_response_time_ms': random.randint(300, 900),
            'response_trend': '-120ms',
            'total_queries': 12450,
            'queries_trend': '+18%',
            'uptime': '99.99%'
        }
        return Response(data)
