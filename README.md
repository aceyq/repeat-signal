# Repeat Signal

**When something is reported at a place, does it mean more is coming, or is that place just busy?**

An interactive investigation of 969,671 reported incidents in Chicago, New York, and San Francisco.

**[repeat-signal.vercel.app](https://repeat-signal.vercel.app/)**

![The title, drawn with 12,563 marks, one for each burglary Chicago recorded in two years](docs/images/title.png)

## What it found

- **Most repetition is ordinary.** After a theft on a Chicago block, there's a 45.4% chance of another within 30 days. With the dates shuffled at random, it's 44.1%.
- **Burglary is different, in all three cities.** Another within a week is 1.79× (New York) to 2.15× (San Francisco) as likely as chance. The next day it's 2.6× to 4.7×, and it is close to 1× after two months.
- **It's strongest where nobody is looking.** Places with only two or three burglaries on record show the largest effect.
- **Simple alerts mostly find busy places.** Flag any place with three thefts in two weeks, and 93% of the alerts are what chance would produce.
- **The strictest test cuts the burglary effect to 1.3× to 1.5×.** It doesn't remove it.

A repeat is still uncommon. Of every 1,000 Chicago burglaries, 36 were followed by another on the block within a week, against 17 by chance.

![Every Chicago burglary grouped by place, with 448 quick repeats lit, beside 101 shuffles that never reach that number](docs/images/deal.png)

The site lets readers guess before they see an answer, run the study's test on real data in their browser, and try to break the result. [frontend/README.md](frontend/README.md) explains each scene.

## How it works

```
data/raw/*.parquet        three cities' open data, as downloaded
  sql/01_reports.sql        one row per report (San Francisco publishes one per offense)
  sql/02_place_reports.sql  keep or exclude, with a reason for every row
  sql/03_ledger.sql         proof that nothing was dropped silently
  sql/04_events.sql         reports to events; days to the next one (LEAD, LAG, ROW_NUMBER)
  sql/05_concentration.sql  ranked cumulative shares
  sql/06_persistence.sql    busiest places, measured a year later
  sql/07_repeat_by_month.sql
analysis/quality.py       13 checks that stop the run if they fail
analysis/recurrence.py    shuffle test, cluster bootstrap, Kaplan-Meier (Numba)
analysis/robustness.py    eight versions of the headline test
analysis/run.py           writes analysis/output/results.json and frontend/data/findings.json
analysis/story.py         prepares the marks, place histories, and map that the site draws
frontend/                 Next.js site; text and charts read the same findings file
```

| Part | Tools |
|---|---|
| Analysis | DuckDB SQL, Python, NumPy, pandas, Numba |
| Site | Next.js, TypeScript, Tailwind, Canvas, D3, Framer Motion, MapLibre |
| Data API for `/data` | FastAPI, PostgreSQL |
| Hosting | Vercel, Render, Neon |

## Run it

```bash
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt

python scripts/run_pipeline.py      # downloads about 1.65M rows, then builds the /data tables
python -m analysis.run              # the study, about 6 minutes
python -m analysis.story            # data the site draws, about a minute
python -m pytest analysis/tests     # 29 tests

cd frontend && npm install && npm run dev
```

A fresh download will move the dates. Update `WINDOWS` in `analysis/warehouse.py` to match, and expect slightly different numbers. Raw files aren't in git because of their size.

The site needs only the committed JSON. The map and lookup on `/data` also need the API ([backend/README.md](backend/README.md)).

## Read more

- [Methodology](docs/METHODOLOGY.md): definitions, the test, every result, and what was left out
- [Data quality](docs/DATA_QUALITY.md): the row ledger, the checks, and the problems found in the sources
- [Ethics and limits](docs/ETHICS.md)
- [Data dictionary](docs/DATA_DICTIONARY.md) and [pipeline](docs/PIPELINE.md)

## Limits

These are reports, not everything that happened. Places are blocks and intersections, never homes. Nothing here measures danger, identifies anyone, or shows cause. The question the project began with, whether someone had called before, can't be answered with public data.

## Next

- Test whether the signal spreads to neighboring blocks.
- Repeat the study with a police department's household-level records, under their privacy rules.
- Add exposure, such as foot traffic or number of homes per block.

## How AI was used

AI tools, including ChatGPT and Claude, wrote much of the code and helped draft and edit the text. The method, tests, and data checks are documented so the results can be verified without trusting the tool that produced them.
