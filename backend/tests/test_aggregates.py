def test_list_aggregates_no_filter(client) -> None:
    response = client.get("/api/aggregates")
    assert response.status_code == 200
    rows = response.json()
    assert len(rows) > 0
    assert len(rows) <= 5000  # default limit


def test_list_aggregates_filtered_by_city(client) -> None:
    response = client.get("/api/aggregates", params={"city": "chicago", "limit": 20000})
    assert response.status_code == 200
    rows = response.json()
    assert len(rows) > 0
    assert all(r["city"] == "chicago" for r in rows)


def test_list_aggregates_filtered_by_category(client) -> None:
    response = client.get("/api/aggregates", params={"category": "homicide", "limit": 20000})
    assert response.status_code == 200
    rows = response.json()
    assert len(rows) > 0
    assert all(r["category"] == "homicide" for r in rows)


def test_list_aggregates_date_range(client) -> None:
    response = client.get(
        "/api/aggregates",
        params={"start_date": "2025-01-01", "end_date": "2025-01-31", "limit": 20000},
    )
    assert response.status_code == 200
    rows = response.json()
    assert len(rows) > 0
    assert all(r["year_month"] == "2025-01-01" for r in rows)


def test_list_aggregates_respects_limit(client) -> None:
    response = client.get("/api/aggregates", params={"limit": 5})
    assert response.status_code == 200
    assert len(response.json()) == 5


def test_paging_through_a_city_reaches_its_full_total(client) -> None:
    """New York has more rows than one request can return. Pages must not overlap or skip."""
    total, ids_seen, offset = 0, 0, 0
    while True:
        page = client.get("/api/aggregates", params={"city": "nyc", "limit": 20000, "offset": offset}).json()
        total += sum(r["incident_count"] for r in page)
        ids_seen += len({(r["year_month"], r["category"], r["neighborhood_id"]) for r in page})
        offset += len(page)
        if len(page) < 20000:
            break
    assert total == 985_445
    assert ids_seen == offset
