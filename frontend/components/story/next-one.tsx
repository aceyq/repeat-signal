"use client";

import { useState } from "react";
import { body, ChapterTitle, wrap } from "@/components/story/chapter";
import histories from "@/public/story/histories.json";
import { CITIES, CITY_NAME, count, findings, times } from "@/lib/findings";

const SPAN = 721;
const of = (key: string) => histories.find((h) => h.key === key)!;
const PAIR = [
  { ...of("burst"), name: "Block A" },
  { ...of("spread"), name: "Block B" },
];
const OTHERS = [
  { ...of("once"), name: "Block C" },
  { ...of("steady"), name: "Block D" },
];

function verdict(days: number[]) {
  if (days.length === 1) return "One burglary. Nothing to connect.";
  const gap = days[days.length - 1] - days[days.length - 2];
  return gap <= 7 ? `Again after ${gap} days. A repeat within the week.` : `Again after ${gap} days. The same count, not a quick repeat.`;
}

function Strip({ name, days, total, note }: { name: string; days: number[]; total: number; note: string }) {
  return (
    <div className="border-t border-border pt-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6">
        <p className="font-display text-2xl">{name}</p>
        <p className="font-mono text-[0.9rem] text-muted">{total} in the count</p>
      </div>
      <div className="relative mt-3 h-20 border-b border-foreground/50 sm:h-24" role="img" aria-label={`${name}: burglaries on day ${days.join(", ")}`}>
        {days.map((d, i) => {
          const quick = (i > 0 && d - days[i - 1] <= 7) || (i < days.length - 1 && days[i + 1] - d <= 7);
          return (
            <span key={i} className="mark-in absolute bottom-0 h-full w-[3px] sm:w-1" style={{ left: `${1 + (98 * d) / SPAN}%`, background: quick ? "var(--signal)" : "var(--foreground)" }} />
          );
        })}
      </div>
      <p className="mt-2.5 min-h-12 leading-snug sm:text-lg" aria-live="polite">{note}</p>
    </div>
  );
}

const BINS = ["The next day", "2 to 3 days", "4 to 7 days", "1 to 2 weeks", "2 to 4 weeks", "1 to 2 months", "2 to 3 months"];
const SHORT = ["1", "2–3", "4–7", "8–14", "15–30", "31–60", "61–90"];
const LAGS = CITIES.map((c) => ({ city: c, ratios: findings.repeats.find((r) => r.city === c && r.kind === "burglary")!.lags.map((l) => l.ratio) }));

/** The chart is the question: each column is a choice, and choosing one fills the chart in. */
function Timing() {
  const [picked, setPicked] = useState<number | null>(null);
  const TOP = 5;
  const y = (r: number) => `${(100 * Math.min(TOP, r)) / TOP}%`;
  const range = (i: number) => {
    const all = LAGS.map((l) => l.ratios[i]);
    return `${times(Math.min(...all))} to ${times(Math.max(...all))}`;
  };
  return (
    <div className="mt-28 grid gap-x-14 gap-y-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:grid-rows-[auto_1fr]">
      <div>
        <h3 className="font-display text-4xl leading-[1.04] sm:text-5xl">You can go back once. When?</h3>
        <p className="mt-5 leading-relaxed text-muted sm:text-lg">
          A burglary has just been reported. You&apos;d like to be there while another is unusually likely. Pick a column.
        </p>
      </div>
      <div aria-live="polite" className="order-last min-h-[12rem] lg:order-none lg:col-start-1 lg:row-start-2">
          {picked !== null && (
            <>
              <p className="font-display text-[2rem] leading-[1.12]">
                {`${BINS[picked]}: ${range(picked)} chance.`}
              </p>
              <p className="mt-3 leading-relaxed text-muted sm:text-lg">
                {picked === 0
                  ? "This is the highest point on the chart, and it has passed by the end of the week."
                  : picked < 3
                    ? `Still raised, and already well down from ${range(0)} the next day.`
                    : picked < 5
                      ? `Most of it has passed. The next day it was ${range(0)}.`
                      : `By then a burgled place is close to where it would be anyway. The next day it was ${range(0)}.`}
              </p>
              <p className="mt-3 text-[0.98rem] leading-relaxed text-muted">This shows when repeats are reported. It doesn&apos;t show that a visit prevents one.</p>
            </>
          )}
      </div>
      <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <div className="relative grid h-[20rem] grid-cols-7 sm:h-[26rem]" role="group" aria-label="Days after a burglary">
          <span aria-hidden className="absolute inset-x-0 border-t border-chance" style={{ bottom: y(1) }} />
          <span aria-hidden className="absolute right-0 bg-background pl-2 font-mono text-[0.85rem] text-chance" style={{ bottom: `calc(${y(1)} - 1.6rem)` }}>chance, 1×</span>
          {BINS.map((b, i) => (
            <button
              key={b}
              type="button"
              aria-pressed={picked === i}
              aria-label={picked === null ? b : `${b}: ${range(i)} chance`}
              onClick={() => setPicked(i)}
              className={`group relative border-l border-border transition-colors last:border-r hover:bg-foreground/[0.07] ${picked === i ? "bg-foreground/[0.09]" : ""}`}
            >
              {LAGS.map((l) => (
                <span
                  key={l.city}
                  className="absolute left-[14%] h-1 w-[72%] transition-all"
                  style={{
                    bottom: picked === null ? y(1) : y(l.ratios[i]),
                    opacity: picked === null ? 0 : 1,
                    background: picked === i ? "var(--signal)" : "var(--foreground)",
                    transitionDuration: "700ms",
                    transitionDelay: `${i * 70}ms`,
                  }}
                />
              ))}
              {picked === null && <span aria-hidden className="absolute inset-x-0 bottom-[45%] text-center font-display text-3xl text-faint group-hover:text-foreground">?</span>}
              {picked === i &&
                spread(LAGS.map((l) => ({ name: CITY_NAME[l.city], r: l.ratios[i] }))).map((t) => (
                  <span key={t.name} className={`absolute z-10 hidden whitespace-nowrap bg-background font-mono text-[0.82rem] sm:block ${i > 4 ? "right-full pr-2" : "left-full pl-2"}`} style={{ bottom: `calc(${(100 * t.at) / TOP}% - 0.45rem)` }}>
                    {t.name} {times(t.r)}
                  </span>
                ))}
            </button>
          ))}
        </div>
        <div aria-hidden className="grid grid-cols-7 border-t border-foreground/60 pt-2 text-center font-mono text-[0.8rem] text-muted sm:text-[0.9rem]">
          {SHORT.map((s) => <span key={s}>{s}</span>)}
        </div>
        <p className="mt-2 text-[0.98rem] text-muted">
          Days after a burglary. Each bar is one city: how likely another burglary at the same place was, compared with chance.
        </p>
      </div>
    </div>
  );
}

