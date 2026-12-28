"""One anonymous entry per review, for the website's marks.

A row holds only labels, a rough length, and what the software answered about police, packed into bits.
It has no id, title, place, or date, and rows are sorted by their own value, so order says nothing.
`frontend/lib/records.ts` unpacks them. The held-out reviews are listed apart and can't be joined to the rows.
"""
from codes import AGENCIES, THEMES

ADVICE = ["rec_multi_agency", "rec_records", "rec_risk", "rec_training", "rec_awareness"]
HELD = ["known_police", "marac_heard", "on_probation", "stalking", "coercive_control", "separation", "economic_abuse"]
ANSWER = ["unknown", "yes", "no", "conflicting"]
assert set(ADVICE) <= set(THEMES)


def make(con):
    labels, supported = {}, set(con.execute("SELECT review_id, field FROM supported").fetchall())
    for i, name in con.execute("SELECT review_id, name FROM label"):
        labels.setdefault(i, set()).add(name)
    police = dict(con.execute("SELECT review_id, value FROM answer WHERE field = 'known_police'"))
    reviews = con.execute("SELECT id, side, pages, readable FROM review").fetchall()
    size = sorted(r[2] for r in reviews)
    lo, hi = size[len(size) // 3], size[2 * len(size) // 3]
    rows, held = [], []
    for i, side, pages, readable in reviews:
        has = labels.get(i, set())
        bits = [f"known_{k}" in has for k in AGENCIES] + ["known_agencies" in has, bool(has & {"known_family", "known_friends", "known_work"}), "known_others" in has, "marac_heard" in has]
        bits += [a in has for a in ADVICE]
        v = sum(1 << n for n, b in enumerate(bits) if b)
        v |= (0 if pages < lo else 1 if pages < hi else 2) << 17 | ANSWER.index(police[i]) << 19 | (not readable) << 21
        rows.append(format(v, "06x"))
        if side == "held" and readable:
            held.append(format(sum(((f in has) << 2 * n) | (((i, f) in supported) << 2 * n + 1) for n, f in enumerate(HELD)), "04x"))
    return dict(rows=sorted(rows), held=sorted(held))
