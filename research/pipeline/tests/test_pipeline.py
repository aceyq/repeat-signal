import json, random, sqlite3, sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import checks, codes, db, library, records, report, rules, run, score

PAD = "The panel met several times and spoke to people who had known them both for many years. " * 5


def doc(*body, front=""):
    return [PAD + "\n" + front, "Contents\nOverview ........ 3\nChronology ........ 4\nAnalysis ........ 5\nLessons ........ 6", *[PAD + "\n" + b for b in body], PAD, PAD]


def ask(field, *body, **k):
    pages = doc(*body, **k)
    a = rules.read(pages)
    assert checks.check(pages, a) == []
    return a[field]


def test_counts_need_a_number_a_page_and_a_quote():
    a = ask("police_count", "Nothing here.", "The police were called on nine separate occasions between 2003 and 2008.")
    assert (a["value"], a["number"], a["page"]) == ("yes", 9, 4) and "nine separate" in a["quote"]
    assert ask("police_count", "Police attended the address in 2015 and she was 34 years old.")["value"] == "unknown"


def test_one_hundred_and_twenty_is_not_twenty():
    assert ask("police_count", "The police dealt with about one hundred and twenty calls from the family.")["value"] == "unknown"


def test_a_question_is_not_a_finding():
    assert ask("missed_opportunity", "The review will consider whether there was a missed opportunity to help.")["value"] == "unknown"
    assert ask("missed_opportunity", "Terms of Reference\nThis was a missed opportunity to help her.")["value"] == "unknown"
    assert ask("missed_opportunity", "Analysis\nThis was a missed opportunity to help her.")["value"] == "yes"


def test_a_maybe_is_not_a_finding():
    assert ask("missed_opportunity", "Analysis\nThis could have been a missed opportunity to help her.")["value"] != "yes"


def test_silence_is_unknown_and_never_no():
    assert {a["value"] for a in rules.read(doc("Nothing relevant was written here at all.")).values()} == {"unknown"}


def test_the_name_of_a_form_is_not_stalking():
    s = "Officers completed the Domestic Abuse, Stalking and Honour Based Violence (DASH) risk assessment."
    assert ask("stalking", *[s] * 4)["value"] == "unknown"


def test_a_scan_gets_no_answers():
    a = rules.read(["x"] * 40)
    assert all(v["value"] == "unknown" and v["why"] for v in a.values())


@pytest.mark.parametrize("change, problem", [
    (dict(quote="The police were called on ninety occasions."), "quote is not in the document"),
    (dict(page=1), "quote is on another page"), (dict(page=99), "page does not exist"), (dict(quote=""), "answer has no quote")])
def test_the_checker_catches_a_bad_citation(change, problem):
    pages = doc("Police were called on nine separate occasions in all.")
    a = rules.read(pages)
    a["police_count"].update(change)
    assert problem in [w for _, _, w in checks.check(pages, a)]


def test_the_checker_catches_a_changed_number():
    pages = doc("Police were called on 9 separate occasions in all.")
    a = rules.read(pages)
    a["police_count"]["number"] = 12
    assert ("police_count", "for", "number is not in the quote") in checks.check(pages, a)


def test_scores_by_hand():
    s = score.tally([(True, True)] * 6 + [(False, True)] * 2 + [(True, False)] * 4 + [(False, False)] * 8)
    assert (s["precision"], s["recall"], s["agree"]) == (.75, .6, .7)
    assert s["kappa"] == pytest.approx((.7 - .5) / .5)
    lo, hi = score.wilson(272, 453)
    assert (round(lo, 3), round(hi, 3)) == (.555, .645)


def test_library_page_is_read():
    html = '<a href="/download/6391fa7692b4e90302c2da5f">x</a><a href="/download/6391fa7692b4e90302c2da5f">y</a><a href="/cookies">z</a>'
    assert library.ids_on(html) == ["6391fa7692b4e90302c2da5f"]


def fake(n=120):
    """Invented reviews with a known answer in each, so the whole run can be checked end to end."""
    rnd, rows, pages = random.Random(3), [], {}
    for k in range(n):
        i = f"{k:024x}"
        lab = {c: "0" for c in (*codes.LABELS, *codes.CATEGORIES)}
        lab["partner_homicide"] = "1"
        for c in codes.SCORED:
            lab[c] = str(int(rnd.random() < .5))
        lab["known_agencies"] = lab["known_police"]
        say = {"known_police": "Police recorded a domestic abuse incident at the home.", "stalking": "He stalked her at work."}
        body = "Chronology\n" + "\n".join(" ".join([s] * 12) for c, s in say.items() if lab[c] == "1")
        rows.append(dict(id=i, years="2018-2018", **lab))
        pages[i] = doc(body + "\nIt happened in 2018.")
    return rows, pages


def test_whole_run():
    rows, pages = fake()
    con, failed = run.analyze_reviews(library.frame(rows), pages.get)
    assert failed == {}
    got = report.make(con, dict(library=120, partner=120, chosen=120))
    assert got["scores"]["known_police"]["rules"]["precision"] == 1 and got["scores"]["known_police"]["rules"]["recall"] == 1
    assert got["checks"]["failed"] == 0 and got["funnel"]["used"] == 120
    assert sum(g["size"] for g in got["groups"].values()) == 120
    text = json.dumps(got)
    assert not any(r["id"] in text for r in rows), "the totals must not identify a review"
    assert con.execute("SELECT COUNT(*) FROM word_model m JOIN review r ON r.id = m.review_id WHERE r.side = 'build'").fetchone()[0] == 0


