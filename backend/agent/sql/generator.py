import logging
from django.conf import settings
from langchain_core.prompts import PromptTemplate
from langchain_anthropic import ChatAnthropic
from langchain_openai import ChatOpenAI
from .schema import introspect_schema, get_engine

logger = logging.getLogger(__name__)

def get_llm():
    if settings.LLM_PROVIDER == 'openai':
        return ChatOpenAI(
            temperature=0, 
            model_name=settings.LLM_MODEL,
            api_key=settings.OPENAI_API_KEY
        )
    elif settings.LLM_PROVIDER == 'local':
        # Connect to LM Studio or compatible local server
        llm = ChatOpenAI(
            temperature=0,
            model_name=settings.LLM_MODEL,
            base_url=settings.LOCAL_LLM_URL,
            api_key=settings.LOCAL_LLM_API_KEY
        )

        # DeepSeek-R1 and some local models put output in 'reasoning_content'.
        # We wrap the LLM to ensure LangChain sees this as 'content'.
        def _deepseek_middleware(llm_instance):
            original_invoke = llm_instance.invoke
            
            def new_invoke(input, *args, **kwargs):
                response = original_invoke(input, *args, **kwargs)
                # Extract reasoning from common local model fields
                reasoning = response.additional_kwargs.get("reasoning_content") or \
                           (getattr(response, 'response_metadata', {}) or {}).get("reasoning_content")
                
                if reasoning:
                    # We MUST provide this to 'content' so the Agent loop can see tool calls.
                    # We wrap it in a marker so we can strip it for the final UI output.
                    thought_block = f"<agent_thought>\n{reasoning}\n</agent_thought>"
                    if not response.content:
                        response.content = thought_block
                    else:
                        response.content = f"{thought_block}\n\n{response.content}"
                return response
                
            object.__setattr__(llm_instance, 'invoke', new_invoke)
            return llm_instance

        return _deepseek_middleware(llm)

    return ChatAnthropic(
        temperature=0, 
        model_name=settings.LLM_MODEL,
        api_key=settings.ANTHROPIC_API_KEY
    )

def generate_sql(user_query: str, sme_id: str) -> str:
    """
    Translates natural language to SQL using LangChain prompt and LLM.
    Hooks into `introspect_schema` to dynamically load the current DB tables.
    Automatically detects if the underlying database is SQLite or PostgreSQL
    and instructs the LLM to use the correct dialect.
    """
    schema_context = introspect_schema(sme_id)

    # Detect dialect so the LLM writes compatible SQL
    engine = get_engine(sme_id)
    dialect = "SQLite" if engine.url.drivername == 'sqlite' else "PostgreSQL"

    prompt = PromptTemplate(
        input_variables=["schema_context", "user_query", "dialect"],
        template="""You are a {dialect} SQL expert assisting a Small Business Owner.
Based on the following database schema representing their system:
{schema_context}

Write a single {dialect} SELECT query that answers the user's question.
Rules:
1. Return ONLY a valid {dialect} SELECT statement. No explanations, no commentary.
2. Absolutely no DROP, DELETE, UPDATE, INSERT, ALTER, or DDL statements.
3. Only use tables and columns defined in the schema above.
4. Do not wrap your response in markdown code blocks (no ```sql ... ```). Return raw SQL only.
5. For SQLite: use strftime() for date operations, not EXTRACT() or ::date casts.
6. For PostgreSQL: use standard Postgres functions and CASTs where appropriate.
7. When filtering text columns (like product names or categories), ALWAYS use LOWER() with LIKE for case-insensitive partial matching. Example: LOWER(name) LIKE '%tomato%' instead of name = 'Tomatoes'. This handles plurals, capitalisation, and partial names.

Question: {user_query}
SQL:"""
    )
    
    llm = get_llm()
    chain = prompt | llm

    response = chain.invoke({
        "schema_context": schema_context,
        "user_query": user_query,
        "dialect": dialect
    })

    raw_content = response.content.strip()

    # Strip <agent_thought> reasoning blocks that some local models prepend
    import re
    raw_content = re.sub(r'<agent_thought>.*?</agent_thought>', '', raw_content, flags=re.DOTALL).strip()

    # Strip markdown code fences in case the model disobeys instructions
    if "```sql" in raw_content:
        raw_content = raw_content.split("```sql")[1].split("```")[0].strip()
    elif "```" in raw_content:
        raw_content = raw_content.split("```")[1].split("```")[0].strip()

    return raw_content
