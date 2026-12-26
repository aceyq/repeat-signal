/**
 * The San Francisco case in the opening and the ending. Every line is from the city's
 * Domestic Violence Death Review Team pilot report (2023); see docs/CASE_STUDIES.md for what
 * was checked and where other accounts differ. The report doesn't name the people involved,
 * and neither does this project.
 *
 * Minutes are counted from midnight on October 9, 2014. `about` marks a time the report gives
 * only in relation to another one ("within minutes"), which is drawn as an outline.
 */
export const REPORT_URL =
  "https://www.sf.gov/sites/default/files/2023-06/2023%20San%20Francisco%20Domestic%20Violence%20Death%20Review%20Team%20(DVDRT)%20Pilot%20Report.pdf";

const pm = (h: number, m: number) => (h + 12) * 60 + m;
const am = (h: number, m: number) => (h + 24) * 60 + m;

export const NIGHT = { from: pm(8, 0), to: am(5, 15) };
/** Her six calls. The last two are both logged at 4:00. */
export const CALLS = [pm(8, 37), pm(9, 14), pm(9, 33), pm(10, 10), am(4, 0), am(4, 0)];
export const ROOMMATE = pm(9, 19);
export const VISITS = [
  { at: pm(9, 36), about: true },
  { at: pm(10, 20), about: false },
  { at: am(4, 3), about: true },
];
export const CUSTODY = { from: pm(11, 30), to: am(3, 41) };
export const KILLING = am(4, 55);

export function clock(minutes: number): [string, string] {
  const m = Math.round(minutes) % 1440;
  const h = Math.floor(m / 60);
  return [`${h % 12 || 12}:${String(m % 60).padStart(2, "0")}`, h < 12 ? "a.m." : "p.m."];
}

export function gapText(minutes: number) {
  const h = Math.floor(minutes / 60);
  return h ? `${h} hr ${minutes % 60} min` : `${minutes} min`;
}
