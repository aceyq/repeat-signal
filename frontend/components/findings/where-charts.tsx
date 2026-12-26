"use client";

import { useChartWidth } from "@/hooks/use-chart-width";
import { CITIES, CITY_COLOR, CITY_NAME, count, findings, times } from "@/lib/findings";
import { CityKey, Figure } from "./figure";

export function QuietPlaces() {
  const data = findings.burglary_by_volume;
  const groups = data.chicago.map((g) => g.label);
  const max = 5;
  return (
    <Figure
      id="fig-quiet"
      title="The signal is strongest at places with only two or three burglaries on record"
      lead="How much more often than chance burglaries repeated within a week, by how many burglaries the place had in the whole period."
      controls={<CityKey />}
      note="A place needs at least two burglaries to have a repeat, so places with one can't appear here. The shuffle gives each place the same number it really had, which keeps the comparison fair."
      table={{ head: ["Burglaries on record", ...CITIES.map((c) => CITY_NAME[c])], rows: groups.map((g, i) => [g.replace(" events", ""), ...CITIES.map((c) => times(data[c][i].ratio, 2))]) }}
    >
      <div className="space-y-6">
        {groups.map((g, i) => (
          <div key={g} className="grid gap-x-6 gap-y-2 sm:grid-cols-[7rem_1fr]">
            <p className="text-sm sm:pt-2">{g.replace(" events", "")}</p>
            <div className="space-y-1.5">
              {CITIES.map((c) => (
                <div key={c} className="flex items-center gap-3">
                  <div className="relative h-3 flex-1">
                    <span className="absolute inset-y-0 left-0" style={{ width: `${(100 * data[c][i].ratio) / max}%`, background: CITY_COLOR[c] }} />
                    <span aria-hidden className="absolute -inset-y-1 w-px bg-foreground" style={{ left: `${100 / max}%` }} />
                  </div>
                  <span className="w-10 text-right text-sm tabular-nums text-muted">{times(data[c][i].ratio)}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
        <p className="text-sm text-muted">The thin vertical line marks 1×, where repeats match chance.</p>
      </div>
    </Figure>
  );
}

const H = 320;
const M = { top: 14, right: 14, bottom: 46, left: 40 };

export function Neighborhoods() {
  const { ref, width } = useChartWidth<HTMLDivElement>();
  const { points, above_one, total } = findings.neighborhoods;
  const lx = (n: number) => Math.log10(n);
  const [lo, hi] = [lx(Math.min(100, ...points.map((p) => p.events))), lx(Math.max(...points.map((p) => p.events)) * 1.05)];
  const w = Math.max(width - M.left - M.right, 0);
  const x = (n: number) => M.left + ((lx(n) - lo) / (hi - lo)) * w;
  const top = Math.ceil(Math.max(...points.map((p) => p.ratio)) * 2) / 2;
  const y = (v: number) => M.top + (1 - v / top) * (H - M.top - M.bottom);
  return (
    <Figure
      id="fig-neighborhoods"
      title={`Repeats beat chance in ${above_one} of ${total} neighborhoods, busy and quiet alike`}
      lead="Each dot is a neighborhood. Further right means more reports. Higher means more repeats than chance. Burglary, vandalism, robbery, and vehicle theft combined."
      controls={<CityKey />}
      note="Neighborhoods aren't named, because this says nothing about how safe any of them is. Those with too few expected repeats to measure are left out."
    >
      <div ref={ref} style={{ height: H }}>
        {width > 0 && (
          <svg width={width} height={H} role="img" aria-label={`${above_one} of ${total} neighborhoods are above the chance line. There is no upward slope with the number of reports.`}>
            {Array.from({ length: Math.floor(top) + 1 }, (_, v) => (
              <g key={v}>
                <line x1={M.left} x2={M.left + w} y1={y(v)} y2={y(v)} stroke={v === 1 ? "var(--foreground)" : "var(--border)"} />
                <text x={M.left - 8} y={y(v) + 4} textAnchor="end" fontSize={12} fill={v === 1 ? "var(--foreground)" : "var(--muted)"}>{v}×</text>
              </g>
            ))}
            {[100, 300, 1000, 3000].filter((n) => lx(n) >= lo).map((n) => (
              <text key={n} x={x(n)} y={H - 26} textAnchor={n === 100 ? "start" : "middle"} fontSize={12} fill="var(--muted)">{count(n)}</text>
            ))}
            <text x={M.left} y={H - 4} fontSize={12} fill="var(--muted)">Reports in the neighborhood (log scale)</text>
            <text x={M.left + w} y={y(1) + 16} textAnchor="end" fontSize={12} fill="var(--foreground)">chance</text>
            {points.map((p, i) => (
              <circle key={i} cx={x(p.events)} cy={y(p.ratio)} r={4} fill={CITY_COLOR[p.city]} fillOpacity={0.75} />
            ))}
          </svg>
        )}
      </div>
    </Figure>
  );
}
