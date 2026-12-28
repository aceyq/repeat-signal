"""What the pipeline measures, and where each measure comes from.

LABELS were assigned by hand at the Home Office when each review was uploaded.
FIELDS are read from the PDF by rules.py. Those with a `label` can be scored against it.
Those without one cannot be scored, so they are only ever reported as counts of quoted passages.
"""
P = "Perpetrator - "
KNOWN = " as a domestic abuse perpetrator"

AGENCIES = {
    "police": "police", "social_services": "social services", "health": "health services",
    "mental_health": "mental health services", "abuse_support": "idva or other domestic abuse support service",
    "probation": "probation services", "housing": "housing services", "school": "school",
}
LABELS = {
    **{f"known_{k}": f"{P}known to {v}{KNOWN}" for k, v in AGENCIES.items()},
    "known_agencies": f"{P}known to agencies{KNOWN}",
    "known_family": f"{P}known to family{KNOWN}",
    "known_friends": f"{P}known to friends{KNOWN}",
    "known_work": f"{P}known to workplace (employer){KNOWN}",
    "known_others": f"{P}known to others{KNOWN}",
    "marac_heard": "Victim - case heard at marac before homicide",
    "on_probation": f"{P}supervised by probation services",
    "perp_suicide": f"{P}died by suicide",
    "separation": "Aggravating factors - separation",
    "coercive_control": "Aggravating factors - coercive or controlling behaviour",
    "stalking": "Aggravating factors - stalking",
    "economic_abuse": "Aggravating factors - economic abuse",
    "rec_multi_agency": "DHR process - multi agency working recommendation themes",
    "rec_records": "DHR process - record keeping recommendation themes",
    "rec_risk": "DHR process - identification of risk recommendation themes",
    "rec_training": "DHR process - training recommendation themes",
    "rec_policy": "DHR process - policy recommendation themes",
    "rec_awareness": "DHR process - awareness raising recommendation themes",
    "victim_suicide": "Victim - died by suicide",
}
CATEGORIES = {
    "partner_homicide": "Intimate-partner homicide",
    "not_ruled": "Not ruled as homicide or suicide (neglect/ negligence)",
}
YEARS = ["2004,2010", "2011,2015"] + [f"{y},{y}" for y in range(2016, 2027)]
THEMES = ["rec_multi_agency", "rec_records", "rec_risk", "rec_training", "rec_policy", "rec_awareness"]

