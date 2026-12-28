"use client";

import { useState } from "react";
import { big, small, Source, Stage, text } from "@/components/now/stage";
import { CONTACT } from "@/lib/evidence";

const pct = (x: number) => `${Math.round(x * 100)}%`;

export function Contact() {
  const [step, setStep] = useState(0);
  const [open, setOpen] = useState("nyc");
  const row = CONTACT.find((c) => c.id === open)!;
  const low = CONTACT[0];
  const high = CONTACT[CONTACT.length - 1];
  return (
    <Stage id="contact" title="What counts as contact" step={step} steps={2} onStep={setStep} next={step ? "Ask who isn't counted" : "Why the answers differ"} then="missing">
      <div className="grid gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center">
        {step === 0 ? (
          <div className="scene-in">
            <p className={big}>How often had police been in touch before a killing? From {pct(low.share)} to {pct(high.share)}.</p>
            <p className={`mt-5 ${text}`}>All five of these are published, and all five may be right. Choose one to see what it counted.</p>
          </div>
        ) : (
          <div className="scene-in space-y-5">
            <p className={big}>None of them counts calls for help.</p>
            <p className={text}><strong className="font-medium text-foreground">A call</strong> is someone asking. <strong className="font-medium text-foreground">A report</strong> is what an officer wrote down afterward, if one was written. <strong className="font-medium text-foreground">Contact</strong> can be either, or an arrest, or a court date, and it can be about the person who did the harm.</p>
            <p className={text}>So one person who called six times and one who called once can both appear as &ldquo;had prior contact.&rdquo; The question this project asks disappears in the counting.</p>
          </div>
        )}
        <div>
          <ul>
            {CONTACT.map((c) => {
              const on = c.id === open;
              return (
                <li key={c.id} className="border-t border-border last:border-b">
                  <button type="button" aria-expanded={on} onClick={() => setOpen(c.id)} className="group grid w-full grid-cols-[1fr_auto] items-center gap-x-4 py-2.5 text-left">
                    <span className={on ? "text-signal" : "group-hover:text-signal"}>{c.place}</span>
                    <span className="font-display text-2xl tabular-nums sm:text-3xl">{pct(c.share)}</span>
                    <span aria-hidden className="relative col-span-2 mt-1 h-2 bg-border/60"><span className="absolute inset-y-0 left-0 transition-colors" style={{ width: pct(c.share), background: on ? "var(--signal)" : "var(--faint)" }} /></span>
                  </button>
                  {on && (
                    <dl className="scene-in grid gap-x-5 gap-y-1.5 pb-4 pt-1 text-[1rem] leading-snug sm:grid-cols-[8rem_1fr]">
                      <dt className="text-muted">Who</dt><dd>{row.who}</dd>
                      <dt className="text-muted">What counted</dt><dd>{row.what}{row.counts ? `, ${row.counts[0]} of ${row.counts[1]}` : ""}</dd>
                      <dt className="text-muted">When</dt><dd>{row.when}</dd>
                      <dt className="text-muted">Watch for</dt><dd>{row.caution}</dd>
                      <dt className="sr-only">Source</dt><dd className={`sm:col-start-2 ${small}`}><Source url={row.url}>{row.source}</Source>, {row.page}.</dd>
                    </dl>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </Stage>
  );
}
