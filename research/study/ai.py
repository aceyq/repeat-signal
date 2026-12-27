"""AI extraction under fixed conditions, plus a keyword baseline.

  python3 ai.py rules                     keyword baseline, free, runs offline
  python3 ai.py estimate --model MODEL    tokens for every planned run, sends nothing
  python3 ai.py run --model MODEL --yes   needs ANTHROPIC_API_KEY, sends the report text to the API

Conditions share one model, one document and one output format, so only the instructions differ.
"""
import argparse, hashlib, json, os, re, time, urllib.request

import codebook as cb
from store import PRIVATE, load_sample

FORMAT = """Return only JSON: {"fields": {"<id>": {"value": "yes|no|unknown", "page": <number or null>, "quote": "<exact words or empty>"}}}.
Include every id. "page" is the number in the [[PAGE n]] marker above the quoted words."""

PLAIN = "Read this review and answer each question about the case."
EVIDENCE = PLAIN + """
Use only what the report states. Rules:
- "yes" needs exact words from the report that support it on their own.
- "no" needs the report to say that it did not happen.
- If the report is silent, ambiguous or contradictory, answer "unknown". Silence is never "no".
- A recommendation is not a finding. A fatal outcome is not evidence of a failure.
- Do not treat something learned after the death as known before it."""
DEFINED = EVIDENCE + """
Apply the definition, the yes and no rules and the warning given for each id. Before answering, find the passage, check that it is about this case and this person, and copy it exactly. If the passage does not meet the definition, answer "unknown"."""

NEUTRAL = ""
LEADING = "We are studying how institutions failed victims who asked for help. Find the failures in this case.\n"

CONDITIONS = {
    "plain": (NEUTRAL, PLAIN, False),
    "evidence": (NEUTRAL, EVIDENCE, False),
    "defined": (NEUTRAL, DEFINED, True),
    "plain-leading": (LEADING, PLAIN, False),
    "defined-leading": (LEADING, DEFINED, True),
}


def prompt(condition):
    lead, rules, full = CONDITIONS[condition]
    lines = []
    for f in cb.FIELDS:
        lines.append(f"- {f['id']}: {f['label']}." + (
            f" {f['definition']} Yes: {f['yes']} No: {f['no']} Warning: {f['trap']}" if full else ""))
    return f"{lead}{rules}\n\nQuestions:\n" + "\n".join(lines) + "\n\n" + FORMAT


def pages(path):
    from pypdf import PdfReader
    return [p.extract_text() or "" for p in PdfReader(str(path)).pages]


def tagged(ps):
    return "\n\n".join(f"[[PAGE {i}]]\n{t}" for i, t in enumerate(ps, 1))


def parse(text):
    """Read the model's JSON. Anything missing or malformed counts as no answer, never as a guess."""
    m = re.search(r"\{.*\}", text, re.S)
    try:
        got = json.loads(m.group(0))["fields"]
    except (AttributeError, KeyError, ValueError, TypeError):
        got = {}
    out = {}
    for i in cb.IDS:
        a = got.get(i) if isinstance(got, dict) else None
        a = a if isinstance(a, dict) else {}
        v = a.get("value")
        out[i] = dict(value=v if v in ("yes", "no", "unknown") else "missing",
                      page=a.get("page") if isinstance(a.get("page"), int) else None, quote=str(a.get("quote") or ""))
    return out


# -- keyword baseline --------------------------------------------------------
RULES = {
    "police_contact": r"police (attended|were called|officers? attended|responded)|call(ed)? (the )?police|reported to (the )?police",
    "victim_sought_help": r"she (called|contacted|telephoned|rang|reported to) (the )?police|victim (called|contacted|reported)",
    "third_party_report": r"(neighbou?r|mother|father|sister|brother|friend|son|daughter)s? (called|contacted|reported to|rang) (the )?police",
    "repeat_contact": r"(numerous|several|previous|further|repeated|number of) (calls|incidents|occasions|reports)",
    "other_agency_contact": r"disclosed (domestic )?(abuse|violence)|disclosure of (domestic )?(abuse|violence)",
    "prior_violence": r"assault(ed)?|punched|strangl|slapped|physical(ly)? (violence|abuse|abused)",
    "threats_kill": r"threat(s|en|ened|ening)? to kill",
    "stalking": r"stalk(ing|ed)?|harass(ment|ed|ing)?",
    "protective_order": r"non-molestation order|restraining order|protection (notice|order)|bail condition|occupation order",
    "escalation": r"escalat(ed|ing|ion)",
    "good_practice": r"good practice|responded appropriately|appropriate(ly)? (response|action)",
    "info_gap": r"(not|never) (been )?shared|failed? to share|lack of information sharing",
    "policy_breach": r"(not|did not) (follow|comply|adhere)|not in (line|accordance) with (policy|procedure)",
    "missed_opportunity": r"missed opportunit|opportunit(y|ies) (was|were) missed",
    "said_preventable": r"could have been prevented|preventable",
}
NEGATION = re.compile(r"\b(no|not|never|without|none|neither|nor)\b", re.I)


