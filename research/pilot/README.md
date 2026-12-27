# Pilot

Feasibility checks for the proposed pivot. They show what the sources can support. They are not findings.

- `sf_call_types.csv`: counts by type from San Francisco's [dispatched calls](https://data.sf.gov/d/2zdj-bwza), read 26 December 2026.
- `sf_week.csv`: every domestic violence call from 6 to 12 October 2025, its closing code, and whether its call number appears in the public [incident reports](https://data.sf.gov/d/wg3w-h783). Call numbers are replaced with row numbers.
- `dhr_pilot.csv`: the first eight reviews listed in the UK [Domestic Homicide Review Library](https://homicide-review.homeoffice.gov.uk/), in its own order. An AI model extracted the answers with a quote for each. Claude checked whether each quote supports its code, but not against the PDF. Only the first 100,000 characters of each review were read, so all eight were incomplete.
