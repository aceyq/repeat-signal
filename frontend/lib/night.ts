/**
 * The San Francisco case in the opening and the ending, as structured events. Every line is
 * from the city's Domestic Violence Death Review Team pilot report (2023); see
 * docs/CASE_STUDIES.md for what was checked and where other accounts differ. The report
 * doesn't name the people involved, and neither does this project.
 *
 * Minutes are counted from midnight at the start of October 9, 2014.
 */
export const REPORT_URL =
  "https://www.sf.gov/sites/default/files/2023-06/2023%20San%20Francisco%20Domestic%20Violence%20Death%20Review%20Team%20(DVDRT)%20Pilot%20Report.pdf";

const pm = (h: number, m: number) => (h + 12) * 60 + m;
const am = (h: number, m: number) => (h + 24) * 60 + m;

export const NIGHT = { from: pm(8, 0), to: am(5, 15) };
export const MIDNIGHT = 24 * 60;

export type Track = "her" | "roommate" | "police" | "cell" | "end";
export const TRACKS: { key: Exclude<Track, "end">; name: string }[] = [
  { key: "her", name: "Her calls" },
  { key: "roommate", name: "A roommate's call" },
  { key: "police", name: "Police visits" },
  { key: "cell", name: "He is in a cell" },
];

export interface NightEvent {
  id: string;
  track: Track;
  /** The time on the clock. */
  clock: number;
  /** Said before the clock when the report gives a time only roughly, or only relative to another. */
  roughly?: string;
  /** Where the mark sits. An event timed only as "within minutes" sits just after its call and is drawn as an outline. */
  at: number;
  until?: number;
  /** How many of her calls this event is. */
  calls?: number;
  type: string;
  /** Time since an earlier event, worked out from the two clocks when both are stated. */
  since?: { event: string; words: string };
  /** Used in place of `since` when no number can honestly be given. */
  sinceWords?: string;
  headline?: string;
  /** Words the report prints in quotation marks. */
  quote?: { text: string; by: string };
  body: string;
  source: string;
  /** What the button that leaves this event says. */
  next: string;
}

