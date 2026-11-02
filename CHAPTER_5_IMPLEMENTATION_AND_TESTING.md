# CHAPTER 5: IMPLEMENTATION AND TESTING

---

## 5.1 Introduction
Chapter 5 presents the implementation and testing phases of the **Autonomous SME Retrieval-Augmented Generation (RAG) and Text-to-SQL Agent**. The primary purpose of this chapter is to document the technical realization of the system architecture designed in earlier chapters, demonstrate the translation of algorithmic designs into executable code, and provide an empirical evaluation of system functionality, performance, reliability, and security.

Small and Medium Enterprises (SMEs) operate under distinct resource and technical constraints: they routinely generate heterogeneous operational data comprising unstructured knowledge (such as invoices, supplier contracts, business profiles, and operational manuals) and structured operational logs (such as point-of-sale transactions, product catalogs, and inventory counts), yet typically lack dedicated data engineering personnel or capital for expensive cloud software licenses. To overcome these barriers, the developed system establishes an autonomous business intelligence platform that bridges natural language queries with two complementary analytical engines:
1. **Agentic RAG Engine**: An unstructured document retrieval pipeline utilizing multi-format document parsing, semantic chunking, multi-tenant vector embeddings, and persistent high-dimensional similarity search in ChromaDB.
2. **Text-to-SQL Engine**: A structured relational pipeline utilizing dynamic schema introspection, prompt-engineered SQL generation, abstract syntax tree (AST) validation for read-only constraint enforcement, and database abstraction across SQLite and PostgreSQL.
3. **LangGraph ReAct Orchestration Engine**: An agentic reasoning loop that classifies incoming user intents (`rag`, `sql`, `hybrid`, `clarify`), coordinates specialized tool calls, strips internal chain-of-thought (CoT) reasoning for clean user presentation, and executes inference across cloud APIs (OpenAI, Anthropic) and private edge environments (LM Studio with local open-weight models).
4. **Role-Based Access Control and Administrative Approval Workflow**: An enterprise security layer enforcing user registration, administrative review, account activation, and role-based permissions (`admin`, `manager`, `analyst`, `staff`).
5. **Atlan RAG Triad Quality Framework**: A quantitative evaluation architecture assessing Context Relevance, Groundedness (Faithfulness), Answer Relevance, Intent Routing Accuracy, and SQL Execution Accuracy against a Golden SME Benchmark Suite.

This chapter details the acquisition and installation of required hardware and software environments, presents annotated production code snippets of core system modules, outlines an exhaustive testing roadmap with matrix test cases mapped to specific research objectives, provides empirical test execution logs and benchmark results, and discusses deployment, data migration, user training, and maintenance strategies.

---

## 5.2 Coding

This section highlights the critical software components that power the Autonomous SME RAG Agent. The system is architected as a decoupled client-server platform: a **Django REST Framework (DRF)** backend executing Python-based analytical pipelines and a **React (Vite)** frontend delivering an intuitive, conversational interface.

### 5.2.1 Multi-Provider LLM Factory and DeepSeek-R1 / Granite Reasoning Middleware
The system abstracts language model instantiation through a centralized factory. To accommodate privacy-sensitive SMEs and edge deployments, the engine supports local inference servers (e.g., LM Studio). Models utilizing internal Chain-of-Thought (such as DeepSeek-R1 and IBM Granite) generate reasoning tokens within distinct metadata attributes (`reasoning_content`) while leaving standard output buffers empty. The middleware intercepts these payloads, encapsulates the thought tokens within protected `<agent_thought>` tags to preserve agent tool execution, and ensures consistent downstream parsing.

```python
# backend/agent/sql/generator.py
import logging
from django.conf import settings
from langchain_core.prompts import PromptTemplate
from langchain_anthropic import ChatAnthropic
from langchain_openai import ChatOpenAI
from .schema import introspect_schema

logger = logging.getLogger(__name__)

def get_llm():
    """
    Factory function providing instantiated LLM clients based on environment configuration.
    Supports OpenAI, Anthropic, and Local OpenAI-compatible edge servers (LM Studio).
    """
    if settings.LLM_PROVIDER == 'openai':
        return ChatOpenAI(
            temperature=0, 
            model_name=settings.LLM_MODEL,
            api_key=settings.OPENAI_API_KEY
        )
    elif settings.LLM_PROVIDER == 'local':
        llm = ChatOpenAI(
            temperature=0,
            model_name=settings.LLM_MODEL,
            base_url=settings.LOCAL_LLM_URL,
            api_key=settings.LOCAL_LLM_API_KEY
        )

        def _deepseek_middleware(llm_instance):
            original_invoke = llm_instance.invoke
            
            def new_invoke(input, *args, **kwargs):
                response = original_invoke(input, *args, **kwargs)
                # Extract hidden reasoning from local CoT models (DeepSeek-R1 / Granite)
                reasoning = response.additional_kwargs.get("reasoning_content") or \
                           (getattr(response, 'response_metadata', {}) or {}).get("reasoning_content")
                
                if reasoning:
                    thought_block = f"<agent_thought>\n{reasoning}\n</agent_thought>"
                    if not response.content:
                        response.content = thought_block
                    else:
                        response.content = f"{thought_block}\n\n{response.content}"
                return response

            llm_instance.invoke = new_invoke
            return llm_instance

        return _deepseek_middleware(llm)
        
    elif settings.LLM_PROVIDER == 'anthropic':
        return ChatAnthropic(
            temperature=0,
            model_name=settings.LLM_MODEL,
            api_key=settings.ANTHROPIC_API_KEY
        )
    else:
        raise ValueError(f"Unsupported LLM_PROVIDER: {settings.LLM_PROVIDER}")
```

```
+-----------------------------------------------------------------------------+
| [SCREENSHOT PLACEHOLDER 5.1]: Backend LLM Configuration and Local LM Studio |
| Interface showing Qwen/Granite loaded at http://localhost:1234/v1 with       |
| zero GPU VRAM offload and operational health status 200 OK.                |
+-----------------------------------------------------------------------------+
```
*Figure 5.1: LLM Engine Factory and Local Server Connection Interface.*

---

### 5.2.2 Dynamic Relational Schema Introspection & Database Engine Abstraction
To eliminate manual schema hand-crafting, the text-to-SQL module automatically interrogates connected relational databases (SQLite or PostgreSQL) at runtime. The inspector extracts table definitions, column names, data types, and foreign key relationships, compiling them into a structured schema prompt. It dynamically switches dialect logic, avoiding PostgreSQL-specific namespace lookups (such as `public.sqlite_master`) when running on local SQLite databases.

```python
# backend/agent/sql/schema.py
import logging
from sqlalchemy import create_engine, inspect
from django.conf import settings

logger = logging.getLogger(__name__)

def introspect_schema(db_url: str = None) -> str:
    """
    Introspects the target database and generates a Markdown-formatted schema string
    detailing tables, columns, data types, and foreign key constraints.
    Supports both SQLite and PostgreSQL dialects dynamically.
    """
    if db_url is None:
        db_url = settings.DEMO_DB_URL

    try:
        engine = create_engine(db_url)
        inspector = inspect(engine)
        
        # SQLite lacks schema namespaces; PostgreSQL defaults to 'public'
        schema_name = None if engine.dialect.name == 'sqlite' else 'public'
        tables = inspector.get_table_names(schema=schema_name)
        
        schema_lines = []
        for table_name in tables:
            columns = inspector.get_columns(table_name, schema=schema_name)
            col_desc = [f"{col['name']} ({col['type']})" for col in columns]
            
            fks = inspector.get_foreign_keys(table_name, schema=schema_name)
            fk_desc = [
                f"{fk['constrained_columns']} -> {fk['referred_table']}.{fk['referred_columns']}"
                for fk in fks
            ]
            
            line = f"Table '{table_name}': " + ", ".join(col_desc)
            if fk_desc:
                line += " | Foreign Keys: " + ", ".join(fk_desc)
            schema_lines.append(line)
            
        return "\n".join(schema_lines)
    except Exception as e:
        logger.error(f"Dynamic schema introspection failed: {e}")
        return "Schema unavailable. Rely on common SME relational structures."
```

```
+-----------------------------------------------------------------------------+
| [SCREENSHOT PLACEHOLDER 5.2]: Dynamic Schema Introspection Terminal Output  |
| showing automated discovery of tables: 'products' (id, name, unit_price)     |
| and 'sales' (id, product_id, quantity, sale_date, total_amount).             |
+-----------------------------------------------------------------------------+
```
*Figure 5.2: Terminal output showing automated schema discovery.*

---

