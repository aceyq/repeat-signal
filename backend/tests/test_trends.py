def test_monthly_trends_all_cities(client) -> None:
    response = client.get("/api/trends/monthly")
    assert response.status_code == 200
    rows = response.json()
    assert len(rows) > 0
    assert {r["city"] for r in rows} == {"chicago", "nyc", "sf"}


def test_monthly_trends_excludes_partial_months_whatever_the_date(client) -> None:
    """July 2024 and July 2026 are partial in this data pull. The old version compared
    against today's date, so July 2026 reappeared as a false drop once August began."""
    rows = client.get("/api/trends/monthly").json()
    months = {r["year_month"] for r in rows}
    assert min(months) == "2024-08-01"
    assert max(months) == "2026-06-01"


def test_homepage_snapshot_matches_the_api(client) -> None:
    """The homepage reads a committed snapshot so it loads without waiting for this API."""
    import json
    from pathlib import Path

    path = Path(__file__).resolve().parents[2] / "frontend" / "data" / "site-snapshot.json"
    snapshot = json.loads(path.read_text())
    assert snapshot["monthlyTrends"] == client.get("/api/trends/monthly").json()
    assert snapshot["categoryTrends"] == client.get("/api/trends/categories").json()
    assert snapshot["categories"] == client.get("/api/categories").json()
    live = client.get("/api/summary").json()
    order = lambda s: {**s, "cities": sorted(s["cities"], key=lambda c: c["city"])}
    assert order(snapshot["summary"]) == order(live)


def test_monthly_trends_filtered_by_city(client) -> None:
    response = client.get("/api/trends/monthly", params={"city": "sf"})
    assert response.status_code == 200
    rows = response.json()
    assert all(r["city"] == "sf" for r in rows)
    assert sum(r["incident_count"] for r in rows) > 0


def test_monthly_trends_filtered_by_category(client) -> None:
    response = client.get("/api/trends/monthly", params={"city": "chicago", "category": "homicide"})
    assert response.status_code == 200
    rows = response.json()
    assert all(r["city"] == "chicago" for r in rows)
    assert 0 < sum(r["incident_count"] for r in rows) < 2000  # homicide is rare, see docs/PIPELINE.md


def test_category_trends_all_cities(client) -> None:
    response = client.get("/api/trends/categories")
    assert response.status_code == 200
    rows = response.json()
    # Up to 3 cities x 21 shared categories (scripts/category_mapping.py), but a rare
    # category can have zero incidents for a given city in this window, in which case
    # no aggregate row exists for that combination at all -- so this is an upper bound,
    # not an exact count.
    assert 0 < len(rows) <= 3 * 21
    total = sum(r["incident_count"] for r in rows)
    assert total == 1652117  # matches docs/PIPELINE.md total


def test_category_trends_filtered_by_city(client) -> None:
    response = client.get("/api/trends/categories", params={"city": "nyc"})
    assert response.status_code == 200
    rows = response.json()
    assert 0 < len(rows) <= 21
    assert all(r["city"] == "nyc" for r in rows)
