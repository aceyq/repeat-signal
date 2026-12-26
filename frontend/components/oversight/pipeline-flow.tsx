"use client";

import { useRef } from "react";
import { useReducedMotion } from "framer-motion";
import { useInViewOnce } from "@/hooks/use-in-view-once";
import { AnimatedNumber } from "@/components/ui/animated-number";

const LANES = [
  { color: "var(--accent-chicago)", y: 30 },
  { color: "var(--accent-nyc)", y: 80 },
  { color: "var(--accent-sf)", y: 130 },
];
const GATES = [125, 375, 625, 875];
const DOTS_PER_LANE = 9;
const TRIP_SECONDS = 9;

/** Three city streams merge into one shared path. One unrecognized record stops at gate 2. */
export function PipelineFlow({ records, rows }: { records: number; rows: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInViewOnce(ref);
  const reduced = useReducedMotion();
  const moving = inView && !reduced;

  const steps = [
    { title: "Download", body: "Three city databases, three formats.", value: records, unit: "records" },
    { title: "Standardize", body: "One shared category list. An unknown label stops the run.", value: 21, unit: "categories" },
    { title: "Place", body: "Records are matched to a neighborhood wherever they have a usable location.", value: 380, unit: "neighborhoods" },
    { title: "Summarize", body: "Counted by month, so no single report is shown.", value: rows, unit: "monthly rows" },
  ];

  return (
    <div ref={ref}>
      <svg viewBox="0 0 1000 160" className="w-full" role="img" aria-label="Records from three cities flow through four steps. One unrecognized record is stopped at the second step.">
        {LANES.map((lane) => (
          <path
            key={lane.y}
            d={`M0 ${lane.y} H 180 C 250 ${lane.y}, 260 80, 330 80 H 1000`}
            fill="none"
            stroke={lane.color}
            strokeOpacity={0.35}
            strokeWidth={1.5}
          />
        ))}
        {GATES.map((x) => (
          <line key={x} x1={x} x2={x} y1={10} y2={150} stroke="var(--border)" strokeWidth={2} />
        ))}
        {moving &&
          LANES.flatMap((lane) =>
            Array.from({ length: DOTS_PER_LANE }, (_, i) => (
              <circle key={`${lane.y}-${i}`} r={5} fill={lane.color} opacity={0}>
                <animateMotion
                  dur={`${TRIP_SECONDS}s`}
                  begin={`${(i * TRIP_SECONDS) / DOTS_PER_LANE + lane.y / 200}s`}
                  repeatCount="indefinite"
                  path={`M0 ${lane.y} H 180 C 250 ${lane.y}, 260 80, 330 80 H 1000`}
                />
                <set attributeName="opacity" to="1" begin={`${(i * TRIP_SECONDS) / DOTS_PER_LANE + lane.y / 200}s`} />
              </circle>
            )),
          )}
        {/* The record that doesn't get through. */}
        <g>
          <circle r={9} fill="var(--block)" cx={moving ? undefined : 362} cy={moving ? undefined : 130}>
            {moving && (
              <animateMotion dur="7s" repeatCount="indefinite" keyPoints="0;1;1" keyTimes="0;0.55;1" calcMode="linear" path="M0 148 H 362" />
            )}
          </circle>
        </g>
      </svg>

      <ol className="mt-4 grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((step) => (
          <li key={step.title} className="border-t border-border pt-4">
            <h3 className="font-medium">{step.title}</h3>
            <p className="mt-2 font-display text-3xl tabular-nums">
              <AnimatedNumber value={step.value} />
            </p>
            <p className="text-sm text-muted">{step.unit}</p>
            <p className="mt-3 text-sm leading-relaxed text-muted">{step.body}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
