"""The codebook. The tool, the AI prompts, the scoring and CODEBOOK.md all read from here.

ASKED is what the reviewer answers. FIELDS is what gets scored: thirteen yes, no or unknown
statements, some of them worked out from an answer above so nobody has to say the same thing
twice. Change a definition only between stages, bump VERSION, and add a line to CHANGES.
"""

VERSION = "0.2"
CHANGES = [
    "0.1 (2026-12-26): first draft, written before any pilot case was coded.",
    "0.2 (2026-12-27): cut from 18 questions to 12 before any case was locked. Police contact, repeat contact and the "
    "number of contacts became one question, and who made contact became one question. Removed: escalation and policy "
    "breaches (too much interpretation), and the number of recommendations (not needed, and hard to count the same way "
    "twice). Stalking now depends on the report's own wording.",
]

VALUES = {
    "yes": "Yes",
    "no": "No, the report says so",
    "absent": "Not mentioned",
    "unclear": "Unclear or conflicting",
}

KNEW = {
    "agency": "An agency knew before the death",
    "private": "Only family, friends or others knew",
    "after": "It came out only after the death",
    "unclear": "The report does not make this clear",
}

COUNT = {
    "none": "None, the report says so",
    "absent": "Not mentioned",
    "one": "One",
    "many": "More than one",
    "some": "At least one, number unclear",
    "unclear": "Conflicting",
}
CONTACTED = ("one", "many", "some")

WHO = {
    "victim": "The victim",
    "other": "Someone else",
    "found": "Police or another agency noticed it",
    "never_victim": "The report says the victim never contacted police",
    "unstated": "Not stated",
}

LAST = {
    "week": "Within 7 days", "month": "8 to 30 days", "half_year": "31 days to 6 months", "year": "6 to 12 months",
    "older": "More than a year", "unknown": "Unknown",
}

Q = lambda **k: dict(kind="ynu", **k)
ASKED = [
    ("Contact with police", [
        dict(id="contact_count", kind="count", tier="essential",
             label="How many separate times did police deal with abuse between them before the death?",
             definition="Count occasions when police dealt with abuse, threats, stalking or violence between these two people.",
             yes="Any call, visit, report, arrest or check about this couple.",
             no="Choose 'None' only if the report states it.",
             trap="Several calls about one incident on one day are one occasion. Contact about something else does not count."),
        dict(id="who", kind="who", tier="essential", when="contact",
             label="Who brought it to police?", definition="Choose every one the report supports, across all occasions.",
             yes="The report attributes at least one contact to that person.", no="",
             trap="If a neighbor called and the victim then spoke to police, that is 'Someone else'."),
        dict(id="last_contact", kind="last", tier="secondary", when="contact",
             label="How long before the death was the last contact?", definition="From the last occasion counted above to the fatal incident.",
             yes="", no="", trap="Do not count calls about the fatal incident itself."),
    ]),
    ("Contact with others", [
        Q(id="other_agency_contact", tier="essential", label="Another agency was told about the abuse",
          definition="A health, social care, housing, court, probation or domestic abuse service was told about the abuse before the death.",
          yes="The abuse itself was disclosed to the agency or recorded by it.", no="The report says no other agency was told.",
          trap="Ordinary contact, such as a doctor's visit with no disclosure, is not a yes."),
    ]),
    ("Warning signs", [
        Q(id="prior_violence", tier="essential", knew=True, label="Earlier physical violence",
          definition="Physical violence by this person against the victim before the fatal incident.",
          yes="The report describes it as having happened or as having been alleged.", no="The report says there was none.",
          trap="If it was alleged and never settled, choose yes and write 'alleged' in the note."),
        Q(id="threats_kill", tier="essential", knew=True, label="Threats to kill",
          definition="This person threatened to kill the victim before the fatal incident.",
          yes="A threat to kill is described.", no="The report says there were no such threats.",
          trap="Threats of suicide and general threats are not a yes."),
        Q(id="stalking", tier="secondary", knew=True, label="The report calls it stalking or harassment",
          definition="The report itself uses a word such as stalking or harassment for this person's behavior toward the victim.",
          yes="The word is used about this case.", no="The report says there was no stalking or harassment.",
          trap="Do not decide for yourself that behavior amounts to stalking. Add a note instead."),
        Q(id="protective_order", tier="secondary", label="A protective order or bail condition",
          definition="A court order, police notice or bail condition meant to keep this person away from the victim, at any time before the death.",
          yes="It was granted, even if it later lapsed.", no="The report says none was sought or granted.",
          trap="An order that was discussed or refused is not a yes."),
    ]),
    ("What the reviewers concluded", [
        Q(id="good_practice", tier="essential", label="The review credits a response",
          definition="The review says at least one agency acted appropriately, well, or in line with policy.",
          yes="An explicit positive judgment about a response.", no="The review says no response was adequate.",
          trap="A neutral description of what an agency did is not praise."),
        Q(id="info_gap", tier="essential", label="The review finds information was not shared",
          definition="The review concludes that information held by one agency or team did not reach another that needed it.",
          yes="The review states it as a finding about this case.", no="The review says information was shared properly.",
          trap="A recommendation to 'improve information sharing' is not a finding that it failed here."),
        Q(id="missed_opportunity", tier="essential", label="The review names a missed opportunity",
          definition="The review itself says that a chance to act was missed or not taken in this case.",
          yes="The reviewers make the judgment.", no="The review says there were no missed opportunities.",
          trap="If only you think it was missed, choose 'Not mentioned' and use the note."),
        Q(id="said_preventable", tier="secondary", label="The review says the death could have been prevented",
          definition="The review's own statement about whether the death was preventable.",
          yes="It says the death could or might have been prevented.", no="It says the death could not have been prevented.",
          trap="'Predictable' and 'preventable' are different. Only code preventable here."),
    ]),
]
QUESTIONS = [q for _, qs in ASKED for q in qs]


