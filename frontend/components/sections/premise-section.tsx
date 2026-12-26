import Link from "next/link";
import { Reveal } from "@/components/ui/reveal";
import { acrossCities, count, findings, repeatOf, times } from "@/lib/findings";

export function PremiseSection() {
  const [low, high] = acrossCities((c) => repeatOf(c, "burglary").ratio);

  return (
    <section id="question" className="mx-auto max-w-3xl scroll-mt-24 px-6 py-32">
      <Reveal>
        <p className="text-sm uppercase tracking-[0.3em] text-muted">Where this started</p>
      </Reveal>
      <Reveal delay={0.1}>
        <h2 className="mt-4 font-display text-3xl font-medium tracking-tight sm:text-4xl">
          A pattern noticed in hindsight
        </h2>
      </Reveal>
      <Reveal delay={0.2}>
        <div className="mt-6 max-w-2xl space-y-5 text-lg leading-relaxed text-muted">
          <p>
            True crime reporting keeps turning up the same detail: before something terrible happened,
            someone had already called. The calls existed in a system. Nobody had connected them until
            it was too late.
          </p>
          <p>
            Hindsight makes any pattern look obvious, so this project asks the question forward.{" "}
            <strong className="font-medium text-foreground">
              When something is reported at a place, does it mean more is coming, or is that place just
              busy?
            </strong>
          </p>
        </div>
      </Reveal>

      <Reveal delay={0.1} className="mt-14 border-y border-border py-8">
        <h3 className="font-display text-xl font-medium">The short version</h3>
        <div className="mt-4 max-w-2xl space-y-4 leading-relaxed text-muted">
          <p>
            This project follows {count(findings.counts.events)} reported incidents in Chicago, New York, and
            San Francisco to see what happened next at the same place, and compares that with chance.
          </p>
          <p>
            Most repetition is ordinary: busy places stay busy. Burglary is different. In all three
            cities, another one within a week was {times(low)} to {times(high)} as likely as chance.
            That extra risk was nearly gone after two months. It was strongest at places with only two or
            three burglaries on record, the kind a ranking of hotspots misses.
          </p>
          <p>
            For anyone deciding where to send help, how recently something happened can matter more than
            how often.
          </p>
        </div>
        <p className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm">
          <Link href="/method" className="underline decoration-border underline-offset-4 hover:text-accent">How it was tested</Link>
          <Link href="/data" className="underline decoration-border underline-offset-4 hover:text-accent">Explore the data</Link>
          <a href="https://github.com/aceyq/repeat-signal" target="_blank" rel="noreferrer" className="underline decoration-border underline-offset-4 hover:text-accent">Code and sources</a>
        </p>
      </Reveal>
    </section>
  );
}
