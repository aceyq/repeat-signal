"use client";

import { useState } from "react";
import { useChartWidth } from "@/hooks/use-chart-width";
import { CITIES, CITY_COLOR, CITY_NAME, findings, pct } from "@/lib/findings";
import type { City } from "@/lib/types";
import { Choice, Figure } from "./figure";

const HEIGHT = 340;
const M = { top: 12, right: 12, bottom: 44, left: 44 };

/** Drag to pick a share of places; read off how much of the city's record they hold. */
export function ConcentrationChart() {
  const { ref, width } = useChartWidth<HTMLDivElement>();
  const [city, setCity] = useState<City>("nyc");
  const [index, setIndex] = useState(9);
  const { tops } = findings;
  const { actual, if_equal, half_of_events_at } = findings.concentration[city];
  const w = Math.max(width - M.left - M.right, 0);
  const h = HEIGHT - M.top - M.bottom;
  const x = (t: number) => M.left + t * w;
  const y = (s: number) => M.top + (1 - s) * h;
  const path = (values: number[]) => "M" + [[0, 0], ...tops.map((t, i) => [t, values[i]])].map(([a, b]) => `${x(a)},${y(b)}`).join("L");

  return (
    <Figure
      id="fig-concentration"
      title={`In ${CITY_NAME[city]}, half of all incidents were recorded at ${pct(half_of_events_at)} of places`}
      lead="Places are lined up from most incidents to fewest. The solid line is what happened. The dashed line is what chance would do if every place were equally likely to be next."
      controls={<Choice label="City" value={city} onChange={setCity} options={CITIES.map((c) => ({ value: c, label: CITY_NAME[c], color: CITY_COLOR[c] }))} />}
      note="Only places with at least one incident are counted, because the files don't list the quiet ones. Including them would make the curve steeper."
      table={{
        head: ["Busiest places", "Share of incidents", "If places were equal"],
        rows: [0.01, 0.05, 0.1, 0.2, 0.5].map((t) => {
          const i = tops.findIndex((v) => Math.abs(v - t) < 1e-9);
          return [pct(t), pct(actual[i], 1), pct(if_equal[i], 1)];
        }),
      }}
    >
      <div ref={ref} style={{ height: HEIGHT }}>
        {width > 0 && (
          <svg width={width} height={HEIGHT} role="img" aria-label={`The busiest ${pct(tops[index])} of places hold ${pct(actual[index])} of incidents; ${pct(if_equal[index])} if places were equal.`}>
            {[0, 0.25, 0.5, 0.75, 1].map((s) => (
              <g key={s}>
                <line x1={M.left} x2={M.left + w} y1={y(s)} y2={y(s)} stroke="var(--border)" />
                <text x={M.left - 8} y={y(s) + 4} textAnchor="end" fontSize={12} fill="var(--muted)">{pct(s)}</text>
                <text x={x(s)} y={HEIGHT - 24} textAnchor={s === 0 ? "start" : s === 1 ? "end" : "middle"} fontSize={12} fill="var(--muted)">{pct(s)}</text>
              </g>
            ))}
            <text x={M.left} y={HEIGHT - 4} fontSize={12} fill="var(--muted)">Share of places, busiest first</text>
            <path d={path(if_equal)} fill="none" stroke="var(--muted)" strokeWidth={1.5} strokeDasharray="4 4" />
            <path d={path(actual)} fill="none" stroke={CITY_COLOR[city]} strokeWidth={2.5} />
            <line x1={x(tops[index])} x2={x(tops[index])} y1={y(actual[index])} y2={y(0)} stroke="var(--foreground)" strokeWidth={1} />
            <circle cx={x(tops[index])} cy={y(actual[index])} r={5} fill={CITY_COLOR[city]} stroke="var(--background)" strokeWidth={2} />
            <circle cx={x(tops[index])} cy={y(if_equal[index])} r={4} fill="var(--background)" stroke="var(--muted)" strokeWidth={1.5} />
          </svg>
        )}
      </div>
      <label className="mt-2 block text-sm">
        <span className="block max-w-2xl leading-relaxed">
          The busiest <strong className="tabular-nums">{pct(tops[index])}</strong> of places hold{" "}
          <strong className="tabular-nums">{pct(actual[index])}</strong> of incidents. If places were equal, they would hold{" "}
          <span className="tabular-nums">{pct(if_equal[index])}</span>.
        </span>
        <input
          type="range"
          min={0}
          max={tops.length - 1}
          value={index}
          onChange={(e) => setIndex(+e.target.value)}
          aria-valuetext={`Busiest ${pct(tops[index])} of places`}
          className="mt-3 h-6 w-full max-w-md accent-foreground"
        />
      </label>
    </Figure>
  );
}
