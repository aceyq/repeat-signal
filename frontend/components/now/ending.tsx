"use client";

import Link from "next/link";
import { useState } from "react";
import { Timeline, type Lens } from "@/components/intro/timeline";
import { big, small, Source, Stage, text } from "@/components/now/stage";
import { Credit } from "@/components/credit";
import { wrap } from "@/components/story/chapter";
import { EVENTS, REPORT_URL } from "@/lib/night";
import { COLLECTED, LIBRARY } from "@/lib/study";
import { REVIEW_URL } from "@/lib/year";

const VIEWS: { lens: Lens; line: string; body: string; next: string }[] = [
  { lens: "flag", line: "After that night, the city's reviewers asked for something simple: flag an address after its second call in 24 hours.", body: "In Minneapolis, twelve years later, reviewers asked for nearly the same thing. Neither could say it would have changed the ending. Both thought the next officer through the door should know that someone had already asked.", next: "What this project can say" },
  { lens: "all", line: "In that case, and in most of the reviews, somebody already knew. The hard part is the next person knowing it too.", body: "This project can't say that sharing would have saved anyone, and it can't tell who is in danger. It can say what the people who read the files asked for most as more services knew: a way to put one call next to the last.", next: "Sources and help" },
];

export function Ending() {
  const [step, setStep] = useState(0);
  const v = VIEWS[step];
  return (
    <>
      <Stage id="next" title="Back to that night" step={step} steps={VIEWS.length} onStep={setStep} next={v.next} then="sources">
        <div className="grid gap-y-[clamp(1.2rem,4vh,3rem)]">
          <div key={step} className="scene-in grid gap-x-16 gap-y-4 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start">
            <p className={big}>{v.line}</p>
            <div>
              <p className={text}>{v.body}</p>
            </div>
          </div>
          <Timeline shown={EVENTS} now={null} lens={v.lens} />
        </div>
      </Stage>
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
