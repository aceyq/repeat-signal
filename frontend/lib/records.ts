import raw from "@/data/study/records.json";
import type { Field } from "@/lib/study";

/**
 * One entry for each of the 453 reviews, with nothing that says which review it is. The rows hold only
 * the Home Office's labels, how long the review is, and what the software answered about police. They're
 * sorted by their own contents, so their order carries nothing either. Written by research/pipeline/records.py.
 */
export interface Review {
  id: number;
  /** One bit for each kind of service in SERVICES. */
  mask: number;
  services: number;
  /** The library's own label that some service knew. In three reviews it doesn't say which. */
  anyService: boolean;
  close: boolean;
  others: boolean;
  marac: boolean;
  /** Which kinds of recommendation the review makes, in the order of ADVICE. */
  advice: boolean[];
  length: 0 | 1 | 2;
  readable: boolean;
}
export const SERVICES = ["Police", "Social services", "Doctors and hospitals", "Mental health", "Abuse support", "Probation", "Housing", "School"];
export const SHORT = ["Police", "Social", "Health", "Mental health", "Support", "Probation", "Housing", "School"];
export const ADVICE = [
  { id: "rec_multi_agency", name: "Work together" },
  { id: "rec_records", name: "Keep better records" },
  { id: "rec_risk", name: "Spot risk" },
  { id: "rec_training", name: "Train staff" },
  { id: "rec_awareness", name: "Raise awareness" },
] as const;

const bit = (v: number, i: number) => ((v >> i) & 1) === 1;
const count = (m: number) => { let n = 0; for (let x = m; x; x &= x - 1) n++; return n; };

export const REVIEWS: Review[] = raw.rows.map((hex, id) => {
  const v = parseInt(hex, 16);
  const mask = v & 255;
  return {
    id, mask, services: count(mask), anyService: bit(v, 8), close: bit(v, 9), others: bit(v, 10), marac: bit(v, 11),
    advice: ADVICE.map((_, i) => bit(v, 12 + i)), length: ((v >> 17) & 3) as 0 | 1 | 2, readable: !bit(v, 21),
  };
});

/** The 182 reviews kept back to test the software: for each question, the official label and the software's yes. */
export const HELD_FIELDS: Field[] = ["known_police", "marac_heard", "on_probation", "stalking", "coercive_control", "separation", "economic_abuse"];
export const HELD: { id: number; label: boolean[]; yes: boolean[] }[] = raw.held.map((hex, id) => {
  const v = parseInt(hex, 16);
  return { id, label: HELD_FIELDS.map((_, i) => bit(v, 2 * i)), yes: HELD_FIELDS.map((_, i) => bit(v, 2 * i + 1)) };
});

/** Four groups by how many kinds of service are named. The three reviews that name none, but say one knew, stay out. */
export const STEPS = ["No service", "One", "Two", "Three or more"];
export const stepOf = (r: Review) => (r.services >= 3 ? 3 : r.services > 0 ? r.services : r.anyService ? -1 : 0);
/** How many reviews at each step, and how many of those give this advice. */
export function rising(advice: number, keep: (r: Review) => boolean = () => true) {
  return STEPS.map((_, s) => {
    const at = REVIEWS.filter((r) => stepOf(r) === s && keep(r));
    return { n: at.length, k: at.filter((r) => r.advice[advice]).length };
  });
}
/** The 95% range for a share, by Wilson's method, as in research/pipeline/score.py. */
export function range95(k: number, n: number): [number, number] {
  const z = 1.96, p = k / n, d = 1 + (z * z) / n;
  const c = p + (z * z) / (2 * n), h = z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n));
  return [(c - h) / d, (c + h) / d];
}
