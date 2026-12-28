"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { body, Chapter, goTo, head, More, note } from "@/components/look/frame";
import { remember, saw, useFound } from "@/lib/found";
import { ADVICE, range95, rising, STEPS } from "@/lib/records";
import { useTween } from "@/lib/use-tween";

const pct = (k: number, n: number) => (100 * k) / n;
const TRUE = rising(0);
const FACT = TRUE.map((s) => pct(s.k, s.n));
const START = Math.round(FACT[0]);
const THIRDS = ["shortest", "middle", "longest"];
type Compare = "none" | "advice" | "length";

export function Draw() {
  const found = useFound();
  const [mine, setMine] = useState<(number | null)[]>([START, null, null, null]);
  const [compare, setCompare] = useState<Compare>("none");
  const [size, setSize] = useState({ w: 900, h: 460 });
  const [touched, setTouched] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const holding = useRef(false);
  const shown = Boolean(found.shown);
  const grow = useTween(shown ? 1 : 0, 900);

  useEffect(() => {
    const el = box.current!;
    const seen = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    seen.observe(el);
    return () => seen.disconnect();
  }, []);

  const narrow = size.w < 620;
  const pad = { l: narrow ? 38 : 56, r: narrow ? 26 : 120, t: 26, b: narrow ? 66 : 62 };
  const x = (i: number) => pad.l + (narrow ? 20 : 50) + (i * (size.w - pad.l - pad.r - (narrow ? 30 : 60))) / 3;
  const y = (v: number) => pad.t + ((100 - v) / 100) * (size.h - pad.t - pad.b);
  const done = mine.every((v) => v !== null);

  const put = (i: number, v: number) => {
    if (i === 0 || shown) return;
    setTouched(i);
    setMine((m) => m.map((old, k) => (k === i ? Math.max(0, Math.min(100, Math.round(v))) : old)));
  };
  /** The nearest column takes the height of the pointer, so one sweep across the chart draws the whole line. */
  const sweep = (e: React.PointerEvent) => {
    const b = box.current!.getBoundingClientRect();
    const px = e.clientX - b.left, py = e.clientY - b.top;
    let near = 1;
    for (const i of [1, 2, 3]) if (Math.abs(x(i) - px) < Math.abs(x(near) - px)) near = i;
    if (px < (x(0) + x(1)) / 2) return;
    put(near, 100 - ((py - pad.t) / (size.h - pad.t - pad.b)) * 100);
  };
  const reveal = () => {
    remember({ shown: true, drew: done ? (mine as number[]) : undefined });
    saw("draw");
  };
  const again = () => { remember({ shown: false, drew: undefined }); setMine([START, null, null, null]); setCompare("none"); setTouched(null); };

  const guess = mine.map((v, i) => (v === null ? null : [x(i), y(v)])).filter(Boolean) as number[][];
  const line = (pts: number[][]) => pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("");
  const others = useMemo(() => ADVICE.slice(1).map((a, i) => ({ name: a.name, v: rising(i + 1).map((s) => pct(s.k, s.n)) })), []);
  const lengths = useMemo(() => [0, 1, 2].map((t) => rising(0, (r) => r.length === t)), []);
  const quiet = compare !== "none";

  const verdict = () => {
    if (!done) return "The line climbs from about half of reviews to nearly nine in ten.";
    const rise = mine[3]! - START, real = Math.round(FACT[3]) - START;
    const gap = Math.round(FACT[3]) - mine[3]!;
    if (rise <= 2) return `You expected no rise. By three or more services, it’s ${gap} points above your line.`;
    if (Math.abs(gap) <= 5) return "You ended close to the reviews. Look at how early the climb starts: most of the first jump comes with a single service.";
    return gap > 0 ? `You expected a rise of ${rise} points. It’s ${real}, and half of it comes with the very first service.` : `You expected a steeper climb than there was. It reaches ${Math.round(FACT[3])}%, not ${mine[3]}%.`;
  };

  return (
    <Chapter id="draw" title="Draw what you expect" className="paper">
      <div className="mt-3 grid gap-x-14 gap-y-3 lg:min-h-[7.7rem] lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-end">
        <p className={head}>{shown ? "The more services knew, the more often reviewers said “work together.”" : "As more services know, how often do reviewers say “work together”?"}</p>
        <p className={body} aria-live="polite">{shown ? verdict() : `When no service knew, ${START}% of reviews still recommended it. Sweep across the chart to draw the rest.`}</p>
      </div>

      <div ref={box} data-chart className={`relative mt-6 h-[25rem] w-full select-none sm:h-[min(52vh,31rem)] sm:min-h-[20rem] ${shown ? "" : "cursor-crosshair"}`} style={{ touchAction: shown ? "auto" : "pan-y pinch-zoom" }}
        onPointerDown={(e) => { if (shown) return; holding.current = true; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); sweep(e); }}
        onPointerMove={(e) => holding.current && sweep(e)}
        onPointerUp={() => (holding.current = false)}
        onPointerCancel={() => (holding.current = false)}>
        <svg width={size.w} height={size.h} className="absolute inset-0 overflow-visible" aria-hidden>
          {[0, 25, 50, 75, 100].map((v) => (
            <g key={v}>
              <line x1={pad.l} x2={size.w - pad.r + 24} y1={y(v)} y2={y(v)} stroke="var(--border)" />
              <text x={pad.l - 8} y={y(v) + 5} textAnchor="end" fontSize={14} fill="var(--muted)">{v}%</text>
            </g>
          ))}
          {STEPS.map((s, i) => (
            <g key={s} textAnchor="middle">
              <text x={x(i)} y={size.h - pad.b + 26} fontSize={narrow ? 13 : 16} fill="var(--foreground)">{narrow && i === 0 ? "None" : narrow && i === 3 ? "3 or more" : s}</text>
              {shown && <text x={x(i)} y={size.h - pad.b + 46} fontSize={13} fill="var(--muted)">{narrow ? `n=${TRUE[i].n}` : `${TRUE[i].n} reviews`}</text>}
            </g>
          ))}
          <text x={narrow ? size.w / 2 : (x(0) + x(3)) / 2} y={size.h - 2} textAnchor="middle" fontSize={13} fill="var(--muted)">Kinds of service that already knew</text>

          {!shown && !done && [1, 2, 3].map((i) => mine[i] === null && (
            <g key={i}><rect x={x(i) - (narrow ? 26 : 40)} width={narrow ? 52 : 80} y={y(100)} height={y(0) - y(100)} fill="var(--foreground)" opacity={0.045} /><text x={x(i)} y={y(50) + 6} textAnchor="middle" fontSize={22} fill="var(--muted)">?</text></g>
          ))}

          {/* The reader's line stays put when the real one arrives. */}
          {guess.length > 1 && <path d={line(guess)} fill="none" stroke="var(--muted)" strokeWidth={3} strokeDasharray={shown ? "7 6" : undefined} opacity={quiet ? 0.35 : 1} />}
          {shown && done && !quiet && FACT.map((v, i) => i > 0 && Math.abs(v - mine[i]!) >= 3 && (
            <g key={i} opacity={grow}>
              <line x1={x(i)} x2={x(i)} y1={y(mine[i]!)} y2={y(v)} stroke="var(--signal)" strokeWidth={1.5} strokeDasharray="2 3" />
              <text x={x(i) + 9} y={(y(mine[i]!) + y(v)) / 2 + 5} fontSize={14} fill="var(--signal)">{v > mine[i]! ? "+" : "−"}{Math.abs(Math.round(v) - mine[i]!)}</text>
            </g>
          ))}

          {shown && compare === "advice" && others.map((o) => (
            <g key={o.name} stroke="var(--chance)" fill="none">
              <path d={line(o.v.map((v, i) => [x(i), y(v)]))} strokeWidth={2} />
              {!narrow && <text x={x(3) + 14} y={y(o.v[3]) + (o.name === "Train staff" ? -2 : o.name === "Spot risk" ? 12 : 5)} fontSize={13.5} fill="var(--chance)" stroke="none">{o.name}</text>}
            </g>
          ))}
          {shown && compare === "length" && lengths.map((l, t) => {
            const a = pct(l[0].k, l[0].n), b = pct(l[3].k, l[3].n);
            return (
              <g key={t}>
                <path d={line([[x(0), y(a)], [x(3), y(b)]])} stroke="var(--chance)" strokeWidth={2} fill="none" />
                {[[0, a, l[0]], [3, b, l[3]]].map(([i, v]) => <circle key={String(i)} cx={x(i as number)} cy={y(v as number)} r={4} fill="var(--chance)" />)}
                {!narrow && <text x={x(3) + 14} y={y(b) + (t === 0 ? 14 : t === 1 ? -1 : 5)} fontSize={13.5} fill="var(--chance)">{THIRDS[t]} third</text>}
              </g>
            );
          })}

          {shown && (
            <g>
              {TRUE.map((s, i) => { const [lo, hi] = range95(s.k, s.n); const now = START + (FACT[i] - START) * grow; return (
                <g key={i}>
                  {!quiet && <line x1={x(i)} x2={x(i)} y1={y(now + (hi * 100 - FACT[i]) * grow)} y2={y(now - (FACT[i] - lo * 100) * grow)} stroke="var(--signal)" strokeWidth={7} opacity={0.22} />}
                  <circle cx={x(i)} cy={y(now)} r={narrow ? 6 : 8} fill="var(--signal)" />
                  <text x={x(i) + (i === 3 && !narrow ? 14 : 0)} y={(quiet ? y(now) - 14 : i === 3 && !narrow ? y(now) + 7 : y(now + (hi * 100 - FACT[i]) * grow) - 9)} textAnchor={i === 3 && !narrow ? "start" : "middle"} fontSize={narrow ? 17 : 22} fontFamily="var(--font-display)" fill="var(--signal)">{Math.round(FACT[i])}%</text>
                </g>); })}
              <path d={line(FACT.map((v, i) => [x(i), y(START + (v - START) * grow)]))} fill="none" stroke="var(--signal)" strokeWidth={3.5} />
            </g>
          )}
          {!shown && <><circle cx={x(0)} cy={y(START)} r={narrow ? 6 : 8} fill="var(--signal)" /><text x={x(0)} y={y(START) - 15} textAnchor="middle" fontSize={narrow ? 17 : 22} fontFamily="var(--font-display)" fill="var(--signal)">{START}%</text></>}
        </svg>
        {/* Each point is also a slider, for a keyboard or a screen reader. */}
        {!shown && [1, 2, 3].map((i) => (
          <button key={i} type="button" role="slider" aria-label={`Your guess when ${STEPS[i].toLowerCase()} ${i === 1 ? "service" : "services"} knew`} aria-orientation="vertical" aria-valuemin={0} aria-valuemax={100} aria-valuenow={mine[i] ?? START} aria-valuetext={mine[i] === null ? "Not set" : `${mine[i]} percent`}
            onKeyDown={(e) => {
              const by = { ArrowUp: 2, ArrowRight: 2, ArrowDown: -2, ArrowLeft: -2, PageUp: 10, PageDown: -10 }[e.key];
              if (by) { e.preventDefault(); e.stopPropagation(); put(i, (mine[i] ?? START) + by); }
            }}
            className="absolute flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center" style={{ left: x(i), top: y(mine[i] ?? START), opacity: mine[i] === null ? 0 : 1 }}>
            <span aria-hidden className="h-4 w-4 rounded-full border-[3px] border-muted bg-background" />
            {mine[i] !== null && <span aria-hidden className={`absolute bottom-full font-display tabular-nums text-muted ${touched === i ? "text-2xl" : "text-lg"}`}>{mine[i]}%</span>}
          </button>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
        {!shown ? (
          <>
            <button type="button" data-action="reveal" className="btn btn-main" onClick={reveal}>{done ? "Compare with the reviews" : "Skip the guess and show me"}</button>
            {guess.length > 1 && <button type="button" className="text-link min-h-11 text-muted" onClick={() => setMine([START, null, null, null])}>Clear</button>}
          </>
        ) : (
          <>
            {([["none", done ? "Your guess" : "This advice"], ["advice", "Other advice"], ["length", "Reviews of similar length"]] as [Compare, string][]).map(([k, label]) => (
              <button key={k} type="button" data-compare={k} aria-pressed={compare === k} onClick={() => setCompare(k)} className={`btn ${compare === k ? "btn-on" : ""}`}>{label}</button>
            ))}
            <button type="button" className="text-link min-h-11 px-1" onClick={() => goTo("reviews")}>See the marks themselves</button>
            <button type="button" data-action="again" className="text-link min-h-11 px-1 text-muted" onClick={again}>Draw again</button>
          </>
        )}
      </div>
      {shown && (
        <p className={`mt-4 max-w-[60rem] ${note}`} aria-live="polite">
          {compare === "advice" ? "Record-keeping climbs nearly as much. Raising awareness barely moves: reviewers ask for it whether or not anyone knew."
            : compare === "length" ? `Longer reviews recommend more of everything. But among the shortest third the gap is still ${lengths[0].filter((_, i) => i % 3 === 0).map((l) => `${Math.round(pct(l.k, l.n))}% (${l.k} of ${l.n})`).join(" to ")}.`
              : "A recommendation isn’t a finding that sharing failed. When more services are involved, there’s also more to coordinate. Pale bars show the 95% range."}
        </p>
      )}
      {shown && <More label="The numbers"><table className="tabular-nums"><tbody>{TRUE.map((s, i) => <tr key={i}><th scope="row" className="pr-6 text-left font-normal">{STEPS[i]}</th><td className="pr-6">{s.k} of {s.n}</td><td>{Math.round(FACT[i])}%</td></tr>)}</tbody></table><p>Three more reviews say a service knew without naming which, and are left out.</p></More>}
    </Chapter>
  );
}
