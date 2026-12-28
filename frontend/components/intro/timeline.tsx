"use client";

import { useEffect, useRef } from "react";
import { clockText, EVENTS, MIDNIGHT, NIGHT, shortDuration, TRACKS, type NightEvent } from "@/lib/night";
import { useTween } from "@/lib/use-tween";

const share = (minutes: number) => (100 * (minutes - NIGHT.from)) / (NIGHT.to - NIGHT.from);
const at = (minutes: number) => `${share(minutes)}%`;
const HOURS = Array.from({ length: 10 }, (_, i) => NIGHT.from + i * 60);
const LANE = {
  her: "h-[4rem] md:h-[clamp(4.4rem,10.5vh,7.5rem)]",
  roommate: "h-7 md:h-[clamp(2.1rem,4.5vh,3.3rem)]",
  police: "h-7 md:h-[clamp(2.1rem,4.5vh,3.3rem)]",
  cell: "h-6 md:h-[clamp(1.75rem,3.4vh,2.4rem)]",
};
const CALLS = EVENTS.filter((e) => e.track === "her");

export type Lens = "all" | "told" | "loose" | "flag" | "pair";

/** A call is a stem with a round head. A police visit is a block. A rough time is an outline. */
function Mark({ e, active, dim }: { e: NightEvent; active: boolean; dim: boolean }) {
  const police = e.track === "police";
  const color = active ? "var(--signal)" : dim ? "var(--faint)" : "var(--foreground)";
  const fill = e.roughly ? "var(--background)" : color;
  return (
    <span aria-hidden className="absolute inset-x-0 bottom-0 top-0 flex items-end justify-center gap-[3px]">
      {Array.from({ length: e.calls ?? 1 }, (_, i) => (
        <span key={i} className="flex h-full flex-col items-center justify-end">
          <span
            className={`shrink-0 border-2 transition-all duration-300 ${police ? "h-[14px] w-[14px] md:h-[18px] md:w-[18px]" : "h-[10px] w-[10px] rounded-full md:h-[13px] md:w-[13px]"}`}
            style={{ borderColor: color, background: fill, boxShadow: active ? "0 0 0 4px color-mix(in oklab, var(--signal) 28%, transparent)" : "none" }}
          />
          <span className={`w-[3px] transition-colors duration-300 ${police ? "h-1.5" : e.track === "roommate" ? "h-2.5" : "h-[34%]"}`} style={{ background: color }} />
        </span>
      ))}
    </span>
  );
}

/**
 * The night to scale. It draws only the events it is given, so nothing the reader hasn't
 * reached can appear. A track is named once it has something on it.
 */