HIM = r"(?:\bhe\b|\bhis\b|\bhim\b|perpetrator|husband|partner|adult [ab]\b|\bmr\b)"
# `need` is how many separate passages it takes to answer yes. Each was set where agreement (kappa) with
# the Home Office labels was highest on the "build" reviews, before any held-out review was scored.
FIELDS = {
    # -- scored against the Home Office label of the same name -----------------
    "known_police": dict(
        label="known_police", name="Police already knew of abuse by him",
        yes=[r"police[^.]{0,120}(?:domestic (?:abuse|violence|incident|dispute|assault)|assault(?:ed|ing)?\b)",
             r"(?:domestic (?:abuse|violence|incident|dispute)|assault(?:ed|ing)?\b)[^.]{0,120}\bpolice\b(?:[^.]{0,40}(?:attend|called|report|record))?",
             r"\bDASH\b[^.]{0,80}(?:police|officer)|(?:police|officer)s?[^.]{0,80}\bDASH\b"],
        no=[r"(?:no|not|never)\b[^.]{0,60}(?:known to|reported to|contact with|involvement (?:with|of|from))[^.]{0,30}police",
            r"\bno (?:previous |prior |other |recorded |reported |known )*(?:reports?|records?|contact|incidents?|history|calls|information|knowledge|involvement|allegations?|evidence)\b[^.]{0,80}(?:police|domestic|assault)",
            r"police[^.]{0,40}(?:had|have|held|hold) no\b"],
        need=3),
    "marac_heard": dict(
        label="marac_heard", name="Case was heard at a multi-agency risk meeting",
        yes=[r"(?:heard|discussed|presented|considered|listed)[^.]{0,30}\b(?:at|by|to|in)\b[^.]{0,20}\bMARAC\b", r"\bMARAC\b[^.]{0,40}(?:was held|took place|heard|discussed|met on)",
             r"MARAC meeting (?:on|in|was|agreed|noted|heard)"],
        no=[r"(?:not|never|no)\b[^.]{0,60}\bMARAC\b"], need=2),
    "on_probation": dict(
        label="on_probation", name="He was supervised by probation",
        yes=[r"(?:offender manager|probation officer|supervis(?:ed|ion)[^.]{0,30}probation|probation[^.]{0,30}supervis|community order|suspended sentence|(?:released |release )on licence)"],
        no=[r"(?:not|never|no)\b[^.]{0,40}(?:known to|contact with|involvement)[^.]{0,20}probation"], need=2),
    "stalking": dict(
        label="stalking", name="Stalking", yes=[r"\bstalk(?:ed|ing|er|s)?\b"], no=[r"no (?:evidence|report|record)[^.]{0,30}stalking"], need=2),
    "coercive_control": dict(
        label="coercive_control", name="Coercive or controlling behaviour",
        yes=[r"\bcoerciv", r"controlling (?:behaviour|and|relationship|towards|over|partner|man|her)", r"\b(?:he|perpetrator) (?:was|is|had been|became) (?:very |increasingly |quite )?controlling"],
        no=[r"no (?:evidence|report|record|indication|sign)[^.]{0,40}(?:coerciv|controlling)"], need=3),
    "separation": dict(
        label="separation", name="Separation, or an attempt to separate",
        yes=[r"\bseparat(?:ed|ion|ing)\b", r"(?:end(?:ed|ing)?|finish(?:ed)?) (?:the|their|her) (?:relationship|marriage)", r"relationship (?:had |has |was )?(?:ended\b|over\b|broke(?:n)? down)",
             r"\b(?:leave|leaving|left) (?:him|the relationship|her husband|her partner)\b", r"\bestranged\b|\bdivorce\b"], no=[], need=2),
    "economic_abuse": dict(
        label="economic_abuse", name="Economic abuse",
        yes=[r"\b(?:economic|financial(?:ly)?) (?:abus|control|coerc|exploit)", r"control(?:led|ling|s)? (?:of |over )?(?:her |the |their |all )?(?:finances|money|bank)"],
        no=[r"no (?:evidence|report|record|indication)[^.]{0,30}(?:economic|financial) abuse"], need=1),
    # -- no reference exists, so these are never scored ------------------------
    "police_count": dict(label=None, name="The review states how many police contacts there were", yes=[], no=[], need=1),
    "info_gap": dict(
        label=None, name="The review says information was not shared",
        yes=[r"(?:information|intelligence|concerns?|details?|referral)s? (?:was|were|had|has|is) (?:not|never) (?:been )?(?:shared|passed)", r"(?:police|gp|school|hospital|services?|teams?|council|trust|agency|agencies|probation|clinic|unit|practice|systems) (?:did|do|does) not (?:always )?share (?:the |this |any |that |their )?(?:information|intelligence)",
             r"(?:failure|failed|lack of|absence of|poor)[^.]{0,20}(?:to share|sharing)[^.]{0,20}information", r"(?:lack of|poor|insufficient|inadequate) information[- ]sharing"], no=[], need=1),
    "missed_opportunity": dict(
        label=None, name="The review calls something a missed opportunity",
        yes=[r"\b(?:was|were|is|as|represents?|represented|been|another|further|significant|clear|several|two|three|number of|a) (?:a |an )?(?:further |significant |clear )?missed opportunit(?:y|ies)",
             r"opportunit(?:y|ies)[^.]{0,60}(?:was|were|had been) missed"],
        no=[r"(?:no|not|possible|potential|potentially|could have been|may have been|might have been)\b[^.]{0,30}missed opportunit"], need=1),
    "good_practice": dict(
        label=None, name="The review credits an agency with good practice",
        yes=[r"\b(?:was|is|were|as|showed|shows|demonstrat\w+|example of|evidence of|identified) (?:an? )?(?:example of |evidence of |very |areas? of )?good practice", r"(?:is|was|are|were|should be) (?:to be )?commended"], no=[], need=1),
}
SCORED = [k for k, v in FIELDS.items() if v["label"]]
UNSCORED = [k for k, v in FIELDS.items() if not v["label"]]
