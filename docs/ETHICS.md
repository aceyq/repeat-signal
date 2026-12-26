# Ethics and limits

Police reports describe things that happened to people. These are the rules the project follows, and what its data can't say.

## What it won't do

- **Identify anyone.** The cities publish locations by block, intersection, or approximate point. The project doesn't try to reverse that, and it never matches a documented case to a row.
- **Score people, homes, or places.** There is no prediction, ranking of addresses, or list of where to patrol.
- **Call a place dangerous.** A map of reports shows where people are, who reports, and how a city files, along with where things happen.
- **Compare people by race, sex, or age.** New York's file includes those fields for suspects and victims. They aren't used in the study, stored in the database, or shown on the site.
- **Say why something repeats.** Timing alone can't show cause.

## What the data can't show

- **Only reports are here.** Many incidents are never reported, and that varies by place and by kind.
- **A place isn't a household.** A repeat on a block is often a neighbor. Nothing here can tell whether it was the same home or the same people.
- **Reporting can change after an incident.** Someone who has just been burgled may report the next thing faster.
- **Cities file differently.** Similar labels can cover different things. The study compares each city with its own shuffled records, not with the others' raw rates.
- **Filing changes over time.** One change in Chicago nearly produced a false result. See [Data quality](DATA_QUALITY.md).
- **There are no 911 calls.** The question the project began with, whether someone had called before, can't be answered from these files.

## Protecting places

- No address, block, or intersection appears on the site or in any file it loads.
- `frontend/public/story/field.json` has the dates of Chicago burglaries grouped by place, with no name, order, or location. The four example blocks use days since their first burglary, not dates.
- The neighborhood map shows totals for whole neighborhoods and leaves out those with too few incidents to measure.

## Telling the documented case

The site names nobody, uses only what the city's report states, and says before it starts that it includes domestic violence and a killing. A reader can leave at any point, and a hotline is listed at the end. [The documented case](CASE_STUDIES.md) lists every detail and what was left out.

## Using the finding

Following up soon after a burglary is meant as an offer of help. It isn't grounds to stop, search, or watch people nearby. None of the site's suggestions has been tested, and each says what would have to be true for it to work.
