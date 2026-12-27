"""Scores AI answers against locked human answers, and one reviewer against themselves.

The human answers come from one reviewer. They are a reference, not an objective truth.
"""
import collections, json, math, random, re, sys, unicodedata

import codebook as cb

LABELS = ("yes", "no", "unknown")
SAME = {"yes": "yes", "no": "no", "absent": "unknown", "unclear": "unknown", "unknown": "unknown", "missing": "unknown"}


def ratio(a, b):
    return a / b if b else None


def wilson(k, n, z=1.96):
    if not n:
        return None
    p, d = k / n, 1 + z * z / n
    mid, half = (p + z * z / (2 * n)) / d, z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d
    return max(0, mid - half), min(1, mid + half)


def squash(s):
    s = unicodedata.normalize("NFKC", s).lower()
    return re.sub(r"[^a-z0-9]+", "", s)


def quote_status(quote, page, ps):
    """Where the quoted words really are: 'on page', 'other page', 'not found' or 'no quote'."""
    q = squash(quote)
    if len(q) < 12:
        return "no quote"
    if page and 1 <= page <= len(ps) and q in squash(ps[page - 1]):
        return "on page"
    # Joining the text also finds a quote that runs over a page break.
    return "other page" if q in squash("".join(ps)) else "not found"


def score(pairs):
    """pairs: (case, field, human value, AI answer dict, quote status). Not-applicable answers are left out."""
    rows = [(c, f, SAME[h], SAME[a["value"]], a["value"], q) for c, f, h, a, q in pairs if h != "na"]
    m = collections.Counter((h, a) for _, _, h, a, _, _ in rows)
    n, tp = len(rows), m["yes", "yes"]
    ai_yes, hu_yes = sum(m[h, "yes"] for h in LABELS), sum(m["yes", a] for a in LABELS)
    p, r = ratio(tp, ai_yes), ratio(tp, hu_yes)
    claims = [x for x in rows if x[4] in ("yes", "no")]
    quoted = [x for x in claims if x[5] != "no quote"]
    hu_unknown = sum(m["unknown", a] for a in LABELS)
    return dict(n=n, cases=len({x[0] for x in rows}), confusion={h: {a: m[h, a] for a in LABELS} for h in LABELS},
                agreement=ratio(sum(m[l, l] for l in LABELS), n), precision=p, recall=r,
                f1=(None if p is None or r is None else ratio(2 * p * r, p + r) or 0.0),
                overstated=ratio(ai_yes - tp, ai_yes), abstained=ratio(sum(x[4] == "unknown" for x in rows), n),
                no_answer=ratio(sum(x[4] == "missing" for x in rows), n),
                answered_when_unknown=ratio(m["unknown", "yes"] + m["unknown", "no"], hu_unknown),
                claims=len(claims), unsupported=ratio(sum(x[5] in ("not found", "no quote") for x in claims), len(claims)),
                right_page=ratio(sum(x[5] == "on page" for x in quoted), len(quoted)))


def by_case_interval(pairs, key, n=1000, seed=1):
    """Resample whole cases, because answers from one report are not independent."""
    groups = collections.defaultdict(list)
    for x in pairs:
        groups[x[0]].append(x)
    if len(groups) < 5:
        return None
    rng, ids, got = random.Random(seed), list(groups), []
    for _ in range(n):
        v = score([x for c in rng.choices(ids, k=len(ids)) for x in groups[c]])[key]
        if v is not None:
            got.append(v)
    got.sort()
    return (got[int(.025 * len(got))], got[int(.975 * len(got)) - 1]) if got else None


def kappa(pairs):
    n = len(pairs)
    if not n:
        return None
    po = sum(a == b for a, b in pairs) / n
    ca, cb_ = collections.Counter(a for a, _ in pairs), collections.Counter(b for _, b in pairs)
    pe = sum(ca[k] * cb_[k] for k in ca) / n ** 2
    return None if pe == 1 else (po - pe) / (1 - pe)


def main():
    from ai import pages
    from store import Store
    s = Store()
    first, again, pairs, texts = {}, [], collections.defaultdict(list), {}
    for c in s.cases():
        code = c["code"]
        if not c["passes"][1]["locked"]:
            continue
        first[code] = s.get(code, 1)["data"]["fields"]
        if c["twice"] and c["passes"][2]["locked"]:
            two = s.get(code, 2)["data"]["fields"]
            again += [(first[code][i]["value"], two[i]["value"]) for i in cb.IDS]
        # Cases still waiting for a second pass stay out, so their scores do not leak early.
        if s.can_reveal(code):
            texts[code] = pages(s.pdf(code))
            for run, p in s.predictions(code).items():
                for i in cb.IDS:
                    a = p["fields"][i]
                    pairs[run].append((code, i, first[code][i]["value"], a, quote_status(a["quote"], a["page"], texts[code])))
    if not first:
        sys.exit("No locked cases yet.")
    out = dict(codebook=cb.VERSION, locked_cases=len(first), stage="Stage one is practice. Do not report these as results.",
               self_agreement=dict(answers=len(again), agreement=ratio(sum(a == b for a, b in again), len(again)), kappa=kappa(again)),
               runs={r: dict(score(p), precision_range=by_case_interval(p, "precision"), recall_range=by_case_interval(p, "recall"))
                     for r, p in pairs.items()})
    f = s.private / "scores.json"
    f.write_text(json.dumps(out, indent=1), encoding="utf-8")
    print(json.dumps(out, indent=1))


if __name__ == "__main__":
    main()
