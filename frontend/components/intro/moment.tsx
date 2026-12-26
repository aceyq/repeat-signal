"use client";

import { clockText, dateText, durationText, elapsed, EVENTS, REPORT_URL, type NightEvent } from "@/lib/night";
import { useTween } from "@/lib/use-tween";

/** One tick for every five minutes, taller on the hour, so a long wait looks long. */
function Ruler({ minutes, rough }: { minutes: number; rough: boolean }) {
  const ticks = Math.max(1, Math.round(minutes / 5));
  return (
    <div aria-hidden className="flex h-5 items-end gap-[3px] text-signal">
      {Array.from({ length: ticks }, (_, i) => (
        <span key={i} className="ruler-tick w-[2px] shrink-0 bg-current" style={{ height: (i + 1) % 12 === 0 ? 20 : 11, opacity: rough ? 0.65 : 1, animationDelay: `${Math.min(420, i * 7)}ms` }} />
      ))}
    </div>
  );
}

export function TimePanel({ event, last }: { event: NightEvent; last: boolean }) {
  // The clock runs between events. It doesn't count down to the killing.
  const shown = useTween(event.clock, last ? 0 : 650);
  const [time, half] = clockText(shown);
  const gap = elapsed(event);
  const seen = EVENTS.slice(0, EVENTS.findIndex((e) => e.id === event.id) + 1);
  const calls = seen.reduce((n, e) => n + (e.calls ?? 0), 0);
  const others = seen.filter((e) => e.track === "roommate").length;
  const visits = seen.filter((e) => e.track === "police").length;
  const many = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

  return (
    <div data-time={clockText(event.clock).join(" ")}>
      <p className="text-[1.05rem] text-signal sm:text-xl">{event.type}</p>
      <p className="mt-0.5 text-[1rem] text-muted sm:mt-1.5">{dateText(event.clock)}</p>
      <p className="mt-1 flex items-baseline gap-2.5 font-display">
        <span className="sr-only">{`${event.roughly ? `${event.roughly} ` : ""}${clockText(event.clock).join(" ")}`}</span>
        <span aria-hidden className="flex flex-col">
          <span className={`text-xl italic leading-7 text-muted sm:h-8 ${event.roughly ? "" : "max-sm:hidden"}`}>{event.roughly ?? ""}</span>
          <span className="flex items-baseline gap-2.5">
            <span className="text-[3.6rem] font-light leading-none tracking-[-0.035em] tabular-nums sm:text-[clamp(4.5rem,min(8.4vw,13vh),8.6rem)]">{time}</span>
            <span className="text-xl text-muted">{half}</span>
          </span>
        </span>
      </p>
      <div className="mt-2 sm:mt-3 sm:min-h-[3.4rem]">
        {gap && <Ruler key={event.id} minutes={gap.minutes} rough={Boolean(event.roughly)} />}
        <p className={`${gap ? "mt-1.5" : ""} max-w-sm text-[1rem] leading-snug`}>
          {gap ? `${event.roughly ? "About " : ""}${durationText(gap.minutes)} ${gap.words}` : (event.sinceWords ?? "")}
        </p>
      </div>
      <p className="mt-3 hidden text-[1rem] text-muted sm:block">
        {`So far: ${many(calls, "call")} from her${others ? `, ${others} from a roommate` : ""}${visits ? `, ${many(visits, "visit")} by police` : ""}`}
      </p>
    </div>
  );
}

export function Story({ event }: { event: NightEvent }) {
  const lead = event.quote && !event.headline;
  return (
    <div className="max-w-[44rem]">
      {event.headline && <h2 className="text-balance font-display text-[1.75rem] leading-[1.16] sm:text-[clamp(2.1rem,min(3.5vw,6.2vh),3.7rem)] sm:leading-[1.08]">{event.headline}</h2>}
      {event.quote && (
        <figure className={lead ? "" : "mt-5 border-l-[3px] border-signal pl-5"}>
          {lead && <figcaption className="mb-3 text-[1rem] text-muted">{event.quote.by}</figcaption>}
          <blockquote className={`font-display italic ${lead ? "text-[1.95rem] leading-[1.16] sm:text-[clamp(2.3rem,min(4vw,6.5vh),4.2rem)] sm:leading-[1.07]" : "text-[1.4rem] leading-snug sm:text-[1.7rem]"}`}>
            &ldquo;{event.quote.text}&rdquo;
          </blockquote>
          {!lead && <figcaption className="mt-1.5 text-[1rem] text-muted">{event.quote.by}</figcaption>}
        </figure>
      )}
      <p className="mt-5 max-w-[36rem] text-[1.08rem] leading-relaxed text-muted sm:text-[1.2rem]">{event.body}</p>
      <p className="mt-4 text-[0.92rem] text-muted">
        <a className="text-link" href={REPORT_URL} target="_blank" rel="noreferrer">City review</a>
        {`. ${event.source}`}
      </p>
    </div>
  );
}
