import logging
from langchain_core.prompts import PromptTemplate
from agent.sql.generator import get_llm

logger = logging.getLogger(__name__)

def classify_intent(query: str) -> str:
    """
    Classifies a natural language query into exactly one of: 'rag', 'sql', 'hybrid', 'clarify'
    """
    query_lower = query.lower()
    
    # 1. Simple heuristic rule-based fast path (optional, but requested in spec)
    rag_keywords = ['document', 'policy', 'report', 'invoice', 'manual', 'guideline', 'about', 'who is', 'location']
    sql_keywords = ['total', 'sales', 'revenue', 'how many', 'count', 'average', 'profit', 'database', 'top', 'best', 'performing', 'list', 'inventory', 'stock']
    
    has_rag = any(kw in query_lower for kw in rag_keywords)
    has_sql = any(kw in query_lower for kw in sql_keywords)
    
    if has_rag and has_sql:
        pass # Better to let LLM decide if it's hybrid
        
    # 2. LLM fallback execution for accurate classification
    llm = get_llm()
    prompt = PromptTemplate(
        input_variables=["query"],
        template="""You are an intent classifier for an SME Business Agent.
Determine which tool pipeline to use based on the user's query.
Available Intents:
- "rag": For unstructured questions matching knowledge base documents, policies, textual reports, and invoices.
- "sql": For quantitative, structured metrics like calculating total sales, profit, inventory counts, or financial aggregates.
- "hybrid": ONLY if the user strictly asks to compare data from a document AGAINST data from structured metrics (e.g., "compare Q1 targets in the plan to actual Q1 revenue").
- "clarify": Provide this ONLY if the query is extremely vague, completely unrelated to business data, or contradictory.

Output EXACTLY one word from the choices: [rag, sql, hybrid, clarify]. Do not provide any other text.
Query: "{query}"
Intent:"""
    )
    
    chain = prompt | llm
    try:
        response = chain.invoke({"query": query})
        intent = response.content.strip().lower()
        if intent in ['rag', 'sql', 'hybrid', 'clarify']:
            return intent
        return 'clarify' # safe default
    except Exception as e:
        logger.error(f"Intent classification failed: {e}")
        # Final fallback
        if has_sql and has_rag: return 'hybrid'
        if has_sql: return 'sql'
        if has_rag: return 'rag'
        return 'clarify'
