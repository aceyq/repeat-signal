"""Which months are complete for each city, given when the pipeline pulled the data."""

import pandas as pd

# The committed table comes from one pull on 2026-07-05 covering the two years before it
# (docs/PIPELINE.md). Update both dates when the pipeline is re-run.
PULL_DATE = pd.Timestamp("2026-07-05")
WINDOW_START = pd.Timestamp("2024-07-05")


def complete_months(table: pd.DataFrame) -> dict[str, tuple[pd.Timestamp, pd.Timestamp]]:
    """First and last full month per city. The first and pull months are partial."""
    first_full = (WINDOW_START + pd.offsets.MonthBegin(1)).normalize()
    last_possible = PULL_DATE.replace(day=1) - pd.offsets.MonthBegin(1)
    last_seen = table.groupby("city")["year_month"].max()
    return {city: (first_full, min(last, last_possible)) for city, last in last_seen.items()}
