"""Loads the raw files into an in-memory DuckDB database and runs sql/*.sql in order."""

from pathlib import Path

import duckdb

ROOT = Path(__file__).resolve().parent.parent
SQL = ROOT / "sql"
RAW = ROOT / "data" / "raw"

# First and last day with complete data. Each city's file ends in a thin tail: Chicago's
# last date holds 15 reports against a usual 600, so it is dropped. San Francisco keeps
# one row per offense code and its final days are still filling in, so it stops at June.
WINDOWS = {
    "chicago": ("2024-07-05", "2026-06-26"),
    "nyc": ("2024-07-05", "2026-03-31"),
    "sf": ("2024-07-05", "2026-06-30"),
}


def build(sources: dict[str, str] | None = None) -> duckdb.DuckDBPyConnection:
    """`sources` maps raw_chicago/raw_nyc/raw_sf to parquet paths; tests pass their own."""
    con = duckdb.connect()
    sources = sources or {f"raw_{c}": str(RAW / f"{c}_incidents.parquet") for c in WINDOWS}
    for name, path in sources.items():
        con.execute(f"create view {name} as select * from read_parquet('{path}')")
    con.execute(f"create table kinds as select * from read_csv('{SQL / '00_kinds.csv'}', header = true)")
    con.execute("create table windows (city text, first_day date, last_day date)")
    con.executemany("insert into windows values (?, ?, ?)", [(c, a, b) for c, (a, b) in WINDOWS.items()])
    for script in sorted(SQL.glob("0[1-9]_*.sql")):
        con.execute(script.read_text())
    return con
