"""Tries to make the repeat signal go away, one assumption at a time."""

import numpy as np
import pandas as pd

from .recurrence import measure

# Every variant answers the headline question: events repeating within 7 days, vs. shuffled.
VARIANTS = [
    ("main", "Main result", "Same place, 1 to 7 days later, against shuffled dates."),
    ("quarter", "Allow for places that change",
     "Shuffles dates only within each three-month quarter, so a place that got busier for a season isn't mistaken for a signal."),
    ("skip_next_day", "Ignore the next day",
     "Counts only days 2 to 7. Removes one long night that was filed under two dates."),
    ("one_per_day", "Count each place once a day",
     "Several events in one building on one day become one."),
    ("no_top_places", "Remove the busiest 1% of places", "Checks that a few places aren't carrying the result."),
    ("grid", "Redraw the places", "Uses a grid of roughly 100-meter squares in place of blocks and intersections."),
    ("first_year", "First half only", "The earlier half of each city's records."),
    ("second_year", "Second half only", "The later half."),
]


def variant(events: pd.DataFrame, key: str, permutations: int) -> dict:
    g, options = events, {}
    if key == "quarter":
        g, options = g.assign(quarter=g["occurred_at"].dt.to_period("Q").astype(str)), {"strata": "quarter"}
    elif key == "skip_next_day":
        options = {"min_lag": 2}
    elif key == "one_per_day":
        g = g.drop_duplicates(["place", "day"])
    elif key == "no_top_places":
        size = g.groupby("place")["day"].transform("size")
        cutoff = g.groupby("place").size().quantile(0.99)
        g = g[size <= cutoff]
    elif key == "grid":
        options = {"place": "grid_place"}
        g = g[~g["grid_place"].str.contains("nan|None", na=True)]
    elif key in {"first_year", "second_year"}:
        middle = (g["day"].max() + 1) // 2
        early = g["day"] < middle
        g = g[early] if key == "first_year" else g[~early].assign(day=lambda d: d["day"] - middle)
    result = measure(g, permutations=permutations, **options)
    week = result.windows[0]
    return {"key": key, "events": result.events, **{k: week[k] for k in ("observed", "expected", "ratio", "ratio_low", "ratio_high", "p")}}


def by_volume(events: pd.DataFrame, permutations: int) -> list[dict]:
    """Is the signal only at places that are already known for this?"""
    size = events.groupby("place")["day"].transform("size")
    rows = []
    for label, low, high in [("2 or 3 events", 2, 3), ("4 to 9 events", 4, 9), ("10 or more", 10, np.inf)]:
        # Shuffle over all events first, then compare within the group, so the baseline is
        # still the citywide calendar.
        result = measure(events, permutations=permutations)
        ordered = events.sort_values(["place", "day"], kind="stable")
        counts = ordered.groupby("place", sort=True).size().to_numpy()
        pick = (counts >= low) & (counts <= high)
        eligible, repeated, expected = (a[pick, 0].sum() for a in result.per_place)
        rows.append({"label": label, "events": int(eligible), "repeats": int(repeated),
                     "expected": float(expected), "ratio": float(repeated / expected)})
    return rows
