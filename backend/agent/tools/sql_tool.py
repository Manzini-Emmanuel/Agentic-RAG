from langchain_core.tools import BaseTool
from pydantic import BaseModel, Field
from agent.sql.generator import generate_sql
from agent.sql.schema import NoBusinessDataError
from agent.sql.validator import validate_sql_safety, SQLValidationError
from agent.sql.executor import execute_query

class SqlInput(BaseModel):
    query: str = Field(description="The natural language query relating to structured business metrics like sales, inventory, accounting.")

class SqlQueryTool(BaseTool):
    name: str = "sql_query"
    description: str = "Use this tool to find aggregated numbers, relational data, and metrics by querying the structured SQL database."
    args_schema: type[BaseModel] = SqlInput
    # Set by the server when the agent is built. It is deliberately not part of
    # args_schema, so the model (and therefore the user) cannot choose a business.
    sme_id: str = ""

    def _run(self, query: str) -> str:
        try:
            # 1. Generate SQL from natural language
            raw_sql = generate_sql(query, self.sme_id)

            # 2. Validate SQL for safety (SELECT only)
            safe_sql = validate_sql_safety(raw_sql)

            # 3. Execute
            result = execute_query(safe_sql, self.sme_id)

            if result['error']:
                return f"Database Error: {result['error']}"

            if not result['data']:
                return f"Query executed successfully but returned 0 rows. (SQL: {safe_sql})"

            # 4. Format outputs for orchestrator prompt
            # Max string length limit just in case
            output_str = f"Raw SQL executed: {safe_sql}\n\nResult JSON:\n{result['data']}"
            return output_str[:4000] # truncate to avoid blowing up context window

        except NoBusinessDataError as e:
            return (
                f"{e} Tell the user that numeric questions cannot be answered from a database "
                "for this business yet, and offer to search their uploaded documents instead."
            )
        except SQLValidationError as ve:
            return f"Validation Error: {ve}"
        except Exception as e:
            return f"An unexpected error occurred during SQL generation/execution: {e}"

    def _arun(self, query: str):
        raise NotImplementedError("sql_query does not support async yet")