def test_a_rejected_quote_is_not_counted():
    rows, pages = fake(40)
    real = checks.check
    try:
        checks.check = lambda p, a: [("known_police", "for", "quote is not in the document")]
        con, _ = run.analyze_reviews(library.frame(rows), pages.get)
    finally:
        checks.check = real
    assert con.execute("SELECT COUNT(*) FROM supported WHERE field = 'known_police'").fetchone()[0] == 0


def test_database_refuses_nonsense():
    con = sqlite3.connect(":memory:")
    con.executescript(db.SCHEMA)
    with pytest.raises(sqlite3.IntegrityError):
        con.execute("INSERT INTO review VALUES('a', 2018, 2017, 'build', 1, 1, 1)")


def test_model_answers_face_the_same_quote_check():
    import ask
    pages = doc("He stalked her at work.")
    text = json.dumps({"stalking": dict(value="yes", page=3, quote="He stalked her at work."), "known_police": dict(value="yes", page=3, quote="Police knew all along."),
                       "separation": dict(value="yes", page=None, quote=""), "economic_abuse": "yes"})
    got = ask.parse("Here you go: " + text, pages)
    assert got["stalking"]["value"] == "yes"
    assert {got[f]["value"] for f in ("known_police", "separation", "economic_abuse", "marac_heard")} == {"unknown"}
    assert got["known_police"]["rejected"]
    assert {v["value"] for v in ask.parse("Sorry, I can't.", pages).values()} == {"unknown"}


def test_nothing_is_sent_by_accident(tmp_path, monkeypatch):
    import ask
    monkeypatch.setattr(run, "HOME", tmp_path)
    monkeypatch.setattr(ask, "send", lambda *a: pytest.fail("sent"))
    monkeypatch.setenv("ANTHROPIC_API_KEY", "x")
    ask.main(["estimate"])
    with pytest.raises(SystemExit):
        ask.main(["run", "--model", "m"])


def test_site_totals_hold_together():
    got = json.loads(run.SITE.read_text(encoding="utf-8"))
    assert sum(g["size"] for g in got["groups"].values()) <= got["funnel"]["used"]
    for s in got["scores"].values():
        for m in ("rules", "words", "both"):
            t = score.tally([(True, True)] * s[m]["tp"] + [(False, True)] * s[m]["fp"] + [(True, False)] * s[m]["fn"] + [(False, False)] * s[m]["tn"])
            assert t["precision"] == pytest.approx(s[m]["precision"], abs=1e-4) and t["n"] == s[m]["n"]
    c = got["checks"]
    assert c["yes"] + c["no"] + c["conflicting"] + c["unknown"] == got["funnel"]["used"] * len(codes.FIELDS)


def bit(v, n):
    return v >> n & 1


def test_marks_hold_no_identity_and_survive_packing():
    rows, pages = fake(60)
    con, _ = run.analyze_reviews(library.frame(rows), pages.get)
    got = records.make(con)
    assert len(got["rows"]) == 60 and all(len(x) == 6 for x in got["rows"]) and got["rows"] == sorted(got["rows"])
    assert sum(bit(int(x, 16), 0) for x in got["rows"]) == sum(r["known_police"] == "1" for r in rows)
    assert len(got["held"]) == con.execute("SELECT COUNT(*) FROM review WHERE side = 'held'").fetchone()[0]


def test_every_mark_on_the_site_adds_up_to_the_published_totals():
    got = json.loads(run.SITE.read_text(encoding="utf-8"))
    marks = json.loads(run.MARKS.read_text(encoding="utf-8"))
    v = [int(x, 16) for x in marks["rows"]]
    assert len(v) == got["funnel"]["used"] == 453
    for n, k in enumerate(codes.AGENCIES):
        assert sum(bit(x, n) for x in v) == got["known"]["services"][k]["k"]
    assert sum(bit(x, 8) for x in v) == got["known"]["any_service"]["k"]
    assert sum(bit(x, 9) for x in v) == got["known"]["close_circle"]["k"]

    def step(x):
        c = bin(x & 255).count("1")
        return 3 if c >= 3 else c or (-1 if bit(x, 8) else 0)

    for s, g in enumerate(("none", "one", "two", "three")):
        at = [x for x in v if step(x) == s]
        assert len(at) == got["groups"][g]["size"] and sum(bit(x, 11) for x in at) == got["groups"][g]["marac"]["k"]
        for n, a in enumerate(records.ADVICE):
            assert sum(bit(x, 12 + n) for x in at) == got["groups"][g][a]["k"]
    for third, want in enumerate(got["length"]):
        for s, g in ((0, "none"), (3, "three")):
            at = [x for x in v if step(x) == s and x >> 17 & 3 == third]
            assert (sum(bit(x, 12) for x in at), len(at)) == (want[g]["k"], want[g]["n"])
    h = [int(x, 16) for x in marks["held"]]
    for n, f in enumerate(records.HELD):
        r = got["scores"][f]["rules"]
        pairs = [(bit(x, 2 * n), bit(x, 2 * n + 1)) for x in h]
        assert [pairs.count(p) for p in ((1, 1), (0, 1), (1, 0), (0, 0))] == [r["tp"], r["fp"], r["fn"], r["tn"]]
