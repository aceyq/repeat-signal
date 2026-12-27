"""The codebook. The tool, the AI prompts, the scoring and CODEBOOK.md all read from here.

Change a definition only between stages, bump VERSION, and add a line to CHANGES.
"""

VERSION = "0.1"
CHANGES = ["0.1 (2026-12-26): first draft, written before any pilot case was coded."]

VALUES = {
    "yes": "Yes",
    "no": "No, the report says so",
    "absent": "Unknown: not mentioned",
    "unclear": "Unknown: unclear or conflicting",
    "na": "Not applicable",
}

KNEW = {
    "agency": "An agency knew before the death",
    "private": "Only family, friends or others knew",
    "after": "It came out only after the death",
    "unclear": "The report does not make this clear",
}

GROUPS = [
    ("Contact before the death", [
        dict(id="police_contact", label="Police had earlier contact about abuse",
             definition="Before the fatal incident, police dealt with either person about abuse, threats, stalking or violence between these two people.",
             yes="A call, visit, report, arrest or check about this couple, however it was recorded.",
             no="The report states there was no earlier police contact about abuse between them.",
             trap="Police contact about something else, or about a different partner, is not a yes. Put it in the note."),
        dict(id="victim_sought_help", label="The victim asked police for help",
             definition="The victim personally contacted police or emergency services about abuse by this person.",
             yes="The report attributes at least one contact to the victim.",
             no="The report says the victim never contacted police.",
             trap="If police came because someone else called, that belongs in the next question."),
        dict(id="third_party_report", label="Someone else raised a concern with police",
             definition="A relative, neighbor, friend, worker or agency told police about abuse between these two people.",
             yes="At least one such report before the fatal incident.",
             no="The report says nobody raised a concern with police.",
             trap="Concerns that people kept to themselves until the review are not a yes."),
        dict(id="repeat_contact", label="Police contact happened on more than one occasion",
             definition="Two or more separate occasions of police contact about abuse between them, before the fatal incident.",
             yes="Two or more dated or clearly separate occasions.",
             no="The report shows exactly one occasion, or says there was none.",
             trap="Several calls about one incident on one day count as one occasion."),
        dict(id="other_agency_contact", label="Another agency was told about the abuse",
             definition="A health, social care, housing, court, probation or domestic abuse service was told about abuse by this person before the death.",
             yes="The abuse itself was disclosed to or recorded by the agency.",
             no="The report says no other agency was told.",
             trap="Ordinary contact, such as a doctor's visit with no disclosure, is not a yes."),
    ]),
    ("Warning signs", [
        dict(id="prior_violence", label="Earlier physical violence", knew=True,
             definition="Physical violence by this person against the victim before the fatal incident.",
             yes="The report describes it as having happened or as having been reported.",
             no="The report says there was no earlier physical violence.",
             trap="If it was alleged and never settled, code yes and write 'alleged' in the note."),
        dict(id="threats_kill", label="Threats to kill", knew=True,
             definition="This person threatened to kill the victim before the fatal incident.",
             yes="A threat to kill is described.", no="The report says there were no such threats.",
             trap="Threats of suicide or general threats are not a yes."),
        dict(id="stalking", label="Stalking or harassment", knew=True,
             definition="Following, monitoring, unwanted contact or turning up, by this person against the victim.",
             yes="The report names stalking or harassment, or describes repeated behavior of this kind.",
             no="The report says there was none.",
             trap="One unwanted visit is not enough on its own. Use 'unclear' and add a note."),
        dict(id="protective_order", label="A protective order or bail condition", knew=True,
             definition="A court order, police notice or bail condition meant to keep this person away from the victim, at any time before the death.",
             yes="It was granted, even if it later lapsed.", no="The report says none was sought or granted.",
             trap="An order that was discussed or refused is not a yes."),
        dict(id="escalation", label="The abuse was getting worse", knew=True,
             definition="The report itself says the abuse was becoming more frequent or more serious.",
             yes="The reviewers use words such as escalating, increasing or worsening.",
             no="The report says there was no escalation.",
             trap="Do not work this out from the dates yourself. That is hindsight."),
    ]),
    ("How institutions responded, in the reviewers' words", [
        dict(id="good_practice", label="The review credits a response",
             definition="The review says at least one agency acted appropriately, well, or in line with policy.",
             yes="An explicit positive judgment about a response.",
             no="The review says no response was adequate.",
             trap="A neutral description of what an agency did is not praise."),
        dict(id="info_gap", label="The review finds information was not shared",
             definition="The review concludes that information held by one agency or team did not reach another that needed it.",
             yes="The review states it as a finding about this case.",
             no="The review says information was shared properly.",
             trap="A recommendation to 'improve information sharing' is not a finding that it failed here."),
        dict(id="policy_breach", label="The review finds a policy was not followed",
             definition="The review says an agency did not follow its own policy, procedure or legal duty in this case.",
             yes="A named or clearly described procedure was not followed.",
             no="The review says procedures were followed.",
             trap="'Could have done more' is not a breach."),
        dict(id="missed_opportunity", label="The review names a missed opportunity",
             definition="The review itself says there was a missed opportunity, or that a chance to act was not taken, in this case.",
             yes="The reviewers make the judgment.", no="The review says there were no missed opportunities.",
             trap="If only you think it was missed, code 'absent' and use the note. Do not infer it from the outcome."),
        dict(id="said_preventable", label="The review says the death could have been prevented",
             definition="The review's own statement about whether the death was preventable.",
             yes="It says the death could or might have been prevented.",
             no="It says the death could not have been prevented.",
             trap="'Predictable' and 'preventable' are different. Only code preventable here."),
    ]),
]

