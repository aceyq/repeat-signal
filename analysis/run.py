"""
Runs the whole analysis and writes the numbers the website uses.

    python -m analysis.run            full run (about 6 to 10 minutes)
    python -m analysis.run --quick    fewer shuffles, for development; writes nothing

Writes analysis/output/results.json (everything) and frontend/data/findings.json (what the
site draws). The site's text reads its figures from that file, so words and charts can't
drift away from the analysis.
"""

from __future__ import annotations

import argparse
import json
import sys
import time

import numpy as np
import pandas as pd

from . import recurrence as rec
from .geography import by_neighborhood, place_to_neighborhood
from .quality import run_checks
from .robustness import VARIANTS, by_volume, variant
from .warehouse import ROOT, WINDOWS, build

CITIES = ["chicago", "nyc", "sf"]
KINDS = ["burglary", "vandalism", "vehicle_theft", "robbery", "assault", "theft"]
LAG_BINS = [(1, 1), (2, 3), (4, 7), (8, 14), (15, 30), (31, 60), (61, 90)]


def clean(value):
    if isinstance(value, dict):
        return {k: clean(v) for k, v in value.items()}
    if isinstance(value, (list, tuple)):
        return [clean(v) for v in value]
    if isinstance(value, (float, np.floating)):
        return None if not np.isfinite(value) else round(float(value), 5)
    if isinstance(value, np.integer):
        return int(value)
    return value


def lag_bins(lags: list[dict]) -> list[dict]:
    out = []
    for low, high in LAG_BINS:
        part = [r for r in lags if low <= r["lag"] <= high]
        seen, chance = (sum(r[k] for r in part) for k in ("observed", "expected"))
        out.append({"from": low, "to": high, "ratio": seen / chance})
    return out


def adjust_for_many_tests(repeats: list[dict]) -> None:
    """
    Benjamini-Hochberg over every city, kind, and window (72 tests). With 499 shuffles no
    p-value can be below 0.002, so a stricter family-wise correction would reject everything
    whatever the data said. The intervals carry more weight here than these do.
    """
    tests = sorted((w for r in repeats for w in r["windows"]), key=lambda w: w["p"], reverse=True)
    smallest = 1.0
    for i, w in enumerate(tests):
        smallest = min(smallest, w["p"] * len(tests) / (len(tests) - i))
        w["q"] = smallest


