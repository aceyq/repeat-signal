# Checking the AI

This is a side experiment, separate from the main study. AI tools helped write this project's code, and Claude (Anthropic) wrote the test sentences on the `/oversight` page and helped write the checker. This document explains what is checked, how, and what the checks can't do.

## The claim checker

`scripts/ai_checks/checker.py` takes a sentence and returns one of three answers.

| Answer | Meaning |
|---|---|
| `pass` | Every number matches the data and no wording rule is broken |
| `block` | A number is wrong, a month is incomplete, or the wording breaks a rule |
| `human` | The checker can't tell what to compute, so a person decides |

It uses fixed rules and no AI model, so the same sentence and data always give the same answer. It works in this order:

1. **Wording.** Blocks claims about causes, proof, safety, or the future. These follow [ETHICS.md](ETHICS.md).
2. **Meaning.** Finds the cities, category, months, and direction named in the sentence.
3. **Dates.** Blocks comparisons that use a partial or missing month.
4. **Numbers.** Recomputes the figure and compares it, to as many decimals as the sentence uses.

Anything it doesn't recognize goes to a person. It never passes a sentence by default.

## The test

`claims.json` holds 12 real drafts and 12 sentences with an error planted on purpose.

- **Planted errors:** 10 of 12 stopped (9 blocked, 1 sent to a person).
- **Real drafts:** 10 passed, 2 sent to a person, 0 wrongly blocked.

**This is a demonstration, not a benchmark.** It is small, and the same AI wrote the sentences and helped write the checker. The checker was also adjusted once after its first run: it read "add up" and "makes up" as claims that something rose, which sent two sentences to a person that it could have checked.

**What it missed.** Both misses have correct numbers and a wrong conclusion. One compares totals from unequal time periods. The other treats a count as a risk. Matching numbers can't catch that, which is why a person signs off.

## Human sign-off

`python -m scripts.ai_checks.review` shows each draft with the checker's result and asks for approve or reject. The decision is saved in `reviews.json` with a name, a date, and the exact wording. Editing the sentence later cancels its approval.

## Data checks

`scripts/ai_checks/monitor.py` runs whenever the site's data is rebuilt. If any check fails, `build_site_data.py` writes nothing. "Watch" marks figures that are real but easy to misread.

These checks run when someone rebuilds the data. They are not a live service watching the site.

## Problems found while building this (2026-12-25)

1. **Missing people counted as kidnappings.** Fixed in the category mapping and the committed table. The live database is a separate copy and needs `backend/sql/correct_sf_missing_person.sql` as well. See [PIPELINE.md](PIPELINE.md).
2. **Partial month charted as a full one.** `/api/trends/monthly` skipped the current calendar month instead of the month the data was downloaded, so from August 2026 the chart showed San Francisco at 427 reports for July. Fixed.
3. **New York's data ends in March 2026,** three months before the other cities. This is a limit of the source at download time. The trend chart now says so.

Later resolved: reported burglaries in Chicago roughly doubled year over year in spring 2026. The main study traced most of that to car break-ins being filed as burglary ([DATA_QUALITY.md](DATA_QUALITY.md)). The checker had passed a sentence saying burglaries rose 103.8%, and the human reviewer rejected it. The number was right and the impression was wrong.

## When the pipeline is re-run

Update the download dates in `scripts/ai_checks/coverage.py` and `backend/app/routers/trends.py`, and `EXPECTED_TOTAL` in `monitor.py`. Then rebuild the site data, which will re-check every sentence against the new figures.
