import http.client, json, sys, threading
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).parents[1]))
import ai, annotate, codebook as cb, evaluate as ev
from store import DAY, Refused, Store, load_sample, migrate, recode_set


def answers(value="yes", count="many"):
    ev = [dict(page=3, quote="PRIVATE NOTE")]
    ans = {q["id"]: dict(value=value, knew="agency", evidence=ev, note="PRIVATE NOTE") for q in cb.QUESTIONS if q["kind"] == "ynu"}
    ans |= dict(contact_count=dict(value=count, evidence=ev), who=dict(value=["victim"]), last_contact=dict(value="week"))
    return dict(answers=ans, contacts=[dict(by="Victim", page="3", date="PRIVATE NOTE", response="PRIVATE NOTE")])


@pytest.fixture
def st(tmp_path):
    clock = [1_800_000_000.0]
    s = Store(tmp_path, now=lambda: clock[0])
    s.clock = clock
    return s


def once(s):
    return next(c for c in s.sample if s.sample[c]["status"] == "pilot" and c not in s.recode)


def test_ai_answers_stay_hidden_until_the_lock(st):
    c = once(st)
    (st.private / "predictions/plain-1").mkdir(parents=True)
    (st.private / f"predictions/plain-1/{c}.json").write_text('{"fields":{}}')
    with pytest.raises(Refused): st.reveal(c)
    st.set_screen(c, "include"); st.save(c, 1, answers())
    with pytest.raises(Refused): st.reveal(c)
    with pytest.raises(Refused): st.verdict(c, "plain-1", "stalking", "overstated")
    st.lock(c, 1)
    assert "plain-1" in st.reveal(c)["runs"]


def test_a_locked_answer_never_changes(st):
    c = once(st)
    st.set_screen(c, "include"); st.save(c, 1, answers()); st.lock(c, 1)
    with pytest.raises(Refused): st.save(c, 1, answers("no"))
    with pytest.raises(Refused): st.set_screen(c, "exclude", "changed my mind")
    st.amend(c, 1, "stalking", "unclear", "misread page 3")
    assert st.scored(c)["stalking"] == "yes"
    assert st.private_export()["amend"][0]["now"] == "unclear"


def test_twice_coded_cases_wait_and_stay_blind(st):
    c = sorted(st.recode)[0]
    st.set_screen(c, "include"); st.save(c, 1, answers()); st.lock(c, 1)
    with pytest.raises(Refused): st.reveal(c)
    with pytest.raises(Refused): st.save(c, 2, answers())
    st.clock[0] += 14 * DAY + 1
    assert st.get(c, 2)["data"] == {}
    st.save(c, 2, answers("no")); st.lock(c, 2)
    st.reveal(c)
    with pytest.raises(Refused): st.save(once(st), 2, answers())


def test_lock_needs_evidence(st):
    c = once(st)
    with pytest.raises(Refused): st.save(c, 1, answers())
    st.set_screen(c, "include")
    for change in (lambda d: d["answers"]["stalking"].pop("evidence"), lambda d: d["answers"]["stalking"].pop("knew"),
                   lambda d: d["answers"].pop("info_gap"), lambda d: d["answers"].pop("who"), lambda d: d["answers"]["who"].update(value=[]),
                   lambda d: d["answers"]["contact_count"].update(evidence=[]), lambda d: d["answers"]["stalking"].update(value="absent")):
        d = answers(); change(d); st.save(c, 1, d)
        with pytest.raises(Refused): st.lock(c, 1)


def test_questions_that_cannot_apply_are_skipped(st):
    d = answers(count="none"); d["answers"].pop("who"); d["answers"].pop("last_contact")
    assert st.problems(d) == []
    assert len(st.problems({})) == len([q for q in cb.QUESTIONS if not q.get("when")])


def test_scored_values_follow_from_the_answers():
    f = lambda count, who=(): {k: v for k, v in cb.derive(dict(contact_count=dict(value=count), who=dict(value=list(who)))).items() if k in
                              ("police_contact", "repeat_contact", "victim_sought_help", "third_party_report")}
    assert list(f("many", ["victim", "other"]).values()) == ["yes"] * 4
    assert list(f("one", ["never_victim", "other"]).values()) == ["yes", "no", "no", "yes"]
    assert list(f("some", ["unstated"]).values()) == ["yes", "unclear", "absent", "absent"]
    assert list(f("none").values()) == ["no"] * 4 and list(f("absent").values()) == ["absent"] * 4
    # Leftover answers to a hidden question must not leak into the score.
    assert f("none", ["victim"])["victim_sought_help"] == "no"
    assert set(cb.derive(answers()["answers"])) == set(cb.IDS)


