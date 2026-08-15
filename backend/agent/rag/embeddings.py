from langchain_huggingface import HuggingFaceEmbeddings
from django.conf import settings

_embeddings_model = None

def get_embeddings_model():
    """
    Returns a cached singleton instance of the HuggingFaceEmbeddings model.
    This prevents re-initializing the model (which loads PyTorch weights from disk onto CPU)
    on every single user query and document upload.
    """
    global _embeddings_model
    if _embeddings_model is None:
        _embeddings_model = HuggingFaceEmbeddings(
            model_name=settings.EMBEDDING_MODEL,
            model_kwargs={'device': settings.EMBEDDING_DEVICE}
        )
    return _embeddings_model
