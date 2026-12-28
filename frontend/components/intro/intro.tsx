"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { FieldScenes } from "@/components/intro/field-scenes";
import { Story, TimePanel } from "@/components/intro/moment";
import { CompareScene, ReviewScene, StartScene } from "@/components/intro/night-scenes";
import { Timeline } from "@/components/intro/timeline";
import { intro, RANGE, sceneIndex, SCENES, useIntro, type Part } from "@/lib/intro";
import { clockText, eventById, EVENTS } from "@/lib/night";

const REVIEW = sceneIndex("review");
const ACCOUNT = sceneIndex("account");

export function Intro({ part, then }: { part: Part; then: string }) {
  const { scene, reached } = useIntro(part);
  const { id, action } = SCENES[scene];
  const [low, high] = RANGE[part];
  const ref = useRef<HTMLElement>(null);
  const event = EVENTS.find((e) => e.id === id) ?? null;
  const review = id === "review";
  const night = part === "night";
  const shown = EVENTS.filter((_, i) => i + 1 <= reached);
  const away = night && reached > scene && scene > 0 && reached < SCENES.length;
  const lead = Math.min(reached, REVIEW);
  const peers = SCENES.map((s, i) => ({ ...s, i })).filter((s) => s.part === part);

  // If the page has been scrolled down inside the introduction, a new scene starts at its top.
  useEffect(() => {
    const el = ref.current;
    if (!el || scene === 0) return;
    const top = el.getBoundingClientRect().top;
    if (top < -8 && top > -el.offsetHeight) window.scrollTo({ top: top + window.scrollY, behavior: "instant" });
  }, [scene]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key !== "ArrowRight" && e.key !== "ArrowLeft") || e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
      const box = ref.current?.getBoundingClientRect();
      const middle = window.innerHeight / 2;
      if (!box || box.top > middle || box.bottom < middle) return;
      e.preventDefault();
      if (e.key === "ArrowRight") intro.next(part);
      else intro.back(part);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [part]);

  const last = scene === high;
  const leave = () => document.getElementById(then)?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });

  return (
    <section id={night ? "the-night" : "the-record"} ref={ref} aria-label="Introduction" data-scene={id} className="intro mx-auto grid min-h-[100svh] grid-cols-[minmax(0,1fr)] max-w-[100rem] grid-rows-[auto_1fr_auto_auto] px-5 pt-14 sm:px-10">
      {/* Where the reader is */}
      <div data-region="context" className="relative flex items-center justify-between gap-6 py-2 text-[0.98rem] text-muted sm:py-3">
        <p className="flex items-center gap-3">
          <span className="flex items-center gap-1" role="img" aria-label={`Step ${peers.findIndex((p) => p.i === scene) + 1} of ${peers.length}`}>
            {peers.map((p) => <span key={p.i} aria-hidden className="h-1 w-2.5 transition-colors sm:w-4" style={{ background: p.i === scene ? "var(--signal)" : p.i <= reached ? "var(--muted)" : "var(--border)" }} />)}
          </span>
        </p>
        <a href={`#${then}`} className="text-link shrink-0 py-1.5">Skip<span className="max-sm:sr-only">{night ? " the account" : " to the investigation"}</span></a>
      </div>

      {/* One scene, and only one, is ever in the page. */}
      <div data-region="scene" aria-live="polite" className="flex min-h-0 flex-col justify-center py-3 sm:py-[clamp(0.25rem,1.6vh,1.5rem)]">
        <div key={id === "record" ? "account" : part === "record" && scene > ACCOUNT ? "field" : id} data-primary-scene className={`scene-in flex flex-col justify-center ${part === "record" && scene > ACCOUNT + 1 ? "flex-1" : ""}`}>
          {id === "start" && <StartScene />}
          {event && (
            <div className="grid gap-x-14 gap-y-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
              <TimePanel event={event} last={event.id === "end"} />
              <Story key={event.id} event={event} />
            </div>
          )}
          {review && <ReviewScene />}
          {(id === "account" || id === "record") && <CompareScene filed={id === "record"} show={(f) => intro.go(part, ACCOUNT + (f ? 1 : 0))} />}
          {part === "record" && scene > ACCOUNT + 1 && <FieldScenes id={id} />}
        </div>
      </div>

      <div data-region="timeline" className={night ? "pt-2" : ""}>
        {night && (
          <Timeline
            shown={shown}
            active={event?.id ?? null}
            now={event ? (event.until ?? event.at) : null}
            onSelect={(e) => intro.go(part, sceneIndex(e))}
            // Dragging moves through the night, but it stops before the last entry. The reader has to choose that one.
            onScrub={(minutes) => {
              const open = EVENTS.filter((e) => e.id !== "end" || reached >= sceneIndex("end"));
              const to = open.filter((e) => (e.until ?? e.at) <= minutes).at(-1);
              intro.go(part, to ? sceneIndex(to.id) : 0);
            }}
          />
        )}
      </div>

      <div data-region="controls" className="sticky bottom-0 z-20 -mx-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border bg-background px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 sm:-mx-10 sm:px-10">
        <button type="button" data-action="next" className="btn btn-main" onClick={last ? leave : () => intro.next(part)}>
          {action}
        </button>
        {scene > low && <button type="button" data-action="back" className="text-link min-h-11 text-muted" onClick={() => intro.back(part)}>Back</button>}
        {away && (
          <button type="button" data-action="return" className="text-link min-h-11 text-muted" onClick={() => intro.go(part, lead)}>
            {lead === REVIEW ? "Return to the whole night" : `Return to ${clockText(eventById(SCENES[lead].id).clock).join(" ")}`}
          </button>
        )}
        {last && <button type="button" data-action="replay" className="text-link min-h-11 text-muted" onClick={() => intro.replay(part)}>{night ? "Start the night again" : "Start again"}</button>}
        {last && !night && <Link href="/summary" className="text-link flex min-h-11 items-center text-muted">One-minute version</Link>}
      </div>

      {night && (
        <noscript>
          <PlainAccount />
        </noscript>
      )}
    </section>
  );
}

/** What a reader without JavaScript gets: the same account as ordinary text. */
function PlainAccount() {
  return (
    <div className="max-w-3xl space-y-6 pb-16">
      <style>{`.intro [data-region=timeline],.intro [data-region=controls]{display:none}`}</style>
      {EVENTS.map((e) => (
        <div key={e.id}>
          <p className="text-muted">{`${e.roughly ? `${e.roughly} ` : ""}${clockText(e.clock).join(" ")} ${e.type}.`}</p>
          {e.headline && <p className="font-display text-2xl">{e.headline}</p>}
          {e.quote && <p className="font-display text-2xl italic">&ldquo;{e.quote.text}&rdquo;</p>}
          <p>{e.body}</p>
        </div>
      ))}
      <p>The rest of this page needs JavaScript. <a href="/evidence">Published evidence</a> and <a href="/study">the study</a> can be read without it.</p>
    </div>
  );
}
