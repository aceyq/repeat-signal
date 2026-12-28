"""A third reader: a language model, asked in two independently written ways. It has never been run.

  python3 ask.py estimate                       how much text it would send. Sends nothing.
  python3 ask.py run --model MODEL --yes        sends text to a paid API, using ANTHROPIC_API_KEY from your terminal

It reads only the held-out reviews, so its score can sit beside the other two. Its answers go through the
same quote check, and an answer whose quote isn't on the page it names counts as unknown.
"""
import argparse, json, os, re, urllib.request

import checks
from codes import FIELDS, SCORED

SHAPE = """Return only JSON: {"<id>": {"value": "yes" | "no" | "unknown", "page": number or null, "quote": "exact words, or empty"}}.
"page" is the number in the [[PAGE n]] line above the quoted words. Copy the quote exactly."""
PROMPTS = {
    # Starts from the question and looks for support.
    "direct": """Answer each question about this review of a death. Say yes only when a sentence in the review supports it on its own.
Say no only when the review says it did not happen. Otherwise say unknown. Silence is unknown. A recommendation is not a finding.""",
    # Starts from doubt: tries to knock down its own answer before giving it.
    "doubting": """You check claims about this review of a death. For each claim, look first for reasons it might be false: it may describe
another person, a different relationship, an earlier period, a form's title, or a question the panel only planned to ask.
Say yes only if a sentence survives those objections. If the review denies the claim, say no. If you aren't sure, say unknown.""",
}


def prompt(name):
    return PROMPTS[name] + "\n\n" + "\n".join(f"{f}: {FIELDS[f]['name']}" for f in SCORED) + "\n\n" + SHAPE


def tagged(pages):
    return "\n\n".join(f"[[PAGE {n}]]\n{t}" for n, t in enumerate(pages, 1))


def parse(text, pages):
    """Anything missing, malformed or misquoted becomes unknown. Nothing is guessed or repaired."""
    try:
        got = json.loads(re.search(r"\{.*\}", text, re.S).group(0))
    except (AttributeError, ValueError):
        got = {}
    out = {}
    for f in SCORED:
        a = got.get(f) if isinstance(got, dict) and isinstance(got.get(f), dict) else {}
        v, page, quote = a.get("value"), a.get("page"), str(a.get("quote") or "")
        page = page if isinstance(page, int) else None
        yes, no = v == "yes", v == "no"
        one = dict(value=v if yes or no else "unknown", n=int(yes), page=page if yes else None, quote=quote if yes else "",
                   against_page=page if no else None, against=quote if no else "", number=None)
        if checks.check(pages, {f: one}):
            one.update(value="unknown", rejected=True)
        out[f] = one
    return out


def send(model, system, text, key):
    body = json.dumps(dict(model=model, max_tokens=4000, system=system, messages=[dict(role="user", content=text)])).encode()
    req = urllib.request.Request("https://api.anthropic.com/v1/messages", body, {"x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json"})
    with urllib.request.urlopen(req, timeout=600) as r:
        return "".join(b.get("text", "") for b in json.load(r)["content"])


def main(argv=None):
    import run, score
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("what", choices=["estimate", "run"])
    ap.add_argument("--model", default="")
    ap.add_argument("--yes", action="store_true")
    a = ap.parse_args(argv)
    files = [f for f in sorted((run.HOME / "text").glob("*.json")) if score.side(f.stem) == "held"]
    docs = {f.stem: json.loads(f.read_text(encoding="utf-8")) for f in files}
    size = sum(len(tagged(p)) + len(prompt(k)) for p in docs.values() for k in PROMPTS)
    print(f"{len(docs)} reviews, {len(docs) * len(PROMPTS)} calls, about {size / 4e6:.1f} million tokens sent. Look up the model's current price first.")
    key = os.environ.get("ANTHROPIC_API_KEY")
    if a.what == "estimate":
        return
    if not (a.yes and a.model and key):
        raise SystemExit("Nothing was sent. A run costs money and needs --model, --yes and ANTHROPIC_API_KEY.")
    for i, pages in docs.items():
        for k in PROMPTS:
            out = run.HOME / "asked" / a.model / k / f"{i}.json"
            if not out.exists():
                out.parent.mkdir(parents=True, exist_ok=True)
                out.write_text(json.dumps(parse(send(a.model, prompt(k), tagged(pages), key), pages)), encoding="utf-8")
                print(i[:6], k)


if __name__ == "__main__":
    main()
