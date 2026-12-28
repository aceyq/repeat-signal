"use client";

import { useSyncExternalStore } from "react";

/** What this reader has done so far. It lives in memory only, and lets the list of questions show their own results back to them. */
export interface Found {
  /** The reader's line on the prediction chart, once they've seen the answer. */
  drew?: number[];
  shown?: boolean;
  seen: Record<string, true>;
}
let found: Found = { seen: {} };
const START = found;
const tell = new Set<() => void>();
export function remember(next: Partial<Found>) {
  found = { ...found, ...next };
  tell.forEach((f) => f());
}
export const saw = (id: string) => { if (!found.seen[id]) remember({ seen: { ...found.seen, [id]: true } }); };
export const useFound = () => useSyncExternalStore((f) => { tell.add(f); return () => { tell.delete(f); }; }, () => found, () => START);

const calmQuery = "(prefers-reduced-motion: reduce)";
export const isCalm = () => window.matchMedia(calmQuery).matches;
