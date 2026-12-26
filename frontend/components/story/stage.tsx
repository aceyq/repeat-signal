"use client";

import { useCallback, useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";

export const prefersStill = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export interface StageState {
  step: number;
  /** Move to a step. One past the last step leaves the stage. */
  go: (step: number) => void;
}

/**
 * A pinned scene with a few steps. The step always comes from the scroll position, so
 * scrolling, the buttons, and the left and right arrow keys all move the same thing and can
 * be undone. Nothing takes over the scroll wheel.
 */
export function Stage({
  id,
  label,
  steps,
  pace = 70,
  scene: Scene,
}: {
  id: string;
  label: string;
  steps: number;
  /** Scroll distance per step, in % of the screen height. */
  pace?: number;
  scene: ComponentType<StageState>;
}) {
  const ref = useRef<HTMLElement>(null);
  const [step, setStep] = useState(0);

  const go = useCallback(
    (to: number) => {
      const el = ref.current;
      if (!el) return;
      const top = el.getBoundingClientRect().top + window.scrollY;
      const travel = el.offsetHeight - window.innerHeight;
      const y = to >= steps ? top + el.offsetHeight : top + (travel * Math.max(0, to)) / Math.max(1, steps - 1);
      window.scrollTo({ top: y, behavior: prefersStill() ? "instant" : "smooth" });
    },
    [steps],
  );

  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      const el = ref.current;
      if (!el) return;
      const travel = el.offsetHeight - window.innerHeight;
      const done = travel > 0 ? -el.getBoundingClientRect().top / travel : 0;
      setStep(Math.round(Math.min(1, Math.max(0, done)) * (steps - 1)));
    };
    const onScroll = () => (frame ||= requestAnimationFrame(read));
    read();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [steps]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key !== "ArrowRight" && e.key !== "ArrowLeft") || e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
      const box = ref.current?.getBoundingClientRect();
      const middle = window.innerHeight / 2;
      if (!box || box.top > middle || box.bottom < middle) return;
      e.preventDefault();
      go(step + (e.key === "ArrowRight" ? 1 : -1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, step]);

  return (
    <section id={id} ref={ref} aria-label={label} className="stage relative" style={{ height: `calc(100svh + ${(steps - 1) * pace}svh)` }}>
      <div className="stage-pin sticky top-0 h-[100svh] overflow-hidden"><Scene step={step} go={go} /></div>
    </section>
  );
}

/** One step's text. Every step stays in the page, so a screen reader can read straight through. */
export function Beat({ on, className = "", children }: { on: boolean; className?: string; children: ReactNode }) {
  return (
    <div className={`beat ${className}`} data-on={on}>
      {children}
    </div>
  );
}

export function StageControls({
  step,
  steps,
  go,
  labels = {},
  skip,
}: StageState & { steps: number; labels?: Record<number, string>; skip?: { href: string; label: string } }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3 sm:gap-x-5">
      <button type="button" className="btn btn-main" onClick={() => go(step + 1)}>
        {labels[step] ?? "Next"}
        <span aria-hidden>→</span>
      </button>
      {step > 0 && (
        <button type="button" className="text-link min-h-11 text-[0.95rem] text-muted" onClick={() => go(step - 1)}>
          Back
        </button>
      )}
      <span className="hidden items-end gap-1.5 text-muted sm:flex" role="img" aria-label={`Step ${step + 1} of ${steps}`}>
        {Array.from({ length: steps }, (_, i) => (
          <span key={i} aria-hidden className="w-[3px] transition-all duration-300" style={{ height: i === step ? 18 : 10, background: i <= step ? "var(--foreground)" : "var(--faint)" }} />
        ))}
      </span>
      {skip && (
        <a href={skip.href} className="text-link flex min-h-11 items-center text-[0.95rem] text-muted">
          {skip.label}
        </a>
      )}
    </div>
  );
}
