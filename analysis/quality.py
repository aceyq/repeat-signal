"""
Checks that run before any result is written. A failed check stops the run.
Each returns (name, passed, detail) so the outcome can be published in docs/DATA_QUALITY.md.
"""


def run_checks(con) -> list[tuple[str, bool, str]]:
    one = lambda q: con.execute(q).fetchone()
    checks = []

    for city in ("chicago", "nyc", "sf"):
        raw = one(f"select count(*) from raw_{city}")[0]
        ledger = one(f"select sum(n) from ledger where city = '{city}'")[0]
        checks.append((f"{city}: every source row is accounted for", raw == ledger, f"{raw:,} in, {int(ledger):,} in the ledger"))

    kept = one("select sum(n) from ledger where outcome = '0 kept'")[0]
    merged = one("select sum(reports_merged) from events")[0]
    checks.append(("Collapsing reports into events loses none", kept == merged, f"{int(kept):,} reports, {int(merged):,} inside events"))

    dup = one("select count(*) from (select 1 from events group by city, kind, place, occurred_at having count(*) > 1)")[0]
    checks.append(("One row per event", dup == 0, f"{dup} duplicates"))

    reports = one("select count(*), count(distinct (city, report_id)) from reports where copy_number = 1")
    checks.append(("One row per report after de-duplication", reports[0] == reports[1], f"{reports[0]:,} rows, {reports[1]:,} ids"))

    bad = one("select count(*) from events where day < 0 or days_observed_after < 0 or occurred_at is null")[0]
    checks.append(("Every event falls inside its city's date range", bad == 0, f"{bad} outside"))

    negative = one("select count(*) from events where days_to_next < 0 or days_since_previous < 0")[0]
    checks.append(("No negative gaps between events", negative == 0, f"{negative} negative"))

    beyond = one("select count(*) from events where days_to_next > days_observed_after")[0]
    checks.append(("No next event falls after the data ends", beyond == 0, f"{beyond} impossible"))

    boxes = {"chicago": (41.6, 42.1, -88.0, -87.5), "nyc": (40.45, 40.95, -74.3, -73.65), "sf": (37.6, 37.95, -123.2, -122.3)}
    outside = sum(one(f"select count(*) from place_reports where city = '{c}' and excluded_because is null and lat is not null "
                      f"and not (lat between {a} and {b} and lon between {w} and {e})")[0] for c, (a, b, w, e) in boxes.items())
    checks.append(("Coordinates fall inside their city", outside == 0, f"{outside} outside"))

    unmapped = one("select count(*) from kinds k where not exists (select 1 from reports r where r.city = k.city and r.raw_category = k.raw_category)")[0]
    checks.append(("Every mapped label exists in the data", unmapped == 0, f"{unmapped} unused labels"))

    station = one("select count(*) from events e where kind not in ('burglary','robbery','vehicle_theft','theft','vandalism','assault')")[0]
    checks.append(("Sexual offenses are excluded (New York places them at police stations)", station == 0, f"{station} present"))

    curve = one("select min(m), max(m) from (select max(share_of_events) m from concentration group by city)")
    checks.append(("Concentration curves end at 100%", abs(curve[0] - 1) < 1e-9 and abs(curve[1] - 1) < 1e-9, f"{curve[0]:.6f}"))
    return checks
