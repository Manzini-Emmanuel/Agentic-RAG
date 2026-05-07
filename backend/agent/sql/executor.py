import logging
import pandas as pd
from sqlalchemy import text
from django.conf import settings
from .schema import get_engine

logger = logging.getLogger(__name__)

class SQLExecutionError(Exception):
    pass

def execute_query(query_str: str) -> dict:
    """
    Executes a SELECT query safely against the DEMO_DB.
    Enforces server-side query timeout and a row limit via Pandas.
    Returns standard {'columns': [], 'data': [], 'error': None}
    """
    engine = get_engine()
    timeout = settings.SQL_TIMEOUT_SECONDS * 1000  # psycopg2 handles statement_timeout in ms usually
    max_rows = settings.SQL_MAX_ROWS
    
    # We will enforce postgres statement_timeout purely for this connection.
    try:
        with engine.connect() as conn:
            # Set timeout locally for this transaction scope
            conn.execute(text(f"SET LOCAL statement_timeout = {timeout};"))
            
            # Wrap query to enforce hard limit conceptually just in case
            # But pd.read_sql handles fetching limits elegantly too.
            result_df = pd.read_sql(text(query_str), conn)
            
            # Explicit cutoff in memory if it exceeded somehow
            if len(result_df) > max_rows:
                result_df = result_df.head(max_rows)
            
            return {
                "columns": result_df.columns.tolist(),
                "data": result_df.to_dict(orient='records'),
                "error": None
            }
            
    except Exception as e:
        logger.error(f"Execution Error: {str(e)}")
        return {
            "columns": [],
            "data": [],
            "error": f"Failed to execute query. Database returned: {str(e)}"
        }
