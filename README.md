# Repeat Signal

**When someone repeatedly asks for help, what happens between the first call and the last?**

An interactive investigation of two American cases and 453 published reviews of killings by a partner in England and Wales, and of how far software can be trusted to read them.

**[repeat-signal.vercel.app](https://repeat-signal.vercel.app/)**

Readers rearrange the 453 reviews themselves, draw what they expect before seeing it, stand with one group of officers at a time, and check the software's answers. Short on time? [Read it in one minute](https://repeat-signal.vercel.app/brief).

## What it found

- **In 270 of 453 reviews (60%), at least one service already knew the person responsible as an abuser.** In 140, three or more kinds of service knew. Police were the most common, in 244.
- **The more services knew, the more often reviewers asked them to work together:** 51% of reviews when no service knew, 88% when three or more did. The gap holds among reviews of similar length. It's a pattern, not a cause.
- **In 80 reviews, software found a sentence that counts the police contacts.** The middle value is 5 and the highest is 61. Most reviews never state a total.
- **A real quote can still be the wrong answer.** 2,759 of 2,761 extracted quotes were on the page they cited. For whether police knew of the abuse, a yes matched the official label 80% of the time. For probation it was 28%.

The first two come from labels the UK Home Office [assigns by hand](https://www.gov.uk/guidance/search-the-domestic-homicide-review-library). The last two come from this project's own extraction. These are all fatal cases, so nothing here says how often asking for help works.

## How it works

```
library.py   699 reviews and their official labels, then 453 PDFs
text.mjs     25,931 pages of text
rules.py     eleven questions, each answered with a sentence and page, or "unknown"
checks.py    every quote looked up again by separate code
learn.py     a second reader: word counts and logistic regression
score.py     precision, recall, kappa and intervals on 182 held-out reviews
db.py        SQLite with constraints and data-quality rules that stop the run
report.py    totals for the site
```

The rules were final before the held-out reviews were scored. A language model is ready as a third reader and has never been run. Details, limits, and how to rerun it: [research/pipeline](research/pipeline/README.md).

## The first study: does one burglary make another more likely?

The project began with 969,671 reported incidents in Chicago, New York, and San Francisco. [The full story](https://repeat-signal.vercel.app/research/recurrence) and [the one-minute version](https://repeat-signal.vercel.app/summary) are still online.

![The title, drawn with 12,563 marks, one for each burglary Chicago recorded in two years](docs/images/title.png)

### Questions

1. After an incident, how often is there another of the same kind at the same place?
2. How much of that would happen anyway, because some places are busy?
3. For which kinds does timing carry information, and for how long?
4. Does the answer hold in three cities, and does it survive attempts to break it?
5. If someone acted on this, what should they do differently?

### What it found

- **Most repetition is ordinary.** After a theft on a Chicago block, there's a 45.4% chance of another within 30 days. With the dates shuffled at random, it's 44.1%.
- **Burglary is different, in all three cities.** Another within a week is 1.79× (New York) to 2.15× (San Francisco) as likely as chance. The next day it's 2.6× to 4.7×, and it is close to 1× after two months.
- **It's strongest where nobody is looking.** Places with only two or three burglaries on record show the largest effect.
- **Simple alerts mostly track busy places.** A rule that flags three thefts at a place in two weeks fires 93% as often when the dates are shuffled. That is an estimate for the whole group. It doesn't mean 93% of individual alerts were false.
- **Under the strictest test, burglary is 1.3× to 1.5×.** That version also allows for places having good and bad seasons (see [Method](#method)).

A repeat is still uncommon. Of every 1,000 Chicago burglaries, 36 were followed by another on the block within a week, against 17 by chance.

![Every Chicago burglary grouped by place, with 448 quick repeats lit, beside 101 shuffles that never reach that number](docs/images/deal.png)

### The data

| City | Source | Rows |
|---|---|---|
| Chicago | [Crimes, 2001 to Present](https://data.cityofchicago.org/d/ijzp-q8t2) | 474,941 |
| New York | NYPD Complaint Data, [historic](https://data.cityofnewyork.us/d/qgea-i56i) and [current year](https://data.cityofnewyork.us/d/5uac-w243) | 985,445 |
| San Francisco | [Police Incident Reports, 2018 to Present](https://data.sfgov.org/d/wg3w-h783) | 191,731 |

July 2024 to mid-2026. The 1,652,117 rows become 1,612,934 reports, because San Francisco publishes one row per offense. Of those, 991,581 are the six kinds studied: burglary, vandalism, vehicle theft, robbery, assault, and theft. After exclusions, that leaves 969,671 incidents at 109,653 places. Every excluded row is counted, with a reason, in [Data quality](docs/DATA_QUALITY.md).

The opening follows one documented night from a [San Francisco city report](docs/CASE_STUDIES.md). It isn't matched to anything in the data.

### Method

A busy place repeats often without any pattern. So the test keeps every place's count and every date's count, shuffles which goes with which 499 times, and compares the real repeat rate with the shuffled one. The ratio is how far timing goes beyond busyness. Intervals come from resampling whole places.

**Why burglary has two numbers.** The main test shuffles dates across the whole two years, so the comparison allows for how busy a place is overall. It gives about 2×. But a place can have a bad few months, and the main test counts that as repetition too. The strictest test shuffles only within the same three months. The real rate doesn't change (3.6% in Chicago), but the comparison rate rises from 1.7% to 2.5%, so the ratio falls to 1.3× to 1.5×. The first number measures all clustering in time. The second measures what is left after a place's better and worse seasons. Six more versions are in [Methodology](docs/METHODOLOGY.md).

![The opening timeline: her fourth call to 911, at 10:10 p.m., with her earlier calls and the first police visit marked](docs/images/night.png)

### Pipeline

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
| Analysis | DuckDB SQL, Python, NumPy, pandas, Numba, Shapely |
| Site | Next.js, TypeScript, Tailwind, Canvas, D3, Framer Motion, MapLibre |
| Data API for `/data` | GeoPandas, FastAPI, SQLAlchemy, PostgreSQL |
| Hosting | Vercel, Render, Neon |

### Run it

```bash
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt

python scripts/run_pipeline.py      # downloads about 1.65M rows, then builds the /data tables
python -m analysis.run              # the study, about 6 minutes
python -m analysis.story            # data the site draws, about a minute
python -m pytest analysis/tests     # 29 tests

cd frontend && npm install && npm run dev
npm run test:story                  # plays the whole site in a real browser (needs Playwright)
```

A fresh download will move the dates. Update `WINDOWS` in `analysis/warehouse.py` to match, and expect slightly different numbers. Raw files aren't in git because of their size.

The site needs only the committed JSON. The map and lookup on `/data` also need the API ([backend/README.md](backend/README.md)).

### Read more

- [Methodology](docs/METHODOLOGY.md): definitions, the test, every result, and what was left out
- [Data quality](docs/DATA_QUALITY.md): the row ledger, the checks, and the problems found in the sources
- [The documented case](docs/CASE_STUDIES.md): where every detail of the opening comes from, and what was left out
- [Ethics and limits](docs/ETHICS.md)
- [Architecture](docs/ARCHITECTURE.md), and [how each scene of the site works](frontend/README.md)
- [Data sources](docs/DATA_SOURCES.md), [data dictionary](docs/DATA_DICTIONARY.md), and [the `/data` pipeline](docs/PIPELINE.md)

## Limits and ethics

Reviews follow deaths, so they can't show how often help works, that a service failed, or that sharing information would have changed an ending. The UK totals aren't combined with American cases. No review is named or listed on the site, and nothing here should be used to score a person's risk.

For the first study: These are reports, not everything that happened. Places are blocks and intersections, never homes. Nothing here measures danger, identifies anyone, scores anyone's risk, or shows cause. No location finer than a neighborhood appears on the site. The question the project began with, whether someone had called before, can't be answered with public data.

## Next

- Test whether the signal spreads to neighboring blocks.
- Repeat the study with a police department's household-level records, under their privacy rules.
- Add exposure, such as foot traffic or number of homes per block.

## Credits and AI use

Repeat Signal was developed by Acelynn Qiao using AI-assisted development and research workflows. AI tools contributed substantially to software implementation, document processing, statistical analysis, writing, and visual design. The project's research direction and editorial goals were established by Acelynn. The method, tests, and data checks are documented so the results can be verified without trusting the tool that produced them.

A side experiment tests AI-written sentences against the data with ordinary code: [the page](https://repeat-signal.vercel.app/oversight) and [how it works](docs/AI_OVERSIGHT.md).
