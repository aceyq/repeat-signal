import type { ReactNode } from "react";
import { ChapterIntro } from "@/components/ui/chapter-intro";
import { Reveal } from "@/components/ui/reveal";

/** Same chapter opening the rest of the site uses, so new chapters read as part of it. */
export function Chapter({ number, name, title, children }: { number: string; name: string; title: ReactNode; children: ReactNode }) {
  return (
    <section id={`chapter-${+number}`} className="mx-auto max-w-3xl scroll-mt-24 px-6 py-24 sm:py-28">
      <ChapterIntro>
        <Reveal>
          <p className="text-sm uppercase tracking-[0.3em] text-muted">Chapter {number} &middot; {name}</p>
        </Reveal>
        <Reveal delay={0.1}>
          <h2 className="mt-4 max-w-xl text-balance font-display text-3xl font-medium tracking-tight sm:text-4xl">{title}</h2>
        </Reveal>
      </ChapterIntro>
      {children}
    </section>
  );
}

export function Prose({ children }: { children: ReactNode }) {
  return (
    <Reveal>
      <div className="mt-6 max-w-2xl space-y-5 text-lg leading-relaxed text-muted [&_strong]:font-medium [&_strong]:text-foreground [&_a]:underline [&_a]:decoration-border [&_a]:underline-offset-4 hover:[&_a]:text-accent">
        {children}
      </div>
    </Reveal>
  );
}
