/**
 * What the officers at each of the three visits had been told, and what the city's review later
 * established. Page numbers are the review's own. Each line was checked against the page.
 */
export type Had = "knew" | "some" | "missing" | "later";
export interface Fact {
  id: string;
  /** One state per visit. "later" means it hadn't happened yet. */
  had: [Had, Had, Had];
  /** What the officers had at the time, when they had some or all of it. */
  then?: string;
  /** What the review says. */
  now: string;
  why?: string;
  page: string;
}
export interface Visit {
  time: string;
  title: string;
  did: string;
  page: string;
}

export const VISITS: Visit[] = [
  { time: "After 9:33 p.m.", title: "First visit", did: "Two officers searched him, found no weapon, and spoke to him and to her separately. She was satisfied with him leaving. They watched him walk away.", page: "24 to 25" },
  { time: "10:20 p.m.", title: "Second visit", did: "The same officers searched him and his bag. They saw no grounds for a domestic violence arrest, so they took him in for being drunk in public, to give the two of them time apart.", page: "26" },
  { time: "After 4:00 a.m.", title: "Third visit", did: "Different officers came within three minutes. They searched him, stood by while he collected his things, and told him he'd be arrested if he came back.", page: "27 to 28" },
];

export const FACTS: Fact[] = [
  { id: "split", had: ["knew", "knew", "knew"], now: "They had broken up, and she had asked him to leave.", page: "29" },
  { id: "calm", had: ["knew", "knew", "knew"], now: "He was calm with officers every time, and she told them he hadn't hurt her.", page: "29" },
  { id: "history", had: ["missing", "missing", "missing"], now: "Police had been told he was violent toward her in 2009 and 2012.", why: "It was in the records, but officers had to search for it. It wasn't sent to them.", page: "29 to 30" },
  { id: "calls", had: ["missing", "knew", "some"], then: "One text said they'd been there before. He told them the rest.", now: "She kept calling. The first visit came after her third call, and the third after her sixth.", why: "Dispatchers didn't tell the first officers it was her third call of the day.", page: "27, 38, 42" },
  { id: "voice", had: ["missing", "missing", "missing"], now: "She sounded more afraid on the phone than she did at the door.", why: "Officers aren't usually given the audio of a call.", page: "29" },
  { id: "poison", had: ["some", "some", "missing"], then: "One officer had been told that he put rat poison in her food. She said he hadn't.", now: "A roommate said he put rat poison in her food. Later tests found it there.", why: "The officer who was told didn't pass it on.", page: "24 to 25, 31" },
  { id: "gun", had: ["later", "missing", "missing"], now: "A roommate thought she had seen him with a gun.", why: "She told other roommates, not police. Officers didn't interview the roommates.", page: "25, 32" },
  { id: "court", had: ["later", "later", "missing"], now: "She had told him she would ask a court for a restraining order that morning.", why: "She said so on the call. It wasn't passed to the officers.", page: "27, 43" },
];
