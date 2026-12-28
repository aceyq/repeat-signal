import { REPORT_URL } from "@/lib/night";
import { REVIEW_URL } from "@/lib/year";

/**
 * Practice items for the chapter on machine reading. The excerpts are real. The claims were
 * written for this page to show what each answer looks like. They are not output from the pipeline.
 */
export type Answer = "supported" | "unsupported" | "unknown";
export const ANSWERS: Record<Answer, string> = { supported: "Supported", unsupported: "Not supported", unknown: "Can't tell from this" };
export interface Item {
  excerpt: string;
  source: string;
  url: string;
  claim: string;
  answer: Answer;
  error: string;
  why: string;
}
export const ITEMS: Item[] = [
  { excerpt: "This information was never transmitted to the police", source: "San Francisco review, p. 32, on a roommate who thought she saw a gun", url: REPORT_URL, claim: "Police ignored a warning about a gun.", answer: "unsupported", error: "Hindsight", why: "The sentence says police were never told. The claim takes something learned in court testimony years later and puts it in the officers' hands that night." },
  { excerpt: "All those calls were properly assigned priority levels", source: "Minneapolis review, p. 30, on a second case", url: REVIEW_URL, claim: "The calls were given the right priority.", answer: "supported", error: "No error", why: "The review says so directly. A reader who expects failure can miss the places where a report gives credit." },
  { excerpt: "nothing is known about Assailants activities", source: "San Francisco review, p. 26, on the time after he left the jail", url: REPORT_URL, claim: "He went straight from the jail to her apartment.", answer: "unknown", error: "A gap filled in", why: "The report says it doesn't know. The claim may even be true. It just can't come from this page." },
];
