# System Specification: Autonomous Business Intelligence Agent for SMEs
## Using Agentic RAG and Text-to-SQL

**Project:** Final Year Dissertation — Manicaland State University of Applied Sciences  
**Author:** Emmanuel Manzini  
**Stack:** Python · Django REST Framework · React · PostgreSQL · LangChain / LlamaIndex  
**Version:** 1.0.0

---

## 1. Project Overview

### 1.1 Problem Statement
Small and Medium Enterprises (SMEs) in Zimbabwe lack affordable access to business intelligence tools. Existing BI platforms require dedicated data analysts, structured databases, and high licensing costs — barriers that effectively exclude SMEs from data-driven decision-making.

### 1.2 Proposed Solution
An autonomous AI agent that allows SME operators to query their business data in plain natural language. The system uses:
- **Agentic RAG (Retrieval-Augmented Generation)** to answer questions from unstructured documents (invoices, reports, policy docs)
- **Text-to-SQL** to query structured business databases (sales, inventory, payroll)
- An **orchestrator agent** that decides which tool to invoke, or combines both

### 1.3 Target Users
- SME owners and managers with no technical background
- Business analysts working inside SMEs
- Potential integration: WhatsApp-based interface (SMEPulse extension)

### 1.4 Research Questions
1. How effectively can an Agentic RAG architecture answer heterogeneous SME business queries?
2. How accurate is LLM-generated SQL against real-world SME schema?
3. What is the optimal orchestration strategy for routing between RAG and SQL pipelines?

---

## 2. System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        CLIENT LAYER                             │
│         React Frontend  ·  WhatsApp Webhook (future)            │
└──────────────────────────────┬──────────────────────────────────┘
                               │ REST / WebSocket
┌──────────────────────────────▼──────────────────────────────────┐
│                     DJANGO REST FRAMEWORK API                   │
│   /api/query   /api/upload   /api/schema   /api/history         │
└──────┬──────────────────────────────────────────────────────────┘
       │
┌──────▼──────────────────────────────────────────────────────────┐
│                      ORCHESTRATOR AGENT                         │
│   - Intent classifier (RAG / SQL / Hybrid)                      │
│   - Tool selector                                               │
│   - Response synthesizer                                        │
│   - Memory manager (short-term conversation context)            │
└──────┬────────────────────────────┬───────────────────────────  ┘
       │                            │
┌──────▼──────────┐      ┌──────────▼──────────────────────────── ┐
│   RAG PIPELINE  │      │         TEXT-TO-SQL PIPELINE            │
│                 │      │                                          │
│ - Doc ingestion │      │ - Schema introspection                   │
│ - Chunking      │      │ - NL → SQL generation (LLM)             │
│ - Embedding     │      │ - SQL validation & safety check          │
│ - Vector store  │      │ - Query execution                        │
│ - Retriever     │      │ - Result formatting                      │
│ - Generator     │      │                                          │
└──────┬──────────┘      └──────────┬───────────────────────────── ┘
       │                            │
┌──────▼──────────┐      ┌──────────▼───────────────┐
│  VECTOR STORE   │      │   POSTGRESQL DATABASE     │
│  (ChromaDB /    │      │   (SME business schema)   │
│   pgvector)     │      │                           │
└─────────────────┘      └───────────────────────────┘
```

### 2.1 Architecture Pattern
The system follows a **multi-tool agentic architecture** where the orchestrator agent operates in a ReAct (Reasoning + Acting) loop:

```
Thought → Action (tool call) → Observation → Thought → Final Answer
```

This is distinct from naive RAG because the agent can:
- Decompose multi-hop questions
- Retry with a different tool if the first fails
- Combine results from both RAG and SQL in a single response

---

## 3. Core Components

### 3.1 Orchestrator Agent

| Property | Detail |
|---|---|
| Framework | LangChain AgentExecutor or custom ReAct loop |
| LLM | Claude 3 Haiku (production) / GPT-3.5-turbo (fallback) |
| Tools | `rag_search`, `sql_query`, `hybrid_query`, `clarify` |
| Memory | `ConversationBufferWindowMemory` (last 5 turns) |
| Input | User natural language query + session context |
| Output | Structured JSON response with answer, sources, confidence |

**Intent Classification Logic**
```
IF query mentions document names, reports, policies → RAG
IF query mentions numbers, dates, comparisons, aggregations → SQL
IF query requires both (e.g. "compare our Q1 target from the plan vs actual sales") → Hybrid
IF ambiguous → Clarify tool
```

### 3.2 RAG Pipeline

#### 3.2.1 Document Ingestion
- Supported formats: PDF, DOCX, TXT, CSV (as text), XLSX summaries
- Ingestion API endpoint: `POST /api/upload`
- Processing steps:
  1. File validation and virus scan (clamd or simple extension check)
  2. Text extraction (PyMuPDF for PDF, python-docx for DOCX)
  3. Metadata extraction (filename, upload date, SME ID, document type)
  4. Chunking (RecursiveCharacterTextSplitter, chunk size 512, overlap 64)
  5. Embedding (OpenAI `text-embedding-ada-002` or local `all-MiniLM-L6-v2`)
  6. Upsert to vector store with metadata

#### 3.2.2 Retrieval
- Strategy: **Hybrid retrieval** (dense + sparse BM25) with MMR re-ranking
- Top-k: 5 chunks per query
- Metadata filtering: filter by `sme_id` to enforce data isolation
- Fallback: if confidence < threshold, escalate to clarify tool

#### 3.2.3 Generation
- Prompt: system context + retrieved chunks + user query
- Response format: answer + source references (filename, page, chunk)

### 3.3 Text-to-SQL Pipeline

#### 3.3.1 Schema Introspection
- On startup: introspect connected PostgreSQL schema
- Store table names, column names, types, relationships as schema context
- Schema context injected into SQL generation prompt

#### 3.3.2 SQL Generation
```
Prompt Template:
  You are a SQL expert for a small business database.
  Schema: {schema_context}
  Rules: SELECT only. No DROP, DELETE, UPDATE, INSERT, or DDL.
  Question: {user_query}
  Return only valid PostgreSQL SQL.
