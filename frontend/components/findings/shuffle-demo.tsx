"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

const SPAN = 240;
// Two made-up places with the same number of events. Only the second one clusters.
const PLACES = [
  { name: "A busy corner", days: [4, 9, 27, 41, 46, 63, 82, 88, 104, 121, 126, 149, 166, 185, 191, 222] },
  { name: "A quiet block", days: [96, 99, 103, 171] },
];

/** Small seeded generator, so every reader sees the same sequence of shuffles. */
function shuffledDays(n: number, seed: number) {
  let s = seed * 7919 + 13;
  const next = () => {
    s = (s * 48271) % 2147483647;
    return s / 2147483647;
  };
  return Array.from({ length: n }, () => Math.round(next() * (SPAN - 4)) + 2).sort((a, b) => a - b);
}

const closePairs = (days: number[]) => days.filter((d, i) => i + 1 < days.length && days[i + 1] - d <= 7 && days[i + 1] > d).length;

export function ShuffleDemo() {
  const reduced = useReducedMotion();
  const [round, setRound] = useState(0);

  return (
    <figure aria-labelledby="fig-shuffle" className="my-14">
      <h3 id="fig-shuffle" className="max-w-2xl text-balance font-display text-2xl font-medium leading-snug tracking-tight">
        Same places, same number of incidents, dates dealt out again
      </h3>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
        An illustration with made-up dates. Each mark is one incident over eight months. Marks followed by another within a week are filled in.
      </p>
      <div className="mt-8 space-y-8">
        {PLACES.map((place, p) => {
          const days = round === 0 ? place.days : shuffledDays(place.days.length, round * 10 + p);
          const repeats = closePairs(days);
          return (
            <div key={place.name}>
              <div className="flex items-baseline justify-between text-sm">
                <span>{place.name}</span>
                <span className="tabular-nums text-muted">
                  {repeats} of {days.length} repeated
                </span>
              </div>
              <div className="relative mt-2 h-9 border-b border-border">
                {days.map((d, i) => {
                  const close = i + 1 < days.length && days[i + 1] - d <= 7 && days[i + 1] > d;
                  return (
                    <motion.span
                      key={i}
                      aria-hidden
                      initial={false}
                      animate={{ left: `${(100 * d) / SPAN}%` }}
                      transition={{ duration: reduced ? 0 : 0.7, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute bottom-0 -ml-[3px] h-7 w-[6px] border border-foreground"
                      style={{ background: close ? "var(--foreground)" : "transparent" }}
                    />
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
        <button type="button" onClick={() => setRound((r) => r + 1)} className="border border-foreground px-4 py-2 transition-colors hover:bg-foreground hover:text-background">
          Shuffle the dates
        </button>
        {round > 0 && (
          <button type="button" onClick={() => setRound(0)} className="py-2 text-muted underline decoration-border underline-offset-4 hover:text-foreground">
            Put them back
          </button>
        )}
        <span aria-live="polite" className="text-muted">
          {round === 0 ? "What was recorded" : `Shuffle ${round}`}
        </span>
      </div>
      <p className="mt-5 max-w-2xl text-sm leading-relaxed text-muted">
        The busy corner keeps producing repeats however the dates fall. The quiet block usually loses its cluster, which means the timing there was telling us something.
      </p>
    </figure>
  );
}
