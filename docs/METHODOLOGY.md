# Methodology

**Question.** When something is reported at a place, does it mean more is coming, or is that place just busy?

Reproduce everything with `python -m analysis.run`, then `python -m analysis.story` for the files the site draws. Tests: `python -m pytest analysis/tests`.

## Definitions

- **Event:** one or more reports of the same kind, at the same place, at the same minute.
- **Place:** the finest location each city publishes. Chicago gives a hundred-block, New York a point on a street segment or intersection, San Francisco the nearest intersection. A place is never a household.
- **Repeat within W days:** another event of the same kind at the same place 1 to W days later. Same-day events don't count.
- **Eligible:** an event counts toward window W only if its city's file covers the next W days (right-censoring).

These are three different numbers, and the project keeps them apart: the share of places with a repeat, the share of events at busy places, and the chance that an event is followed by another within W days. The headline uses the third.

## Main test: shuffled dates

Within one city and one kind, the dates are randomly dealt back out to the same events, 499 times. Each place keeps its number of events. Each date keeps its citywide number, which preserves season, weekday, and trend. Only the link between one event's timing and the next is broken. The **ratio** is the real repeat rate divided by the average shuffled rate.

Intervals resample whole places 1,000 times, because events at one place are not independent. They hold the shuffled expectation fixed, so they cover variation between places and not the much smaller simulation error. P-values can't go below 1/500. They are adjusted across 72 tests with Benjamini-Hochberg.

### Repeats within 7 days: real vs. shuffled = ratio (95% interval)

| Kind | Chicago | New York | San Francisco |
|---|---|---|---|
| Burglary | 3.6% vs 1.7% = **2.14×** (1.95–2.35) | 7.4% vs 4.1% = **1.79×** (1.50–2.24) | 10.1% vs 4.7% = **2.15×** (1.93–2.39) |
| Vandalism | 7.4% vs 5.0% = **1.48×** (1.39–1.55) | 6.0% vs 4.1% = **1.47×** (1.42–1.53) | 8.0% vs 5.5% = **1.46×** (1.36–1.58) |
| Vehicle theft | 4.0% vs 3.0% = **1.32×** (1.26–1.39) | 1.6% vs 1.0% = **1.53×** (1.37–1.69) | 5.7% vs 4.8% = **1.18×** (1.09–1.29) |
| Robbery | 4.2% vs 3.2% = **1.30×** (1.19–1.42) | 3.0% vs 2.4% = **1.27×** (1.18–1.35) | 7.9% vs 6.2% = **1.27×** (1.14–1.42) |
| Assault | 15.5% vs 14.4% = **1.08×** (1.06–1.09) | 12.1% vs 10.9% = **1.11×** (1.10–1.13) | 15.5% vs 14.2% = **1.09×** (1.05–1.14) |
| Theft | 26.2% vs 24.4% = **1.08×** (1.06–1.09) | 35.2% vs 33.1% = **1.06×** (1.05–1.07) | 27.1% vs 25.2% = **1.07×** (1.03–1.13) |

## Trying to break it: burglary, ratio within 7 days

| Version | Chicago | New York | San Francisco |
|---|---|---|---|
| Main result | 2.14 (1.95–2.35) | 1.79 (1.50–2.24) | 2.15 (1.93–2.39) |
| Allow for places that change | 1.45 (1.34–1.57) | 1.32 (1.21–1.46) | 1.49 (1.40–1.60) |
| Ignore the next day | 1.91 (1.70–2.12) | 1.64 (1.38–2.04) | 1.76 (1.57–1.98) |
| Count each place once a day | 2.20 (2.00–2.41) | 1.90 (1.60–2.28) | 2.28 (2.07–2.50) |
| Remove the busiest 1% of places | 2.35 (2.10–2.62) | 2.71 (2.50–2.91) | 2.51 (2.31–2.70) |
| Redraw the places | 2.34 (2.09–2.59) | 1.69 (1.45–2.01) | 1.94 (1.77–2.13) |
| First half only | 1.82 (1.61–2.04) | 1.72 (1.41–2.16) | 1.81 (1.57–2.07) |
| Second half only | 2.04 (1.77–2.32) | 1.56 (1.36–1.85) | 2.18 (1.93–2.48) |

"Allow for places that change" is the strictest. It shuffles only within a quarter, so a place that was busier for one season can't produce a signal. It removes more than half of the excess.

The two tests answer different questions, and neither is the "right" one:

| | Main test | Strictest test |
|---|---|---|
| Dates are shuffled | Across the whole period | Only within the same calendar quarter |
| So the comparison allows for | How busy the place is overall, and the city's calendar | Those, and the place's own busier and quieter quarters |
| What is left | All clustering in time, slow or fast | Clustering within a quarter |
| Chicago burglary | 3.6% vs 1.7% = 2.14× | 3.6% vs 2.5% = 1.45× |
| New York burglary | 7.4% vs 4.1% = 1.79× | 7.4% vs 5.6% = 1.32× |
| San Francisco burglary | 10.1% vs 4.7% = 2.15× | 10.1% vs 6.8% = 1.49× |

