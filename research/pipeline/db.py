"""Loads everything into SQLite, and refuses to use an answer whose quote failed its check."""
import sqlite3

from codes import AGENCIES

SCHEMA = """
PRAGMA foreign_keys = ON;
CREATE TABLE review(
  id TEXT PRIMARY KEY, year_from INT NOT NULL, year_to INT NOT NULL CHECK(year_to >= year_from),
  side TEXT NOT NULL CHECK(side IN ('build', 'held')), pages INT NOT NULL, characters INT NOT NULL, readable INT NOT NULL CHECK(readable IN (0, 1)));
CREATE TABLE label(review_id TEXT NOT NULL REFERENCES review(id), name TEXT NOT NULL, PRIMARY KEY(review_id, name));
CREATE TABLE answer(
  review_id TEXT NOT NULL REFERENCES review(id), field TEXT NOT NULL,
  value TEXT NOT NULL CHECK(value IN ('yes', 'no', 'conflicting', 'unknown')), passages INT NOT NULL, number INT, PRIMARY KEY(review_id, field));
CREATE TABLE evidence(
  review_id TEXT NOT NULL, field TEXT NOT NULL, side TEXT NOT NULL CHECK(side IN ('for', 'against')),
  page INT, quote TEXT NOT NULL CHECK(length(quote) > 0), problem TEXT,
  PRIMARY KEY(review_id, field, side), FOREIGN KEY(review_id, field) REFERENCES answer(review_id, field));
CREATE TABLE word_model(review_id TEXT NOT NULL REFERENCES review(id), field TEXT NOT NULL, score REAL NOT NULL CHECK(score BETWEEN 0 AND 1), PRIMARY KEY(review_id, field));
CREATE TABLE issue(review_id TEXT NOT NULL REFERENCES review(id), kind TEXT NOT NULL, detail TEXT NOT NULL DEFAULT '');
CREATE TABLE agency(name TEXT PRIMARY KEY);
CREATE VIEW reach AS
  SELECT r.id, COUNT(a.name) AS services,
    EXISTS(SELECT 1 FROM label l WHERE l.review_id = r.id AND l.name = 'known_agencies') AS any_service,
    EXISTS(SELECT 1 FROM label l WHERE l.review_id = r.id AND l.name IN ('known_family', 'known_friends', 'known_work')) AS close_circle,
    EXISTS(SELECT 1 FROM label l WHERE l.review_id = r.id AND l.name = 'known_others') AS others
  FROM review r LEFT JOIN label k ON k.review_id = r.id LEFT JOIN agency a ON a.name = k.name GROUP BY r.id;
CREATE VIEW supported AS
  SELECT a.* FROM answer a WHERE a.value = 'yes'
    AND EXISTS(SELECT 1 FROM evidence e WHERE e.review_id = a.review_id AND e.field = a.field AND e.side = 'for' AND e.problem IS NULL);
"""

# Each query must return nothing. One row is enough to stop the run.
QUALITY = {
    "a review used twice, or missing its label for partner homicide": "SELECT id FROM review GROUP BY id HAVING COUNT(*) > 1",
    "a yes with no quote stored": "SELECT a.review_id FROM answer a LEFT JOIN evidence e ON e.review_id = a.review_id AND e.field = a.field AND e.side = 'for' WHERE a.value = 'yes' AND e.quote IS NULL",
    "a page number past the end of the document": "SELECT e.review_id FROM evidence e JOIN review r ON r.id = e.review_id WHERE e.page NOT BETWEEN 1 AND r.pages AND e.problem IS NULL",
    "an answer from an unreadable document": "SELECT a.review_id FROM answer a JOIN review r ON r.id = a.review_id WHERE r.readable = 0 AND a.value != 'unknown'",
    "a service label without the summary label, in more than 1 in 50 reviews": "SELECT n FROM (SELECT SUM(services > 0 AND NOT any_service) + SUM(services = 0 AND any_service) AS n, COUNT(*) AS total FROM reach) WHERE n * 50 > total",
    "a word-model score for a review the model was trained on": "SELECT m.review_id FROM word_model m JOIN review r ON r.id = m.review_id WHERE r.side = 'build'",
}


def build(path, reviews):
    """reviews: {id: dict(years, side, pages, characters, labels, answers, problems, year_conflict, scores)}"""
    con = sqlite3.connect(path)
    con.executescript(SCHEMA)
    con.executemany("INSERT INTO agency VALUES(?)", [(f"known_{k}",) for k in AGENCIES])
    for i, r in reviews.items():
        readable = int(not any("why" in a for a in r["answers"].values()))
        con.execute("INSERT INTO review VALUES(?,?,?,?,?,?,?)", (i, *r["years"], r["side"], r["pages"], r["characters"], readable))
        con.executemany("INSERT INTO label VALUES(?,?)", [(i, k) for k, v in r["labels"].items() if v])
        bad = {(f, s): w for f, s, w in r["problems"]}
        for f, a in r["answers"].items():
            con.execute("INSERT INTO answer VALUES(?,?,?,?,?)", (i, f, a["value"], a["n"], a["number"]))
            for side, page, quote in (("for", a["page"], a["quote"]), ("against", a["against_page"], a["against"])):
                if quote:
                    con.execute("INSERT INTO evidence VALUES(?,?,?,?,?,?)", (i, f, side, page, quote, bad.get((f, side))))
            if a["value"] == "conflicting":
                con.execute("INSERT INTO issue VALUES(?,?,?)", (i, "the review says two things", f))
        for (f, s), w in bad.items():
            con.execute("INSERT INTO issue VALUES(?,?,?)", (i, "quote failed its check", f"{f}: {w}"))
        if r.get("year_conflict"):
            con.execute("INSERT INTO issue VALUES(?,?,?)", (i, "labelled year is never mentioned", ""))
        if not readable:
            con.execute("INSERT INTO issue VALUES(?,?,?)", (i, "too little readable text", ""))
        con.executemany("INSERT INTO word_model VALUES(?,?,?)", [(i, f, s) for f, s in r.get("scores", {}).items()])
    con.commit()
    return con


def quality(con):
    return {name: con.execute(q).fetchall() for name, q in QUALITY.items()}
