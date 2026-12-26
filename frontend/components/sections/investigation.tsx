import { AlarmChart } from "@/components/findings/alarm-chart";
import { Chapter, Prose } from "@/components/findings/chapter";
import { ConcentrationChart } from "@/components/findings/concentration-chart";
import { DecayChart } from "@/components/findings/decay-chart";
import { DoubtChart } from "@/components/findings/doubt-chart";
import { FilingChart } from "@/components/findings/filing-chart";
import { Record } from "@/components/findings/record";
import { RepeatChart } from "@/components/findings/repeat-chart";
import { ShuffleDemo } from "@/components/findings/shuffle-demo";
import { Thousand } from "@/components/findings/thousand";
import { Neighborhoods, QuietPlaces } from "@/components/findings/where-charts";
import { acrossCities, count, findings, pct, repeatOf, times } from "@/lib/findings";

const link = { target: "_blank", rel: "noreferrer" } as const;

export function RecordChapter() {
  const { source_rows, reports, reports_by_city, events, places } = findings.counts;
  const sfRows = findings.counts.ledger.filter((r) => r.city === "sf").reduce((sum, r) => sum + r.n, 0);
  return (
    <Chapter number="03" name="The Record" title="What a night like that becomes">
      <Prose>
        <p>
          If police file a report, this is roughly what the public gets to see of it. Chicago publishes a
          line like this one for most reported crimes, about a week later.
        </p>
      </Prose>
      <Record />
      <Prose>
        <p>
          The record keeps the time and loses the evening. It doesn&apos;t say what was said, who else
          called, or what the officers thought when they left. The block is given and the address is held
          back, which protects the people who live there.
        </p>
        <p>
          New York and San Francisco publish their own versions. Together the three files hold{" "}
          <strong>{count(source_rows)} rows</strong>{" "}
          from July 2024 to mid-2026. They don&apos;t count the
          same way. San Francisco adds a row for every offense in a report, so its {count(sfRows)} rows
          are really {count(reports_by_city.sf)} reports. Across all three cities, that leaves{" "}
          {count(reports)}.
        </p>
        <p>
          This investigation follows the six kinds of incident that all three cities record in a
          comparable way: burglary, robbery, theft, vehicle theft, vandalism, and assault. That comes to{" "}
          <strong>
            {count(events)} incidents at {count(places)} places
          </strong>
          . A place here is as exact as each city allows: a block in Chicago, a point on a street in New
          York, the nearest intersection in San Francisco.
        </p>
      </Prose>
    </Chapter>
  );
}

export function CrowdChapter() {
  const tier = findings.persistence.filter((p) => p.tier === 0.05);
  const [stayLow, stayHigh] = [Math.min(...tier.map((t) => t.still_in_tier)), Math.max(...tier.map((t) => t.still_in_tier))];
  return (
    <Chapter number="04" name="The Crowd" title="A small share of places fills most of the record">
      <Prose>
        <p>
          Put the incidents back where they were recorded and they don&apos;t spread out evenly. They pile
          up.
        </p>
      </Prose>
      <ConcentrationChart />
      <Prose>
        <p>
          It lasts, too. Of the busiest 5% of places in one eight-month stretch, {pct(stayLow)} to{" "}
          {pct(stayHigh)} were still in the busiest 5% over the same months a year later.
        </p>
        <p>
          This is where many hotspot maps stop, and it&apos;s easy to read too much into them. A department
          store has more thefts than a side street because it has more shoppers, more stock, and staff
          whose job is to report it. A count measures how much goes on somewhere and how much of it gets
          written down. It doesn&apos;t measure danger, and it can&apos;t say whether one incident has
          anything to do with the next.
        </p>
      </Prose>
    </Chapter>
  );
}

export function ShuffleChapter() {
  const theft = repeatOf("chicago", "theft", 30);
  return (
    <Chapter number="05" name="The Shuffle" title="Most of the repetition is arithmetic">
      <Prose>
        <p>
          After a theft on a Chicago block, there is a{" "}
          <strong>{pct(theft.observed, 1)} chance of another on the same block within 30 days</strong>. That
          sounds like a warning.
        </p>
        <p>
          To find out, keep every place and every date, and shuffle which incident gets which date. Each
          block keeps its exact number of thefts. The city keeps its busy Saturdays and its slow
          Februaries. Only the connection between one incident and the next is broken. If repeats mean
          something, they should become rarer.
        </p>
      </Prose>
      <ShuffleDemo />
      <Prose>
        <p>
          The shuffled rate for Chicago theft is <strong>{pct(theft.expected, 1)}</strong>. Nearly all of
          that warning was the block being busy. The same shuffle was run {findings.shuffles} times for
          every kind of incident in every city.
        </p>
      </Prose>
      <RepeatChart />
    </Chapter>
  );
}

