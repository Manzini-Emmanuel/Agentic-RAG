import sqlglot
import sqlglot.expressions as exp

class SQLValidationError(Exception):
    pass

def validate_sql_safety(query_str: str) -> str:
    """
    Parses SQL string and checks standard safety protocols:
    1. Only allows SELECT queries
    2. Explicitly blocks INSERT, UPDATE, DELETE, DROP, ALTER, TRUNCATE, etc.
    """
    try:
        # Parse into AST for postgresql dialect
        parsed_statements = sqlglot.parse(query_str, read='postgres')
    except Exception as e:
        raise SQLValidationError(f"Could not parse SQL syntax. Ensure it's valid Postgres: {e}")
        
    for statement in parsed_statements:
        if not statement:
            continue
            
        # Check if the root node is a Select statement
        if not isinstance(statement, exp.Select):
            raise SQLValidationError("Only 'SELECT' queries are permitted. Modifying data is forbidden.")
            
        # Depth-first search through the query tree to ensure no malicious sub-expressions
        for node in statement.walk():
            # Sometimes CTEs or table expressions contain operations
            if isinstance(node, (exp.Delete, exp.Update, exp.Insert, exp.Drop, exp.Alter, exp.Command)):
                raise SQLValidationError("Blocked a DML/DDL operation within the query structure.")
                
            # Block Postgres functions that might execute commands like `dblink`, `pg_sleep`, `system`
            if isinstance(node, exp.Anonymous):
                func_name = node.name.lower()
                if func_name in ['pg_sleep', 'pg_read_file', 'dblink', 'system', 'exec']:
                    raise SQLValidationError(f"Blocked usage of unauthorized function: {func_name}")

    return query_str
