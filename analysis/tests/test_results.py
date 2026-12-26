"""The published numbers, checked against the data they came from and against each other."""

import json

import pytest

from analysis.warehouse import RAW, ROOT, build

RESULTS = json.loads((ROOT / "analysis" / "output" / "results.json").read_text())
FINDINGS = json.loads((ROOT / "frontend" / "data" / "findings.json").read_text())


def test_site_uses_the_same_numbers_as_the_results():
    assert all(RESULTS[key] == value for key, value in FINDINGS.items())


def test_ledger_adds_up():
    counts = FINDINGS["counts"]
    assert sum(r["n"] for r in counts["ledger"]) == counts["source_rows"]
    assert sum(r["n"] for r in counts["ledger"] if r["outcome"] == "0 kept") == counts["studied"]


def test_all_quality_checks_passed():
    assert all(c["passed"] for c in RESULTS["checks"])


def test_robustness_main_rows_match_the_headline():
    headline = {(r["city"], r["kind"]): r["windows"][0]["observed"] for r in FINDINGS["repeats"]}
    for row in FINDINGS["robustness"]["rows"]:
        if row["key"] == "main":
            assert row["observed"] == pytest.approx(headline[(row["city"], row["kind"])], abs=1e-9)


@pytest.mark.skipif(not (RAW / "chicago_incidents.parquet").exists(), reason="raw files aren't in git")
def test_sql_and_python_agree_on_repeat_rates():
    """The Python engine and a plain SQL query count repeats separately."""
    con = build()
    for row in FINDINGS["repeats"]:
        for w in row["windows"]:
            sql = con.execute(
                """select avg(coalesce(days_to_next_day <= ?, false)::int) from events join next_day using (city, kind, place, day)
                   where city = ? and kind = ? and days_observed_after >= ?""",
                [w["window"], row["city"], row["kind"], w["window"]]).fetchone()[0]
            assert sql == pytest.approx(w["observed"], abs=1e-4), (row["city"], row["kind"], w["window"])
