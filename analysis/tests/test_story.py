"""The files the story draws from have to give back the published numbers."""

import json

import numpy as np
import pandas as pd
import pytest

from analysis.recurrence import measure
from analysis.warehouse import ROOT

FINDINGS = json.loads((ROOT / "frontend" / "data" / "findings.json").read_text())
STORY = ROOT / "frontend" / "public" / "story"
FIELD, HISTORIES, MAP = (json.loads((STORY / f"{n}.json").read_text()) for n in ("field", "histories", "map"))


def test_field_gives_back_the_burglary_result():
    row = next(r for r in FINDINGS["repeats"] if r["city"] == "chicago" and r["kind"] == "burglary")
    assert len(FIELD["places"]) == row["places"]
    frame = pd.DataFrame([(i, d) for i, days in enumerate(FIELD["places"]) for d in days], columns=["place", "day"])
    assert len(frame) == row["events"]
    week = measure(frame, permutations=99, end=FIELD["end"]).windows[0]
    assert week["observed"] == pytest.approx(row["windows"][0]["observed"], abs=1e-5)
    assert week["expected"] == pytest.approx(row["windows"][0]["expected"], abs=5e-4)


def test_histories_fit_their_descriptions():
    days = {h["key"]: h["days"] for h in HISTORIES}
    assert len(days["once"]) == 1
    assert len(days["burst"]) == len(days["spread"]) == 3
    assert max(np.diff(days["burst"])) <= 7 and min(np.diff(days["spread"])) > 90
    assert len(days["steady"]) >= 10


def test_map_matches_the_published_neighborhoods():
    drawn = sorted((c, a["events"], a["ratio"]) for c, v in MAP.items() for a in v["areas"] if a["events"])
    published = sorted((p["city"], p["events"], p["ratio"]) for p in FINDINGS["neighborhoods"]["points"])
    assert drawn == published


def test_nothing_in_the_field_says_where_a_place_is():
    assert set(FIELD) == {"start", "end", "places"}
    assert all(isinstance(d, int) for days in FIELD["places"] for d in days)
