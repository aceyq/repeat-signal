"use client";

import { useMemo, useRef, useState } from "react";
import { FieldCanvas, type FieldLayout } from "@/components/story/field-canvas";
import type { SceneId } from "@/lib/intro";
import { followed, useField, type FieldData } from "@/lib/field";
import { count } from "@/lib/findings";

const ARRANGE: { key: FieldLayout; label: string }[] = [
  { key: "log", label: "By date" },
  { key: "places", label: "By place" },
  { key: "bands", label: "By how many" },
];
const heading = "text-balance font-display text-[1.9rem] leading-[1.08] sm:text-[clamp(2.1rem,3.3vw,3.2rem)]";
const text = "mt-4 text-[1.06rem] leading-relaxed text-muted sm:text-[1.15rem]";

/** One place, up close: how a quick repeat is counted. */
function Inspect({ data, place, another }: { data: FieldData; place: number; another: () => void }) {
  const days = Array.from(data.day.subarray(data.offsets[place], data.offsets[place + 1]));
  const first = days[0];
  const gaps = days.slice(1).map((d, i) => d - days[i]);
  const quick = (g: number) => g >= 1 && g <= 7;
  const n = gaps.filter(quick).length;
  return (
    <>
      <h2 className={heading}>{`${days.length} burglaries, ${n === 0 ? "none of them quick repeats" : n === 1 ? "one quick repeat" : `${n} quick repeats`}`}</h2>
      <div className="relative mt-5 h-14 border-b border-foreground/50" role="img" aria-label={`Burglaries on day ${days.map((d) => d - first).join(", ")} after the first`}>
        {days.map((d, i) => (
          <span key={i} className="absolute bottom-0 h-full w-[3px]" style={{ left: `${(98 * (d - first)) / Math.max(30, days[days.length - 1] - first)}%`, background: (i > 0 && quick(gaps[i - 1])) || (i < gaps.length && quick(gaps[i])) ? "var(--signal)" : "var(--foreground)" }} />
        ))}
      </div>
      <ol className="mt-3 text-[1rem] leading-relaxed">
        {gaps.slice(0, 4).map((g, i) => (
          <li key={i} className="flex justify-between gap-4 border-b border-border py-1">
            <span>{g === 0 ? "Again the same day" : `Again after ${count(g)} day${g === 1 ? "" : "s"}`}</span>
            <span className={quick(g) ? "text-signal" : "text-muted"}>{quick(g) ? "counts" : "doesn't count"}</span>
          </li>
        ))}
        {gaps.length > 4 && <li className="py-1 text-muted">{`and ${gaps.length - 4} more`}</li>}
      </ol>
      <p className="mt-3 text-[1rem] leading-relaxed text-muted">
        A quick repeat is another burglary at the same place 1 to 7 days later. The file can&apos;t say if it was the same home. Where this is has been left out.
      </p>
      <button type="button" className="btn mt-4" onClick={another}>Show another place</button>
      <span className="ml-4 hidden text-[0.98rem] text-muted lg:inline">or choose a bright group</span>
    </>
  );
}

export function FieldScenes({ id }: { id: SceneId }) {
  const { data, failed } = useField();
  const slot = useRef<HTMLDivElement>(null);
  const [arranged, setArranged] = useState<FieldLayout>("log");
  const [picked, setPicked] = useState<number | null>(null);
  const real = useMemo(() => (data ? followed(data, null) : null), [data]);
  // Opens on a real example of the rule: the first place with three burglaries and a quick repeat.
  const example = useMemo(() => {
    if (!data || !real) return 0;
    for (let p = 0; p < data.repeated; p++) if (data.offsets[p + 1] - data.offsets[p] === 3 && real.lit[data.offsets[p]]) return p;
    return 0;
  }, [data, real]);
  const place = picked ?? example;
  const total = data ? count(data.n) : "12,563";
  const quick = real ? count(real.count) : "448";
  const layout: FieldLayout = id === "one" ? "one" : id === "all" ? arranged : id === "title" ? "title" : "places";
  const title = id === "title";
  const several = data ? count(data.repeated) : "2,630";

  return (
    <div className="relative flex flex-1 flex-col">
      <div className="absolute inset-0" aria-hidden={title}>
        <FieldCanvas
          data={data}
          layout={layout}
          lit={id === "repeats" || id === "inspect" ? (real?.lit ?? null) : null}
          focus={id === "inspect" ? place : null}
          onPick={id === "inspect" ? setPicked : undefined}
          slot={slot}
          label={id === "one" ? "A single mark, standing for one burglary." : `${total} marks, one for each burglary Chicago recorded in two years.`}
        />
      </div>
      <div className={`pointer-events-none relative flex flex-1 gap-x-14 gap-y-5 ${title ? "flex-col" : "flex-col lg:flex-row lg:items-center"}`}>
        {title && <div ref={slot} className="-ml-[9px] min-h-[34svh] flex-1" />}
        <div className={`pointer-events-auto ${title ? "max-w-5xl" : "lg:w-[clamp(21rem,31vw,30rem)] lg:shrink-0"}`}>
          {failed && <p className="mb-3 text-signal">The marks didn&apos;t load. Refresh to try again, or read on.</p>}
          {id === "one" && (
            <>
              <h2 className={heading}>One record, one mark</h2>
              <p className={text}>From here on, everything is from the public files. This mark is a real burglary in Chicago. Its record doesn&apos;t say who was home, or whether it had happened there before.</p>
            </>
          )}
          {id === "all" && (
            <>
              <h2 className={heading}>{arranged === "log" ? `${total} of them` : arranged === "places" ? "Marks that touch share a place" : "Most places appear once"}</h2>
              <p className={text}>
                {arranged === "log" && "Every burglary Chicago recorded in two years, in the order they happened. Each one was somebody's break-in. Some were at the same place. In this order, you can't tell which."}
                {arranged === "places" && `Nothing was added or removed. The bright groups are ${several} places with more than one. The dim marks are places that appear once.`}
                {arranged === "bands" && "The same marks, sorted by how many burglaries their place had. The busiest places are at the top."}
              </p>
              <p className="mt-5 text-[1rem]">Arrange them yourself</p>
              <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Arrange the marks">
                {ARRANGE.map((a) => (
                  <button key={a.key} type="button" aria-pressed={arranged === a.key} onClick={() => setArranged(a.key)} className={`btn ${arranged === a.key ? "btn-on" : ""}`}>{a.label}</button>
                ))}
              </div>
            </>
          )}
          {id === "repeats" && (
            <>
              <h2 className={heading}>{`${quick} were followed by another within a week, at the same place`}</h2>
              <p className={text}>Each lit mark is one of those. In a table they are {quick} ordinary rows. You only see them by asking what came next at each place.</p>
            </>
          )}
          {id === "inspect" && data && (
            <Inspect data={data} place={place} another={() => setPicked(Math.floor(Math.random() * data.repeated))} />
          )}
          {title && (
            <>
              <h2 className="sr-only">Repeat Signal</h2>
              <p className="text-balance font-display text-[1.6rem] leading-[1.16] sm:text-[clamp(2rem,3.2vw,3.1rem)] sm:leading-[1.1]">
                {`${quick} quick repeats. Is more really coming, or is that just what busy places look like?`}
              </p>
              <p className="mt-4 text-[1.05rem] text-muted">An investigation of police records from three cities, by Acelynn Qiao</p>
            </>
          )}
        </div>
        {!title && <div ref={slot} className="min-h-[38svh] flex-1 self-stretch lg:min-h-[24rem]" />}
      </div>
    </div>
  );
}
