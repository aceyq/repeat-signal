"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { body, Chapter, head, More, note, Source } from "@/components/look/frame";
import { isCalm, saw } from "@/lib/found";
import { CONTACT, SAN_DIEGO } from "@/lib/evidence";

/** Invented numbers, chosen to be easy to count. Nothing here comes from the study. */
const ALL = 1000;
const DIED = 10;
const DIED_CALLED = 6;
const LIVED = ALL - DIED;
const nyc = CONTACT.find((c) => c.id === "nyc")!;
type Ask = "killed" | "called";

/** Everyone who died comes first, then everyone who lived, in an order that never changes. */
const died = (i: number) => i < DIED;
const pct = (v: number) => (v >= 10 ? `${Math.round(v)}%` : v >= 1 ? `${v.toFixed(1)}%` : `${v.toFixed(2)}%`);

export function Turn() {
  const [callers, setCallers] = useState<number | null>(null);
  const [ask, setAsk] = useState<Ask>("killed");
  const [size, setSize] = useState({ w: 0, h: 0 });
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const live = useRef({ at: new Float32Array(ALL * 2), alpha: new Float32Array(ALL), ready: false });
  const holding = useRef(false);

  useEffect(() => {
    const el = box.current!;
    const seen = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    seen.observe(el);
    return () => seen.disconnect();
  }, []);

  const lived = callers ?? LIVED / 2;
  const known = callers !== null;
  const called = DIED_CALLED + lived;
  const not = ALL - called;
  const risk = (100 * DIED_CALLED) / called;
  const other = (100 * (DIED - DIED_CALLED)) / not;
  const split = size.w * (called / ALL);

  const plan = useMemo(() => {
    const spots = new Float32Array(ALL * 2);
    if (!size.w) return { spots, step: 10, tall: 20 };
    // Marks fill columns from the divider outward, so moving it moves only the marks beside it.
    const rows = size.w < 620 ? 20 : 10;
    const stepX = size.w / (ALL / rows);
    const stepY = size.h / rows;
    let left = 0, right = 0;
    for (let i = 0; i < ALL; i++) {
      const c = died(i) ? i < DIED_CALLED : i - DIED < lived;
      const n = c ? left++ : right++;
      const col = Math.floor(n / rows);
      const x = c ? col * stepX : size.w - (col + 1) * stepX;
      spots[i * 2] = x;
      spots[i * 2 + 1] = (n % rows) * stepY;
    }
    return { spots, step: stepX, tall: stepY };
  }, [size, lived]);

  useEffect(() => {
    const c = canvas.current;
    if (!c || !size.w) return;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    c.width = Math.round(size.w * ratio);
    c.height = Math.round(size.h * ratio);
    const ctx = c.getContext("2d")!;
    const css = getComputedStyle(c);
    const [signal, chance] = ["--signal", "--chance"].map((v) => css.getPropertyValue(v).trim());
    const now = live.current;
    const inside = (i: number) => {
      const c2 = died(i) ? i < DIED_CALLED : i - DIED < lived;
      return ask === "killed" ? died(i) : c2;
    };
    const want = Float32Array.from({ length: ALL }, (_, i) => (inside(i) ? 1 : 0.32));
    if (!now.ready) { now.at.set(plan.spots); now.alpha.set(want); now.ready = true; }
    const from = now.at.slice(), old = now.alpha.slice();
    const ms = isCalm() || holding.current ? 0 : 520;
    const began = performance.now();
    let frame = requestAnimationFrame(function tick(time) {
      const t = ms ? Math.min(1, (time - began) / ms) : 1;
      const e = 1 - (1 - t) ** 3;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, size.w, size.h);
      const w = plan.step * 0.42, h = plan.tall * 0.72;
      for (let i = 0; i < ALL; i++) {
        now.at[i * 2] = from[i * 2] + (plan.spots[i * 2] - from[i * 2]) * e;
        now.at[i * 2 + 1] = from[i * 2 + 1] + (plan.spots[i * 2 + 1] - from[i * 2 + 1]) * e;
        now.alpha[i] = old[i] + (want[i] - old[i]) * e;
        const px = now.at[i * 2] + plan.step * 0.29, py = now.at[i * 2 + 1] + plan.tall * 0.14;
        ctx.globalAlpha = now.alpha[i];
        if (died(i)) { ctx.fillStyle = signal; ctx.fillRect(px - w * 0.5, py - h * 0.08, w * 2, h * 1.16); }
        else if (known) { ctx.fillStyle = chance; ctx.fillRect(px, py, w, h); }
        else { ctx.strokeStyle = chance; ctx.globalAlpha = 0.5; ctx.strokeRect(px, py, w, h); }
      }
      ctx.globalAlpha = 1;
      if (t < 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [plan, size, ask, known, lived]);

  const move = (to: number) => { setCallers(Math.round(Math.max(20, Math.min(LIVED - 20, to)))); saw("turn"); };
  const slide = (e: React.PointerEvent) => {
    const b = box.current!.getBoundingClientRect();
    move(((e.clientX - b.left) / b.width) * ALL - DIED_CALLED);
  };
  const gap = risk / other;
  const looks = gap < 0.8 ? "calling looks protective" : gap > 1.25 ? "calling looks dangerous" : "calling looks like it makes no difference";

  return (
    <Chapter id="turn" title="Turn the question around" wide>
      <div className="mt-3 grid gap-x-14 gap-y-3 lg:min-h-[7.7rem] lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-end">
        <p className={head}>{known ? "Move the line anywhere. The death reviews never change." : "If six of ten people who were killed had called, did calling help?"}</p>
        <p className={body}>{known ? "Reviews show only the bright marks. Whether calling looks helpful or harmful depends entirely on the people they leave out." : "Reviews see only the ten bright marks. Nobody reviews the 990 who lived, so guess: how many of them had called? Drag the line."}</p>
      </div>
      <p className="mt-5 inline-block border border-dashed border-chance px-2.5 py-1 text-[0.95rem] text-chance">Invented numbers, for the idea only: 1,000 people living with abuse, 10 of them later killed</p>

      <div className="mt-4 flex justify-between text-[1rem]"><span>{known ? `${called} called` : "Called"}</span><span>{known ? `${not} didn’t` : "Didn’t"}</span></div>
      <div ref={box} data-turn className="relative mt-1 h-[19rem] w-full cursor-ew-resize select-none border-y border-dashed border-chance/50 sm:h-[min(38vh,23rem)]" style={{ touchAction: "pan-y" }}
        onPointerDown={(e) => { holding.current = true; e.currentTarget.setPointerCapture(e.pointerId); slide(e); }} onPointerMove={(e) => holding.current && slide(e)} onPointerUp={() => (holding.current = false)} onPointerCancel={() => (holding.current = false)}>
        <canvas ref={canvas} aria-hidden className="absolute inset-0 h-full w-full" />
        <button type="button" role="slider" aria-label="How many of the 990 people who lived had called" aria-valuemin={20} aria-valuemax={LIVED - 20} aria-valuenow={Math.round(lived)} aria-valuetext={known ? `${callers} of 990 had called. Then ${pct(risk)} of callers were killed, and ${pct(other)} of those who didn’t call.` : "Not set"}
          onKeyDown={(e) => { const by = { ArrowRight: 10, ArrowUp: 10, ArrowLeft: -10, ArrowDown: -10, PageUp: 100, PageDown: -100 }[e.key]; if (by) { e.preventDefault(); e.stopPropagation(); move(lived + by); } }}
          className="absolute -bottom-3 -top-3 flex w-11 -translate-x-1/2 items-center justify-center" style={{ left: split }}>
          <span aria-hidden className="absolute inset-y-0 w-[3px] bg-foreground" />
          <span aria-hidden className="relative flex h-9 w-9 items-center justify-center rounded-full bg-foreground text-lg text-background">↔</span>
        </button>
      </div>

      <div className="mt-6 grid gap-x-10 gap-y-3 md:grid-cols-2">
        {([["killed", "Of those killed, how many had called?", `${DIED_CALLED} of ${DIED}`, "60%", "What death reviews can count. It hasn’t moved."],
          ["called", "Of those who called, how many were killed?", known ? `${DIED_CALLED} of ${called}` : `${DIED_CALLED} of ?`, known ? pct(risk) : "?", known ? `Against ${pct(other)} of those who didn’t call. With this guess, ${looks}.` : "What you’d need to know. It depends on people no review covers."]] as [Ask, string, string, string, string][]).map(([k, q, of, big, small]) => (
          <button key={k} type="button" data-ask={k} aria-pressed={ask === k} onClick={() => setAsk(k)} className={`grid grid-cols-[1fr_auto] items-start gap-x-5 border-t-[3px] py-3 text-left ${ask === k ? "border-signal" : "border-border text-muted hover:text-foreground"}`}>
            <span><span className="block text-[1.1rem] leading-snug">{q}</span><span className={`mt-1 block ${note}`}>{small}</span></span>
            <span className="text-right font-display text-4xl leading-none tabular-nums sm:text-5xl">{big}<span className="mt-1 block font-sans text-[0.93rem] text-muted">{of}</span></span>
          </button>
        ))}
      </div>
      <div className="mt-6 max-w-[60rem] border-l-[3px] border-signal pl-4">
        <p className="leading-relaxed">The real gap: police had an earlier report in {nyc.counts![0]} of {nyc.counts![1]} <Source url={nyc.url}>New York City killings by a partner</Source>. The report doesn&apos;t say how many couples with an earlier report had no killing. That number is why this project can&apos;t say whether asking for help works.</p>
        <More label="Isn’t there data on calls?">
          <p>Some. <Source url={SAN_DIEGO.url}>San Diego County</Source> counted {SAN_DIEGO.calls.toLocaleString("en-US")} domestic violence calls and nine killings by a partner in {SAN_DIEGO.year}. But calls aren&apos;t people: one person can call many times, and the two counts aren&apos;t linked.</p>
          <p>Many people never call. In 2024 a government survey found 40% or 61% of partner violence was reported to police, depending on which version of its questions was used (<Source url="https://bjs.ojp.gov/document/verncvsi24.pdf">Bureau of Justice Statistics</Source>).</p>
        </More>
      </div>
    </Chapter>
  );
}