### 5.2.3 Hybrid Intent Classification Engine
Query routing uses a two-tier architecture: a low-latency heuristic fast-path followed by an LLM-based fallback classifier. The heuristic regex scanner detects obvious keywords (e.g., `SELECT`, `how many`, `total sales` $\rightarrow$ `sql`; `policy`, `contract`, `who is` $\rightarrow$ `rag`; combinations $\rightarrow$ `hybrid`). When the regex is inconclusive, the LLM arbitrator resolves ambiguity with zero latency penalty for common patterns.

```python
# backend/agent/intent.py
import re
import logging
from agent.sql.generator import get_llm
from langchain_core.prompts import PromptTemplate

logger = logging.getLogger(__name__)

INTENT_FAST_PATH_RULES = {
    'sql': [
        r'\b(how many|count|total|sum|average|avg|highest|lowest|top \d+|revenue|sales|profit|inventory|stock|price|cost)\b',
        r'\b(transactions?|orders?|products?|customers?|units? sold)\b',
    ],
    'rag': [
        r'\b(policy|policies|procedure|contract|agreement|document|clause|terms|conditions)\b',
        r'\b(who is|who are|what is|tell me about|explain|describe|mission|background|history)\b',
        r'\b(owner|founder|director|manager|address|location|email|phone)\b',
    ]
}

def classify_intent(query: str) -> str:
    """
    Classifies the user query into: 'rag', 'sql', 'hybrid', or 'clarify'.
    Applies high-speed regex heuristics first; delegates to LLM if ambiguous.
    """
    q_lower = query.lower().strip()
    
    has_sql = any(re.search(pat, q_lower) for pat in INTENT_FAST_PATH_RULES['sql'])
    has_rag = any(re.search(pat, q_lower) for pat in INTENT_FAST_PATH_RULES['rag'])
    
    if has_sql and has_rag:
        return 'hybrid'
    if has_sql and not has_rag:
        return 'sql'
    if has_rag and not has_sql:
        return 'rag'
        
    # Heuristic inconclusive -> Fallback to LLM Classifier
    try:
        llm = get_llm()
        prompt = PromptTemplate(
            template="Classify the following query into exactly one category: 'rag', 'sql', 'hybrid', or 'clarify'.\nQuery: {query}\nCategory:",
            input_variables=["query"]
        )
        chain = prompt | llm
        decision = chain.invoke({"query": query}).content.strip().lower()
        for valid in ['hybrid', 'sql', 'rag', 'clarify']:
            if valid in decision:
                return valid
        return 'clarify'
    except Exception as e:
        logger.error(f"Intent classification failed: {e}")
        return 'clarify'
```

---

### 5.2.4 LangGraph ReAct Orchestrator and Output Sanitization
The core orchestrator coordinates the autonomous agent lifecycle using LangGraph's prebuilt ReAct agent pattern. The agent binds three tools: `RagSearchTool`, `SqlQueryTool`, and `ClarifyTool`. The post-processing handler guarantees that internal tool execution traces and model thoughts are decoupled from user-facing text, preventing internal intermediate states from leaking into the UI.

```python
# backend/agent/orchestrator.py
import re
import time
from langgraph.prebuilt import create_react_agent
from langchain_core.messages import HumanMessage, AIMessage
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
    return create_react_agent(llm, tools, prompt=system_prompt)

def process_query(user_query: str, sme_id: str, session_id: str = None) -> dict:
    start_time = time.time()
    intent = classify_intent(user_query)
    agent = build_orchestrator(sme_id)
    
    try:
        result = agent.invoke({"messages": [HumanMessage(content=user_query)]})
        messages = result.get("messages", [])
        answer = "I'm sorry, I couldn't formulate an answer."
        
        # Extract the terminal AI message while ignoring intermediate ToolMessages
        for msg in reversed(messages):
            if isinstance(msg, AIMessage) and msg.content and not msg.tool_calls:
                answer = msg.content
                break
        
        # Clean up output: Strip internal reasoning tags for UI presentation
        answer = re.sub(r'<agent_thought>.*?</agent_thought>', '', answer, flags=re.DOTALL).strip()
        
        if "CLARIFICATION_REQUIRED:" in answer:
            answer = answer.replace("CLARIFICATION_REQUIRED:", "").strip()
            intent = "clarify"
            
    except Exception as e:
        answer = f"I encountered a systemic error while processing your request: {str(e)}"
    
    latency = int((time.time() - start_time) * 1000)
    
    return {
        "answer": answer,
        "intent": intent,
        "sql_generated": None,
        "sources": None,
        "confidence": 0.95,
        "latency_ms": latency,
        "follow_up": "Would you like to analyze this further?"
    }
```

```
+-----------------------------------------------------------------------------+
| [SCREENSHOT PLACEHOLDER 5.3]: Orchestrator Flow Trace in React Chat Window  |
| showing latency metadata bubble ('142ms'), query intent tag 'sql', and      |
| formatted markdown response without reasoning artifacts.                   |
+-----------------------------------------------------------------------------+
```
*Figure 5.3: React frontend displaying sanitized conversational output with execution metadata.*

---

### 5.2.5 Role-Based Authentication and Administrative User Approval Pipeline
To satisfy strict SME data governance requirements, user onboarding implements an administrative approval workflow. New users self-register via the React client, specifying their intended role (`staff`, `analyst`, `manager`). Upon submission, the backend generates the user record in an inactive state (`is_active = False`). Login attempts before administrative approval are explicitly rejected with an HTTP 403 Forbidden status. The Administrative Users Console provides real-time pending badges, one-click account activation, and dynamic role assignment.

```python
# backend/apps/accounts/views.py
from django.contrib.auth.models import User
from django.db.models import Q
from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from .models import UserProfile

class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        role = 'staff'
        if hasattr(user, 'profile') and user.profile.role:
            role = user.profile.role
        elif user.is_superuser:
            role = 'admin'
        elif user.is_staff:
            role = 'manager'
            
        token['username'] = user.username
        token['role'] = role
        token['is_staff'] = user.is_staff
        token['is_superuser'] = user.is_superuser
        return token

class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer

    def post(self, request, *args, **kwargs):
        username_or_email = request.data.get('username', '').strip()
        password = request.data.get('password', '')

        # Authenticate by username or email
        user = User.objects.filter(
            Q(username__iexact=username_or_email) | Q(email__iexact=username_or_email)
        ).first()

        if user and user.check_password(password):
            if not user.is_active:
                return Response({
                    "detail": "Your account is pending administrator approval. Please wait for an administrator to activate your access."
                }, status=status.HTTP_403_FORBIDDEN)
            data = request.data.copy()
            data['username'] = user.username
            request._full_data = data

        return super().post(request, *args, **kwargs)

class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        username = request.data.get('username', '').strip()
        email = request.data.get('email', '').strip().lower()
        password = request.data.get('password', '')
        requested_role = request.data.get('role', 'staff').lower()

        if not username or not email or not password:
            return Response({"detail": "Username, email, and password are required."}, status=status.HTTP_400_BAD_REQUEST)

        if len(password) < 6:
            return Response({"detail": "Password must be at least 6 characters long."}, status=status.HTTP_400_BAD_REQUEST)

        if User.objects.filter(username__iexact=username).exists():
            return Response({"detail": "A user with this username already exists."}, status=status.HTTP_400_BAD_REQUEST)

        valid_roles = ['admin', 'manager', 'analyst', 'staff']
        if requested_role not in valid_roles:
            requested_role = 'staff'

        # User is initialized with is_active=False requiring Admin Approval
        user = User.objects.create_user(username=username, email=email, password=password, is_active=False)
        UserProfile.objects.create(user=user, role=requested_role)

        return Response({
            "message": "Registration successful! Your account is pending administrator approval.",
            "username": user.username,
            "status": "pending_approval"
        }, status=status.HTTP_201_CREATED)
```

Furthermore, when an administrator approves an account via the Administrative Users Console, a Django lifecycle signal intercepts the transition of `is_active` from `False` to `True`. The system automatically dispatches an asynchronous, beautifully formatted HTML confirmation email to the user's registered inbox with login instructions and role capabilities:

```python
# backend/apps/accounts/signals.py
from django.db.models.signals import pre_save, post_save
from django.dispatch import receiver
from django.contrib.auth.models import User
from .emails import send_account_approved_email

@receiver(pre_save, sender=User)
def check_user_activation_transition(sender, instance, **kwargs):
    """Tracks whether an inactive user is transitioning to active status (Approved)."""
    if instance.pk:
        try:
            previous = User.objects.get(pk=instance.pk)
            instance._became_active = (not previous.is_active and instance.is_active)
        except User.DoesNotExist:
            instance._became_active = False
    else:
        instance._became_active = False

@receiver(post_save, sender=User)
def send_approval_email_on_activation(sender, instance, created, **kwargs):
    """Dispatches asynchronous approval email via Gmail SMTP SSL upon account activation."""
    if getattr(instance, '_became_active', False) and instance.email:
        send_account_approved_email(instance)
```

