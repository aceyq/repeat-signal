"use client";

import { motion, useReducedMotion } from "framer-motion";
import { CITY_ORDER } from "@/lib/map-config";
import type { CoverageCell } from "@/lib/oversight";

const monthName = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });

/** Reports per month for each city, on the same calendar, so gaps are visible. */
export function CoverageChart({ cells }: { cells: CoverageCell[] }) {
  const reduced = useReducedMotion();
  const months = [...new Set(cells.map((c) => c.month))].sort();

  return (
    <div className="space-y-8">
      {CITY_ORDER.map((city) => {
        const rows = new Map(cells.filter((c) => c.city === city.id).map((c) => [c.month, c]));
        const max = Math.max(...[...rows.values()].map((c) => c.count));
        const full = [...rows.values()].filter((c) => c.complete).length;
        return (
          <div key={city.id}>
            <div className="flex items-baseline justify-between text-[0.98rem]">
              <h3 className="font-medium">{city.label}</h3>
              <p className="text-muted">{full} complete months</p>
            </div>
            <div className="mt-2 flex h-20 items-end gap-[3px] border-b border-border">
              {months.map((month, i) => {
                const cell = rows.get(month);
                const title = !cell
                  ? `${monthName(month)}: no data`
                  : `${monthName(month)}: ${cell.count.toLocaleString("en-US")} reports${cell.complete ? "" : " (partial month, not charted)"}`;
                return (
                  <div key={month} title={title} className="flex h-full flex-1 items-end">
                    {cell ? (
                      <motion.div
                        className="w-full origin-bottom rounded-t-[2px]"
                        initial={reduced ? false : { scaleY: 0 }}
                        whileInView={{ scaleY: 1 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.5, delay: reduced ? 0 : i * 0.02, ease: "easeOut" }}
                        style={{
                          height: `${Math.max(4, (100 * cell.count) / max)}%`,
                          background: cell.complete
                            ? `var(--accent-${city.id})`
                            : `repeating-linear-gradient(45deg, var(--accent-${city.id}) 0 2px, transparent 2px 5px)`,
                        }}
                      />
                    ) : (
                      <div className="h-full w-full border border-dashed border-border" />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
      <div className="flex justify-between text-[0.9rem] text-muted">
        <span>{monthName(months[0])}</span>
        <span>{monthName(months[months.length - 1])}</span>
      </div>
      <p className="text-[0.98rem] text-muted">
        Solid bars are complete months. Striped bars are partial months, left out of every chart. Dashed
        boxes have no data. Each city is drawn to its own scale.
      </p>
    </div>
  );
}
