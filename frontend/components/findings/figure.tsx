import type { ReactNode } from "react";

/** Shared frame for every chart: the finding as a headline, how to read it, the chart, the caveat. */
export function Figure({
  id,
  title,
  lead,
  controls,
  note,
  table,
  children,
}: {
  id: string;
  title: ReactNode;
  lead?: ReactNode;
  controls?: ReactNode;
  note?: ReactNode;
  /** The same numbers as a table, for screen readers and anyone who wants exact values. */
  table?: { head: string[]; rows: (string | number)[][] };
  children: ReactNode;
}) {
  return (
    <figure aria-labelledby={id} className="my-14">
      <figcaption>
        <h3 id={id} className="max-w-2xl text-balance font-display text-2xl font-medium leading-snug tracking-tight">
          {title}
        </h3>
        {lead && <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">{lead}</p>}
      </figcaption>
      {controls && <div className="mt-5 flex flex-wrap items-center gap-x-8 gap-y-3">{controls}</div>}
      <div className="mt-6">{children}</div>
      {note && <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted">{note}</p>}
      {table && (
        <details className="mt-3 text-sm">
          <summary className="w-fit cursor-pointer text-muted underline decoration-border underline-offset-4 hover:text-foreground">
            Show the numbers
          </summary>
          <div className="mt-3 overflow-x-auto">
            <DataTable {...table} />
          </div>
        </details>
      )}
    </figure>
  );
}

export function DataTable({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  return (
    <table className="w-full min-w-[30rem] border-collapse text-left text-sm tabular-nums">
      <thead>
        <tr>
          {head.map((h, i) => (
            <th key={h} scope="col" className={`border-b border-border py-2 pr-4 font-medium ${i ? "text-right" : ""}`}>
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, r) => (
          <tr key={r}>
            {row.map((cell, i) => (
              <td key={i} className={`border-b border-border py-2 pr-4 ${i ? "text-right text-muted" : ""}`}>
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Text tabs: a plain, underlined choice instead of another row of pills. */
export function Choice<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string; color?: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm">
      <span className="text-muted">{label}</span>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={`-my-1 border-b-2 py-2 transition-colors ${
            o.value === value ? "text-foreground" : "border-transparent text-muted hover:text-foreground"
          }`}
          style={o.value === value ? { borderColor: o.color ?? "var(--foreground)" } : undefined}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function CityKey() {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
      {(
        [
          ["Chicago", "var(--accent-chicago)"],
          ["New York", "var(--accent-nyc)"],
          ["San Francisco", "var(--accent-sf)"],
        ] as const
      ).map(([name, color]) => (
        <li key={name} className="flex items-center gap-2">
          <span aria-hidden className="h-2 w-2 rounded-full" style={{ background: color }} />
          {name}
        </li>
      ))}
    </ul>
  );
}