```

#### 3.3.3 SQL Safety & Validation
- Whitelist: only `SELECT` statements permitted
- AST parsing with `sqlglot` to detect disallowed keywords
- Query timeout: 10 seconds maximum
- Row limit: 1000 rows maximum per query

#### 3.3.4 Result Formatting
- Tabular results → Pandas DataFrame → JSON
- Aggregations → formatted natural language summary by LLM
- Errors → descriptive fallback message with suggested rephrasing

### 3.4 Response Synthesizer
Responsible for turning raw tool output into a final user-facing response:
- Merges RAG answer + SQL result if hybrid
- Adds confidence score (0–1)
- Formats citations for RAG sources
- Adds a follow-up suggestion ("You might also want to ask...")

---

## 4. Data Models

### 4.1 Django Models

```python
# SME tenant (multi-tenancy)
class SME(models.Model):
    id = UUIDField(primary_key=True)
    name = CharField(max_length=255)
    created_at = DateTimeField(auto_now_add=True)

# Uploaded document
class Document(models.Model):
    id = UUIDField(primary_key=True)
    sme = ForeignKey(SME, on_delete=CASCADE)
    filename = CharField(max_length=255)
    doc_type = CharField(choices=['invoice','report','policy','other'])
    vector_ids = JSONField()  # chunk IDs in vector store
    uploaded_at = DateTimeField(auto_now_add=True)

# Query history
class QueryLog(models.Model):
    id = UUIDField(primary_key=True)
    sme = ForeignKey(SME, on_delete=CASCADE)
    user_query = TextField()
    intent = CharField(choices=['rag','sql','hybrid','clarify'])
    agent_response = TextField()
    sql_generated = TextField(null=True, blank=True)
    sources = JSONField(null=True)
    confidence = FloatField(null=True)
    latency_ms = IntegerField()
    created_at = DateTimeField(auto_now_add=True)

# Conversation session
class Session(models.Model):
    id = UUIDField(primary_key=True)
    sme = ForeignKey(SME, on_delete=CASCADE)
    messages = JSONField(default=list)  # [{role, content}]
    created_at = DateTimeField(auto_now_add=True)
    updated_at = DateTimeField(auto_now=True)
```

### 4.2 SME Demo Business Schema (PostgreSQL)
Used for Text-to-SQL evaluation and demos:

```sql
-- Core business tables for demo SME
CREATE TABLE sales (
    id SERIAL PRIMARY KEY,
    product_id INTEGER REFERENCES products(id),
    customer_id INTEGER REFERENCES customers(id),
    quantity INTEGER,
    unit_price DECIMAL(10,2),
    total_amount DECIMAL(10,2),
    sale_date DATE,
    payment_method VARCHAR(50)
);

CREATE TABLE products (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255),
    category VARCHAR(100),
    cost_price DECIMAL(10,2),
    selling_price DECIMAL(10,2),
    stock_quantity INTEGER
);

CREATE TABLE expenses (
    id SERIAL PRIMARY KEY,
    category VARCHAR(100),
    description TEXT,
    amount DECIMAL(10,2),
    expense_date DATE
);

