"use client";

import { Beat, Stage, StageControls } from "@/components/story/stage";
import { FieldCanvas, type FieldLayout } from "@/components/story/field-canvas";
import { useField } from "@/lib/field";
import { count } from "@/lib/findings";

const KNOWN: [string, string | null][] = [
  ["When it happened, to the minute", "Date"],
  ["What she was afraid of, in her own words", null],
  ["Someone trying to break in the front door", "Type"],
  ["That she had already called three times", null],
  ["That a roommate had called as well", null],
  ["An apartment, and which one", "Block"],
  ["What the last officers were told, and weren't", null],
  ["An arrest, and what it was for", "Arrest"],
];
const ROW = [
  ["Date", "Aug 14, 2025, 10:20 PM"],
  ["Type", "Battery, domestic"],
  ["Block", "0XX W Example St"],
  ["Arrest", "No"],
];
const STEPS = 5;
const LAYOUTS: FieldLayout[] = ["hidden", "hidden", "log", "places", "title"];

export function RecordToField() {
  return (
    <Stage id="the-record" label="From one night to thousands of rows" steps={STEPS} pace={80} scene={Scene} />
  );
}

function Scene({ step, go }: { step: number; go: (n: number) => void }) {
  const { data, failed } = useField();
  const filed = step >= 1;
  const singles = data ? data.offsets.length - 1 - data.repeated : 0;

  return (
    <div className="relative h-full">
      <div className="absolute inset-0">
        <FieldCanvas
          data={data}
          layout={LAYOUTS[step]}
          label={
            step === 3
              ? "The same marks grouped by place. Places with two or more burglaries are at the top, each group joined by a line."
              : "A field of marks, one for every burglary recorded in Chicago in two years."
          }
          box={(w, h) => {
            const side = w >= 1024;
            if (step === 4) return side ? { x: w * 0.06, y: 90, w: Math.min(w * 0.88, 1300), h: h * 0.47 } : { x: 20, y: 84, w: w - 40, h: h * 0.42 };
            return side ? { x: Math.max(w * 0.4, 470), y: 84, w: w - Math.max(w * 0.4, 470) - 40, h: h - 84 - 116 } : { x: 20, y: 72, w: w - 40, h: h * (h < 700 ? 0.33 : 0.42) };
          }}
        />
      </div>

      {/* One night, and the row it would become */}
      <div className={`absolute inset-0 transition-opacity duration-500 ${step < 2 ? "" : "pointer-events-none opacity-0"}`}>
        <div className="mx-auto grid h-full max-w-[110rem] content-center gap-x-16 gap-y-6 px-5 pb-28 pt-20 sm:px-10 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:items-center">
          <div>
            <h2 className="max-w-xl text-balance font-display text-[1.75rem] leading-[1.1] sm:text-5xl">
              {filed ? "What a row has room for" : "What the city's review could piece together"}
            </h2>
            <ul className={`mt-5 max-w-2xl sm:mt-8 ${filed ? "hidden lg:block" : ""}`}>
              {KNOWN.map(([text, field]) => (
                <li key={text} className="flex items-baseline justify-between gap-4 border-t border-border py-1.5 text-[1rem] sm:py-2.5 sm:text-[1.15rem]">
                  <span className="transition-all duration-500" style={{ color: filed && !field ? "var(--faint)" : undefined, textDecoration: filed && !field ? "line-through" : "none" }}>
                    {text}
                  </span>
                  <span className={`shrink-0 font-mono text-[0.8rem] transition-opacity duration-500 ${filed ? "" : "opacity-0"} ${field ? "text-foreground" : "text-signal"}`}>
                    {field ? field : "no field"}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <figure className={`paper bg-background p-5 text-foreground transition-all duration-700 sm:p-9 lg:rotate-[0.6deg] ${filed ? "" : "hidden opacity-[0.13] lg:block"}`}>
            <p className="font-mono text-[0.8rem] text-muted">Incident report, public version</p>
            <dl className="mt-3 font-mono text-[0.9rem] sm:mt-6 sm:text-base">
              {ROW.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[8.5rem_1fr] border-t border-border py-1.5 sm:grid-cols-[10rem_1fr] sm:py-3">
                  <dt className="text-muted">{k}</dt>
                  <dd className={`transition-opacity duration-500 ${filed ? "" : "opacity-0"}`}>{v}</dd>
                </div>
              ))}
              <div className={`grid grid-cols-[8.5rem_1fr] border-y-2 border-signal py-1.5 text-signal transition-opacity delay-500 duration-500 sm:grid-cols-[10rem_1fr] sm:py-3 ${filed ? "" : "opacity-0"}`}>
                <dt>Earlier calls</dt>
                <dd>There is no such field</dd>
              </div>
            </dl>
            <p className="py-2 leading-snug text-muted lg:hidden">Also gone: her words, the roommate&apos;s call, and what the last officers were told.</p>
            <figcaption className="mt-3 text-[0.85rem] leading-snug text-muted sm:mt-5 sm:text-[0.95rem]">
              A made-up example using Chicago&apos;s fields. The 2014 case isn&apos;t in this project&apos;s data, which begins in July 2024.
            </figcaption>
          </figure>
        </div>
      </div>

      {/* Thousands of rows */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 gutter pb-[6rem] sm:pb-28 lg:inset-y-0 lg:right-auto lg:flex lg:w-[29rem] lg:items-center lg:pb-0 xl:w-[max(32rem,38vw)]">
        <div className="beats items-end lg:items-center">
          <Beat on={step === 2}>
            <h2 className="font-display text-[1.9rem] leading-[1.08] sm:text-5xl">Now shrink every row to a mark</h2>
            <p className="mt-3 text-[1.02rem] leading-relaxed text-muted sm:mt-5 sm:text-lg">
              These are all {data ? count(data.n) : "12,563"}{" "}
              burglaries Chicago recorded between July 2024 and June 2026, one mark each, in the order they happened. Some of them happened at the same place. You can&apos;t tell which.
            </p>
            {failed && <p className="mt-3 text-signal">The marks didn&apos;t load. Refresh to try again, or read on.</p>}
          </Beat>
          <Beat on={step === 3}>
            <h2 className="font-display text-[1.9rem] leading-[1.08] sm:text-5xl">Marks that touch share a place</h2>
            <p className="mt-3 text-[1.02rem] leading-relaxed text-muted sm:mt-5 sm:text-lg">
              {data && (
                <>
                  {count(singles)}{" "}
                  places had one burglary in two years. The bright groups are the {count(data.repeated)}{" "}
                  that had more, and they hold {count(data.offsets[data.repeated])}{" "}
                  of the marks.
                </>
              )}{" "}
              Nothing was added. The rows only had to be put next to each other.
            </p>
          </Beat>
        </div>
      </div>

      {/* The title, made of the same marks */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 px-5 pb-24 sm:px-[6%] sm:pb-28">
        <div className="beats">
          <Beat on={step === 4} className="max-w-4xl">
            <h2 className="sr-only">Repeat Signal</h2>
            <p className="text-balance font-display text-[1.6rem] leading-[1.16] sm:text-[min(2.6rem,5vh)]">
              When something is reported at a place, does it mean more is coming, or is that place just busy?
            </p>
            <p className="mt-4 text-muted">An investigation of three cities&apos; police records, by Acelynn Qiao</p>
          </Beat>
        </div>
      </div>

      <div className={`absolute inset-x-0 bottom-0 px-5 pb-5 sm:pb-8 ${step === 4 ? "sm:px-[6%]" : "gutter"}`}>
        <StageControls
          step={step}
          steps={STEPS}
          go={go}
          labels={{ 0: "Turn it into a row", 1: "Now every row", 2: "Connect them", 3: "Carry on", 4: "Start" }}
          skip={step < 4 ? { href: "#question", label: "Skip ahead" } : { href: "/summary", label: "One-minute version" }}
        />
      </div>
    </div>
  );
}
