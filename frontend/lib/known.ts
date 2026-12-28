/**
 * Who held which piece of information on the night of October 9, 2014, from the city's review. Page
 * numbers are the review's own, and each line was checked against its page. A piece is listed under a
 * group only if the review says that group had it. Where the review is silent, so is this.
 */
export type HolderId = "records" | "dispatch" | "roommates" | "first" | "third";
/** `said` starts a sentence: "The officers had two of the five pieces." */
export const HOLDERS: { id: HolderId; name: string; short: string; said: string }[] = [
  { id: "records", name: "Police records", short: "Records", said: "Police records held" },
  { id: "dispatch", name: "911 call-takers", short: "911", said: "The 911 call-takers had" },
  { id: "roommates", name: "Her roommates", short: "Roommates", said: "Her roommates had" },
  { id: "first", name: "Officers, first two visits", short: "First officers", said: "The officers had" },
  { id: "third", name: "Officers, third visit", short: "Last officers", said: "The last officers had" },
];
/** Which visit the reader is standing in. A piece exists from the visit given in `from`. */
export type Moment = 0 | 1 | 2;
export interface Held {
  by: HolderId;
  /** The first visit by which this group had it. */
  from: Moment;
  /** Set when they had only some of it, or got it another way. */
  how?: string;
}
export interface Piece {
  id: string;
  when: string;
  text: string;
  from: Moment;
  held: Held[];
  /** What the review documents about it moving, or not moving, between people. */
  moved: { kind: "told" | "stayed"; tag: string; text: string } | null;
  /** What was established only later. */
  later?: string;
  page: string;
}
export const PIECES: Piece[] = [
  { id: "history", when: "2009 and 2012", text: "Police had been told he was violent toward her", from: 0, held: [{ by: "records", from: 0 }], moved: { kind: "stayed", tag: "Never sent to them", text: "Officers would have had to search for it. It wasn’t sent to them." }, page: "29 to 30" },
  { id: "calls", when: "8:37 to 9:33 p.m.", text: "She had already called three times", from: 0, held: [{ by: "dispatch", from: 0 }, { by: "first", from: 1 }, { by: "third", from: 2, how: "One text said they’d been there before. He told them the rest" }], moved: { kind: "stayed", tag: "First officers weren’t told", text: "The first officers weren’t told it was her third call. By the second visit they knew." }, page: "27, 38, 42" },
  { id: "afraid", when: "9:33 p.m.", text: "She sounded more afraid on the phone than at the door", from: 0, held: [{ by: "dispatch", from: 0 }], moved: { kind: "stayed", tag: "Officers didn’t hear it", text: "Officers aren’t usually given the sound of a call." }, page: "29" },
  { id: "calm", when: "About 9:40 p.m.", text: "He was calm, and she said he hadn’t hurt her", from: 0, held: [{ by: "first", from: 0 }, { by: "third", from: 2 }], moved: null, page: "29" },
  { id: "poison", when: "About 9:40 p.m.", text: "A roommate said he put rat poison in her food", from: 0, held: [{ by: "roommates", from: 0 }, { by: "first", from: 0, how: "One officer heard he’d put rat poison in her food. She said he hadn’t" }], moved: { kind: "told", tag: "Told to one officer", text: "One officer was told. That officer didn’t pass it on." }, later: "Tests done later found rat poison in the food.", page: "24 to 25, 31" },
  { id: "gun", when: "After the first visit", text: "A roommate thought she saw him with a gun", from: 1, held: [{ by: "roommates", from: 1 }], moved: { kind: "stayed", tag: "Police weren’t told", text: "She told other roommates, not police. Officers didn’t interview the roommates." }, page: "25, 32" },
  { id: "arrest", when: "10:20 p.m. to 3:41 a.m.", text: "He was arrested, held in a cell, and released", from: 2, held: [{ by: "first", from: 2, how: "They had arrested him for being drunk in public" }, { by: "third", from: 2, how: "He told them he’d been arrested and held" }], moved: { kind: "told", tag: "Heard only from him", text: "The last officers heard it from him. The review found no sign that anyone else told them." }, page: "26 to 28" },
  { id: "court", when: "4:00 a.m.", text: "She planned to ask a court for a restraining order that morning", from: 2, held: [{ by: "dispatch", from: 2 }], moved: { kind: "stayed", tag: "Not passed on", text: "She said it on the call. It wasn’t passed to the officers." }, page: "27, 43" },
];
export const VISITS: { time: string; title: string; who: HolderId; did: string; page: string }[] = [
  { time: "9:33 p.m.", title: "First visit", who: "first", did: "They searched him, found no weapon, spoke to each of them alone, and watched him walk away.", page: "24 to 25" },
  { time: "10:20 p.m.", title: "Second visit", who: "first", did: "They saw no grounds for a domestic violence arrest, so they arrested him for being drunk in public, to give them time apart.", page: "26" },
  { time: "4:00 a.m.", title: "Third visit", who: "third", did: "New officers came within three minutes, stood by while he packed, and warned him not to come back.", page: "27 to 28" },
];
export const had = (p: Piece, by: HolderId, at: Moment) => p.held.find((h) => h.by === by && h.from <= at) ?? null;
