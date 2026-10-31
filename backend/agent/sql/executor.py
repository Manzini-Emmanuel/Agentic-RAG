import logging
import pandas as pd
from sqlalchemy import text
from django.conf import settings
from .schema import get_engine

logger = logging.getLogger(__name__)

class SQLExecutionError(Exception):
    pass

def execute_query(query_str: str, sme_id: str) -> dict:
    """
    Executes a SELECT query safely against the given business's own database.
    Raises NoBusinessDataError if that business has no structured data.
    Enforces server-side query timeout (Postgres only) and a row limit via Pandas.
    Returns standard {'columns': [], 'data': [], 'error': None}
    """
    engine = get_engine(sme_id)
    max_rows = settings.SQL_MAX_ROWS
    is_postgres = engine.url.drivername.startswith('postgresql')

    try:
        with engine.connect() as conn:
            # SET LOCAL statement_timeout is a PostgreSQL-only command.
            # SQLite does not support it, so we skip it for SQLite connections.
            if is_postgres:
                timeout_ms = settings.SQL_TIMEOUT_SECONDS * 1000
                conn.execute(text(f"SET LOCAL statement_timeout = {timeout_ms};"))

            result_df = pd.read_sql(text(query_str), conn)

            # Enforce row limit in memory as a safety net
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
