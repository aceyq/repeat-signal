"use client";

import { useChartWidth } from "@/hooks/use-chart-width";
import { count, findings } from "@/lib/findings";
import { Figure } from "./figure";

const H = 280;
const M = { top: 14, right: 10, bottom: 28, left: 44 };
const month = (m: string) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });

export function FilingChart() {
  const { ref, width } = useChartWidth<HTMLDivElement>();
  const rows = findings.chicago_burglary_filing.slice(1); // the first month is partial
  const w = Math.max(width - M.left - M.right, 0);
  const x = (i: number) => M.left + (i / (rows.length - 1)) * w;
  const y = (v: number) => M.top + (1 - v / 1600) * (H - M.top - M.bottom);
  const line = (key: "buildings" | "cars" | "all") => rows.map((r, i) => `${x(i)},${y(key === "all" ? r.cars + r.buildings : r[key])}`).join(" ");
  const last = rows[rows.length - 1];
  const first = rows[0];
  return (
    <Figure
      id="fig-filing"
      title={
        <>
          Chicago&apos;s burglary count doubled. <span className="whitespace-nowrap">Break-ins</span>{" "}at buildings didn&apos;t rise
        </>
      }
      lead="Monthly reports filed as burglary. The rise comes from car break-ins, which Chicago began filing under that heading in August 2024."
      table={{ head: ["Month", "Buildings", "Cars", "All filed as burglary"], rows: rows.map((r) => [month(r.m), count(r.buildings), count(r.cars), count(r.buildings + r.cars)]) }}
    >
      <div ref={ref} style={{ height: H }}>
        {width > 0 && (
          <svg width={width} height={H} role="img" aria-label={`From ${month(first.m)} to ${month(last.m)}, building burglaries went from ${first.buildings} to ${last.buildings} and car break-ins from ${first.cars} to ${last.cars}.`}>
            {[0, 500, 1000, 1500].map((v) => (
              <g key={v}>
                <line x1={M.left} x2={M.left + w} y1={y(v)} y2={y(v)} stroke="var(--border)" />
                <text x={M.left - 8} y={y(v) + 4} textAnchor="end" fontSize={12} fill="var(--muted)">{count(v)}</text>
              </g>
            ))}
            <polyline points={line("all")} fill="none" stroke="var(--muted)" strokeWidth={1.5} strokeDasharray="4 4" />
            <polyline points={line("cars")} fill="none" stroke="var(--muted)" strokeWidth={2.5} />
            <polyline points={line("buildings")} fill="none" stroke="var(--accent-chicago)" strokeWidth={2.5} />
            <text x={x(13)} y={y(rows[13].buildings + rows[13].cars) - 16} fontSize={13} textAnchor="middle" fill="var(--muted)">All filed as burglary</text>
            <text x={x(0) + 4} y={y(rows[0].buildings) + 34} fontSize={13} fill="var(--accent-chicago)">Buildings</text>
            <text x={x(9)} y={y(rows[9].cars) + 26} fontSize={13} fill="var(--muted)">Cars</text>
            <text x={M.left} y={H - 6} fontSize={12} fill="var(--muted)">{month(first.m)}</text>
            <text x={M.left + w} y={H - 6} textAnchor="end" fontSize={12} fill="var(--muted)">{month(last.m)}</text>
          </svg>
        )}
      </div>
    </Figure>
  );
}
