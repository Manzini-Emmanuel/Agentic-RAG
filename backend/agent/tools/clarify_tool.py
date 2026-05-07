from langchain_core.tools import BaseTool
from pydantic import BaseModel, Field

class ClarifyInput(BaseModel):
    reasoning: str = Field(description="The reason why clarification is needed, to be displayed directly to the SME user.")

class ClarifyTool(BaseTool):
    name: str = "clarify"
    description: str = "Use this tool to ask the user to clarify their intent if the question cannot be answered effectively using the sql_query or rag_search tools."
    args_schema: type[BaseModel] = ClarifyInput

    def _run(self, reasoning: str) -> str:
        # Returning this string effectively tells the agent to stop and surface this to the user.
        return f"CLARIFICATION_REQUIRED: {reasoning}"

    def _arun(self, reasoning: str):
        raise NotImplementedError("clarify does not support async yet")
