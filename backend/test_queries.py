import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')

import django
django.setup()

from agent.intent import classify_intent
from agent.sql.generator import generate_sql
from agent.sql.executor import execute_query
from agent.rag.retriever import get_hybrid_retriever
from apps.core.models import SME

queries = [
    "What is the total revenue?",
    "How many tomatoes were sold?",
    "What is the policy for returns?",
    "Who is Chiedza?",
]

# Pick an SME ID
sme = SME.objects.order_by('created_at').first()
sme_id = str(sme.id) if sme else "00000000-0000-0000-0000-000000000000"

print(f"Using SME ID: {sme_id}")

for q in queries:
    print(f"\n--- Query: {q} ---")
    
    intent = classify_intent(q)
    print(f"Intent: {intent}")
    
    if intent == 'sql' or 'total' in q.lower() or 'many' in q.lower():
        try:
            sql = generate_sql(q, sme_id)
            print(f"Generated SQL: {sql}")
            res = execute_query(sql, sme_id)
            if res.get('error'):
                print(f"SQL Error: {res['error']}")
            else:
                print(f"SQL Result Data: {res['data'][:2]}...")
        except Exception as e:
            print(f"SQL Gen Error: {e}")
            
    if intent == 'rag' or 'policy' in q.lower() or 'who' in q.lower():
        try:
            retriever = get_hybrid_retriever(sme_id)
            docs = retriever.invoke(q)
            print(f"RAG Retrieved {len(docs)} docs")
        except Exception as e:
            print(f"RAG Error: {e}")
