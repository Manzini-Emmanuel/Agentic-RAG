import os
import io
import logging
import fitz  # PyMuPDF
import docx
import pandas as pd
import pytesseract
from PIL import Image
from django.conf import settings
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_community.vectorstores import Chroma
from .embeddings import get_embeddings_model

logger = logging.getLogger(__name__)

# ── Tesseract binary path (Windows install location) ─────────────────────────
pytesseract.pytesseract.tesseract_cmd = r"C:\Program Files\Tesseract-OCR\tesseract.exe"


def _ocr_page_with_tesseract(page, dpi: int = 300) -> str:
    """
    Render a single PyMuPDF page to a high-resolution image and run
    Tesseract OCR on it.  Returns the extracted text string (may be empty).
    """
    # Render at requested DPI (matrix scales from 72 dpi baseline)
    zoom = dpi / 72
    mat = fitz.Matrix(zoom, zoom)
    pix = page.get_pixmap(matrix=mat, colorspace=fitz.csRGB)
    img_bytes = pix.tobytes("png")
    img = Image.open(io.BytesIO(img_bytes))
    text = pytesseract.image_to_string(img, lang="eng", config="--psm 6")
    return text.strip()


def extract_text_from_file(file_obj, filename: str) -> str:
    """
    Extracts text from PDF, DOCX, TXT, CSV, or XLSX.
    For scanned/image-based PDF pages, falls back to Tesseract OCR.
    For picture files (PNG, JPG, …), runs Tesseract directly on the image.
    file_obj is a Django UploadedFile.
    """
    ext = os.path.splitext(filename)[1].lower()
    file_bytes = file_obj.read()

    # ── PDF ───────────────────────────────────────────────────────────────────
    if ext == ".pdf":
        doc = fitz.open(stream=file_bytes, filetype="pdf")
        pages_text = []
        for page in doc:
            page_text = page.get_text().strip()
            if page_text:
                # Standard text-layer page — use embedded text directly.
                pages_text.append(page_text)
            else:
                # Scanned / image-only page — use Tesseract OCR.
                logger.info(
                    "Page %d of '%s' has no text layer — running Tesseract OCR.",
                    page.number + 1,
                    filename,
                )
                try:
                    ocr_text = _ocr_page_with_tesseract(page, dpi=300)
                    if ocr_text:
                        pages_text.append(ocr_text)
                    else:
                        pages_text.append(
                            f"[Page {page.number + 1}: scanned — no text detected by OCR]"
                        )
                except Exception as ocr_err:
                    logger.warning(
                        "Tesseract OCR failed on page %d of '%s': %s",
                        page.number + 1,
                        filename,
                        ocr_err,
                    )
                    pages_text.append(
                        f"[Page {page.number + 1}: scanned — OCR error: {ocr_err}]"
                    )
        return "\n".join(pages_text)

    # ── DOCX ─────────────────────────────────────────────────────────────────
    elif ext == ".docx":
        doc = docx.Document(io.BytesIO(file_bytes))
        return "\n".join([para.text for para in doc.paragraphs])

    # ── Plain text ────────────────────────────────────────────────────────────
    elif ext == ".txt":
        return file_bytes.decode("utf-8", errors="ignore")

    # ── CSV ───────────────────────────────────────────────────────────────────
    elif ext == ".csv":
        df = pd.read_csv(io.BytesIO(file_bytes))
        return df.to_csv(index=False)

    # ── Excel ─────────────────────────────────────────────────────────────────
    elif ext in (".xlsx", ".xls"):
        df = pd.read_excel(io.BytesIO(file_bytes))
        return df.to_csv(index=False)

    # ── Image files (PNG, JPG, …) — run Tesseract directly ───────────────────
    elif ext in (".png", ".jpg", ".jpeg", ".webp", ".bmp", ".tiff", ".tif"):
        try:
            img = Image.open(io.BytesIO(file_bytes)).convert("RGB")
            ocr_text = pytesseract.image_to_string(img, lang="eng", config="--psm 6").strip()
            if ocr_text:
                return ocr_text
            return (
                f"Image document: {filename} "
                "(picture ingested; no text detected by Tesseract OCR)."
            )
        except Exception as img_err:
            logger.warning("Tesseract failed on image '%s': %s", filename, img_err)
            return f"Image document: {filename}."

    else:
        raise ValueError(
            f"Unsupported file extension: {ext}. "
            "Only documents (.pdf, .docx, .doc, .txt, .csv, .xlsx, .xls) "
            "and pictures (.png, .jpg, .jpeg, .webp, .bmp, .tiff, .svg) are allowed."
        )


def ingest_document(file_obj, document_instance):
    """
    Extracts text, chunks it, and ingests into Chroma vector store.
    Returns the list of chunk IDs that were added to the vector store.
    """
    # 1. Text extraction (with Tesseract OCR fallback for scanned pages)
    raw_text = extract_text_from_file(file_obj, document_instance.filename)
    logger.info(
        "Extracted %d characters from '%s'.", len(raw_text), document_instance.filename
    )

    # 2. Text chunking
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=settings.CHUNK_SIZE,
        chunk_overlap=settings.CHUNK_OVERLAP,
    )
    chunks = splitter.create_documents(
        [raw_text],
        metadatas=[{
            "sme_id":      str(document_instance.sme.id),
            "document_id": str(document_instance.id),
            "filename":    document_instance.filename,
            "doc_type":    document_instance.doc_type,
        }],
    )

    # 3. Guard — never pass an empty list to ChromaDB
    if not chunks:
        raise ValueError(
            "No text content could be extracted from this document. "
            "The file may be completely blank, password-protected, or in an "
            "unreadable format. Try a different file."
        )

    logger.info(
        "Created %d chunk(s) from '%s'.", len(chunks), document_instance.filename
    )

    # 4. Vector Store
    embeddings = get_embeddings_model()
    vectorstore = Chroma(
        persist_directory=str(settings.CHROMA_PERSIST_DIR),
        embedding_function=embeddings,
        collection_name="sme_documents",
    )

    # 5. Upsert — returns list of generated chunk IDs
    vector_ids = vectorstore.add_documents(documents=chunks)
    logger.info(
        "Upserted %d vector(s) for '%s'.", len(vector_ids), document_instance.filename
    )
    return vector_ids


def delete_document_vectors(vector_ids):
    """
    Deletes the specified vector IDs from Chroma to clean up the vector store.
    """
    if not vector_ids:
        return
    embeddings = get_embeddings_model()
    vectorstore = Chroma(
        persist_directory=str(settings.CHROMA_PERSIST_DIR),
        embedding_function=embeddings,
        collection_name="sme_documents",
    )
    try:
        vectorstore.delete(ids=vector_ids)
    except Exception as e:
        raise RuntimeError(f"Failed to delete vectors from Chroma: {e}")
