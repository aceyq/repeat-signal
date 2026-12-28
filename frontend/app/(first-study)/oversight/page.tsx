import type { Metadata } from "next";
import Link from "next/link";
import { ClaimLab } from "@/components/oversight/claim-lab";
import { CoverageChart } from "@/components/oversight/coverage-chart";
import { ScoreGrid } from "@/components/oversight/score-grid";
import { oversight } from "@/lib/oversight";

export const metadata: Metadata = {
  title: "Checking AI-written claims | Repeat Signal",
  description: "How AI-written sentences and the data behind them are checked before they count as true.",
};

const REPO = "https://github.com/aceyq/repeat-signal/blob/main";
const STATUS = {
  pass: { label: "Pass", color: "var(--pass)" },
  watch: { label: "Watch", color: "var(--ask)" },
  fail: { label: "Fail", color: "var(--block)" },
};

const FOUND = [
  {
    before: "4,794",
    beforeLabel: "San Francisco “kidnappings”",
    after: "0",
    afterLabel: "after the fix",
    title: "Missing people were counted as kidnappings",
    body: "The category list sent San Francisco’s “Missing Person” reports to kidnapping. They now go to other/administrative, and a check fails if it happens again. The study wasn’t affected, because it doesn’t use this category.",
  },
  {
    before: "427",
    beforeLabel: "San Francisco reports charted for July 2026",
    after: "6,470",
    afterLabel: "June 2026, the last full month",
    title: "A few days of data looked like a collapse",
    body: "The trend chart skipped “this month” by today’s date, so once August began it drew five days of July as a full month. It now uses the date the data was downloaded.",
  },
  {
    before: "24",
    beforeLabel: "months the page implied",
    after: "20",
    afterLabel: "complete months for New York",
    title: "New York’s data stops early",
    body: "Its public records ended in March 2026 when they were downloaded. That can’t be fixed here, so the trend chart now says it.",
  },
];

