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
    # The business is bound to the tools here, on the server. The model never sees
    # or chooses it, so a crafted question cannot point a tool at another business.
    tools = [RagSearchTool(sme_id=str(sme_id)), SqlQueryTool(sme_id=str(sme_id)), ClarifyTool()]
    llm = get_llm()
    
    system_prompt = f"""You are an Autonomous Business Intelligence Agent for an SME.
Your goal is to answer the user's business questions by interacting with the available tools.
If the query relies on unstructured files, use rag_search.
If the query relies on quantitative structured data, use sql_query.
If the query is ambiguous, use clarify.

Rules:
- Always provide a clear, helpful answer.
- Cite sources clearly when using rag_search (mentioning the document filenames).
- Show the SQL used when using sql_query.
- If you cannot answer, explain why."""

    # create_react_agent returns a compiled LangGraph
    agent = create_react_agent(llm, tools, prompt=system_prompt)
    return agent

def process_query(user_query: str, sme_id: str, session_id: str = None) -> dict:
    """
    Main entrypoint for the `/api/query` REST view.
    Executes intention checking and invokes the orchestrator.
    Returns structured output format with clickable source references.
    """
    start_time = time.time()
    sql_generated = None
    sources = None
    
    # 1. Intent Classification
    intent = classify_intent(user_query)
    
    # 2. Orchestrator Execution
    agent = build_orchestrator(sme_id)
    
    try:
        result = agent.invoke({
            "messages": [HumanMessage(content=user_query)]
        })
        
        # Extract the final AI message (avoiding ToolMessages)
        from langchain_core.messages import AIMessage, ToolMessage
        messages = result.get("messages", [])
        answer = "I'm sorry, I couldn't formulate an answer."
        
        for msg in reversed(messages):
            # Only take the content if it's an AI Assistant message and NOT a tool call
            if isinstance(msg, AIMessage) and msg.content and not msg.tool_calls:
                answer = msg.content
                break
        
        # Extract tool executions from the trace to retrieve SQL and search sources
        for msg in messages:
            if isinstance(msg, ToolMessage):
                if msg.name == "sql_query":
                    content = msg.content
                    if "Raw SQL executed: " in content:
                        parts = content.split("\n\nResult JSON:")
                        if parts:
                            sql_generated = parts[0].replace("Raw SQL executed: ", "").strip()
                elif msg.name == "rag_search":
                    import re
                    # Extract document filename and optional document ID
                    matches = re.findall(r'--- Document \d+ \((.*?)\)(?: \[ID: (.*?)\])? ---', msg.content)
                    if matches:
                        if sources is None:
                            sources = []
                        for filename, doc_id in matches:
                            filename = filename.strip()
                            doc_id = doc_id.strip() if doc_id else ""
                            # If doc_id was not in metadata tag, try querying Document table by filename & sme_id
                            if not doc_id and sme_id:
                                try:
                                    from apps.documents.models import Document
                                    doc_match = Document.objects.filter(sme_id=sme_id, filename=filename).first()
                                    if doc_match:
                                        doc_id = str(doc_match.id)
                                except Exception:
                                    pass

                            source_entry = {
                                "filename": filename,
                                "document_id": doc_id,
                                "url": f"/api/documents/{doc_id}/file/" if doc_id else None
                            }
                            # Avoid duplicates
                            if not any((s.get('filename') if isinstance(s, dict) else s) == filename for s in sources):
                                sources.append(source_entry)
        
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
        "sql_generated": sql_generated,
        "sources": sources,
        "confidence": 0.95,
        "latency_ms": latency,
        "follow_up": "Would you like to analyze this further?"
    }