FIELDS = [f for _, fields in GROUPS for f in fields]
IDS = [f["id"] for f in FIELDS]

EXTRAS = [
    dict(id="contact_count", label="How many separate police contacts?", options={
        "none": "None documented", "exact": "The report gives a number", "minimum": "At least this many",
        "not_given": "There was contact, but no usable count"}, number=True),
    dict(id="last_contact", label="How long before the death was the last police contact?", options={
        "same_day": "The same day", "week": "1 to 7 days", "month": "8 to 30 days", "half_year": "31 to 180 days",
        "year": "181 to 365 days", "older": "More than a year", "unknown": "Unknown", "na": "No contact documented"}),
    dict(id="recommendations", label="How many recommendations does the review make?", options={
        "exact": "This many", "unclear": "Cannot be counted reliably"}, number=True),
]

CONTACT_COLUMNS = {
    "date": "Date, as written", "by": "Who made contact", "to": "Agency", "reported": "What was reported",
    "response": "What the agency did", "learned": "Known at the time, or only later?", "page": "Page",
}

ERROR_TYPES = {
    "overstated": "Overstated a failure",
    "negligence": "Inferred negligence without evidence",
    "silence": "Treated silence as proof nothing happened",
    "ambiguous": "Misread ambiguous wording",
    "hindsight": "Confused what was known then with what was learned later",
    "invented_link": "Connected events the report does not connect",
    "recommendation": "Treated a recommendation as a finding",
    "quote_mismatch": "Its quote does not support its answer",
    "missed": "Missed something the report says",
    "mine": "The AI was right and I was wrong",
    "definition": "The definition is the problem",
    "other": "Something else",
}

SEARCH_TERMS = ["police", "999", "call", "report", "incident", "threat", "stalk", "harass", "order", "bail",
                "missed", "opportunit", "shar", "good practice", "prevent"]


def markdown():
    out = [f"# Codebook, version {VERSION}", "",
           "Generated from `codebook.py`. Run `python3 codebook.py > CODEBOOK.md` after a change.", "",
           "Code what the report says, not what you think happened. The unit is one review.", "",
           "| Answer | Use it when |", "| --- | --- |",
           "| Yes | The report supports it, and you can cite a page |",
           "| No, the report says so | The report states that it did not happen, and you can cite a page |",
           "| Unknown: not mentioned | You read the relevant sections and searched, and the report is silent |",
           "| Unknown: unclear or conflicting | The report is ambiguous, or contradicts itself |",
           "| Not applicable | The question cannot apply to this case |", "",
           "Silence is never a no."]
    for name, fields in GROUPS:
        out += ["", f"## {name}"]
        for f in fields:
            out += ["", f"### {f['label']}", "", f"`{f['id']}`: {f['definition']}", "",
                    f"- **Yes:** {f['yes']}", f"- **No:** {f['no']}", f"- **Watch for:** {f['trap']}"]
            if f.get("knew"):
                out.append("- **If yes, also record who knew before the death.**")
    out += ["", "## Changes", ""] + [f"- {c}" for c in CHANGES]
    return "\n".join(out)


if __name__ == "__main__":
    print(markdown())
