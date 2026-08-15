import os
import io
import fitz  # PyMuPDF
import docx
import pandas as pd
from django.conf import settings
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_community.vectorstores import Chroma
from .embeddings import get_embeddings_model

def extract_text_from_file(file_obj, filename):
    """
    Extracts text from PDF, DOCX, TXT, CSV, or XLSX.
    file_obj is a Django UploadedFile.
    """
    ext = os.path.splitext(filename)[1].lower()
    file_bytes = file_obj.read()
    
    if ext == '.pdf':
        doc = fitz.open(stream=file_bytes, filetype="pdf")
        text = ""
        for page in doc:
            text += page.get_text() + "\n"
        return text
    
    elif ext == '.docx':
        doc = docx.Document(io.BytesIO(file_bytes))
        return "\n".join([para.text for para in doc.paragraphs])
        
    elif ext == '.txt':
        return file_bytes.decode('utf-8', errors='ignore')
        
    elif ext == '.csv':
        df = pd.read_csv(io.BytesIO(file_bytes))
        return df.to_csv(index=False)
        
    elif ext == '.xlsx':
        df = pd.read_excel(io.BytesIO(file_bytes))
        return df.to_csv(index=False)
        
    else:
        raise ValueError(f"Unsupported file extension: {ext}")

def ingest_document(file_obj, document_instance):
    """
    Extracts text, chunks it, and ingests into Chroma vector store.
    Returns the list of chunk IDs that were added to the vector store.
    """
    # 1. Text extraction
    raw_text = extract_text_from_file(file_obj, document_instance.filename)
    
    # 2. Text chunking
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=settings.CHUNK_SIZE,
        chunk_overlap=settings.CHUNK_OVERLAP
    )
    chunks = splitter.create_documents(
        [raw_text], 
        metadatas=[{
            'sme_id': str(document_instance.sme.id),
            'document_id': str(document_instance.id),
            'filename': document_instance.filename,
            'doc_type': document_instance.doc_type,
        }]
    )
    
    # 3. Vector Store initialization
    embeddings = get_embeddings_model()
    vectorstore = Chroma(
        persist_directory=str(settings.CHROMA_PERSIST_DIR),
        embedding_function=embeddings,
        collection_name="sme_documents"
    )
    
    # 4. Upsert (add_documents automatically generates UUIDs by default, but we can capture them)
    # Chroma add() returns a list of IDs.
    vector_ids = vectorstore.add_documents(documents=chunks)
    
    return vector_ids

def delete_document_vectors(vector_ids):
    """
    Deletes the specified vector IDs from Chroma to clean up vector store.
    """
    if not vector_ids:
        return
    embeddings = get_embeddings_model()
    vectorstore = Chroma(
        persist_directory=str(settings.CHROMA_PERSIST_DIR),
        embedding_function=embeddings,
        collection_name="sme_documents"
    )
    try:
        vectorstore.delete(ids=vector_ids)
    except Exception as e:
        raise RuntimeError(f"Failed to delete vectors from Chroma: {e}")

