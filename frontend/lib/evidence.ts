/**
 * Findings published by others. None of these numbers comes from this project's own coding.
 * `share` is worked out from the counts when the source gives them.
 */
export interface Contact {
  id: string;
  place: string;
  share: number;
  counts?: [number, number];
  who: string;
  what: string;
  when: string;
  caution: string;
  source: string;
  url: string;
  page: string;
}
export const CONTACT: Contact[] = [
  { id: "fairfax", place: "Fairfax County, Virginia", share: 5 / 25, counts: [5, 25], who: "25 people killed in domestic homicides", what: "The victim had reported to police", when: "2009 to 2013", caution: "A small county, so one case moves the figure by four points.", source: "Fatality review team, five-year report", url: "https://www.fairfaxcounty.gov/familyservices/sites/familyservices/files/Assets/domesticandsexualviolence/pdfs/2016-domestic-violence-fatality-review-team-five-year-report.pdf", page: "p. 19" },
  { id: "nyc", place: "New York City", share: 84 / 215, counts: [84, 215], who: "215 killings by a partner", what: "Police had an earlier domestic incident report about the two of them", when: "2010 to 2015", caution: "Counts a report that was filed. A call that led to no report isn't here.", source: "Domestic Violence Fatality Review Committee, 2016", url: "https://www.nyc.gov/assets/ocdv/downloads/pdf/2016-frc-report.pdf", page: "p. 9" },
  { id: "washington", place: "Washington State", share: 142 / 360, counts: [142, 360], who: "360 domestic violence homicides, including children and other relatives", what: "Any earlier contact with police or the criminal courts", when: "2015 to 2020", caution: "The records behind it covered only part of the state in the early years.", source: "Peer-reviewed study of violent death records", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11375474/", page: "Table 2" },
  { id: "cities", place: "Ten US cities", share: 0.48, who: "Women killed by a partner", what: "Contact with the justice system in the year before", when: "Published 2001", caution: "In the same study, 22% of abused women who weren't killed had contact too.", source: "National Institute of Justice", url: "https://nij.ojp.gov/library/publications/use-justice-system-prior-intimate-partner-femicide", page: "Abstract" },
  { id: "nys", place: "New York State", share: 32 / 35, counts: [32, 35], who: "35 cases a review team chose to study", what: "The victim or offender had contact with law enforcement", when: "Reviewed 2021 to 2024", caution: "The team says its cases aren't a random sample.", source: "State fatality review team, 2025", url: "https://opdv.ny.gov/system/files/documents/2025/02/nys-fatality-team-report-2025-final.pdf", page: "Findings" },
];

export interface Finding {
  group: string;
  figure: string;
  text: string;
  detail: string;
  source: string;
  url: string;
  page: string;
}
const UK16 = { source: "UK Home Office, 33 partner homicide reviews, 2016", url: "https://assets.publishing.service.gov.uk/media/5a81b1c5e5274a2e87dbf034/HO-Domestic-Homicide-Review-Analysis-161206.pdf" };
const UK23 = { source: "UK Home Office, 153 reviews, 2022 to 2023", url: "https://assets.publishing.service.gov.uk/media/6981fde6f2ea511998158f9c/Quantitative+Analysis+of+Domestic+Homicide+Reviews+2022+_+2023.pdf" };
export const FINDINGS: Finding[] = [
  { group: "Information that didn't travel", figure: "25 of 33", text: "UK reviews found a problem with how agencies shared information.", detail: "A stratified random sample of reviews. The authors say it isn't necessarily representative.", ...UK16, page: "Main findings, para. 45" },
  { group: "Information that didn't travel", figure: "27 of 33", text: "found a problem with how risk was assessed. In 14 of those, no assessment was done when one should have been.", detail: "Same 33 reviews.", ...UK16, page: "Para. 43" },
  { group: "Chances the reviewers named", figure: "24 of 33", text: "reviews described possible signs of abuse that an agency didn't recognize or ask about.", detail: "Same 33 reviews.", ...UK16, page: "Para. 44" },
  { group: "Chances the reviewers named", figure: "7 of 33", text: "named a missed opportunity to investigate or step in.", detail: "Same 33 reviews. A much smaller number, because it needed the reviewers to say so.", ...UK16, page: "Para. 44" },
  { group: "Violence before the killing", figure: "24 of 33", text: "perpetrators had a history of violence. In 7 of those 24 cases, no agency knew.", detail: "Same 33 reviews.", ...UK16, page: "Para. 34" },
  { group: "Contact with several agencies", figure: "31% and 13%", text: "of perpetrators were known as abusers to one or two kinds of agency, and to three or more.", detail: "Together 45% were known to at least one. The report says its figures aren't precise.", ...UK23, page: "p. 37" },
  { group: "What reviewers ask for", figure: "600", text: "recommendations came out of one set of UK reviews. Training was the most common subject.", detail: "Reviews from 2013 to 2016.", ...UK16, page: "Paras. 79 to 83" },
  { group: "Violence nobody reports", figure: "40% or 61%", text: "of partner violence in the US was reported to police in 2024, depending on which version of the same survey you use.", detail: "The government ran its old and new questionnaires side by side. The lower figure is from the new one.", source: "Bureau of Justice Statistics, October 2026", url: "https://bjs.ojp.gov/document/verncvsi24.pdf", page: "Reported to police table" },
];

export const SAN_DIEGO = { calls: 14979, deaths: 9, year: 2025, url: "https://www.sdcda.org/content/office/newsroom/tempDownloads/0b678b79-f868-4f4c-9cbb-b2fb33249f20_DV%20Awareness%20Month%20News%20Release%2010-01-26.pdf" };
