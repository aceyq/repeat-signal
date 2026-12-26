import { count, findings, KIND_LABEL, pct } from "@/lib/findings";
import { Figure } from "./figure";

export function AlarmChart() {
  const rows = [...findings.alarms].sort((a, b) => b.share - a.share);
  const worst = rows[0];
  return (
    <Figure
      id="fig-alarms"
      title={`Flag every place with three reports in two weeks, and ${pct(worst.share)} of theft alerts are what chance would produce`}
      lead="For each kind of incident, the share of alerts that would have gone off anyway if the dates were shuffled. All three cities together."
      note="A rule like this mostly finds busy places again. For burglary it does better, though chance still accounts for about four alerts in ten."
      table={{ head: ["Kind", "Alerts", "Expected by chance", "Share"], rows: rows.map((r) => [KIND_LABEL[r.kind], count(r.observed), count(r.expected), pct(r.share)]) }}
    >
      <ul className="space-y-4">
        {rows.map((r) => (
          <li key={r.kind} className="grid grid-cols-[6.5rem_1fr_3rem] items-center gap-3 text-sm">
            <span>{KIND_LABEL[r.kind]}</span>
            <span className="relative h-5 bg-accent" aria-hidden>
              <span className="absolute inset-y-0 left-0 bg-border" style={{ width: pct(r.share, 1) }} />
            </span>
            <span className="text-right tabular-nums text-muted">{pct(r.share)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted">
        <span className="flex items-center gap-2"><span aria-hidden className="h-2.5 w-2.5 bg-border" />Chance would set these off</span>
        <span className="flex items-center gap-2"><span aria-hidden className="h-2.5 w-2.5 bg-accent" />Beyond chance</span>
      </p>
    </Figure>
  );
}