export function SignalChapter() {
  const [low, high] = acrossCities((c) => repeatOf(c, "burglary").ratio);
  const [vLow, vHigh] = acrossCities((c) => repeatOf(c, "vandalism").ratio);
  const [nextLow, nextHigh] = acrossCities((c) => findings.repeats.find((r) => r.city === c && r.kind === "burglary")!.lags[0].ratio);
  return (
    <Chapter number="06" name="The Signal" title="After a burglary, the clock matters">
      <Prose>
        <p>
          Three police departments, three filing systems, and the same order each time. Theft and assault
          sit close to chance. Vandalism repeats within a week {times(vLow, 2)} to {times(vHigh, 2)} as
          often as it should. Burglary leads everywhere, at{" "}
          <strong>
            {times(low, 2)} to {times(high, 2)}
          </strong>
          .
        </p>
        <p>
          That gap is the repeat signal: the part of repetition a place&apos;s own busyness can&apos;t
          explain. It doesn&apos;t last. The day after a burglary, another one is {times(nextLow)} to{" "}
          {times(nextHigh)} as likely as chance. Then it fades.
        </p>
      </Prose>
      <DecayChart />
      <Prose>
        <p>
          Researchers have seen this before. A{" "}
          <a href="https://popcenter.asu.edu/content/analyzing-repeat-victimization" {...link}>
            U.S. Justice Department guide
          </a>{" "}
          describes the first week as the riskiest for a repeat burglary, with the risk quite low after the
          second month. Their explanations include the same people coming back, and a door that still
          doesn&apos;t lock. These records can&apos;t tell those apart. What they can show is that the pattern
          holds up in three American cities, on recent data, after busyness is taken out.
        </p>
      </Prose>
      <Thousand />
      <Prose>
        <p>
          That leaves where. The obvious guess is the busiest places, and the answer is closer to the
          reverse.
        </p>
      </Prose>
      <QuietPlaces />
      <Neighborhoods />
    </Chapter>
  );
}

export function DoubtChapter() {
  const strict = findings.robustness.rows.filter((r) => r.kind === "burglary" && r.key === "quarter").map((r) => r.ratio);
  const burglary = findings.robustness.rows.filter((r) => r.kind === "burglary");
  return (
    <Chapter number="07" name="The Doubt" title="Could this be wrong?">
      <Prose>
        <p>
          A pattern that turns up in three cities can still come from how it was measured. The next step was
          to try to make it disappear.
        </p>
      </Prose>
      <DoubtChart />
      <Prose>
        <p>
          Burglary stayed above chance in all {burglary.length} versions. The most demanding one did the
          most damage. When dates are shuffled only within the same three months, the signal drops to{" "}
          <strong>
            {times(Math.min(...strict))} to {times(Math.max(...strict))}
          </strong>
          . So part of what looked like one burglary leading to another was a place having a bad season. The
          rest is still there, and theft&apos;s is all but gone.
        </p>
        <p>
          The first version of this analysis did have a mistake in it. Chicago&apos;s burglaries seemed to
          be climbing fast.
        </p>
      </Prose>
      <FilingChart />
      <Prose>
        <p>
          New York and San Francisco file car break-ins as theft. Chicago&apos;s were moved to match, and
          everything was run again. The signal in buildings held.
        </p>
        <p>
          Some doubts can&apos;t be settled here. People who have just been burgled may be quicker to report
          the next thing. A block or an intersection holds many homes, so a repeat is often a neighbor. And
          nothing here covers what was never reported at all.
        </p>
      </Prose>
    </Chapter>
  );
}

