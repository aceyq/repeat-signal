import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { ConcentrationChart } from "@/components/findings/concentration-chart";
import { DecayChart } from "@/components/findings/decay-chart";
import { DataTable } from "@/components/findings/figure";
import { RepeatChart } from "@/components/findings/repeat-chart";
import { CITIES, CITY_NAME, count, findings, KINDS, KIND_LABEL, pct, repeatOf, times } from "@/lib/findings";

export const metadata: Metadata = {
  title: "Method | Repeat Signal",
  description: "Definitions, data preparation, the shuffle test, robustness checks, and limits.",
};

const REPO = "https://github.com/aceyq/repeat-signal/blob/main";
const date = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const OUTCOMES: [string, string][] = [
  ["0 kept", "Used in the analysis"],
  ["1 extra offense code or duplicate row", "Extra offense code or duplicate row"],
  ["2 no usable date", "No usable date"],
  ["3 outside the complete date range", "Outside the complete date range"],
  ["4 not one of the six kinds studied", "Not one of the six kinds studied"],
  ["5 no usable location", "No usable location"],
];

function Part({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 border-t border-border py-12">
      <h2 className="font-display text-2xl font-medium tracking-tight">{title}</h2>
      <div className="mt-5 space-y-4 leading-relaxed text-muted [&_a]:underline [&_a]:decoration-border [&_a]:underline-offset-4 hover:[&_a]:text-accent [&_strong]:font-medium [&_strong]:text-foreground">
        {children}
      </div>
    </section>
  );
}

