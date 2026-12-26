"use client";

import { useEffect, useState } from "react";

/**
 * Every Chicago burglary in the study, as marks grouped by place. A "slot" is a position in
 * that grouping, and a mark sits in one slot. Dealing the dates again gives every mark a new
 * slot: the same places, the same counts, the same dates, matched up at random. This is the
 * test the study runs 499 times, done here in the browser on the same data.
 */
export interface FieldData {
  n: number;
  end: number;
  /** Day of each mark. Mark i starts in slot i. */
  day: Int32Array;
  /** Slots offsets[p] to offsets[p + 1] belong to place p. Places with more than one come first. */
  offsets: Int32Array;
  /** How many places have more than one burglary. */
  repeated: number;
  /** Position of each mark when all of them are sorted by date. */
  rank: Int32Array;
}

let cache: Promise<FieldData> | undefined;

function load(): Promise<FieldData> {
  return (cache ??= fetch("/story/field.json")
    .then((r) => {
      if (!r.ok) throw new Error(`field.json: ${r.status}`);
      return r.json();
    })
    .then(({ end, places }: { end: number; places: number[][] }) => {
      const many = places.filter((p) => p.length > 1);
      const ordered = [...many, ...places.filter((p) => p.length === 1)];
      const day = Int32Array.from(ordered.flat());
      const offsets = new Int32Array(ordered.length + 1);
      ordered.forEach((p, i) => (offsets[i + 1] = offsets[i] + p.length));
      const byDate = Array.from(day.keys()).sort((a, b) => day[a] - day[b] || ((a * 7919) % 104729) - ((b * 7919) % 104729));
      const rank = new Int32Array(day.length);
      byDate.forEach((mark, r) => (rank[mark] = r));
      return { n: day.length, end, day, offsets, repeated: many.length, rank };
    })
    .catch((error) => {
      cache = undefined;
      throw error;
    }));
}

export function useField(when = true) {
  const [data, setData] = useState<FieldData | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!when) return;
    let live = true;
    load().then((d) => live && setData(d), () => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [when]);
  return { data, failed };
}

/** Which mark sits in each slot, in date order within every place. */
export function deal(data: FieldData): Int32Array {
  const marks = Int32Array.from({ length: data.n }, (_, i) => i);
  for (let i = data.n - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [marks[i], marks[j]] = [marks[j], marks[i]];
  }
  for (let p = 0; p < data.repeated; p++) {
    marks.subarray(data.offsets[p], data.offsets[p + 1]).sort((a, b) => data.day[a] - data.day[b]);
  }
  return marks;
}

/**
 * Marks followed by another at the same place 1 to 7 days later. As in the study, a mark
 * counts only if a full week of records comes after it.
 */
export function followed(data: FieldData, marks: Int32Array | null): { lit: Uint8Array; count: number } {
  const lit = new Uint8Array(data.n);
  const at = (slot: number) => (marks ? marks[slot] : slot);
  let count = 0;
  for (let p = 0; p < data.repeated; p++) {
    for (let s = data.offsets[p]; s < data.offsets[p + 1]; s++) {
      const today = data.day[at(s)];
      if (today > data.end - 7) continue;
      let next = s + 1;
      while (next < data.offsets[p + 1] && data.day[at(next)] === today) next++;
      if (next < data.offsets[p + 1] && data.day[at(next)] - today <= 7) {
        lit[at(s)] = 1;
        count++;
      }
    }
  }
  return { lit, count };
}
