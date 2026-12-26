"""Does the signal belong to busy neighborhoods? Uses neighborhood totals only, never names."""

import numpy as np
import pandas as pd

from .recurrence import measure
from .warehouse import ROOT

KINDS = ["burglary", "vandalism", "robbery", "vehicle_theft"]
MIN_EXPECTED = 8  # below this, a ratio is mostly noise


def place_to_neighborhood(con) -> pd.DataFrame:
    """Neighborhood for each place, from the site's existing geospatial join."""
    path = ROOT / "data" / "processed" / "incidents.parquet"
    return con.execute(f"""
        with keyed as (
            select city, case city when 'sf' then left(incident_id, 7) else incident_id end as report_id,
                   min(neighborhood_id) as neighborhood_id
            from read_parquet('{path}') where neighborhood_id is not null group by all
        )
        select p.city, p.place, mode(k.neighborhood_id order by k.neighborhood_id) as neighborhood_id
        from place_reports p join keyed k using (city, report_id)
        where p.excluded_because is null group by p.city, p.place
    """).df()


def by_neighborhood(events: pd.DataFrame, lookup: pd.DataFrame, permutations: int, keep_ids: bool = False) -> dict:
    rows = []
    for city, city_events in events.groupby("city"):
        parts = []
        for kind in KINDS:
            ordered = city_events[city_events["kind"] == kind].sort_values(["place", "day"], kind="stable")
            _, repeated, expected = measure(ordered, permutations=permutations).per_place
            parts.append(pd.DataFrame({
                "place": ordered["place"].drop_duplicates().to_numpy(),
                "events": ordered.groupby("place", sort=True).size().to_numpy(),
                "repeats": repeated[:, 0], "expected": expected[:, 0],
            }))
        totals = (pd.concat(parts).merge(lookup[lookup["city"] == city], on="place")
                  .groupby("neighborhood_id")[["events", "repeats", "expected"]].sum())
        totals = totals[totals["expected"] >= MIN_EXPECTED]
        for row in totals.itertuples():
            rows.append({"city": city, "events": int(row.events), "ratio": float(row.repeats / row.expected),
                         **({"id": row.Index} if keep_ids else {})})
    frame = pd.DataFrame(rows)
    correlation = {c: float(np.corrcoef(np.log(g["events"]), np.log(g["ratio"]))[0, 1]) for c, g in frame.groupby("city")}
    return {"points": rows, "above_one": int((frame["ratio"] > 1).sum()), "total": len(frame), "correlation": correlation}
