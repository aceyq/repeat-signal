"""Turns the database into the totals the website shows. No review can be identified from them."""
from codes import AGENCIES, FIELDS, SCORED, THEMES, UNSCORED
from score import interval, tally, wilson

GROUPS = [("none", "services = 0 AND NOT any_service"), ("one", "services = 1"), ("two", "services = 2"), ("three", "services >= 3")]


def make(con, funnel):
    one = lambda q, *a: con.execute(q, a).fetchone()[0]
    share = lambda k, n: dict(k=k, n=n, low=round(wilson(k, n)[0], 4), high=round(wilson(k, n)[1], 4))
    n = one("SELECT COUNT(*) FROM review")
    has = lambda name: one("SELECT COUNT(*) FROM label WHERE name = ?", name)
    out = dict(funnel=dict(funnel, used=n, readable=one("SELECT SUM(readable) FROM review"), pages=one("SELECT SUM(pages) FROM review")))

    out["known"] = dict(
        any_service=share(has("known_agencies"), n), services={k: share(has(f"known_{k}"), n) for k in AGENCIES},
        close_circle=share(one("SELECT SUM(close_circle) FROM reach"), n),
        close_only=share(one("SELECT COUNT(*) FROM reach WHERE close_circle AND NOT any_service AND services = 0"), n),
        nobody=share(one("SELECT COUNT(*) FROM reach WHERE NOT close_circle AND NOT others AND NOT any_service AND services = 0"), n))
    out["groups"] = {}
    for g, where in GROUPS:
        size = one(f"SELECT COUNT(*) FROM reach WHERE {where}")
        got = lambda name: share(one(f"SELECT COUNT(*) FROM reach JOIN label l ON l.review_id = reach.id WHERE {where} AND l.name = ?", name), size)
        out["groups"][g] = dict(size=size, marac=got("marac_heard"), **{t: got(t) for t in THEMES})

    # A longer review may simply recommend more of everything, so the main pattern is checked again among reviews of similar length.
    size = sorted(r[0] for r in con.execute("SELECT pages FROM review"))
    lo, hi = size[len(size) // 3], size[2 * len(size) // 3]
    out["length"] = [dict(pages=[a, b], **{g: share(
        one(f"SELECT COUNT(*) FROM reach JOIN review r USING(id) JOIN label l ON l.review_id = id WHERE {w} AND l.name = 'rec_multi_agency' AND r.pages >= ? AND r.pages < ?", a, b),
        one(f"SELECT COUNT(*) FROM reach JOIN review r USING(id) WHERE {w} AND r.pages >= ? AND r.pages < ?", a, b)) for g, w in (GROUPS[0], GROUPS[3])})
        for a, b in ((0, lo), (lo, hi), (hi, 10000))]

    out["scores"] = {}
    held = one("SELECT COUNT(*) FROM review WHERE side = 'held' AND readable")
    for f in SCORED:
        rows = con.execute("""SELECT EXISTS(SELECT 1 FROM label l WHERE l.review_id = r.id AND l.name = ?), 
            EXISTS(SELECT 1 FROM supported s WHERE s.review_id = r.id AND s.field = ?), (SELECT score FROM word_model m WHERE m.review_id = r.id AND m.field = ?)
            FROM review r WHERE r.side = 'held' AND r.readable ORDER BY r.id""", (FIELDS[f]["label"], f, f)).fetchall()
        rules, words = [(bool(t), bool(p)) for t, p, _ in rows], [(bool(t), s >= .5) for t, _, s in rows if s is not None]
        both = [(bool(t), bool(p)) for t, p, s in rows if s is not None and bool(p) == (s >= .5)]
        yes = sum(t for t, _ in rules)
        sc = {}
        for name, pairs in (("rules", rules), ("words", words), ("both", both)):
            sc[name] = {k: round(v, 4) if isinstance(v, float) else v for k, v in tally(pairs).items()}
            for k in ("precision", "recall", "agree"):
                sc[name][k + "_range"] = [round(x, 4) for x in interval(pairs, k)] if pairs and interval(pairs, k) else None
        out["scores"][f] = dict(name=FIELDS[f]["name"], labelled_yes=yes, always=round(max(yes, len(rules) - yes) / len(rules), 4), **sc)

    readable = one("SELECT SUM(readable) FROM review")
    out["said"] = {f: dict(name=FIELDS[f]["name"], reviews=one("SELECT COUNT(*) FROM supported WHERE field = ?", f), of=readable) for f in UNSCORED}
    out["counts"] = [r[0] for r in con.execute("SELECT number FROM supported WHERE field = 'police_count' ORDER BY number")]
    out["checks"] = dict(
        held=held, build=one("SELECT COUNT(*) FROM review WHERE side = 'build' AND readable"),
        quotes=one("SELECT COUNT(*) FROM evidence"), failed=one("SELECT COUNT(*) FROM evidence WHERE problem IS NOT NULL"),
        yes=one("SELECT COUNT(*) FROM answer WHERE value = 'yes'"), no=one("SELECT COUNT(*) FROM answer WHERE value = 'no'"),
        conflicting=one("SELECT COUNT(*) FROM answer WHERE value = 'conflicting'"), unknown=one("SELECT COUNT(*) FROM answer WHERE value = 'unknown'"),
        issues=dict(con.execute("SELECT kind, COUNT(*) FROM issue GROUP BY kind ORDER BY kind").fetchall()))
    return out
