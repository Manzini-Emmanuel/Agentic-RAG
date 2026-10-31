import logging
import uuid
from pathlib import Path

from sqlalchemy import create_engine, inspect
from django.conf import settings

logger = logging.getLogger(__name__)


class NoBusinessDataError(Exception):
    """Raised when a business has no structured (SQL) data configured."""


# One engine and one cached schema per business, so businesses never share either.
_engines = {}
_cached_schemas = {}


def business_db_path(sme_id) -> Path:
    """Where a business's own SQLite file lives. Raises on a malformed id."""
    try:
        clean_id = str(uuid.UUID(str(sme_id)))
    except (ValueError, AttributeError, TypeError):
        raise NoBusinessDataError("Invalid business identifier.")
    return Path(settings.BUSINESS_DB_DIR) / f"{clean_id}.sqlite3"


def resolve_db_url(sme_id) -> str:
    """
    Return the database URL holding this business's structured data.

    A business uses its own file in BUSINESS_DB_DIR. Only the business named in
    DEMO_DB_SME_ID may fall back to DEMO_DB_URL. Anyone else raises
    NoBusinessDataError, so one business can never query another's data.
    """
    path = business_db_path(sme_id)
    if path.is_file():
        return f"sqlite:///{path.as_posix()}"
    if str(uuid.UUID(str(sme_id))) == str(uuid.UUID(settings.DEMO_DB_SME_ID)):
        return settings.DEMO_DB_URL
    raise NoBusinessDataError(
        "No structured data has been set up for this business yet."
    )


def has_business_data(sme_id) -> bool:
    try:
        resolve_db_url(sme_id)
        return True
    except NoBusinessDataError:
        return False


def get_engine(sme_id):
    url = resolve_db_url(sme_id)
    engine = _engines.get(url)
    if engine is None:
        engine = create_engine(url)
        _engines[url] = engine
    return engine


def _db_version(engine) -> str:
    """File modification time for SQLite databases, so a reload refreshes the cached schema."""
    if engine.url.drivername == 'sqlite' and engine.url.database:
        try:
            return str(Path(engine.url.database).stat().st_mtime_ns)
        except OSError:
            return ''
    return ''


def introspect_schema(sme_id, force_refresh=False):
    """
    Introspects the business's database and returns a summarized text representation.
    Extracts tables, columns, and foreign key relationships.
    Caches the schema in memory per database to avoid redundant calls.
    """
    engine = get_engine(sme_id)
    cache_key = f"{engine.url}|{_db_version(engine)}"
    if cache_key in _cached_schemas and not force_refresh:
        return _cached_schemas[cache_key]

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

    schema = "\n".join(schema_text)
    _cached_schemas[cache_key] = schema
    return schema
