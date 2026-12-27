# Codebook, version 0.1

Generated from `codebook.py`. Run `python3 codebook.py > CODEBOOK.md` after a change.

Code what the report says, not what you think happened. The unit is one review.

| Answer | Use it when |
| --- | --- |
| Yes | The report supports it, and you can cite a page |
| No, the report says so | The report states that it did not happen, and you can cite a page |
| Unknown: not mentioned | You read the relevant sections and searched, and the report is silent |
| Unknown: unclear or conflicting | The report is ambiguous, or contradicts itself |
| Not applicable | The question cannot apply to this case |

Silence is never a no.

## Contact before the death

### Police had earlier contact about abuse

`police_contact`: Before the fatal incident, police dealt with either person about abuse, threats, stalking or violence between these two people.

- **Yes:** A call, visit, report, arrest or check about this couple, however it was recorded.
- **No:** The report states there was no earlier police contact about abuse between them.
- **Watch for:** Police contact about something else, or about a different partner, is not a yes. Put it in the note.

### The victim asked police for help

`victim_sought_help`: The victim personally contacted police or emergency services about abuse by this person.

- **Yes:** The report attributes at least one contact to the victim.
- **No:** The report says the victim never contacted police.
- **Watch for:** If police came because someone else called, that belongs in the next question.

### Someone else raised a concern with police

`third_party_report`: A relative, neighbor, friend, worker or agency told police about abuse between these two people.

- **Yes:** At least one such report before the fatal incident.
- **No:** The report says nobody raised a concern with police.
- **Watch for:** Concerns that people kept to themselves until the review are not a yes.

### Police contact happened on more than one occasion

`repeat_contact`: Two or more separate occasions of police contact about abuse between them, before the fatal incident.

- **Yes:** Two or more dated or clearly separate occasions.
- **No:** The report shows exactly one occasion, or says there was none.
- **Watch for:** Several calls about one incident on one day count as one occasion.

### Another agency was told about the abuse

`other_agency_contact`: A health, social care, housing, court, probation or domestic abuse service was told about abuse by this person before the death.

- **Yes:** The abuse itself was disclosed to or recorded by the agency.
- **No:** The report says no other agency was told.
- **Watch for:** Ordinary contact, such as a doctor's visit with no disclosure, is not a yes.

## Warning signs

### Earlier physical violence

`prior_violence`: Physical violence by this person against the victim before the fatal incident.

- **Yes:** The report describes it as having happened or as having been reported.
- **No:** The report says there was no earlier physical violence.
- **Watch for:** If it was alleged and never settled, code yes and write 'alleged' in the note.
- **If yes, also record who knew before the death.**

### Threats to kill

`threats_kill`: This person threatened to kill the victim before the fatal incident.

- **Yes:** A threat to kill is described.
- **No:** The report says there were no such threats.
- **Watch for:** Threats of suicide or general threats are not a yes.
- **If yes, also record who knew before the death.**

### Stalking or harassment

`stalking`: Following, monitoring, unwanted contact or turning up, by this person against the victim.

- **Yes:** The report names stalking or harassment, or describes repeated behavior of this kind.
- **No:** The report says there was none.
- **Watch for:** One unwanted visit is not enough on its own. Use 'unclear' and add a note.
- **If yes, also record who knew before the death.**

### A protective order or bail condition

`protective_order`: A court order, police notice or bail condition meant to keep this person away from the victim, at any time before the death.

- **Yes:** It was granted, even if it later lapsed.
- **No:** The report says none was sought or granted.
- **Watch for:** An order that was discussed or refused is not a yes.
- **If yes, also record who knew before the death.**

### The abuse was getting worse

`escalation`: The report itself says the abuse was becoming more frequent or more serious.

- **Yes:** The reviewers use words such as escalating, increasing or worsening.
- **No:** The report says there was no escalation.
- **Watch for:** Do not work this out from the dates yourself. That is hindsight.
- **If yes, also record who knew before the death.**

## How institutions responded, in the reviewers' words

### The review credits a response

`good_practice`: The review says at least one agency acted appropriately, well, or in line with policy.

- **Yes:** An explicit positive judgment about a response.
- **No:** The review says no response was adequate.
- **Watch for:** A neutral description of what an agency did is not praise.

### The review finds information was not shared

`info_gap`: The review concludes that information held by one agency or team did not reach another that needed it.

- **Yes:** The review states it as a finding about this case.
- **No:** The review says information was shared properly.
- **Watch for:** A recommendation to 'improve information sharing' is not a finding that it failed here.

### The review finds a policy was not followed

`policy_breach`: The review says an agency did not follow its own policy, procedure or legal duty in this case.

- **Yes:** A named or clearly described procedure was not followed.
- **No:** The review says procedures were followed.
- **Watch for:** 'Could have done more' is not a breach.

### The review names a missed opportunity

`missed_opportunity`: The review itself says there was a missed opportunity, or that a chance to act was not taken, in this case.

- **Yes:** The reviewers make the judgment.
- **No:** The review says there were no missed opportunities.
- **Watch for:** If only you think it was missed, code 'absent' and use the note. Do not infer it from the outcome.

### The review says the death could have been prevented

`said_preventable`: The review's own statement about whether the death was preventable.

- **Yes:** It says the death could or might have been prevented.
- **No:** It says the death could not have been prevented.
- **Watch for:** 'Predictable' and 'preventable' are different. Only code preventable here.

## Changes

- 0.1 (2026-12-26): first draft, written before any pilot case was coded.
