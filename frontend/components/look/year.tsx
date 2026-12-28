"use client";

import { useEffect, useRef, useState } from "react";
import { Chapter, head, note, Source } from "@/components/look/frame";
import { saw } from "@/lib/found";
import { CALLS, MOMENTS, REVIEW_URL, STATED_CALLS, type Call } from "@/lib/year";

const DAY = 86_400_000;
const FROM = Date.UTC(2023, 9, 1);
const TO = Date.UTC(2024, 10, 1);
const time = (day: string) => Date.parse(`${day}T00:00:00Z`);
const share = (t: number) => (100 * (t - FROM)) / (TO - FROM);
const words = (t: number, year = false) => new Date(t).toLocaleDateString("en-US", { month: "long", day: "numeric", ...(year ? { year: "numeric" } : {}), timeZone: "UTC" });
const MONTHS = Array.from({ length: 13 }, (_, i) => Date.UTC(2023, 9 + i, 1));
/** Calls on the same day stack upward, so three calls look like three. */
const floor = (c: Call) => CALLS.filter((o) => o.day === c.day && o.id < c.id).length;
/** Labels sit on the chart where the review's own turning points fall. `tier` keeps them apart. */
const FLAGS = [
  { m: "first", at: "2023-10-11", label: "They meet", tier: 0 },
  { m: "chance", at: "2024-04-08", label: "The clear chance", tier: 0 },
  { m: "wait", at: "2024-05-23", label: "A long wait", tier: 1 },
  { m: "charges", at: "2024-07-02", label: "Felony charges", tier: 0 },
  { m: "gun", at: "2024-10-14", label: "A gun", tier: 1 },
  { m: "shot", at: "2024-10-23", label: "He is shot", tier: 0 },
];
type Window = [number, number];

