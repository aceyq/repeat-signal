import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT, FINDINGS } from "@/lib/evidence";

export const metadata: Metadata = {
  title: "Published evidence | Repeat Signal",
  description: "What others have found about contact with police and services before a domestic violence killing, with sources, pages, and cautions.",
};

export default function EvidencePage() {
  const groups = [...new Set(FINDINGS.map((f) => f.group))];
  return (
    <article className="mx-auto max-w-5xl px-5 pb-24 sm:px-10">
      <header className="py-14 sm:py-20">
        <h1 className="max-w-4xl text-balance font-display text-4xl leading-[1.04] tracking-[-0.015em] sm:text-6xl">What other people have already found</h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted">
          Every figure on this page was published by someone else. This project&apos;s own analysis is kept apart, in <Link className="text-link text-foreground" href="/study">the study</Link>. The figures measure different things, so they can&apos;t be averaged or ranked.
        </p>
      </header>

      <section aria-labelledby="contact-title" className="border-t border-border py-10">
        <h2 id="contact-title" className="font-display text-3xl">Contact with police or courts before a killing</h2>
        <dl className="mt-6">
          {CONTACT.map((c) => (
            <div key={c.id} className="grid gap-x-10 gap-y-2 border-t border-border py-5 sm:grid-cols-[9rem_1fr]">
              <dt className="font-display text-3xl tabular-nums">{Math.round(c.share * 100)}%{c.counts && <span className="block font-sans text-[0.95rem] text-muted">{c.counts[0]} of {c.counts[1]}</span>}</dt>
              <dd className="max-w-2xl leading-relaxed">
                <p><strong className="font-medium">{c.place}.</strong> {c.who}. {c.what}. {c.when}.</p>
                <p className="mt-1 text-muted">{c.caution} <a className="text-link" href={c.url} target="_blank" rel="noreferrer">{c.source}</a>, {c.page}.</p>
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {groups.map((g) => (
        <section key={g} className="border-t border-border py-10">
          <h2 className="font-display text-3xl">{g}</h2>
          <dl className="mt-6">
            {FINDINGS.filter((f) => f.group === g).map((f) => (
              <div key={f.figure + f.text} className="grid gap-x-10 gap-y-2 border-t border-border py-5 sm:grid-cols-[9rem_1fr]">
                <dt className="font-display text-3xl leading-tight tabular-nums">{f.figure}</dt>
                <dd className="max-w-2xl leading-relaxed">
                  <p>{f.text}</p>
                  <p className="mt-1 text-muted">{f.detail} <a className="text-link" href={f.url} target="_blank" rel="noreferrer">{f.source}</a>, {f.page}.</p>
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </article>
  );
}
