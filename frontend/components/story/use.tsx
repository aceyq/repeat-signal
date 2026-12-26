import { body, ChapterTitle, wrap } from "@/components/story/chapter";
import { findings, KIND_LABEL, pct } from "@/lib/findings";

const STEPS = [
  {
    title: "Go back within days of a burglary, wherever it was",
    why: "The signal peaks at once and is strongest at places with little history. A yearly ranking would miss most of them.",
    details: [
      ["Could decide", "How soon someone gets a call back, a lock check, or help with repairs."],
      ["Assumes", "That something done in that week makes a repeat less likely. This data doesn't test that."],
      ["Missing", "Whether the repeat was at the same home. A police department would know."],
      ["Watch for", "It should be an offer of help, never a reason to stop or search people nearby."],
    ],
  },
  {
    title: "Compare every alert with chance before anyone acts on it",
    why: "Otherwise a dashboard sends people back to busy places and calls it a pattern.",
    details: [
      ["Could decide", "Which alerts deserve someone's time."],
      ["Assumes", "That recent volume is a fair guide to what's normal for a place."],
      ["Missing", "Foot traffic, opening hours, and changes in who reports."],
      ["Watch for", "Fewer alerts isn't the same as fewer incidents. Track both."],
    ],
  },
  {
    title: "Publish how often there was an earlier call",
    why: "It's the question this project began with and the one it can't answer.",
    details: [
      ["Could decide", "Whether repeat calls to one home are being connected in time."],
      ["Assumes", "That it can be released as yearly totals, with no address and no case anyone could recognize."],
      ["Missing", "Everything about how often this happens today."],
      ["Watch for", "Privacy first. A number that could point to a household shouldn't be published."],
    ],
  },
];

export function Use() {
  const theft = findings.alarms.find((a) => a.kind === "theft")!;
  const burglary = findings.alarms.find((a) => a.kind === "burglary")!;
  return (
    <section id="use" className="scroll-mt-10 border-t border-border bg-surface py-24 sm:py-36">
      <div className={wrap}>
        <ChapterTitle
          n={6}
          lead={
            <p>
              The burglary result held up, though smaller under the strictest test. Acting on it is another matter. A common shortcut is an alert: tell me when a place has three incidents in two weeks. Each row below is 50 marks, standing for every alert of that kind in the three cities.{" "}
              <strong>The outlined share is how many go off when the dates are shuffled.</strong>
            </p>
          }
        >
          Arriving in time
        </ChapterTitle>

        <div className="mt-14 space-y-3" role="img" aria-label={`Alerts set off by shuffled dates, as a share of real alerts: ${findings.alarms.map((a) => `${KIND_LABEL[a.kind]} ${pct(a.share)}`).join(", ")}`}>
          {[...findings.alarms].sort((a, b) => b.share - a.share).map((a) => (
            <div key={a.kind} className="grid grid-cols-[1fr_auto] items-center gap-x-5 gap-y-1 border-t border-border pt-3 sm:grid-cols-[9rem_1fr_9rem]">
              <span className="sm:text-lg">{KIND_LABEL[a.kind]}</span>
              <span className="order-3 col-span-2 flex justify-between sm:order-none sm:col-span-1">
                {Array.from({ length: 50 }, (_, i) => {
                  const chance = i < Math.round(a.share * 50);
                  return <span key={i} className="h-9 w-[4px] border sm:h-11 sm:w-[7px]" style={{ borderColor: chance ? "var(--faint)" : "var(--signal)", background: chance ? "transparent" : "var(--signal)" }} />;
                })}
              </span>
              <span className="text-right font-mono text-[0.95rem]">{pct(a.share)} as many</span>
            </div>
          ))}
        </div>
        <p className="mt-10 max-w-4xl font-display text-[1.75rem] leading-[1.16] sm:text-4xl">
          For theft, random dates set off {pct(theft.share)}{" "}
          as many alerts as the real ones. For burglary, they set off {pct(burglary.share)}.
        </p>
        <p className={`${body} mt-5`}>
          This is an estimate for each group, not a verdict on any one alert. It can&apos;t say which alerts were coincidence.
        </p>

        <h3 className="mt-28 font-display text-4xl leading-[1.04] sm:text-5xl">Three things worth trying</h3>
        <p className={`${body} mt-4`}>None of them is proven to work. Each needs its own test.</p>
        <ol className="mt-10 grid gap-x-10 gap-y-12 lg:grid-cols-3">
          {STEPS.map((s) => (
            <li key={s.title} className="border-t-2 border-foreground pt-4">
              <h4 className="font-display text-[1.7rem] leading-[1.12]">{s.title}</h4>
              <p className="mt-3 leading-relaxed text-muted sm:text-lg">{s.why}</p>
              <details className="mt-4">
                <summary className="text-link w-fit cursor-pointer py-2">What it would take</summary>
                <dl className="mt-2 space-y-3 leading-relaxed">
                  {s.details.map(([term, text]) => (
                    <div key={term}><dt className="font-medium">{term}</dt><dd className="text-muted">{text}</dd></div>
                  ))}
                </dl>
              </details>
            </li>
          ))}
        </ol>
        <details className="mt-14 max-w-3xl border-t border-border pt-4">
          <summary className="cursor-pointer font-display text-2xl hover:text-signal">How the first one could be tested</summary>
          <div className="mt-4 space-y-4 leading-relaxed text-muted sm:text-lg">
            <p>
              This is a proposal. No such trial was run. Every burglary victim would get the usual response, and a random half would also get a follow-up within two days. The main measure would be
              another burglary at the same home within 30 days, from police records and a short survey, since follow-up could make people report more.
            </p>
            <p>
              Random assignment matters because repeats fade on their own. Without a comparison group, any program that starts right after a burglary will look like it worked. Repeats are also rare
              enough that a trial would need many thousands of homes, so several cities would have to run it together.
            </p>
            <p>It would be worth expanding if repeats fell and people were glad of the visit. It should end if stops or arrests of neighbors went up.</p>
          </div>
        </details>
        <p className="mt-20 max-w-4xl font-display text-[1.75rem] leading-[1.16] sm:text-4xl">
          The third idea is the question this project set out to answer and couldn&apos;t. The files it had to work with don&apos;t hold the calls. So look at that night once more, knowing what a file like these would keep.
        </p>
      </div>
    </section>
  );
}
