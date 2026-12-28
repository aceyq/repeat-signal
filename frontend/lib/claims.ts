/**
 * Six answers this project's software really gave, with the passage it cited for each. The passages are
 * shortened, names are replaced in brackets, and the reviews aren't identified, because they describe
 * real people. `label` is the Home Office's own label for the same question. `reads` is what the cited
 * passage supports by itself, which is a judgment made for this page after reading the text around it.
 */
export type Verdict = "supported" | "contradicted" | "short";
export const VERDICTS: { id: Verdict; name: string }[] = [
  { id: "supported", name: "The passage supports it" },
  { id: "contradicted", name: "It says the opposite" },
  { id: "short", name: "It doesn’t settle it" },
];
export interface Claim {
  id: string;
  tab: string;
  claim: string;
  /** The passage in pieces the reader can mark. `key` pieces are the ones that decide it. */
  passage: { t: string; key?: boolean }[];
  page: number;
  said: "Yes" | "No";
  label: "Yes" | "No";
  reads: Verdict;
  lesson: string;
  why: string;
}
export const CLAIMS: Claim[] = [
  { id: "meeting", tab: "The meeting", claim: "Her case was heard at a multi-agency risk meeting (a MARAC).", passage: [{ t: "None of the agencies", key: true }, { t: "considered making a referral" }, { t: "to MARAC." }], page: 43, said: "Yes", label: "No", reads: "contradicted", lesson: "It matched the word and missed the “none.”", why: "The rules look for “considered” near “MARAC.” Both are here. So is the denial in front of them." },
  { id: "whose", tab: "Whose officer?", claim: "The person responsible was supervised by probation.", passage: [{ t: "[Her]", key: true }, { t: "Probation Officer contacted" }, { t: "[a women’s charity]" }, { t: "to request support for [her].", key: true }], page: 16, said: "Yes", label: "No", reads: "short", lesson: "Right words, wrong person.", why: "The probation officer was the victim’s. Rules that look for a job title can’t tell whose it was." },
  { id: "silence", tab: "No knowledge", claim: "Police did not already know of the abuse.", passage: [{ t: "They were also not aware" }, { t: "of where to get help and" }, { t: "had no knowledge of the" }, { t: "Domestic Violence Disclosure Scheme.", key: true }], page: 14, said: "No", label: "Yes", reads: "short", lesson: "A gap in one place became a no in another.", why: "This is about her family, who hadn’t heard of a public service. It says nothing about what police knew. The label says they knew." },
  { id: "licence", tab: "Released", claim: "The person responsible was supervised by probation.", passage: [{ t: "The perpetrator was released on licence" }, { t: "under National Probation Service supervision", key: true }, { t: "in August 2017." }], page: 25, said: "Yes", label: "Yes", reads: "supported", lesson: "This one holds.", why: "It names the right person, the right service, and a date. The official label agrees." },
  { id: "father", tab: "Father and son", claim: "Police already knew of abuse by the person responsible.", passage: [{ t: "He was known to the police", key: true }, { t: "… called to domestic incidents" }, { t: "involving [him] and his father.", key: true }], page: 16, said: "Yes", label: "No", reads: "supported", lesson: "The passage and the label disagree.", why: "Police had been called to incidents at home, but with his father, not his partner. Whoever set the label may have counted only the partner. The library doesn’t say. There’s no settled answer here." },
  { id: "years", tab: "Years before", claim: "The person responsible was supervised by probation.", passage: [{ t: "He was last supervised" }, { t: "by the then Merseyside Probation Trust" }, { t: "in May 2008.", key: true }], page: 8, said: "Yes", label: "No", reads: "supported", lesson: "True, and maybe not what the label meant.", why: "He had been supervised, some time before. The library doesn’t say how recent supervision has to be to count, so this may be a difference in definitions, not a mistake." },
];