CREATE TABLE customers (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255),
    phone VARCHAR(20),
    email VARCHAR(255),
    location VARCHAR(255),
    registered_at DATE
);
```

---

## 5. API Specification

### 5.1 Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/query` | Submit a natural language query |
| POST | `/api/upload` | Upload a document for RAG ingestion |
| GET | `/api/documents` | List uploaded documents for an SME |
| DELETE | `/api/documents/{id}` | Remove a document and its vectors |
| GET | `/api/history` | Get query history for a session |
| GET | `/api/schema` | Get the connected DB schema summary |
| POST | `/api/session` | Create a new conversation session |

### 5.2 Query Request/Response

**Request:**
```json
{
  "query": "What were my total sales in March 2024?",
  "session_id": "uuid",
  "sme_id": "uuid"
}
```

**Response:**
```json
{
  "answer": "Your total sales in March 2024 were $14,320 across 87 transactions.",
  "intent": "sql",
  "sql_generated": "SELECT SUM(total_amount), COUNT(*) FROM sales WHERE sale_date BETWEEN '2024-03-01' AND '2024-03-31';",
  "sources": null,
  "confidence": 0.94,
  "latency_ms": 1240,
  "follow_up": "Would you like to see a breakdown by product category?"
}
```

---

## 6. Project Framework & Build Plan

### 6.1 Repository Structure

```
bi-agent/
├── backend/
│   ├── manage.py
│   ├── config/
│   │   ├── settings/
│   │   │   ├── base.py
│   │   │   ├── dev.py
│   │   │   └── prod.py
│   │   ├── urls.py
│   │   └── wsgi.py
│   ├── apps/
│   │   ├── core/              # SME, Session, QueryLog models
│   │   ├── documents/         # Upload, ingestion, vector management
│   │   └── query/             # Query endpoint, orchestrator entrypoint
│   ├── agent/
│   │   ├── orchestrator.py    # ReAct agent loop
│   │   ├── intent.py          # Intent classifier
│   │   ├── tools/
│   │   │   ├── rag_tool.py
│   │   │   ├── sql_tool.py
│   │   │   └── clarify_tool.py
│   │   ├── rag/
│   │   │   ├── ingestion.py
│   │   │   ├── retriever.py
│   │   │   └── generator.py
│   │   └── sql/
│   │       ├── schema.py
│   │       ├── generator.py
│   │       ├── validator.py
│   │       └── executor.py
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── ChatWindow.jsx
│   │   │   ├── MessageBubble.jsx
│   │   │   ├── DocumentUpload.jsx
│   │   │   ├── SchemaViewer.jsx
│   │   │   └── QueryHistory.jsx
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx
│   │   │   └── Settings.jsx
│   │   ├── hooks/
│   │   │   └── useQuery.js
│   │   ├── api/
│   │   │   └── client.js
│   │   └── App.jsx
│   ├── package.json
│   └── Dockerfile
├── docker-compose.yml
├── .env.example
└── README.md
```

### 6.2 Technology Stack

| Layer | Technology | Justification |
|---|---|---|
| Backend API | Django REST Framework | Existing proficiency, rapid model-view-serializer pattern |
| Agent Framework | LangChain | Tools, memory, ReAct loop built-in |
| LLM | Claude 3 Haiku / GPT-3.5 | Cost-effective for SME context |
| Embeddings | `all-MiniLM-L6-v2` (local) | Free, good quality, no API cost |
| Vector Store | ChromaDB (dev) / pgvector (prod) | Simple local dev, scalable prod |
| Relational DB | PostgreSQL | Both app DB and demo SME DB |
| SQL Validator | sqlglot | Pure Python, dialect-aware AST parsing |
| PDF Parsing | PyMuPDF (fitz) | Fast, accurate |
| Frontend | React + JSX | Existing proficiency |
| Styling | Tailwind CSS | Rapid UI |
| Containerization | Docker + Docker Compose | Reproducible dev environment |

### 6.3 Build Phases

#### Phase 1 — Foundation (Week 1–2)
- [ ] Django project setup with multi-tenancy (SME model)
- [ ] PostgreSQL connection (app DB + demo business DB)
- [ ] Document upload endpoint with text extraction
- [ ] Basic ChromaDB integration (embed + store)
- [ ] Environment configuration (`.env`, settings split)

#### Phase 2 — RAG Pipeline (Week 3–4)
- [ ] Chunking and embedding pipeline (`ingestion.py`)
- [ ] Hybrid retriever (dense + BM25)
- [ ] RAG generation with source citations
- [ ] `rag_tool.py` wrapped for agent use
- [ ] Unit tests for retrieval accuracy

