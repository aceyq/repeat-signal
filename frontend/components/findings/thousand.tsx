"use client";

import { useState } from "react";
import { CITIES, CITY_COLOR, CITY_NAME, repeatOf } from "@/lib/findings";
import type { City } from "@/lib/types";
import { Choice, Figure } from "./figure";

/** One mark per burglary, out of 1,000. Keeps a doubled rate from sounding like a common event. */
export function Thousand() {
  const [city, setCity] = useState<City>("chicago");
  const { observed, expected } = repeatOf(city, "burglary");
  const happened = Math.round(1000 * observed);
  const chance = Math.round(1000 * expected);

  return (
    <Figure
      id="fig-thousand"
      title={`Of every 1,000 burglaries in ${CITY_NAME[city]}, ${happened} were followed by another within a week. Chance accounts for ${chance}`}
      controls={<Choice label="City" value={city} onChange={setCity} options={CITIES.map((c) => ({ value: c, label: CITY_NAME[c], color: CITY_COLOR[c] }))} />}
      note={`The other ${1000 - happened} were not followed by one. About twice as likely is still unlikely, and both halves of that sentence matter to someone deciding how to spend a week.`}
    >
      <div
        role="img"
        aria-label={`${happened} of 1,000 marks are filled. ${chance} would be expected by chance and ${happened - chance} are beyond chance.`}
        className="grid grid-cols-[repeat(40,minmax(0,1fr))] gap-[3px] sm:grid-cols-[repeat(50,minmax(0,1fr))] sm:gap-1"
      >
        {Array.from({ length: 1000 }, (_, i) => (
          <span
            key={i}
            className="aspect-square"
            style={{ background: i < happened - chance ? CITY_COLOR[city] : i < happened ? "var(--muted)" : "var(--border)" }}
          />
        ))}
      </div>
      <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted">
        <li className="flex items-center gap-2"><span aria-hidden className="h-2.5 w-2.5" style={{ background: CITY_COLOR[city] }} />{happened - chance} beyond chance</li>
        <li className="flex items-center gap-2"><span aria-hidden className="h-2.5 w-2.5 bg-muted" />{chance} expected by chance</li>
        <li className="flex items-center gap-2"><span aria-hidden className="h-2.5 w-2.5 bg-border" />{1000 - happened} not repeated within a week</li>
      </ul>
    </Figure>
  );
}