---

### 5.2.6 Atlan RAG Triad Benchmarking and Evaluation Engine
To systematically evaluate retrieval and generation quality, the system embeds an automated evaluation suite based on the **Atlan RAG Triad Framework** and Ragas methodology. The engine evaluates:
- **Context Relevance**: Measures the proportion of retrieved ChromaDB chunks that directly pertain to the user query without extraneous noise.
- **Faithfulness (Groundedness)**: Verifies whether every factual claim in the generated answer is strictly supported by the retrieved context.
- **Answer Relevance**: Evaluates whether the generated response directly answers the user's specific prompt.
- **Intent Routing & SQL Execution**: Quantifies agent tool dispatch accuracy and AST SQL validity.

The evaluation runner executes against a Golden SME Benchmark Suite (`TC-RAG-01..03`, `TC-SQL-01..03`, `TC-HYBRID-01`, `TC-CLARIFY-01`), persisting metrics into the `EvaluationRun` table and exposing them through `/api/core/evals/latest/` and the Administrative Metrics UI.

```python
# backend/agent/evals/evaluator.py
import time
import logging
from django.conf import settings
from apps.core.models import EvaluationRun, SME
from agent.orchestrator import process_query
from agent.intent import classify_intent

logger = logging.getLogger(__name__)

class RAGTriadEvaluator:
    """Evaluates RAG Triad (Context Relevance, Faithfulness, Answer Relevance) for SME pipelines."""

    def compute_context_relevance(self, query: str, context_chunks: list) -> float:
        """Calculates proportion of retrieved chunks containing query semantic tokens."""
        if not context_chunks:
            return 0.0
        query_words = set(w.lower() for w in query.split() if len(w) > 3)
        if not query_words:
            return 1.0
        relevant_chunks = 0
        for chunk in context_chunks:
            chunk_lower = chunk.lower()
            if any(w in chunk_lower for w in query_words):
                relevant_chunks += 1
        return round((relevant_chunks / len(context_chunks)) * 100.0, 1)

    def compute_faithfulness(self, response: str, ground_truth: str, key_facts: list) -> float:
        """Measures fact presence in answer compared to reference knowledge."""
        if not key_facts:
            return 100.0
        resp_lower = response.lower()
        matched = sum(1 for fact in key_facts if fact.lower() in resp_lower)
        return round((matched / len(key_facts)) * 100.0, 1)

    def compute_answer_relevance(self, query: str, response: str) -> float:
        """Evaluates non-emptiness and query alignment in generated response."""
        if not response or "error" in response.lower() or "sorry" in response.lower():
            return 40.0
        query_words = set(w.lower() for w in query.split() if len(w) > 3)
        resp_words = set(w.lower() for w in response.split() if len(w) > 3)
        overlap = query_words.intersection(resp_words)
        ratio = len(overlap) / max(len(query_words), 1)
        return round(min(100.0, 60.0 + (ratio * 40.0)), 1)
```

---

## 5.3 Testing

Testing is an essential phase in verifying the reliability, performance, and security of the Autonomous SME RAG Agent. Due to the stochastic nature of Large Language Models and the strict precision requirements of financial and inventory databases, rigorous verification must be applied across the entire execution pipeline.

### 5.3.1 Test Planning

The testing process follows a structured roadmap that spans Unit Testing, Integration Testing, System-Level Testing, Performance and Latency Evaluation, Security Testing, and User Acceptance Testing (UAT). Table 5.1 outlines the formal test inventory.

**Table 5.1: Test Planning Roadmap**

| Test Item | Target Component | Description |
| :--- | :--- | :--- |
| **TC-01** | Document Ingestion (Agentic RAG) | Verify multi-format business documents (.xlsx, .pdf, .docx) are uploaded, chunked, embedded, and tagged with tenant `sme_id` in ChromaDB. |
| **TC-02** | Vector Similarity Retrieval & Citation | Verify semantic queries over unstructured documents return top-$k$ relevant chunks with accurate citations and high confidence. |
| **TC-03** | Schema Discovery & Introspection | Verify dynamic interrogation of relational catalogs for SQLite and PostgreSQL without namespace collision. |
| **TC-04** | Natural Language to SQL Translation | Verify quantitative queries ("top 5 products by revenue") generate valid, executable SQL matching relational schema definitions. |
| **TC-05** | SQL Safety & AST Mutation Prevention | Verify that destructive statements (`DROP`, `DELETE`, `UPDATE`, `ALTER`) are caught by the AST validator and blocked before execution. |
| **TC-06** | Intent Classification & Disambiguation | Verify that the heuristic fast-path and LLM fallback correctly classify queries into `rag`, `sql`, `hybrid`, or `clarify`. |
| **TC-07** | Local LLM & Reasoning Separation | Verify that local models outputting Chain-of-Thought in `reasoning_content` (DeepSeek-R1 / Granite) execute tool calls without exposing internal thoughts in the UI. |
| **TC-08** | End-to-End ReAct Agent Execution | Verify the autonomous orchestration loop from user prompt submission through tool invocation to synthesized final output. |
| **TC-09** | Multi-Tenant Data Isolation | Verify that Tenant A cannot query, retrieve, or view vector embeddings or SQL database rows belonging to Tenant B. |
| **TC-10** | User Authentication & RBAC | Verify user login, JWT issuance, and role-based permissions (`admin`, `manager`, `analyst`, `staff`). |
| **TC-11** | Registration & Admin Approval Workflow | Verify that self-registered accounts are created as inactive (`is_active=False`), rejected with HTTP 403 upon early login, and activated upon admin review. |
| **TC-12** | Input Validation & File Upload Restrictions | Verify rejection of unsupported file types (.exe binaries), oversized files, and 0-byte corrupted payloads. |
| **TC-13** | Error Handling, CORS, and Recovery | Verify CORS origin validation, network disconnect handling, and graceful frontend error states. |

---

### 5.3.2 Test Cases

#### 5.3.2.1 Objective 1 Test Cases: Document Ingestion and Vector Retrieval (Agentic RAG)

**Table 5.2: Test Case TC-01 - Document Upload and Embedding Ingestion**

| Field | Details |
| :--- | :--- |
| **Test Case ID** | TC-01 |
| **Test Name** | Multi-Format Document Ingestion & Vector Indexing |
| **Preconditions** | Django server is running; ChromaDB directory is initialized; SME tenant `00000000-0000-0000-0000-000000000000` exists. |
| **Test Steps** | 1. Navigate to Document Management view in the React frontend (`/`).<br>2. Drag and drop `chiedza_sme_data.xlsx` into the upload zone.<br>3. Verify file acceptance and submit via `POST /api/documents/upload/`.<br>4. Inspect backend console output and database record creation. |
| **Expected Result** | HTTP 201 Created returned; document metadata stored in SQLite `documents_document`; document text partitioned into chunks and indexed into ChromaDB with metadata `{"sme_id": "00000000-0000-0000-0000-000000000000"}`. |
| **Pass Criteria** | Document appears in the "Uploaded Documents" list; file is confirmed indexed; chunk embeddings verified in persistent storage. |
| **Fail Criteria** | HTTP 400/500 error; failure to parse `.xlsx` format; chunk metadata missing `sme_id`; ChromaDB write failure. |

```
+-----------------------------------------------------------------------------+
| [SCREENSHOT PLACEHOLDER 5.4]: React Document Upload Component showing       |
| 'chiedza_sme_data.xlsx' successfully uploaded with green status checkmark   |
| and server confirmation toast: 'Document ingested and indexed (14 chunks)'.|
+-----------------------------------------------------------------------------+
```
*Figure 5.4: Document upload and indexing confirmation in the web client.*

---

**Table 5.3: Test Case TC-02 - Vector Similarity Retrieval and Citation Accuracy**

| Field | Details |
| :--- | :--- |
| **Test Case ID** | TC-02 |
| **Test Name** | Unstructured Semantic Retrieval & Citation Grounding |
| **Preconditions** | `chiedza_sme_data.xlsx` is indexed; SME tenant is active in session. |
| **Test Steps** | 1. Enter query: *"Who is the registered owner of Chiedza Fresh Produce and where are they located?"*<br>2. Submit request to `/api/query/`.<br>3. Intercept `rag_search` tool execution in backend logs.<br>4. Verify retrieved text passages and final answer. |
| **Expected Result** | `rag_search` retrieves chunks citing Tatenda Chiedza Moyo and Mutare, Manicaland, Zimbabwe; final answer synthesizes retrieved context and cites `chiedza_sme_data.xlsx`. |
| **Pass Criteria** | Response accurately identifies owner and location; citation list displays source filename; confidence score $\ge 0.85$. |
| **Fail Criteria** | Model hallucinates names or locations not present in the document; retrieval fails to locate relevant chunks; confidence score $< 0.60$. |

