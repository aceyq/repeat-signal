"""Repeat Signal's document pipeline. Free to run: it calls no paid service.

  python3 run.py all        everything below, in order (first run downloads about 450 public PDFs)
  python3 run.py collect    labels from the Home Office library
  python3 run.py download   the PDFs, one at a time, skipping any already here
  python3 run.py read       page text from each PDF
  python3 run.py analyze    answers, quote checks, scores, database, results.json
  python3 run.py verify     does a fresh run match the results the website uses?

The PDFs, the text and the database stay in ~/repeat-signal-private/library, outside this repository.
"""
import json, os, subprocess, sys
from pathlib import Path

import checks, codes, db, learn, library, records, report, rules, score

HERE = Path(__file__).resolve().parent
HOME = Path(os.environ.get("REPEAT_SIGNAL_PRIVATE", Path.home() / "repeat-signal-private")) / "library"
SITE = HERE.parents[1] / "frontend" / "data" / "study" / "results.json"
MARKS = SITE.with_name("records.json")


def collect():
    print(library.collect(HOME / "labels.csv"), "reviews listed")


def chosen():
    if not (HOME / "labels.csv").exists():
        raise SystemExit("No labels yet. Run: python3 run.py collect")
    rows = library.load(HOME / "labels.csv")
    return rows, library.frame(rows)


def download():
    missing = library.pdfs([r["id"] for r in chosen()[1]], HOME / "pdf")
    print(f"{len(missing)} could not be downloaded", *missing[:5])


def read():
    subprocess.run(["node", str(HERE / "text.mjs"), str(HOME / "pdf"), str(HOME / "text")])


def analyze_reviews(frame, pages_of, path=":memory:"):
    """The whole analysis for reviews already read. Returns the database, the totals and any failed quality rule."""
    out, texts = {}, {}
    for r in frame:
        i, pages = r["id"], pages_of(r["id"])
        if pages is None:
            continue
        a = rules.read(pages)
        lo, hi = map(int, (r["years"] or "2004-2026").split("-"))
        out[i] = dict(years=(lo, hi), side=score.side(i), pages=len(pages), characters=sum(map(len, pages)), answers=a, problems=checks.check(pages, a),
                      labels={k: r[k] == "1" for k in codes.LABELS}, year_conflict=checks.year_conflict(pages, (lo, hi)))
        texts[i] = rules.body_text(pages)
    fine = [i for i in sorted(out) if not any("why" in a for a in out[i]["answers"].values())]
    build, held = ([i for i in fine if out[i]["side"] == s] for s in ("build", "held"))
    for f, got in learn.fit_predict(texts, {i: out[i]["labels"] for i in out}, build, held).items():
        for i, p in got.items():
            out[i].setdefault("scores", {})[f] = p
    con = db.build(path, out)
    failed = {k: v for k, v in db.quality(con).items() if v}
    return con, failed


def analyze():
    rows, frame = chosen()
    where = HOME / "study.sqlite"
    where.unlink(missing_ok=True)

    def pages_of(i):
        f = HOME / "text" / f"{i}.json"
        return json.loads(f.read_text(encoding="utf-8")) if f.exists() else None

    con, failed = analyze_reviews(frame, pages_of, str(where))
    if failed:
        raise SystemExit("Stopped. These quality rules failed: " + "; ".join(f"{k} ({len(v)})" for k, v in failed.items()))
    got = report.make(con, dict(library=len(rows), partner=sum(r["partner_homicide"] == "1" for r in rows), chosen=len(frame)))
    (HOME / "results.json").write_text(json.dumps(got, indent=1), encoding="utf-8")
    (HOME / "records.json").write_text(json.dumps(records.make(con), separators=(",", ":")), encoding="utf-8")
    print(f"{got['funnel']['used']} reviews, {got['checks']['quotes']} quotes checked, {got['checks']['failed']} rejected. Saved in {HOME}")


def verify():
    """The library grows and corrects itself, so small differences are expected. They're listed, never hidden."""
    a, b = (json.loads(p.read_text(encoding="utf-8")) for p in (SITE, HOME / "results.json"))

    def walk(x, y, at=""):
        if isinstance(x, dict) and isinstance(y, dict):
            return [d for k in sorted({*x, *y}) if k not in ("about",) for d in walk(x.get(k), y.get(k), f"{at}.{k}" if at else k)]
        close = isinstance(x, (int, float)) and isinstance(y, (int, float)) and abs(x - y) < 1e-3
        return [] if x == y or close else [f"{at}: site {str(x)[:60]}, this run {str(y)[:60]}"]

    diff = walk(a, b)
    x, y = (json.loads(p.read_text(encoding="utf-8")) for p in (MARKS, HOME / "records.json"))
    for k in ("rows", "held"):
        if x[k] != y[k]:
            diff.append(f"records.{k}: the marks differ in {len(set(x[k]) ^ set(y[k]))} kinds of entry")
    print("\n".join(diff[:60]) if diff else "Every number matches the website.")
    return bool(diff)


STEPS = dict(collect=collect, download=download, read=read, analyze=analyze, verify=verify)

if __name__ == "__main__":
    what = sys.argv[1] if len(sys.argv) > 1 else ""
    if what not in (*STEPS, "all"):
        raise SystemExit(__doc__)
    HOME.mkdir(parents=True, exist_ok=True)
    for name in (STEPS if what == "all" else [what]):
        print(f"-- {name}")
        STEPS[name]()
