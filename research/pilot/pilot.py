"""Recomputes every pilot figure in the proposal from the small files in data/.

These are feasibility checks, not findings. Run: python research/pilot/pilot.py
"""
import csv
from math import sqrt
from pathlib import Path

DATA = Path(__file__).parent / "data"


def rows(name):
    with open(DATA / name) as f:
        return list(csv.DictReader(f))


def wilson(k, n, z=1.96):
    p, d = k / n, 1 + z * z / n
    mid, half = p + z * z / (2 * n), z * sqrt(p * (1 - p) / n + z * z / (4 * n * n))
    return (mid - half) / d, (mid + half) / d


def results():
    types, week, dhr = rows("sf_call_types.csv"), rows("sf_week.csv"), rows("dhr_pilot.csv")
    calls = sum(int(r["calls"]) for r in types)
    by = lambda d: [r for r in week if r["disposition"] == d]
    found = lambda rs: sum(int(r["public_report_found"]) for r in rs)
    yes = sum(r["police_da_contact"] == "yes" for r in dhr)
    said = [r for r in dhr if r["machine_says_info_not_shared"] == "yes"]
    return {
        "sf_dv_calls": calls,
        "sf_with_arrival": sum(int(r["with_arrival"]) for r in types) / calls,
        "sf_with_place": sum(int(r["with_place"]) for r in types),
        "week_calls": len(week),
        "week_linked": found(week),
        "week_report_code": (found(by("REP")), len(by("REP"))),
        "week_arrest_code": (found(by("ARR")), len(by("ARR"))),
        "dhr_reviews": len(dhr),
        "dhr_prior_police": (yes, wilson(yes, len(dhr))),
        "dhr_clean_counts": sum(r["clean_contact_count"] == "yes" for r in dhr),
        "dhr_quote_supports": (sum(r["quote_supports_that"] == "yes" for r in said), len(said)),
        "margin_if_half_say_yes": {n: 1.96 * sqrt(0.25 / n) for n in (60, 100, 150)},
        "nyc_2010_2015": wilson(84, 215),
        "san_diego_2025_calls_per_death": 14979 / 9,
    }


if __name__ == "__main__":
    for k, v in results().items():
        print(f"{k}: {v}")
