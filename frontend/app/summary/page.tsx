import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { CITIES, count, findings, pct, repeatOf, times } from "@/lib/findings";

export const metadata: Metadata = {
  title: "In one minute | Repeat Signal",
  description: "The question, the data, the findings, and the method, in about a minute.",
};
const GITHUB = "https://github.com/aceyq/repeat-signal";

function Row({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-x-12 gap-y-3 border-t border-border py-8 sm:grid-cols-[11rem_1fr]">
      <h2 className="font-display text-2xl leading-tight">{title}</h2>
      <div className="max-w-2xl space-y-3 text-[1.05rem] leading-relaxed [&_a]:underline [&_a]:decoration-faint [&_a]:underline-offset-4 hover:[&_a]:text-signal">{children}</div>
    </section>
  );
}

export default function SummaryPage() {
  const { counts, shuffles } = findings;
  const theft = repeatOf("chicago", "theft", 30);
  const strict = findings.robustness.rows.filter((r) => r.kind === "burglary" && r.key === "quarter").map((r) => r.ratio);
  const quiet = CITIES.map((c) => findings.burglary_by_volume[c][0].ratio);
  return (
    <article className="mx-auto max-w-5xl px-5 pb-24 sm:px-10">
      <header className="py-14 sm:py-20">
        <h1 className="max-w-4xl text-balance font-display text-4xl leading-[1.04] tracking-[-0.015em] sm:text-6xl">When something is reported at a place, is more coming, or is that place just busy?</h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted">Mostly it&apos;s just busy. Burglary is the exception: another one at the same place within a week is about twice as likely as chance.</p>
      </header>

      <div className="grid gap-x-10 gap-y-8 pb-12 sm:grid-cols-3">
        {CITIES.map((c) => {
          const w = repeatOf(c, "burglary");
          return (
            <div key={c} className="border-t-2 border-signal pt-3">
              <p className="font-display text-7xl font-light tracking-[-0.03em] tabular-nums">{times(w.ratio, 2)}</p>
              <p className="mt-2 leading-snug">{{ chicago: "Chicago", nyc: "New York", sf: "San Francisco" }[c]}</p>
              <p className="text-[0.98rem] leading-snug text-muted">{`${pct(w.observed, 1)} of burglaries repeated within a week, against ${pct(w.expected, 1)} by chance`}</p>
            </div>
          );
        })}
      </div>

      <Row title="Why it matters">
        <p>Recent reports often decide where attention goes next. If most repeats are only busy places being busy, that sends people back to the same blocks, and it can miss the few days after a burglary when another one is unusually likely.</p>
      </Row>
      <Row title="Data">
        <p>
          {count(counts.source_rows)}{" "}
          rows of public police records from Chicago, New York, and San Francisco, July 2024 to mid-2026. After removing duplicates and kinds that can&apos;t be compared: {count(counts.events)}{" "}
          incidents at {count(counts.places)}{" "}
          places.
        </p>
      </Row>
      <Row title="Findings">
        <p>After a theft on a Chicago block, {pct(theft.observed, 1)} are followed by another within 30 days. With the dates shuffled it&apos;s {pct(theft.expected, 1)}.</p>
        <p>The burglary signal is highest the next day and nearly gone after two months. It&apos;s strongest where only two or three burglaries were ever recorded, at {times(Math.min(...quiet))} to {times(Math.max(...quiet))} chance.</p>
        <p>The strictest test also allows for places having good and bad seasons. By that measure burglary is {times(Math.min(...strict))} to {times(Math.max(...strict))} chance. It stays above chance in all 24 versions.</p>
        <p>Alerts can mislead. Flag every place with three thefts in two weeks, and {pct(findings.alarms.find((a) => a.kind === "theft")!.share)} as many flags appear when the dates are shuffled. That&apos;s an estimate for the group, not a verdict on any one flag.</p>
      </Row>
      <Row title="Method">
        <p>
          A permutation test in Python and SQL (DuckDB): keep every place&apos;s count and every date&apos;s count, shuffle which goes with which {shuffles}{" "}
          times, and compare. Intervals come from resampling whole places. Thirteen data checks run first, and 29 tests cover the code and the published numbers.
        </p>
      </Row>
      <Row title="What it could change">
        <p>Follow up within days of a burglary, wherever it happened, and compare every alert with chance before acting on it. Neither has been tested.</p>
      </Row>
      <Row title="What it can't say">
        <p>These are reports, by block or intersection. They don&apos;t show cause, whether it was the same home, or how safe a place is.</p>
      </Row>
      <Row title="Method and code">
        <p><Link href="/">The full story</Link>, <Link href="/method">the method</Link>, <a href={`${GITHUB}/blob/main/docs/METHODOLOGY.md`} target="_blank" rel="noreferrer">every result</a>, <a href={`${GITHUB}/tree/main/sql`} target="_blank" rel="noreferrer">the SQL</a>, <a href={GITHUB} target="_blank" rel="noreferrer">all the code</a></p>
      </Row>
      <Row title="About">
        <p>Developed by Acelynn Qiao with AI-assisted development using Claude and ChatGPT. AI tools contributed substantially to code implementation, statistical analysis, design, and editorial refinement. She studies data science at UC San Diego.</p>
      </Row>
    </article>
  );
}
