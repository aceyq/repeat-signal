import { ADVICE, REVIEWS, SHORT, STEPS, stepOf, type Review } from "@/lib/records";

/** Ways to arrange the same 453 reviews. Each lens puts every review in exactly one group. */
export type LensId = "all" | "who" | "count" | "mix" | "advice" | "gaps";
export interface Group { id: string; name: string; members: Review[] }
export const LENSES: { id: LensId; ask: string }[] = [
  { id: "all", ask: "All of them" },
  { id: "who", ask: "Did anyone already know?" },
  { id: "count", ask: "How many services knew?" },
  { id: "mix", ask: "Which services, together?" },
  { id: "advice", ask: "What did reviewers ask for?" },
  { id: "gaps", ask: "What’s missing?" },
];
const WORDS = ["", "One", "Two", "Three", "Four", "Five", "Six"];
/** A fixed scramble, so the first view shows no pattern until the reader asks for one. */
const SCRAMBLED = [...REVIEWS].sort((a, b) => ((a.id * 7919) % 6997) - ((b.id * 7919) % 6997));
const SORTED = [...REVIEWS].sort((a, b) => b.services - a.services || b.mask - a.mask || a.id - b.id);
const sameMix = (mask: number) => SHORT.filter((_, i) => (mask >> i) & 1).join(" + ");

export function groupsFor(lens: LensId, advice = 0): Group[] {
  const take = (id: string, name: string, keep: (r: Review) => boolean): Group => ({ id, name, members: SORTED.filter(keep) });
  const knew = (r: Review) => r.anyService || r.services > 0;
  let groups: Group[];
  switch (lens) {
    case "all":
      return [{ id: "all", name: "All 453 reviews", members: SCRAMBLED }];
    case "who":
      groups = [
        take("service", "A service knew", knew),
        take("close", "Only family, friends, or coworkers", (r) => !knew(r) && r.close),
        take("others", "Only someone else", (r) => !knew(r) && !r.close && r.others),
        take("none", "No label says anyone did", (r) => !knew(r) && !r.close && !r.others),
      ];
      break;
    case "count":
      groups = [
        take("0", "None named", (r) => r.services === 0),
        ...[1, 2, 3, 4, 5].map((n) => take(String(n), WORDS[n], (r) => r.services === n)),
        take("6", "Six or more", (r) => r.services >= 6),
      ];
      break;
    case "mix": {
      const tally = new Map<number, number>();
      for (const r of REVIEWS) if (r.mask) tally.set(r.mask, (tally.get(r.mask) ?? 0) + 1);
      const top = [...tally].sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, 7).map(([m]) => m);
      groups = [
        ...top.map((m) => take(`m${m}`, sameMix(m) + (m & (m - 1) ? "" : " alone"), (r) => r.mask === m)),
        take("rest", `${tally.size - top.length} other combinations`, (r) => r.mask > 0 && !top.includes(r.mask)),
        take("0", "None named", (r) => r.mask === 0),
      ];
      break;
    }
    case "advice":
      groups = STEPS.map((name, s) => {
        const g = take(`s${s}`, name, (r) => stepOf(r) === s);
        g.members.sort((a, b) => Number(b.advice[advice]) - Number(a.advice[advice]));
        return g;
      });
      groups.push(take("unnamed", "A service, not named", (r) => stepOf(r) === -1));
      break;
    case "gaps":
      groups = [
        take("silent", "No label says whether anyone knew", (r) => !knew(r) && !r.close && !r.others),
        take("unnamed", "Says a service knew, not which", (r) => r.anyService && r.services === 0),
        take("rest", "At least one named person or service", (r) => r.services > 0 || (!knew(r) && (r.close || r.others))),
      ];
  }
  return groups.filter((g) => g.members.length);
}
export const adviceName = (i: number) => ADVICE[i].name;