The real rate is the same in both columns. Only the comparison changes. The main result is best read as an upper figure and the strict one as a lower one, because a burst of related burglaries can itself make a quarter look busy.

The first-half and second-half rows are each shuffled within their own shorter period, so both can fall below the full-period figure.

## Other analyses

- **Concentration.** Places ranked by volume, with cumulative share from a window function, compared with events dropped at random on the same number of places. Places with no events aren't in the files, so concentration is understated.
- **Persistence.** Places are ranked in August 2024 to March 2025 and measured again in the same months a year later. That avoids both season and the regression to the mean that comes from ranking and measuring on the same data.
- **By history.** Burglary ratios for places with 2–3, 4–9, and 10+ burglaries. Grouping by a place's final total is safe here only because the shuffle keeps that same total.
- **Neighborhoods.** Real and expected repeats summed by neighborhood for four kinds, keeping those with at least 8 expected. 206 of 207 are above 1. Correlation of the ratio with volume (both logged): Chicago -0.14, New York -0.08, San Francisco -0.41.
- **Alerts.** Non-overlapping sets of three events within 14 days, in real records and in 199 shuffles using the main test's baseline. For theft the rule fires 44,842 times in the real records and 41,567 times on average in shuffled ones, or 93% as many. This is a comparison of totals under the null model. It doesn't identify which alerts are coincidence, and it doesn't show that 93% of them were false.
- **Domestic-flagged reports.** Chicago only, any of the six kinds, block level.

## Time to the next event

Kaplan-Meier estimates of the chance that a place has seen another event of the same kind, counting unfinished follow-up as unfinished and not as "never".

| | 7 days | 30 | 90 | 180 | 365 |
|---|--:|--:|--:|--:|--:|
| Chicago burglary | 3.6% | 9.6% | 19.2% | 28.5% | 41.1% |
| Chicago vandalism | 7.4% | 19.6% | 37.9% | 53.2% | 70.4% |
| Chicago vehicle theft | 4.0% | 12.6% | 27.6% | 41.9% | 60.3% |
| Chicago robbery | 4.2% | 12.4% | 25.4% | 35.9% | 47.9% |
| Chicago assault | 15.5% | 41.3% | 66.6% | 80.0% | 89.9% |
| Chicago theft | 26.2% | 45.3% | 62.7% | 74.3% | 85.2% |
| New York burglary | 7.3% | 15.0% | 23.9% | 32.3% | 43.0% |
| New York vandalism | 6.0% | 16.3% | 31.7% | 44.2% | 57.5% |
| New York vehicle theft | 1.6% | 5.0% | 11.7% | 18.8% | 29.7% |
| New York robbery | 3.1% | 10.5% | 22.7% | 33.6% | 46.7% |
| New York assault | 12.1% | 32.8% | 55.0% | 68.0% | 79.0% |
| New York theft | 35.2% | 52.5% | 68.3% | 77.7% | 85.7% |
| San Francisco burglary | 10.1% | 22.3% | 37.7% | 50.6% | 65.3% |
| San Francisco vandalism | 8.1% | 22.5% | 41.6% | 56.1% | 70.1% |
| San Francisco vehicle theft | 5.7% | 15.9% | 32.0% | 45.3% | 60.5% |
| San Francisco robbery | 7.9% | 21.4% | 41.9% | 55.0% | 66.0% |
| San Francisco assault | 15.6% | 39.6% | 60.0% | 71.9% | 81.6% |
| San Francisco theft | 27.1% | 49.9% | 69.6% | 80.3% | 89.1% |

## Considered and left out

- **A model predicting where incidents happen next.** It would direct attention to places on the strength of reports alone, and it doesn't answer the question.
- **Moran's I on the public page.** In exploratory work, the ratio clustered weakly between neighboring areas in Chicago and San Francisco and not in New York. That isn't consistent enough to be a finding.
- **Domestic homicides.** Chicago has 87 in the period. That is too few to analyze safely and close to identifying people.
- **Unsupervised clustering of places.** Volume tiers answer the same question and can be explained in one sentence.

## Limits

Reported incidents only. Places, not people. No measure of exposure such as foot traffic or number of homes. People who just filed one report may be quicker to file another. Occurrence dates are sometimes guesses. The data can't separate the same offender returning from a place that is easy to break into. The repeat signal is a statement about timing, not cause.

## Prior research

The pattern isn't new. The U.S. Justice Department's [Analyzing Repeat Victimization](https://popcenter.asu.edu/content/analyzing-repeat-victimization) guide puts the highest repeat-burglary risk in the first week and describes it as quite low after the second month. This project adds a like-for-like test against chance in three U.S. cities on 2024–2026 data.
