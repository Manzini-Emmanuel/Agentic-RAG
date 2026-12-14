import time
from langgraph.prebuilt import create_react_agent
from langchain_core.messages import HumanMessage, SystemMessage
from agent.tools.rag_tool import RagSearchTool
from agent.tools.sql_tool import SqlQueryTool
from agent.tools.clarify_tool import ClarifyTool
from agent.sql.generator import get_llm
from agent.intent import classify_intent

def compute_dynamic_confidence(
    intent: str,
    answer: str,
    sql_generated: str | None,
    sources: list | None,
    tools_called: list[str],
    tool_outputs: list[str],
    had_error: bool = False
) -> float:
    """
    Computes a grounded confidence score in range [0.05, 0.99] reflecting:
    - Intent type ('sql', 'rag', 'hybrid', 'clarify')
    - Tool execution outcomes (rows returned vs empty set vs validation/db error)
    - Retrieval evidence (number of relevant chunks and source citations)
    - Response synthesis groundedness and presence of uncertainty markers
    """
    if had_error:
        return 0.25

    # 1. Clarification or Ambiguous queries
    if intent == "clarify" or "CLARIFICATION_REQUIRED:" in answer or "clarify" in tools_called:
        base = 0.45
        if len(answer) > 80:
            base += 0.05
        return round(min(max(base, 0.30), 0.55), 2)

    # Uncertainty markers in synthesized answer
    lower_ans = answer.lower()
    uncertainty_phrases = [
        "i don't know", "i do not know", "could not find", "cannot find",
        "no information", "not found in", "no relevant documents",
        "no structured data", "does not contain", "unable to locate",
        "not available in the documents"
    ]
    has_uncertainty = any(phrase in lower_ans for phrase in uncertainty_phrases)

    # 2. SQL Intent / SQL tool execution
    if intent == "sql" or ("sql_query" in tools_called and "rag_search" not in tools_called):
        if not sql_generated:
            return 0.58 if not has_uncertainty else 0.42

        # Inspect SQL tool execution output
        sql_content = " ".join([
            out for out in tool_outputs
            if "Raw SQL executed:" in out or "Database Error" in out or "Validation Error" in out or "returned 0 rows" in out
        ])

        if "Database Error" in sql_content or "Validation Error" in sql_content:
            return 0.38
        elif "returned 0 rows" in sql_content:
            return 0.68  # Executed correctly, but business table had 0 matching records
        elif "Result JSON:" in sql_content:
            base = 0.94
            if "[]" not in sql_content:
                base += 0.02
            if has_uncertainty:
                base -= 0.15
            return round(min(max(base, 0.70), 0.98), 2)
        else:
            return 0.82

    # 3. RAG Intent / Document retrieval
    if intent == "rag" or ("rag_search" in tools_called and "sql_query" not in tools_called):
        rag_content = " ".join([
            out for out in tool_outputs
            if "--- Document" in out or "No relevant documents found" in out
        ])

        if "No relevant documents found" in rag_content or not sources:
            return 0.46  # Below threshold (0.60) per TC-02 fail criteria

        source_count = len(sources) if sources else 0
        if source_count >= 3:
            score = 0.93
        elif source_count == 2:
            score = 0.88
        else:
            score = 0.84

        if has_uncertainty:
            score -= 0.22
        elif len(answer) > 120:
            score += 0.02

        return round(min(max(score, 0.40), 0.96), 2)

    # 4. Hybrid Intent / Both tools executed
    if intent == "hybrid" or ("sql_query" in tools_called and "rag_search" in tools_called):
        has_sql_success = bool(sql_generated)
        has_rag_success = bool(sources and len(sources) > 0)

        if has_sql_success and has_rag_success:
            score = 0.95
            if has_uncertainty:
                score -= 0.12
        elif has_sql_success or has_rag_success:
            score = 0.78
            if has_uncertainty:
                score -= 0.15
        else:
            score = 0.50

        return round(min(max(score, 0.35), 0.97), 2)

    fallback = 0.75 if not has_uncertainty else 0.50
    return round(fallback, 2)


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
    tools_called = []
    tool_outputs = []
    had_error = False
    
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
                tools_called.append(msg.name)
                tool_outputs.append(msg.content or "")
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
        had_error = True
        answer = f"I encountered a systemic error while processing your request: {str(e)}"
    
    latency = int((time.time() - start_time) * 1000)
    
    confidence = compute_dynamic_confidence(
        intent=intent,
        answer=answer,
        sql_generated=sql_generated,
        sources=sources,
        tools_called=tools_called,
        tool_outputs=tool_outputs,
        had_error=had_error
    )
    
    # 3. Construct structured response
    return {
        "answer": answer,
        "intent": intent,
        "sql_generated": sql_generated,
        "sources": sources,
        "confidence": confidence,
        "latency_ms": latency,
        "follow_up": "Would you like to analyze this further?"
    }