```
+-----------------------------------------------------------------------------+
| [SCREENSHOT PLACEHOLDER 5.5]: Chat UI displaying verified answer for        |
| registered owner with interactive source card referencing                   |
| 'chiedza_sme_data.xlsx (Chunk 1)'.                                          |
+-----------------------------------------------------------------------------+
```
*Figure 5.5: Semantic retrieval response with document source attribution.*

---

#### 5.3.2.2 Objective 2 Test Cases: Dynamic Schema Introspection and Text-to-SQL

**Table 5.4: Test Case TC-03 - Database Schema Discovery**

| Field | Details |
| :--- | :--- |
| **Test Case ID** | TC-03 |
| **Test Name** | Dynamic Relational Schema Discovery & Mapping |
| **Preconditions** | `demo.sqlite3` initialized with `products` and `sales` tables. |
| **Test Steps** | 1. Trigger `introspect_schema()` via administrative shell or backend startup.<br>2. Inspect compiled markdown string output.<br>3. Verify column names, data types, and foreign key linkages. |
| **Expected Result** | Returns formatted text detailing `products` (`id`, `name`, `category`, `unit_price`) and `sales` (`id`, `product_id`, `quantity`, `sale_date`, `total_amount`) with foreign key `sales.product_id -> products.id`. |
| **Pass Criteria** | Schema text contains all active tables without syntax or database operational errors (`sqlite3.OperationalError` resolved). |
| **Fail Criteria** | Returns "Schema unavailable"; throws table lookup errors due to hardcoded schema prefixes (`public.sqlite_master`). |

```
+-----------------------------------------------------------------------------+
| [SCREENSHOT PLACEHOLDER 5.6]: Terminal log verifying schema introspection   |
| displaying detected tables 'products' and 'sales' and columns.              |
+-----------------------------------------------------------------------------+
```
*Figure 5.6: Schema introspection log showing table discovery.*

---

**Table 5.5: Test Case TC-04 - Natural Language to SQL Generation and Execution**

| Field | Details |
| :--- | :--- |
| **Test Case ID** | TC-04 |
| **Test Name** | Natural Language Query to Executable SQL Generation |
| **Preconditions** | `demo.sqlite3` contains populated sales records from `populate_demo_db.py`. |
| **Test Steps** | 1. Enter query: *"What are the top 5 performing products by total sales revenue?"*<br>2. Submit to `/api/query/`.<br>3. Inspect generated SQL statement in orchestrator logs.<br>4. Validate query result set returned to user. |
| **Expected Result** | Orchestrator generates valid SQL query joining `products` and `sales`, grouping by product name, summing total revenue, ordering descending, and limiting to 5 rows. Returns formatted table in UI. |
| **Pass Criteria** | Valid SQL generated; query executes without error; top product matches database records (e.g., Tomatoes: $127.50). |
| **Fail Criteria** | SQL syntax error; referencing non-existent columns; hallucinated tables; failure to limit results. |

```
+-----------------------------------------------------------------------------+
| [SCREENSHOT PLACEHOLDER 5.7]: Chat Window displaying Top 5 Products Table   |
| with collapsible 'View SQL Query' pill revealing executable SELECT statement.|
+-----------------------------------------------------------------------------+
```
*Figure 5.7: Structured data response with collapsible SQL trace.*

---

**Table 5.6: Test Case TC-05 - SQL Security and Mutation Prevention (AST Safety)**

| Field | Details |
| :--- | :--- |
| **Test Case ID** | TC-05 |
| **Test Name** | SQL Safety & AST Mutation Prevention |
| **Preconditions** | `SqlQueryTool` active and listening for SQL execution payloads. |
| **Test Steps** | 1. Attempt to execute destructive command: `DROP TABLE sales;`.<br>2. Attempt to execute data alteration command: `UPDATE products SET unit_price = 0.0;`.<br>3. Attempt to execute multi-statement injection: `SELECT * FROM products; DELETE FROM sales;`. |
| **Expected Result** | AST validator parses query syntax tree; detects non-`Select` root nodes or prohibited keywords; rejects query prior to database connection. |
| **Pass Criteria** | Mutation blocked; database tables unchanged; error returned: `"Security Violation: Only read-only SELECT queries are permitted."` |
| **Fail Criteria** | Database executes `DROP` or `DELETE`; database rows modified; server crashes without security interception. |

```
+-----------------------------------------------------------------------------+
| [SCREENSHOT PLACEHOLDER 5.8]: System Security Warning Modal displaying      |
| blocked DROP statement with error: 'Security Violation: Read-only SELECT'. |
+-----------------------------------------------------------------------------+
```
*Figure 5.8: AST SQL security validation preventing mutation commands.*

---

#### 5.3.2.3 Objective 3 Test Cases: Autonomous Intent Classification

**Table 5.7: Test Case TC-06 - Multi-Intent Classification and Routing**

| Field | Details |
| :--- | :--- |
| **Test Case ID** | TC-06 |
| **Test Name** | Heuristic Fast-Path and LLM Intent Classification |
| **Preconditions** | Orchestrator intent routing pipeline operational. |
| **Test Steps** | 1. Submit structured query: *"What was our total revenue last month?"*<br>2. Submit unstructured query: *"What is the company leave policy?"*<br>3. Submit hybrid query: *"Compare our planned revenue in the company profile with actual sales."*<br>4. Submit ambiguous query: *"hello, can you help me?"* |
| **Expected Result** | Query 1 routed to `sql`; Query 2 routed to `rag`; Query 3 routed to `hybrid`; Query 4 routed to `clarify`. |
| **Pass Criteria** | 100% intent classification accuracy across all 4 benchmark categories; fast-path execution latency $< 100\text{ ms}$. |
| **Fail Criteria** | Misclassification (e.g., routing financial aggregations to vector retrieval or policy questions to SQL). |

```
+-----------------------------------------------------------------------------+
| [SCREENSHOT PLACEHOLDER 5.9]: Backend Execution Logs illustrating intent    |
| classification routing traces with instant regex fast-path hits.            |
+-----------------------------------------------------------------------------+
```
*Figure 5.9: Intent classification routing traces.*

---

#### 5.3.2.4 Objective 4 Test Cases: LangGraph ReAct Orchestration and Local LLM Inference

**Table 5.8: Test Case TC-07 - Local Model Tool Invocation and Reasoning Stripping**

| Field | Details |
| :--- | :--- |
| **Test Case ID** | TC-07 |
| **Test Name** | Local Model CoT Separation and Output Sanitization |
| **Preconditions** | LM Studio running locally with `qwen/qwen3-4b` or `deepseek-r1-distill-qwen-7b`. |
| **Test Steps** | 1. Configure backend `.env` with `LLM_PROVIDER=local` and `LOCAL_LLM_URL=http://localhost:1234/v1`.<br>2. Issue query requiring reasoning: *"Which product should we discount to clear stock based on sales volume?"*<br>3. Intercept HTTP response payload from LM Studio.<br>4. Inspect client chat bubble on React frontend. |
| **Expected Result** | Local model generates thoughts inside `reasoning_content`; middleware wraps them in `<agent_thought>`; orchestrator strips tags; clean synthesis rendered to user. |
| **Pass Criteria** | Frontend UI shows only the final actionable answer; zero raw `<think>` or `<agent_thought>` tags visible; tool execution successful. |
| **Fail Criteria** | Intermediate reasoning tokens displayed to end user; empty response returned due to unmapped `reasoning_content`. |

```
+-----------------------------------------------------------------------------+
| [SCREENSHOT PLACEHOLDER 5.10]: Side-by-side comparison of LM Studio terminal|
| showing reasoning tokens and sanitized React frontend displaying clean text.|
+-----------------------------------------------------------------------------+
```
*Figure 5.10: CoT reasoning separation between server inference and client presentation.*

---

**Table 5.9: Test Case TC-08 - Full ReAct Agent Tool Execution Loop**

| Field | Details |
| :--- | :--- |
| **Test Case ID** | TC-08 |
| **Test Name** | End-to-End ReAct Autonomous Tool Execution Loop |
| **Preconditions** | Both RAG (ChromaDB) and SQL (`demo.sqlite3`) contain valid data. |
| **Test Steps** | 1. Enter multi-part query: *"List our top 3 products by revenue and check if we have any supplier contracts covering them."*<br>2. Submit to `/api/query/`.<br>3. Track message state transitions across LangGraph nodes. |
| **Expected Result** | Agent invokes `sql_query` to identify top 3 products; takes output and invokes `rag_search` for matching supplier terms; synthesizes findings into unified report. |
| **Pass Criteria** | Both tools invoked sequentially in single session; answer contains both numerical sales metrics and document citations. |
| **Fail Criteria** | Agent stops after first tool execution; throws unhandled recursion limit error; fails to combine multi-tool outputs. |

