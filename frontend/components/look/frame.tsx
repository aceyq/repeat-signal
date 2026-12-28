"use client";

import type { ReactNode } from "react";
import { isCalm } from "@/lib/found";

export const head = "text-balance font-display text-[1.95rem] leading-[1.08] sm:text-[clamp(2.2rem,3.6vw,3.7rem)] sm:leading-[1.04]";
export const body = "max-w-[38rem] text-[1.06rem] leading-relaxed text-muted sm:text-[1.13rem]";
export const note = "text-[0.93rem] leading-snug text-muted";

export function goTo(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: isCalm() ? "instant" : "smooth" });
}

export function Source({ url, children }: { url: string; children: ReactNode }) {
  return <a className="text-link" href={url} target="_blank" rel="noreferrer">{children}</a>;
}

/** Extra detail for readers who want it. Closed until asked for. */
export function More({ label, children }: { label: string; children: ReactNode }) {
  return (
    <details className="group max-w-[40rem]">
      <summary className={`${note} text-link inline-flex min-h-9 cursor-pointer list-none items-center hover:text-signal [&::-webkit-details-marker]:hidden`}>{label}</summary>
      <div className={`mt-1 space-y-2 pb-1 ${note}`}>{children}</div>
    </details>
  );
}

/** A chapter the reader can walk past or stop in. Nothing in it is locked. */
export function Chapter({ id, title, children, className = "", wide = false }: { id: string; title: string; children: ReactNode; className?: string; wide?: boolean }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={`scroll-mt-14 border-t border-border bg-background text-foreground ${className}`}>
      <div className={`mx-auto w-full ${wide ? "max-w-[110rem]" : "max-w-[100rem]"} px-5 py-12 sm:px-10 sm:py-[clamp(1.75rem,4.5vh,3.75rem)]`}>
        <h2 id={`${id}-title`} className="text-[1.05rem] text-signal sm:text-xl">{title}</h2>
        {children}
      </div>
    </section>
  );
}
