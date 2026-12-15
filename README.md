# Autonomous Business Intelligence Agent for SMEs

An autonomous AI-powered Business Intelligence (BI) platform for Small and Medium Enterprises (SMEs) combining **Agentic Retrieval-Augmented Generation (RAG)** and **Text-to-SQL** behind a multi-tenant Django REST API and React frontend.

> **Final Year Dissertation** — Manicaland State University of Applied Sciences  
> **Author:** Emmanuel Manzini

---

## Overview

SMEs often lack access to affordable BI tools and dedicated data analysts. This system lets non-technical users query both **unstructured business documents** (invoices, reports, policies, spreadsheets) and **structured business databases** (sales, inventory, payroll) using plain natural language.

### Key Capabilities

- **Agentic Orchestrator (`backend/agent/orchestrator.py`):** A LangGraph ReAct agent (`create_react_agent`) that classifies user intent (`rag`, `sql`, `hybrid`, `clarify`), selects and chains tools (`rag_search`, `sql_query`, `clarify`), synthesizes answers, and computes grounded confidence scores.
- **Hybrid Multi-Tenant RAG (`backend/agent/rag/`):**
  - Supports **PDF** (PyMuPDF), **DOCX**, **TXT**, **CSV**, and **XLSX** ingestion.
  - Recursive chunking (`CHUNK_SIZE=512`, `CHUNK_OVERLAP=64`) with cached HuggingFace embeddings (`all-MiniLM-L6-v2` singleton).
  - Hybrid retrieval combining **ChromaDB** dense vector search with an on-the-fly per-tenant **BM25** (`rank-bm25`) sparse retriever, enforcing strict `sme_id` data isolation.
- **Safe Text-to-SQL (`backend/agent/sql/`):**
  - Introspects and caches database schema metadata.
  - Validates LLM-generated SQL using `sqlglot` AST parsing to enforce `SELECT`-only queries (blocking DDL/DML) with configurable row limits (`SQL_MAX_ROWS=1000`) and timeouts (`SQL_TIMEOUT_SECONDS=10`).
- **Multi-Tenant Web Application (`frontend/` & `backend/apps/`):**
  - JWT-authenticated chat interface with session history, markdown rendering, source citations, and dark/light theme support.
  - Admin Dashboard (`/admin/*`) for system metrics, document management & ingestion, SME business management, user administration, and audit logs.
- **Evaluation Suite:** Built-in scripts for dissertation test cases (`backend/run_dissertation_tests.py`) and RAG evaluation (`backend/run_rag_evals.py`), plus admin evaluation triggers.

---

## Architecture

```
React Frontend (Vite + Tailwind CSS)
        │  REST (JWT)
        ▼
Django REST Framework API (/api/*)
        │
        ▼
LangGraph ReAct Orchestrator
  ├── Intent Classifier (rag | sql | hybrid | clarify)
  ├── rag_search  ──► Hybrid Retriever (ChromaDB + BM25) ──► Uploaded Docs
  ├── sql_query   ──► Schema Introspector + sqlglot Guard ──► Business DB
  └── clarify     ──► Disambiguation Prompt
```

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Backend** | Python, Django 6, Django REST Framework, SimpleJWT |
| **Agent & AI** | LangChain, LangGraph, OpenAI / Anthropic / Local LLM (`http://localhost:1234/v1`), HuggingFace (`all-MiniLM-L6-v2`) |
| **RAG & Vector Store** | ChromaDB, `rank-bm25`, PyMuPDF, `python-docx`, `openpyxl` |
| **Text-to-SQL** | `sqlglot`, Pandas, SQLite (dev/demo) / PostgreSQL + `pgvector` (prod) |
| **Frontend** | React 19, Vite, Tailwind CSS v4, React Router, Axios, Recharts, Lucide Icons |
| **Containerization** | Docker, Docker Compose (`ankane/pgvector:latest`) |

---

## Project Structure