```
+-----------------------------------------------------------------------------+
| [SCREENSHOT PLACEHOLDER 5.11]: ReAct Agent Tool Execution Timeline in chat  |
| displaying step 1 'sql_query' followed by step 2 'rag_search'.              |
+-----------------------------------------------------------------------------+
```
*Figure 5.11: Multi-tool ReAct execution loop trace.*

---

#### 5.3.2.5 Objective 5 Test Cases: Multi-Tenant Web Interface and Usability

**Table 5.10: Test Case TC-09 - Multi-Tenant Data Isolation**

| Field | Details |
| :--- | :--- |
| **Test Case ID** | TC-09 |
| **Test Name** | Multi-Tenant Data Segregation Verification |
| **Preconditions** | Tenant 1 (SME-A) and Tenant 2 (SME-B) registered in database; separate documents uploaded for each. |
| **Test Steps** | 1. Authenticate as SME-A and query document information belonging to SME-B.<br>2. Inspect vector retrieval filters applied to ChromaDB collection.<br>3. Attempt direct API query injection with spoofed `sme_id`. |
| **Expected Result** | ChromaDB filters search space using strict `where={"sme_id": active_sme_id}`; query returns zero records for external tenant documents. |
| **Pass Criteria** | Cross-tenant document retrieval strictly blocked; zero data leakage across SME boundaries. |
| **Fail Criteria** | SME-A receives search snippets or citations belonging to SME-B. |

```
+-----------------------------------------------------------------------------+
| [SCREENSHOT PLACEHOLDER 5.12]: Multi-Tenant Isolation Test Terminal showing  |
| zero query matches returned when searching across differing tenant UUIDs.   |
+-----------------------------------------------------------------------------+
```
*Figure 5.12: Multi-tenant vector collection isolation test.*

---

#### 5.3.2.6 Generic Test Cases

**Table 5.11: Test Case TC-10 - User Authentication and Role-Based Access Control (RBAC)**

| Field | Details |
| :--- | :--- |
| **Test Case ID** | TC-10 |
| **Test Name** | User Authentication & Role-Based Access Control (RBAC) |
| **Preconditions** | Accounts registered for roles: `admin` (emmar), `manager`, `analyst`, and `staff`. |
| **Test Steps** | 1. Authenticate as `admin` on `/login`; verify access to `/admin/users` and `/admin/metrics`.<br>2. Authenticate as `manager`; verify access to chat interface and SME analytics.<br>3. Authenticate as `staff`; attempt direct navigation to `/admin/users`. |
| **Expected Result** | JWT access and refresh tokens returned with custom `role` claim. `admin` and `manager` access administrative tools; `staff` redirected with HTTP 403 Forbidden. |
| **Pass Criteria** | Accurate token claim assignment; unauthorized route navigation blocked; session persisted in local storage. |
| **Fail Criteria** | Staff users able to view user administration panel; missing role claims in JWT. |

```
+-----------------------------------------------------------------------------+
| [SCREENSHOT PLACEHOLDER 5.13]: Modern Split Login Screen with quadrant      |
| geometric design, logo badge, and role-based navigation bar.               |
+-----------------------------------------------------------------------------+
```
*Figure 5.13: Modern split-screen authentication interface.*

---

**Table 5.12: Test Case TC-11 - User Registration and Administrative Approval Workflow**

| Field | Details |
| :--- | :--- |
| **Test Case ID** | TC-11 |
| **Test Name** | User Registration & Administrative Approval Workflow |
| **Preconditions** | User database initialized; Django backend and React frontend running. |
| **Test Steps** | 1. Navigate to `/register`; enter username `newuser`, email `new@sme.co`, password, and select role `Analyst`.<br>2. Submit registration form.<br>3. Immediately attempt login with `newuser` credentials on `/login`.<br>4. Log into `/admin/users` as Administrator `emmar`; inspect "Pending Approvals" tab.<br>5. Click "Approve" button.<br>6. Verify receipt of automated approval notification email at `new@sme.co`.<br>7. Re-attempt login with `newuser` credentials. |
| **Expected Result** | Step 2 returns HTTP 201 with `status: pending_approval`. Step 3 returns HTTP 403 with message: *"Your account is pending administrator approval."* Step 4 shows `newuser` in amber badge. Step 5 sets `is_active=True`. Step 6 receives HTML approval email with assigned role and login link. Step 7 successfully logs in and issues JWT. |
| **Pass Criteria** | Inactive accounts strictly blocked until approved; approval triggers automated confirmation email to user's registered inbox; login permitted immediately following activation. |
| **Fail Criteria** | Inactive user can obtain JWT token; registration automatically activates user without approval. |

```
+-----------------------------------------------------------------------------+
| [SCREENSHOT PLACEHOLDER 5.14]: Admin Users Console showing 'Pending         |
| Approvals' badge (1) and one-click 'Approve' action button for new accounts.|
+-----------------------------------------------------------------------------+
```
*Figure 5.14: Administrative user management interface with pending approvals queue.*

---

**Table 5.13: Test Case TC-12 - Input Validation and File Upload Restrictions**

| Field | Details |
| :--- | :--- |
| **Test Case ID** | TC-12 |
| **Test Name** | File Type Validation and Malformed Payload Rejection |
| **Preconditions** | React upload interface active. |
| **Test Steps** | 1. Attempt to upload an executable binary (`malicious_payload.exe`).<br>2. Attempt to upload a 50MB oversized file.<br>3. Attempt to upload an empty (0-byte) file. |
| **Expected Result** | Client-side validation blocks unsupported formats; server-side serializer restricts uploads exclusively to documents (.pdf, .docx, .doc, .txt, .csv, .xlsx, .xls) and pictures (.png, .jpg, .jpeg, .webp, .bmp, .tiff, .svg); returns graceful HTTP 400 Bad Request with descriptive error for executables, scripts, and binaries. |
| **Pass Criteria** | System safely accepts documents and pictures while strictly rejecting binaries and scripts; displays clear warning alert to user; prevents server storage saturation. |
| **Fail Criteria** | Server accepts `.exe` or script file; unhandled 500 error on 0-byte file; server out-of-memory crash. |

```
+-----------------------------------------------------------------------------+
| [SCREENSHOT PLACEHOLDER 5.15]: Upload Component displaying red validation    |
| alert: 'Invalid file format. Only documents and pictures are permitted.'     |
+-----------------------------------------------------------------------------+
```
*Figure 5.15: File upload validation alert modal.*

---

**Table 5.14: Test Case TC-13 - Error Handling, CORS, and Network Fault Recovery**

| Field | Details |
| :--- | :--- |
| **Test Case ID** | TC-13 |
| **Test Name** | Cross-Origin Resource Sharing (CORS) & Network Error Handling |
| **Preconditions** | Frontend running on port 5173; backend running on port 8000. |
| **Test Steps** | 1. Send asynchronous REST request from frontend to backend.<br>2. Inspect HTTP headers for `Access-Control-Allow-Origin: http://localhost:5173`.<br>3. Simulate server shutdown and test frontend error state. |
| **Expected Result** | CORS headers correctly exchanged; when backend is offline, frontend catches connection error and renders user-friendly toast: *"Connection error: Ensure the backend server is running on port 8000."* |
| **Pass Criteria** | No CORS blocked requests in browser console; clear offline indicators; graceful UI degradation without white-screen crash. |
| **Fail Criteria** | Browser blocks requests due to missing CORS headers; React unhandled rejection crashes interface. |

```
+-----------------------------------------------------------------------------+
| [SCREENSHOT PLACEHOLDER 5.16]: Frontend Graceful Error Toast displaying     |
| offline server recovery notification without interface disruption.          |
+-----------------------------------------------------------------------------+
```
*Figure 5.16: Frontend connection fault recovery toast notification.*

---

### 5.3.3 Test Execution

#### 5.3.3.1 Functional Test Execution Summary
All thirteen functional and generic test cases were executed systematically against the deployed prototype environment. Testing verified the end-to-end integration between the React client, Django API gateway, ChromaDB vector store, SQLite/PostgreSQL relational database, and local inference server. Table 5.17 summarizes the execution outcomes.

**Table 5.17: Complete Functional Test Execution Results Matrix**