/** Nudges labels apart so three close values stay readable. */
function spread(items: { name: string; r: number }[]) {
  const sorted = [...items].sort((a, b) => a.r - b.r).map((t) => ({ ...t, at: t.r }));
  for (let i = 1; i < sorted.length; i++) sorted[i].at = Math.max(sorted[i].at, sorted[i - 1].at + 0.27);
  return sorted;
}

export function NextOne() {
  const [seen, setSeen] = useState(1);
  const done = seen === 3;
  return (
    <section id="next" className="scroll-mt-10 border-t border-border py-24 sm:py-36">
      <div className={wrap}>
        <ChapterTitle
          n={3}
          lead={<p>The shuffle says the timing isn&apos;t random. This is what that looks like up close: two real Chicago blocks, with their names and dates removed. Each had a burglary on what we&apos;ll call day zero. Follow them for two years.</p>}
        >
          Until the next one
        </ChapterTitle>

        <div className="mt-12 grid gap-10">
          {PAIR.map((b) => (
            <Strip key={b.key} name={b.name} days={b.days.slice(0, seen)} total={seen} note={verdict(b.days.slice(0, seen))} />
          ))}
        </div>
        <div className="mt-2 flex justify-between font-mono text-[0.85rem] text-muted"><span>Day 0</span><span>One year</span><span>Two years</span></div>
        <div className="mt-6 flex flex-wrap items-center gap-5">
          {!done ? (
            <button type="button" className="btn btn-main" onClick={() => setSeen(seen + 1)}>Show the next burglary</button>
          ) : (
            <button type="button" className="text-link min-h-11 text-muted" onClick={() => setSeen(1)}>Back to day zero</button>
          )}
        </div>

        {done && (
          <div className="mt-12">
            <p className="max-w-3xl font-display text-[1.7rem] leading-[1.18] sm:text-4xl">
              Both blocks are a 3 in any table that counts. One had all of its burglaries in ten days. The other went most of a year between the first two. It may have been one household three times, or three neighbors once each. The file can&apos;t say.
            </p>
            <div className="mt-12 grid gap-10 lg:grid-cols-2">
              <Strip name={OTHERS[0].name} days={OTHERS[0].days} total={1} note={`One burglary and no other in the two years. ${count(OTHERS[0].places_like_this)} places look like this.`} />
              <Strip name={OTHERS[1].name} days={OTHERS[1].days} total={OTHERS[1].days.length} note={`${OTHERS[1].days.length} over nearly two years, some of them days apart. A place like this gets quick repeats partly because it gets so many.`} />
            </div>
            <p className={`${body} mt-8`}>
              The shuffle is what separates A from D. It asks whether burglaries at a place sit closer together than that place&apos;s own number of them would explain.
            </p>
          </div>
        )}

        <Timing />
      </div>
    </section>
  );
}
