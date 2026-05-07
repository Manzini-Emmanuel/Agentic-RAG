from django.conf import settings
from langchain_community.vectorstores import Chroma
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_core.tools import BaseTool
from pydantic import BaseModel, Field

class RagInput(BaseModel):
    query: str = Field(description="The natural language query to search documents for.")
    sme_id: str = Field(description="The uuid of the SME context to filter documents by.")

class RagSearchTool(BaseTool):
    name: str = "rag_search"
    description: str = "Use this tool to search unstructured business documents like PDF policies, invoices, or manual reports that belong to the SME."
    args_schema: type[BaseModel] = RagInput

    def _run(self, query: str, sme_id: str) -> str:
        embeddings = HuggingFaceEmbeddings(
            model_name=settings.EMBEDDING_MODEL,
            model_kwargs={'device': settings.EMBEDDING_DEVICE}
        )
        
        vectorstore = Chroma(
            persist_directory=str(settings.CHROMA_PERSIST_DIR),
            embedding_function=embeddings,
            collection_name="sme_documents"
        )

        try:
            # We filter specifically by sme_id for data isolation
            results = vectorstore.similarity_search(
                query=query, 
                k=settings.RETRIEVAL_TOP_K,
                filter={'sme_id': sme_id}
            )
        except Exception as e:
            return f"Failed to retrieve documents: {e}"

        if not results:
            return "No relevant documents found for this query within the business files."

        # Compile results
        context = []
        for i, doc in enumerate(results):
            source = doc.metadata.get('filename', 'Unknown Source')
            context.append(f"--- Document {i+1} ({source}) ---\n{doc.page_content}\n")
            
        return "\n".join(context)

    def _arun(self, query: str, sme_id: str):
        raise NotImplementedError("rag_search does not support async yet")
