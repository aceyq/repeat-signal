"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Chapter, head, More, note, Source } from "@/components/look/frame";
import { saw } from "@/lib/found";
import { had, HOLDERS, PIECES, VISITS, type HolderId, type Moment } from "@/lib/known";
import { REPORT_URL } from "@/lib/night";

type View = "then" | "now" | "together";
const VIEWS: { id: View; name: string }[] = [
  { id: "then", name: "At the time" },
  { id: "now", name: "In retrospect" },
  { id: "together", name: "Put it together" },
];
/** One card for each group that held a piece. The same card moves from its holder's column into the shared list. */
const CARDS = HOLDERS.flatMap((h) => PIECES.filter((p) => p.held.some((x) => x.by === h.id)).sort((a, b) => a.held.find((x) => x.by === h.id)!.from - b.held.find((x) => x.by === h.id)!.from).map((p, slot) => ({ key: `${h.id}-${p.id}`, h: h.id, p, slot, first: p.held[0].by === h.id })));
const NUMBER = ["none", "one", "two", "three", "four", "five", "six", "seven", "eight"];

export function Board() {
  const [view, setView] = useState<View>("then");
  const [at, setAt] = useState<Moment>(0);
  const [eyes, setEyes] = useState<HolderId>("first");
  const [open, setOpen] = useState<string | null>(null);
  const [w, setW] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current!;
    const seen = new ResizeObserver(() => setW(el.clientWidth));
    seen.observe(el);
    return () => seen.disconnect();
  }, []);

  const wide = w >= 860;
  const together = view === "together";
  const moment = view === "then" ? at : 2;
  const exists = PIECES.filter((p) => p.from <= moment);
  const holds = exists.filter((p) => had(p, eyes, moment));
  const holder = HOLDERS.find((h) => h.id === eyes)!;
  const visit = VISITS[at];
  const chosen = PIECES.find((p) => p.id === open) ?? null;

  const lay = useMemo(() => {
    const col = w / 5, slot = 100, top = 50, row = wide ? 54 : w < 345 ? 110 : 100, top2 = wide ? 44 : 92;
    const heads: Record<string, number> = {};
    let y = 0;
    for (const h of HOLDERS) { heads[h.id] = y; y += 32 + CARDS.filter((c) => c.h === h.id).length * 98 + 12; }
    const text = wide ? w * 0.62 : w - 5 * 26 - 8;
    return {
      height: together ? top2 + PIECES.length * row : wide ? top + 4 * slot : y,
      head: (h: HolderId, i: number) => (together ? { x: wide ? text + (i + 0.5) * ((w - text) / 5) : text + 8 + (i + 0.5) * 26, y: 0 } : wide ? { x: i * col, y: 0 } : { x: 0, y: heads[h] }),
      card: (c: (typeof CARDS)[number]) => {
        const i = HOLDERS.findIndex((h) => h.id === c.h);
        if (together) return { x: 0, y: top2 + PIECES.indexOf(c.p) * row, w: text };
        return wide ? { x: i * col, y: top + c.slot * slot, w: col - 22 } : { x: 0, y: heads[c.h] + 32 + c.slot * 98, w };
      },
      text, row, top2,
    };
  }, [w, wide, together]);

  const go = (v: View) => { setView(v); setOpen(null); saw("board"); };
  const stand = (m: Moment) => { setAt(m); setEyes(VISITS[m].who); setOpen(null); setView("then"); };
  const line = together
    ? "Put together, it’s eight pieces. Nobody that night had more than four."
    : view === "now"
      ? "Years later, a review found the rest. It was already there, in other hands."
      : `${holder.said} ${NUMBER[holds.length]} of the ${NUMBER[exists.length]} pieces.`;

  return (
    <Chapter id="knew" title="What did they know?" wide>
      <p className={`mt-3 max-w-6xl ${head}`} aria-live="polite">{line}</p>

      <div className="mt-5 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div className="flex flex-wrap" role="group" aria-label="Choose a visit">
          {VISITS.map((v, i) => (
            <button key={v.title} type="button" data-visit={i} aria-pressed={view === "then" && at === i} onClick={() => stand(i as Moment)} className={`min-h-12 border-b-[3px] pr-6 text-left leading-tight hover:text-signal sm:pr-10 ${view === "then" && at === i ? "border-signal" : "border-border text-muted"}`}>
              <span className="block font-display text-xl">{v.time}</span><span className="block pb-1.5 text-[0.93rem]">{v.title}</span>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap" role="group" aria-label="Choose what to see">
          {VIEWS.map((v, i) => <button key={v.id} type="button" data-view={v.id} aria-pressed={view === v.id} onClick={() => go(v.id)} className={`btn ${i ? "border-l-0" : ""} ${view === v.id ? "btn-on" : ""}`}>{v.name}</button>)}
        </div>
      </div>

      <div ref={box} data-board={view} className="relative mt-7 transition-[height] duration-700 motion-reduce:transition-none" style={{ height: lay.height }}>
        {w > 0 && HOLDERS.map((h, i) => {
          const p = lay.head(h.id, i);
          const on = view === "then" && eyes === h.id;
          return (
            <button key={h.id} type="button" data-holder={h.id} aria-pressed={on} disabled={together || (view === "then" && h.id === "third" && at < 2)} onClick={() => { setEyes(h.id); setView("then"); setOpen(null); saw("board"); }}
              className={`absolute left-0 top-0 z-10 leading-tight transition-transform duration-700 motion-reduce:transition-none ${together ? "text-center text-[0.8rem] text-muted sm:text-[0.92rem]" : `text-left text-[1.02rem] hover:text-signal ${on ? "text-signal" : ""}`}`}
              style={{ transform: together ? `translate(${p.x}px, ${p.y}px) translateX(-50%)` : `translate(${p.x}px, ${p.y}px)`, width: together ? (wide ? (w - lay.text) / 5 - 8 : 26) : wide ? w / 5 - 22 : "auto" }}>
              {together && !wide ? <span className="mx-auto block h-[84px] rotate-180 whitespace-nowrap text-left leading-none [writing-mode:vertical-rl]">{h.short}</span> : together ? h.short : h.name}
              {!together && <span className="ml-2 text-[0.88rem] text-muted sm:ml-0 sm:block">{on ? "Seen through their eyes" : view !== "then" ? "" : h.id === "third" && at < 2 ? "Not there yet" : "See what they had"}</span>}
            </button>
          );
        })}
        {w > 0 && CARDS.map((c) => {
          const spot = lay.card(c);
          const h = had(c.p, c.h, moment);
          const born = Boolean(h);
          const visible = view !== "then" || c.h === eyes;
          const hide = !born || (together && !c.first);
          return (
            <button key={c.key} type="button" data-card={c.key} tabIndex={hide || !visible ? -1 : 0} aria-hidden={hide || !visible} onClick={() => visible && setOpen(open === c.p.id ? null : c.p.id)}
              className={`absolute left-0 top-0 border-l-[3px] pl-3 text-left transition-[transform,width,opacity,border-color] duration-700 ease-in-out motion-reduce:transition-none ${hide ? "pointer-events-none" : ""} ${open === c.p.id ? "border-signal" : view === "now" && c.p.moved?.kind === "stayed" && c.first ? "border-signal" : "border-foreground"} ${together ? "border-transparent pl-0" : ""}`}
              style={{ transform: `translate(${spot.x}px, ${spot.y}px)`, width: spot.w, opacity: hide ? 0 : 1 }}>
              {visible ? (
                <span className={together && wide ? "flex items-baseline gap-5" : "block"}>
                  <span className={`block shrink-0 text-[0.88rem] text-muted ${together && wide ? "w-44" : ""}`}>{c.p.when}</span>
                  <span className={`block leading-snug ${together ? "text-[1.05rem]" : "text-[1.02rem]"}`}>{view === "then" && h?.how ? `${h.how}.` : c.p.text}</span>
                  {view === "now" && c.first && c.p.moved && <span className="mt-0.5 block text-[0.88rem] text-signal">{c.p.moved.kind === "told" ? "→" : "×"} {c.p.moved.tag}</span>}
                </span>
              ) : (
                // Something was known here, but not to the person the reader is standing with.
                <span aria-hidden className="block space-y-2 pt-1"><span className="block h-[9px] w-3/5 bg-border" /><span className="block h-[9px] w-11/12 bg-border" /><span className="block h-[9px] w-2/5 bg-border" /></span>
              )}
            </button>
          );
        })}
        {w > 0 && together && PIECES.map((p, r) => (
          <div key={p.id} aria-hidden className="scene-in absolute right-0 border-b border-border" style={{ top: lay.top2 + r * lay.row, height: lay.row - 8, left: 0 }}>
            {HOLDERS.map((h, i) => { const x = p.held.find((q) => q.by === h.id); return (
              <span key={h.id} className={`absolute top-2 h-3.5 w-3.5 -translate-x-1/2 rounded-full ${x ? (x.how ? "border-[3px] border-signal" : "bg-signal") : "border border-border"}`} style={{ left: lay.head(h.id, i).x }} />); })}
          </div>
        ))}
      </div>

      <div className="mt-4 min-h-[4.6rem] max-w-[60rem] border-t border-border pt-3" aria-live="polite">
        {chosen ? (
          <>
            <p className="text-[1.05rem] leading-relaxed">{chosen.moved?.text ?? "The officers saw this for themselves."} {view !== "then" && chosen.later}</p>
            <p className={`mt-1 ${note}`}><Source url={REPORT_URL}>City review</Source>, pages {chosen.page}.</p>
          </>
        ) : view === "then" ? (
          <>
            <p className="text-[1.05rem] leading-relaxed">{visit.did}</p>
            <p className={`mt-1 ${note}`}><Source url={REPORT_URL}>City review</Source>, pages {visit.page}. Bars mark what other people knew. Choose any group to stand with them.</p>
          </>
        ) : view === "now" ? (
          <p className="text-[1.05rem] leading-relaxed">Choose any piece to see whether it moved. One thing nobody could find out, then or later: how he got the gun, or how he got back in.</p>
        ) : (
          <p className="text-[1.05rem] leading-relaxed">A full dot had it. An open dot had part of it, or heard it from him. The reviewers wouldn&apos;t say that knowing more would have changed the ending. They called that speculative.</p>
        )}
      </div>
      <More label="What the reviewers couldn’t see, and what has changed">
        <p>They worked from court files, because police didn&apos;t share theirs or let officers be interviewed. So some of what officers knew may be missing here too. Officers are now told to look up earlier incidents on the way, and to leave a card with places to get help. <Source url={REPORT_URL}>City review</Source>, pages 31 to 34 and 39 to 41.</p>
      </More>
    </Chapter>
  );
}
