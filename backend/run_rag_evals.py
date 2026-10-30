import os
import django
import sys

# Force UTF-8 encoding on Windows to prevent UnicodeEncodeError on cp1252
if sys.platform.startswith('win'):
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')
    sys.stderr.reconfigure(encoding='utf-8', errors='replace')

# Setup Django environment
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from agent.evals.evaluator import run_rag_evaluation

def main():
    print("=" * 70)
    print("   AUTONOMOUS SME RAG EVALUATION BENCHMARK (ATLAN / RAGAS TRIAD)")
    print("=" * 70)
    print("Starting evaluation across Golden SME Benchmark Dataset...\n")

    result = run_rag_evaluation()

    print("\n" + "=" * 70)
    print("                     EVALUATION RESULTS")
    print("=" * 70)
    print(f"Model:                {result['model_name']} ({result['provider'].upper()})")
    print(f"Overall Triad Score:  {result['overall_score']}%")
    print("-" * 70)
    print(f"1. Faithfulness (Groundedness):  {result['faithfulness']}%  (Detects Hallucinations)")
    print(f"2. Context Relevance:            {result['context_relevance']}%  (Retrieval Precision)")
    print(f"3. Answer Relevance:             {result['answer_relevance']}%  (Directness & Clarity)")
    print(f"4. Intent Routing Accuracy:      {result['intent_accuracy']}%  (RAG/SQL/Clarify)")
    print(f"5. SQL Execution Accuracy:       {result['sql_accuracy']}%  (Structured Queries)")
    print(f"6. Average Latency:              {result['avg_latency_ms']} ms")
    print("=" * 70)

    print("\nDetailed Test Case Breakdown:")
    print(f"{'ID':<14} | {'Cat':<6} | {'Intent':<7} | {'Faith':<6} | {'C-Rel':<6} | {'A-Rel':<6} | {'Latency':<8}")
    print("-" * 70)
    for r in result['results']:
        match_str = "OK" if r['intent_match'] else "MISMATCH"
        print(f"{r['id']:<14} | {r['category']:<6} | {match_str:<7} | {r['faithfulness']:<5.1f}% | {r['context_relevance']:<5.1f}% | {r['answer_relevance']:<5.1f}% | {r['latency_ms']}ms")

    print("\nSaved evaluation record to database.")
    print("View live visual meters on your Admin Dashboard: http://localhost:5173/admin/metrics\n")

if __name__ == "__main__":
    main()
