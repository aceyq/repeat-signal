"use client";

import { useState } from "react";
import { useChartWidth } from "@/hooks/use-chart-width";
import { CITIES, CITY_COLOR, CITY_NAME, findings, KINDS, KIND_LABEL, times, type Kind } from "@/lib/findings";
import { Choice, CityKey, Figure } from "./figure";

const HEIGHT = 340;
const M = { top: 16, right: 14, bottom: 46, left: 40 };

const TITLE: Record<Kind, string> = {
  burglary: "The burglary signal is strongest the next day and nearly gone after two months",
  vandalism: "Vandalism follows the same path from a lower peak",
  vehicle_theft: "Vehicle theft spikes the next day, then falls most of the way back within a week",
  robbery: "Robbery shows a smaller rise that fades within about a month",
  assault: "Assault is slightly elevated the next day, then close to chance",
  theft: "Theft stays close to chance the whole way",
};

export function DecayChart() {
  const { ref, width } = useChartWidth<HTMLDivElement>();
  const [kind, setKind] = useState<Kind>("burglary");
  const rows = CITIES.map((city) => findings.repeats.find((r) => r.city === city && r.kind === kind)!);
  const bins = rows[0].lags;
  const w = Math.max(width - M.left - M.right, 0);
  const x = (i: number) => M.left + ((i + 0.5) / bins.length) * w;
  const y = (v: number) => M.top + (1 - v / 5) * (HEIGHT - M.top - M.bottom);
  const label = (b: { from: number; to: number }) => (b.from === b.to ? `${b.from}` : `${b.from}–${b.to}`);

  return (
    <Figure
      id="fig-decay"
      title={TITLE[kind]}
      lead="How likely another incident was compared with chance, by the number of days since the first. At 1× there is no signal."
      controls={
        <>
          <Choice label="Kind" value={kind} onChange={setKind} options={KINDS.map((k) => ({ value: k, label: KIND_LABEL[k] }))} />
          <CityKey />
        </>
      }
      note="The scale stays the same for every kind, so the shapes can be compared. Same-day repeats are left out, because several reports on one day are often one event."
      table={{ head: ["Days later", ...CITIES.map((c) => CITY_NAME[c])], rows: bins.map((b, i) => [label(b), ...rows.map((r) => times(r.lags[i].ratio, 2))]) }}
    >
      <div ref={ref} style={{ height: HEIGHT }}>
        {width > 0 && (
          <svg width={width} height={HEIGHT} role="img" aria-label={rows.map((r) => `${CITY_NAME[r.city]}: ${times(r.lags[0].ratio)} the next day, ${times(r.lags[r.lags.length - 1].ratio)} after 61 to 90 days`).join(". ")}>
            {[0, 1, 2, 3, 4, 5].map((v) => (
              <g key={v}>
                <line x1={M.left} x2={M.left + w} y1={y(v)} y2={y(v)} stroke={v === 1 ? "var(--foreground)" : "var(--border)"} strokeWidth={v === 1 ? 1.25 : 1} />
                <text x={M.left - 8} y={y(v) + 4} textAnchor="end" fontSize={12} fill={v === 1 ? "var(--foreground)" : "var(--muted)"}>{v}×</text>
              </g>
            ))}
            <text x={M.left + w} y={y(1) + 16} textAnchor="end" fontSize={12} fill="var(--foreground)">chance</text>
            {bins.map((b, i) => (
              <text key={b.from} x={x(i)} y={HEIGHT - 26} textAnchor="middle" fontSize={width < 520 ? 11 : 12} fill="var(--muted)">{label(b)}</text>
            ))}
            <text x={M.left} y={HEIGHT - 4} fontSize={12} fill="var(--muted)">Days after the first incident</text>
            {rows.map((r) => (
              <g key={r.city}>
                <polyline points={r.lags.map((b, i) => `${x(i)},${y(b.ratio)}`).join(" ")} fill="none" stroke={CITY_COLOR[r.city]} strokeWidth={2.5} />
                {r.lags.map((b, i) => (
                  <circle key={b.from} cx={x(i)} cy={y(b.ratio)} r={3.5} fill={CITY_COLOR[r.city]} />
                ))}
              </g>
            ))}
          </svg>
        )}
      </div>
    </Figure>
  );
}
