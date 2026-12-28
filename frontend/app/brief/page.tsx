import type { Metadata } from "next";
import Link from "next/link";
import { KNEW, pct, R, TOTAL } from "@/lib/study";

export const metadata: Metadata = { title: "In one minute | Repeat Signal", description: "What 453 reviews of killings by a partner show about who already knew, and what they can't show." };
const g = R.groups;

export default function BriefPage() {
  const rows: [string, string, string][] = [
    [`${pct(KNEW, TOTAL)}%`, "already knew", `In ${KNEW} of ${TOTAL} reviews of killings by a partner in England and Wales, at least one kind of service already knew the person responsible was abusive. In ${g.three.size}, three or more did.`],
    [`${pct(g.none.rec_multi_agency.k, g.none.size)}% to ${pct(g.three.rec_multi_agency.k, g.three.size)}%`, "were told to work together", "Reviewers asked services to work together in about half of reviews when none knew, and in nearly nine of ten when three or more did. It’s a pattern, not proof that sharing would have saved anyone."],
    [`${R.said.police_count.reviews}`, "count the police contacts", `Software read all the reviews. It found a sentence that counts police contacts in ${R.said.police_count.reviews}. The middle value is ${R.counts[R.counts.length / 2]}. It was right about most things and wrong about some, and the site shows both.`],
  ];
  return (
    <article className="mx-auto max-w-5xl px-5 pb-24 sm:px-10">
      <header className="py-14 sm:py-20"><h1 className="max-w-4xl text-balance font-display text-4xl leading-[1.04] tracking-[-0.015em] sm:text-6xl">When someone keeps asking for help, who already knows?</h1></header>
      <dl>
        {rows.map(([n, w, t]) => (
          <div key={w} className="grid gap-x-12 gap-y-2 border-t border-border py-8 sm:grid-cols-[17rem_1fr]"><dt><span className="font-display text-5xl leading-none tabular-nums text-signal">{n}</span><span className="mt-2 block text-muted">{w}</span></dt><dd className="max-w-2xl text-[1.1rem] leading-relaxed">{t}</dd></div>
        ))}
        <div className="grid gap-x-12 gap-y-2 border-y border-border py-8 sm:grid-cols-[17rem_1fr]"><dt className="font-display text-2xl leading-tight">What it can&apos;t say</dt><dd className="max-w-2xl text-[1.1rem] leading-relaxed">Every review follows a death. Nobody reviews the times help worked, so this can&apos;t say whether calling helps, or that any service failed.</dd></div>
      </dl>
      <p className="mt-8 flex flex-wrap gap-x-7 gap-y-2 text-[1.05rem]"><Link className="text-link" href="/">Explore it</Link><Link className="text-link" href="/study">How it was done</Link><Link className="text-link" href="/evidence">What others found</Link><Link className="text-link" href="/research/recurrence">The first study</Link></p>
    </article>
  );
}
