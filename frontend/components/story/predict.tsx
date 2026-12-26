"use client";

import { useState } from "react";
import { ChapterTitle, wrap } from "@/components/story/chapter";
import { repeatOf } from "@/lib/findings";

const theft = repeatOf("chicago", "theft", 30);
const REAL = Math.round(100 * theft.observed);
const CHANCE = Math.round(100 * theft.expected);

const READINGS = [
  { key: "leads", text: "One theft leads to another", reply: "Then the number should fall once the dates are mixed up." },
  { key: "busy", text: "Those blocks are just busy", reply: "Then mixing up the dates should hardly matter." },
  { key: "unsure", text: "I can't tell from this", reply: "It needs something to be compared with." },
];
type Phase = "guess" | "shown" | "read" | "dealt";

/** The reader guesses, sees the answer, says what it means, and then tests that reading. */
export function Predict() {
  const [guess, setGuess] = useState<number | null>(null);
  const [phase, setPhase] = useState<Phase>("guess");
  const [reading, setReading] = useState<string | null>(null);
  const [skipped, setSkipped] = useState(false);
  const guessing = phase === "guess";
  const filled = guessing ? (guess ?? 0) : phase === "dealt" ? CHANCE : REAL;
  const color = guessing ? "var(--foreground)" : phase === "dealt" ? "var(--chance)" : "var(--signal)";

  const pick = (n: number) => guessing && setGuess(Math.min(100, Math.max(0, n)));
  const fromPointer = (e: React.PointerEvent) => {
    const hit = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-n]");
    if (hit) pick(Number(hit.dataset.n));
  };
  const onKey = (e: React.KeyboardEvent) => {
    const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[e.key];
    if (by === undefined || !guessing) return;
    e.preventDefault();
    pick((guess ?? 50) + by);
  };
  const reset = () => {
    setPhase("guess");
    setGuess(null);
    setReading(null);
    setSkipped(false);
  };

  return (
    <section id="question" className="scroll-mt-10 py-24 sm:py-36">
      <div className={wrap}>
        <ChapterTitle
          n={1}
          lead={
            <p>
              Start with something common. Take 100 thefts reported on Chicago blocks.{" "}
              <strong>After how many was there another theft on the same block within 30 days?</strong>
            </p>
          }
        >
          A hundred thefts
        </ChapterTitle>

        <div className="mt-12 grid gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,8fr)_minmax(0,4fr)]">
          <div>
            <div
              role={guessing ? "slider" : "img"}
              tabIndex={guessing ? 0 : -1}
              aria-label={guessing ? "Your guess, out of 100 thefts" : `${filled} of 100 marks are filled`}
              aria-valuemin={guessing ? 0 : undefined}
              aria-valuemax={guessing ? 100 : undefined}
              aria-valuenow={guessing ? (guess ?? 0) : undefined}
              onKeyDown={onKey}
              onPointerDown={fromPointer}
              onPointerMove={(e) => (e.pointerType === "mouse" ? e.buttons === 1 : true) && fromPointer(e)}
              className={`grid touch-pan-y select-none grid-cols-[repeat(20,minmax(0,1fr))] gap-y-3 sm:grid-cols-[repeat(25,minmax(0,1fr))] sm:gap-y-5 ${guessing ? "cursor-pointer" : ""}`}
            >
              {Array.from({ length: 100 }, (_, i) => {
                const on = i < filled;
                const gained = phase === "dealt" && i >= CHANCE && i < REAL;
                return (
                  <span key={i} data-n={i + 1} className="flex h-14 flex-col items-center sm:h-24">
                    <span
                      className="w-[5px] flex-1 border transition-colors duration-300 sm:w-2"
                      style={{
                        background: on ? color : "transparent",
                        borderColor: on ? color : gained ? "var(--signal)" : "var(--faint)",
                        transitionDelay: guessing ? "0ms" : `${i * 14}ms`,
                      }}
                    />
                    <span className="mt-1.5 h-[3px] w-full" style={{ background: !guessing && !skipped && guess !== null && i < guess ? "var(--foreground)" : "transparent" }} />
                  </span>
                );
              })}
            </div>
            <p className="mt-2 min-h-6 text-[0.95rem] text-muted">
              {guessing ? "Click or tap a mark, or use the arrow keys. Each mark is one theft." : !skipped && guess !== null ? `The line under the marks is your guess, ${guess}.` : "Each mark is one theft."}
            </p>
          </div>

          <div aria-live="polite" className="min-h-[21rem]">
            <p className="font-display text-[7rem] font-light leading-[0.8] tracking-[-0.04em] tabular-nums sm:text-[9rem]" style={{ color }}>
              {guessing ? (guess ?? "?") : filled}
            </p>
            {guessing && (
              <>
                <p className="mt-5 text-lg">{guess === null ? "Your guess goes here." : "is your guess."}</p>
                <div className="mt-6 flex flex-wrap items-center gap-5">
                  <button type="button" className="btn btn-main" disabled={guess === null} onClick={() => setPhase("shown")}>
                    See what happened
                  </button>
                  <button
                    type="button"
                    className="text-link min-h-11 text-muted"
                    onClick={() => {
                      setSkipped(true);
                      setPhase("shown");
                    }}
                  >
                    Skip the guess
                  </button>
                </div>
              </>
            )}
            {(phase === "shown" || phase === "read") && (
              <>
                <p className="mt-5 text-lg leading-relaxed">
                  {`were followed by another within 30 days.`}
                  {!skipped && guess !== null && Math.abs(guess - REAL) > 3 ? ` You said ${guess}.` : ""}
                </p>
                <p className="mt-6 font-display text-2xl">What do you make of that?</p>
                <div className="mt-3 flex flex-col items-start gap-2">
                  {READINGS.map((r) => (
                    <button key={r.key} type="button" aria-pressed={reading === r.key} className={`btn w-full ${reading === r.key ? "btn-main" : ""}`} onClick={() => { setReading(r.key); setPhase("read"); }}>
                      {r.text}
                    </button>
                  ))}
                </div>
              </>
            )}
            {phase === "read" && (
              <div className="mt-6">
                <p className="text-lg leading-relaxed">{READINGS.find((r) => r.key === reading)!.reply}</p>
                <p className="mt-3 leading-relaxed text-muted">
                  Every block keeps its thefts and every date keeps its thefts. Only which goes with which gets shuffled, like dealing a deck again.
                </p>
                <button type="button" className="btn btn-main mt-5" onClick={() => setPhase("dealt")}>
                  Deal the dates again
                </button>
              </div>
            )}
            {phase === "dealt" && (
              <>
                <p className="mt-5 text-lg leading-relaxed">
                  still repeat when the dates are random. With nothing connecting one theft to the next, the number barely moves.
                </p>
                <p className="mt-4 leading-relaxed text-muted">
                  The {REAL}{" "}
                  was real, and it was almost entirely a busy block being busy. A repeat rate on its own can&apos;t tell you that.
                </p>
                <button type="button" className="text-link mt-5 min-h-11 text-muted" onClick={reset}>
                  Start over
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
