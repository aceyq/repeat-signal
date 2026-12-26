"""
Data checks for the aggregate table.

"pass" means the check held. "watch" means the number is real but a reader could be
misled by it, so the page has to say so. "fail" means something is broken, and
build_site_data.py refuses to write the site's data until it is fixed.
"""

from __future__ import annotations

import sys
from pathlib import Path

import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from category_mapping import CITY_CATEGORY_MAPS  # noqa: E402

from .checker import CITY_LABEL  # noqa: E402

EXPECTED_TOTAL = 1_652_117  # raw rows pulled, docs/PIPELINE.md
KEYS = ["city", "year_month", "category", "neighborhood_id", "neighborhood_name"]


def _label(category: str) -> str:
    return category.replace("_", " ")


def _check(name: str, status: str, value: str, detail: str) -> dict:
    return {"name": name, "status": status, "value": value, "detail": detail}


def run_checks(table: pd.DataFrame, complete: dict) -> list[dict]:
    checks = []
    counts = table["incident_count"]

    total = int(counts.sum())
    checks.append(_check(
        "Nothing lost in the pipeline", "pass" if total == EXPECTED_TOTAL else "fail", f"{total:,}",
        f"Monthly totals add back up to the {EXPECTED_TOTAL:,} records downloaded."))

    duplicates = int(table.duplicated(KEYS).sum())
    bad_counts = int((counts <= 0).sum())
    checks.append(_check(
        "No double counting", "pass" if duplicates == bad_counts == 0 else "fail", f"{duplicates} duplicates",
        "Each city, month, category, and neighborhood appears once, with a count above zero."))

    allowed = {v for mapping in CITY_CATEGORY_MAPS.values() for v in mapping.values()}
    unknown = set(table["category"]) - allowed
    checks.append(_check(
        "Known categories only", "fail" if unknown else "pass", f"{table['category'].nunique()} categories",
        "Every row uses the shared category list. The pipeline stops on a label it doesn't recognize."))

    sf_kidnapping = int(counts[(table["city"] == "sf") & (table["category"] == "kidnapping")].sum())
    checks.append(_check(
        "Missing people aren't kidnappings", "fail" if sf_kidnapping else "pass", f"{sf_kidnapping} mislabeled",
        "Guards against a labeling mistake this project made once and has since corrected."))

    matched = 1 - table[table["neighborhood_id"].isna()].groupby("city")["incident_count"].sum() / table.groupby("city")["incident_count"].sum()
    worst = matched.idxmin()
    checks.append(_check(
        "Placed on the map", "watch" if matched.min() < 0.98 else "pass", f"{100 * matched.min():.1f}% in {CITY_LABEL[worst]}",
        f"Lowest match rate of the three. The rest of {CITY_LABEL[worst]}'s reports came without a usable location."))

    last = {city: end for city, (_, end) in complete.items()}
    earliest = min(last, key=last.get)
    newest = max(last.values())
    gap = (newest.year - last[earliest].year) * 12 + newest.month - last[earliest].month
    checks.append(_check(
        "Same time period for every city", "watch" if gap else "pass", f"{gap} months short",
        f"{CITY_LABEL[earliest]}'s data ends in {last[earliest]:%B %Y}; the others run to {newest:%B %Y}. "
        "Compare shares, not totals."))

    share = table.pivot_table(index="category", columns="city", values="incident_count", aggfunc="sum").fillna(0)
    share = share / share.sum()
    uneven = share[(share.max(axis=1) > 0.05) & (share.max(axis=1) > 20 * share.min(axis=1))]
    names = ", ".join(_label(c) for c in uneven.index)
    checks.append(_check(
        "Categories mean the same thing", "watch" if len(uneven) else "pass", f"{len(uneven)} uneven",
        f"Common in one city's records and nearly absent in another's: {names}. "
        "That usually reflects how cities label reports." if len(uneven) else "No category is lopsided across cities."))

    jump = biggest_jump(table, complete)
    checks.append(_check(
        "Unusual jumps", "watch" if abs(jump["change"]) > 50 else "pass", f"{jump['change']:+.0f}%",
        f"Largest year-over-year change: {_label(jump['category'])} in {CITY_LABEL[jump['city']]}, "
        f"{jump['month']:%B %Y} ({jump['before']:,} to {jump['after']:,}). {_explained(jump)}"))
    return checks


def _explained(jump: dict) -> str:
    if (jump["city"], jump["category"]) == ("chicago", "burglary"):
        return "Looked into: mostly a filing change. Chicago began filing car break-ins as burglary (docs/DATA_QUALITY.md)."
    return "Needs a person to look into it."


def biggest_jump(table: pd.DataFrame, complete: dict, minimum: int = 500) -> dict:
    """Largest same-month, year-over-year change in a category with a meaningful base."""
    monthly = table.groupby(["city", "category", "year_month"])["incident_count"].sum()
    best = None
    for (city, category, month), after in monthly.items():
        first, last = complete[city]
        previous = month - pd.DateOffset(years=1)
        if not (first <= previous and month <= last):
            continue
        before = monthly.get((city, category, previous), 0)
        if before < minimum:
            continue
        change = 100 * (after - before) / before
        if best is None or abs(change) > abs(best["change"]):
            best = {"city": city, "category": category, "month": month,
                    "before": int(before), "after": int(after), "change": change}
    return best
