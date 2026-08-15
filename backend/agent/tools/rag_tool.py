from django.conf import settings
from langchain_core.tools import BaseTool
from pydantic import BaseModel, Field
from agent.rag.retriever import get_hybrid_retriever

class RagInput(BaseModel):
    query: str = Field(description="The natural language query to search documents for.")
    sme_id: str = Field(description="The uuid of the SME context to filter documents by.")

class RagSearchTool(BaseTool):
    name: str = "rag_search"
    description: str = "Use this tool to search unstructured business documents like PDF policies, invoices, or manual reports that belong to the SME."
    args_schema: type[BaseModel] = RagInput

    def _run(self, query: str, sme_id: str) -> str:
        try:
            # Retrieve documents using the hybrid (dense + sparse BM25) retriever
            retriever = get_hybrid_retriever(sme_id)
            results = retriever.invoke(query)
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