def test_drafts_from_the_first_codebook_carry_over():
    old = dict(fields=dict(police_contact=dict(value="yes", page="4", evidence="n"), repeat_contact=dict(value="yes", page="5"),
                           victim_sought_help=dict(value="yes"), stalking=dict(value="yes", page="9", knew="after"), escalation=dict(value="yes")),
               extras=dict(last_contact=dict(value="same_day")), contacts=[1], notes="keep")
    new = migrate(old)
    assert new["answers"]["contact_count"]["value"] == "many" and new["answers"]["contact_count"]["evidence"][0]["page"] == "4"
    assert new["answers"]["who"]["value"] == ["victim"] and new["answers"]["last_contact"]["value"] == "week"
    assert new["answers"]["stalking"]["knew"] == "after" and new["notes"] == "keep" and migrate(new) is new


def test_exports_hold_no_notes(st):
    c = once(st)
    st.set_screen(c, "include"); st.save(c, 1, answers(), 90)
    assert len(st.csv().splitlines()) == 1
    st.lock(c, 1)
    assert "PRIVATE" not in st.csv() + st.csv("contacts")
    assert len(st.csv().splitlines()) == 1 + len(cb.IDS) + 2
    assert list((st.private / "backups").glob("*.json"))


def test_server_only_answers_this_computer(tmp_path):
    srv = annotate.serve(0, tmp_path); port = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    def call(method, path, body=None, **h):
        c = http.client.HTTPConnection("127.0.0.1", port); c.request(method, path, body, h); return c.getresponse().status
    assert srv.server_address[0] == "127.0.0.1"
    assert call("GET", "/api/cases") == 200
    assert call("GET", "/api/cases", Host="evil.example") == 403
    assert call("POST", "/api/save", "{}") == 403
    assert call("GET", "/pdf/../annotations.db") == 409
    assert call("GET", "/api/reveal?code=UK-01") == 409
    srv.shutdown()


def test_pdf_added_by_hand(st):
    with pytest.raises(Refused): st.add_pdf("UK-01", b"<html>")
    with pytest.raises(Refused): st.add_pdf("../x", b"%PDF-1")
    st.add_pdf("UK-01", b"%PDF-1")
    assert st.pdf("UK-01").exists()


def test_sample_is_the_documented_draw():
    s = load_sample()
    assert sum(r["status"] == "pilot" for r in s) == 12
    assert recode_set(["b", "a", "c", "d"]) == recode_set(["d", "c", "a", "b"])


def test_scores_by_hand():
    a = lambda v: dict(value=v)
    P = [("1", "x", "yes", a("yes"), "on page"), ("1", "y", "absent", a("yes"), "not found"), ("2", "x", "no", a("yes"), "on page"),
         ("2", "y", "yes", a("unknown"), "no quote"), ("3", "x", "unclear", a("unknown"), "no quote"),
         ("3", "y", "na", a("yes"), "on page"), ("3", "z", "no", a("missing"), "no quote")]
    s = ev.score(P)
    assert (s["n"], s["precision"], s["recall"]) == (6, 1 / 3, 1 / 2)
    assert s["f1"] == pytest.approx(0.4) and s["overstated"] == pytest.approx(2 / 3)
    assert s["unsupported"] == pytest.approx(1 / 3) and s["answered_when_unknown"] == 1 / 2
    assert s["abstained"] == pytest.approx(2 / 6) and s["no_answer"] == pytest.approx(1 / 6)
    assert ev.score([])["precision"] is None
    assert ev.kappa([("a", "a"), ("b", "b"), ("a", "b"), ("b", "a")]) == 0


def test_quotes_are_checked_against_the_page():
    ps = ["Police attended the address twice.", "The panel found no missed", "opportunity in this case."]
    assert ev.quote_status("police  attended the ADDRESS", 1, ps) == "on page"
    assert ev.quote_status("Police attended the address", 2, ps) == "other page"
    assert ev.quote_status("found no missed opportunity", 2, ps) == "other page"
    assert ev.quote_status("Police failed to attend", 1, ps) == "not found"
    assert ev.quote_status("", 1, ps) == "no quote"


def test_broken_model_output_is_not_a_guess():
    assert all(v["value"] == "missing" for v in ai.parse("sorry").values())
    got = ai.parse('ok {"fields": {"stalking": {"value": "yes", "page": 4, "quote": "x"}, "info_gap": {"value": "probably"}}}')
    assert got["stalking"]["page"] == 4 and got["info_gap"]["value"] == "missing"


def test_keyword_baseline_and_prompts():
    k = ai.keyword_answers(["There was no missed opportunity here.", "He made threats to kill her."])
    assert (k["missed_opportunity"]["value"], k["threats_kill"]["value"], k["stalking"]["value"]) == ("no", "yes", "unknown")
    assert set(ai.RULES) == set(cb.IDS)
    assert ai.prompt("plain-leading") == ai.LEADING + ai.prompt("plain")
    assert ai.prompt("defined-leading") == ai.LEADING + ai.prompt("defined")
    assert (Path(cb.__file__).with_name("CODEBOOK.md")).read_text().strip() == cb.markdown().strip()
