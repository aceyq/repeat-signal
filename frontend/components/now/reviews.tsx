"use client";

import { useState } from "react";
import { big, small, Source, Stage, text } from "@/components/now/stage";
import { CODED, GROUPS, KNEW, LIBRARY, pct, R, THEMES, TOTAL, type Group, type Theme } from "@/lib/study";

const G = R.groups;

/** One mark for each review, in rows by how many kinds of service already knew. Lit marks are a count, not particular cases. */
function Shelf({ lit, shares }: { lit: Record<Group, number>; shares: boolean }) {
  return (
    <div>
      <p className={`mb-3 ${small}`}>Kinds of service that already knew of the abuse</p>
      <ul className="space-y-4">
        {GROUPS.map(({ id, name }) => {
          const n = G[id].size;
          return (
            <li key={id} className="grid grid-cols-[1fr_auto] items-end gap-x-4 gap-y-1.5 border-t border-border pt-2.5 sm:grid-cols-[8.5rem_1fr_4.5rem] sm:items-start">
              <span className="text-[1.05rem] leading-tight">{name}<span className="ml-2 text-muted sm:ml-0 sm:block sm:text-[0.95rem]">{n} reviews</span></span>
              <span className="order-3 col-span-2 flex flex-wrap gap-[3px] sm:order-none sm:col-span-1" role="img" aria-label={`${lit[id]} of ${n} marks are lit`}>
                {Array.from({ length: n }, (_, i) => (
                  <i key={i} className="h-[15px] w-[4px] transition-colors duration-500 motion-reduce:transition-none sm:h-[18px]" style={{ background: i < lit[id] ? "var(--signal)" : "var(--faint)" }} />
                ))}
              </span>
              <span className="text-right font-display text-2xl tabular-nums sm:text-3xl">{shares ? `${pct(lit[id], n)}%` : ""}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function Reviews() {
  const [step, setStep] = useState(0);
  const [theme, setTheme] = useState<Theme>("rec_multi_agency");
  const of = (f: (g: Group) => number) => Object.fromEntries(GROUPS.map(({ id }) => [id, f(id)])) as Record<Group, number>;
  const chosen = THEMES.find((t) => t.id === theme)!;
  const views = [
    {
      line: "Two cases can show how it happens. To see how often, you need hundreds.",
      body: "No public 911 file in this study's cities connects one person's calls. What can do it is a case review: people from several agencies open every file on one death and write down what each of them knew. Few American reviews are published in full. In England and Wales the law has required them since 2011, and the government keeps a public library.",
      next: "Open the library",
    },
    {
      line: `${TOTAL} killings by a partner. In ${KNEW}, someone official already knew.`,
      body: `Staff at the UK Home Office read each review and label it by hand. In ${pct(KNEW, TOTAL)}% of them, the labels name at least one kind of service that knew the person responsible as an abuser: police, a doctor, social services, probation, a housing office. Police were the most common, in ${R.known.services.police.k}.`,
      next: "How many of them knew",
      lit: of((g) => (g === "none" ? 0 : G[g].size)),
    },
    {
      line: `In ${G.three.size}, three or more kinds of service knew.`,
      body: `Britain has a meeting for this. Police, health, housing, and others sit down and share what they have on the people at highest risk. In ${G.three.marac.n - G.three.marac.k} of those ${G.three.size} reviews, the labels don't record the case being heard at one. The bar for that meeting is high, so some may never have met it.`,
      next: "What the reviewers asked for",
      lit: of((g) => (g === "three" ? G.three.size : 0)),
    },
    {
      line: theme === "rec_multi_agency"
        ? "The more services knew, the more often reviewers told them to work together."
        : `${chosen.name}: from ${pct(G.none[theme].k, G.none.size)}% to ${pct(G.three[theme].k, G.three.size)}%.`,
      body: theme === "rec_multi_agency"
        ? "In those cases several services each held a piece. The reviews keep asking for a way to put the pieces side by side. Longer reviews ask for more of everything, but the pattern holds among reviews of similar length."
        : theme === "rec_awareness"
          ? "This one hardly moves. Reviewers ask for it whether or not anyone knew."
          : "This rises too, but by less than the advice to work together.",
      next: "Read them all at once",
      lit: of((g) => G[g][theme].k),
      shares: true,
    },
  ];
  const v = views[step];
  return (
    <Stage id="reviews" title="453 reviews" step={step} steps={views.length} onStep={setStep} next={v.next} then="machine">
      <div className={`grid gap-x-16 gap-y-8 ${v.lit ? "lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center" : ""}`}>
        <div key={step} className={`scene-in ${v.lit ? "" : "max-w-5xl"}`}>
          <p className={big}>{v.line}</p>
          <p className={`mt-5 ${text}`}>{v.body}</p>
          {step === 3 && (
            <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="What the reviewers recommended">
              {THEMES.map((t) => (
                <button key={t.id} type="button" aria-pressed={t.id === theme} onClick={() => setTheme(t.id)} className={`btn ${t.id === theme ? "btn-on" : ""}`}>{t.name}</button>
              ))}
            </div>
          )}
          {step > 0 && (
            <p className={`mt-5 max-w-[40rem] ${small}`}>
              Labels from the <Source url={LIBRARY}>Home Office library</Source>, <Source url={CODED}>coded by hand</Source> there and counted here. A missing label can mean nobody knew, or that the review didn&apos;t say.
              {step === 1 && ` ${TOTAL - KNEW - G.none.size} more reviews say a service knew without naming which, and aren't drawn.`}
            </p>
          )}
        </div>
        {v.lit && <Shelf lit={v.lit} shares={Boolean(v.shares)} />}
      </div>
    </Stage>
  );
}