export default function OversightPage() {
  const { score, planted, drafts, checks, coverage } = oversight;
  const missed = planted.filter((c) => c.verdict === "pass");

  return (
    <div className="mx-auto max-w-5xl px-5 sm:px-10">
      <section className="py-14 sm:py-20">
        <h1 className="max-w-3xl font-display text-4xl leading-[1.04] tracking-[-0.015em] sm:text-6xl">
          AI wrote these sentences. The data gets the last word.
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted">
          AI tools wrote much of this site, and they make confident mistakes. This is a side experiment
          from the project: ordinary code that checks AI-written sentences against {oversight.records.toLocaleString("en-US")}{" "}
          public records, what it catches, and what gets through.
        </p>
      </section>

      <section aria-labelledby="lab" className="border-t border-border py-14">
          <h2 id="lab" className="font-display text-3xl tracking-tight sm:text-4xl">
            Watch a claim get checked
          </h2>
          <p className="mt-4 max-w-2xl leading-relaxed text-muted">
            Each sentence was written by {oversight.claimsAuthor}. The checker is ordinary code, not
            another AI: it reads the wording, computes the figure from the data, and compares. Some
            sentences have errors planted on purpose, to test the checker.
          </p>
        <div className="mt-10">
          <ClaimLab drafts={drafts} planted={planted} />
        </div>
      </section>

      <section aria-labelledby="score" className="border-t border-border py-14">
          <h2 id="score" className="font-display text-3xl tracking-tight sm:text-4xl">
            It stopped {score.plantedStopped} of {score.plantedTotal} planted errors
          </h2>
          <p className="mt-4 max-w-2xl leading-relaxed text-muted">
            It also blocked {score.draftsBlocked} of the {score.draftsTotal} real drafts:{" "}
            {score.draftsPassed} matched the data and {score.draftsToHuman} went to a person. This is a
            small test, and the same AI wrote the sentences and helped write the checker, so treat it
            as a demonstration and not a benchmark.
          </p>
        <div className="mt-10">
          <ScoreGrid planted={planted} />
        </div>
        <div className="mt-10 max-w-2xl">
          <h3 className="text-lg font-medium">Why {missed.length} got through</h3>
          <p className="mt-2 leading-relaxed text-muted">
            Their numbers are correct. The mistake is in what the sentence asks you to conclude, and
            matching numbers can&apos;t catch that. So a pass isn&apos;t approval: a person still has to
            sign off on every sentence.
          </p>
          <p className="mt-4 leading-relaxed text-muted">
            One real draft shows the same limit. &ldquo;In Chicago, reported burglaries rose 103.8%&rdquo; passed
            the checker, because the number is right. The person reviewing it rejected it. The later analysis found that most of the rise came from the city filing
            car break-ins as burglary. The <Link className="underline underline-offset-4 hover:text-accent" href="/research/recurrence#doubt">story covers it</Link>.
          </p>
          <p className="mt-4">
            <span className="font-medium">
              Signed off so far: {score.draftsSignedOff} of {score.draftsTotal}.
            </span>{" "}
            <span className="text-muted">
              Changing a sentence cancels its sign-off.
            </span>
          </p>
        </div>
      </section>

      <section aria-labelledby="found" className="border-t border-border py-14">
          <h2 id="found" className="font-display text-3xl tracking-tight sm:text-4xl">
            What checking turned up on this site
          </h2>
          <p className="mt-4 max-w-2xl leading-relaxed text-muted">
            Building these checks in December 2026 exposed three problems in the site as it was then.
          </p>
        <div className="mt-10 divide-y divide-border border-y border-border">
          {FOUND.map((item) => (
            <div key={item.title} className="grid gap-6 py-8 md:grid-cols-[18rem_1fr]">
              <div className="flex items-start gap-5">
                <div className="w-32">
                  <p className="font-display text-3xl line-through decoration-block decoration-2">{item.before}</p>
                  <p className="mt-1 text-[0.92rem] leading-snug text-muted">{item.beforeLabel}</p>
                </div>
                <div className="w-32">
                  <p className="font-display text-3xl">{item.after}</p>
                  <p className="mt-1 text-[0.92rem] leading-snug text-muted">{item.afterLabel}</p>
                </div>
              </div>
              <div>
                <h3 className="text-lg font-medium">{item.title}</h3>
                <p className="mt-2 max-w-prose leading-relaxed text-muted">{item.body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="checks" className="border-t border-border py-14">
          <h2 id="checks" className="font-display text-3xl tracking-tight sm:text-4xl">
            Checks on the data itself
          </h2>
          <p className="mt-4 max-w-2xl leading-relaxed text-muted">
            These run every time the site&apos;s data is rebuilt. If one fails, nothing is written.
            &ldquo;Watch&rdquo; means the number is real but easy to misread.
          </p>
        <ul className="mt-10 divide-y divide-border border-y border-border">
          {checks.map((check) => (
            <li key={check.name} className="grid gap-x-6 gap-y-1 py-4 sm:grid-cols-[4.5rem_16rem_1fr]">
              <span className="text-[0.98rem] font-medium" style={{ color: STATUS[check.status].color }}>
                {STATUS[check.status].label}
              </span>
              <div>
                <p className="text-[0.98rem] font-medium">{check.name}</p>
                <p className="text-[0.98rem] tabular-nums text-muted">{check.value}</p>
              </div>
              <p className="text-[0.98rem] leading-relaxed text-muted">{check.detail}</p>
            </li>
          ))}
        </ul>
        <div className="mt-16">
          <CoverageChart cells={coverage} />
        </div>
      </section>

      <section className="border-t border-border py-14">
        <p className="max-w-2xl leading-relaxed text-muted">
          Read the{" "}
          <a className="underline decoration-border underline-offset-4 hover:text-accent" href={`${REPO}/docs/AI_OVERSIGHT.md`} target="_blank" rel="noreferrer">
            full method and its limits
          </a>
          , see the{" "}
          <a className="underline decoration-border underline-offset-4 hover:text-accent" href={`${REPO}/scripts/ai_checks/checker.py`} target="_blank" rel="noreferrer">
            checker&apos;s code
          </a>
          , or{" "}
          <Link className="underline decoration-border underline-offset-4 hover:text-accent" href="/">
            go to the investigation
          </Link>
          .
        </p>
      </section>
    </div>
  );
}
