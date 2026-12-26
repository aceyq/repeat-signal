"use client";

import Link from "next/link";
import { Beat, Stage, StageControls } from "@/components/story/stage";
import { NightTimeline } from "@/components/story/night-timeline";
import { wrap } from "@/components/story/chapter";
import { KILLING, REPORT_URL } from "@/lib/night";

const STEPS = 3;
const line = "max-w-4xl text-balance font-display text-[1.8rem] short:text-[1.55rem] leading-[1.14] sm:text-[3rem] sm:leading-[1.08]";
const more = "short:mt-3 mt-5 max-w-2xl text-[1.05rem] leading-relaxed text-muted sm:text-xl sm:leading-relaxed";

function Scene({ step, go }: { step: number; go: (n: number) => void }) {
  return (
    <div className="mx-auto flex h-full max-w-[110rem] flex-col px-5 pb-5 pt-[4.5rem] sm:px-10 sm:pb-8 sm:pt-24">
      <p className="font-mono text-[0.78rem] text-muted sm:text-[0.85rem]"><span className="text-foreground">San Francisco.</span> October 9 and 10, 2014</p>
      <div className="beats flex-1 content-center">
        <Beat on={step === 0}>
          <h2 className={line}>In public files like these, that night might be one row. It might be several, or none.</h2>
          <p className={more}>They hold police reports. They don&apos;t hold calls. Six calls for help leave nothing behind that says they came from the same person, or that they came six times.</p>
        </Beat>
        <Beat on={step === 1}>
          <p className={line}>The city&apos;s reviewers asked for something simple: flag an address after its second call in 24 hours.</p>
          <p className={more}>That night it would have been 9:14 p.m., more than seven hours before the end. Nobody can say whether it would have changed what happened.</p>
        </Beat>
        <Beat on={step === 2}>
          <p className={line}>This project can show that some repeats are more than coincidence. It can&apos;t find her in the data, and it shouldn&apos;t be able to.</p>
          <p className={more}>The people who hold the full record can put one call next to the last one. It takes someone deciding to look.</p>
        </Beat>
      </div>
      <NightTimeline now={KILLING} unlinked={step === 0} flag={step === 1} quiet={step === 2} />
      <div className="mt-4 sm:mt-6">
        <StageControls step={step} steps={STEPS} go={go} labels={{ 0: "What the reviewers asked for", 1: "What this project can say", 2: "Sources and help" }} />
      </div>
    </div>
  );
}

/** The opening again, with the same timeline read three ways. */
export function Back() {
  return (
    <>
      <Stage id="back" label="Back to that night" steps={STEPS} pace={80} scene={Scene} />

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
              <strong>Made by</strong> Acelynn Qiao. AI tools, including ChatGPT and Claude, wrote much of the code and helped with the text. <Link href="/method#ai">More on that</Link>.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
