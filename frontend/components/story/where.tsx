"use client";

import { useEffect, useRef, useState } from "react";
import { ChapterTitle, wrap } from "@/components/story/chapter";
import { CITIES, CITY_NAME, count, findings, times } from "@/lib/findings";
import type { City } from "@/lib/types";

interface Area { d: string; name: string; events: number | null; ratio: number | null }
type Shapes = Record<City, { height: number; areas: Area[] }>;

const short = (name: string) => name.replace(/ \((Bronx|Manhattan|Brooklyn|Queens|Staten Island)\)$/, "");

export function Where() {
  const ref = useRef<HTMLElement>(null);
  const [shapes, setShapes] = useState<Shapes | null>(null);
  const [failed, setFailed] = useState(false);
  const [city, setCity] = useState<City>("chicago");
  const [compared, setCompared] = useState(false);
  const [chosen, setChosen] = useState<number | null>(null);

  useEffect(() => {
    const watcher = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      watcher.disconnect();
      fetch("/story/map.json").then((r) => (r.ok ? r.json() : Promise.reject(r.status))).then(setShapes, () => setFailed(true));
    }, { rootMargin: "1000px" });
    if (ref.current) watcher.observe(ref.current);
    return () => watcher.disconnect();
  }, []);

  const areas = shapes?.[city].areas ?? [];
  const known = areas.filter((a) => a.events);
  const most = Math.max(1, ...known.map((a) => a.events!));
  const byVolume = [...known].sort((a, b) => b.events! - a.events!);
  const byRatio = [...known].sort((a, b) => b.ratio! - a.ratio!);
  const busiest = byVolume.slice(0, 5);
  const fill = (a: Area) => {
    if (!a.events) return "transparent";
    if (!compared) return `color-mix(in oklab, var(--foreground) ${Math.round(6 + 90 * (a.events / most))}%, var(--background))`;
    if (a.ratio! < 1) return "color-mix(in oklab, var(--chance) 60%, var(--background))";
    return `color-mix(in oklab, var(--signal) ${Math.round(Math.min(100, 14 + 86 * ((a.ratio! - 1) / 1.5)))}%, var(--background))`;
  };
  const picked = chosen === null ? null : areas[chosen];
  const { above_one, total } = findings.neighborhoods;

  return (
    <section id="where" ref={ref} className="scroll-mt-10 border-t border-border bg-surface py-24 sm:py-36">
      <div className={wrap}>
        <ChapterTitle
          n={4}
          lead={<p>If another one is likeliest in the first few days, the next question is where to go. Look at the map, decide where you&apos;d send someone, and then compare it with chance.</p>}
        >
          What the totals conceal
        </ChapterTitle>

        <div className="mt-12 grid gap-x-14 gap-y-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <div>
            <div className="flex flex-wrap gap-x-6" role="group" aria-label="City">
              {CITIES.map((c) => (
                <button key={c} type="button" aria-pressed={c === city} onClick={() => { setCity(c); setChosen(null); }} className={`min-h-11 border-b-2 text-lg ${c === city ? "border-foreground" : "border-transparent text-muted hover:text-foreground"}`}>
                  {CITY_NAME[c]}
                </button>
              ))}
            </div>
            <div className="mt-4 flex h-[26rem] items-center justify-center sm:h-[40rem]">
              {shapes && (
                <svg key={city} viewBox={`-6 -6 1012 ${shapes[city].height + 12}`} className="h-full w-full" role="img" aria-label={`${CITY_NAME[city]} neighborhoods shaded by ${compared ? "how far repeats run above chance" : "number of reports"}. The table beside it lists the busiest five.`}>
                  {areas.map((a, i) => (
                    <path key={i} d={a.d} fill={fill(a)} fillRule="evenodd" stroke="var(--surface)" strokeWidth={2.5} style={{ transition: "fill 900ms ease", transitionDelay: `${(i * 37) % 400}ms`, cursor: a.events ? "pointer" : "default" }} onPointerEnter={(e) => e.pointerType === "mouse" && a.events && setChosen(i)} onClick={() => a.events && setChosen(i)} />
                  ))}
                  {areas.map((a, i) => !a.events && <path key={`e${i}`} d={a.d} fill="none" stroke="var(--border)" strokeWidth={1.5} pointerEvents="none" />)}
                  {picked && <path d={picked.d} fill="none" stroke="var(--foreground)" strokeWidth={5} strokeLinejoin="round" pointerEvents="none" />}
                </svg>
              )}
              {failed && <p className="text-signal">The map didn&apos;t load. The numbers are on the method page.</p>}
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-[0.95rem] text-muted">
              {compared ? (
                <>
                  <span className="flex items-center gap-2">chance <i aria-hidden className="block h-3.5 w-36" style={{ background: "linear-gradient(90deg, color-mix(in oklab, var(--signal) 14%, var(--background)), var(--signal))" }} /> 2.5× or more</span>
                  <span className="flex items-center gap-2"><i aria-hidden className="block h-3.5 w-3.5" style={{ background: "color-mix(in oklab, var(--chance) 60%, var(--background))" }} /> below chance</span>
                </>
              ) : (
                <span className="flex items-center gap-2">fewer reports <i aria-hidden className="block h-3.5 w-36" style={{ background: "linear-gradient(90deg, color-mix(in oklab, var(--foreground) 6%, var(--background)), color-mix(in oklab, var(--foreground) 96%, var(--background)))" }} /> more</span>
              )}
              <span className="flex items-center gap-2"><i aria-hidden className="block h-3.5 w-3.5 border border-border" /> too few to measure</span>
            </div>
          </div>

          <div className="lg:pt-14">
            <p className="font-display text-[1.75rem] leading-[1.14] sm:text-4xl">
              {compared ? "Take away the busyness, and the bright spots go with it." : "Where would you send someone?"}
            </p>
            <button type="button" className={`btn mt-6 ${compared ? "" : "btn-main"}`} onClick={() => setCompared(!compared)} disabled={!shapes}>
              {compared ? "Show the reports again" : "Compare with chance"}
            </button>

            <table className="mt-8 w-full text-left tabular-nums">
              <caption className="pb-2 text-left text-[0.98rem] text-muted">{CITY_NAME[city]}&apos;s five busiest neighborhoods</caption>
              <tbody aria-live="polite">
                {busiest.map((a) => {
                  const place = byRatio.indexOf(a) + 1;
                  return (
                    <tr key={a.name} className="border-t border-border align-baseline">
                      <th scope="row" className="py-2 pr-3 font-normal sm:text-lg">{short(a.name)}</th>
                      <td className="py-2 text-right">
                        {compared ? <><span className="text-signal">{times(a.ratio!, 2)}</span> <span className="text-[0.95rem] text-muted">{`${place} of ${known.length}`}</span></> : <span>{count(a.events!)}</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p className="mt-2 text-[0.95rem] text-muted">{compared ? "Repeats against chance, and where that ranks in the city." : "Reported burglary, robbery, vandalism, and vehicle theft."}</p>

            <p className="mt-6 min-h-14 border-l-[3px] border-foreground pl-4 leading-snug" aria-live="polite">
              {picked?.events
                ? `${short(picked.name)}: ${count(picked.events)} incidents${compared ? `, repeating at ${times(picked.ratio!, 2)} chance` : ""}.`
                : "Tap or point at a neighborhood."}
            </p>

            {compared && (
              <p className="mt-6 leading-relaxed text-muted sm:text-lg">
                A map of reports is mostly a map of where people and police reports are. Across the three cities, {above_one} of {total}{" "}
                neighborhoods repeat more than chance, busy and quiet alike. Small ones swing widely, so a single bright shape means little. None of this says how safe a place is.
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
