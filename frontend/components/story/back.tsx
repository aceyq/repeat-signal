"use client";

import Link from "next/link";
import { useState } from "react";
import { Timeline, type Lens } from "@/components/intro/timeline";
import { wrap } from "@/components/story/chapter";
import { EVENTS, REPORT_URL } from "@/lib/night";

/** The opening's timeline again, read three ways. Only the chosen reading is in the page. */
const READINGS: { lens: Lens; tab: string; line: string; more: string; next: string }[] = [
  {
    lens: "loose",
    tab: "In public files",
    line: "In files like the ones used here, that night might be one row. It might be several, or none.",
    more: "They hold police reports, not calls. Nothing in them would say that six calls for help came from one person.",
    next: "What the city's reviewers asked for",
  },
  {
    lens: "flag",
    tab: "To the reviewers",
    line: "The city's reviewers asked for something simple: flag an address after its second call in 24 hours.",
    more: "That night it would have been 9:14 p.m., more than seven hours before the end. Nobody can say whether it would have changed what happened.",
    next: "What this project can say",
  },
  {
    lens: "pair",
    tab: "To this project",
    line: "Numbers can show that some repeats are more than coincidence. They can't show what it was like to make the second call.",
    more: "This project can't find her in the data, and it shouldn't be able to. In one row of a public file, a fourth time looks the same as a first. The people who hold the full record can put one call next to the last one, if someone decides to look.",
    next: "Sources and help",
  },
];

export function Back() {
  const [at, setAt] = useState(0);
  const now = READINGS[at];
  const last = at === READINGS.length - 1;
  return (
    <>
      <section id="back" className="grid min-h-[100svh] scroll-mt-0 border-t border-border">
        <div className="mx-auto grid w-full max-w-[100rem] grid-rows-[auto_1fr_auto_auto] px-5 pt-20 sm:px-10">
          <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
            <h2 className="text-[1.05rem] text-signal sm:text-xl">Back to that night</h2>
            <div className="flex flex-wrap gap-2" role="group" aria-label="How that night looks">
              {READINGS.map((r, i) => (
                <button key={r.lens} type="button" aria-pressed={i === at} onClick={() => setAt(i)} className={`btn ${i === at ? "btn-on" : ""}`}>{r.tab}</button>
              ))}
            </div>
          </div>
          <div aria-live="polite" className="flex flex-col justify-center py-8">
            <div key={now.lens} data-primary-scene className="scene-in">
              <p className="max-w-5xl text-balance font-display text-[1.85rem] leading-[1.14] sm:text-[clamp(2.2rem,3.9vw,3.8rem)] sm:leading-[1.08]">{now.line}</p>
              <p className="mt-5 max-w-[42rem] text-[1.08rem] leading-relaxed text-muted sm:text-[1.2rem]">{now.more}</p>
            </div>
          </div>
          <Timeline shown={EVENTS} now={null} lens={now.lens} />
          <div className="flex flex-wrap items-center gap-5 pb-8 pt-4">
            <button
              type="button"
              className="btn btn-main"
              onClick={() => (last ? document.getElementById("sources")?.scrollIntoView() : setAt(at + 1))}
            >
              {now.next}
            </button>
            {at > 0 && <button type="button" className="text-link min-h-11 text-muted" onClick={() => setAt(at - 1)}>Back</button>}
          </div>
        </div>
      </section>

      <section id="sources" className="border-t border-border py-20 sm:py-28">
        <div className={`${wrap} grid gap-x-14 gap-y-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]`}>
          <div>
            <h2 className="font-display text-3xl leading-tight">If this is close to home</h2>
            <p className="mt-4 max-w-md leading-relaxed text-muted sm:text-lg">
              In the United States, the National Domestic Violence Hotline is free and answers at any hour. Call <a className="text-link text-foreground" href="tel:18007997233">800-799-7233</a>, text START to{" "}
              <a className="text-link text-foreground" href="sms:88788?body=START">88788</a>, or go to{" "}
              <a className="text-link text-foreground" href="https://www.thehotline.org/" target="_blank" rel="noreferrer">thehotline.org</a>. If you&apos;re in danger now, call 911.
            </p>
            <p className="mt-3 max-w-md text-[0.98rem] leading-relaxed text-muted">Websites you visit can show up in your browser&apos;s history.</p>
          </div>
          <div className="space-y-6 leading-relaxed text-muted [&_a]:underline [&_a]:decoration-faint [&_a]:underline-offset-4 hover:[&_a]:text-signal [&_strong]:font-medium [&_strong]:text-foreground">
            <p>
              <strong>The night.</strong> Every line comes from San Francisco&apos;s{" "}
              <a href={REPORT_URL} target="_blank" rel="noreferrer">Domestic Violence Death Review Team pilot report</a>{" "}
              (2023), which doesn&apos;t name the people involved. Outlined marks are times it gives only roughly. A San Francisco Chronicle investigation that drew on the recordings counts eight calls from her; the report
              lists six.
            </p>
            <p>
              <strong>The records.</strong> Open data from the Chicago, New York, and San Francisco police, July 2024 to mid-2026. Nobody was identified from it, and no case above is matched to a row in it.{" "}
              <Link href="/method">How it was tested</Link>.
            </p>
            <p>
              <strong>Earlier research.</strong> A U.S. Justice Department guide to{" "}
              <a href="https://popcenter.asu.edu/content/analyzing-repeat-victimization" target="_blank" rel="noreferrer">repeat victimization</a>{" "}
              describes the same early peak after a burglary. This project checks it against chance, on recent records.
            </p>
            <p>
              <strong>Who else looks back.</strong> Illinois has required counties to review domestic violence deaths since 2021. In 2025, <a href="https://www.propublica.org/article/deaths-are-rising-but-illinois-domestic-violence-review-boards-have-yet-to-offer-solutions" target="_blank" rel="noreferrer">ProPublica found</a>{" "}
              that 7 of 102 had done so, and Chicago&apos;s wasn&apos;t one. New York&apos;s own <a href="https://www.nyc.gov/site/ocdv/press-resources/fatality-review-committee.page" target="_blank" rel="noreferrer">review committee</a>{" "}
              reported in 2024 that more than 60% of people killed by a partner had no earlier contact with a city agency.
            </p>
            <p>
              <strong>Credits.</strong> Developed by Acelynn Qiao with AI-assisted development using Claude and ChatGPT. AI tools contributed substantially to code implementation, statistical analysis, design, and editorial refinement. <Link href="/method#ai">More on that</Link>.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