def pick(i):
    return next(q for q in QUESTIONS if q["id"] == i)


FIELDS = [
    dict(id="police_contact", label="Police had earlier contact about abuse between them",
         definition=pick("contact_count")["definition"], yes="At least one occasion before the fatal incident.",
         no="The report says there was none.", trap=pick("contact_count")["trap"]),
    dict(id="repeat_contact", label="Police contact happened on more than one occasion",
         definition="Two or more separate occasions of police contact about abuse between them.",
         yes="Two or more clearly separate occasions.", no="The report shows exactly one occasion, or says there was none.",
         trap="Several calls about one incident on one day are one occasion."),
    dict(id="victim_sought_help", label="The victim contacted police",
         definition="The victim personally contacted police or emergency services about abuse by this person.",
         yes="The report attributes at least one contact to the victim.", no="The report says the victim never contacted police.",
         trap="If police came because someone else called, that is not a yes here."),
    dict(id="third_party_report", label="Someone else raised a concern with police",
         definition="A relative, neighbor, friend or worker told police about abuse between these two people.",
         yes="At least one such report before the fatal incident.", no="The report says nobody raised a concern with police.",
         trap="Concerns that people kept to themselves until the review are not a yes."),
] + [q for q in QUESTIONS if q["kind"] == "ynu"]
IDS = [f["id"] for f in FIELDS]


def derive(answers):
    """The thirteen scored values, worked out from the twelve answers."""
    count = answers.get("contact_count", {}).get("value")
    who = set(answers.get("who", {}).get("value") or [])
    contact = count in CONTACTED
    settled = {"none": "no", "absent": "absent", "unclear": "unclear"}
    out = dict(
        police_contact="yes" if contact else settled.get(count),
        repeat_contact={"many": "yes", "one": "no", "some": "unclear"}.get(count) or settled.get(count),
        victim_sought_help=("yes" if "victim" in who else "no" if "never_victim" in who else "absent") if contact else settled.get(count),
        third_party_report=("yes" if "other" in who else "absent") if contact else settled.get(count))
    for q in QUESTIONS:
        if q["kind"] == "ynu":
            out[q["id"]] = answers.get(q["id"], {}).get("value")
    return out


CONTACT_COLUMNS = {"date": "Date, as written", "by": "Who made contact", "response": "What police did", "page": "Page"}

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

# The same list for every case. It holds words for good responses as well as failures.
SEARCH_TERMS = ["police", "999", "incident", "disclos", "assault", "threat", "harass", "stalk", "order", "bail",
                "good practice", "appropriate", "shar", "opportunit", "prevent"]


def markdown():
    out = [f"# Codebook, version {VERSION}", "",
           "Generated from `codebook.py`. Run `python3 codebook.py > CODEBOOK.md` after a change.", "",
           "Code what the report says, not what you think happened. The unit is one review.", "",
           "| Answer | Use it when |", "| --- | --- |",
           "| Yes | The report supports it, and you can cite a page |",
           "| No, the report says so | The report states that it did not happen, and you can cite a page |",
           "| Not mentioned | You read the relevant sections and searched, and the report is silent |",
           "| Unclear or conflicting | The report is ambiguous, or contradicts itself |", "",
           "Silence is never a no. Both of the last two count as unknown when the AI is scored."]
    for name, qs in ASKED:
        out += ["", f"## {name}"]
        for q in qs:
            out += ["", f"### {q['label']}", "", f"`{q['id']}`, {q['tier']}. {q['definition']}", ""]
            if q["kind"] != "ynu":
                opts = {"count": COUNT, "who": WHO, "last": LAST}[q["kind"]]
                out.append("- **Answers:** " + "; ".join(opts.values()) + ".")
            if q["yes"]:
                out.append(f"- **{'Counts' if q['kind'] != 'ynu' else 'Yes'}:** {q['yes']}")
            if q["no"]:
                out.append(f"- **No:** {q['no']}")
            out.append(f"- **Watch for:** {q['trap']}")
            if q.get("when"):
                out.append("- **Asked only if** police had at least one contact.")
            if q.get("knew"):
                out.append("- **If yes, also record who knew before the death.**")
    out += ["", "## What gets scored", "",
            "The AI answers thirteen statements with yes, no or unknown: " + ", ".join(f"`{i}`" for i in IDS) +
            ". The first four are worked out from the two questions about police contact.", "", "## Changes", ""]
    return "\n".join(out + [f"- {c}" for c in CHANGES])


if __name__ == "__main__":
    print(markdown())