export default function MethodPage() {
  const { counts, windows, shuffles } = findings;
  const alarm = findings.alarms.find((a) => a.kind === "theft")!;
  const ledger = (city: string, outcome: string) => counts.ledger.find((r) => r.city === city && r.outcome === outcome)?.n ?? 0;

  return (
    <article className="mx-auto max-w-3xl px-6 pb-24">
      <header className="py-20 sm:py-28">
        <h1 className="font-display text-4xl font-medium tracking-tight sm:text-5xl">How this was tested</h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted">
          The definitions behind each number, what was left out and why, and what would change the answer. The
          code is on <a className="underline decoration-border underline-offset-4 hover:text-accent" href="https://github.com/aceyq/repeat-signal" target="_blank" rel="noreferrer">GitHub</a>, and one command reruns all of it.
        </p>
      </header>

      <Part id="definitions" title="What the words mean">
        <dl className="space-y-4">
          {[
            ["Incident", "One or more reports of the same kind at the same place at the same minute. Three people reporting one break-in count once."],
            ["Place", "The most exact location a city publishes. All three blur it on purpose: a hundred-block in Chicago, a point on a street segment in New York, the nearest intersection in San Francisco. A place is never a household."],
            ["Repeat", "Another incident of the same kind, at the same place, on a later day, within a set number of days. It doesn't mean the same people were involved."],
            ["Shuffled rate", "The repeat rate after the dates are dealt out again at random within a city and kind. It is what a place's own volume and the city's calendar would produce with no memory."],
            ["Repeat signal", "The real rate divided by the shuffled rate. 1× means no signal."],
          ].map(([term, text]) => (
            <div key={term} className="grid gap-x-6 gap-y-1 sm:grid-cols-[9rem_1fr]">
              <dt className="font-medium text-foreground">{term}</dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
      </Part>

      <Part id="rows" title="Where every row went">
        <p>
          The files came from the cities&apos; open data portals on July 5, 2026. Each city is studied only while
          its file is complete:{" "}
          {CITIES.map((c) => `${CITY_NAME[c]} ${date(windows[c].from)} to ${date(windows[c].to)}`).join("; ")}.
        </p>
        <div className="overflow-x-auto">
          <DataTable
            head={["Outcome", ...CITIES.map((c) => CITY_NAME[c])]}
            rows={[
              ...OUTCOMES.filter(([key]) => CITIES.some((c) => ledger(c, key))).map(([key, label]) => [label, ...CITIES.map((c) => count(ledger(c, key)))]),
              ["Rows in the source file", ...CITIES.map((c) => count(OUTCOMES.reduce((sum, [key]) => sum + ledger(c, key), 0)))],
            ]}
          />
        </div>
        <p>
          <strong>Sexual offenses are left out for a reason.</strong> New York protects victims by placing
          those reports at the police station, so they would look like the most repeated places in the city.
        </p>
        <p>
          <strong>Chicago&apos;s car break-ins count as theft here.</strong> The city began filing them under
          burglary in August 2024. New York and San Francisco call them theft.
        </p>
      </Part>

      <Part id="shuffle" title="The shuffle test">
        <p>
          For one city and one kind of incident, the dates are dealt back out to the same incidents at random.
          Every place keeps its number of incidents and every date keeps its citywide number. That was done{" "}
          {shuffles}{" "}
          times. An incident counts toward a window only if the file covers all of that window
          afterward, so a burglary in the last week isn&apos;t treated as one that never repeated.
        </p>
        <p>
          The intervals come from resampling whole places 1,000 times, because incidents at one place
          aren&apos;t independent. With {shuffles} shuffles, no p-value can be below {(1 / (shuffles + 1)).toFixed(3)}. After
          correcting for 72 tests (Benjamini-Hochberg), {findings.repeats.flatMap((r) => r.windows).filter((w) => (w.q ?? 1) < 0.05).length} stay
          below 0.05. With this much data even a tiny gap passes that bar, so the size of the ratio matters
          more than the test.
        </p>
        <h3 className="pt-4 font-medium text-foreground">Repeats within 7 days, every city and kind</h3>
        <div className="overflow-x-auto">
          <DataTable
            head={["", "Incidents", "Happened", "Shuffled", "Ratio", "95% interval"]}
            rows={KINDS.flatMap((k) =>
              CITIES.map((c) => {
                const w = repeatOf(c, k);
                const row = findings.repeats.find((r) => r.city === c && r.kind === k)!;
                return [`${KIND_LABEL[k]}, ${CITY_NAME[c]}`, count(row.events), pct(w.observed, 1), pct(w.expected, 1), times(w.ratio, 2), `${w.ratio_low.toFixed(2)} to ${w.ratio_high.toFixed(2)}`];
              }),
            )}
          />
        </div>
      </Part>

      <Part id="two-answers" title="Why burglary has two answers">
        <p>
          The main test puts burglary at about twice chance. The strictest one puts it at 1.3× to 1.5×. Both use the
          same real repeat rate. What changes is the rate it is compared with.
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li><strong>The main test</strong> shuffles dates across the whole period. The comparison allows for how busy a place is overall. If a place had a few bad months, that counts toward the signal.</li>
          <li><strong>The strictest test</strong> shuffles only within the same three months. The comparison also allows for a place&apos;s busier and quieter seasons, so only clustering inside a season is left.</li>
        </ul>
        <div className="overflow-x-auto">
          <DataTable
            head={["Burglary within 7 days", "Happened", "Main shuffle", "Main ratio", "Strict shuffle", "Strict ratio"]}
            rows={CITIES.map((c) => {
              const row = (key: string) => findings.robustness.rows.find((r) => r.city === c && r.kind === "burglary" && r.key === key)!;
              return [CITY_NAME[c], pct(row("main").observed, 1), pct(row("main").expected, 1), times(row("main").ratio, 2), pct(row("quarter").expected, 1), times(row("quarter").ratio, 2)];
            })}
          />
        </div>
        <p>
          Read the first as an upper figure and the second as a lower one. The strict test may remove some real signal,
          because a burst of related burglaries can make a season look busy.
        </p>
      </Part>

      <Part id="alerts" title="What the alert figure means">
        <p>
          A rule that flags three thefts at one place in two weeks fires {count(alarm.observed)} times in the real records. With the
          dates shuffled it fires {count(Math.round(alarm.expected))} times on average, or {pct(alarm.share)} as often.
        </p>
        <p>
          <strong>That doesn&apos;t mean {pct(alarm.share)} of the alerts were false.</strong> It compares two totals under the main test&apos;s
          baseline. It can&apos;t say whether any one alert was coincidence, and the thefts behind each one were real reports.
        </p>
      </Part>

      <Part id="charts" title="Every city, kind, and window">
        <p>The investigation shows one path through these results. Here are the rest.</p>
        <div className="text-foreground [&_figure]:my-12">
          <RepeatChart />
          <DecayChart />
          <ConcentrationChart />
        </div>
      </Part>

      <Part id="checks" title="How the answer was checked">
        <ul className="list-disc space-y-2 pl-5">
          <li>On made-up data with very uneven places and a busy season but no memory, the method reports no signal. When a signal is planted, it finds it.</li>
          <li>The shuffled rate was worked out a second way, with a formula, and matches.</li>
          <li>The marks in the <Link href="/#deal">second chapter</Link> are the real Chicago burglaries, and dealing them runs the same test in your browser. It gives back the published figures.</li>
          <li>The repeat rates are counted twice, once in Python and once in plain SQL. All 72 agree.</li>
          <li>Eight versions of the test change one assumption each. They&apos;re in the <Link href="/#doubt">chapter on doubt</Link>.</li>
          <li>Thirteen data checks run first. If one fails, nothing is written.</li>
        </ul>
        <p>
          The site&apos;s text and charts read their figures from the same results file, so a sentence can&apos;t
          drift from the analysis.
        </p>
      </Part>

      <Part id="limits" title="What this can't tell you">
        <ul className="list-disc space-y-2 pl-5">
          <li><strong>Only what was reported.</strong> Many incidents never are, and that varies by kind and by neighborhood. A victim who just filed one report may be more likely to file the next.</li>
          <li><strong>Places, not people.</strong> A repeat on a block is often a neighbor. Nothing here says who was involved in either incident.</li>
          <li><strong>No measure of exposure.</strong> There&apos;s no foot traffic, population, or number of homes at each place, so nothing here is a rate of risk.</li>
          <li><strong>Slow change can look like a signal.</strong> The strictest version of the test lowers the burglary signal to about 1.3× to 1.5×. The truth probably lies between that and the main result.</li>
          <li><strong>Dates can be wrong.</strong> A burglary found after a weekend away gets a best guess. Leaving out the next day lowers the ratio a little and doesn&apos;t remove it.</li>
          <li><strong>No cause.</strong> The records can&apos;t separate the same person coming back from a place that is easy to break into.</li>
        </ul>
        <p>
          A model that predicts where incidents happen next was considered and left out. It would point at places on the strength of reports alone, and it wouldn&apos;t answer the question
          any better.
        </p>
      </Part>

      <Part id="ai" title="Credits and AI use">
        <p>
          Developed by Acelynn Qiao with AI-assisted development using Claude and ChatGPT. AI tools contributed substantially to code implementation, statistical analysis, design, and editorial refinement. The analysis
          is documented and tested so that anyone can check it without trusting the tool that wrote it.
        </p>
        <p>
          A side experiment, <Link href="/oversight">checking AI-written claims</Link>, tests sentences against the data with ordinary
          code and shows what it misses.
        </p>
        <p>
          More detail: <a href={`${REPO}/docs/METHODOLOGY.md`} target="_blank" rel="noreferrer">full methodology</a>,{" "}
          <a href={`${REPO}/docs/DATA_QUALITY.md`} target="_blank" rel="noreferrer">data quality</a>, and{" "}
          <a href={`${REPO}/docs/ETHICS.md`} target="_blank" rel="noreferrer">ethics policy</a>.
        </p>
      </Part>
    </article>
  );
}
