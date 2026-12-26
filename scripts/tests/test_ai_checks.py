"""Run from the repository root: python -m pytest scripts/tests"""

import json

import pandas as pd
import pytest

from scripts.ai_checks.build_site_data import HERE, TABLE, oversight, site_snapshot
from scripts.ai_checks.checker import Checker, find_numbers, rounds_to
from scripts.ai_checks.coverage import complete_months
from scripts.ai_checks.monitor import run_checks


@pytest.fixture(scope="module")
def table():
    return pd.read_parquet(TABLE)


@pytest.fixture(scope="module")
def checker(table):
    return Checker(table, complete_months(table))


def test_correct_number_passes(checker):
    assert checker.check("New York accounts for 985,445 of the reports.").verdict == "pass"


def test_wrong_number_is_blocked(checker):
    result = checker.check("New York accounts for 985,446 of the reports.")
    assert result.verdict == "block"
    assert "985,445" in result.reason


def test_direction_is_checked_separately_from_size(checker):
    text = "In Chicago, reported burglaries {} 103.8% from March 2025 to March 2026."
    assert checker.check(text.format("rose")).verdict == "pass"
    assert checker.check(text.format("fell")).verdict == "block"


@pytest.mark.parametrize("word", ["because of", "proves", "dangerous", "will"])
def test_ruled_out_wording_is_blocked_even_with_right_numbers(checker, word):
    assert checker.check(f"New York accounts for 985,445 of the reports {word} it.").verdict == "block"


def test_partial_and_missing_months_are_blocked(checker):
    assert "complete month" in checker.check(
        "In San Francisco, reported thefts fell 95% from July 2025 to July 2026.").reason
    assert "complete month" in checker.check(
        "In New York, reported robberies fell 100% from May 2025 to May 2026.").reason


def test_unknown_sentences_go_to_a_person_not_through(checker):
    assert checker.check("Officers arrived in 7.4 minutes on average.").verdict != "pass"
    assert checker.check("These records tell only part of the story.").verdict == "human"


def test_number_reading():
    assert find_numbers("Up 17.6% from March 2025, to 1,223.") == [("17.6%", 17.6, True), ("1,223", 1223.0, False)]
    assert rounds_to("21.7%", 21.7, 21.746)
    assert not rounds_to("21.8%", 21.8, 21.746)


def test_every_non_judgment_planted_error_is_stopped(table):
    """p11 and p12 are known misses and are shown as misses on the site."""
    page = oversight(table, complete_months(table))
    missed = {c["id"] for c in page["planted"] if c["verdict"] == "pass"}
    assert missed == {"p11", "p12"}
    assert page["score"]["draftsBlocked"] == 0


def test_editing_a_sentence_cancels_its_sign_off(table, tmp_path, monkeypatch):
    claims = json.loads((HERE / "claims.json").read_text())
    first = claims["drafts"][0]
    (tmp_path / "claims.json").write_text(json.dumps(claims))
    monkeypatch.setattr("scripts.ai_checks.build_site_data.HERE", tmp_path)
    for text, signed_off in [(first["text"], 1), ("Different wording.", 0)]:
        (tmp_path / "reviews.json").write_text(json.dumps({first["id"]: {"text": text, "decision": "approve"}}))
        assert oversight(table, complete_months(table))["score"]["draftsSignedOff"] == signed_off


def test_monitor_catches_the_mislabeling_this_project_once_had(table):
    broken = table.copy()
    rows = broken.index[(broken["city"] == "sf") & (broken["category"] == "other_administrative")][:5]
    broken.loc[rows, "category"] = "kidnapping"
    status = {c["name"]: c["status"] for c in run_checks(broken, complete_months(broken))}
    assert status["Missing people aren't kidnappings"] == "fail"


def test_monitor_catches_lost_and_duplicated_rows(table):
    complete = complete_months(table)
    lost = {c["name"]: c["status"] for c in run_checks(table.iloc[1:], complete)}
    assert lost["Nothing lost in the pipeline"] == "fail"
    doubled = {c["name"]: c["status"] for c in run_checks(pd.concat([table, table.iloc[:1]]), complete)}
    assert doubled["No double counting"] == "fail"


def test_snapshot_has_only_complete_months(table):
    months = {(r["city"], r["year_month"]) for r in site_snapshot(table, complete_months(table))["monthlyTrends"]}
    assert ("sf", "2026-07-01") not in months
    assert not any(m == "2024-07-01" for _, m in months)
    assert ("sf", "2026-06-01") in months and ("nyc", "2026-03-01") in months


def test_committed_site_data_is_up_to_date(table):
    folder = HERE.parents[1] / "frontend" / "data"
    complete = complete_months(table)
    assert json.loads((folder / "oversight.json").read_text()) == json.loads(json.dumps(oversight(table, complete)))
    assert json.loads((folder / "site-snapshot.json").read_text()) == site_snapshot(table, complete)
