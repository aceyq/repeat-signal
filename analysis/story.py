"""
Prepares what the website draws beyond the results file.

    python -m analysis.story      about a minute, after analysis.run

Writes three small files to frontend/public/story/:
  field.json      every Chicago burglary as a day number, grouped by place. Places have no
                  name, order, or location, so a group can't be put back on a map from here.
  histories.json  four real place histories, as days since the first incident
  map.json        neighborhood outlines with the same volumes and ratios as results.json

It computes no new findings. analysis/tests/test_story.py checks that these files give back
the published numbers.
"""

import json

import numpy as np
import pandas as pd
import shapely

from .geography import by_neighborhood, place_to_neighborhood
from .warehouse import ROOT, WINDOWS, build

OUT = ROOT / "frontend" / "public" / "story"


def field(events: pd.DataFrame) -> dict:
    group = events[(events["city"] == "chicago") & (events["kind"] == "burglary")]
    places = [sorted(int(d) for d in days) for _, days in group.groupby("place", sort=True)["day"]]
    np.random.default_rng(11).shuffle(places)
    first, last = (pd.Timestamp(d) for d in WINDOWS["chicago"])
    return {"start": WINDOWS["chicago"][0], "end": (last - first).days, "places": places}


def histories(places: list[list[int]]) -> list[dict]:
    """One random place from each group, described by rules rather than picked by eye."""
    gaps = lambda p: np.diff(p)
    groups = [
        ("once", lambda p: len(p) == 1),
        ("burst", lambda p: len(p) == 3 and min(gaps(p)) > 0 and max(gaps(p)) <= 7),
        ("spread", lambda p: len(p) == 3 and min(gaps(p)) > 90),
        ("steady", lambda p: len(p) >= 10 and p[-1] - p[0] > 365),
    ]
    rng, out = np.random.default_rng(5), []
    for key, rule in groups:
        matching = [p for p in places if rule(p)]
        pick = matching[rng.integers(len(matching))]
        out.append({"key": key, "places_like_this": len(matching), "days": [d - pick[0] for d in pick]})
    return out


def outlines(points: pd.DataFrame) -> dict:
    """Simplified outlines in a flat 1000-wide frame. Shared borders stay shared."""
    shapes = pd.read_parquet(ROOT / "data" / "processed" / "neighborhoods.parquet")
    cities = {}
    for city, group in shapes.groupby("city"):
        geometry = shapely.from_wkt(group["geometry_wkt"].to_numpy())
        if city == "sf":  # the Farallon Islands, 30 miles out, would shrink the city to a dot
            geometry = shapely.intersection(geometry, shapely.box(-122.53, 37.69, -122.34, 37.84))
        squeeze = np.cos(np.radians(np.mean(shapely.total_bounds(geometry)[[1, 3]])))
        west, south, east, north = shapely.total_bounds(geometry)
        scale = 1000 / ((east - west) * squeeze)
        flat = shapely.transform(geometry, lambda c: np.c_[(c[:, 0] - west) * squeeze * scale, (north - c[:, 1]) * scale])
        only_areas = lambda g: shapely.MultiPolygon([p for p in shapely.get_parts(shapely.get_parts(g)) if p.geom_type == "Polygon"])
        flat = shapely.coverage_simplify(np.array([only_areas(g) for g in shapely.make_valid(flat)]), 2.2)
        values = points[points["city"] == city].set_index("id")
        areas = []
        for shape, (key, name) in zip(flat, group[["neighborhood_id", "name"]].itertuples(index=False)):
            rings = [p.exterior for p in shapely.get_parts(shape) if p.geom_type == "Polygon" and p.area > 12]
            path = "".join("M" + "L".join(f"{x:.0f} {y:.0f}" for x, y in r.coords[:-1]) + "Z" for r in rings)
            if not path:
                continue
            known = key in values.index
            areas.append({"d": path, "name": name,
                          "events": int(values.at[key, "events"]) if known else None,
                          "ratio": round(float(values.at[key, "ratio"]), 5) if known else None})
        cities[city] = {"height": round((north - south) * scale), "areas": areas}
    return cities


def main() -> None:
    con = build()
    events = con.execute("select city, kind, place, day, occurred_at from events order by city, kind, place, occurred_at").df()
    points = pd.DataFrame(by_neighborhood(events, place_to_neighborhood(con), 199, keep_ids=True)["points"])
    marks = field(events)
    OUT.mkdir(parents=True, exist_ok=True)
    for name, data in [("field", marks), ("histories", histories(marks["places"])), ("map", outlines(points))]:
        path = OUT / f"{name}.json"
        path.write_text(json.dumps(data, separators=(",", ":")) + "\n")
        print(f"{path.relative_to(ROOT)}  {path.stat().st_size / 1000:.0f} KB")


if __name__ == "__main__":
    main()
