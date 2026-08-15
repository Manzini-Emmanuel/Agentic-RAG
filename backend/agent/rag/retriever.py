from django.conf import settings
from langchain_community.vectorstores import Chroma
from langchain_community.retrievers import BM25Retriever
from langchain_classic.retrievers import EnsembleRetriever
from langchain_core.documents import Document as LC_Document
from .embeddings import get_embeddings_model


def get_hybrid_retriever(sme_id: str):
    """
    Assembles a hybrid retriever (Dense Chroma + Sparse BM25) scoped for the given sme_id.
    Ensures multi-tenant security by pre-filtering dense search and dynamically building
    the BM25 index on-the-fly from only the current SME's document chunks.
    """
    embeddings = get_embeddings_model()
    vectorstore = Chroma(
        persist_directory=str(settings.CHROMA_PERSIST_DIR),
        embedding_function=embeddings,
        collection_name="sme_documents"
    )
    
    # 1. Base Dense Vector Retriever
    chroma_retriever = vectorstore.as_retriever(
        search_kwargs={
            'filter': {'sme_id': sme_id},
            'k': settings.RETRIEVAL_TOP_K
        }
    )
    
    # 2. Get all documents for this tenant to build the local BM25 index
    try:
        raw_data = vectorstore.get(where={'sme_id': sme_id})
    except Exception:
        raw_data = None
        
    if not raw_data or not raw_data.get('documents'):
        # Fallback to standard dense search if there's no corpus or an error occurs
        return chroma_retriever
        
    # Reconstruct document chunks for the BM25 retriever
    docs = []
    for i in range(len(raw_data['ids'])):
        docs.append(LC_Document(
            page_content=raw_data['documents'][i],
            metadata=raw_data['metadatas'][i]
        ))
        
    # 3. Base Sparse BM25 Retriever
    bm25_retriever = BM25Retriever.from_documents(docs)
    bm25_retriever.k = settings.RETRIEVAL_TOP_K
    
    # 4. Combine retrievers using EnsembleRetriever (50% vector search, 50% keyword search)
    ensemble_retriever = EnsembleRetriever(
        retrievers=[chroma_retriever, bm25_retriever],
        weights=[0.5, 0.5]
    )
    return ensemble_retriever
