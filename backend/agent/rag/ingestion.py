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
            page_text = page.get_text().strip()
            if page_text:
                # Normal text-layer PDF page
                text += page_text + "\n"
            else:
                # Scanned/image page — attempt PyMuPDF OCR
                try:
                    tp = page.get_textpage_ocr(language='eng', full=False)
                    ocr_text = page.get_text(textpage=tp).strip()
                    if ocr_text:
                        text += ocr_text + "\n"
                    else:
                        text += f"[Scanned page {page.number + 1}: no readable text detected]\n"
                except Exception:
                    # OCR unavailable — insert placeholder so chunk is never empty
                    text += f"[Scanned page {page.number + 1}: text layer absent, OCR unavailable]\n"
        return text
    
    elif ext == '.docx':
        doc = docx.Document(io.BytesIO(file_bytes))
        return "\n".join([para.text for para in doc.paragraphs])
        
    elif ext == '.txt':
        return file_bytes.decode('utf-8', errors='ignore')
        
    elif ext == '.csv':
        df = pd.read_csv(io.BytesIO(file_bytes))
        return df.to_csv(index=False)
        
    elif ext in ('.xlsx', '.xls'):
        df = pd.read_excel(io.BytesIO(file_bytes))
        return df.to_csv(index=False)
        
    elif ext in ('.png', '.jpg', '.jpeg', '.webp', '.bmp', '.tiff', '.tif'):
        # Process image / picture files via PyMuPDF + OCR
        try:
            clean_fmt = ext.lstrip('.').lower()
            if clean_fmt == 'jpg':
                clean_fmt = 'jpeg'
            img_doc = fitz.open(stream=file_bytes, filetype=clean_fmt)
            pdf_bytes = img_doc.convert_to_pdf()
            pdf_doc = fitz.open(stream=pdf_bytes, filetype="pdf")
            extracted = ""
            for page in pdf_doc:
                try:
                    tp = page.get_textpage_ocr(language='eng')
                    page_text = page.get_text(textpage=tp)
                    if page_text:
                        extracted += page_text + "\n"
                except Exception as ocr_err:
                    pass
            extracted = extracted.strip()
            if not extracted:
                extracted = f"Image document: {filename} (Picture ingested; no text detected in visual contents)."
            return extracted
        except Exception as img_err:
            return f"Image document: {filename}."

    else:
        raise ValueError(f"Unsupported file extension: {ext}. Only documents and pictures are supported.")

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
    
    # 3. Guard against empty chunks (e.g. fully blank or empty files)
    if not chunks:
        raise ValueError(
            "No text content could be extracted from this document. "
            "The file may be empty, fully image-based, or password-protected. "
            "Try a different file or convert it to a searchable PDF first."
        )

    # 4. Vector Store initialization
    embeddings = get_embeddings_model()
    vectorstore = Chroma(
        persist_directory=str(settings.CHROMA_PERSIST_DIR),
        embedding_function=embeddings,
        collection_name="sme_documents"
    )

    # 5. Upsert — Chroma add_documents() returns the list of generated chunk IDs.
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

