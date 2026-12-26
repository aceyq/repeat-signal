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
  { id: "review", part: "night", action: "See how a night becomes a record" },
  { id: "account", part: "record", action: "Turn it into a record" },
  { id: "record", part: "record", action: "Look at a real one" },
  { id: "one", part: "record", action: "See the other records" },
  { id: "all", part: "record", action: "Light up the quick repeats" },
  { id: "repeats", part: "record", action: "Look closely at one place" },
  { id: "inspect", part: "record", action: "Ask what 448 means" },
  { id: "title", part: "record", action: "Start the investigation" },
];
export const sceneIndex = (id: SceneId) => SCENES.findIndex((s) => s.id === id);

interface IntroState {
  scene: number;
  reached: number;
}
const FIRST: IntroState = { scene: 0, reached: 0 };
let state = FIRST;
const listeners = new Set<() => void>();

function set(next: IntroState) {
  if (next.scene === state.scene && next.reached === state.reached) return;
  state = next;
  listeners.forEach((tell) => tell());
}
export const intro = {
  go(to: number) {
    const scene = Math.min(SCENES.length - 1, Math.max(0, to));
    set({ scene, reached: Math.max(state.reached, scene) });
  },
  /** Steps read the current state when they run, so fast clicks can't act on an old one. */
  next: () => intro.go(state.scene + 1),
  back: () => intro.go(state.scene - 1),
  replay: () => set(FIRST),
};

export function useIntro(): IntroState {
  return useSyncExternalStore(
    (tell) => {
      listeners.add(tell);
      return () => listeners.delete(tell);
    },
    () => state,
    () => FIRST,
  );
}
