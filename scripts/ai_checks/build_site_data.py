"""
Runs every check and writes the two JSON files the website reads:

    frontend/data/oversight.json      claims, verdicts, data checks, coverage
    frontend/data/site-snapshot.json  the homepage's totals and trends

Usage, from the repository root:  python -m scripts.ai_checks.build_site_data
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

import pandas as pd

from .checker import Checker
from .coverage import PULL_DATE, complete_months
from .monitor import run_checks

ROOT = Path(__file__).resolve().parents[2]
TABLE = ROOT / "data" / "processed" / "monthly_aggregates.parquet"
HERE = Path(__file__).resolve().parent
OUT = ROOT / "frontend" / "data"


def site_snapshot(table: pd.DataFrame, complete: dict) -> dict:
    """Same shapes as the API's /api/summary, /api/trends/*, and /api/categories."""
    cities = []
    for city, rows in table.groupby("city"):
        flags = rows["chicago_domestic_flag_count"].sum() if city == "chicago" else None
        cities.append({
            "city": city,
            "incident_count": int(rows["incident_count"].sum()),
            "date_range_start": rows["year_month"].min().date().isoformat(),
            "date_range_end": rows["year_month"].max().date().isoformat(),
            "chicago_domestic_flag_count": int(flags) if flags is not None else None,
        })
    monthly = table.groupby(["city", "year_month"])["incident_count"].sum()
    by_category = table.groupby(["city", "category"])["incident_count"].sum()
    categories = table.groupby("category")["incident_count"].sum().sort_values(ascending=False)
    return {
        "summary": {
            "total_incidents": int(table["incident_count"].sum()),
            "date_range_start": min(c["date_range_start"] for c in cities),
            "date_range_end": max(c["date_range_end"] for c in cities),
            "cities": cities,
        },
        "monthlyTrends": [
            {"city": c, "year_month": m.date().isoformat(), "incident_count": int(n)}
            for (c, m), n in monthly.items() if complete[c][0] <= m <= complete[c][1]
        ],
        "categoryTrends": [
            {"city": c, "category": k, "incident_count": int(n)} for (c, k), n in by_category.items()
        ],
        "categories": [{"category": k, "incident_count": int(n)} for k, n in categories.items()],
    }


def oversight(table: pd.DataFrame, complete: dict) -> dict:
    claims = json.loads((HERE / "claims.json").read_text())
    reviews = json.loads((HERE / "reviews.json").read_text())
    checker = Checker(table, complete)

    def evaluate(items, planted: bool):
        rows = []
        for item in items:
            result = checker.check(item["text"]).to_dict()
            review = reviews.get(item["id"])
            # A sign-off only counts for the exact sentence that was reviewed.
            if review and review.get("text") != item["text"]:
                review = None
            rows.append({**item, **result, "planted": planted, "review": review})
        return rows

    drafts = evaluate(claims["drafts"], False)
    planted = evaluate(claims["planted_errors"], True)
    monthly = table.groupby(["city", "year_month"])["incident_count"].sum()
    return {
        "dataPulled": PULL_DATE.date().isoformat(),
        "claimsAuthor": claims["author"],
        "claimsWritten": claims["written"],
        "records": int(table["incident_count"].sum()),
        "rows": len(table),
        "drafts": drafts,
        "planted": planted,
        "score": {
            "plantedTotal": len(planted),
            "plantedStopped": sum(c["verdict"] != "pass" for c in planted),
            "draftsTotal": len(drafts),
            "draftsPassed": sum(c["verdict"] == "pass" for c in drafts),
            "draftsToHuman": sum(c["verdict"] == "human" for c in drafts),
            "draftsBlocked": sum(c["verdict"] == "block" for c in drafts),
            "draftsSignedOff": sum((c["review"] or {}).get("decision") == "approve" for c in drafts),
        },
        "checks": run_checks(table, complete),
        "coverage": [
            {"city": c, "month": m.date().isoformat(), "count": int(n),
             "complete": bool(complete[c][0] <= m <= complete[c][1])}
            for (c, m), n in monthly.items()
        ],
    }


def main() -> None:
    table = pd.read_parquet(TABLE)
    complete = complete_months(table)
    page = oversight(table, complete)

    failed = [c for c in page["checks"] if c["status"] == "fail"]
    if failed:
        for check in failed:
            print(f"FAIL  {check['name']}: {check['value']}", file=sys.stderr)
        sys.exit("Site data not written. Fix the failed checks first.")

    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "oversight.json").write_text(json.dumps(page, indent=1, ensure_ascii=False) + "\n")
    (OUT / "site-snapshot.json").write_text(json.dumps(site_snapshot(table, complete), indent=1) + "\n")

    score = page["score"]
    print(f"Planted errors stopped: {score['plantedStopped']} of {score['plantedTotal']}")
    print(f"AI drafts: {score['draftsPassed']} passed, {score['draftsToHuman']} sent to a person, "
          f"{score['draftsBlocked']} blocked, {score['draftsSignedOff']} signed off")
    for check in page["checks"]:
        print(f"{check['status']:5}  {check['name']}: {check['value']}")


if __name__ == "__main__":
    main()
