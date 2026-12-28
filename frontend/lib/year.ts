/**
 * A year of 911 calls from one Minneapolis household, from Appendix 1 of the city auditor's
 * after-action review (April 22, 2026). The review's text counts 38 calls. Its timeline lists
 * these 37. Pages are the review's printed page numbers. The people are named in the review.
 * They aren't named here.
 */
export const REVIEW_URL = "https://lims.minneapolismn.gov/Download/FileV2/53792/Moturi-Lussier%20After%20Action%20Reviews.pdf";
export const STATED_CALLS = 38;

export interface Call {
  id: number;
  day: string;
  by: "him" | "her";
  what: string;
  came: string;
  page: number;
}
type Row = [day: string, by: "him" | "her", what: string, came: string, page: number];
const ROWS: Row[] = [
  ["2023-10-11", "him", "The neighbor is shouting threats and spraying the house with a sprinkler.", "Officers turned the sprinkler off.", 51],
  ["2023-10-11", "him", "The sprinkler is back on.", "Officers took the hose.", 51],
  ["2023-12-15", "him", "The neighbor is outside and could be arrested on an old warrant.", "Officers knocked. No answer.", 51],
  ["2023-12-21", "him", "An air horn, at 1 a.m.", "It was quiet when officers came.", 51],
  ["2024-02-21", "her", "He shouted at them while they walked their dog.", "Officers took a report, including an earlier threat.", 51],
  ["2024-02-29", "her", "He followed and filmed her.", "Officers added it to the report.", 51],
  ["2024-03-01", "him", "He came at them with a bladed garden tool.", "Officers took a report and knocked. No answer.", 52],
  ["2024-03-11", "him", "Banging bin lids at 4:30 a.m.", "It was quiet when officers came.", 52],
  ["2024-03-11", "him", "The same again, at 11:30 p.m.", "Officers came two hours later and took a report.", 52],
  ["2024-03-14", "him", "Bin lids again, late at night.", "Officers waited ten minutes nearby.", 52],
  ["2024-03-31", "her", "Feces pushed through the mail slot.", "Officers took a report.", 52],
  ["2024-03-31", "her", "An hour later: when are officers coming?", "They came about three and a half hours after the first call.", 52],
  ["2024-04-05", "him", "Objects thrown from an upstairs window hit him.", "Officers took a report and watched for 15 minutes.", 52],
  ["2024-04-09", "him", "Feces in the mail slot and the yard.", "Officers took a report.", 53],
  ["2024-04-09", "him", "Two hours later: when are officers coming?", "Officers came and took the report.", 53],
  ["2024-04-22", "him", "Threatened with a metal pole.", "Officers took a report.", 53],
  ["2024-05-02", "him", "Approached and insulted. He says he has a court order.", "Officers watched the house for about an hour.", 53],
  ["2024-05-23", "him", "The neighbor is outside and could be arrested now.", "Officers came two and a half hours after the last of three calls.", 53],
  ["2024-05-23", "him", "An update on where the neighbor is.", "Still waiting.", 53],
  ["2024-05-23", "him", "Another update.", "By the time officers came, the neighbor had gone in.", 53],
  ["2024-05-28", "him", "More threats.", "Officers took a report.", 53],
  ["2024-05-30", "her", "The neighbor is outside, shouting at her.", "He was gone when officers came.", 53],
  ["2024-06-11", "him", "Spat on while mowing. Then he saw a knife.", "Officers took a report.", 53],
  ["2024-06-16", "him", "Feces dumped in the yard.", "Officers took a report.", 53],
  ["2024-06-25", "him", "Paint and feces dumped in the yard.", "Officers saw the neighbor in his doorway. He went back in.", 53],
  ["2024-06-30", "him", "Feces again, against the court order.", "Officers phoned him.", 54],
  ["2024-07-02", "him", "A camera caught it happening again.", "Officers took a report.", 54],
  ["2024-07-02", "him", "A knife pointed at him, and a threat to kill.", "Officers took a report.", 54],
  ["2024-07-02", "him", "A threat to kill her, too.", "Officers came back. Felony charges followed.", 54],
  ["2024-07-10", "him", "Urine poured along the property line.", "An officer wrote a citation and taped it to the neighbor's door.", 54],
  ["2024-07-17", "him", "Feces in the yard.", "No one had come after five hours.", 54],
  ["2024-07-17", "him", "Five hours later: when are officers coming?", "Officers came an hour later.", 54],
  ["2024-07-24", "him", "Shouting from a window at 4:50 a.m.", "Officers came about four hours later.", 54],
  ["2024-07-30", "him", "Feces in the yard.", "No officers were free. The call was closed.", 54],
  ["2024-08-08", "him", "Banging on windows, a knife, a threat to kill.", "Officers took a report.", 54],
  ["2024-10-08", "him", "Slurs, and slashing movements with a knife.", "Officers took a report and knocked. No answer.", 54],
  ["2024-10-14", "him", "The neighbor pointed a gun at him.", "Officers took a report. It wasn't escalated.", 54],
];
export const CALLS: Call[] = ROWS.map(([day, by, what, came, page], id) => ({ id, day, by, what, came, page }));

export interface Moment {
  id: string;
  title: string;
  body: string;
  page: string;
  /** Calls lit while this moment is showing. */
  calls: (c: Call) => boolean;
  mark?: string;
}
const on = (...days: string[]) => (c: Call) => days.includes(c.day);
export const MOMENTS: Moment[] = [
  { id: "first", title: "Two calls on the day they met the neighbor", body: "A couple had just moved in. An argument about a tree became threats and racist abuse, by their account, on the same day. Police already had a warrant out for the neighbor on an earlier complaint.", page: "4 to 5", calls: on("2023-10-11") },
  { id: "chance", title: "In April, officers had him outside", body: "A neighbor reported a fight. That day a court had issued a restraining order, and an email had told officers about it. The ones who came hadn't seen it yet. He walked back into his house. The review calls it the only clear opportunity to arrest him outside.", page: "5, 15", calls: () => false, mark: "2024-04-08" },
  { id: "wait", title: "In May, three calls to say he's outside", body: "The couple were told he could only be arrested outside his home. So they called when he came out, and called twice more with updates. Officers arrived two and a half hours after the last one.", page: "9, 53", calls: on("2024-05-23") },
  { id: "charges", title: "In July, felony charges, and still no arrest", body: "Officers went past or watched the house more than 20 times, by their own estimate. Those visits were short, and not all were written down. None led to an arrest.", page: "6, 11 to 12", calls: on("2024-07-02"), mark: "2024-07-10" },
  { id: "gun", title: "In October, a gun", body: "He called to say the neighbor had aimed a gun at him. The report wasn't given to an investigator, raised with commanders, or sent to prosecutors.", page: "6, 11, 15", calls: on("2024-10-14") },
  { id: "shot", title: "Nine days later, he was shot. He survived.", body: "Prosecutors charged the neighbor the next day. A court has since found him not competent to stand trial, so nothing has been proved against him.", page: "6 to 7, 55", calls: () => false, mark: "2024-10-23" },
  { id: "credit", title: "What the review credits, and what it asks for", body: "One officer kept coming back between calls, when his shifts allowed. Another gave out his direct number. The review asks for a system that groups calls from one address by itself, and a rule for when enough calls mean someone must step in.", page: "10 to 11, 17 to 18", calls: () => true },
];