#### Phase 3 — Text-to-SQL Pipeline (Week 5–6)
- [ ] Schema introspection module
- [ ] SQL generation prompt engineering
- [ ] SQL validation with sqlglot
- [ ] Query executor with timeout + row limit
- [ ] `sql_tool.py` wrapped for agent use
- [ ] SQL accuracy evaluation against demo schema

#### Phase 4 — Orchestrator Agent (Week 7–8)
- [ ] Intent classifier (rule-based + LLM fallback)
- [ ] ReAct agent loop with tool routing
- [ ] Conversation memory integration
- [ ] Hybrid query synthesizer
- [ ] Response formatter with confidence scores

#### Phase 5 — API & Frontend (Week 9–10)
- [ ] All REST endpoints with serializers
- [ ] React chat UI (ChatWindow, MessageBubble)
- [ ] Document upload UI
- [ ] Query history and schema viewer
- [ ] WebSocket support for streaming responses (optional)

#### Phase 6 — Evaluation & Dissertation Write-up (Week 11–12)
- [ ] RAG evaluation: Precision@k, Recall@k, RAGAS metrics
- [ ] SQL evaluation: Execution Accuracy, Valid SQL Rate
- [ ] End-to-end latency benchmarks
- [ ] User acceptance testing with simulated SME queries
- [ ] Dissertation chapter integration

---

## 7. Evaluation Framework

### 7.1 RAG Metrics (using RAGAS)
| Metric | Target |
|---|---|
| Faithfulness | > 0.80 |
| Answer Relevancy | > 0.75 |
| Context Recall | > 0.70 |
| Context Precision | > 0.75 |

### 7.2 Text-to-SQL Metrics
| Metric | Definition | Target |
|---|---|---|
| Valid SQL Rate | % queries producing syntactically valid SQL | > 90% |
| Execution Accuracy | % queries returning correct result | > 75% |
| Safety Pass Rate | % queries blocked from non-SELECT operations | 100% |

### 7.3 System Metrics
| Metric | Target |
|---|---|
| Average response latency | < 5 seconds |
| Uptime (during evaluation period) | > 99% |
| Successful intent classification | > 85% |

---

## 8. Security Considerations

- **SQL Injection Prevention:** AST-level validation; parameterized execution only
- **Data Isolation:** All vector queries and DB queries scoped by `sme_id`
- **API Authentication:** JWT tokens per session
- **Document Privacy:** Documents never shared across SME tenants
- **LLM Prompt Injection:** System prompt hardening + input sanitization
- **Rate Limiting:** 60 requests/minute per SME session

---

## 9. Environment Variables

```env
# Django
SECRET_KEY=
DEBUG=True
ALLOWED_HOSTS=localhost,127.0.0.1

# App Database
DATABASE_URL=postgresql://user:pass@localhost:5432/bi_agent_db

# Demo SME Business Database
DEMO_DB_URL=postgresql://user:pass@localhost:5432/sme_demo_db

# LLM
OPENAI_API_KEY=          # or ANTHROPIC_API_KEY
LLM_PROVIDER=anthropic   # openai | anthropic
LLM_MODEL=claude-haiku-3

# Embeddings
EMBEDDING_MODEL=all-MiniLM-L6-v2
EMBEDDING_DEVICE=cpu

# Vector Store
CHROMA_PERSIST_DIR=./chroma_db
USE_PGVECTOR=False       # set True in production

# RAG Config
CHUNK_SIZE=512
CHUNK_OVERLAP=64
RETRIEVAL_TOP_K=5
CONFIDENCE_THRESHOLD=0.60

# SQL Config
SQL_MAX_ROWS=1000
SQL_TIMEOUT_SECONDS=10
```

---

## 10. Key Design Decisions & Dissertation Justifications

| Decision | Rationale |
|---|---|
| Agentic over naive RAG | SME queries are heterogeneous; a single pipeline cannot handle all query types. An agent provides routing flexibility and multi-hop reasoning. |
| Hybrid retrieval (dense + sparse) | Dense retrieval alone suffers on keyword-specific queries (product codes, names). BM25 complements it for exact matches. |
| Local embeddings | Reduces API cost for an SME-targeted solution; aligns with the affordability research angle. |
| PostgreSQL for both app and demo DB | Simplifies deployment; pgvector allows future vector store consolidation. |
| ReAct over CoT-only | ReAct enables tool use in the reasoning loop, which is required for dynamic SQL execution and document lookup. |
| Multi-tenancy from day one | Critical for a production SME platform; also demonstrates system design maturity in the dissertation. |

---

*Last Updated: May 2026 — Emmanuel Manzini, Final Year Dissertation*
