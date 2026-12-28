"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { STORIES } from "@/lib/chapters";
import { intro } from "@/lib/intro";
import { ThemeToggle } from "./theme-toggle";

const LINKS = [
  { href: "/", label: "Investigation" },
  { href: "/brief", label: "One minute" },
  { href: "/evidence", label: "Published evidence" },
  { href: "/study", label: "The study" },
  { href: "/research/recurrence", label: "First study" },
];
/** Pages that belong to the first study keep its link lit. */
const ARCHIVE = ["/research/recurrence", "/summary", "/method", "/data", "/oversight"];
const GITHUB = "https://github.com/aceyq/repeat-signal";

export function SiteHeader() {
  const path = usePathname();
  const chapters = STORIES[path];
  const story = Boolean(chapters);
  const menu = useRef<HTMLDetailsElement>(null);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    if (!chapters) return;
    let frame = 0;
    const read = () => {
      frame = 0;
      let at = 0;
      chapters.forEach((c, i) => {
        const el = document.getElementById(c.id);
        if (el && el.getBoundingClientRect().top < window.innerHeight * 0.45) at = i;
      });
      setCurrent(at);
    };
    const onScroll = () => (frame ||= requestAnimationFrame(read));
    read();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, [chapters]);

  useEffect(() => {
    const close = (e: Event) => {
      if (!menu.current?.open) return;
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !menu.current.contains(e.target as Node)) menu.current.open = false;
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, []);
  const shut = () => {
    if (menu.current) menu.current.open = false;
  };

  return (
    <header className={`${story ? "dark fixed inset-x-0" : "sticky"} top-0 z-50 border-b border-border bg-background text-foreground`}>
      <div className="mx-auto flex h-14 max-w-[110rem] items-center justify-between gap-6 px-5 sm:px-10">
        <Link href="/" className="flex items-center gap-2 font-display text-xl tracking-tight">
          <span aria-hidden className="flex gap-[3px] text-signal"><i className="mark h-4" /><i className="mark h-4" /></span>
          Repeat Signal
        </Link>
        <div className="flex items-center gap-7 text-[0.95rem]">
          <nav aria-label="Pages" className="hidden items-center gap-7 md:flex">
            {LINKS.slice(1).map((l) => (
              <Link key={l.href} href={l.href} aria-current={path === l.href ? "page" : undefined} className={`hover:text-signal ${path === l.href || (l.href === ARCHIVE[0] && ARCHIVE.includes(path)) ? "text-foreground" : "text-muted"}`}>{l.label}</Link>
            ))}
            <a href={GITHUB} target="_blank" rel="noreferrer" className="text-muted hover:text-signal">GitHub</a>
          </nav>
          {!story && <ThemeToggle />}
          <details ref={menu} className={`relative ${story ? "" : "md:hidden"}`}>
            <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 hover:text-signal [&::-webkit-details-marker]:hidden">
              {story ? (
                <>
                  <span className="hidden sm:inline">{(chapters[current] ?? chapters[0]).title}</span>
                  <span className="sm:hidden">Menu</span>
                  <span aria-hidden className="flex items-end gap-[3px]">
                    {chapters.map((c, i) => <i key={c.id} className="w-[3px] transition-all" style={{ height: i === current ? 18 : 10, background: i <= current ? "var(--signal)" : "var(--faint)" }} />)}
                  </span>
                </>
              ) : "Menu"}
            </summary>
            <div className="absolute right-0 top-full w-72 border border-border bg-background p-5 shadow-[0_18px_40px_rgba(0,0,0,0.45)]">
              {story && (
                <ol>
                  {chapters.map((c, i) => (
                    <li key={c.id}>
                      <a href={`#${c.id}`} onClick={() => {
                        if (c.id === "the-night") intro.replay("night");
                        shut();
                      }} aria-current={i === current ? "true" : undefined} className={`flex min-h-10 items-center gap-3 hover:text-signal ${i === current ? "" : "text-muted"}`}>
                        <span aria-hidden className="mark h-4" style={{ background: i === current ? "var(--signal)" : "var(--faint)" }} />{c.title}
                      </a>
                    </li>
                  ))}
                </ol>
              )}
              <ul className={`md:hidden ${story ? "mt-3 border-t border-border pt-3" : ""}`}>
                {LINKS.map((l) => <li key={l.href}><Link href={l.href} onClick={shut} className="flex min-h-10 items-center hover:text-signal">{l.label}</Link></li>)}
                <li><a href={GITHUB} target="_blank" rel="noreferrer" className="flex min-h-10 items-center hover:text-signal">GitHub</a></li>
              </ul>
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}
