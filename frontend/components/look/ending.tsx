"use client";

import Link from "next/link";
import { useState } from "react";
import { Timeline, type Lens } from "@/components/intro/timeline";
import { Chapter, head, note as small, Source } from "@/components/look/frame";
import { Credit } from "@/components/credit";
import { wrap } from "@/components/story/chapter";
import { EVENTS, REPORT_URL } from "@/lib/night";
import { COLLECTED, LIBRARY } from "@/lib/study";
import { REVIEW_URL } from "@/lib/year";

export function Ending() {
  const [lens, setLens] = useState<Lens>("all");
  return (
    <>
      <Chapter id="next" title="Back to that night">
        <p className={`mt-3 max-w-6xl ${head}`}>{lens === "flag" ? "Her second call came at 9:14 p.m. Flag the address there, the reviewers said." : "She called six times. Every call was written down somewhere."}</p>
        <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="How to look at the night">
          <button type="button" aria-pressed={lens === "all"} onClick={() => setLens("all")} className={`btn ${lens === "all" ? "btn-on" : ""}`}>The night</button>
          <button type="button" data-flagged aria-pressed={lens === "flag"} onClick={() => setLens("flag")} className={`btn ${lens === "flag" ? "btn-on" : ""}`}>What the reviewers asked for</button>
        </div>
        <div className="mt-10"><Timeline shown={EVENTS} now={null} lens={lens} /></div>
        <p className="mt-8 max-w-[46rem] text-[1.1rem] leading-relaxed text-muted">Minneapolis reviewers asked for nearly the same thing twelve years later. Neither could say it would have changed the ending. This project can&apos;t either, and it can&apos;t tell who is in danger.</p>
      </Chapter>
      <Sources />
    </>
  );
}

function Sources() {
  return (
    <section id="sources" className="border-t border-border py-20 sm:py-28">
      <div className={`${wrap} grid gap-x-14 gap-y-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]`}>
        <div>
          <h2 className="font-display text-3xl leading-tight">If this is close to home</h2>
          <p className="mt-4 max-w-md leading-relaxed text-muted sm:text-lg">
            In the United States, the National Domestic Violence Hotline is free and answers at any hour. Call <a className="text-link text-foreground" href="tel:18007997233">800-799-7233</a>, text START to{" "}
            <a className="text-link text-foreground" href="sms:88788?body=START">88788</a>, or go to{" "}
            <a className="text-link text-foreground" href="https://www.thehotline.org/" target="_blank" rel="noreferrer">thehotline.org</a>. If you&apos;re in danger now, call 911.
          </p>
          <p className={`mt-3 max-w-md ${small}`}>Websites you visit can show up in your browser&apos;s history.</p>
        </div>
        <div className="space-y-6 leading-relaxed text-muted [&_strong]:font-medium [&_strong]:text-foreground">
          <p>
            <strong>The night.</strong> San Francisco&apos;s <Source url={REPORT_URL}>Domestic Violence Death Review Team pilot report</Source> (2023), which doesn&apos;t name the people involved. A San Francisco Chronicle
            investigation that drew on the recordings counts eight calls from her. The report lists six.
          </p>
          <p>
            <strong>The year.</strong> The Minneapolis city auditor&apos;s <Source url={REVIEW_URL}>after-action review</Source> (April 2026). It names the people, and this page doesn&apos;t. What the couple reported is described as they reported it.
            The neighbor was charged and <Source url="https://www.cbsnews.com/minnesota/news/minneapolis-man-neighbor-shooting-lawsuit/">found not competent to stand trial</Source>, and the case was on hold in June 2026.
          </p>
          <p>
            <strong>The reviews.</strong> The UK Home Office&apos;s <Source url={LIBRARY}>Domestic Homicide Review Library</Source>, collected {COLLECTED}, under the Open Government Licence. <Link className="text-link" href="/study">How they were read</Link>. They describe England and Wales, not the United States.
          </p>
          <p>
            <strong>The other numbers.</strong> Police contact and survey figures were published by others. They&apos;re collected, with pages and cautions, in <Link className="text-link" href="/evidence">published evidence</Link>.
          </p>
          <p>
            <strong>The earlier study.</strong> Repeat Signal began with a different question: whether <Link className="text-link" href="/research/recurrence">one burglary makes another more likely</Link>. That study is complete, and still here.
          </p>
          <p>
            <strong>Credits.</strong> <Credit />
          </p>
        </div>
      </div>
    </section>
  );
}