const STEPS = [
  {
    title: "Follow up within days of a burglary, wherever it happened",
    why: "The signal peaks in the first week, and it's strongest at places with little history. A yearly ranking would miss most of them.",
    details: [
      ["What it could decide", "How soon a victim gets a call back, a lock check, or help with repairs."],
      ["What it assumes", "That something can be done in that week that lowers the chance of a repeat. This data doesn't test that."],
      ["What's missing", "Whether the repeat was at the same home. A police department would know. The public files don't say."],
      ["What to watch", "Follow-up should be an offer of help. It shouldn't become a reason to stop or search people nearby."],
    ],
  },
  {
    title: "Compare every alert with chance before anyone acts on it",
    why: "A simple rule sends people back to busy places and calls it a pattern.",
    details: [
      ["What it could decide", "Which alerts on a dashboard deserve someone's time."],
      ["What it assumes", "That recent volume is a fair guide to a place's normal level."],
      ["What's missing", "Foot traffic, opening hours, and changes in who reports."],
      ["What to watch", "Fewer alerts isn't the same as fewer incidents. Track both."],
    ],
  },
  {
    title: "Publish whether there was an earlier call",
    why: "It's the question this project began with, and the one it can't answer.",
    details: [
      ["What it could decide", "Whether repeat calls to one home are being connected in time."],
      ["What it assumes", "That it can be released as yearly totals, with no address and no case that could be recognized."],
      ["What's missing", "Everything about how often this happens today."],
      ["What to watch", "Privacy comes first. A number that could identify a household shouldn't be published."],
    ],
  },
];

export function DecisionChapter() {
  return (
    <Chapter number="08" name="The Decision" title="Recent can matter more than frequent">
      <Prose>
        <p>
          If counting is how a city decides where to look, it will keep finding the same places. The usual
          shortcut is an alert: tell me when somewhere has three incidents in two weeks.
        </p>
      </Prose>
      <AlarmChart />
      <Prose>
        <p>Three things follow from this. None of them is proven to work, and each needs its own test.</p>
      </Prose>
      <ol className="mt-10 max-w-2xl divide-y divide-border border-y border-border">
        {STEPS.map((step) => (
          <li key={step.title} className="py-7">
            <h3 className="font-display text-xl font-medium">{step.title}</h3>
            <p className="mt-2 leading-relaxed text-muted">{step.why}</p>
            <details className="mt-3">
              <summary className="w-fit cursor-pointer text-sm text-muted underline decoration-border underline-offset-4 hover:text-foreground">
                What it would take
              </summary>
              <dl className="mt-4 space-y-3 text-sm leading-relaxed">
                {step.details.map(([term, text]) => (
                  <div key={term} className="grid gap-x-6 sm:grid-cols-[10rem_1fr]">
                    <dt>{term}</dt>
                    <dd className="text-muted">{text}</dd>
                  </div>
                ))}
              </dl>
            </details>
          </li>
        ))}
      </ol>
      <details className="mt-8 max-w-2xl">
        <summary className="w-fit cursor-pointer underline decoration-border underline-offset-4 hover:text-accent">
          How the first one could be tested
        </summary>
        <div className="mt-4 space-y-4 leading-relaxed text-muted">
          <p>
            This is a proposal. No such trial was run. Every burglary victim would get the usual response,
            and a random half would also get a follow-up within two days. The main measure would be another
            burglary at the same home within 30 days, counted from police records and a short survey, since
            follow-up could make people report more.
          </p>
          <p>
            Random assignment matters because repeats fade on their own. Without a comparison group, any
            program that starts right after a burglary will look like it worked. Repeats are also rare
            enough that a trial would need many thousands of homes, so several cities would have to run it
            together.
          </p>
          <p>
            It would be worth expanding if repeats fell and people were glad of the visit, and worth changing if
            only one of those was true. It should end if stops or arrests of neighbors went up.
          </p>
        </div>
      </details>
    </Chapter>
  );
}

/** Opens the stories chapter: what the method finds when it is pointed at the original question. */
export function UnansweredQuestion() {
  const week = findings.domestic.windows[0];
  return (
    <>
      <Prose>
        <p>
          Chicago marks which reports are domestic. On the same block, another one followed within a week{" "}
          <strong>
            {pct(week.observed, 1)} of the time, against {pct(week.expected, 1)} by chance
          </strong>
          . That&apos;s a small difference, and it doesn&apos;t mean what it seems to. The record stops at the
          block. Behind that one line are dozens of homes, and one family&apos;s sixth call looks the same as
          another family&apos;s first.
        </p>
      </Prose>
      <Record missing />
      <Prose>
        <p>
          Hiding the address is the right decision, and it also hides the answer. The only people who can
          connect those calls are the ones who hold the full record. When review teams have done it, this is
          some of what they found.
        </p>
      </Prose>
    </>
  );
}
