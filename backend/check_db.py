import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')

import django
django.setup()

from django.conf import settings
from langchain_community.vectorstores import Chroma
from agent.rag.embeddings import get_embeddings_model
from apps.core.models import SME
from apps.documents.models import Document

# Check what SMEs exist
print("=== SMEs in Database ===")
for sme in SME.objects.all():
    print(f"  ID: {sme.id}, Name: {sme.name}")

# Check what documents exist
print("\n=== Documents in Database ===")
for doc in Document.objects.all():
    print(f"  ID: {doc.id}, SME: {doc.sme_id}, Filename: {doc.filename}, Type: {doc.doc_type}, Vectors: {doc.vector_ids}")

# Check Chroma vector store
print(f"\n=== Chroma Vector Store ===")
print(f"Persist dir: {settings.CHROMA_PERSIST_DIR}")
print(f"Dir exists: {os.path.exists(settings.CHROMA_PERSIST_DIR)}")

try:
    embeddings = get_embeddings_model()
    vectorstore = Chroma(
        persist_directory=str(settings.CHROMA_PERSIST_DIR),
        embedding_function=embeddings,
        collection_name="sme_documents"
    )
    collection = vectorstore._collection
    print(f"Collection count: {collection.count()}")
    
    # Sample some documents
    if collection.count() > 0:
        sample = collection.peek(5)
        print(f"\nSample document metadatas: {sample['metadatas']}")
        for i, doc in enumerate(sample['documents'][:3]):
            print(f"\nDoc {i} preview (first 200 chars): {doc[:200]}")
except Exception as e:
    print(f"Error accessing Chroma: {e}")

# Check the SQL schema introspection
print("\n=== SQL Schema Introspection ===")
from agent.sql.schema import introspect_schema
from django.conf import settings
schema = introspect_schema(settings.DEMO_DB_SME_ID)
print(schema)
