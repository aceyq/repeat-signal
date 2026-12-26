from datetime import date, timedelta

from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import MonthlyAggregate
from app.schemas import CategoryTrendOut, MonthlyTrendOut

router = APIRouter(prefix="/api/trends", tags=["trends"])

# Update both when the pipeline is re-run. Keep in step with scripts/ai_checks/coverage.py.
DATA_WINDOW_START = date(2024, 7, 5)
DATA_PULLED = date(2026, 7, 5)


@router.get("/monthly", response_model=list[MonthlyTrendOut])
def get_monthly_trends(
    city: str | None = None,
    category: str | None = None,
    db: Session = Depends(get_db),
) -> list[MonthlyTrendOut]:
    """
    Total incidents per city per month, summed across every neighborhood (and every
    category, unless one is specified). Shaped directly for the Milestone 7 time-series
    chart -- small enough (city-months, not city-neighborhood-months) to fetch in full.

    Leaves out partial months: the month the two-year window opened in and the month
    the data was pulled in. This is measured against DATA_PULLED, not today's date.
    It used to skip "the current month", which only worked until the calendar moved
    on: from August 2026 the chart showed San Francisco falling to 427 reports, when
    the data simply held a few days of July.
    """
    first_full_month = (DATA_WINDOW_START.replace(day=1) + timedelta(days=32)).replace(day=1)
    pull_month = DATA_PULLED.replace(day=1)

    query = (
        select(
            MonthlyAggregate.city,
            MonthlyAggregate.year_month,
            func.sum(MonthlyAggregate.incident_count).label("incident_count"),
        )
        .where(MonthlyAggregate.year_month >= first_full_month)
        .where(MonthlyAggregate.year_month < pull_month)
        .group_by(MonthlyAggregate.city, MonthlyAggregate.year_month)
    )
    if city is not None:
        query = query.where(MonthlyAggregate.city == city)
    if category is not None:
        query = query.where(MonthlyAggregate.category == category)
    query = query.order_by(MonthlyAggregate.city, MonthlyAggregate.year_month)

    rows = db.execute(query).all()
    return [MonthlyTrendOut.model_validate(row._mapping) for row in rows]


@router.get("/categories", response_model=list[CategoryTrendOut])
def get_category_trends(city: str | None = None, db: Session = Depends(get_db)) -> list[CategoryTrendOut]:
    """
    Total incidents per city per category, summed across every neighborhood and month.
    The frontend computes each category's *share* of that city's total itself (using
    GET /api/cities for the denominator) rather than this endpoint baking in a
    percentage -- keeps this endpoint reusable and the math visible to the caller.
    """
    query = (
        select(
            MonthlyAggregate.city,
            MonthlyAggregate.category,
            func.sum(MonthlyAggregate.incident_count).label("incident_count"),
        )
        .group_by(MonthlyAggregate.city, MonthlyAggregate.category)
        .order_by(MonthlyAggregate.city, MonthlyAggregate.category)
    )
    if city is not None:
        query = query.where(MonthlyAggregate.city == city)

    rows = db.execute(query).all()
    return [CategoryTrendOut.model_validate(row._mapping) for row in rows]
