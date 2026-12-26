"use client";

import { useState } from "react";
import { body, ChapterTitle, wrap } from "@/components/story/chapter";
import { CITIES, CITY_NAME, count, findings, times } from "@/lib/findings";

const filing = findings.chicago_burglary_filing.slice(1); // July 2024 had 2 car break-ins filed; start at the first full month
const month = (m: string) => new Date(`${m}-15T00:00:00Z`).toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
const FIRST = filing[0];
const LAST = filing[filing.length - 1];

const HUNCHES = [
  { key: "more", text: "More break-ins", reply: "A headline could say so, and the numbers would be correct." },
  { key: "report", text: "People reporting more", reply: "Possible, and worth checking. It's something else here." },
  { key: "filed", text: "Something changed in the filing", reply: "Worth a look at what's inside the total." },
];

/** A true number that points the wrong way, until the reader looks inside it. */
function Filing() {
  const [hunch, setHunch] = useState<string | null>(null);
  const W = 720;
  const H = 360;
  const top = 1600;
  const x = (i: number) => (i / (filing.length - 1)) * W;
  const y = (n: number) => H - (n / top) * H;
  const path = (f: (r: (typeof filing)[number]) => number) => filing.map((r, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(f(r)).toFixed(1)}`).join("");
  const total = (r: (typeof filing)[number]) => r.cars + r.buildings;
  const open = hunch !== null;

  return (
    <div className="mt-14 grid gap-x-14 gap-y-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-center">
      <figure>
        <svg viewBox={`-2 -26 ${W + 4} ${H + 70}`} className="w-full overflow-visible" role="img" aria-label={`Burglaries filed per month in Chicago, from ${total(FIRST)} in ${month(FIRST.m)} to ${total(LAST)} in ${month(LAST.m)}.${open ? ` Break-ins at buildings went from ${FIRST.buildings} to ${LAST.buildings}; car break-ins from ${FIRST.cars} to ${LAST.cars}.` : ""}`}>
          {[0, 500, 1000, 1500].map((n) => (
            <g key={n}>
              <line x1={0} x2={W} y1={y(n)} y2={y(n)} stroke={n ? "var(--border)" : "var(--foreground)"} strokeOpacity={n ? 1 : 0.6} />
              <text x={0} y={y(n) - 6} fill="var(--muted)" className="svg-note">{n ? count(n) : ""}</text>
            </g>
          ))}
          <path d={path(total)} fill="none" stroke="var(--foreground)" strokeWidth={open ? 2 : 4} strokeDasharray={open ? "3 7" : undefined} style={{ transition: "stroke-width 500ms" }} />
          <g style={{ opacity: open ? 1 : 0, transition: "opacity 700ms ease 200ms" }}>
            <path d={path((r) => r.cars)} fill="none" stroke="var(--chance)" strokeWidth={4} />
            <path d={path((r) => r.buildings)} fill="none" stroke="var(--signal)" strokeWidth={4} />
            <text x={W * 0.44} y={y(655)} fill="var(--signal)" className="svg-name">Buildings</text>
            <text x={W * 0.44} y={y(150)} fill="var(--chance)" className="svg-name">Cars</text>
          </g>
          <text x={0} y={H + 34} fill="var(--muted)" className="svg-note">{month(FIRST.m)}</text>
          <text x={W} y={H + 34} textAnchor="end" fill="var(--muted)" className="svg-note">{month(LAST.m)}</text>
        </svg>
        <figcaption className="text-[0.98rem] text-muted">Reports filed as burglary in Chicago each month.</figcaption>
      </figure>
      <div aria-live="polite">
        <h3 className="font-display text-[1.9rem] leading-[1.1] sm:text-4xl">{open ? "Break-ins at buildings fell. The filing changed." : "Chicago's burglary count doubled. What happened?"}</h3>
        <div className="mt-5 flex flex-col items-start gap-2">
          {HUNCHES.map((h) => (
            <button key={h.key} type="button" aria-pressed={hunch === h.key} className={`btn w-full max-w-sm ${hunch === h.key ? "btn-main" : ""}`} onClick={() => setHunch(h.key)}>{h.text}</button>
          ))}
        </div>
        {open && (
          <div className="mt-6 max-w-lg space-y-3 leading-relaxed text-muted sm:text-lg">
            <p className="text-foreground">{HUNCHES.find((h) => h.key === hunch)!.reply}</p>
            <p>
              From August 2024 Chicago filed a growing number of car break-ins under burglary, {count(LAST.cars)}{" "}
              of them by May 2026. Break-ins at buildings fell from {count(FIRST.buildings)} to {count(LAST.buildings)}{" "}
              a month.
            </p>
            <p>The first version of this study missed that. Car break-ins were moved to theft, where the other two cities keep them, and everything was run again.</p>
          </div>
        )}
      </div>
    </div>
  );
}

const DOUBTS: Record<string, [string, string]> = {
  quarter: ["What if a place just had a bad season?", "Dates are dealt only within the same three months, so a rough autumn can't pass for a signal. The real rate stays the same, but the comparison rate rises (from 1.7% to 2.5% in Chicago), so the ratio falls further than in any other version. Some of the effect was slow change."],
  skip_next_day: ["What if one long night was filed as two?", "The next day is thrown out, and only days 2 to 7 count."],
  one_per_day: ["What if one building reported several at once?", "Everything at a place on one day becomes a single incident."],
  no_top_places: ["What if a few places carry it all?", "The busiest 1% of places are removed."],
  grid: ["What if the blocks are the wrong shape?", "Places are redrawn as squares of roughly 100 meters."],
  first_year: ["What if it was only true at first?", "Only the first half of each city's records."],
  second_year: ["What if it was only true lately?", "Only the second half."],
};

function Board() {
  const [key, setKey] = useState("main");
  const [tried, setTried] = useState<string[]>([]);
  const rows = (k: string) => CITIES.map((c) => findings.robustness.rows.find((r) => r.city === c && r.kind === "burglary" && r.key === k)!);
  const now = rows(key);
  const main = rows("main");
  const theft = CITIES.map((c) => findings.robustness.rows.find((r) => r.city === c && r.kind === "theft" && r.key === key)!.ratio);
  const x = (r: number) => `${Math.min(100, Math.max(0, ((r - 0.75) / 2) * 100))}%`;
  const choose = (k: string) => {
    setKey(k);
    if (k !== "main" && !tried.includes(k)) setTried([...tried, k]);
  };
  const versions = findings.robustness.rows.filter((r) => r.kind === "burglary");
  const held = versions.filter((r) => r.ratio_low > 1).length;

  return (
    <div className="mt-32">
      <h3 className="font-display text-4xl leading-[1.04] sm:text-5xl">Choose an objection</h3>
      <div className="mt-4 grid gap-x-14 gap-y-8 lg:mt-0 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="order-last lg:order-none">
          <ul className="border-b lg:mt-6 border-border">
            {Object.entries(DOUBTS).map(([k, [question]]) => (
              <li key={k} className="border-t border-border">
                <button type="button" aria-pressed={key === k} onClick={() => choose(key === k ? "main" : k)} className={`flex min-h-12 w-full items-center gap-3 py-2 text-left text-[1.05rem] transition-colors sm:text-lg ${key === k ? "text-signal" : "hover:text-signal"}`}>
                  <span aria-hidden className="mark h-5 shrink-0" style={{ background: tried.includes(k) ? "var(--signal)" : "var(--faint)" }} />
                  {question}
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className="lg:sticky lg:top-28 lg:self-start">
          <p className="min-h-[6.5rem] max-w-xl text-[1.05rem] leading-relaxed text-muted sm:text-lg" aria-live="polite">
            {key === "main" ? "The burglary result, before any objection. The line shows the 95% interval." : DOUBTS[key][1]}
          </p>
          <div className="relative mt-4">
            <span aria-hidden className="absolute -top-1 bottom-7 border-l-2 border-chance" style={{ left: x(1) }} />
            {now.map((r, i) => (
              <div key={r.city} className="border-t border-border py-2 sm:py-4">
                <div className="flex items-baseline justify-between">
                  <span className="relative z-10 bg-background pr-2 sm:text-lg">{CITY_NAME[r.city]}</span>
                  <span className="font-display text-4xl tabular-nums text-signal sm:text-5xl">{times(r.ratio, 2)}</span>
                </div>
                <div className="relative mt-2 h-7" role="img" aria-label={`${CITY_NAME[r.city]}: ${times(r.ratio, 2)}, interval ${times(r.ratio_low, 2)} to ${times(r.ratio_high, 2)}`}>
                  <span className="absolute top-1/2 h-px bg-signal transition-all duration-700" style={{ left: x(r.ratio_low), width: `calc(${x(r.ratio_high)} - ${x(r.ratio_low)})` }} />
                  <span className="absolute top-0 h-full w-[3px] border border-faint" style={{ left: x(main[i].ratio), opacity: key === "main" ? 0 : 1 }} />
                  <span className="absolute top-0 h-full w-1 bg-signal transition-all duration-700" style={{ left: x(r.ratio) }} />
                </div>
              </div>
            ))}
            <div aria-hidden className="relative h-7 border-t border-foreground/50 font-mono text-[0.85rem] text-muted">
              {[1, 1.5, 2, 2.5].map((n) => <span key={n} className="absolute top-1.5 -translate-x-1/2" style={{ left: x(n) }}>{n === 1 ? "chance" : `${n}×`}</span>)}
            </div>
          </div>
          <p className="mt-5 max-w-xl leading-relaxed sm:text-lg" aria-live="polite">
            {tried.length === 0
              ? "Seven ways to be wrong. Try the one that worries you most."
              : tried.length < 7
                ? `${tried.length} of 7 tried. Burglary is still above chance in every city.${key === "quarter" ? ` Theft drops to ${times(Math.min(...theft), 2)} to ${times(Math.max(...theft), 2)}.` : ""}`
                : `All seven tried. Burglary stays above chance in ${held} of ${versions.length} versions, counting the original.`}
          </p>
        </div>
      </div>
      <p className={`${body} mt-14`}>
        <strong>Some doubts can&apos;t be tested here.</strong>{" "}
        People who have just been burgled may be quicker to report the next thing. A repeat on a block is often a neighbor&apos;s home and not the same one. And nothing here covers what was never reported.
      </p>
    </div>
  );
}

export function Doubt() {
  return (
    <section id="doubt" className="scroll-mt-10 border-t border-border py-24 sm:py-36">
      <div className={wrap}>
        <ChapterTitle n={5} lead={<p>A pattern that turns up in three cities can still come from how it was measured. The records had already misled this study once.</p>}>
          Trying to break it
        </ChapterTitle>
        <Filing />
        <Board />
      </div>
    </section>
  );
}