export const EVENTS: NightEvent[] = [
  {
    id: "call-1",
    track: "her",
    clock: pm(8, 37),
    at: pm(8, 37),
    calls: 1,
    type: "Her first call to 911",
    headline: "She and her ex-boyfriend are fighting. She has asked him to leave.",
    body: "Before she hangs up, she says that he's leaving and she doesn't need police.",
    source: "Chronology, 8:37 p.m.",
    next: "Continue the night",
  },
  {
    id: "call-2",
    track: "her",
    clock: pm(9, 14),
    at: pm(9, 14),
    calls: 1,
    type: "Her second call",
    since: { event: "call-1", words: "after her first call" },
    headline: "He won't stop ringing the doorbell.",
    body: "He has been drinking all day, she says, and they had fought the night before. This time she agrees to talk to officers.",
    source: "Chronology, 9:14 p.m.",
    next: "Someone else calls",
  },
  {
    id: "roommate",
    track: "roommate",
    clock: pm(9, 19),
    roughly: "About",
    at: pm(9, 19),
    type: "A roommate's call",
    since: { event: "call-2", words: "after her second call" },
    headline: "A roommate says he is trying to break in, and that he is scaring her.",
    body: "Two people in the apartment have now called 911.",
    source: "Chronology, “five minutes later”",
    next: "She calls again",
  },
  {
    id: "call-3",
    track: "her",
    clock: pm(9, 33),
    at: pm(9, 33),
    calls: 1,
    type: "Her third call",
    since: { event: "call-2", words: "after her second call" },
    headline: "She says she is more afraid.",
    body: "The call-taker tells her that officers are there.",
    source: "Chronology, 9:33 p.m.",
    next: "Police arrive",
  },
  {
    id: "visit-1",
    track: "police",
    clock: pm(9, 33),
    roughly: "Soon after",
    at: pm(9, 37),
    type: "The first police visit",
    sinceWords: "Within minutes. The report gives no exact time.",
    headline: "Two officers find him sitting outside her front door.",
    body: "He has no weapon, and the door isn't damaged. He agrees to stay with a relative across the bay. The officers watch him walk away.",
    source: "Chronology, first visit",
    next: "Continue the night",
  },
  {
    id: "call-4",
    track: "her",
    clock: pm(10, 10),
    at: pm(10, 10),
    calls: 1,
    type: "Her fourth call",
    since: { event: "call-3", words: "after her third call" },
    quote: {
      text: "getting a little bit more, um, scared, because it's an escalating domestic violence situation.",
      by: "Her words to 911",
    },
    body: "He has come back, and he is pounding on the door.",
    source: "Chronology, 10:10 p.m., quoting the call",
    next: "Police return",
  },
  {
    id: "visit-2",
    track: "police",
    clock: pm(10, 20),
    at: pm(10, 20),
    type: "The second police visit",
    since: { event: "call-4", words: "after her fourth call" },
    headline: "The same two officers come back and arrest him.",
    body: "They note that he is more intoxicated. They don't find grounds for a domestic violence arrest, so the charge is public intoxication.",
    source: "Chronology, 10:20 p.m.",
    next: "Follow him to the jail",
  },
  {
    id: "cell",
    track: "cell",
    clock: am(3, 41),
    at: pm(11, 30),
    until: am(3, 41),
    type: "A sobering cell, then release",
    headline: "He is held for a little over four hours, then let go.",
    body: "He goes into the cell at 11:30 p.m. At 3:41 a.m. he is handed his belongings and allowed to leave.",
    source: "Chronology, 11:30 p.m. and 3:41 a.m.",
    next: "Continue the night",
  },
  {
    id: "calls-5-6",
    track: "her",
    clock: am(4, 0),
    at: am(4, 0),
    calls: 2,
    type: "Her fifth and sixth calls",
    since: { event: "call-4", words: "after her fourth call" },
    headline: "He has phoned her. He is on his way back.",
    body: "She calls 911 twice. She says she plans to ask a court for a restraining order that morning.",
    source: "Chronology, 4:00 a.m.",
    next: "Police arrive",
  },
  {
    id: "visit-3",
    track: "police",
    clock: am(4, 0),
    roughly: "Soon after",
    at: am(4, 3),
    type: "The third police visit",
    sinceWords: "Within three minutes of her calls.",
    headline: "Different officers come. They have been sent one text.",
    quote: { text: "heads up – we've been there before", by: "From an officer who recognized the address" },
    body: "They stand by while he collects some belongings, and they tell him not to come back.",
    source: "Chronology, third visit",
    next: "Continue the night",
  },
  {
    id: "end",
    track: "end",
    clock: am(4, 55),
    roughly: "About",
    at: am(4, 55),
    type: "The last entry",
    since: { event: "calls-5-6", words: "after her last calls" },
    headline: "He came back into the apartment and shot her, then himself. They both died.",
    body: "She had called 911 six times that night.",
    source: "Chronology, about 4:55 a.m.",
    next: "Look at the whole night",
  },
];

export const eventById = (id: string) => EVENTS.find((e) => e.id === id)!;

export function clockText(minutes: number): [string, string] {
  const m = Math.round(minutes) % 1440;
  const h = Math.floor(m / 60);
  return [`${h % 12 || 12}:${String(m % 60).padStart(2, "0")}`, h < 12 ? "a.m." : "p.m."];
}
export const dateText = (minutes: number) => (minutes < MIDNIGHT ? "Thursday, October 9, 2014" : "Friday, October 10, 2014");

export function durationText(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const hours = h ? `${h} hour${h === 1 ? "" : "s"}` : "";
  const rest = m ? `${m} minute${m === 1 ? "" : "s"}` : "";
  return [hours, rest].filter(Boolean).join(" ");
}
export function shortDuration(minutes: number) {
  const h = Math.floor(minutes / 60);
  return h ? `${h} hr ${minutes % 60} min` : `${minutes} min`;
}

/** Minutes the elapsed-time ruler shows for an event, or null when the report gives no figure. */
export function elapsed(e: NightEvent): { minutes: number; words: string } | null {
  if (e.until) return { minutes: e.until - e.at, words: "in the cell" };
  if (!e.since) return null;
  return { minutes: e.clock - eventById(e.since.event).clock, words: e.since.words };
}
