"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { body, Chapter, head, More, note, Source } from "@/components/look/frame";
import { CLAIMS, VERDICTS, type Verdict } from "@/lib/claims";
import { saw } from "@/lib/found";
import { HELD, HELD_FIELDS } from "@/lib/records";
import { LIBRARY, num, R } from "@/lib/study";

const VERDICT_NAME = Object.fromEntries(VERDICTS.map((v) => [v.id, v.name]));

/** A passage the software quoted, the claim it made, and the reader's own judgment. */
function Desk() {
  const [at, setAt] = useState(0);
  const [marks, setMarks] = useState<Record<string, number[]>>({});
  const [picks, setPicks] = useState<Record<string, Verdict>>({});
  const c = CLAIMS[at];
  const pick = picks[c.id];
  const mine = marks[c.id] ?? [];
  const mark = (i: number) => setMarks({ ...marks, [c.id]: mine.includes(i) ? mine.filter((x) => x !== i) : [...mine, i] });
  return (
    <div className="mt-8 grid gap-x-12 gap-y-6 lg:grid-cols-[11rem_minmax(0,1fr)]">
      <div className="flex gap-2 overflow-x-auto pb-1 max-lg:-mx-5 max-lg:px-5 lg:flex-col lg:gap-0 lg:border-r lg:border-border" role="group" aria-label="Choose an answer to check">
        {CLAIMS.map((x, i) => (
          <button key={x.id} type="button" data-claim={x.id} aria-pressed={i === at} onClick={() => setAt(i)} className={`min-h-11 shrink-0 whitespace-nowrap border-b-[3px] px-1 text-left text-[1rem] hover:text-signal lg:border-b-0 lg:border-r-[3px] lg:pr-4 ${i === at ? "border-signal text-foreground" : "border-transparent text-muted"}`}>{x.tab}</button>
        ))}
      </div>
      <div className="grid gap-x-12 gap-y-6 lg:grid-cols-2 lg:items-start">
        <div>
          <p className={note}>The software&apos;s answer</p>
          <p className="mt-1 font-display text-[1.7rem] leading-[1.15] sm:text-[2.1rem]">{c.claim}</p>
          <div className="mt-5 flex flex-col items-start gap-2" role="group" aria-label="What does the passage do for this claim?">
            {VERDICTS.map((v) => <button key={v.id} type="button" data-verdict={v.id} aria-pressed={pick === v.id} onClick={() => { setPicks({ ...picks, [c.id]: v.id }); saw("machine"); }} className={`btn w-full max-w-[19rem] ${pick === v.id ? "btn-on" : ""}`}>{v.name}</button>)}
          </div>
        </div>
        <div>
          <figure className="paper bg-background p-5 text-foreground sm:p-7">
            <blockquote className="font-display text-[1.45rem] leading-[1.75] sm:text-[1.75rem]">
              {c.passage.map((p, i) => (
                <span key={i}>
                  <span role="button" tabIndex={0} aria-pressed={mine.includes(i)} onClick={() => mark(i)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); mark(i); } }} className="cursor-pointer transition-colors duration-300 hover:bg-foreground/10" style={{ background: mine.includes(i) ? "color-mix(in oklab, var(--signal) 26%, transparent)" : undefined, boxShadow: pick && p.key ? "inset 0 -3px 0 var(--signal)" : undefined, boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone" }}>{p.t}</span>{" "}
                </span>
              ))}
            </blockquote>
            <figcaption className={`mt-3 ${note}`}>{pick ? "Underlined: the words that decide it." : "Tap the words that decide it, then choose."} A published review, page {c.page}. Shortened, names removed.</figcaption>
          </figure>
          <div className="mt-5 min-h-[12rem]" aria-live="polite">
            {pick && (
              <div>
                <dl className="grid grid-cols-3 border-y border-border">
                  {[["You", VERDICT_NAME[pick]], ["The software", c.said], ["Official label", c.label]].map(([k, v]) => <div key={k} className="py-2 pr-3"><dt className={note}>{k}</dt><dd className="leading-snug">{v}</dd></div>)}
                </dl>
                <p className="mt-3 text-[1.15rem] text-signal">{c.lesson}</p>
                <p className="mt-1 leading-relaxed text-muted">{pick !== c.reads && `Read closely, ${c.reads === "short" ? "it doesn’t settle the claim" : c.reads === "supported" ? "the passage does support the claim" : "it says the opposite"}. `}{c.why}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

type Of = "yes" | "labelled" | "unlabelled" | "all";
const OF: { id: Of; name: string; metric: string }[] = [
  { id: "yes", name: "When the software said yes", metric: "positive predictive value, or precision" },
  { id: "labelled", name: "When the label says yes", metric: "sensitivity, or recall" },
  { id: "unlabelled", name: "When the label says no", metric: "false positive rate" },
  { id: "all", name: "All 182", metric: "overall agreement" },
];
const HINT: Record<Of, string> = {
  yes: "This mixes two things: how well it reads, and how common the answer is.",
  labelled: "Of the reviews it should have caught, how many did it catch?",
  unlabelled: "Of the reviews without the label, how often did it say yes anyway?",
  all: "When an answer is rare, saying no every time scores well and finds nothing.",
};
const SHORT = ["Police knew", "Risk meeting", "Probation", "Stalking", "Coercive control", "Separation", "Economic abuse"];

/** The 182 test reviews. Each mark is one review and keeps its place in line, whatever question is asked of it. */
function Piles() {
  const [q, setQ] = useState(0);
  const [of, setOf] = useState<Of>("yes");
  const [w, setW] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current!;
    const seen = new ResizeObserver(() => setW(el.clientWidth));
    seen.observe(el);
    return () => seen.disconnect();
  }, []);
  const narrow = w < 560;
  const step = narrow ? 8 : 12, tall = narrow ? 19 : 27;
  const cols = Math.max(4, Math.floor((w / 2 - 24) / step));
  const { spots, n, rowTop, height } = useMemo(() => {
    const where = (r: (typeof HELD)[number]) => (r.label[q] ? 0 : 2) + (r.yes[q] ? 0 : 1);
    const n = [0, 0, 0, 0];
    const slot = HELD.map((r) => { const p = where(r); return [p, n[p]++] as const; });
    const lines = (k: number) => Math.max(1, Math.ceil(n[k] / cols));
    const first = narrow ? 52 : 28;
    const rowTop = [first, first + Math.max(lines(0), lines(1)) * tall + (narrow ? 66 : 46)];
    const spots = slot.map(([p, i]) => ({ p, x: (p % 2 ? w / 2 + 12 : 0) + (i % cols) * step, y: rowTop[p >> 1] + Math.floor(i / cols) * tall }));
    return { spots, n, rowTop, height: rowTop[1] + Math.max(lines(2), lines(3)) * tall + 8 };
  }, [q, w, cols, step, tall, narrow]);
  const [tp, fn, fp, tn] = n;
  const part = { yes: [tp, tp + fp], labelled: [tp, tp + fn], unlabelled: [fp, fp + tn], all: [tp + tn, 182] }[of];
  const inside = (p: number) => (of === "yes" ? p % 2 === 0 : of === "labelled" ? p < 2 : of === "unlabelled" ? p >= 2 : true);
  const hit = (p: number) => (of === "unlabelled" ? p === 2 : of === "all" ? p === 0 || p === 3 : p === 0);
  const pct = Math.round((100 * part[0]) / part[1]);
  const say = { yes: "of its yes answers match the label", labelled: "of labeled reviews were found", unlabelled: "of reviews without the label still got a yes", all: `match. Always giving the commoner answer would match ${Math.round((100 * Math.max(tp + fn, fp + tn)) / 182)}%` }[of];
  return (
    <div className="mt-6 grid gap-x-12 gap-y-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
      <div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Choose a question">
          {HELD_FIELDS.map((f, i) => <button key={f} type="button" data-field-q={f} aria-pressed={q === i} onClick={() => { setQ(i); saw("machine"); }} className={`btn min-h-11 px-3 py-1.5 ${q === i ? "btn-on" : ""}`}>{SHORT[i]}</button>)}
        </div>
        <div ref={box} data-piles className="relative mt-6 transition-[height] duration-700 motion-reduce:transition-none" style={{ height }}>
          {w > 0 && [["Label yes, software yes", 0], ["Label yes, software missed it", 1], ["Label no, software yes", 2], ["Label no, no yes from software", 3]].map(([t, p]) => (
            <p key={p} className={`absolute text-[0.93rem] leading-tight transition-[top] duration-700 motion-reduce:transition-none ${inside(p as number) ? "" : "text-muted"}`} style={{ left: (p as number) % 2 ? w / 2 + 12 : 0, top: rowTop[(p as number) >> 1] - (narrow ? 50 : 26), maxWidth: w / 2 - 18 }}><span className="font-display text-xl tabular-nums">{n[p as number]}</span> {t}</p>
          ))}
          {w > 0 && spots.map((s, i) => (
            <i key={i} aria-hidden className="absolute left-0 top-0 transition-[transform,opacity,background-color] duration-700 ease-in-out motion-reduce:transition-none" style={{ width: step * 0.55, height: tall * 0.78, transform: `translate(${s.x}px, ${s.y}px)`, transitionDelay: `${(i % 14) * 12}ms`, background: hit(s.p) ? "var(--signal)" : "var(--faint)", opacity: inside(s.p) ? 1 : 0.22 }} />
          ))}
        </div>
      </div>
      <div>
        <p aria-live="polite"><span className="font-display text-7xl font-light leading-none tabular-nums text-signal">{pct}%</span><span className="mt-2 block text-[1.1rem] leading-snug">{say}</span><span className="block text-muted tabular-nums">{part[0]} of {part[1]}</span></p>
        <p className="mt-3 min-h-[6.2rem] leading-snug" aria-live="polite">{of === "unlabelled" && (q === 0 || q === 2) ? <span className="text-signal">Police 26%, probation 23%. It gets reviews without the label wrong about as often on both. Probation is just rarer: 17 labeled reviews, not 102. So its wrong answers outnumber its right ones.</span> : <span className="text-muted">{HINT[of]}</span>}</p>
        <div className="mt-4 border-t border-border" role="group" aria-label="Choose which reviews to count">
          {OF.map((o) => (
            <button key={o.id} type="button" data-of={o.id} aria-pressed={of === o.id} onClick={() => { setOf(o.id); saw("machine"); }} className={`block w-full border-b border-border py-2 text-left leading-snug hover:text-signal ${of === o.id ? "text-foreground" : "text-muted"}`}>
              <span className="flex items-center gap-2.5"><span aria-hidden className="mark h-4" style={{ background: of === o.id ? "var(--signal)" : "var(--border)" }} />{o.name}</span><span className="ml-[13px] block text-[0.88rem] text-muted">{o.metric}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function Machine() {
  const c = R.checks;
  return (
    <Chapter id="machine" title="Can software read all this?" wide>
      <div className="mt-3 grid gap-x-14 gap-y-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-end">
        <p className={head}>It read {num(R.funnel.pages)} pages and quoted a sentence for every answer. Check its work.</p>
        <p className={body}>Not a chatbot: a set of written rules that look for phrases. These six answers are ones it really gave.</p>
      </div>
      <Desk />
      <div className="mt-14 border-t border-border pt-10">
        <p className={`max-w-5xl ${head}`}>On police, 80% of its yes answers match the label. On probation, only 28% do. Why?</p>
        <p className={`mt-3 ${body}`}>Switch between those two questions, then change which reviews you count.</p>
        <Piles />
        <p className={`mt-6 max-w-[60rem] ${note}`}>{num(c.quotes - c.failed)} of {num(c.quotes)} quotes really were on the page it cited. That shows the words exist, not that the answer is right. The 182 reviews here were set aside before the rules were tested. Labels are the <Source url={LIBRARY}>Home Office&apos;s</Source>, and they aren&apos;t perfect.</p>
        <More label="Why police and probation differ"><p>In reviews without the label, the software wrongly says yes about as often for both: 21 of 80 on police (26%) and 38 of 165 on probation (23%). It also finds most of the labeled ones for both: 84% and 88%. But 102 of the 182 reviews have the police label, and only 17 have the probation label. With so few to find, the mistakes outnumber them. It&apos;s the same trap as reading the deaths backward: the answer depends on who you count.</p></More>
        <More label="What it answered when it wasn’t sure, and what can’t be scored">
          <p>Across eleven questions and 453 reviews it said yes {num(c.yes)} times, no {c.no} times, found both sides {c.conflicting} times, and answered &ldquo;unknown&rdquo; {num(c.unknown)} times. Unknown never means no.</p>
          <p>Four questions have no official label, so there&apos;s no way to score them. One is how many times police were contacted: {R.said.police_count.reviews} reviews contain a sentence that says. The middle value is {R.counts[R.counts.length / 2]} and the highest is {Math.max(...R.counts)}. <Link className="text-link" href="/study#scores">Full results and method</Link>.</p>
        </More>
      </div>
    </Chapter>
  );
}
