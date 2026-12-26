"use client";

import type { Lens } from "@/components/intro/timeline";
import { REPORT_URL } from "@/lib/night";

const big = "text-balance font-display text-[2.1rem] leading-[1.08] sm:text-[clamp(2.6rem,4.6vw,4.4rem)] sm:leading-[1.04]";
const text = "max-w-[38rem] text-[1.08rem] leading-relaxed text-muted sm:text-[1.2rem]";

export function StartScene() {
  return (
    <div className="grid gap-x-16 gap-y-5 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-end">
      <div>
        <p className="text-[1.05rem] text-signal sm:text-xl">San Francisco, October 2014</p>
        <h1 className={`mt-3 ${big}`}>One night, as the city&apos;s records tell it</h1>
      </div>
      <div className="space-y-4">
        <p className={text}>
          This happened. Years later a city team went back through the records to understand it. Every time and every quoted word here is from{" "}
          <a className="text-link text-foreground" href={REPORT_URL} target="_blank" rel="noreferrer">their report</a>. It doesn&apos;t name her, and neither does this.
        </p>
        <p className="max-w-[38rem] text-[1rem] leading-relaxed text-muted">It includes domestic violence and a killing. There is no audio and there are no pictures. You can leave at any point.</p>
      </div>
    </div>
  );
}

const VIEWS: { key: Lens; label: string }[] = [
  { key: "all", label: "What was on record" },
  { key: "told", label: "What the last officers were sent" },
];

/** The reader compares the full record with what reached the people who came at the end. */
export function ReviewScene({ lens, setLens }: { lens: Lens; setLens: (l: Lens) => void }) {
  return (
    <div className="grid gap-x-16 gap-y-5 lg:grid-cols-[minmax(0,6fr)_minmax(0,6fr)] lg:items-end">
      <div>
        <p className="text-[1.05rem] text-signal sm:text-xl">The whole night</p>
        <h2 className={`mt-3 ${big}`}>{lens === "told" ? "One text" : "Six calls from her, and one from a roommate"}</h2>
        <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Compare">
          {VIEWS.map((v) => (
            <button key={v.key} type="button" aria-pressed={lens === v.key} onClick={() => setLens(v.key)} className={`btn ${lens === v.key ? "btn-on" : ""}`}>{v.label}</button>
          ))}
        </div>
      </div>
      <div aria-live="polite" className="lg:min-h-[13rem]">
        {lens === "told" ? (
          <>
            <blockquote className="font-display text-[1.5rem] italic leading-snug sm:text-[1.8rem]">&ldquo;heads up – we&apos;ve been there before&rdquo;</blockquote>
            <p className={`mt-4 ${text}`}>
              Whatever else the officers learned about the evening, they learned from him. He told them about the earlier calls, the arrest, and the cell. The review found no sign that anyone else had.
            </p>
          </>
        ) : (
          <>
            <p className={text}>Police came three times, and he spent four hours in a cell. Each of these was written down when it happened. Choose any mark to go back to it.</p>
            <p className={`mt-4 ${text}`}>
              <span className="text-foreground">Now look at what the officers who came at 4 a.m. were sent.</span>
            </p>
          </>
        )}
      </div>
    </div>
  );
}

const KNOWN: { text: string; field?: string; lost?: string }[] = [
  { text: "When she called, to the minute", field: "Date and time" },
  { text: "What kind of trouble it was", field: "Type" },
  { text: "Where she lived", field: "Block" },
  { text: "That he was arrested", field: "Arrest" },
  { text: "What she said, and how afraid she was", lost: "Not kept" },
  { text: "That her roommate had called too", lost: "Not kept" },
  { text: "That this was her fourth call", lost: "Can't be told from one row" },
  { text: "That it was the same two people", lost: "Can't be told at all" },
];
const ROW = [
  ["Date and time", "08/14/2025 10:20 PM"],
  ["Type", "Battery, domestic"],
  ["Block", "0XX W Example St"],
  ["Arrest", "Yes"],
];

/** The same facts twice: as the review tells them, and as a public record could hold them. */
export function CompareScene({ filed, show }: { filed: boolean; show: (filed: boolean) => void }) {
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
        <h2 className="text-balance font-display text-[1.9rem] leading-[1.08] sm:text-[clamp(2.2rem,3.7vw,3.5rem)]">{filed ? "What a public record could hold" : "What the city's review could tell"}</h2>
        <div className="flex" role="group" aria-label="Compare the account with a record">
          {[false, true].map((f) => (
            <button key={String(f)} type="button" aria-pressed={filed === f} onClick={() => show(f)} className={`btn first:border-r-0 ${filed === f ? "btn-on" : ""}`}>{f ? "The record" : "The account"}</button>
          ))}
        </div>
      </div>
      <div className="mt-6 grid gap-x-14 gap-y-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start">
        <ul>
          {KNOWN.map((k) => (
            <li key={k.text} className="flex flex-wrap items-baseline justify-between gap-x-5 border-t border-border py-[clamp(0.35rem,1.1vh,0.7rem)] text-[1.02rem] last:border-b sm:text-[1.15rem]">
              <span className="transition-colors duration-500" style={{ color: filed && k.lost ? "var(--muted)" : undefined }}>
                <span className={filed && k.lost ? "line-through decoration-faint" : ""}>{k.text}</span>
              </span>
              {filed && <span className={`text-[0.98rem] ${k.field ? "" : "text-signal"}`}>{k.field ? `Kept, as ${k.field.toLowerCase()}` : k.lost}</span>}
            </li>
          ))}
        </ul>
        {filed ? (
          <figure className="paper bg-background p-5 text-foreground sm:p-6">
            <dl className="font-mono text-[0.95rem]">
              {ROW.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[8.5rem_1fr] border-b border-border py-2">
                  <dt className="text-muted">{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
            <figcaption className="mt-3 space-y-2 text-[0.98rem] leading-snug">
              <p>There is no field for an earlier call. That only shows when rows are put side by side.</p>
              <p className="text-muted">A made-up row, using fields from Chicago&apos;s public file. The 2014 case isn&apos;t in this project&apos;s data.</p>
            </figcaption>
          </figure>
        ) : (
          <p className="max-w-[30rem] text-[1.08rem] leading-relaxed text-muted sm:text-[1.2rem]">
            It took a review team, call logs, and police reports to put this night back together. Most nights never get that. What the public can usually see is a row in a table.
          </p>
        )}
      </div>
    </div>
  );
}
