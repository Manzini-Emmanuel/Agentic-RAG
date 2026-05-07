import logging
from django.conf import settings
from langchain_core.prompts import PromptTemplate
from langchain_anthropic import ChatAnthropic
from langchain_openai import ChatOpenAI
from .schema import introspect_schema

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

def generate_sql(user_query: str) -> str:
    """
    Translates natural language to SQL using LangChain prompt and LLM.
    Hooks into `introspect_schema` to dynamically load PostgreSQL tables.
    """
    schema_context = introspect_schema()
    
    prompt = PromptTemplate(
        input_variables=["schema_context", "user_query"],
        template="""You are a PostgreSQL expert assisting a Small Business Owner.
Based on the following database schema representing their system:
{schema_context}

Write a single PostgreSQL query that answers the user's question.
Rules:
1. Return ONLY valid PostgreSQL SELECT statements.
2. Absolutely no DROP, DELETE, UPDATE, INSERT, ALTER, or DDL.
3. Only use tables and columns defined in the schema.
4. Do not wrap your response in markdown blocks like ```sql ... ```. Return raw text of the SQL query.
5. Apply appropriate CASTs if comparing strings to dates.

Question: {user_query}
"""
    )
    
    llm = get_llm()
    chain = prompt | llm
    
    response = chain.invoke({"schema_context": schema_context, "user_query": user_query})
    
    raw_content = response.content.strip()
    
    # Simple cleanup in case LLM wraps it in markdown despite instructions
    if "```sql" in raw_content:
        raw_content = raw_content.split("```sql")[1].split("```")[0].strip()
    elif "```" in raw_content:
        raw_content = raw_content.split("```")[1].split("```")[0].strip()
        
    return raw_content
