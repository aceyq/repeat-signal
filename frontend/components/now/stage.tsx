"use client";

import { useEffect, useRef, type ReactNode } from "react";

export const big = "text-balance font-display text-[1.85rem] leading-[1.12] sm:text-[clamp(2.1rem,3.5vw,3.5rem)] sm:leading-[1.06]";
export const text = "max-w-[40rem] text-[1.08rem] leading-relaxed text-muted sm:text-[1.18rem]";
export const small = "text-[0.95rem] leading-snug text-muted";

/** Goes to the next chapter, without a smooth scroll for readers who asked for less motion. */
export function goTo(id: string) {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.getElementById(id)?.scrollIntoView({ behavior: calm ? "instant" : "smooth" });
}

/**
 * One chapter, one screen. The reader moves through its steps with the button at the bottom or
 * the arrow keys. Only the current step is in the page.
 */
export function Stage({
  id,
  title,
  step,
  steps,
  onStep,
  next,
  then,
  aside,
  children,
}: {
  id: string;
  title: string;
  step: number;
  steps: number;
  onStep: (step: number) => void;
  /** What the main button says on this step. */
  next: string;
  /** The chapter that follows. */
  then: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  const last = step >= steps - 1;
  const forward = () => (last ? goTo(then) : onStep(step + 1));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key !== "ArrowRight" && e.key !== "ArrowLeft") || e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
      const box = ref.current?.getBoundingClientRect();
      const middle = window.innerHeight / 2;
      if (!box || box.top > middle || box.bottom < middle) return;
      if (e.key === "ArrowRight" && step < steps - 1) onStep(step + 1);
      else if (e.key === "ArrowLeft" && step > 0) onStep(step - 1);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step, steps, onStep]);

  return (
    <section id={id} ref={ref} aria-labelledby={`${id}-title`} data-step={step} className="border-t border-border">
      <div className="mx-auto grid min-h-[100svh] w-full max-w-[100rem] grid-cols-[minmax(0,1fr)] grid-rows-[auto_1fr_auto] px-5 pt-14 sm:px-10">
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-2 py-4">
          <h2 id={`${id}-title`} className="text-[1.05rem] text-signal sm:text-xl">{title}</h2>
          {steps > 1 && (
            <span className="flex items-center gap-1" role="img" aria-label={`Step ${step + 1} of ${steps}`}>
              {Array.from({ length: steps }, (_, i) => (
                <span key={i} aria-hidden className="h-1 w-3 transition-colors sm:w-5" style={{ background: i === step ? "var(--signal)" : i < step ? "var(--muted)" : "var(--border)" }} />
              ))}
            </span>
          )}
        </div>
        <div aria-live="polite" className="flex min-w-0 flex-col justify-center py-4">{children}</div>
        <div className="sticky bottom-0 z-20 -mx-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border bg-background px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 sm:-mx-10 sm:px-10">
          <button type="button" data-action="step" className="btn btn-main" onClick={forward}>{next}</button>
          {step > 0 && <button type="button" className="text-link min-h-11 text-muted" onClick={() => onStep(step - 1)}>Back</button>}
          {aside}
        </div>
      </div>
    </section>
  );
}

export function Source({ url, children }: { url: string; children: ReactNode }) {
  return (
    <a className="text-link" href={url} target="_blank" rel="noreferrer">{children}</a>
  );
}
