"""Runs the real SQL on tiny made-up files where the right answer is known."""

import pandas as pd
import pytest

from analysis.quality import run_checks
from analysis.warehouse import build


@pytest.fixture(scope="module")
def con(tmp_path_factory):
    folder = tmp_path_factory.mktemp("raw")
    chicago = pd.DataFrame(
        [
            ("1", "2024-08-01T10:00:00.000", "BURGLARY", "FORCIBLE ENTRY", "001XX N TEST ST", False),
            ("2", "2024-08-04T10:00:00.000", "BURGLARY", "FORCIBLE ENTRY", "001XX N TEST ST", False),
            ("3", "2024-08-05T10:00:00.000", "BURGLARY", "BURGLARY FROM MOTOR VEHICLE", "001XX N TEST ST", False),
            ("4", "2024-08-05T10:00:00.000", "HOMICIDE", "FIRST DEGREE MURDER", "001XX N TEST ST", False),
            ("5", "2026-06-27T00:00:00.000", "THEFT", "OVER $500", "002XX N TEST ST", False),
        ],
        columns=["id", "date", "primary_type", "description", "block", "domestic"],
    ).assign(latitude="41.88", longitude="-87.63", location_description="STREET")
    nyc = pd.DataFrame(
        [("n1", "2024-08-01T00:00:00.000", "10:00:00", "BURGLARY", "40.75001", "-73.98001"),
         ("n2", "2024-08-01T00:00:00.000", "10:00:00", "BURGLARY", "40.75003", "-73.97999"),
         ("n3", "2024-08-02T00:00:00.000", "10:00:00", "SEX CRIMES", "40.75", "-73.98"),
         ("n4", "2024-08-02T00:00:00.000", "10:00:00", "ROBBERY", None, None)],
        columns=["cmplnt_num", "cmplnt_fr_dt", "cmplnt_fr_tm", "ofns_desc", "latitude", "longitude"],
    ).assign(prem_typ_desc="STREET")
    sf = pd.DataFrame(
        [("111111128150", "Warrant"), ("111111105151", "Burglary"), ("222222206244", "Larceny Theft")],
        columns=["row_id", "incident_category"],
    ).assign(incident_datetime="2024-08-01T10:00:00.000", incident_subcategory="x", latitude="37.77", longitude="-122.41")
    paths = {}
    for name, data in {"raw_chicago": chicago, "raw_nyc": nyc, "raw_sf": sf}.items():
        paths[name] = str(folder / f"{name}.parquet")
        data.to_parquet(paths[name])
    return build(paths)


def rows(con, query):
    return con.execute(query).fetchall()


def test_every_row_lands_in_the_ledger(con):
    assert dict(rows(con, "select city, sum(n) from ledger group by city")) == {"chicago": 5, "nyc": 4, "sf": 3}


def test_exclusions_have_the_right_reason(con):
    found = {(c, o): n for c, o, n in rows(con, "select city, outcome, n from ledger")}
    assert found[("chicago", "3 outside the complete date range")] == 1
    assert found[("chicago", "4 not one of the six kinds studied")] == 1
    assert found[("nyc", "5 no usable location")] == 1
    assert found[("nyc", "4 not one of the six kinds studied")] == 1
    assert found[("sf", "1 extra offense code or duplicate row")] == 1


def test_sf_report_keeps_the_studied_offense_not_the_warrant(con):
    assert rows(con, "select raw_category from reports where city='sf' and report_id='1111111' and copy_number=1") == [("Burglary",)]


def test_chicago_car_break_ins_count_as_theft(con):
    assert rows(con, "select kind, count(*) from events where city='chicago' group by kind order by kind") == [("burglary", 2), ("theft", 1)]


def test_two_reports_of_one_event_collapse(con):
    assert rows(con, "select count(*), max(reports_merged) from events where city='nyc'") == [(1, 2)]


def test_gap_to_next_event(con):
    gaps = rows(con, "select days_to_next from events where city='chicago' and kind='burglary' order by occurred_at")
    assert gaps == [(3,), (None,)]


def test_real_checks_run_on_the_fixture(con):
    failed = [name for name, passed, _ in run_checks(con) if not passed and "label exists" not in name]
    assert failed == []


def test_one_event_per_place_and_day_has_a_fixed_label():
    """any_value() let two full runs disagree, so labels must be chosen by a rule."""
    from pathlib import Path

    sql = Path("sql/04_events.sql").read_text()
    for column in ("grid_place", "setting"):
        assert f"any_value({column})" not in sql
        assert f"min({column})" in sql
