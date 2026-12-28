"""Reads one review and answers each field with the sentence and page that support it.

Every answer is yes, no, conflicting or unknown. "unknown" means the rules found too little.
It never means that something did not happen.
"""
import re, unicodedata

from codes import FIELDS

HEAD = [
    ("skip", r"terms of reference|glossary|abbreviations|definitions?|contents|appendix|appendices|annex|bibliography|references|methodology|dissemination|confidentiality|equality and diversity|parallel reviews|scope of the review|purpose of the review|key lines of enquiry|review panel|contributors"),
    ("ask", r"recommendations?|action plan"),
    ("body", r"overview|background|chronology|narrative|the facts|facts|introduction|analysis|conclusions?|lessons (?:to be )?learn(?:ed|t)|lessons identified|key issues|findings|executive summary|summary|family history|good practice|information (?:known|relating)|agency (?:involvement|contact)s?"),
]
HEAD = [(k, re.compile(rf"^(?:section |part |chapter )?[\dA-Z]{{0,2}}[\d.\s:)–-]*(?:the |key )?(?:{p})\b[^.]{{0,40}}$", re.I)) for k, p in HEAD]
ASKING = re.compile(r"\?|\bwhether\b|\bif there (?:was|were)\b|\bto (?:establish|identify|consider|examine|determine) (?:any|what|how|if)\b|is defined as|definition of|the review (?:will|should|must)|terms of reference|\bensure\b|\bin order to\b", re.I)
# Names of forms and teams contain the very words we look for, so they are taken out before matching.
TITLES = re.compile(r"(?:domestic (?:abuse|violence)|DA)[,\s]*(?:and |& )?stalking[^.;)]{0,60}(?:violence|abuse|harassment|DASH)|\bS-?DASH\b|stalking (?:and|or|&) (?:harassment|honou?r)[^.;)]{0,30}(?:DASH|assessment|checklist|model)|prison offender manager|(?:economic|financial) abuse (?:is|includes|can)\b", re.I)
WORDS = dict(zip("two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty".split(), range(2, 21)))
NUM = r"(?<!hundred and )(?P<n>\d{1,3}|" + "|".join(WORDS) + r")"
KIND = r"(?:separate |different |further |previous |recorded |reported |domestic |abuse |violence |violent |related |police )*"
COUNT = [re.compile(p, re.I) for p in (
    rf"police (?:were|was|had been|officers (?:were|had been)|being) (?:called|contacted|involved|alerted)(?: out)?[^.;]{{0,60}}? (?:on|to) (?:at least |some |approximately |around |a total of |over )?{NUM} {KIND}(?:occasions|incidents|times|call)",
    rf"police (?:had )?(?:attended|responded to|received|recorded|dealt with)[^.;]{{0,40}}? (?:at least |some |approximately |around |a total of |over )?{NUM} {KIND}(?:occasions|incidents|times|calls|reports)",
    rf"(?:there (?:were|had been|have been)|a total of) (?:at least |some |approximately |around |a total of |over )?{NUM} {KIND}(?:incidents|calls|reports|contacts)[^.;]{{0,50}}(?:to|by|with|involving|attended by|reported to|recorded by) (?:the )?(?:\w+ ){{0,3}}police",
    rf"{NUM} {KIND}(?:incidents|calls|reports|occasions)[^.;]{{0,40}}(?:reported to|recorded by|attended by|made to|known to) (?:the )?(?:\w+ ){{0,3}}police",
)]


def clean(s):
    s = unicodedata.normalize("NFKC", s).translate({0x2019: "'", 0x2018: "'", 0x201c: '"', 0x201d: '"', 0xad: None})
    return re.sub(r"\s+", " ", s).strip()


def passages(pages):
    """Yields (page number, section, sentence). Contents pages and running headers are dropped."""
    lines = [[clean(x) for x in p.split("\n")] for p in pages]
    seen = {}
    for ls in lines:
        for x in {re.sub(r"\d+", "#", x) for x in ls if x}:
            seen[x] = seen.get(x, 0) + 1
    many = max(4, len(pages) // 3)
    where = "body"
    for n, ls in enumerate(lines, 1):
        if sum(bool(re.search(r"\.{4,}|…{2,}|(?:\. ){4,}", x)) for x in ls) > 3:
            continue
        run, out = [], []
        for x in ls:
            if not x or seen[re.sub(r"\d+", "#", x)] >= many:
                continue
            k = next((k for k, h in HEAD if len(x) < 70 and h.match(x)), None)
            if k:
                out.append((where, " ".join(run)))
                run, where = [], k
            run.append(x)
        out.append((where, " ".join(run)))
        for sec, text in out:
            for s in re.split(r"(?<=[.!?;])\s+(?=[A-Z\"'(\d•])", text):
                if len(s) > 25:
                    yield n, sec, s


def count(ps):
    """The largest stated number of police contacts. Years, ages and dates never reach here as counts."""
    best = None
    for n, sec, s in ps:
        if sec != "body" or ASKING.search(s):
            continue
        for r in COUNT:
            for m in r.finditer(s):
                w = m["n"].lower()
                v = WORDS.get(w) or int(w)
                if 2 <= v <= 100 and (best is None or v > best[0]):
                    best = (v, n, s)
    return best


def read(pages):
    ps = list(passages(pages))
    usable = sum(len(p) for p in pages) / max(1, len(pages)) >= 300 and len(pages) >= 5
    out = {}
    for f, d in FIELDS.items():
        a = dict(value="unknown", n=0, page=None, quote="", against_page=None, against="", number=None)
        out[f] = a
        if not usable:
            a["why"] = "too little readable text"
            continue
        if f == "police_count":
            c = count(ps)
            if c:
                a.update(value="yes", n=1, number=c[0], page=c[1], quote=c[2])
            continue
        yes, no = [re.compile(x, re.I) for x in d["yes"]], [re.compile(x, re.I) for x in d["no"]]
        hits, denied = [], []
        for n, sec, s in ps:
            if sec != "body" or ASKING.search(s):
                continue
            t = TITLES.sub(" ", s)
            if any(r.search(t) for r in no):
                denied.append((n, s))
            elif any(r.search(t) for r in yes):
                hits.append((n, s))
        a["n"] = len(hits)
        if hits:
            a["page"], a["quote"] = hits[0]
        if denied:
            a["against_page"], a["against"] = denied[0]
        if len(hits) >= d["need"]:
            a["value"] = "conflicting" if len(denied) >= len(hits) else "yes"
        elif hits and denied:
            a["value"] = "conflicting"
        elif denied:
            a["value"] = "no"
    return out


def body_text(pages):
    return " ".join(s for _, sec, s in passages(pages) if sec == "body")
