from django.conf import settings
from langchain_core.tools import BaseTool
from pydantic import BaseModel, Field
from agent.rag.retriever import get_hybrid_retriever

class RagInput(BaseModel):
    query: str = Field(description="The natural language query to search documents for.")

class RagSearchTool(BaseTool):
    name: str = "rag_search"
    description: str = "Use this tool to search unstructured business documents like PDF policies, invoices, or manual reports that belong to the SME."
    args_schema: type[BaseModel] = RagInput
    # Set by the server when the agent is built. It is deliberately not part of
    # args_schema, so the model (and therefore the user) cannot choose a business.
    sme_id: str = ""

    def _run(self, query: str) -> str:
        if not self.sme_id:
            return "No business is selected, so no documents can be searched."
        try:
            # Retrieve documents using the hybrid (dense + sparse BM25) retriever
            retriever = get_hybrid_retriever(self.sme_id)
            results = retriever.invoke(query)
        except Exception as e:
            return f"Failed to retrieve documents: {e}"

        if not results:
            return "No relevant documents found for this query within the business files."

        # Compile results with document ID citation support
        context = []
        for i, doc in enumerate(results):
            source = doc.metadata.get('filename', 'Unknown Source')
            doc_id = doc.metadata.get('document_id', '')
            context.append(f"--- Document {i+1} ({source}) [ID: {doc_id}] ---\n{doc.page_content}\n")

        return "\n".join(context)

    def _arun(self, query: str):
        raise NotImplementedError("rag_search does not support async yet")