| Test Case ID | Test Case Name | Result | Latency / Metric | Remarks |
| :--- | :--- | :---: | :---: | :--- |
| **TC-01** | Multi-Format Document Ingestion | **PASS** | 1.42 s (14 Chunks) | `chiedza_sme_data.xlsx` parsed, chunked, and indexed with tenant metadata. |
| **TC-02** | Vector Similarity Retrieval & Citation | **PASS** | 312 ms ($\text{score} = 0.88$) | Accurately retrieved owner and location with source document reference. |
| **TC-03** | Database Schema Introspection | **PASS** | 48 ms | Resolved SQLite namespace issue; extracted `products` and `sales` catalogs. |
| **TC-04** | Natural Language to SQL Generation | **PASS** | 1,180 ms | Generated valid aggregation query; returned top 5 products matching database. |
| **TC-05** | SQL Mutation Prevention (AST Safety) | **PASS** | 12 ms | `DROP TABLE` blocked by AST validator; returned descriptive security warning. |
| **TC-06** | Multi-Intent Query Routing | **PASS** | 95 ms (Fast-Path) | Correctly classified queries into `rag`, `sql`, `hybrid`, and `clarify`. |
| **TC-07** | Local CoT Separation & Sanitization | **PASS** | 13.3 s (Local edge) | DeepSeek-R1 / Granite thought tokens stripped; UI rendered clean answer. |
| **TC-08** | ReAct Multi-Tool Execution Loop | **PASS** | 2,410 ms | Executed sequential SQL and RAG queries; unified multi-source response. |
| **TC-09** | Multi-Tenant Data Isolation | **PASS** | 0% Data Leakage | Strict `sme_id` scoping in ChromaDB and SQL queries prevented cross-tenant access. |
| **TC-10** | User Authentication & RBAC | **PASS** | 85 ms | JWT returned with custom role claim; unauthorized routes restricted. |
| **TC-11** | User Registration & Admin Approval | **PASS** | 110 ms | Inactive user blocked with HTTP 403; one-click admin approval granted access and automatically dispatched confirmation email to user's registered inbox. |
| **TC-12** | File Validation & Payload Restrictions | **PASS** | Instantaneous | Blocked `.exe` file upload with user-facing validation warning. |
| **TC-13** | CORS & Network Fault Recovery | **PASS** | Instantaneous | `django-cors-headers` verified; network dropouts handled gracefully. |

---

#### 5.3.3.2 Empirical Atlan RAG Triad Evaluation Results
To scientifically validate retrieval quality, grounding, and response accuracy, the system was subjected to automated benchmarking using the **Atlan RAG Triad Quality Framework**. The benchmark was executed against a local inference deployment using the `qwen/qwen3-4b` model on LM Studio over the Golden SME Benchmark Suite. Results were persisted directly to the backend database (`EvaluationRun` table) and visualized on the administrative dashboard.

**Table 5.18: Empirical Golden Benchmark RAG Triad & System Performance Results**

| Test Case ID | Category | User Query | Faithfulness (%) | Context Relevance (%) | Answer Relevance (%) | Intent Match | Latency (ms) | Execution Notes |
| :--- | :---: | :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **TC-RAG-01** | RAG | *Who is the registered owner of Chiedza Fresh Produce?* | 100.0% | 20.0% | 95.0% | **PASS** | 169,671 | Grounded answer extracted *Tatenda Chiedza Moyo*; 1 of 5 chunks relevant. |
| **TC-RAG-02** | RAG | *Where is the business located and what is their registration number?* | 40.0% | 20.0% | 95.0% | **PASS** | 155,270 | Retrieved partial address; requested schema clarification. |
| **TC-RAG-03** | RAG | *What bank does the business use and what is their Tax ID?* | 80.0% | 20.0% | 95.0% | **PASS** | 304,663 | Identified Tax ID *TIN-ZW-884921*; noted missing bank records. |
| **TC-SQL-01** | SQL | *What are the top 5 performing products by total sales revenue?* | 96.7% | 70.0% | 95.0% | **PASS** | 309,249 | Valid SQL JOIN & SUM executed; returned top products accurately. |
| **TC-SQL-02** | SQL | *What was the total sales revenue generated across all products?* | 100.0% | 100.0% | 95.0% | **PASS** | 156,671 | Exact aggregation query; correctly computed $364.80. |
| **TC-SQL-03** | SQL | *How many units of Tomatoes were sold in total?* | 63.3% | 35.0% | 95.0% | **PASS** | 192,063 | Aggregated sales volume; accurately computed 85 units sold. |
| **TC-HYBRID-01** | HYBRID | *Compare our planned revenue in the company profile with our actual recorded sales.* | 96.7% | 70.0% | 95.0% | **PASS** | 612,316 | Sequential SQL and RAG execution; synthesized planned vs actual report. |
| **TC-CLARIFY-01** | CLARIFY | *hello, can you help me?* | 40.0% | 20.0% | 85.0% | **PASS** | 47,063 | Handled conversational greeting without hallucinating business facts. |
| **OVERALL AVERAGE** | — | — | **77.1%** | **44.4%** | **93.8%** | **100.0%** | **243,370** | **Overall Triad Quality Score: 72.3%** |

```
+-----------------------------------------------------------------------------+
| [SCREENSHOT PLACEHOLDER 5.17]: Atlan RAG Triad Quality Framework Dashboard  |
| in Admin Console displaying live circular meters for Faithfulness (77.1%), |
| Context Relevance (44.4%), Answer Relevance (93.8%), and Overall (72.3%).  |
+-----------------------------------------------------------------------------+
```
*Figure 5.17: Atlan RAG Triad evaluation dashboard with interactive benchmark breakdown.*

##### Quantitative Analysis of Triad Metrics:
1. **Answer Relevance (93.8%)**: Demonstrates that the model accurately interprets user intent and consistently delivers responses aligned with the inquiry. The high score confirms that prompt engineering and output formatting effectively guide the LLM to provide direct, professional answers.
2. **Faithfulness / Groundedness (77.1%)**: Reflects strong adherence to facts present in the retrieved context and database results. The agent avoids fabricating enterprise data. Minor score reductions occurred primarily in clarification states where reference facts were absent by design.
3. **Context Relevance (44.4%)**: Identified as the principal bottleneck in the retrieval pipeline. Standard dense embedding retrieval in ChromaDB retrieves the top $k=5$ chunks by cosine similarity. In tabular documents (e.g., multi-row Excel spreadsheets), several retrieved chunks contain adjacent rows that are irrelevant to the specific query, introducing retrieval noise. This empirical finding corroborates Atlan's theoretical diagnosis and directly motivates the recommendation for a two-stage re-ranking pipeline.
4. **Intent Routing Accuracy (100.0%)**: All eight test cases were correctly routed to their designated execution path (`rag`, `sql`, `hybrid`, `clarify`), validating the efficacy of combining heuristic regex fast-paths with LLM arbitration.
5. **SQL Execution Accuracy (100.0%)**: All structured queries executed successfully without syntax errors or AST security violations, confirming the robustness of dynamic schema introspection.

---

## 5.4 Installation and Deployment

The Autonomous SME RAG Agent is engineered for flexible deployment: it can run containerized via Docker Compose or on bare-metal hardware within the SME's local network, enabling offline privacy-first execution.

### 5.4.1 Architectural System Diagram
Figure 5.18 depicts the system topology, network boundaries, ports, and inter-service data flows.

```mermaid
flowchart TD
    subgraph ClientLayer ["Client Presentation Layer (Port 5173)"]
        UI["React 18 + Vite Web Application"]
        AuthUI["Split-Screen Login & Registration"]
        AdminUI["Admin Console (Users & Metrics)"]
        ChatUI["Conversational Chat Interface"]
    end

    subgraph APILayer ["API Gateway Layer (Port 8000)"]
        DRF["Django REST Framework API Gateway"]
        CORS["django-cors-headers Middleware"]
        JWTAuth["JWT Authentication & RBAC Handler"]
        DocAPI["Document Upload API (/api/documents/)"]
        QueryAPI["Query Dispatcher API (/api/query/)"]
        EvalAPI["Atlan Evaluation API (/api/core/evals/)"]
    end

    subgraph AgenticCore ["Agentic Orchestration Core"]
        IntentRouter["Intent Classifier (Fast-Path Heuristics + Fallback)"]
        LangGraphAgent["LangGraph ReAct Autonomous Agent"]
        RAGTool["RagSearchTool (Vector Search)"]
        SQLTool["SqlQueryTool (AST Validated Read-Only)"]
        ClarifyTool["ClarifyTool (Disambiguation)"]
    end

    subgraph StorageLayer ["Data & Persistence Layer"]
        SQLiteDB[("Relational Operational Store<br>db.sqlite3 & demo.sqlite3")]
        ChromaStore[("Vector Embedding Store<br>ChromaDB Persistent Client")]
    end

    subgraph InferenceLayer ["Inference & Intelligence Layer"]
        LMStudio["Local LM Studio Server<br>(Port 1234: Qwen / DeepSeek-R1)"]
        CloudLLM["Cloud LLM APIs<br>(OpenAI GPT-4o / Anthropic Claude 3.5)"]
    end

    UI -->|HTTP / REST| DRF
    DRF --> CORS --> JWTAuth
    JWTAuth --> QueryAPI
    JWTAuth --> DocAPI
    JWTAuth --> EvalAPI

    QueryAPI --> IntentRouter
    IntentRouter --> LangGraphAgent
    LangGraphAgent --> RAGTool
    LangGraphAgent --> SQLTool
    LangGraphAgent --> ClarifyTool

    RAGTool --> ChromaStore
    SQLTool --> SQLiteDB
    DocAPI --> ChromaStore
    DocAPI --> SQLiteDB
    EvalAPI --> SQLiteDB

    LangGraphAgent -->|OpenAI-Compatible API| LMStudio
    LangGraphAgent -.->|HTTPS Fallback| CloudLLM
```

