"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChapterTitle, wrap } from "@/components/story/chapter";
import { FieldCanvas } from "@/components/story/field-canvas";
import { deal, followed, useField } from "@/lib/field";
import { CITIES, CITY_NAME, count, findings, KIND_LABEL, KINDS, pct, repeatOf, times } from "@/lib/findings";

const MOST = 500;

/** One dot per shuffle, where its count of repeats landed. */
function Runs({ runs, real }: { runs: number[]; real: number }) {
  const W = 400;
  const H = 128;
  const x = (n: number) => (n / 500) * W;
  const stacks = new Map<number, number>();
  const dots = runs.map((r) => {
    const bin = Math.round(r / 5);
    const height = stacks.get(bin) ?? 0;
    stacks.set(bin, height + 1);
    return { bin, height };
  });
  const tallest = Math.max(1, ...stacks.values());
  const step = Math.min(6, (H - 30) / tallest);
  return (
    <svg viewBox={`0 0 ${W} ${H + 24}`} className="w-full overflow-visible" role="img" aria-label={`Repeats in each shuffle, against ${real} in the real records. ${runs.length} shuffles so far.`}>
      <line x1={0} x2={W} y1={H} y2={H} stroke="var(--faint)" />
      {dots.map((d, i) => (
        <rect key={i} x={x(d.bin * 5) - 1.7} y={H - (d.height + 1) * step} width={3.4} height={Math.max(0.8, step - 0.8)} fill="var(--chance)" />
      ))}
      <line x1={x(real)} x2={x(real)} y1={16} y2={H} stroke="var(--signal)" strokeWidth={3.4} />
      <text x={x(real)} y={9} textAnchor="end" fill="var(--signal)" fontSize={14}>What happened: {real}</text>
      {[0, 100, 200, 300, 400].map((n) => (
        <text key={n} x={x(n)} y={H + 18} textAnchor={n ? "middle" : "start"} fill="var(--muted)" fontSize={13}>{n}</text>
      ))}
    </svg>
  );
}

