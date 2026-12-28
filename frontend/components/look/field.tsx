"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { body, Chapter, goTo, head, More, note, Source } from "@/components/look/frame";
import { isCalm, remember, saw, useFound } from "@/lib/found";
import { groupsFor, LENSES, type Group, type LensId } from "@/lib/lenses";
import { ADVICE, REVIEWS, SERVICES, STEPS, type Review } from "@/lib/records";
import { CODED, LIBRARY } from "@/lib/study";

const N = REVIEWS.length;
const MANY = REVIEWS.filter((r) => r.services >= 3);
const HEARD = MANY.filter((r) => r.marac).length;
const LENGTHS = ["Any length", "Shortest third", "Middle third", "Longest third"];
interface Placed { group: Group; y: number; x: number }

/** Finds the largest mark that lets every group fit, then gives each review a place. */
function arrange(groups: Group[], width: number, height: number, narrow: boolean) {
  const gutter = narrow || groups.length === 1 ? 0 : 196;
  const label = narrow && groups.length > 1 ? 24 : 0;
  const least = (g: Group) => (narrow ? 0 : g.name.length > 23 ? 58 : 40);
  const gap = narrow ? 10 : 16;
  let size = narrow ? 11 : 19;
  const lines = (s: number) => groups.map((g) => Math.ceil(g.members.length / Math.max(1, Math.floor((width - gutter) / s))));
  const tall = (s: number) => lines(s).reduce((sum, l, i) => sum + Math.max(l * s * 4.1, least(groups[i])) + label + gap, 0) - gap;
  while (size > 3.2 && tall(size) > height) size -= 0.2;
  const cols = Math.max(1, Math.floor((width - gutter) / size));
  const spots = new Float32Array(N * 2);
  const placed: Placed[] = [];
  let y = 0;
  groups.forEach((group, g) => {
    placed.push({ group, y, x: gutter });
    group.members.forEach((r, i) => {
      spots[r.id * 2] = gutter + (i % cols) * size;
      spots[r.id * 2 + 1] = y + label + Math.floor(i / cols) * size * 4.1;
    });
    y += Math.max(lines(size)[g] * size * 4.1, least(group)) + label + gap;
  });
  return { size, spots, placed, height: y - gap };
}

