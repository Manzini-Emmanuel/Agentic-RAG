import re
import sqlite3
from pathlib import Path

import pandas as pd
from django.core.management.base import BaseCommand, CommandError

from agent.sql.schema import business_db_path, NoBusinessDataError
from apps.core.models import SME


def to_table_name(raw: str) -> str:
    """Make a safe SQL table name from a file or sheet name."""
    name = re.sub(r'[^0-9a-zA-Z_]+', '_', raw).strip('_').lower()
    if not name:
        name = 'data'
    if name[0].isdigit():
        name = f't_{name}'
    return name


def to_column_name(raw) -> str:
    name = re.sub(r'[^0-9a-zA-Z_]+', '_', str(raw)).strip('_').lower()
    return name or 'column'


class Command(BaseCommand):
    help = (
        "Load CSV or XLSX files into one business's own SQL database, so the agent "
        "can answer numeric questions about that business only. Each CSV becomes a "
        "table named after the file; each XLSX sheet becomes a table named after the sheet."
    )

    def add_arguments(self, parser):
        parser.add_argument('business', help="Business name or id (see /admin/businesses).")
        parser.add_argument('files', nargs='+', help="One or more .csv or .xlsx files.")
        parser.add_argument(
            '--replace', action='store_true',
            help="Replace tables that already exist (default: stop with an error).",
        )

    def handle(self, *args, **options):
        sme = self._find_business(options['business'])
        try:
            db_path = business_db_path(sme.id)
        except NoBusinessDataError as e:
            raise CommandError(str(e))
        db_path.parent.mkdir(parents=True, exist_ok=True)

        frames = []  # (table_name, DataFrame)
        for file_arg in options['files']:
            path = Path(file_arg)
            if not path.is_file():
                raise CommandError(f"File not found: {path}")
            suffix = path.suffix.lower()
            if suffix == '.csv':
                frames.append((to_table_name(path.stem), pd.read_csv(path)))
            elif suffix == '.xlsx':
                for sheet, df in pd.read_excel(path, sheet_name=None).items():
                    frames.append((to_table_name(sheet), df))
            else:
                raise CommandError(f"Unsupported file type '{suffix}'. Use .csv or .xlsx.")

        seen = set()
        for table, df in frames:
            if table in seen:
                raise CommandError(
                    f"Two inputs would both become the table '{table}'. Rename a file or sheet."
                )
            seen.add(table)
            if df.empty:
                raise CommandError(f"'{table}' has no rows.")

        conn = sqlite3.connect(db_path)
        try:
            existing = {r[0] for r in conn.execute("SELECT name FROM sqlite_master WHERE type='table'")}
            clashes = sorted(seen & existing)
            if clashes and not options['replace']:
                raise CommandError(
                    f"Table(s) already exist for {sme.name}: {', '.join(clashes)}. "
                    "Use --replace to overwrite them."
                )
            for table, df in frames:
                df.columns = [to_column_name(c) for c in df.columns]
                df.to_sql(table, conn, if_exists='replace', index=False)
                self.stdout.write(f"  {table}: {len(df)} rows, columns: {', '.join(df.columns)}")
            conn.commit()
        finally:
            conn.close()

        self.stdout.write(self.style.SUCCESS(
            f"Loaded {len(frames)} table(s) for {sme.name} into {db_path.name}."
        ))

    def _find_business(self, ident: str) -> SME:
        by_id = None
        try:
            by_id = SME.objects.filter(id=ident).first()
        except Exception:
            by_id = None
        if by_id:
            return by_id
        matches = list(SME.objects.filter(name__iexact=ident))
        if len(matches) == 1:
            return matches[0]
        if not matches:
            raise CommandError(f"No business matches '{ident}'.")
        raise CommandError(f"More than one business is named '{ident}'. Use its id instead.")
