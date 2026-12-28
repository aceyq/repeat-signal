# Frontend

Next.js 16, TypeScript, Tailwind 4. The investigation, `/summary`, and `/method` need no backend. The map and lookup on `/data` call the API in `../backend`.

```bash
npm install
npm run dev        # http://localhost:3000
npm run preview    # the same, on http://localhost:3100
npx tsc --noEmit && npm run lint && npm run build
```

## Pages

| Page | What it is |
|---|---|
| `/` | The investigation: ten chapters, listed in `lib/chapters.ts`. The opening is in `components/intro/`, the rest in `components/look/` |
| `/brief` | The investigation in one minute |
| `/evidence` | Findings published by others, with pages and cautions (`lib/evidence.ts`) |
| `/study` | How the 453 reviews were read, scored, and limited |
| `/research/recurrence` | The first study's story. Old links such as `/#deal` are sent here |
| `/summary` | The first study in about a minute |
| `/method` | Definitions, exclusions, the test, every result |
| `/oversight` | A side experiment: code that checks AI-written sentences against the data. Linked from `/method` |
| `/data` | Neighborhood map, monthly trends, and lookup for all 21 categories |

## Where the numbers come from

The review study's figures are in `data/study/results.json`, written by `research/pipeline`, and read through `lib/study.ts`. For the first study, `data/findings.json` is written by `python -m analysis.run`, and `public/story/*.json` by `python -m analysis.story`. Components read them through `lib/findings.ts` and `lib/field.ts`. `analysis/tests/test_story.py` checks that the story files give back the published results.

The case accounts and other people's published figures are typed in, each with a source and page, in `lib/night.ts`, `lib/known.ts`, `lib/year.ts`, and `lib/evidence.ts`. For the 2014 case, times and wording are in `lib/night.ts` and `components/intro/`, and each is sourced in [`docs/CASE_STUDIES.md`](../docs/CASE_STUDIES.md).

## Design

**One incident, one mark.** The same upright mark is a call in the opening timeline, a burglary in the field, a theft in the guessing grid, an alert, a chapter in the menu, and, twice, the logo.

**Two colors carry meaning.** Orange is what happened. Blue-gray is what chance would produce. City colors appear only on `/data` and `/method`.

**Type.** Newsreader for headlines and large numbers, Public Sans (the U.S. government's web typeface) for reading, IBM Plex Mono for times and record fields.

## The interactive chapters

| Chapter | File in `components/look/` | What the reader does | What they can learn |
|---|---|---|---|
| What did they know? | `board` | Stands with one group at one visit, looks back, then brings every piece together | Information can exist without being where it's needed |
| A year of calls | `year` | Reads any of 37 calls, or drags across the year to count them | One household's calls form a pattern no single call shows |
| Choose a question | `questions` | Picks where to go. What they find is written back into the list | |
| Who already knew? | `field`, `lib/lenses.ts` | Rearranges 453 marks by six questions, selects groups and services | Counts, combinations, and what a missing label means |
| Draw what you expect | `draw` | Draws a line, then sees it beside the reviews | How advice changes as more services knew, and what that doesn't prove |
| What counts as contact | `contact` | Changes the definition | Five studies, five answers |
| Turn the question around | `turn` | Moves the number nobody has, in an invented population | Why deaths alone can't show whether calling helps |
| Can software read this? | `machine`, `lib/claims.ts` | Judges six real answers, then changes the denominator | A real quote can be wrong, and precision depends on how common the answer is |

- **A mark keeps its identity.** `field` and `turn` draw on one canvas and move each mark from where it is, so a fast click changes direction instead of restarting.
- **Nothing is locked.** Every chapter can be scrolled past, and every guess can be skipped.
- **The reader's results stay in memory** (`lib/found.ts`). Nothing is stored or sent.
- **Dragging has a keyboard version.** Chart points and the divider are sliders.
- **Figures come from data.** The marks are in `data/study/records.json`, and a pipeline test checks that they add up to `results.json`.

## The first study's scenes

| Scene | File in `components/story/` unless noted | What the reader does | What they learn |
|---|---|---|---|
| The night | `intro/` | Clicks through eleven documented events, goes back to any mark, then compares what was on record with what the last officers were sent | Each call was known to someone. Together they say something none of them says alone |
| The record | `intro/` | Switches between the account and a record, arranges 12,563 real records, lights up the quick repeats, and inspects one place | What a record drops, and what shows only when rows are compared |
| A hundred thefts | `predict` | Guesses a repeat rate, says what the answer means, then tests that reading | A high repeat rate can be nothing but a busy block |
| Deal the dates again | `deal` | Runs the study's shuffle on real data, once or hundreds of times | How the test works, and how far burglary sits from chance |
| Until the next one | `next-one` | Follows two real blocks with the same count, then picks when to go back | A count hides timing, and the signal fades fast |
| What the totals conceal | `where` | Compares a map of reports with chance | The busiest neighborhoods aren't where the signal is strongest |
| Trying to break it | `doubt` | Explains a doubled count, then tries seven objections | How filing can mislead, and how sturdy the result is |
| Arriving in time | `use` | Reads three proposals and what each would need | What the finding supports, and what is untested |
| Back to that night | `back` | Returns to the opening timeline | What connecting records can and can't do |

## How the introduction works

The introduction is a list of scenes and one number. `lib/night.ts` holds the documented events as data: time, how certain the time is, track, words, source, and the label of the button that leaves it. `lib/intro.ts` turns those into `SCENES` and stores which one the reader is on. The clock, text, timeline, buttons, and site header all read that number.

- **Only the current scene is rendered.** Nothing is hidden with CSS, so a missing stylesheet or a stopped animation can't show a later scene. An earlier version kept all scenes in the page and relied on one CSS rule. When a running dev server served an old stylesheet, every scene appeared at once.
- **The page grid keeps regions apart.** Progress, scene, timeline, and controls are rows in normal flow. If text needs more room, the page gets taller and scrolls.
- **The timeline draws only what it's given,** the events reached so far.
- The ending uses the same timeline with other views.

`npm run test:story` plays the opening in a real browser at twelve sizes, then works every later chapter at six sizes, by mouse, touch, and keyboard, and checks each scene: one scene in the page, the right clock and marks, no overlap, the button on screen. It also covers going back, fast clicks, resizing, refresh, keyboard, touch, reduced motion, larger text, and no stylesheet. It needs a running build on port 3100 and Playwright (`npm install --no-save playwright && npx playwright install chromium`).

`field-canvas.tsx` draws every mark on one canvas and moves each from its old position to its new one. In the shuffle, a mark is one burglary with its date, and dealing sends it to a new slot. `lib/field.ts` counts repeats by the same rule as `analysis/recurrence.py`.

- **Reduced motion:** every change happens at once, with the same content.
- **Keyboard:** arrow keys move through the introduction, timeline marks are buttons, the guessing grid is a slider.
- **Screen readers:** each new scene is announced. Charts have descriptions or a table.
- **No JavaScript:** the documented account appears as ordinary text.
- **Phones:** marks a few minutes apart also get evenly spaced buttons under the timeline.

**After switching branches,** stop the dev server and delete `.next` before starting it again. A server left running can keep serving the old stylesheet.

One trap: a line break after `{value}` in JSX text can swallow the space in the build. Write `{value}{" "}` instead.
