"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useInViewOnce } from "@/hooks/use-in-view-once";
import { VERDICT, type Claim } from "@/lib/oversight";

const STEP_MS = 850;

function HighlightNumbers({ text }: { text: string }) {
  return text.split(/(\d[\d,]*(?:\.\d+)?%?)/).map((part, i) =>
    i % 2 === 1 ? (
      <span key={i} className="underline decoration-accent decoration-2 underline-offset-4">
        {part}
      </span>
    ) : (
      part
    ),
  );
}

export function ClaimLab({ drafts, planted }: { drafts: Claim[]; planted: Claim[] }) {
  const [set, setSet] = useState<"planted" | "drafts">("planted");
  const claims = set === "planted" ? planted : drafts;
  const [id, setId] = useState(planted[0].id);
  const claim = claims.find((c) => c.id === id) ?? claims[0];
  const [run, setRun] = useState(0);

  const pick = (next: "planted" | "drafts") => {
    setSet(next);
    setId((next === "planted" ? planted : drafts)[0].id);
  };

  return (
    <div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Which sentences to show">
        {(
          [
            ["planted", `Planted errors (${planted.length})`],
            ["drafts", `Real drafts (${drafts.length})`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            aria-pressed={set === key}
            onClick={() => pick(key)}
            className={`rounded-full border px-4 py-2 text-sm transition-colors ${
              set === key ? "border-foreground bg-foreground text-background" : "border-border hover:border-foreground"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <ul key={set} className="max-h-72 overflow-y-auto border-y border-border lg:max-h-[30rem]">
          {claims.map((c) => {
            const active = c.id === claim.id;
            return (
              <li key={c.id} className="border-b border-border last:border-b-0">
                <button
                  type="button"
                  aria-current={active}
                  onClick={() => {
                    setId(c.id);
                    setRun((n) => n + 1);
                  }}
                  className={`w-full px-3 py-3 text-left text-sm leading-snug transition-colors ${
                    active ? "bg-surface text-foreground" : "text-muted hover:text-foreground"
                  }`}
                >
                  {c.kind && <span className="block font-medium">{c.kind}</span>}
                  <span className={c.kind ? "line-clamp-1" : ""}>{c.text}</span>
                </button>
              </li>
            );
          })}
        </ul>
        <CheckRun key={`${claim.id}-${run}`} claim={claim} onReplay={() => setRun((n) => n + 1)} />
      </div>
    </div>
  );
}

function CheckRun({ claim, onReplay }: { claim: Claim; onReplay: () => void }) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInViewOnce(ref);
  const total = claim.steps.length + 1; // every step, then the verdict
  const [shown, setShown] = useState(0);
  const visible = reduced ? total : shown;

  useEffect(() => {
    if (!inView || reduced || shown >= total) return;
    const timer = setTimeout(() => setShown((n) => n + 1), shown === 0 ? 450 : STEP_MS);
    return () => clearTimeout(timer);
  }, [inView, reduced, shown, total]);

  const verdict = VERDICT[claim.verdict];
  const missed = claim.planted && claim.verdict === "pass";

  return (
    <div ref={ref} className="flex min-h-[27rem] flex-col rounded-lg border border-border bg-surface p-6">
      <p className="font-display text-2xl leading-snug">
        <HighlightNumbers text={claim.text} />
      </p>

      <ol className="mt-6 space-y-4">
        {claim.steps.map((step, i) => {
          const color = step.ok === null ? "var(--ask)" : step.ok ? "var(--pass)" : "var(--block)";
          return (
            <motion.li
              key={i}
              initial={false}
              animate={{ opacity: visible > i ? 1 : 0.18, x: visible > i || reduced ? 0 : -6 }}
              transition={{ duration: 0.35 }}
              className="flex gap-3"
            >
              <span aria-hidden className="w-4 shrink-0 font-mono" style={{ color: visible > i ? color : "var(--muted)" }}>
                {visible > i ? (step.ok === null ? "?" : step.ok ? "✓" : "✕") : "·"}
              </span>
              <div className="min-w-0">
                <p className="text-sm font-medium">{step.label}</p>
                <p className="mt-0.5 break-words text-sm leading-relaxed text-muted">
                  {visible > i ? step.detail : "\u00a0"}
                </p>
              </div>
            </motion.li>
          );
        })}
      </ol>

      <div className="mt-auto pt-6" aria-live="polite">
        {visible >= total && (
          <motion.div
            initial={reduced ? false : { opacity: 0, scale: 1.06 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
          >
            <p
              className="inline-block rounded border-2 px-3 py-1 text-sm font-medium"
              style={{ borderColor: missed ? "var(--block)" : verdict.color, color: missed ? "var(--block)" : verdict.color }}
            >
              {missed ? "Got past the checker" : `${verdict.mark} ${verdict.label}`}
            </p>
            {missed && <p className="mt-3 max-w-prose text-sm leading-relaxed">{claim.why_wrong}</p>}
            {!claim.planted && (
              <p className="mt-3 text-sm text-muted">
                {claim.review
                  ? `${claim.review.decision === "approve" ? "Approved" : "Rejected"} by ${claim.review.reviewer}, ${claim.review.date}`
                  : "Waiting for a person to sign off"}
              </p>
            )}
          </motion.div>
        )}
      </div>
      <button
        type="button"
        onClick={onReplay}
        className="mt-4 self-start text-sm text-muted underline decoration-border underline-offset-4 hover:text-accent"
      >
        Run the check again
      </button>
    </div>
  );
}
