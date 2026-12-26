import type { ReactNode } from "react";

export const CHAPTERS = [
  { id: "the-night", title: "The night" },
  { id: "the-record", title: "The record" },
  { id: "question", title: "A hundred thefts" },
  { id: "deal", title: "Deal the dates again" },
  { id: "next", title: "Until the next one" },
  { id: "where", title: "What the totals conceal" },
  { id: "doubt", title: "Trying to break it" },
  { id: "use", title: "Arriving in time" },
  { id: "back", title: "Back to that night" },
];

/** Chapter heading. The count of marks is the chapter's number. */
export function ChapterTitle({ n, children, lead }: { n: number; children: ReactNode; lead?: ReactNode }) {
  return (
    <header className="grid gap-x-12 gap-y-5 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-end">
      <div>
        <p className="flex h-6 items-end gap-[5px] text-signal" role="img" aria-label={`Chapter ${n}`}>
          {Array.from({ length: n }, (_, i) => (
            <span key={i} aria-hidden className="mark h-6" />
          ))}
        </p>
        <h2 className="mt-5 text-balance font-display text-[2.7rem] font-normal leading-[0.98] tracking-[-0.02em] sm:text-7xl">{children}</h2>
      </div>
      {lead && <div className="max-w-xl text-[1.08rem] leading-relaxed text-muted sm:text-lg [&_strong]:font-medium [&_strong]:text-foreground">{lead}</div>}
    </header>
  );
}

export const wrap = "mx-auto max-w-[84rem] px-5 sm:px-10";
export const body = "max-w-[38rem] text-[1.08rem] leading-relaxed text-muted sm:text-lg [&_strong]:font-medium [&_strong]:text-foreground [&_a]:underline [&_a]:decoration-faint [&_a]:underline-offset-4 hover:[&_a]:text-signal";
