# Changelog — Autonomous Business Intelligence Agent for SMEs

This file logs all optimizations, features, fixes, and changes made to the codebase. It serves as a persistent record of the project's development progress.

---

## [1.2.0] — 2026-06-04
### Added
- **Hybrid Retrieval Pipeline:** Implemented `get_hybrid_retriever(sme_id)` in [retriever.py](file:///c:/Users/Emmanuel/Documents/4.1/Dissertation/SME%20RAG/backend/agent/rag/retriever.py) combining dense Chroma vector retriever with in-memory BM25 sparse keyword retriever.
- **Dynamic Multi-Tenant BM25 Index:** The BM25 retriever index is constructed dynamically on-the-fly from the current SME tenant's documents, guaranteeing 100% tenant data isolation.
- **Dependency:** Installed `rank-bm25` and updated `requirements.txt`.

### Changed / Optimized
- **RAG Search Tool Integration:** Refactored [rag_tool.py](file:///c:/Users/Emmanuel/Documents/4.1/Dissertation/SME%20RAG/backend/agent/tools/rag_tool.py) to use the new hybrid retriever.

---

## [1.1.0] — 2026-06-04

### Added
- **Document Deletion API:** Fully implemented the single document delete endpoint (`DELETE /api/documents/<uuid:pk>/`) in [views.py](file:///c:/Users/Emmanuel/Documents/4.1/Dissertation/SME%20RAG/backend/apps/documents/views.py) and mapped in [urls.py](file:///c:/Users/Emmanuel/Documents/4.1/Dissertation/SME%20RAG/backend/apps/documents/urls.py).
- **Chroma Vector Cleanup:** Added `delete_document_vectors` in [ingestion.py](file:///c:/Users/Emmanuel/Documents/4.1/Dissertation/SME%20RAG/backend/agent/rag/ingestion.py) to purge document chunks from ChromaDB upon deletion, preventing orphaned vectors.
- **Embedded Caching Singleton Utility:** Created [embeddings.py](file:///c:/Users/Emmanuel/Documents/4.1/Dissertation/SME%20RAG/backend/agent/rag/embeddings.py) to hold a singleton instance of the HuggingFace embeddings model.

### Changed / Optimized
- **Query Pipeline Output Capture:** Modified `process_query` in [orchestrator.py](file:///c:/Users/Emmanuel/Documents/4.1/Dissertation/SME%20RAG/backend/agent/orchestrator.py) to parse the agent's message trace. It now correctly returns the actual generated SQL string (`sql_generated`) and RAG source filenames (`sources`) instead of hardcoded `None` values.
- **Embeddings Performance Optimization:** Refactored [ingestion.py](file:///c:/Users/Emmanuel/Documents/4.1/Dissertation/SME%20RAG/backend/agent/rag/ingestion.py) and [rag_tool.py](file:///c:/Users/Emmanuel/Documents/4.1/Dissertation/SME%20RAG/backend/agent/tools/rag_tool.py) to use the new cached embeddings singleton, eliminating multiple-second load latency on every request.
- **Database Schema Caching:** Refactored PostgreSQL introspection in [schema.py](file:///c:/Users/Emmanuel/Documents/4.1/Dissertation/SME%20RAG/backend/agent/sql/schema.py) to cache the database schema in memory, preventing multiple schema metadata queries on every single user request.

---

## [1.0.0] — Initial Prototype Setup
- Multi-tenant orchestrator architecture via LangGraph ReAct loop.
- Basic Text-to-SQL generation pipeline using `sqlglot` AST validation.
- Naive RAG retrieval using Chroma vector store.
- Initial Django REST API endpoints for query, upload, session logs, and SQLite database setup.
