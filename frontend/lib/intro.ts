"use client";

import { useSyncExternalStore } from "react";
import { EVENTS } from "@/lib/night";

/**
 * The introduction is a list of scenes and one number: which scene the reader is on. The
 * clock, the text, the timeline, the buttons, and the site header all read that number, and
 * only the current scene is ever rendered. `reached` is the furthest scene seen so far. It
 * decides which marks stay on the timeline when the reader goes back.
 */
export type SceneId = "start" | "review" | "account" | "record" | "one" | "all" | "repeats" | "inspect" | "title" | (string & {});
export interface Scene {
  id: SceneId;
  part: "night" | "record";
  action: string;
}
export const SCENES: Scene[] = [
  { id: "start", part: "night", action: "Begin the account" },
  ...EVENTS.map((e) => ({ id: e.id, part: "night" as const, action: e.next })),
  { id: "review", part: "night", action: "Ask what the officers knew" },
  { id: "account", part: "record", action: "Turn it into a record" },
  { id: "record", part: "record", action: "Look at a real one" },
  { id: "one", part: "record", action: "See the other records" },
  { id: "all", part: "record", action: "Light up the quick repeats" },
  { id: "repeats", part: "record", action: "Look closely at one place" },
  { id: "inspect", part: "record", action: "Ask what 448 means" },
  { id: "title", part: "record", action: "Start the investigation" },
];
export const sceneIndex = (id: SceneId) => SCENES.findIndex((s) => s.id === id);

/**
 * The scenes are split across two pages. The home page tells the night. The archived study of
 * repeat incidents opens with the record. Each keeps its own place.
 */
export type Part = Scene["part"];
const firstOf = (part: Part) => SCENES.findIndex((s) => s.part === part);
export const RANGE: Record<Part, [number, number]> = {
  night: [firstOf("night"), firstOf("record") - 1],
  record: [firstOf("record"), SCENES.length - 1],
};

interface IntroState {
  scene: number;
  reached: number;
}
const FIRST: Record<Part, IntroState> = {
  night: { scene: RANGE.night[0], reached: RANGE.night[0] },
  record: { scene: RANGE.record[0], reached: RANGE.record[0] },
};
let state = FIRST;
const listeners = new Set<() => void>();

function set(part: Part, next: IntroState) {
  if (next.scene === state[part].scene && next.reached === state[part].reached) return;
  state = { ...state, [part]: next };
  listeners.forEach((tell) => tell());
}
export const intro = {
  go(part: Part, to: number) {
    const [low, high] = RANGE[part];
    const scene = Math.min(high, Math.max(low, to));
    set(part, { scene, reached: Math.max(state[part].reached, scene) });
  },
  /** Steps read the current state when they run, so fast clicks can't act on an old one. */
  next: (part: Part) => intro.go(part, state[part].scene + 1),
  back: (part: Part) => intro.go(part, state[part].scene - 1),
  replay: (part: Part) => set(part, FIRST[part]),
};

export function useIntro(part: Part): IntroState {
  return useSyncExternalStore(
    (tell) => {
      listeners.add(tell);
      return () => listeners.delete(tell);
    },
    () => state[part],
    () => FIRST[part],
  );
}
