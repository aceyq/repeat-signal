"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useChartWidth } from "@/hooks/use-chart-width";
import { CITIES, CITY_COLOR, CITY_NAME, KINDS, KIND_LABEL, pct, repeatOf, times } from "@/lib/findings";
import type { City } from "@/lib/types";
import { Choice, Figure } from "./figure";

const ROW = 54;
const TOP = 30;

export function RepeatChart() {
  const { ref, width } = useChartWidth<HTMLDivElement>();
  const reduced = useReducedMotion();
  const [city, setCity] = useState<City>("chicago");
  const [window, setWindow] = useState(7);
  const rows = KINDS.map((kind) => ({ kind, ...repeatOf(city, kind, window) }));
  const max = Math.max(...rows.map((r) => Math.max(r.observed, r.expected)));
  const step = max > 0.4 ? 0.2 : 0.1;
  const domain = Math.ceil((max * 1.02) / step) * step;
  const left = width < 520 ? 84 : 116;
  const right = 48;
  const x = (v: number) => left + (v / domain) * Math.max(width - left - right, 0);
  const height = TOP + KINDS.length * ROW;
  const ticks = Array.from({ length: Math.round(domain / step) + 1 }, (_, i) => i * step);
  const best = rows[0];
  const theft = rows[rows.length - 1];
  const move = { duration: reduced ? 0 : 0.5, ease: "easeOut" as const };

  return (
    <Figure
      id="fig-repeat"
      title={`Within ${window} days, burglary in ${CITY_NAME[city]} repeats at ${times(best.ratio, 2)} the rate chance would produce. Theft is at ${times(theft.ratio, 2)}`}
      lead="How often an incident is followed by another of the same kind at the same place. The hollow circle is the shuffled rate; the filled one is what happened. The gap between them is the signal."
      controls={
        <>
          <Choice label="Within" value={window} onChange={setWindow} options={[7, 14, 30, 90].map((d) => ({ value: d, label: `${d} days` }))} />
          <Choice label="City" value={city} onChange={setCity} options={CITIES.map((c) => ({ value: c, label: CITY_NAME[c], color: CITY_COLOR[c] }))} />
        </>
      }
      note="A longer window raises every repeat rate and shrinks every gap. By 90 days most thefts have been followed by another one anyway, so the number looks more alarming while telling you less."
      table={{
        head: ["Kind", "Happened", "Shuffled", "Ratio", "95% interval"],
        rows: rows.map((r) => [KIND_LABEL[r.kind], pct(r.observed, 1), pct(r.expected, 1), times(r.ratio, 2), `${r.ratio_low.toFixed(2)} to ${r.ratio_high.toFixed(2)}`]),
      }}
    >
      <div ref={ref} style={{ height }}>
        {width > 0 && (
          <svg width={width} height={height} role="img" aria-label={rows.map((r) => `${KIND_LABEL[r.kind]}: ${pct(r.observed, 1)} happened, ${pct(r.expected, 1)} shuffled`).join(". ")}>
            {ticks.map((t) => (
              <g key={t}>
                <line x1={x(t)} x2={x(t)} y1={TOP - 8} y2={height} stroke="var(--border)" />
                <text x={x(t)} y={12} textAnchor="middle" fontSize={12} fill="var(--muted)">{pct(t)}</text>
              </g>
            ))}
            {rows.map((r, i) => {
              const cy = TOP + i * ROW + ROW / 2;
              return (
                <g key={r.kind}>
                  <text x={0} y={cy + 4} fontSize={width < 520 ? 13 : 14} fill="var(--foreground)">{KIND_LABEL[r.kind]}</text>
                  <motion.line initial={false} animate={{ x1: x(r.expected), x2: x(r.observed) }} transition={move} y1={cy} y2={cy} stroke={CITY_COLOR[city]} strokeWidth={4} />
                  <motion.circle initial={false} animate={{ cx: x(r.expected) }} transition={move} cy={cy} r={6} fill="var(--background)" stroke="var(--muted)" strokeWidth={2} />
                  <motion.circle initial={false} animate={{ cx: x(r.observed) }} transition={move} cy={cy} r={6} fill={CITY_COLOR[city]} />
                  <text x={width} y={cy + 4} textAnchor="end" fontSize={13} fill="var(--foreground)" className="tabular-nums">{times(r.ratio, 2)}</text>
                </g>
              );
            })}
          </svg>
        )}
      </div>
    </Figure>
  );
}