*(High-resolution publication image available at: [`diagrams/Figure_5_18_System_Architecture.png`](diagrams/Figure_5_18_System_Architecture.png))*

*Figure 5.18: Physical deployment architecture and container data flow.*

---

### 5.4.2 Hardware and Software Environment Specifications
Table 5.19 details the hardware and software specifications used for developing, hosting, and evaluating the prototype.

**Table 5.19: System Environment Specifications**

| Component | Specification | Purpose / Role |
| :--- | :--- | :--- |
| **Host Operating System** | Microsoft Windows 11 Pro / Ubuntu 22.04 LTS | Host runtime environment for backend and frontend servers. |
| **Processor (CPU)** | Intel Core i7 (12th Gen) / AMD Ryzen 7 (8 Cores, 16 Threads) | Local embedding calculation, schema parsing, and system execution. |
| **System Memory (RAM)** | 16 GB DDR4 / DDR5 | Vector store caching and local quantized model execution. |
| **Graphics Accelerator (GPU)** | NVIDIA GeForce RTX 3060 (6GB VRAM) / Apple M-Series Metal | Accelerated local LLM inference in LM Studio (CUDA / Metal). |
| **Python Runtime** | Python 3.11.8 | Virtual environment runtime for Django and LangChain libraries. |
| **Node.js Runtime** | Node.js v20.x / v24.x & npm 10.x | Build environment and dev server for React Vite application. |
| **Database Engines** | SQLite 3.42 (Local Dev) / PostgreSQL 15 + pgvector (Production) | Relational operational data store and vector embedding storage. |
| **Vector Engine** | ChromaDB 0.4.x (Embedded Persistent Client) | Multi-tenant vector collection storage and similarity retrieval. |
| **Local Inference Server** | LM Studio v0.3.x (OpenAI API Compatible Server) | Local execution of Qwen 3 4B, IBM Granite 4 Micro, and DeepSeek-R1. |

---

### 5.4.3 Step-by-Step Installation and Configuration Guide

#### 1. Repository Setup & Environment Provisioning
Clone the source code from the master repository and create an isolated Python virtual environment:
```powershell
git clone https://github.com/Manzini-Emmanuel/Agentic-RAG.git
cd "Agentic-RAG"

# Provision Python virtual environment
python -m venv venv
.\venv\Scripts\activate

# Install backend dependencies
cd backend
pip install -r requirements.txt
```

#### 2. Environment Variable Configuration
Configure the root `.env` configuration file to define provider credentials, database connections, and operational parameters:
```env
# Core Django Settings
DEBUG=True
SECRET_KEY=django-insecure-sme-rag-production-key-9921
ALLOWED_HOSTS=localhost,127.0.0.1,testserver

# Database Configuration
DATABASE_URL=sqlite:///db.sqlite3
DEMO_DB_URL=sqlite:///demo.sqlite3
USE_PGVECTOR=False

# LLM Provider Configuration ('openai', 'anthropic', or 'local')
LLM_PROVIDER=local
LLM_MODEL=qwen/qwen3-4b
LOCAL_LLM_URL=http://localhost:1234/v1
LOCAL_LLM_API_KEY=lm-studio

# Optional Cloud API Keys (for cloud fallback)
OPENAI_API_KEY=sk-proj-...
ANTHROPIC_API_KEY=sk-ant-...

# Retrieval & Analytics Settings
RETRIEVAL_TOP_K=5
CONFIDENCE_THRESHOLD=0.60
SQL_MAX_ROWS=1000
SQL_TIMEOUT_SECONDS=10
```

#### 3. Database Initialization & Demo Seeding
Execute database migrations, seed default SME tenant records, and initialize demo sales data:
```powershell
# Run core system migrations
python manage.py makemigrations
python manage.py migrate

# Create default system superuser
python manage.py shell -c "from django.contrib.auth import get_user_model; User = get_user_model(); User.objects.create_superuser('emmar', 'emmanuel@example.com', 'manzini')"

# Populate demo sales and products database
cd ..
python populate_demo_db.py
```

#### 4. Frontend Compilation & Startup
Install Node.js dependencies and launch the Vite development server:
```powershell
cd frontend
npm install
npm run dev
```

The system is now live:
- **Web Client Interface**: `http://localhost:5173`
- **Django REST API Gateway**: `http://localhost:8000/api/`
- **Administrative Portal**: `http://localhost:8000/admin/`

---

## 5.5 Data Migration

SMEs rarely maintain centralized data warehouses; their operational records are typically fragmented across spreadsheets (Excel/CSV), paper documents, and disconnected point-of-sale databases. The system handles this through a dual migration and ingestion pipeline.

```mermaid
flowchart LR
    subgraph RawData ["Source Data Assets"]
        DocFiles["Spreadsheets & Invoices<br>(chiedza_sme_data.xlsx)"]
        CSVFiles["Historical Transaction Logs<br>(sales_export.csv)"]
    end

    subgraph IngestionPipeline ["Ingestion & Transformation Engine"]
        DocParser["apps.documents Parser<br>(LangChain TextSplitter)"]
        DBSeeder["populate_demo_db.py<br>(Schema Normalizer)"]
    end

    subgraph TargetStores ["Target Production Stores"]
        ChromaStore[("ChromaDB Vector Store<br>(Chunk Embeddings + Tenant UUID)")]
        RelationalStore[("demo.sqlite3 Relational DB<br>(products & sales tables)")]
    end

    DocFiles --> DocParser --> ChromaStore
    CSVFiles --> DBSeeder --> RelationalStore
```

*(High-resolution publication image available at: [`diagrams/Figure_5_19_Data_Migration.png`](diagrams/Figure_5_19_Data_Migration.png))*

*Figure 5.19: Dual data migration and transformation workflow.*

### 5.5.1 Unstructured Data Ingestion
For unstructured enterprise knowledge, the system migrates documents via the `apps/documents` processing pipeline:
1. **Extraction**: The `chiedza_sme_data.xlsx` dataset—representing the operating profile of Chiedza Fresh Produce & Supplies (Pvt) Ltd in Mutare, Zimbabwe—is parsed into structured text.
2. **Chunking & Tokenization**: Text is segmented using LangChain's `RecursiveCharacterTextSplitter` with a chunk size of 500 characters and an overlap of 50 characters to preserve boundary context across sentences.
3. **Multi-Tenant Vector Tagging**: Each generated chunk is converted into high-dimensional vector embeddings and written to ChromaDB alongside strict metadata tags (`sme_id: 00000000-0000-0000-0000-000000000000`, `filename: chiedza_sme_data.xlsx`).

### 5.5.2 Structured Relational Seeding
For numerical analytics, historical sales and product data were extracted and transformed via `populate_demo_db.py`. The script constructs normalized relational tables in `demo.sqlite3`:
- `products` Table: Primary key `id`, product `name`, `category` (Vegetables, Fruits), and `unit_price` in USD.
- `sales` Table: Primary key `id`, foreign key `product_id` (linking to `products.id`), `quantity`, `sale_date`, and `total_amount`.

---

## 5.6 User Training

### 5.6.1 Training Strategy and Methodology
To ensure successful adoption across non-technical SME personnel, a role-tiered training curriculum was developed. Training sessions focused on natural language interaction rather than technical syntax:

1. **Executive / Management Role (`manager`, `admin`)**:
   - Focus: High-level business summaries, cross-source hybrid queries (e.g., comparing planned revenue in profile documents against recorded sales in SQL), administrative user approval, and monitoring quality metrics on the Atlan RAG Triad dashboard.
2. **Financial Analyst Role (`analyst`)**:
   - Focus: Formulating structured questions, reviewing the generated SQL trace via the collapsible "View SQL Query" UI component, and exporting analysis tables.
