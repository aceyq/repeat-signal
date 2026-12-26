import raw from "@/data/findings.json";
import type { City } from "./types";

/** Written by `python -m analysis.run`. Never edited by hand. Text and charts both read
 * from here, so a sentence can't quote a figure the analysis didn't produce. */

export type Kind = "burglary" | "vandalism" | "vehicle_theft" | "robbery" | "assault" | "theft";

export interface RepeatWindow {
  window: number;
  eligible: number;
  observed: number;
  expected: number;
  ratio: number;
  ratio_low: number;
  ratio_high: number;
  extra_per_1000: number;
  p: number;
  q?: number;
}
export interface RepeatRow {
  city: City;
  kind: Kind;
  events: number;
  places: number;
  windows: RepeatWindow[];
  lags: { from: number; to: number; ratio: number }[];
}
export interface RobustRow {
  city: City;
  kind: Kind;
  key: string;
  events: number;
  observed: number;
  expected: number;
  ratio: number;
  ratio_low: number;
  ratio_high: number;
}
interface Findings {
  windows: Record<City, { from: string; to: string }>;
  counts: {
    source_rows: number;
    reports: number;
    reports_by_city: Record<City, number>;
    studied: number;
    events: number;
    places: number;
    ledger: { city: City; outcome: string; n: number }[];
  };
  shuffles: number;
  tops: number[];
  concentration: Record<City, { events: number; places: number; half_of_events_at: number; actual: number[]; if_equal: number[] }>;
  persistence: { city: City; tier: number; places_in_tier: number; share_year1: number; share_year2: number; still_in_tier: number }[];
  repeats: RepeatRow[];
  domestic: { events: number; places: number; windows: RepeatWindow[] };
  robustness: { variants: { key: string; title: string; what: string }[]; rows: RobustRow[] };
  burglary_by_volume: Record<City, { label: string; events: number; repeats: number; expected: number; ratio: number }[]>;
  homes: { city: City; setting: "home" | "other"; events: number; ratio: number }[];
  alarms: { kind: Kind; observed: number; expected: number; share: number }[];
  neighborhoods: { points: { city: City; events: number; ratio: number }[]; above_one: number; total: number; correlation: Record<City, number> };
  chicago_burglary_filing: { m: string; cars: number; buildings: number }[];
}

export const findings = raw as unknown as Findings;

export const KINDS: Kind[] = ["burglary", "vandalism", "vehicle_theft", "robbery", "assault", "theft"];
export const KIND_LABEL: Record<Kind, string> = {
  burglary: "Burglary",
  vandalism: "Vandalism",
  vehicle_theft: "Vehicle theft",
  robbery: "Robbery",
  assault: "Assault",
  theft: "Theft",
};
export const CITIES: City[] = ["chicago", "nyc", "sf"];
export const CITY_NAME: Record<City, string> = { chicago: "Chicago", nyc: "New York", sf: "San Francisco" };
export const CITY_COLOR: Record<City, string> = {
  chicago: "var(--accent-chicago)",
  nyc: "var(--accent-nyc)",
  sf: "var(--accent-sf)",
};

export const count = (n: number) => Math.round(n).toLocaleString("en-US");
export const pct = (share: number, digits = 0) => `${(100 * share).toFixed(digits)}%`;
export const times = (ratio: number, digits = 1) => `${ratio.toFixed(digits)}×`;

export function repeatOf(city: City, kind: Kind, window = 7): RepeatWindow {
  const row = findings.repeats.find((r) => r.city === city && r.kind === kind)!;
  return row.windows.find((w) => w.window === window)!;
}
/** Smallest and largest value across the three cities. */
export function acrossCities(value: (city: City) => number): [number, number] {
  const all = CITIES.map(value);
  return [Math.min(...all), Math.max(...all)];
}
