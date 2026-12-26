# Frontend

Next.js 16, TypeScript, Tailwind 4. The investigation, `/summary`, and `/method` need no backend. The map and lookup on `/data` call the API in `../backend`.

```bash
npm install
npm run dev        # http://localhost:3000
npx tsc --noEmit && npm run lint && npm run build
```

## Pages

| Page | What it is |
|---|---|
| `/` | The investigation: nine scenes, always dark |
| `/summary` | The whole project in about a minute |
| `/method` | Definitions, exclusions, the test, every result |
| `/data` | Neighborhood map, monthly trends, and lookup for all 21 categories |

## Where the numbers come from

Nothing is typed in by hand. `data/findings.json` is written by `python -m analysis.run`, and `public/story/*.json` by `python -m analysis.story`. Components read them through `lib/findings.ts` and `lib/field.ts`. `analysis/tests/test_story.py` checks that the story files give back the published results.

The 2014 case is the one exception. Its times and wording are in `lib/night.ts` and `components/story/opening.tsx`, and each is sourced in [`docs/CASE_STUDIES.md`](../docs/CASE_STUDIES.md).

## Design

**One incident, one mark.** The same upright mark is a call in the opening timeline, a burglary in the field, a theft in the guessing grid, an alert, a chapter in the menu, and, twice, the logo.

**Two colors carry meaning.** Orange is what happened. Blue-gray is what chance would produce. City colors appear only on `/data` and `/method`.

**Type.** Newsreader for headlines and large numbers, Public Sans (the U.S. government's web typeface) for reading, IBM Plex Mono for times and record fields.

## The scenes

| Scene | File in `components/story/` | What the reader does | What they learn |
|---|---|---|---|
| The night | `opening`, `night-timeline` | Steps through six calls on a timeline drawn to scale | A second call changes what the first one meant |
| The record | `record-to-field`, `field-canvas` | Turns the night into a row, then rows into 12,563 marks, then joins the ones that share a place | What a record drops, and that counting rows hides repeats |
| A hundred thefts | `predict` | Guesses a repeat rate, says what the answer means, then tests that reading | A high repeat rate can be nothing but a busy block |
| Deal the dates again | `deal` | Runs the study's shuffle on real data, once or hundreds of times | How the test works, and how far burglary sits from chance |
| Until the next one | `next-one` | Follows two real blocks with the same count, then picks when to go back | A count hides timing, and the signal fades fast |
| What the totals conceal | `where` | Compares a map of reports with chance | The busiest neighborhoods aren't where the signal is strongest |
| Trying to break it | `doubt` | Explains a doubled count, then tries seven objections | How filing can mislead, and how sturdy the result is |
| Arriving in time | `use` | Reads three proposals and what each would need | What the finding supports, and what is untested |
| Back to that night | `back` | Returns to the opening timeline | What connecting records can and can't do |

## How the pinned scenes work

`stage.tsx` holds a scene in place while its steps go by. The step is always read from the scroll position, so scrolling, the buttons, and the arrow keys move the same thing and can be undone. Nothing takes over the scroll wheel.

`field-canvas.tsx` draws every mark on one canvas and moves each from its old position to its new one. In the shuffle, a mark is one burglary with its date, and dealing sends it to a new slot. `lib/field.ts` counts repeats by the same rule as `analysis/recurrence.py`.

- **Reduced motion:** every change happens at once, with the same content.
- **Keyboard:** arrow keys step through a scene, the guessing grid is a slider, everything else is a button or link.
- **Screen readers:** every step's text stays in the page. Charts have descriptions or a table.
- **No JavaScript:** the scenes unfold into ordinary text.
- **Short phone screens:** the opening timeline drops two lanes that the text already covers (`short:` in `globals.css`).

One trap: a line break after `{value}` in JSX text can swallow the space in the build. Write `{value}{" "}` instead.