export function Timeline({
  shown,
  active = null,
  now,
  lens = "all",
  onSelect,
  onScrub,
}: {
  shown: NightEvent[];
  active?: string | null;
  now: number | null;
  lens?: Lens;
  onSelect?: (id: string) => void;
  /** Called with a time while the reader drags along the hours. */
  onScrub?: (minutes: number) => void;
}) {
  const cursor = useTween(now ?? NIGHT.from, 650);
  const has = (id: string) => shown.some((e) => e.id === id);
  const pair = lens === "pair";
  const dim = (e: NightEvent) => (lens === "told" && e.id !== "visit-3") || lens === "loose" || (lens === "flag" && e.id !== "call-1" && e.id !== "call-2");
  const holding = useRef(false);
  const scrub = (e: React.PointerEvent<HTMLElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    onScrub?.(NIGHT.from + Math.max(0, Math.min(1, (e.clientX - b.left) / b.width)) * (NIGHT.to - NIGHT.from));
  };
  const chips = useRef<HTMLOListElement>(null);

  useEffect(() => {
    // Keeps the current chip in view on small screens by moving only the strip, never the page.
    const list = chips.current;
    const item = list?.querySelector<HTMLElement>("[aria-current=step]");
    if (list && item) list.scrollLeft = item.offsetLeft - list.clientWidth / 2 + item.clientWidth / 2;
  }, [active, shown.length]);

  const place = (e: NightEvent) => {
    const label = `${e.roughly ? `${e.roughly} ` : ""}${clockText(e.clock).join(" ")}: ${e.type}`;
    const inside = <Mark e={e} active={e.id === active} dim={dim(e)} />;
    const style = { left: `calc(${at(e.at)} - 14px)` };
    const box = "absolute bottom-0 top-0 w-7";
    return onSelect ? (
      <button key={e.id} type="button" data-event={e.id} aria-label={label} aria-current={e.id === active ? "step" : undefined} title={label} onClick={() => onSelect(e.id)} className={`timeline-mark ${box}`} style={style}>
        {inside}
      </button>
    ) : (
      <span key={e.id} data-event={e.id} className={box} style={style}>{inside}</span>
    );
  };

  return (
    <div data-timeline className="relative">
      <div className={`relative ${onSelect ? "" : "pointer-events-none"}`} role="group" aria-label="Timeline of the night">
        {TRACKS.map((t) => {
          const events = shown.filter((e) => e.track === t.key && (!pair || e.id === "call-1" || e.id === "call-2"));
          const named = events.length > 0 && !pair;
          return (
            <div key={t.key} className={`md:grid md:grid-cols-[9.5rem_1fr] ${events.length ? "" : "max-md:hidden"}`}>
              <p className={`relative z-10 w-fit self-end bg-background pb-0.5 pr-1.5 text-[0.85rem] leading-tight max-md:pt-1 md:text-[0.95rem] text-muted`}>{named ? t.name : "\u00a0"}</p>
              <div className={`relative ${LANE[t.key]} border-b ${pair ? "border-transparent" : "border-border"}`}>
                {t.key === "her" &&
                  CALLS.slice(1).map((e, i) => {
                    const from = CALLS[i];
                    if (!has(e.id) || lens === "loose" || lens === "told" || (pair && i > 0)) return null;
                    const latest = !CALLS.slice(i + 2).some((later) => has(later.id));
                    const strong = pair || latest || e.at - from.at > 120;
                    return (
                      <span key={e.id} className="absolute top-[1.35rem] h-2 border-x border-t border-signal" style={{ left: at(from.at), width: `${share(e.at) - share(from.at)}%`, opacity: strong ? 1 : 0.5 }}>
                        {strong && lens !== "flag" && <span className="absolute bottom-full left-1/2 -translate-x-1/2 whitespace-nowrap font-mono text-[0.88rem] text-signal">{shortDuration(e.at - from.at)}</span>}
                      </span>
                    );
                  })}
                {events.map((e) =>
                  e.track === "cell" ? (
                    <button key={e.id} type="button" disabled={!onSelect} data-event={e.id} aria-label={`11:30 p.m. to 3:41 a.m.: ${e.type}`} aria-current={e.id === active ? "step" : undefined} onClick={() => onSelect?.(e.id)} className="timeline-mark absolute bottom-0 top-0" style={{ left: at(e.at), width: `${share(e.until!) - share(e.at)}%` }}>
                      <span aria-hidden className="absolute inset-x-0 bottom-1.5 h-3 border-2 transition-colors duration-300" style={{ borderColor: e.id === active ? "var(--signal)" : "var(--faint)", background: e.id === active ? "color-mix(in oklab, var(--signal) 45%, var(--background))" : "color-mix(in oklab, var(--faint) 45%, var(--background))" }} />
                    </button>
                  ) : (
                    place(e)
                  ),
                )}
              </div>
            </div>
          );
        })}

        {!pair && (
          <div className="pointer-events-none absolute inset-y-0 left-0 right-0 md:left-[9.5rem]">
            {now !== null && <span className="absolute bottom-0 top-[2.6rem] w-px bg-foreground/60 md:top-[1.4rem]" style={{ left: at(cursor) }} />}
            {lens === "flag" && (
              <span className="absolute inset-y-0 border-l-2 border-dashed border-foreground" style={{ left: at(eventById("call-2").at) }}>
                <span className="absolute left-2 top-0 whitespace-nowrap bg-background px-1.5 text-[0.95rem]">Two calls from one address</span>
              </span>
            )}
            {/* What the last officers were sent came before the end, so the end isn't part of that view. */}
            {has("end") && lens !== "told" &&
              (onSelect ? (
                <button type="button" data-event="end" aria-label="About 4:55 a.m.: The last entry" title="About 4:55 a.m.: The last entry" aria-current={active === "end" ? "step" : undefined} onClick={() => onSelect("end")} className="timeline-mark pointer-events-auto absolute inset-y-0 w-7" style={{ left: `calc(${at(eventById("end").at)} - 14px)` }}>
                  <span aria-hidden className="absolute inset-y-0 left-1/2 w-[3px] -translate-x-1/2 bg-foreground" />
                </button>
              ) : (
                <span data-event="end" className="absolute inset-y-0 w-[3px] bg-foreground" style={{ left: at(eventById("end").at), opacity: lens === "loose" ? 0.35 : 1 }} />
              ))}
          </div>
        )}
      </div>

      <div aria-hidden className={`md:grid md:grid-cols-[9.5rem_1fr] ${pair ? "invisible" : ""}`}>
        <span />
        <div data-hours className={`relative font-mono text-[0.88rem] text-muted ${onScrub ? "h-11 cursor-ew-resize select-none" : "h-8"}`} style={onScrub ? { touchAction: "pan-y" } : undefined}
          onPointerDown={onScrub ? (e) => { holding.current = true; e.currentTarget.setPointerCapture(e.pointerId); scrub(e); } : undefined}
          onPointerMove={onScrub ? (e) => { if (holding.current) scrub(e); } : undefined}
          onPointerUp={() => { holding.current = false; }}
          onPointerCancel={() => { holding.current = false; }}>
          {onScrub && (
            <span className="absolute -top-[9px] z-10 -translate-x-1/2" style={{ left: at(cursor) }}>
              <span className="flex h-[18px] w-7 items-center justify-center rounded-full bg-foreground text-[0.8rem] leading-none text-background">↔</span>
              {!shown.length && <span className="absolute -top-12 left-2 whitespace-nowrap bg-background pr-2 font-sans text-[0.98rem] text-foreground">Drag through the night, or step through it</span>}
            </span>
          )}
          {HOURS.map((h, i) => (
            <span key={h} className={`absolute top-0 h-2 border-l ${h === MIDNIGHT ? "border-foreground" : "border-faint"}`} style={{ left: at(h) }}>
              <span className={`absolute left-0 top-2 whitespace-nowrap ${i % 2 ? "hidden md:inline" : ""} ${h === MIDNIGHT ? "text-foreground" : ""}`}>
                {h === MIDNIGHT ? "midnight" : clockText(h)[0].replace(":00", "")}
                {i === 0 ? " p.m." : ""}
              </span>
            </span>
          ))}
        </div>
      </div>

      {/* On a phone, marks a few minutes apart sit too close to tap. This strip gives each one its own button. */}
      {onSelect && shown.length > 0 && (
        <div className="lg:hidden">
          <p className="sr-only" id="moments">Every moment so far, evenly spaced</p>
          <ol ref={chips} aria-labelledby="moments" className="relative -mx-5 mt-1 flex gap-1.5 overflow-x-auto px-5 pb-1.5 pt-1 sm:-mx-10 sm:px-10">
            {shown.map((e) => (
              <li key={e.id}>
                <button type="button" aria-label={`${clockText(e.clock).join(" ")}: ${e.type}`} aria-current={e.id === active ? "step" : undefined} onClick={() => onSelect(e.id)} className={`flex h-11 min-w-14 items-center justify-center whitespace-nowrap border px-2.5 font-mono text-[0.85rem] ${e.id === active ? "border-signal text-signal" : "border-border text-muted"}`}>
                  {e.track === "police" ? "■ " : e.track === "cell" ? "▬ " : ""}
                  {clockText(e.clock)[0]}
                </button>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
const eventById = (id: string) => EVENTS.find((e) => e.id === id)!;