export function Year() {
  const [call, setCall] = useState<number | null>(null);
  const [flag, setFlag] = useState<string | null>(null);
  const [win, setWin] = useState<Window | null>(null);
  const plot = useRef<HTMLDivElement>(null);
  const start = useRef<{ t: number; x: number; moved: boolean } | null>(null);
  useEffect(() => { if (call !== null || flag || win) saw("year"); }, [call, flag, win]);

  const c = call === null ? null : CALLS[call];
  const m = MOMENTS.find((x) => x.id === flag) ?? null;
  const inside = win ? CALLS.filter((x) => time(x.day) + DAY / 2 >= win[0] && time(x.day) + DAY / 2 <= win[1]) : [];
  const days = win ? Math.max(1, Math.round((win[1] - win[0]) / DAY)) : 0;
  const lit = (x: Call) => (c ? x.id === c.id : win ? inside.includes(x) : m ? m.calls(x) : true);
  const pick = (id: number) => { setCall(id); setFlag(null); setWin(null); };
  const at = (e: React.PointerEvent) => { const b = plot.current!.getBoundingClientRect(); return FROM + Math.max(0, Math.min(1, (e.clientX - b.left) / b.width)) * (TO - FROM); };

  return (
    <Chapter id="year" title="A year of calls" wide>
      <div className="mt-3 min-h-[11.5rem] sm:min-h-[9.5rem]" aria-live="polite">
        {c ? (
          <div className="max-w-5xl"><p className={head}>{c.what}</p><p className="mt-3 text-[1.1rem] text-muted">{words(time(c.day), true)}. {c.by === "him" ? "He" : "She"} called. {c.came} <span className={note}><Source url={REVIEW_URL}>Review</Source>, page {c.page}.</span></p></div>
        ) : win ? (
          <div className="max-w-5xl"><p className={head}>{inside.length} {inside.length === 1 ? "call" : "calls"} in {days} {days === 1 ? "day" : "days"}</p><p className="mt-3 text-[1.1rem] text-muted">{words(win[0])} to {words(win[1])}. The review asks for a system that would count them like this by itself.</p></div>
        ) : m ? (
          <div className="grid max-w-6xl gap-x-12 gap-y-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]"><p className={head}>{m.title}</p><p className="text-[1.08rem] leading-relaxed text-muted">{m.body} <span className={note}><Source url={REVIEW_URL}>Review</Source>, pages {m.page}.</span></p></div>
        ) : (
          <div className="max-w-5xl"><p className={head}>One Minneapolis household called 911 {STATED_CALLS} times in a year.</p><p className="mt-3 text-[1.1rem] leading-relaxed text-muted">A neighbor, not a partner. The man who made most of the calls survived. Choose a mark to read the call<span className="max-sm:hidden">, or drag across the year to count</span>.</p></div>
        )}
      </div>

      <div className="mt-6 overflow-x-auto pb-1 max-sm:-mx-5 max-sm:px-5">
        <div className="min-w-[44rem]">
          <div className="relative h-16">
            {FLAGS.map((f) => (
              <button key={f.m} type="button" data-flag={f.m} aria-pressed={flag === f.m} onClick={() => { setFlag(flag === f.m ? null : f.m); setCall(null); setWin(null); }} className={`absolute min-h-8 whitespace-nowrap text-[0.98rem] hover:text-signal ${share(time(f.at)) > 80 ? "-translate-x-full pr-1.5 text-right" : "pl-1.5"} ${flag === f.m ? "text-signal" : "text-muted"}`} style={{ left: `${share(time(f.at) + DAY / 2)}%`, top: f.tier * 30 }}>{f.label}</button>
            ))}
          </div>
          <div ref={plot} data-year className="relative h-[clamp(11rem,34vh,19rem)] cursor-crosshair select-none border-b border-foreground/60" role="group" aria-label={`${CALLS.length} calls to 911, October 2023 to October 2024`} style={{ touchAction: "pan-x pan-y" }}
            onPointerDown={(e) => { if (e.pointerType !== "touch") start.current = { t: at(e), x: e.clientX, moved: false }; }}
            onPointerMove={(e) => {
              const s = start.current;
              if (!s || (!s.moved && Math.abs(e.clientX - s.x) < 6)) return;
              if (!s.moved) { s.moved = true; e.currentTarget.setPointerCapture(e.pointerId); }
              const t = at(e);
              setCall(null); setFlag(null);
              setWin([Math.min(s.t, t), Math.max(s.t, t)]);
            }}
            onPointerUp={() => { const s = start.current; start.current = null; if (s && !s.moved && win) setWin(null); }}
            onPointerCancel={() => (start.current = null)}>
            {FLAGS.map((f) => <span key={f.m} aria-hidden className={`absolute bottom-0 border-l ${flag === f.m ? "border-signal" : "border-border"} ${f.m === "shot" || f.m === "chance" ? "border-dashed" : ""}`} style={{ left: `${share(time(f.at) + DAY / 2)}%`, top: f.tier ? -30 : -60 }} />)}
            {win && <span aria-hidden className="absolute inset-y-0 border-x-2 border-signal bg-signal/10" style={{ left: `${share(win[0])}%`, width: `${share(win[1]) - share(win[0])}%` }} />}
            {CALLS.map((x) => (
              <button key={x.id} type="button" data-call={x.id} tabIndex={x.id === (call ?? 0) ? 0 : -1} aria-pressed={x.id === call} aria-label={`${words(time(x.day), true)}, ${x.by === "him" ? "he" : "she"} called: ${x.what}`} onClick={() => pick(x.id)}
                onKeyDown={(e) => {
                  const to = e.key === "ArrowRight" ? x.id + 1 : e.key === "ArrowLeft" ? x.id - 1 : -1;
                  if (to < 0 || to >= CALLS.length) return;
                  e.preventDefault(); e.stopPropagation(); pick(to);
                  (plot.current?.querySelector(`[data-call="${to}"]`) as HTMLElement | null)?.focus();
                }}
                className="group absolute w-5 -translate-x-1/2" style={{ left: `${share(time(x.day) + DAY / 2)}%`, bottom: `${floor(x) * 28}%`, height: "26%" }}>
                <span aria-hidden className="mx-auto block h-full w-[6px] transition-colors duration-200 group-hover:bg-foreground" style={{ background: x.id === call ? "var(--foreground)" : lit(x) ? "var(--signal)" : "var(--faint)" }} />
              </button>
            ))}
          </div>
          <div aria-hidden className="relative h-7 text-[0.88rem] text-muted">{MONTHS.map((t, i) => <span key={t} className="absolute top-1.5" style={{ left: `${share(t)}%` }}>{new Date(t).toLocaleDateString("en-US", { month: "short", timeZone: "UTC" })}{i === 0 ? " ’23" : i === 3 ? " ’24" : ""}</span>)}</div>
        </div>
      </div>
      <div className={`mt-2 flex flex-wrap items-center gap-x-6 ${note}`}>
        <span>The review&apos;s text says {STATED_CALLS} calls. Its timeline lists these {CALLS.length}.</span>
        <button type="button" data-flag="credit" onClick={() => { setFlag("credit"); setCall(null); setWin(null); }} className="text-link min-h-10">What the review credits, and asks for</button>
        {(c || m || win) && <button type="button" data-action="reset" onClick={() => { setCall(null); setFlag(null); setWin(null); }} className="text-link min-h-10">Back to the whole year</button>}
      </div>
    </Chapter>
  );
}
