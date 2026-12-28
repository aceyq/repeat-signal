"use client";

import { useState } from "react";
import { Chapter, head, note, Source } from "@/components/look/frame";
import { saw } from "@/lib/found";
import { CONTACT } from "@/lib/evidence";

const COUNTS: Record<string, string> = { fairfax: "She had reported to police", nyc: "Police had a report on the two of them", washington: "Any contact with police or courts", cities: "Any justice contact in the last year", nys: "Either of them had met police" };
const pct = (v: number) => Math.round(v * 100);

/** One question, five published answers on one line. Changing what counts moves the answer. */
export function Contact() {
  const [open, setOpen] = useState("nyc");
  const now = CONTACT.find((c) => c.id === open)!;
  return (
    <Chapter id="contact" title="How often had someone contacted police?">
      <p className={`mt-3 max-w-5xl ${head}`}>That depends on what you count. Pick a definition.</p>
      <div className="relative mt-12 h-28 sm:mt-16" aria-hidden>
        <span className="absolute inset-x-0 top-14 h-px bg-faint" />
        {[0, 50, 100].map((v) => <span key={v} className={`absolute top-[4.4rem] ${v === 100 ? "right-0" : v ? "-translate-x-1/2" : ""} text-[0.95rem] text-muted`} style={v === 100 ? undefined : { left: `${v}%` }}>{v}%</span>)}
        {CONTACT.map((c, i) => (
          <button key={c.id} type="button" tabIndex={-1} onClick={() => { setOpen(c.id); saw("contact"); }} className="absolute top-14 flex h-11 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center" style={{ left: `calc(${pct(c.share)}% + ${c.id === "washington" ? 9 : 0}px)` }}>
            <span className="rounded-full transition-all duration-300" style={{ width: c.id === open ? 20 : 11, height: c.id === open ? 20 : 11, background: c.id === open ? "var(--signal)" : "var(--faint)", zIndex: i }} />
          </button>
        ))}
        <span className="absolute -top-3 -translate-x-1/2 font-display text-5xl tabular-nums text-signal transition-[left] duration-700 ease-out motion-reduce:transition-none" style={{ left: `clamp(2.5rem, ${pct(now.share)}%, calc(100% - 3rem))` }}>{pct(now.share)}%</span>
      </div>
      <div className="mt-2 grid gap-x-14 gap-y-6 lg:grid-cols-[minmax(0,6fr)_minmax(0,6fr)]">
        <div role="group" aria-label="What counts as contact">
          {CONTACT.map((c) => (
            <button key={c.id} type="button" data-contact={c.id} aria-pressed={open === c.id} onClick={() => { setOpen(c.id); saw("contact"); }} className={`flex min-h-11 w-full items-center gap-3 border-b border-border text-left text-[1.05rem] hover:text-signal ${open === c.id ? "text-foreground" : "text-muted"}`}>
              <span aria-hidden className="mark h-4" style={{ background: open === c.id ? "var(--signal)" : "var(--border)" }} />{COUNTS[c.id]}
            </button>
          ))}
        </div>
        <div aria-live="polite">
          <p className="text-[1.1rem] leading-relaxed"><span className="sr-only">{pct(now.share)}%. </span>{now.place}. {now.who}{now.counts ? `, ${now.counts[0]} with contact` : ""}. {now.when}.</p>
          <p className={`mt-2 ${note}`}>{now.caution} <Source url={now.url}>{now.source}</Source>, {now.page}.</p>
          <p className="mt-5 max-w-[34rem] border-l-[3px] border-signal pl-4 leading-relaxed">Someone who called six times and someone who called once can both be one &ldquo;contact.&rdquo; None of these counts the calls.</p>
        </div>
      </div>
    </Chapter>
  );
}
