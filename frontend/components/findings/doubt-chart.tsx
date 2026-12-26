"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useChartWidth } from "@/hooks/use-chart-width";
import { CITIES, CITY_COLOR, CITY_NAME, findings, KINDS, KIND_LABEL, times, type Kind } from "@/lib/findings";
import { Choice, Figure } from "./figure";

const ROW = 62;
const TOP = 26;

export function DoubtChart() {
  const { ref, width } = useChartWidth<HTMLDivElement>();
  const reduced = useReducedMotion();
  const [kind, setKind] = useState<Kind>("burglary");
  const [key, setKey] = useState("main");
  const { variants, rows } = findings.robustness;
  const current = variants.find((v) => v.key === key)!;
  const shown = CITIES.map((c) => rows.find((r) => r.city === c && r.kind === kind && r.key === key)!);
  const base = CITIES.map((c) => rows.find((r) => r.city === c && r.kind === kind && r.key === "main")!);
  const holds = shown.every((r) => r.ratio_low > 1);
  const some = shown.some((r) => r.ratio_low > 1);
  const left = width < 420 ? 0 : 108;
  const x = (v: number) => left + 8 + ((v - 0.5) / 2.5) * Math.max(width - left - 60, 0);
  const height = TOP + ROW * 3;

  return (
    <Figure
      id="fig-doubt"
      title={
        key === "main"
          ? "Change one assumption at a time and see whether the signal survives"
          : `${current.title}: ${kind === "vehicle_theft" ? "vehicle theft" : kind} ${holds ? "still beats chance in all three cities" : some ? "no longer clearly beats chance everywhere" : "is no longer clearly above chance"}`
      }
      lead={current.what}
      controls={<Choice label="Kind" value={kind} onChange={setKind} options={KINDS.map((k) => ({ value: k, label: KIND_LABEL[k] }))} />}
      note="Dots show repeats within a week against chance. Bars are 95% intervals, found by resampling whole places. The faint marks show the main result for comparison."
      table={{
        head: ["Assumption", ...CITIES.map((c) => CITY_NAME[c])],
        rows: variants.map((v) => [v.title, ...CITIES.map((c) => { const r = rows.find((q) => q.city === c && q.kind === kind && q.key === v.key)!; return `${times(r.ratio, 2)} (${r.ratio_low.toFixed(2)}–${r.ratio_high.toFixed(2)})`; })]),
      }}
    >
      <div className="grid gap-8 lg:grid-cols-[16rem_1fr]">
        <div role="group" aria-label="Assumption to change" className="border-t border-border text-sm">
          {variants.map((v) => (
            <button
              key={v.key}
              type="button"
              aria-pressed={v.key === key}
              onClick={() => setKey(v.key)}
              className={`block w-full border-b border-border py-2.5 text-left transition-colors ${v.key === key ? "font-medium text-foreground" : "text-muted hover:text-foreground"}`}
            >
              {v.title}
            </button>
          ))}
        </div>
        <div ref={ref} style={{ height }} aria-live="polite">
          {width > 0 && (
            <svg width={width} height={height} role="img" aria-label={shown.map((r) => `${CITY_NAME[r.city]} ${times(r.ratio, 2)}, interval ${r.ratio_low.toFixed(2)} to ${r.ratio_high.toFixed(2)}`).join(". ")}>
              {[1, 1.5, 2, 2.5, 3].map((v) => (
                <g key={v}>
                  <line x1={x(v)} x2={x(v)} y1={TOP - 6} y2={height} stroke={v === 1 ? "var(--foreground)" : "var(--border)"} />
                  <text x={x(v)} y={12} textAnchor="middle" fontSize={12} fill={v === 1 ? "var(--foreground)" : "var(--muted)"}>{v === 1 ? "chance" : `${v}×`}</text>
                </g>
              ))}
              {shown.map((r, i) => {
                const cy = TOP + i * ROW + (width < 420 ? 42 : ROW / 2);
                const t = { duration: reduced ? 0 : 0.45, ease: "easeOut" as const };
                return (
                  <g key={r.city}>
                    <text x={0} y={width < 420 ? cy - 18 : cy + 4} fontSize={14} fill="var(--foreground)" stroke="var(--background)" strokeWidth={4} paintOrder="stroke">{CITY_NAME[r.city]}</text>
                    <circle cx={x(base[i].ratio)} cy={cy} r={6} fill="none" stroke={CITY_COLOR[r.city]} strokeOpacity={0.45} />
                    <motion.line initial={false} animate={{ x1: x(r.ratio_low), x2: x(r.ratio_high) }} transition={t} y1={cy} y2={cy} stroke={CITY_COLOR[r.city]} strokeWidth={3} />
                    <motion.circle initial={false} animate={{ cx: x(r.ratio) }} transition={t} cy={cy} r={6} fill={CITY_COLOR[r.city]} />
                    <text x={width} y={cy + 4} textAnchor="end" fontSize={13} fill="var(--foreground)" className="tabular-nums">{times(r.ratio, 2)}</text>
                  </g>
                );
              })}
            </svg>
          )}
        </div>
      </div>
    </Figure>
  );
}