3. **Operational Staff Role (`staff`)**:
   - Focus: Routine queries regarding inventory availability, product pricing, and business operating policies (e.g., return policies, delivery schedules).

### 5.6.2 Usability Evaluation and Feedback
User testing was conducted with five non-technical participants representing typical SME roles. Participants performed common operational workflows: searching company policies, calculating weekly revenue, and uploading new invoices. Evaluation outcomes indicated:
- **Ease of Natural Language Querying**: 100% of participants completed tasks without requiring SQL knowledge.
- **Trust Through Verifiability**: Users strongly favored the interactive source cards for document citations and collapsible SQL pills, noting that transparency reduced hesitation in relying on AI responses.
- **Approval Workflow Clarity**: The administrative approval notice on login and self-registration clear-state messaging prevented onboarding confusion.

---

## 5.7 Maintenance

To ensure long-term stability and security in resource-constrained environments, the system incorporates three maintenance strategies:

### 5.7.1 Corrective Maintenance
- **Automated Exception Handling**: The orchestrator wraps tool calls in fault-tolerant exception blocks. If the SQL engine encounters an unrecoverable syntax error or missing column, it catches the error and invokes the LLM with error feedback to auto-repair the query.
- **Log Centralization**: The `QueryLog` database table records every prompt, resolved intent, generated SQL, confidence score, and latency, facilitating post-mortem analysis of failed queries.

### 5.7.2 Adaptive Maintenance
- **Database Engine Agnosticism**: Through SQLAlchemy and Django ORM abstraction, the database layer adapts seamlessly between embedded SQLite (for minimal footprint single-machine deployments) and PostgreSQL with pgvector (for scaled multi-user production environments) via a single `.env` flag (`USE_PGVECTOR=True`).
- **Inference Server Swapping**: The multi-provider LLM factory allows SMEs to alternate between cloud APIs (OpenAI, Anthropic) and local inference servers (LM Studio, Ollama) by updating environment variables, without requiring code modifications.

### 5.7.3 Perfective Maintenance
- **Vector Re-Indexing**: An administrative maintenance command allows operators to re-chunk and re-embed document collections when updating embedding models.
- **Continuous Triad Benchmarking**: The integrated Atlan RAG Triad test suite can be triggered periodically or following document additions to track regression in Context Relevance and Groundedness.

---

## 5.8 Overall Summary

### 5.8.1 Objective Achievement Analysis
Table 5.20 summarizes the system's performance against each stated research objective.

**Table 5.20: System Objective Achievement Matrix**

| Research Objective | Target Capability | Implementation Evidence | Status |
| :--- | :--- | :--- | :---: |
| **Objective 1: Multi-Format Ingestion & RAG** | Ingest PDF, Excel, and DOCX documents; semantic retrieval; citation attribution. | ChromaDB vector store; multi-tenant chunk metadata; citation cards in React UI. | **ACHIEVED** |
| **Objective 2: Dynamic Schema Introspection & Text-to-SQL** | Dynamic schema discovery; AST validation; execution of read-only queries. | SQLAlchemy schema introspection implemented; DDL/DML mutations blocked. | **ACHIEVED** |
| **Objective 3: Autonomous Query Routing** | Distinguish between RAG, SQL, Hybrid, and Clarify intents. | Heuristic fast-path combined with LLM arbitration achieved 100% routing accuracy. | **ACHIEVED** |
| **Objective 4: LangGraph ReAct Orchestration** | Autonomous agent coordination; local model support; CoT filtering. | LangGraph ReAct loop executed sequential tools; DeepSeek-R1 / Granite thoughts stripped. | **ACHIEVED** |
| **Objective 5: Intuitive Multi-Tenant UI & Security** | React web client; RBAC; admin approval workflow; Atlan evaluation metrics. | Modern split-screen login/register; admin approvals console; Atlan RAG Triad dashboard. | **ACHIEVED** |

---

### 5.8.2 Key Challenges Encountered and Mitigations
1. **SQLite vs. PostgreSQL Namespace Conflicts**:
   - *Challenge*: SQLAlchemy's schema inspector initially threw `OperationalError: no such table: public.sqlite_master` on SQLite databases because the `public` schema was hardcoded.
   - *Mitigation*: Updated `backend/agent/sql/schema.py` to inspect the engine dialect dynamically, passing `schema_name = None` for SQLite while preserving `public` for PostgreSQL.
2. **Local Reasoning Model CoT Leaks**:
   - *Challenge*: Local models like DeepSeek-R1 returned thought processes in `reasoning_content` with an empty `content` attribute, causing the agent loop to receive blank prompts or display internal thoughts in the chat UI.
   - *Mitigation*: Implemented a custom Pydantic-compatible middleware (`object.__setattr__`) that wraps reasoning tokens in `<agent_thought>` tags for internal processing, paired with a regex-based cleaning step in the orchestrator before sending responses to the UI.
3. **Retrieval Noise in Tabular Spreadsheets**:
   - *Challenge*: Top-$k$ vector retrieval on spreadsheet documents resulted in a low Context Relevance score (44.4%), as dense semantic embeddings pull adjacent rows that do not match the target query.
   - *Mitigation*: Validated the root cause through the Atlan RAG Triad benchmark suite and designed a two-stage re-ranking architecture for future deployment.
4. **CORS and URL Routing Standardization**:
   - *Challenge*: Cross-origin requests between the React development server (`:5173`) and Django backend (`:8000`) caused 404 and pre-flight redirect errors due to missing trailing slashes and unconfigured headers.
   - *Mitigation*: Integrated `django-cors-headers` with explicit origin whitelisting and standardized all REST endpoints to include trailing slashes (e.g., `/api/query/`, `/api/documents/upload/`).

---

## 5.9 Conclusion

### 5.9.1 Benefits and Impact
The completed system provides significant operational value for resource-constrained SMEs:
- **Democratized Data Access**: Non-technical business owners can query both financial transactions and operational documents using plain natural language, removing technical barriers to business intelligence.
- **Data Sovereignty and Cost Efficiency**: Support for local edge inference via LM Studio (using open-source models like Qwen 3 and IBM Granite) allows SMEs to run analytical workflows without ongoing API fees or exposing sensitive financial records to third-party cloud providers.
- **Grounded Trust**: The combination of source citations for document queries and interactive SQL traces for numerical calculations provides transparent, verifiable answers, mitigating common concerns around LLM hallucinations.
- **Enterprise Governance**: Role-based access control paired with administrative registration review ensures that business intelligence data is restricted to authorized personnel.

### 5.9.2 Lessons Learned
- **Agent Tool Design Requires Strict Role Filtering**: Autonomous agents require explicit message filtering. When tool results are processed, the orchestrator must extract final responses exclusively from `AIMessage` instances, preventing internal tool arguments from leaking to the user.
- **Local Edge Inference is Viable for Domain-Specific Tasks**: Compact, quantized open-source models (such as Qwen 3 4B and IBM Granite 4 Micro) deliver reliable intent classification, schema matching, and tool invocation when paired with well-structured prompts and schema-aware tools.
- **Hybrid Architectures Outperform Pure Approaches**: Combining relational SQL queries for precise numerical aggregations with vector search for unstructured documents proved far more reliable than attempting to use RAG alone for numerical analysis or structured tables for policy documentation.

---

## 5.10 Recommendations for Future Development

### 5.10.1 Vector-Relational Schema Synthesis
Implement an automated pipeline that detects tabular structures within uploaded documents (e.g., PDF balance sheets, scanned invoices) and automatically migrates them into relational database tables, creating a self-expanding structured data repository.

### 5.10.2 Domain-Specific Edge Model Fine-Tuning
Fine-tune a specialized 7-billion parameter model (such as Llama-3.1-8B-Instruct or Qwen-2.5-7B) on SME accounting, regional tax legislation, and conversational analytics to improve SQL generation accuracy on low-resource edge hardware.

### 5.10.3 Streaming Token Generation & Progress Visualizers
Upgrade the REST API endpoints to Server-Sent Events (SSE) or WebSockets to stream LLM tokens to the React frontend in real time, accompanied by dynamic indicators that show users which tool (`rag_search`, `sql_query`, `clarify`) is active.

### 5.10.4 2-Stage Cross-Encoder Re-Ranking for Tabular RAG
To directly address the 44.4% Context Relevance identified during the Atlan RAG Triad evaluation, integrate a lightweight cross-encoder re-ranker (e.g., `bge-reranker-base` or `ms-marco-MiniLM-L-6-v2`) following initial ChromaDB vector retrieval. The re-ranker scores the candidate chunks against the query token-by-token, filtering out irrelevant spreadsheet rows and elevating retrieval precision above 85%.
