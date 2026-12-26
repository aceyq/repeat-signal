"""
One-off correction for the committed aggregate table.

San Francisco's "Missing Person" label was mapped to "kidnapping". It is the only
San Francisco label that maps there, so every San Francisco "kidnapping" row in the
aggregates is a missing-person report. This moves those rows to
"other_administrative" and re-sums them. Re-running the full pipeline gives the same
result, because category_mapping.py has the same fix. Safe to run more than once.
"""

import pandas as pd

from config import MONTHLY_AGGREGATES_FILE


def correct(df: pd.DataFrame) -> pd.DataFrame:
    columns = list(df.columns)
    wrong = (df["city"] == "sf") & (df["category"] == "kidnapping")
    if not wrong.any():
        return df
    fixed = df.copy()
    fixed.loc[wrong, "category"] = "other_administrative"
    is_sf_other = (fixed["city"] == "sf") & (fixed["category"] == "other_administrative")
    keys = ["city", "year_month", "category", "neighborhood_id", "neighborhood_name"]
    merged = (
        fixed[is_sf_other]
        .groupby(keys, dropna=False, as_index=False)["incident_count"]
        .sum()
    )
    merged["chicago_domestic_flag_count"] = pd.array([pd.NA] * len(merged), dtype="Int64")
    out = pd.concat([fixed[~is_sf_other], merged[columns]], ignore_index=True)
    return out.sort_values(["city", "year_month", "category", "neighborhood_id"], ignore_index=True)


if __name__ == "__main__":
    before = pd.read_parquet(MONTHLY_AGGREGATES_FILE)
    after = correct(before)
    assert before["incident_count"].sum() == after["incident_count"].sum(), "total must not change"
    after.to_parquet(MONTHLY_AGGREGATES_FILE, index=False)
    print(f"{len(before):,} -> {len(after):,} rows, total still {after['incident_count'].sum():,}")