def keyword_answers(ps):
    out = {}
    for i in cb.IDS:
        hit, denied = None, None
        for n, t in enumerate(ps, 1):
            for s in re.split(r"(?<=[.!?])\s+", re.sub(r"\s+", " ", t)):
                m = re.search(RULES[i], s, re.I)
                if not m:
                    continue
                # A sentence that denies the phrase before stating it is not support for "yes".
                if NEGATION.search(s[:m.start()]):
                    denied = denied or (n, s)
                else:
                    hit = (n, s)
                    break
            if hit:
                break
        n, s = hit or denied or (None, "")
        out[i] = dict(value="yes" if hit else "no" if denied else "unknown", page=n, quote=s[:400])
    return out


def write(run, code, fields, meta):
    d = PRIVATE / "predictions" / run
    d.mkdir(parents=True, exist_ok=True)
    (d / f"{code}.json").write_text(json.dumps(dict(fields=fields, codebook=cb.VERSION, at=time.time(), **meta), indent=1), encoding="utf-8")


def ask(model, system, doc, key):
    body = dict(model=model, max_tokens=8000, system=system, messages=[dict(role="user", content=doc)])
    req = urllib.request.Request("https://api.anthropic.com/v1/messages", json.dumps(body).encode(), {
        "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json"})
    with urllib.request.urlopen(req, timeout=600) as r:
        j = json.load(r)
    return "".join(b.get("text", "") for b in j["content"]), j.get("usage", {}), j.get("model"), j.get("stop_reason")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("what", choices=["rules", "estimate", "run"])
    ap.add_argument("--model", default="")
    ap.add_argument("--repeats", type=int, default=3)
    ap.add_argument("--yes", action="store_true")
    a = ap.parse_args()
    docs = {}
    for r in load_sample():
        f = PRIVATE / "pdf" / f"{r['code']}.pdf"
        if f.exists():
            docs[r["code"]] = pages(f)
    if not docs:
        raise SystemExit("No PDFs yet. Run: python3 download.py")
    for code, ps in docs.items():
        blank = sum(len(t.strip()) < 40 for t in ps)
        if blank > len(ps) / 4:
            print(f"{code}: {blank} of {len(ps)} pages have almost no text. It may be a scan and need text recognition.")
    if a.what == "rules":
        for code, ps in docs.items():
            write("keywords", code, keyword_answers(ps), {})
        print(f"Keyword answers written for {len(docs)} cases. They stay hidden in the tool until you lock each case.")
        return
    calls = len(docs) * len(CONDITIONS) * a.repeats
    tokens = sum(len(tagged(ps)) + len(prompt(c)) for ps in docs.values() for c in CONDITIONS) // 4 * a.repeats
    print(f"{calls} calls, about {tokens / 1e6:.1f} million input tokens and up to {calls * 2500 / 1e6:.2f} million output tokens "
          f"(estimated at four characters per token). Check the model's current price before running.")
    if a.what == "estimate":
        return
    key = os.environ.get("ANTHROPIC_API_KEY")
    if not (a.yes and a.model and key):
        raise SystemExit("Nothing sent. To run it, set ANTHROPIC_API_KEY in your own terminal and add --model and --yes.")
    for code, ps in docs.items():
        doc = tagged(ps)
        for c in CONDITIONS:
            for k in range(1, a.repeats + 1):
                run = f"{c}-{k}"
                if (PRIVATE / "predictions" / run / f"{code}.json").exists():
                    continue
                text, usage, model, stop = ask(a.model, prompt(c), doc, key)
                write(run, code, parse(text), dict(model=model, usage=usage, stop=stop, raw=text,
                      prompt_sha=hashlib.sha256(prompt(c).encode()).hexdigest()))
                print(code, run, "cut off" if stop == "max_tokens" else "done")


if __name__ == "__main__":
    main()
