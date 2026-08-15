import logging
from sqlalchemy import create_engine, inspect
from django.conf import settings

logger = logging.getLogger(__name__)

# Use the DEMO_DB_URL setting directly
_engine = None
_cached_schema = None

def get_engine():
    global _engine
    if not _engine:
        _engine = create_engine(settings.DEMO_DB_URL)
    return _engine

def introspect_schema(force_refresh=False):
    """
    Introspects the connected PostgreSQL schema and returns a summarized markdown representation.
    Extracts tables, columns, and foreign key relationships.
    Caches the schema in memory to avoid redundant database calls.
    """
    global _cached_schema
    if _cached_schema and not force_refresh:
        return _cached_schema

    engine = get_engine()
    inspector = inspect(engine)
    
    schema_text = []
    
    # SQLite does not use schema names like "public"
    is_sqlite = engine.url.drivername == 'sqlite'
    schema_name = None if is_sqlite else "public"
    
    try:
        tables = inspector.get_table_names(schema=schema_name)
    except Exception as e:
        logger.error(f"Failed to introspect schema: {e}")
        return "Schema unavailable."

    for table in tables:

        schema_text.append(f"Table: {table}")
        
        # Columns
        columns = inspector.get_columns(table, schema=schema_name)
        col_list = []
        for col in columns:
            col_list.append(f"{col['name']} ({str(col['type'])})")
        
        schema_text.append(f"Columns: {', '.join(col_list)}")
        
        # Foreign Keys
        fks = inspector.get_foreign_keys(table, schema=schema_name)
        for fk in fks:
            source_col = fk['constrained_columns'][0] # usually single
            target_table = fk['referred_table']
            target_col = fk['referred_columns'][0]
            schema_text.append(f"Foreign Key: {source_col} -> {target_table}.{target_col}")
            
        schema_text.append("") # padding
        
    _cached_schema = "\n".join(schema_text)
    return _cached_schema

