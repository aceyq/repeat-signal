import Link from "next/link";

/** Shown on the pages that belong to the first study, so a shared link still makes sense. */
export function ArchiveNote() {
  return (
    <p className="mx-auto max-w-5xl px-5 pt-6 text-[0.98rem] leading-relaxed text-muted sm:px-10">
      This page is part of Repeat Signal&apos;s first study, <Link className="text-link text-foreground" href="/research/recurrence">does one burglary make another more likely?</Link> The project now asks{" "}
      <Link className="text-link text-foreground" href="/">what happens when someone keeps asking for help</Link>.
    </p>
  );
}