/** The 453 marks. A mark keeps its identity: change the question and the same marks travel to their new places. */
function Marks({ groups, picked, onPick, service, dim, bold, tag }: { groups: Group[]; picked: string | null; onPick: (id: string) => void; service: number | null; dim: (r: Review) => boolean; bold: ((r: Review) => boolean) | null; tag: (g: Group) => string }) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [room, setRoom] = useState({ w: 0, h: 0 });
  const [hover, setHover] = useState<{ r: Review; x: number; y: number } | null>(null);
  const live = useRef({ at: new Float32Array(N * 2), size: 0, alpha: new Float32Array(N).fill(1), ready: false });

  useEffect(() => {
    const el = box.current!;
    const seen = new ResizeObserver(() => setRoom({ w: el.clientWidth, h: el.clientHeight }));
    seen.observe(el);
    return () => seen.disconnect();
  }, []);

  const narrow = room.w > 0 && room.w < 620;
  const plan = useMemo(() => (room.w ? arrange(groups, room.w, room.h, narrow) : null), [groups, room.w, room.h, narrow]);

  useEffect(() => {
    const c = canvas.current;
    if (!c || !plan) return;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    if (c.width !== Math.round(room.w * ratio) || c.height !== Math.round(room.h * ratio)) {
      c.width = Math.round(room.w * ratio);
      c.height = Math.round(room.h * ratio);
    }
    const ctx = c.getContext("2d")!;
    const css = getComputedStyle(c);
    const [signal, bright, faint] = ["--signal", "--foreground", "--faint"].map((v) => css.getPropertyValue(v).trim());
    const now = live.current;
    const where = new Map<number, string>();
    groups.forEach((g) => g.members.forEach((r) => where.set(r.id, g.id)));
    const want = REVIEWS.map((r) => ((picked && where.get(r.id) !== picked) || dim(r) || (service !== null && !((r.mask >> service) & 1)) ? 0.2 : 1));
    if (!now.ready) {
      now.at.set(plan.spots);
      now.size = plan.size;
      now.alpha.set(want);
      now.ready = true;
    }
    const from = { at: now.at.slice(), size: now.size, alpha: now.alpha.slice() };
    const moves = plan.spots.some((v, i) => Math.abs(v - from.at[i]) > 0.5);
    const length = isCalm() ? 0 : moves ? 760 : 220;
    const lag = moves ? 260 : 0;

    const draw = () => {
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, room.w, room.h);
      const s = now.size, w = s * 0.62, cell = (s * 3.5) / 8;
      for (const lit of [0, 1, 2]) {
        for (let i = 0; i < N; i++) {
          // In the advice view, a review that gave the advice has a light body, so it shows even with no service lit.
          ctx.fillStyle = lit === 0 && bold?.(REVIEWS[i]) ? bright : [faint, signal, bright][lit];
          const mask = REVIEWS[i].mask;
          ctx.globalAlpha = now.alpha[i] * (lit ? 1 : 0.55);
          for (let k = 0; k < 8; k++) {
            const on = (mask >> k) & 1 ? (service === k ? 2 : 1) : 0;
            if (on === lit) ctx.fillRect(now.at[i * 2], now.at[i * 2 + 1] + k * cell, w, cell * (cell > 2.6 ? 0.78 : 1));
          }
        }
      }
      ctx.globalAlpha = 1;
    };
    const began = performance.now();
    let frame = requestAnimationFrame(function tick(time) {
      let busy = false;
      const all = length ? Math.min(1, (time - began) / length) : 1;
      now.size = from.size + (plan.size - from.size) * Math.max(0, all);
      for (let i = 0; i < N; i++) {
        const late = length ? ((plan.spots[i * 2] / Math.max(1, room.w)) * lag) : 0;
        const t = length ? Math.min(1, Math.max(0, (time - began - late) / length)) : 1;
        const e = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
        now.at[i * 2] = from.at[i * 2] + (plan.spots[i * 2] - from.at[i * 2]) * e;
        now.at[i * 2 + 1] = from.at[i * 2 + 1] + (plan.spots[i * 2 + 1] - from.at[i * 2 + 1]) * e;
        now.alpha[i] = from.alpha[i] + (want[i] - from.alpha[i]) * Math.min(1, t * 1.4);
        if (t < 1) busy = true;
      }
      draw();
      if (busy) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [plan, groups, picked, service, dim, bold, room]);

  const find = useCallback((x: number, y: number) => {
    if (!plan) return null;
    const s = plan.size;
    for (let i = 0; i < N; i++) if (x >= plan.spots[i * 2] - 1 && x < plan.spots[i * 2] + s && y >= plan.spots[i * 2 + 1] - 1 && y < plan.spots[i * 2 + 1] + s * 4.1) return REVIEWS[i];
    return null;
  }, [plan]);
  const point = (e: React.PointerEvent) => {
    const b = box.current!.getBoundingClientRect();
    const x = e.clientX - b.left, y = e.clientY - b.top;
    const r = find(x, y);
    setHover(r ? { r, x, y } : null);
    return r;
  };
  const names = (r: Review) => SERVICES.filter((_, i) => (r.mask >> i) & 1).map((n, i) => (i ? n.toLowerCase() : n)).join(", ");

  return (
    <div ref={box} data-field className="relative h-[34rem] w-full sm:h-[min(60vh,40rem)] sm:min-h-[26rem]" onPointerMove={(e) => e.pointerType === "mouse" && point(e)} onPointerLeave={() => setHover(null)}
      onClick={(e) => { const r = point(e as unknown as React.PointerEvent); const g = r && groups.find((x) => x.members.includes(r)); if (g && groups.length > 1) onPick(g.id); }}>
      <canvas ref={canvas} aria-hidden className="absolute inset-0 h-full w-full" />
      {plan && groups.length > 1 && plan.placed.map(({ group: g, y }) => (
        <button key={g.id} type="button" data-group={g.id} aria-pressed={picked === g.id} onClick={(e) => { e.stopPropagation(); onPick(g.id); }}
          className={`absolute left-0 z-10 text-left leading-tight transition-[top,opacity] duration-700 motion-reduce:transition-none hover:text-signal sm:w-[11.4rem] ${picked && picked !== g.id ? "opacity-55" : ""} ${picked === g.id ? "text-signal" : ""} max-sm:flex max-sm:min-h-6 max-sm:items-baseline max-sm:gap-2`} style={{ top: y }}>
          <span className="block text-[0.98rem]">{g.name}</span>
          <span className="block text-[0.93rem] tabular-nums text-muted">{tag(g)}</span>
        </button>
      ))}
      {hover && (
        <div className="pointer-events-none absolute z-20 w-60 border border-border bg-surface px-3 py-2 text-[0.92rem] leading-snug" style={{ left: Math.min(hover.x + 14, room.w - 250), top: Math.min(hover.y + 18, room.h - 70) }}>
          <span className="text-muted">One review.</span> {hover.r.mask ? `${names(hover.r)} knew.` : hover.r.anyService ? "A service knew. The label doesn’t say which." : "No service is named."}
        </div>
      )}
    </div>
  );
}

const SAY: Record<LensId, { line: string; more: string }> = {
  all: { line: "453 killings by a partner. One mark for each review.", more: "Each mark has eight slots, one for each kind of service. A slot is lit if that service already knew the person responsible was abusive." },
  who: { line: "Most weren’t secrets.", more: "In 59 reviews, the only people named as knowing were family, friends, or coworkers." },
  count: { line: "It’s often nobody, or many.", more: "140 reviews name three or more kinds of service. That’s more than name exactly one." },
  mix: { line: "Police are in almost every mix.", more: "Beyond the first few, nearly every combination is its own." },
  advice: { line: "", more: "" },
  gaps: { line: "A quarter of the reviews are silent.", more: "A missing label can mean nobody knew. It can also mean the review didn’t say, and the labels can’t tell those apart." },
};

export function Field() {
  const [lens, setLens] = useState<LensId>("all");
  const [picked, setPicked] = useState<string | null>(null);
  const [service, setService] = useState<number | null>(null);
  const [advice, setAdvice] = useState(0);
  const [length, setLength] = useState(0);
  const { shown } = useFound();
  const locked = lens === "advice" && !shown;
  const view = locked ? "count" : lens;
  const groups = useMemo(() => groupsFor(view, advice), [view, advice]);
  const onAdvice = view === "advice";
  const kept = useCallback((r: Review) => !onAdvice || length === 0 || r.length === length - 1, [onAdvice, length]);
  const dim = useCallback((r: Review) => !kept(r) || (onAdvice && !r.advice[advice]), [kept, onAdvice, advice]);
  const bold = useCallback((r: Review) => kept(r) && r.advice[advice], [kept, advice]);
  const chosen = groups.find((g) => g.id === picked) ?? null;
  const base = (chosen ? chosen.members : REVIEWS).filter(kept);
  const pct = (k: number, n: number) => (n ? Math.round((100 * k) / n) : 0);
  const tag = (g: Group) => {
    const m = g.members.filter(kept);
    if (onAdvice) { const k = m.filter((r) => r.advice[advice]).length; return m.length < 10 ? `${k} of ${m.length}` : `${pct(k, m.length)}%, ${k} of ${m.length}`; }
    if (service !== null) return `${m.filter((r) => (r.mask >> service) & 1).length} of ${m.length}`;
    return String(m.length);
  };
  const ask = (id: LensId) => { setLens(id); setPicked(null); setLength(0); saw(`field-${id}`); };
  const ends = STEPS.map((_, s) => groups.find((g) => g.id === `s${s}`)?.members.filter(kept) ?? []);
  const share = (m: Review[]) => pct(m.filter((r) => r.advice[advice]).length, m.length);
  const say = onAdvice
    ? { line: `${ADVICE[advice].name}: from ${share(ends[0])}% to ${share(ends[3])}%`, more: "Light marks are reviews that gave this advice, grouped by how many services knew. It doesn’t mean a service failed, and it can’t show that following it would have changed an ending." }
    : locked
      ? { line: "Guess before you look.", more: "The answer is more interesting if you’ve pictured it first. You can also skip straight to it." }
      : SAY[view];
  const fresh = lens === "all" && !picked && service === null;

  return (
    <Chapter id="reviews" title="Who already knew?" wide>
      <div className="mt-3 grid gap-x-12 gap-y-3 max-sm:min-h-[12.5rem] max-sm:content-start lg:min-h-[7.7rem] lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-end" aria-live="polite">
        <p className={head}>{say.line}</p>
        <p className={body}>{say.more}</p>
      </div>
      <div className="mt-5 flex gap-2 max-sm:-mx-5 max-sm:overflow-x-auto max-sm:px-5 max-sm:pb-2 sm:flex-wrap" role="group" aria-label="Arrange the reviews by a question">
        {LENSES.map((l) => <button key={l.id} type="button" data-lens={l.id} aria-pressed={lens === l.id} onClick={() => ask(l.id)} className={`btn shrink-0 lg:px-3 2xl:px-[1.15rem] ${lens === l.id ? "btn-on" : ""}`}>{l.ask}</button>)}
      </div>

      <div className="mt-7 grid gap-x-12 gap-y-6 lg:grid-cols-[minmax(0,1fr)_17.5rem]">
        <div className="relative">
          <Marks groups={groups} picked={picked} onPick={(id) => setPicked(picked === id ? null : id)} service={service} dim={dim} bold={onAdvice ? bold : null} tag={tag} />
          {locked && (
            <div className="absolute inset-0 z-30 flex items-center justify-center bg-background/80">
              <div className="max-w-md border border-border bg-surface p-6">
                <p className="font-display text-2xl leading-snug">What would you expect? Try drawing it before the marks move.</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button type="button" className="btn btn-main" onClick={() => goTo("draw")}>Draw my guess</button>
                  <button type="button" className="btn" onClick={() => remember({ shown: true })}>Just show me</button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* The key is one mark, enlarged. Its slots are also the controls. */}
        <div>
          <p className="font-display text-2xl leading-tight tabular-nums">{base.length} {chosen ? "selected" : "reviews"}</p>
          <p className={`mt-0.5 min-h-[2.6em] ${note}`}>{chosen ? chosen.name : "Choose a service, or any group of marks."}</p>
          <ul className="mt-2 border-l-[3px] border-border">
            {SERVICES.map((name, i) => {
              const k = base.filter((r) => (r.mask >> i) & 1).length;
              const on = service === i;
              return (
                <li key={name}>
                  <button type="button" data-service={i} aria-pressed={on} onClick={() => setService(on ? null : i)} className={`group relative flex min-h-10 w-full items-center justify-between gap-3 pl-3 pr-1 text-left hover:text-signal ${on ? "text-signal" : ""}`}>
                    <span aria-hidden className="absolute inset-y-[5px] left-0 origin-left bg-signal/25 transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${pct(k, base.length)}%` }} />
                    <span className="relative text-[1rem] leading-tight">{name}</span>
                    <span className="relative tabular-nums text-muted">{k}<span className="text-[0.85rem]"> of {base.length}</span></span>
                  </button>
                </li>
              );
            })}
          </ul>
          {onAdvice && (
            <div className="mt-4 space-y-3">
              <label className="block text-[0.95rem] text-muted">Advice
                <select value={advice} onChange={(e) => setAdvice(Number(e.target.value))} className="mt-1 block min-h-11 w-full border border-border bg-background px-3 text-foreground">{ADVICE.map((a, i) => <option key={a.id} value={i}>{a.name}</option>)}</select>
              </label>
              <label className="block text-[0.95rem] text-muted">Compare reviews of similar length
                <select data-length value={length} onChange={(e) => setLength(Number(e.target.value))} className="mt-1 block min-h-11 w-full border border-border bg-background px-3 text-foreground">{LENGTHS.map((l, i) => <option key={l} value={i}>{l}</option>)}</select>
              </label>
            </div>
          )}
          {!fresh && <button type="button" data-action="reset" className="text-link mt-3 min-h-11 text-muted" onClick={() => { ask("all"); setService(null); setAdvice(0); }}>Back to all 453</button>}
        </div>
      </div>
      <p className={`mt-5 max-w-[60rem] ${note}`}>
        England and Wales only. <Source url={CODED}>Coded by hand</Source> at the UK Home Office, from its <Source url={LIBRARY}>public library</Source>, and counted here. A mark is a review of a death, not a person. Reviews aren&apos;t identified.
      </p>
      <More label="Is there a place where services share what they know?">
        <p>Yes. Britain has a multi-agency risk meeting for the people at highest risk, called a MARAC. In {MANY.length - HEARD} of the {MANY.length} reviews where three or more kinds of service knew, no label records the case being heard at one. The bar for that meeting is high, so some may never have met it, and a missing label isn&apos;t proof.</p>
      </More>
      <More label="Why these reviews, and not 911 records">
        <p>No public 911 file in this study&apos;s cities connects one person&apos;s calls. In a case review, people from several agencies open every file on one death and write down what each of them knew. Few American reviews are published in full. In England and Wales the law has required them since 2011.</p>
      </More>
    </Chapter>
  );
}
