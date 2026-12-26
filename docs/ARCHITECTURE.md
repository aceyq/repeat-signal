# Architecture

Two parts share the same source data and don't depend on each other.

```
city open data
   |
scripts/fetch_incidents.py  ->  data/raw/*.parquet            1,652,117 rows
   |                                   |
   |  the study                        |  the lookup on /data
   |                                   |
sql/01-07 + analysis/                 scripts/ clean, join, aggregate
   |                                   |
analysis/output/results.json          data/processed/monthly_aggregates.parquet
frontend/data/findings.json            |
frontend/public/story/*.json          backend/seed.py -> PostgreSQL -> FastAPI
   |                                   |
   +------------ Next.js site ---------+
```

## The study

DuckDB reads the raw Parquet files directly, so there is no database to set up. SQL handles deduplication, exclusions, and time between incidents. Python handles the shuffling, which needs a fast loop (Numba). `python -m analysis.run` does everything and stops if any of 13 data checks fail.

The results are written to JSON and committed. The story, `/summary`, and `/method` read that JSON when the site is built, so they load with no server and can't drift from the study.

## The API

`/data` lets a reader filter 21 kinds of incident by neighborhood and month. That needs queries, so it has a small read-only API: FastAPI, SQLAlchemy, Alembic migrations, and two PostgreSQL tables.

| Table | Rows | Holds |
|---|---|---|
| `neighborhoods` | 380 | Name, city, boundary as GeoJSON |
| `monthly_aggregates` | 97,975 | Count by month, neighborhood, and category |

It serves totals only. No individual report is in the database. Boundaries are joined to incidents ahead of time with GeoPandas, so PostGIS isn't needed.

## Hosting

| Part | Where | Deploys |
|---|---|---|
| Site | Vercel | On every push to `main` |
| API | Render, free tier | Sleeps after about 15 idle minutes, so the first lookup can take up to a minute. The page says so while it waits. |
| Database | Neon | `alembic upgrade head`, then `python seed.py` |

If the API is asleep or down, only the map, trends, and lookup on `/data` are affected.

## Choices worth explaining

- **DuckDB for the study, PostgreSQL for the API.** The study scans whole files a few times. The API answers many small filtered queries.
- **Committed results.** The raw files are too large for git. The results are small, and committing them means a reader can check every number on the site against a file.
- **Canvas for the marks, D3 for the charts.** The field moves 12,563 marks at once, which is too many for SVG.
- **No accounts and no writes.** Nothing here needs them.
