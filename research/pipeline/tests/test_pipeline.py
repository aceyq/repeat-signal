import json, random, sqlite3, sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import checks, codes, db, library, report, rules, run, score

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
