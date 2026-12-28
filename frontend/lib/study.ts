import results from "@/data/study/results.json";

/**
 * Totals from research/pipeline, written by `python3 run.py analyze`. Every figure on the site that
 * comes from this project's own study is read from here. Published findings by others are in evidence.ts.
 */
export const R = results;
export interface Share { k: number; n: number; low: number; high: number }
export type Group = keyof typeof results.groups;
export type Theme = Exclude<keyof typeof results.groups.none, "size" | "marac">;
export type Field = keyof typeof results.scores;

export const LIBRARY = "https://homicide-review.homeoffice.gov.uk/";
export const CODED = "https://www.gov.uk/guidance/search-the-domestic-homicide-review-library";
export const COLLECTED = "December 27, 2026";

export const GROUPS: { id: Group; name: string }[] = [
  { id: "none", name: "No service" },
  { id: "one", name: "One" },
  { id: "two", name: "Two" },
  { id: "three", name: "Three or more" },
];
export const THEMES: { id: Theme; name: string }[] = [
  { id: "rec_multi_agency", name: "Working together" },
  { id: "rec_records", name: "Keeping records" },
  { id: "rec_risk", name: "Spotting risk" },
  { id: "rec_training", name: "Training" },
  { id: "rec_awareness", name: "Raising awareness" },
];
/** Reviews where the library names at least one kind of service that already knew. */
export const KNEW = R.groups.one.size + R.groups.two.size + R.groups.three.size;
export const TOTAL = R.funnel.used;
export const pct = (k: number, n: number) => Math.round((100 * k) / n);
export const num = (n: number) => n.toLocaleString("en-US");
/** Reading order for the machine's results, best first. */
export const FIELDS = (Object.keys(R.scores) as Field[]).sort((a, b) => R.scores[b].rules.precision - R.scores[a].rules.precision);
