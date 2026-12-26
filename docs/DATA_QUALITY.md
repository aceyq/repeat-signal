# Data quality

Generated from `analysis/output/results.json` after a full run. Every source row is in the ledger, and a failed check stops the run before anything is written.

## Where every row went

| Outcome | Chicago | New York | San Francisco |
|---|--:|--:|--:|
| Kept | 360,216 | 550,532 | 80,833 |
| Extra offense code or duplicate row | 1 | 0 | 39,182 |
| Outside the complete date range | 15 | 0 | 296 |
| Not one of the six kinds studied | 114,709 | 434,908 | 67,680 |
| No usable location | 0 | 5 | 3,740 |
| **Rows in the source file** | **474,941** | **985,445** | **191,731** |

## Checks

| Check | Result | Detail |
|---|---|---|
| chicago: every source row is accounted for | pass | 474,941 in, 474,941 in the ledger |
| nyc: every source row is accounted for | pass | 985,445 in, 985,445 in the ledger |
| sf: every source row is accounted for | pass | 191,731 in, 191,731 in the ledger |
| Collapsing reports into events loses none | pass | 991,581 reports, 991,581 inside events |
| One row per event | pass | 0 duplicates |
| One row per report after de-duplication | pass | 1,612,934 rows, 1,612,934 ids |
| Every event falls inside its city's date range | pass | 0 outside |
| No negative gaps between events | pass | 0 negative |
| No next event falls after the data ends | pass | 0 impossible |
| Coordinates fall inside their city | pass | 0 outside |
| Every mapped label exists in the data | pass | 0 unused labels |
| Sexual offenses are excluded (New York places them at police stations) | pass | 0 present |
| Concentration curves end at 100% | pass | 1.000000 |

## Problems found in the sources, and what was done

1. **San Francisco publishes one row per offense code, not per report.** Its 191,731 rows are 152,549 reports. A report with three codes would look like three incidents at one place at one time. `sql/01_reports.sql` keeps one row per report. The public counts on `/data` still use source rows, and the page says so.
2. **Chicago changed what it files as burglary.** "Burglary from motor vehicle" went from 2 reports in July 2024 to 1,066 in May 2026. New York and San Francisco file these as theft, so they are counted as theft here. Before this fix Chicago's burglary total appeared to double.
3. **San Francisco missing-person reports were mapped to kidnapping** in this project's own category list. Fixed in `scripts/category_mapping.py` and in the committed totals.
4. **The trend chart drew a partial month as a full one.** The API skipped the current month by today's date instead of the download date. Fixed in `backend/app/routers/trends.py`.
5. **The lookup tool stopped at 20,000 rows,** the API's limit, so Chicago showed 384,297 incidents and not 474,941. It now reads every page.
6. **New York places sexual offenses at the police station** to protect victims: about 18,000 reports sit on roughly 80 points. They are not used in any place-level analysis.
7. **The last days of a file are thin.** Chicago's final date has 15 reports against a usual 600 or so, so it is dropped.
8. **Dates pile up on the 1st of the month,** probably where the exact day is unknown. The shuffle keeps each date's citywide total, so this affects the real and shuffled rates alike.

## Not resolved

- Some New York locations appear with slightly different coordinates. Rounding to four decimals (about 10 m) merges most of them. The 100 m grid check in the robustness tests shows the result doesn't depend on it.
- San Francisco can file a follow-up report on an earlier case as a new report. The downloaded columns don't include the case number that would link them. Reports at the same place, kind, and minute are merged, which catches those that reuse the original time.
