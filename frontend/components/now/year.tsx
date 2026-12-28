"use client";

import { useState } from "react";
import { big, small, Source, Stage, text } from "@/components/now/stage";
import { CALLS, MOMENTS, REVIEW_URL, STATED_CALLS, type Call } from "@/lib/year";

const DAY = 86_400_000;
const FROM = Date.UTC(2023, 9, 1);
const TO = Date.UTC(2024, 10, 1);
const time = (day: string) => Date.parse(`${day}T00:00:00Z`);
const share = (t: number) => (100 * (t - FROM)) / (TO - FROM);
const dayText = (day: string) => new Date(time(day)).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
const MONTHS = Array.from({ length: 13 }, (_, i) => Date.UTC(2023, 9 + i, 1));
/** Calls on the same day stack upward, so three calls look like three. */
const height = (c: Call) => CALLS.filter((o) => o.day === c.day && o.id < c.id).length;

function YearLine({ lit, picked, mark, onPick }: { lit: (c: Call) => boolean; picked: number | null; mark?: string; onPick: (id: number) => void }) {
  return (
    <div className="relative" role="group" aria-label={`${CALLS.length} calls to 911, October 2023 to October 2024`}>
      <div className="relative h-[clamp(6.5rem,17vh,9.5rem)] border-b border-foreground/60">
        {mark && <span aria-hidden className="absolute bottom-0 top-0 border-l-2 border-dashed border-foreground" style={{ left: `${share(time(mark))}%` }} />}
        {CALLS.map((c) => {
          const on = c.id === picked || (picked === null && lit(c));
          return (
            <button
              key={c.id}
              type="button"
              tabIndex={c.id === (picked ?? 0) ? 0 : -1}
              aria-label={`${dayText(c.day)}, ${c.by === "him" ? "he" : "she"} called: ${c.what}`}
              aria-pressed={c.id === picked}
              onClick={() => onPick(c.id)}
              onKeyDown={(e) => {
                const to = e.key === "ArrowRight" ? c.id + 1 : e.key === "ArrowLeft" ? c.id - 1 : -1;
                if (to < 0 || to >= CALLS.length) return;
                e.preventDefault();
                onPick(to);
                (e.currentTarget.parentElement?.querySelector(`[data-call="${to}"]`) as HTMLElement | null)?.focus();
              }}
              data-call={c.id}
              className="absolute w-4 -translate-x-1/2"
              style={{ left: `${share(time(c.day) + DAY / 2)}%`, bottom: `${height(c) * 30}%`, height: "28%" }}
            >
              <span aria-hidden className="mx-auto block h-full w-[4px] transition-all duration-300 sm:w-[5px]" style={{ background: on ? "var(--signal)" : "var(--faint)", boxShadow: c.id === picked ? "0 0 0 4px color-mix(in oklab, var(--signal) 28%, transparent)" : "none" }} />
            </button>
          );
        })}
      </div>
      <div aria-hidden className="relative h-7 font-mono text-[0.85rem] text-muted">
        {MONTHS.map((m, i) => {
          const d = new Date(m);
          return (
            <span key={m} className={`absolute top-1.5 ${i % 3 ? "hidden md:inline" : ""}`} style={{ left: `${share(m)}%` }}>
              {d.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" })}{i === 0 || d.getUTCMonth() === 0 ? ` ${d.getUTCFullYear()}` : ""}
            </span>
          );
        })}
      </div>
    </div>
  );
}

export function Year() {
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const move = (to: number) => { setPicked(null); setStep(to); };
  const start = step === 0;
  const m = start ? null : MOMENTS[step - 1];
  const call = picked === null ? null : CALLS[picked];
  const her = CALLS.filter((c) => c.by === "her").length;
  const names = ["Start in October 2023", "Go to April", "Go to May", "Go to July", "Go to October", "Continue", "What the review concluded", "Ask how many people call first"];

  return (
    <Stage id="year" title="A year of calls" step={step} steps={MOMENTS.length + 1} onStep={move} next={names[step]} then="contact"
      aside={call && <button type="button" className="text-link min-h-11 text-muted" onClick={() => setPicked(null)}>Close this call</button>}>
      <div className="grid gap-y-[clamp(1.2rem,4vh,3rem)]">
        <div className="lg:min-h-[17.5rem]">
          {call ? (
            <div key={`c${call.id}`} className="scene-in max-w-4xl">
              <p className="text-muted">{`${dayText(call.day)}. ${call.by === "him" ? "He" : "She"} called.`}</p>
              <p className={`mt-2 ${big}`}>{call.what}</p>
              <p className={`mt-4 ${text}`}>{call.came}</p>
              <p className={`mt-3 ${small}`}><Source url={REVIEW_URL}>City auditor&apos;s review</Source>, page {call.page}.</p>
            </div>
          ) : m ? (
            <div key={m.id} className="scene-in grid gap-x-16 gap-y-4 lg:grid-cols-[minmax(0,6fr)_minmax(0,6fr)]">
              <p className={big}>{m.title}</p>
              <div>
                <p className={text}>{m.body}</p>
                <p className={`mt-3 ${small}`}><Source url={REVIEW_URL}>City auditor&apos;s review</Source>, pages {m.page}.</p>
              </div>
            </div>
          ) : (
            <div className="grid gap-x-16 gap-y-4 lg:grid-cols-2">
              <p className={big}>One household in Minneapolis called 911 {STATED_CALLS} times in a year.</p>
              <div className="space-y-4">
                <p className={text}>That first case was a single night, and it ended in two deaths. This one took a year. It wasn&apos;t domestic violence, and the man who made most of the calls survived.</p>
                <p className={small}>The review&apos;s text says {STATED_CALLS}. Its own timeline lists {CALLS.length}: {CALLS.length - her} from him and {her} from her. Each mark is one of those. Choose any mark to read it.</p>
              </div>
            </div>
          )}
        </div>
        <YearLine lit={m ? m.calls : () => true} picked={picked} mark={call ? undefined : m?.mark} onPick={setPicked} />
      </div>
    </Stage>
  );
}