```
SME RAG/
├── backend/
│   ├── agent/                  # Orchestrator, intent classifier, RAG, SQL, tools, evals
│   ├── apps/
│   │   ├── accounts/           # JWT auth, registration, password reset, user admin
│   │   ├── chat/               # Chat sessions & message history
│   │   ├── core/               # SME tenants, audit logs, metrics, eval endpoints
│   │   ├── documents/          # Document upload, listing, download, deletion
│   │   └── query/              # Agent query execution & query logs
│   ├── config/                 # Django settings & root URL routing
│   ├── manage.py
│   ├── requirements.txt
│   ├── run_dissertation_tests.py
│   └── run_rag_evals.py
├── frontend/
│   ├── src/
│   │   ├── api/                # Axios client
│   │   ├── components/         # Chat UI, document upload, admin layout, UI primitives
│   │   ├── context/            # AuthContext & ThemeContext
│   │   └── pages/              # ChatApp, auth pages, Admin pages
│   └── package.json
├── populate_demo_db.py         # Populates demo SME SQLite business database
├── docker-compose.yml          # PostgreSQL (pgvector), Django backend, Vite frontend
├── start.bat                   # Windows quick-start script (backend + frontend)
├── .env.example                # Environment variable template
├── system_spec.md              # Detailed system specification
└── changelog.md                # Development changelog
```

---

## Getting Started

### 1. Environment Variables

Copy `.env.example` to `.env` in the project root and configure your keys and providers:

```env
SECRET_KEY=paste-your-secret-key-here
DEBUG=True
ALLOWED_HOSTS=localhost,127.0.0.1

# Databases (SQLite by default; switch to PostgreSQL in production)
DATABASE_URL=sqlite:///db.sqlite3
DEMO_DB_URL=sqlite:///demo.sqlite3

# LLM Configuration (openai | anthropic | local)
OPENAI_API_KEY=your-api-key-here
LLM_PROVIDER=openai
LLM_MODEL=gpt-4o-mini
LOCAL_LLM_URL=http://localhost:1234/v1

# Embeddings & Vector Store
EMBEDDING_MODEL=all-MiniLM-L6-v2
EMBEDDING_DEVICE=cpu
CHROMA_PERSIST_DIR=./chroma_db
USE_PGVECTOR=False
```

### 2. Local Setup (Manual)

**Backend:**
```bash
python -m venv venv
# Windows:
venv\Scripts\activate
# macOS/Linux:
# source venv/bin/activate

pip install -r backend/requirements.txt
cd backend
python manage.py migrate
python manage.py runserver
```

**Demo Business Database (Optional):**
```bash
python populate_demo_db.py
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```

On Windows, once the virtual environment and Node dependencies are installed, you can launch both servers together using:
```bash
start.bat
```

- **Frontend:** `http://localhost:5173`
- **Backend API:** `http://localhost:8000/api/`

### 3. Running with Docker Compose

```bash
docker-compose up --build
```

This starts:
- `db`: PostgreSQL with `pgvector` (`5432`)
- `backend`: Django development server (`8000`)
- `frontend`: Vite dev server (`5173`)

---

## API Endpoints

| Prefix | Endpoints | Description |
|---|---|---|
| `/api/auth/` | `login/`, `register/`, `refresh/`, `me/`, `forgot-password/`, `verify-reset-token/`, `reset-password/`, `admin/users/` | JWT authentication & user management |
| `/api/chat/` | `sessions/` | Chat session CRUD |
| `/api/` | `upload/`, `documents/`, `documents/all/`, `documents/<uuid:pk>/`, `documents/<uuid:pk>/file/` | Document ingestion, retrieval & deletion |
| `/api/` | `query/`, `history/` | Natural language BI queries & history |
| `/api/core/` | `audit-logs/`, `metrics/`, `smes/`, `evals/run/`, `evals/latest/` | Admin metrics, audit logs, tenants & evals |

---

## Evaluation & Testing

Run the dissertation test suite and RAG evaluations from the `backend/` directory:

```bash
cd backend
python run_dissertation_tests.py
python run_rag_evals.py
```

---

## Documentation

- [system_spec.md](system_spec.md) — Full architecture, data models, and pipeline specifications.
- [changelog.md](changelog.md) — Version history and implemented optimizations.
