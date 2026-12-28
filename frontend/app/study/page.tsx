import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Credit } from "@/components/credit";
import { CODED, COLLECTED, FIELDS, GROUPS, KNEW, LIBRARY, num, pct, R, THEMES, TOTAL } from "@/lib/study";

export const metadata: Metadata = {
  title: "The study | Repeat Signal",
  description: `How ${TOTAL} published reviews were collected, read by software, checked, and scored, and what the results can't show.`,
};
const CODE = "https://github.com/aceyq/repeat-signal/tree/main/research/pipeline";
const range = (r: number[] | null) => (r ? `${Math.round(r[0] * 100)} to ${Math.round(r[1] * 100)}` : "");

function Part({ id, title, children }: { id?: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-20 border-t border-border py-10">
      <h2 className="font-display text-3xl leading-tight">{title}</h2>
      <div className="mt-5 space-y-4 leading-relaxed [&>p]:max-w-2xl [&_a]:underline [&_a]:decoration-faint [&_a]:underline-offset-4 hover:[&_a]:text-signal">{children}</div>
    </section>
  );
}
const cell = "border-t border-border py-2.5 pr-4 align-top tabular-nums";

export default function StudyPage() {
  const { funnel: f, checks: c, groups: g, scores: s, said, counts } = R;
  const steps: [string, string][] = [
    ["Collect", `The library lists ${f.library} reviews. ${f.partner} are labeled as killings by a partner, and ${f.used} remain after setting aside 81 deaths by suicide and one death that wasn't ruled a homicide.`],
    ["Read", `Each PDF becomes text, page by page. ${f.used - f.readable} had too little readable text, usually because they're scans, so they get no answers. The rest hold most of ${num(f.pages)} pages.`],
    ["Find", "Rules look for each question's evidence. They skip glossaries, terms of reference, recommendations, and questions the panel only planned to ask."],
    ["Quote", "Every yes and every no keeps the exact sentence and its page. With too little evidence, the answer is unknown. Unknown never means no."],
    ["Check", `A separate program looks for each quote on its page. It accepted ${num(c.quotes - c.failed)} of ${num(c.quotes)} and rejected ${c.failed}, which were dropped. Where a review seems to say both yes and no, it's marked as conflicting. That happened ${c.conflicting} times.`],
    ["Store", "Everything goes into a SQL database that refuses an answer without a quote, a page that doesn't exist, or a score on a review the model learned from."],
  ];
  return (
    <article className="mx-auto max-w-5xl px-5 pb-24 sm:px-10">
      <header className="py-14 sm:py-20">
        <h1 className="max-w-4xl text-balance font-display text-4xl leading-[1.04] tracking-[-0.015em] sm:text-6xl">How {TOTAL} reviews were read</h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted">
          The question is what official services already knew before a killing by a partner, and what reviewers asked them to change. There are two kinds of answer here, and they aren&apos;t equally strong.
        </p>
      </header>

      <Part title="Two kinds of evidence">
        <p>
          <strong className="font-medium">Labels people assigned.</strong> The UK Home Office <a href={CODED} target="_blank" rel="noreferrer">codes each review by hand</a> when it&apos;s added to its <a href={LIBRARY} target="_blank" rel="noreferrer">library</a>. This project counted those labels. All of the main findings rest on them. They were collected on {COLLECTED}. The library is still being checked for errors, and its totals change.
        </p>
        <p>
          <strong className="font-medium">Answers software extracted.</strong> The labels don&apos;t say how many times police were called, so software read the reviews themselves. No person has verified its answers one by one. Where a label exists to compare with, the comparison is below.
        </p>
      </Part>

      <Part title="What the labels show">
        <p>In {KNEW} of {TOTAL} reviews ({pct(KNEW, TOTAL)}%), the labels name at least one kind of service that knew the person responsible as an abuser. In {g.three.size}, they name three or more. The Home Office&apos;s own report found 45% in <Link href="/evidence">a different set of 153 reviews</Link>, which isn&apos;t limited to partner killings.</p>
        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="What reviewers recommended, by how many services knew">
          <table className="w-full min-w-[40rem] text-left">
            <caption className="pb-2 text-left text-muted">Share of reviews making each kind of recommendation. Brackets show the 95% range.</caption>
            <thead><tr className="text-muted"><th className="py-2 pr-4 font-normal">Recommendation</th>{GROUPS.map((x) => <th key={x.id} scope="col" className="py-2 pr-4 font-normal">{x.name}<span className="block text-[0.95rem]">{g[x.id].size} reviews</span></th>)}</tr></thead>
            <tbody>
              {THEMES.map((t) => (
                <tr key={t.id}><th scope="row" className={`${cell} font-normal`}>{t.name}</th>{GROUPS.map((x) => { const v = g[x.id][t.id]; return <td key={x.id} className={cell}>{pct(v.k, v.n)}% <span className="text-[0.95rem] text-muted">[{range([v.low, v.high])}]</span></td>; })}</tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          A longer review might just recommend more of everything, so the first row was checked again among reviews of similar length. The gap held in each third: {R.length.map((l, i) => `${pct(l.none.k, l.none.n)}% against ${pct(l.three.k, l.three.n)}% in the ${["shortest", "middle", "longest"][i]}`).join(", ")}. It&apos;s still a pattern, not a cause. When more services were involved, there were more of them to coordinate.
        </p>
      </Part>

      <Part title="How the software works">
        <ol className="max-w-3xl">
          {steps.map(([name, what]) => (
            <li key={name} className="grid gap-x-8 gap-y-1 border-t border-border py-4 sm:grid-cols-[6rem_1fr]"><strong className="font-display text-xl font-normal">{name}</strong><span>{what}</span></li>
          ))}
        </ol>
        <p>Nothing is sent to a paid AI service. An evidence-only prompt for a language model is written, but it hasn&apos;t been run. <a href={CODE} target="_blank" rel="noreferrer">The code and its tests are public</a>.</p>
      </Part>

      <Part id="scores" title="How often it was right">
        <p>
          The reviews were split in two by a fixed code before any rule was tested. {c.build} shaped the rules. The other {c.held} were scored once, after the rules were final. A second reader, a word-count model trained on the first group, answered the same questions without sharing any code with the rules.
        </p>
        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="How the two readers compared with the labels">
          <table className="w-full min-w-[46rem] text-left">
            <caption className="pb-2 text-left text-muted">Compared with the Home Office labels on {c.held} reviews. Brackets show the 95% range.</caption>
            <thead><tr className="text-muted">{["Question", "When rules said yes, label agreed", "Labeled cases the rules found", "Rules agreed overall", "Word model agreed", "Always giving the commoner answer"].map((h) => <th key={h} scope="col" className="py-2 pr-4 align-bottom font-normal leading-snug">{h}</th>)}</tr></thead>
            <tbody>
              {FIELDS.map((k) => { const q = s[k]; return (
                <tr key={k}>
                  <th scope="row" className={`${cell} font-normal`}>{q.name}<span className="block text-[0.95rem] text-muted">{q.labelled_yes} labeled yes</span></th>
                  <td className={cell}>{Math.round(q.rules.precision * 100)}%<span className="block text-[0.95rem] text-muted">[{range(q.rules.precision_range)}]</span></td>
                  <td className={cell}>{Math.round(q.rules.recall * 100)}%<span className="block text-[0.95rem] text-muted">[{range(q.rules.recall_range)}]</span></td>
                  <td className={cell}>{Math.round(q.rules.agree * 100)}%</td>
                  <td className={cell}>{Math.round(q.words.agree * 100)}%</td>
                  <td className={`${cell} text-muted`}>{Math.round(q.always * 100)}%</td>
                </tr>); })}
            </tbody>
          </table>
        </div>
        <p>
          The last column is what you&apos;d get without reading anything. The rules beat it clearly on whether police knew, economic abuse, separation, and stalking. On risk meetings the gain is small, and on coercive control there is none. On probation they do worse, so no finding here relies on that answer. The reason is mostly that few reviews have the probation label. In reviews without the label, the rules wrongly say yes about as often for probation (23%) as for police (26%).
        </p>
        <p>
          When both readers gave the same answer about police, they matched the label {Math.round(s.known_police.both.agree * 100)}% of the time, on {s.known_police.both.n} of {c.held} reviews. Two programs agreeing isn&apos;t proof, since both can be misled by the same page. And the labels aren&apos;t perfect either. Some disagreements are places where the review says police knew and the label doesn&apos;t.
        </p>
      </Part>

      <Part title="What couldn't be scored">
        <p>
          Four questions have no official label, so there&apos;s no accuracy to report. These are only counts of reviews with a matching sentence. Some matches will be wrong, and reviews worded another way are missed.
        </p>
        <ul className="max-w-3xl">
          {Object.values(said).map((x) => <li key={x.name} className="grid grid-cols-[1fr_auto] gap-x-6 border-t border-border py-3"><span>{x.name}</span><span className="tabular-nums">{x.reviews} of {x.of}</span></li>)}
        </ul>
        <p>
          In those {said.police_count.reviews} counts the middle value is {counts[counts.length / 2]}, and {counts.filter((x) => x >= 5).length} reviews state five or more. Each is the largest number in a single sentence, so it can cover only part of the story, or an earlier relationship. While the software was being built, an AI assistant read these passages for mistakes and caught one, where &ldquo;one hundred and twenty&rdquo; had been read as 20. That wasn&apos;t a human check.
        </p>
      </Part>

      <Part title="What this can't show">
        <ul className="max-w-2xl list-disc space-y-2 pl-5">
          <li>Every review follows a death. Nothing here says how often asking for help works.</li>
          <li>It can&apos;t show that a service failed, or that sharing information would have changed an ending.</li>
          <li>It describes England and Wales. The two American cases are told on their own and aren&apos;t in any total.</li>
          <li>Not every review is published, and some are published only as summaries.</li>
          <li>It doesn&apos;t score anyone&apos;s risk, and it shouldn&apos;t be used to.</li>
        </ul>
        <p>Reviews aren&apos;t named or listed here, because they describe real people. The marks on <Link href="/#reviews">the main page</Link> carry each review&apos;s labels and rough length, with no title, place, or date. The quotes, page text, and database stay private.</p>
      </Part>

      <Part id="ai" title="Credits and AI use">
        <p><Credit /></p>
        <p>The study&apos;s results come from fixed rules and a small statistical model, not from a chatbot&apos;s reading. No person coded reviews for this project, and nothing here should be read as if one had. The human labels are the Home Office&apos;s. <Link href="/method">The first study&apos;s method</Link> is separate.</p>
      </Part>
    </article>
  );
}