export function Deal() {
  const ref = useRef<HTMLElement>(null);
  const [near, setNear] = useState(false);
  const { data, failed } = useField(near);
  const [marks, setMarks] = useState<Int32Array | null>(null);
  const [runs, setRuns] = useState<number[]>([]);
  const [sorted, setSorted] = useState(false);

  useEffect(() => {
    const watcher = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "1200px" });
    if (ref.current) watcher.observe(ref.current);
    return () => watcher.disconnect();
  }, []);

  const real = useMemo(() => (data ? followed(data, null).count : 0), [data]);
  const shown = useMemo(() => (data ? followed(data, marks) : null), [data, marks]);

  const dealOnce = (times: number) => {
    if (!data) return;
    const counts: number[] = [];
    let latest: Int32Array | null = null;
    for (let i = 0; i < times; i++) {
      latest = deal(data);
      counts.push(followed(data, latest).count);
    }
    setSorted(false);
    setMarks(latest);
    setRuns((r) => [...r, ...counts].slice(0, MOST));
  };
  const full = runs.length >= MOST;
  const volume = findings.burglary_by_volume.chicago;
  const week = repeatOf("chicago", "burglary");

  return (
    <section id="deal" ref={ref} className="scroll-mt-10 border-t border-border bg-surface py-24 sm:py-36">
      <div className={wrap}>
        <ChapterTitle
          n={2}
          lead={
            <p>
              Theft failed the test. Here is burglary, with every one of Chicago&apos;s in place.{" "}
              <strong>The lit marks were followed by another burglary at the same place within a week.</strong> The next move is yours.
            </p>
          }
        >
          Deal the dates again
        </ChapterTitle>
      </div>

      <div className="mx-auto mt-10 grid max-w-[100rem] gap-x-10 gap-y-8 px-5 sm:px-10 lg:grid-cols-[minmax(0,1fr)_25rem] lg:items-start">
        <div className="h-[62svh] min-h-[24rem] lg:h-[82svh]">
          <FieldCanvas
            data={data}
            layout={sorted ? "bands" : "places"}
            marks={marks}
            lit={shown?.lit ?? null}
            litColor={marks ? "--chance" : "--signal"}
            box={(w, h) => ({ x: 0, y: 2, w, h: h - 4 })}
            label={`Every Chicago burglary grouped by place. ${shown?.count ?? ""} were followed by another at the same place within a week.`}
          />
        </div>

        <div className="lg:sticky lg:top-24">
          <p aria-live="polite">
            <span className="block font-display text-[6rem] font-light leading-[0.8] tracking-[-0.04em] tabular-nums" style={{ color: marks ? "var(--chance)" : "var(--signal)" }}>
              {shown ? shown.count : "…"}
            </span>
            <span className="mt-4 block text-lg">{marks ? "repeats within a week, with the dates dealt at random" : "repeats within a week, as recorded"}</span>
          </p>
          {failed && <p className="mt-3 text-signal">The marks didn&apos;t load. Refresh to try again.</p>}
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button type="button" className="btn btn-main" onClick={() => dealOnce(1)} disabled={!data || full}>
              Deal the dates
            </button>
            <button type="button" className="btn" onClick={() => dealOnce(Math.min(100, MOST - runs.length))} disabled={!data || full || !runs.length}>
              Deal 100 more
            </button>
            {marks && (
              <button type="button" className="text-link min-h-11 text-muted" onClick={() => setMarks(null)}>
                Put them back
              </button>
            )}
          </div>

          <div className="mt-8">
            <Runs runs={runs} real={real} />
            <p className="mt-3 min-h-[4.5rem] text-[1.02rem] leading-relaxed text-muted">
              {runs.length === 0 && "Each deal adds a mark here."}
              {runs.length > 0 && runs.length < 20 && `${runs.length === 1 ? "One deal" : `${runs.length} deals`} so far. Same places, same counts, same dates. Try a hundred.`}
              {runs.length >= 20 && `In ${runs.length} deals, chance never got past ${Math.max(...runs)}. What happened was ${real}. That gap is the repeat signal.`}
            </p>
          </div>

          {runs.length >= 20 && (
            <div className="border-t border-border pt-5">
              <p className="font-display text-2xl leading-tight">Is it the places with the most burglaries?</p>
              {!sorted ? (
                <button type="button" className="btn mt-4" onClick={() => { setMarks(null); setSorted(true); }}>
                  Sort places by how many they had
                </button>
              ) : (
                <>
                  <table className="mt-4 w-full text-left tabular-nums">
                    <thead className="text-[0.95rem] text-muted">
                      <tr><th className="pb-1 font-normal">Burglaries at the place</th><th className="pb-1 text-right font-normal">Repeats against chance</th></tr>
                    </thead>
                    <tbody>
                      {[...volume].reverse().map((v) => (
                        <tr key={v.label} className="border-t border-border">
                          <td className="py-1.5">{v.label.replace(" events", "").replace("10 or more", "10 or more")}</td>
                          <td className="py-1.5 text-right font-display text-2xl text-signal">{times(v.ratio)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <p className="mt-3 leading-relaxed text-muted">The reverse. It&apos;s strongest where only two or three were ever recorded, and a list of hotspots would leave those places off.</p>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      <div className={`${wrap} mt-24`}>
        <div className="grid gap-x-14 gap-y-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
          <div>
            <h3 className="font-display text-3xl leading-[1.08] sm:text-4xl">The same order in three cities</h3>
            <p className="mt-4 leading-relaxed text-muted">
              The study ran this test {findings.shuffles}{" "}
              times for each of six kinds of incident in three cities, {count(findings.counts.events)}{" "}
              incidents in all. 1× is chance. For Chicago burglary, {pct(week.observed, 1)}{" "}
              repeated within a week against {pct(week.expected, 1)}{" "}
              shuffled, which is {times(week.ratio, 2)}. Repeats are still rare: {Math.round(1000 * week.observed)}{" "}
              in every 1,000.
            </p>
          </div>
          <table className="w-full table-fixed border-collapse text-left tabular-nums">
            <caption className="sr-only">Repeats within seven days, as a multiple of chance</caption>
            <thead>
              <tr className="text-[0.95rem] text-muted">
                <th scope="col" className="w-[27%] pb-2 font-normal">Within 7 days</th>
                {CITIES.map((c) => <th key={c} scope="col" className="pb-2 font-normal">{CITY_NAME[c]}</th>)}
              </tr>
            </thead>
            <tbody>
              {KINDS.map((k) => (
                <tr key={k} className="border-t border-border">
                  <th scope="row" className="py-2.5 pr-2 font-normal sm:text-lg">{KIND_LABEL[k]}</th>
                  {CITIES.map((c) => {
                    const r = repeatOf(c, k).ratio;
                    return (
                      <td key={c} className="py-2.5 pr-3">
                        <span className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
                          <span className="w-14 font-mono text-[0.92rem]">{times(r, 2)}</span>
                          <span aria-hidden className="relative h-4 flex-1 border-l border-chance">
                            <span className="absolute inset-y-0.5 left-0" style={{ width: `${Math.min(100, ((r - 1) / 1.25) * 100)}%`, background: k === "burglary" ? "var(--signal)" : "var(--faint)" }} />
                          </span>
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
