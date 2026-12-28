"use client";

import Link from "next/link";
import { Chapter, goTo, head, note } from "@/components/look/frame";
import { useFound } from "@/lib/found";
import { rising } from "@/lib/records";

const last = rising(0)[3];
const TOP = Math.round((100 * last.k) / last.n);

/** The reader picks where to go. What they find there is written back into the list. */
export function Questions() {
  const found = useFound();
  const list = [
    { id: "reviews", ask: "Who already knew?", then: "Sort 453 reviews yourself", after: "140 of 453 reviews name three or more kinds of service", did: Object.keys(found.seen).some((k) => k.startsWith("field-")) },
    { id: "draw", ask: "What did reviewers ask for?", then: "Draw your guess first", after: found.drew ? `You drew ${found.drew[3]}%. The reviews say ${TOP}%` : `${TOP}% asked services to work together when three or more knew`, did: Boolean(found.shown) },
    { id: "contact", ask: "How often had someone contacted police?", then: "Five studies, five answers", after: "Between 20% and 91%, depending on what counts", did: Boolean(found.seen.contact) },
    { id: "turn", ask: "Does calling help?", then: "See why nobody can tell from deaths alone", after: "The reviews can’t say, wherever you put the line", did: Boolean(found.seen.turn) },
    { id: "machine", ask: "Can software read all this?", then: "Check its work", after: "A real quote can still be the wrong answer", did: Boolean(found.seen.machine) },
  ];
  return (
    <Chapter id="questions" title="From two cases to hundreds">
      <p className={`mt-3 max-w-5xl ${head}`}>Two cases show how it happens. What do you want to know next?</p>
      <ol className="mt-8 border-t border-border">
        {list.map((q) => (
          <li key={q.id}>
            <a href={`#${q.id}`} onClick={(e) => { e.preventDefault(); goTo(q.id); history.replaceState(null, "", `#${q.id}`); }} className="group grid items-baseline gap-x-8 border-b border-border py-4 hover:text-signal sm:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] sm:py-5">
              <span className="font-display text-[1.6rem] leading-tight sm:text-[2.2rem]">{q.ask}</span>
              <span className={`text-[1.02rem] leading-snug ${q.did ? "text-signal" : "text-muted group-hover:text-signal"}`}>{q.did ? q.after : q.then}</span>
            </a>
          </li>
        ))}
      </ol>
      <p className={`mt-5 ${note}`}>Go in any order, or just keep scrolling. In a hurry? <Link className="text-link" href="/brief">Read it in one minute</Link>.</p>
    </Chapter>
  );
}
