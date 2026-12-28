"use client";

import { useState } from "react";
import { big, small, Source, Stage, text } from "@/components/now/stage";
import { CONTACT, SAN_DIEGO } from "@/lib/evidence";
import { count } from "@/lib/findings";

const nyc = CONTACT.find((c) => c.id === "nyc")!;
const PER = Math.round(SAN_DIEGO.calls / SAN_DIEGO.deaths);
const SURVEY = "https://bjs.ojp.gov/document/verncvsi24.pdf";

/** A field of marks. The lit ones are drawn first so a screen reader and the eye get the same count. */
function Marks({ total, lit, wide, label }: { total: number; lit: (i: number) => 0 | 1 | 2; wide: number; label: string }) {
  const rows = Math.ceil(total / wide);
  const fills = ["var(--faint)", "var(--signal)", "color-mix(in oklab, var(--signal) 45%, var(--background))"];
  return (
    <svg viewBox={`0 0 ${wide * 4} ${rows * 9}`} className="max-h-[52vh] w-full" role="img" aria-label={label}>
      {fills.map((fill, k) => (
        <path key={k} fill={fill} d={Array.from({ length: total }, (_, i) => (lit(i) === k ? `M${(i % wide) * 4 + 1} ${Math.floor(i / wide) * 9 + 1}h2v7h-2z` : "")).join("")} />
      ))}
    </svg>
  );
}

export function Missing() {
  const [step, setStep] = useState(0);
  const views = [
    {
      line: "Start from the deaths, and the calls look like a warning.",
      body: `In New York City, police had an earlier report about the couple in ${nyc.counts![0]} of ${nyc.counts![1]} killings by a partner. Every mark here is a death. The lit ones had a report.`,
      note: <><Source url={nyc.url}>New York City</Source>, {nyc.when}, {nyc.page}.</>,
      art: <Marks total={nyc.counts![1]} wide={43} lit={(i) => (i < nyc.counts![0] ? 1 : 0)} label={`${nyc.counts![0]} of ${nyc.counts![1]} marks are lit`} />,
      next: "Start from the calls instead",
    },
    {
      line: `Start from the calls, and there was about one death for every ${count(PER)}.`,
      body: `San Diego County counted ${count(SAN_DIEGO.calls)} domestic violence calls in ${SAN_DIEGO.year}, and nine killings by a partner. One person can call many times, so this isn't anyone's risk. It shows why nobody can read a death backward into a call.`,
      note: <><Source url={SAN_DIEGO.url}>San Diego County District Attorney</Source>, 2026.</>,
      art: <Marks total={PER} wide={104} lit={(i) => (i === 871 ? 1 : 0)} label={`One of ${PER} marks is lit`} />,
      next: "And the people who never called",
    },
    {
      line: "Many people never call. Even that number is hard to pin down.",
      body: "In 2024 the US government asked about partner violence with its old survey and its new one. By the old questions, 61% of incidents were reported to police. By the new ones, 40%. No police record can show the rest.",
      note: <><Source url={SURVEY}>Bureau of Justice Statistics</Source>, October 2026.</>,
      art: <Marks total={100} wide={25} lit={(i) => (i < 40 ? 1 : i < 61 ? 2 : 0)} label="Of 100 marks, 40 are lit, and another 21 are half lit" />,
      next: "What this means here",
    },
    {
      line: "This project studies people who died. Most people who ask for help don't.",
      body: "Fatal cases leave the fullest records, so they're the ones that can be read closely. They can show what was known, what was passed on, and what reviewers thought was missed. They can't show how often help worked, because nobody writes a review when it does.",
      note: null,
      art: null,
      next: "Where the records come from",
    },
  ];
  const v = views[step];
  return (
    <Stage id="missing" title="Who is missing" step={step} steps={views.length} onStep={setStep} next={v.next} then="reviews">
      <div key={step} className={`scene-in grid gap-x-16 gap-y-8 ${v.art ? "lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center" : ""}`}>
        <div className={v.art ? "" : "max-w-5xl"}>
          <p className={big}>{v.line}</p>
          <p className={`mt-5 ${text}`}>{v.body}</p>
          {v.note && <p className={`mt-4 ${small}`}>{v.note}</p>}
        </div>
        {v.art}
      </div>
    </Stage>
  );
}
