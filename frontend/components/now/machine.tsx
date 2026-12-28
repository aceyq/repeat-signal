"use client";

import Link from "next/link";
import { useState } from "react";
import { big, small, Source, Stage, text } from "@/components/now/stage";
import { ANSWERS, ITEMS, type Answer } from "@/lib/claims";
import { FIELDS, num, pct, R } from "@/lib/study";

const S = R.scores;
const probation = S.on_probation.rules;

/** When the reader said yes, how often the Home Office label said yes too. */
function Matches() {
  return (
    <div>
      <p className={`mb-3 ${small}`}>When it answered yes, how often the official label agreed</p>
      <ul>
        {FIELDS.map((f) => {
          const r = S[f].rules;
          const yes = r.tp + r.fp;
          return (
            <li key={f} className="grid grid-cols-[1fr_auto] items-end gap-x-4 border-t border-border py-2 last:border-b">
              <span className="leading-tight">{S[f].name}</span>
              <span className="font-display text-2xl tabular-nums">{pct(r.tp, yes)}%</span>
              <span className="col-span-2 mt-1.5 flex flex-wrap gap-[2px]" role="img" aria-label={`${r.tp} of ${yes} answers matched`}>
                {Array.from({ length: yes }, (_, i) => <i key={i} className="h-3 w-[3px]" style={{ background: i < r.tp ? "var(--signal)" : "var(--faint)" }} />)}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function Machine() {
  const [step, setStep] = useState(0);
  const [picks, setPicks] = useState<Record<number, Answer>>({});
  const n = ITEMS.length;
  const item = step > 0 && step <= n ? ITEMS[step - 1] : null;
  const pick = item ? picks[step] : undefined;
  const next = step === 0 ? "Try it yourself" : step < n ? "Next claim" : step === n ? "How the machine did" : step === n + 1 ? "The trouble with a real quote" : "Back to that night";

  return (
    <Stage id="machine" title="Can a machine read them?" step={step} steps={n + 3} onStep={setStep} next={next} then="next">
      {step === 0 && (
        <div className="scene-in grid gap-x-16 gap-y-5 lg:grid-cols-2 lg:items-end">
          <p className={big}>The labels say who knew. They don&apos;t say how many times someone asked. That&apos;s in the pages, and there are {num(R.funnel.pages)}.</p>
          <div className="space-y-4">
            <p className={text}>So this project wrote software to read them all. It has one rule: no answer without the exact sentence and its page.</p>
            <p className={text}>In {R.said.police_count.reviews} reviews it found a sentence that counts the police incidents, calls, or reports. The middle one is {R.counts[R.counts.length / 2]}. The highest is {Math.max(...R.counts)}. The other reviews may have had just as many, and never added them up.</p>
            <p className={text}>A quote can still be misread. Here are three lines from the first two cases, and a claim about each.</p>
          </div>
        </div>
      )}
      {item && (
        <div key={step} className="scene-in grid gap-x-14 gap-y-6 lg:grid-cols-2 lg:items-start">
          <figure className="paper bg-background p-5 text-foreground sm:p-7">
            <blockquote className="font-display text-[1.4rem] italic leading-snug sm:text-[1.7rem]">&ldquo;{item.excerpt}&rdquo;</blockquote>
            <figcaption className={`mt-3 ${small}`}><Source url={item.url}>{item.source}</Source></figcaption>
          </figure>
          <div>
            <p className="text-muted">A claim, written for this page</p>
            <p className={`mt-1 ${big}`}>{item.claim}</p>
            <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Does the excerpt support the claim?">
              {(Object.keys(ANSWERS) as Answer[]).map((a) => (
                <button key={a} type="button" aria-pressed={pick === a} onClick={() => setPicks({ ...picks, [step]: a })} className={`btn ${pick === a ? "btn-on" : ""}`}>{ANSWERS[a]}</button>
              ))}
            </div>
            <div aria-live="polite" className="mt-5 lg:min-h-[9rem]">
              {pick && (
                <div className="scene-in">
                  <p className="text-[1.1rem]">{pick === item.answer ? `Yes. ${ANSWERS[item.answer]}.` : `${ANSWERS[item.answer]}, on this evidence.`} <span className="text-signal">{item.error}.</span></p>
                  <p className={`mt-2 ${text}`}>{item.why}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {step === n + 1 && (
        <div className="scene-in grid gap-x-16 gap-y-8 lg:grid-cols-2 lg:items-center">
          <div>
            <p className={big}>It was checked against people, on reviews it had never been tuned on.</p>
            <p className={`mt-5 ${text}`}>Seven of its questions have an official label, so its answers can be scored. The rules were fixed first, then tried once on {R.checks.held} reviews set aside from the start. It did well on whether police knew. On probation it was usually wrong.</p>
            <p className={`mt-5 ${small}`}><Link className="text-link" href="/study#scores">What it missed, and a second method</Link></p>
          </div>
          <Matches />
        </div>
      )}
      {step === n + 2 && (
        <div className="scene-in grid gap-x-16 gap-y-5 lg:grid-cols-2 lg:items-start">
          <p className={big}>{num(R.checks.quotes)} quotes were checked against their pages, and {num(R.checks.quotes - R.checks.failed)} were really there. That isn&apos;t the same as being right.</p>
          <div className="space-y-4">
            <p className={text}>Every one of its {probation.tp + probation.fp} yes answers about probation came with a real sentence. Only {probation.tp} matched the label. The words were on the page. In the reviews used to build the rules, mistakes like these came from an old conviction, another person, or the name of a form.</p>
            <p className={text}>The people in these files were already reduced once, to a code on a screen. A citation shouldn&apos;t be what lets it happen again.</p>
          </div>
        </div>
      )}
    </Stage>
  );
}
