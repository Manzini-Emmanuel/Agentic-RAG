import time
from langgraph.prebuilt import create_react_agent
from langchain_core.messages import HumanMessage, SystemMessage
from agent.tools.rag_tool import RagSearchTool
from agent.tools.sql_tool import SqlQueryTool
from agent.tools.clarify_tool import ClarifyTool
from agent.sql.generator import get_llm
from agent.intent import classify_intent

def build_orchestrator(sme_id: str):
    """Assemble the ReAct agent with tools using LangGraph."""
    tools = [RagSearchTool(), SqlQueryTool(), ClarifyTool()]
    llm = get_llm()
    
    system_prompt = f"""You are an Autonomous Business Intelligence Agent for an SME.
Your goal is to answer the user's business questions by interacting with the available tools.
If the query relies on unstructured files, use rag_search.
If the query relies on quantitative structured data, use sql_query.
If the query is ambiguous, use clarify.

When using rag_search, YOU MUST always pass the sme_id: {sme_id}

Rules:
- Always provide a clear, helpful answer.
- Cite sources when using rag_search.
- Show the SQL used when using sql_query.
- If you cannot answer, explain why."""

    # create_react_agent returns a compiled LangGraph
    agent = create_react_agent(llm, tools, prompt=system_prompt)
    return agent

def process_query(user_query: str, sme_id: str, session_id: str = None) -> dict:
    """
    Main entrypoint for the `/api/query` REST view.
    Executes intention checking and invokes the orchestrator.
    Returns structured output format.
    """
    start_time = time.time()
    
    # 1. Intent Classification
    intent = classify_intent(user_query)
    
    # 2. Orchestrator Execution
    agent = build_orchestrator(sme_id)
    
    try:
        result = agent.invoke({
            "messages": [HumanMessage(content=user_query)]
        })
        
        # Extract the final AI message (avoiding ToolMessages)
        from langchain_core.messages import AIMessage
        messages = result.get("messages", [])
        answer = "I'm sorry, I couldn't formulate an answer."
        
        for msg in reversed(messages):
            # Only take the content if it's an AI Assistant message and NOT a tool call
            if isinstance(msg, AIMessage) and msg.content and not msg.tool_calls:
                answer = msg.content
                break
        
        # Clean up the output: Strip internal reasoning tags for the UI
        import re
        answer = re.sub(r'<agent_thought>.*?</agent_thought>', '', answer, flags=re.DOTALL).strip()
        
        # Check if the clarify tool was invoked
        if "CLARIFICATION_REQUIRED:" in answer:
            answer = answer.replace("CLARIFICATION_REQUIRED:", "").strip()
            intent = "clarify"
            
    except Exception as e:
        answer = f"I encountered a systemic error while processing your request: {str(e)}"
    
    latency = int((time.time() - start_time) * 1000)
    
    # 3. Construct structured response
    return {
        "answer": answer,
        "intent": intent,
        "sql_generated": None,
        "sources": None,
        "confidence": 0.95,
        "latency_ms": latency,
        "follow_up": "Would you like to analyze this further?"
    }
