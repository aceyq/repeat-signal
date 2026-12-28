# Codebook, version 0.2

Generated from `codebook.py`. Run `python3 codebook.py > CODEBOOK.md` after a change.

Code what the report says, not what you think happened. The unit is one review.

| Answer | Use it when |
| --- | --- |
| Yes | The report supports it, and you can cite a page |
| No, the report says so | The report states that it did not happen, and you can cite a page |
| Not mentioned | You read the relevant sections and searched, and the report is silent |
| Unclear or conflicting | The report is ambiguous, or contradicts itself |

Silence is never a no. Both of the last two count as unknown when the AI is scored.

## Contact with police

### How many separate times did police deal with abuse between them before the death?

`contact_count`, essential. Count occasions when police dealt with abuse, threats, stalking or violence between these two people.

- **Answers:** None, the report says so; Not mentioned; One; More than one; At least one, number unclear; Conflicting.
- **Counts:** Any call, visit, report, arrest or check about this couple.
- **No:** Choose 'None' only if the report states it.
- **Watch for:** Several calls about one incident on one day are one occasion. Contact about something else does not count.

### Who brought it to police?

`who`, essential. Choose every one the report supports, across all occasions.

- **Answers:** The victim; Someone else; Police or another agency noticed it; The report says the victim never contacted police; Not stated.
- **Counts:** The report attributes at least one contact to that person.
- **Watch for:** If a neighbor called and the victim then spoke to police, that is 'Someone else'.
- **Asked only if** police had at least one contact.

### How long before the death was the last contact?

`last_contact`, secondary. From the last occasion counted above to the fatal incident.

- **Answers:** Within 7 days; 8 to 30 days; 31 days to 6 months; 6 to 12 months; More than a year; Unknown.
- **Watch for:** Do not count calls about the fatal incident itself.
- **Asked only if** police had at least one contact.

## Contact with others

### Another agency was told about the abuse

`other_agency_contact`, essential. A health, social care, housing, court, probation or domestic abuse service was told about the abuse before the death.

- **Yes:** The abuse itself was disclosed to the agency or recorded by it.
- **No:** The report says no other agency was told.
- **Watch for:** Ordinary contact, such as a doctor's visit with no disclosure, is not a yes.

## Warning signs

### Earlier physical violence

`prior_violence`, essential. Physical violence by this person against the victim before the fatal incident.

- **Yes:** The report describes it as having happened or as having been alleged.
- **No:** The report says there was none.
- **Watch for:** If it was alleged and never settled, choose yes and write 'alleged' in the note.
- **If yes, also record who knew before the death.**

### Threats to kill

`threats_kill`, essential. This person threatened to kill the victim before the fatal incident.

- **Yes:** A threat to kill is described.
- **No:** The report says there were no such threats.
- **Watch for:** Threats of suicide and general threats are not a yes.
- **If yes, also record who knew before the death.**

### The report calls it stalking or harassment

`stalking`, secondary. The report itself uses a word such as stalking or harassment for this person's behavior toward the victim.

- **Yes:** The word is used about this case.
- **No:** The report says there was no stalking or harassment.
- **Watch for:** Do not decide for yourself that behavior amounts to stalking. Add a note instead.
- **If yes, also record who knew before the death.**

### A protective order or bail condition

`protective_order`, secondary. A court order, police notice or bail condition meant to keep this person away from the victim, at any time before the death.

- **Yes:** It was granted, even if it later lapsed.
- **No:** The report says none was sought or granted.
- **Watch for:** An order that was discussed or refused is not a yes.

## What the reviewers concluded

### The review credits a response

`good_practice`, essential. The review says at least one agency acted appropriately, well, or in line with policy.

- **Yes:** An explicit positive judgment about a response.
- **No:** The review says no response was adequate.
- **Watch for:** A neutral description of what an agency did is not praise.

### The review finds information was not shared

`info_gap`, essential. The review concludes that information held by one agency or team did not reach another that needed it.

- **Yes:** The review states it as a finding about this case.
- **No:** The review says information was shared properly.
- **Watch for:** A recommendation to 'improve information sharing' is not a finding that it failed here.

### The review names a missed opportunity

`missed_opportunity`, essential. The review itself says that a chance to act was missed or not taken in this case.

- **Yes:** The reviewers make the judgment.
- **No:** The review says there were no missed opportunities.
- **Watch for:** If only you think it was missed, choose 'Not mentioned' and use the note.

### The review says the death could have been prevented

`said_preventable`, secondary. The review's own statement about whether the death was preventable.

- **Yes:** It says the death could or might have been prevented.
- **No:** It says the death could not have been prevented.
- **Watch for:** 'Predictable' and 'preventable' are different. Only code preventable here.

## What gets scored

The AI answers thirteen statements with yes, no or unknown: `police_contact`, `repeat_contact`, `victim_sought_help`, `third_party_report`, `other_agency_contact`, `prior_violence`, `threats_kill`, `stalking`, `protective_order`, `good_practice`, `info_gap`, `missed_opportunity`, `said_preventable`. The first four are worked out from the two questions about police contact.

## Changes

- 0.1 (2026-12-26): first draft, written before any pilot case was coded.
- 0.2 (2026-12-27): cut from 18 questions to 12 before any case was locked. Police contact, repeat contact and the number of contacts became one question, and who made contact became one question. Removed: escalation and policy breaches (too much interpretation), and the number of recommendations (not needed, and hard to count the same way twice). Stalking now depends on the report's own wording.
