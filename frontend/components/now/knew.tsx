"use client";

import { useState } from "react";
import { big, small, Source, Stage, text } from "@/components/now/stage";
import { FACTS, VISITS, type Fact } from "@/lib/known";
import { REPORT_URL } from "@/lib/night";

/**
 * Each visit is seen twice: what the officers had, then what the review later put together.
 * A fact they didn't have is a blank line first. The blank is the point.
 */
function Row({ fact, visit, later }: { fact: Fact; visit: number; later: boolean }) {
  const had = fact.had[visit];
  if (had === "later") return null;
  const blank = had === "missing" && !later;
  const words = later ? fact.now : had === "some" ? (fact.then ?? fact.now) : fact.now;
  const label = had === "knew" ? "They knew" : had === "some" ? "Known in part" : later ? "They weren't told" : "";
  return (
    <li data-had={had} className="grid gap-x-6 gap-y-0.5 border-t border-border py-[clamp(0.4rem,1.15vh,0.8rem)] sm:grid-cols-[9.5rem_1fr]">
      <span className={`text-[0.95rem] ${had === "knew" ? "text-muted" : "text-signal"}`}>{label}</span>
      {blank ? (
        <span className="flex h-7 items-center">
          <span className="sr-only">Something these officers were not told</span>
          <span aria-hidden className="h-[0.85rem] w-full bg-[repeating-linear-gradient(90deg,var(--border)_0_10px,transparent_10px_14px)]" style={{ maxWidth: `${14 + (fact.now.length % 9) * 3}rem` }} />
        </span>
      ) : (
        <span className={later && had !== "knew" ? "scene-in" : ""}>
          <span className="text-[1.05rem] leading-snug sm:text-[1.12rem]">{words}</span>
          {later && fact.why && had !== "knew" && <span className="block text-[0.98rem] leading-snug text-muted">{fact.why}</span>}
        </span>
      )}
    </li>
  );
}

export function Knew() {
  const [step, setStep] = useState(0);
  const visit = Math.min(2, Math.floor(step / 2));
  const later = step % 2 === 1;
  const v = VISITS[visit];
  const end = step === 6;
  const missing = FACTS.filter((f) => f.had[visit] === "missing").length;
  const next = end ? "See a different kind of case" : later ? (visit < 2 ? `Go to the ${VISITS[visit + 1].title.toLowerCase()}` : "What nobody could establish") : "See what came out later";

  return (
    <Stage id="knew" title="What did they know at the time?" step={step} steps={7} onStep={setStep} next={next} then="year">
      {end ? (
        <div className="scene-in grid gap-x-16 gap-y-6 lg:grid-cols-2 lg:items-start">
          <p className={big}>Hindsight fills in most of the blanks. It doesn&apos;t fill in all of them.</p>
          <div className="space-y-5">
            <p className={text}>The reviewers couldn&apos;t find out how he got the gun, or how he got back in. They wouldn&apos;t say that knowing more would have changed the ending. They called that speculative.</p>
            <p className={text}>They worked from court files, because police didn&apos;t share theirs or let officers be interviewed. So some of what the officers knew may be missing here too.</p>
            <p className={text}><strong className="font-medium text-foreground">Some of it has changed since.</strong> Officers are now told to look up earlier incidents on the way, and to leave a card with places to get help.</p>
            <p className={small}><Source url={REPORT_URL}>City review</Source>, pages 31 to 34 and 39 to 41.</p>
          </div>
        </div>
      ) : (
        <div className="grid gap-x-14 gap-y-5 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:items-start">
          <div>
            <p className="text-muted">{v.time}</p>
            <p className={`mt-1 ${big}`}>{v.title}</p>
            <div className="mt-4 flex" role="group" aria-label="Which view">
              {[false, true].map((l) => (
                <button key={String(l)} type="button" aria-pressed={later === l} onClick={() => setStep(visit * 2 + (l ? 1 : 0))} className={`btn first:border-r-0 ${later === l ? "btn-on" : ""}`}>{l ? "In retrospect" : "At the time"}</button>
              ))}
            </div>
            <p className="mt-5 max-w-md text-[1.05rem] leading-relaxed text-muted">{v.did}</p>
            <p className={`mt-4 ${small}`}><Source url={REPORT_URL}>City review</Source>, pages {later ? [...new Set(FACTS.filter((f) => f.had[visit] !== "later").map((f) => f.page))].join("; ") : v.page}.</p>
          </div>
          <div>
            <p className="pb-3 text-[1.05rem] sm:text-lg">{later ? "What the review put together years later" : `What these officers had. ${["", "One thing", "Two things", "Three things", "Four things", "Five things", "Six things"][missing]} they weren't told ${missing === 1 ? "is" : "are"} left blank.`}</p>
            <ul key={step} className="border-b border-border">
              {FACTS.map((f) => <Row key={f.id} fact={f} visit={visit} later={later} />)}
            </ul>
          </div>
        </div>
      )}
    </Stage>
  );
}
