import raw from "@/data/oversight.json";
import type { City } from "./types";

export type Verdict = "pass" | "block" | "human";

export interface ClaimStep {
  label: string;
  detail: string;
  ok: boolean | null;
}

export interface Claim {
  id: string;
  text: string;
  planted: boolean;
  kind?: string;
  why_wrong?: string;
  verdict: Verdict;
  reason: string;
  steps: ClaimStep[];
  review: { decision: "approve" | "reject"; reviewer: string; date: string; note?: string } | null;
}

export interface DataCheck {
  name: string;
  status: "pass" | "watch" | "fail";
  value: string;
  detail: string;
}

export interface CoverageCell {
  city: City;
  month: string;
  count: number;
  complete: boolean;
}

export interface Oversight {
  dataPulled: string;
  claimsAuthor: string;
  claimsWritten: string;
  records: number;
  rows: number;
  drafts: Claim[];
  planted: Claim[];
  score: {
    plantedTotal: number;
    plantedStopped: number;
    draftsTotal: number;
    draftsPassed: number;
    draftsToHuman: number;
    draftsBlocked: number;
    draftsSignedOff: number;
  };
  checks: DataCheck[];
  coverage: CoverageCell[];
}

/** Written by `python -m scripts.ai_checks.build_site_data`. Never edited by hand. */
export const oversight = raw as unknown as Oversight;

export const VERDICT: Record<Verdict, { label: string; color: string; mark: string }> = {
  pass: { label: "Matches the data", color: "var(--pass)", mark: "✓" },
  block: { label: "Blocked", color: "var(--block)", mark: "✕" },
  human: { label: "Needs a person", color: "var(--ask)", mark: "?" },
};