def equal_places_curve(events: int, places: int, tops: list[float], draws: int = 50) -> list[float]:
    """Share held by the top places if every place were equally likely to get each event."""
    rng = np.random.default_rng(3)
    total = np.zeros(len(tops))
    for _ in range(draws):
        counts = np.sort(np.bincount(rng.integers(0, places, events), minlength=places))[::-1]
        running = np.cumsum(counts) / events
        total += [running[max(int(np.ceil(places * t)) - 1, 0)] for t in tops]
    return list(total / draws)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--quick", action="store_true")
    args = parser.parse_args()
    shuffles, light = (40, 20) if args.quick else (rec.PERMUTATIONS, 199)
    started = time.time()
    step = lambda message: print(f"[{time.time() - started:6.1f}s] {message}", flush=True)

    con = build()
    checks = run_checks(con)
    for name, passed, detail in checks:
        print(f"  {'ok  ' if passed else 'FAIL'} {name} ({detail})")
    if not all(passed for _, passed, _ in checks):
        sys.exit("Stopped: fix the failed checks first. Nothing was written.")

    events = con.execute("select city, kind, place, grid_place, day, setting, domestic, occurred_at, days_observed_after from events order by city, kind, place, occurred_at").df()
    end = {c: (pd.Timestamp(b) - pd.Timestamp(a)).days for c, (a, b) in WINDOWS.items()}

    step("Repeat rates against shuffled dates")
    repeats, curves = [], []
    for city in CITIES:
        for kind in KINDS:
            group = events[(events["city"] == city) & (events["kind"] == kind)]
            result = rec.measure(group, permutations=shuffles, end=end[city])
            repeats.append({"city": city, "kind": kind, "events": result.events, "places": result.places,
                            "windows": result.windows, "lags": lag_bins(result.lags)})
            nd = con.execute("""select days_to_next_day, days_observed_after from events join next_day using (city, kind, place, day)
                                where city = ? and kind = ?""", [city, kind]).df()
            curve = rec.kaplan_meier(nd["days_to_next_day"].to_numpy(float), nd["days_observed_after"].to_numpy(float))
            curves.append({"city": city, "kind": kind, **{f"by_{d}": curve[d] for d in (7, 30, 90, 180, 365)}})
    adjust_for_many_tests(repeats)

    step("Robustness")
    robustness = [{"city": c, "kind": k, **variant(events[(events["city"] == c) & (events["kind"] == k)], key, light)}
                  for k in KINDS for c in CITIES for key, _, _ in VARIANTS]
    # The main row is the headline result itself, so the two can't differ by shuffling noise.
    headline = {(r["city"], r["kind"]): r["windows"][0] for r in repeats}
    for row in robustness:
        if row["key"] == "main":
            row.update({k: headline[(row["city"], row["kind"])][k] for k in ("observed", "expected", "ratio", "ratio_low", "ratio_high", "p")})
    volume = {c: by_volume(events[(events["city"] == c) & (events["kind"] == "burglary")], light) for c in CITIES}

    step("Homes and other settings")
    homes = []
    for city in CITIES:
        group = events[(events["city"] == city) & (events["kind"] == "burglary")]
        is_home = group["setting"].fillna("").str.upper().str.contains("RESID|APART|HOT PROWL|CHA ")
        for label, mask in [("home", is_home), ("other", ~is_home)]:
            homes.append({"city": city, "setting": label, "events": int(mask.sum()),
                          **{k: rec.measure(group[mask], permutations=light).windows[0][k] for k in ("observed", "expected", "ratio", "ratio_low", "ratio_high")}})

    step("Domestic-flagged reports (Chicago only)")
    domestic = rec.measure(events[(events["city"] == "chicago") & events["domestic"]], permutations=shuffles, end=end["chicago"])

    step("Alarms")
    alarms = []
    for kind in KINDS:
        rows = [rec.alarm_test(events[(events["city"] == c) & (events["kind"] == kind)], 3, 14, light) for c in CITIES]
        seen, chance = sum(r["observed"] for r in rows), sum(r["expected"] for r in rows)
        alarms.append({"kind": kind, "observed": seen, "expected": chance, "share": chance / seen,
                       "cities": {c: r["share_expected_by_chance"] for c, r in zip(CITIES, rows)}})

    step("Neighborhoods")
    neighborhoods = by_neighborhood(events, place_to_neighborhood(con), light)

    step("Concentration and persistence")
    tops = [t / 100 for t in (*range(1, 21), *range(25, 101, 5))]
    concentration = {}
    for city in CITIES:
        ranks = con.execute("select share_of_places, share_of_events, places from concentration where city = ? order by place_rank", [city]).df()
        n = int((events["city"] == city).sum())
        places = int(ranks["places"].iloc[0])
        at = lambda t: float(ranks["share_of_events"].iloc[max(int(np.ceil(places * t)) - 1, 0)])
        concentration[city] = {
            "events": n, "places": places,
            "half_of_events_at": float(ranks.loc[ranks["share_of_events"] >= 0.5, "share_of_places"].iloc[0]),
            "actual": [at(t) for t in tops], "if_equal": equal_places_curve(n, places, tops),
        }
    persistence = con.execute("select * from persistence").df().to_dict("records")

    ledger = con.execute("select city, outcome, n from ledger order by city, outcome").df()
    by_outcome = ledger.groupby("outcome")["n"].sum()
    raw_rows = int(ledger["n"].sum())
    reports = con.execute("select city, count(*) from reports where copy_number = 1 group by city").fetchall()
    car = con.execute("""select strftime(date::timestamp, '%Y-%m') m, count(*) filter (description = 'BURGLARY FROM MOTOR VEHICLE') cars,
                         count(*) filter (description <> 'BURGLARY FROM MOTOR VEHICLE') buildings
                         from raw_chicago where primary_type = 'BURGLARY' and date < '2026-06-01' group by 1 order by 1""").df().to_dict("records")

    findings = clean({
        "windows": {c: {"from": a, "to": b} for c, (a, b) in WINDOWS.items()},
        "counts": {"source_rows": raw_rows, "reports": sum(n for _, n in reports), "reports_by_city": dict(reports),
                   "studied": int(by_outcome["0 kept"]), "events": len(events),
                   "places": sum(v["places"] for v in concentration.values()), "ledger": ledger.to_dict("records")},
        "shuffles": shuffles,
        "tops": tops, "concentration": concentration, "persistence": persistence,
        "repeats": repeats, "domestic": {"events": domestic.events, "places": domestic.places, "windows": domestic.windows},
        "robustness": {"variants": [{"key": k, "title": t, "what": w} for k, t, w in VARIANTS], "rows": robustness},
        "burglary_by_volume": volume, "homes": homes, "alarms": alarms, "neighborhoods": neighborhoods,
        "chicago_burglary_filing": car,
    })
    everything = {**findings, "time_to_next": clean(curves),
                  "checks": [{"name": n, "passed": p, "detail": d} for n, p, d in checks],
                  "repeat_by_month": clean(con.execute("select city, kind, month::text as month, events, within_7, within_30, within_90 from repeat_by_month").df().to_dict("records"))}
    if args.quick:
        step("Quick run finished. Nothing written.")
        return
    (ROOT / "analysis" / "output" / "results.json").write_text(json.dumps(everything, indent=1) + "\n")
    (ROOT / "frontend" / "data" / "findings.json").write_text(json.dumps(findings) + "\n")
    step("Wrote analysis/output/results.json and frontend/data/findings.json")


if __name__ == "__main__":
    main()
