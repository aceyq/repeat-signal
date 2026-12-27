"""Saves annotations, enforces the blinding rules, and exports them. Standard library only."""
import csv, hashlib, io, json, os, sqlite3, time
from pathlib import Path

import codebook as cb

HERE = Path(__file__).resolve().parent
# Outside the repository on purpose, so notes and reports cannot be committed from any branch.
PRIVATE = Path(os.environ.get("REPEAT_SIGNAL_PRIVATE") or Path.home() / "repeat-signal-private")
LIBRARY = "https://homicide-review.homeoffice.gov.uk/download/"
RECODE_AFTER_DAYS = 14
RECODE_CASES = 3
DAY = 86400


class Refused(Exception):
    """An action the study rules do not allow. The message is shown to the reviewer."""


def load_sample(path=HERE / "sample.csv"):
    return [r for r in csv.DictReader(open(path, newline="", encoding="utf-8")) if r["code"]]


def recode_set(codes, n=RECODE_CASES):
    """Cases to code twice, fixed by a hash before any coding, so nobody chooses them."""
    return set(sorted(codes, key=lambda c: hashlib.sha256(f"recode|{c}".encode()).hexdigest())[:n])


class Store:
    def __init__(self, private=PRIVATE, sample=None, now=time.time):
        self.private, self.now = Path(private), now
        self.private.mkdir(parents=True, exist_ok=True)
        self.sample = {r["code"]: r for r in (sample or load_sample())}
        self.recode = recode_set([c for c, r in self.sample.items() if r["status"] == "pilot"])
        self.db = sqlite3.connect(self.private / "annotations.db", check_same_thread=False)
        self.db.row_factory = sqlite3.Row
        self.db.executescript("""
          CREATE TABLE IF NOT EXISTS work(code TEXT, pass INT, data TEXT, seconds INT DEFAULT 0, saved REAL,
            locked REAL, digest TEXT, revealed REAL, PRIMARY KEY(code, pass));
          CREATE TABLE IF NOT EXISTS screen(code TEXT PRIMARY KEY, decision TEXT, reason TEXT, at REAL);
          CREATE TABLE IF NOT EXISTS verdict(code TEXT, run TEXT, field TEXT, error TEXT, note TEXT, at REAL,
            PRIMARY KEY(code, run, field));
          CREATE TABLE IF NOT EXISTS amend(code TEXT, pass INT, field TEXT, was TEXT, now TEXT, why TEXT, at REAL);
        """)

    # -- reading -----------------------------------------------------------
    def row(self, code, p):
        self._known(code, p)
        return self.db.execute("SELECT * FROM work WHERE code=? AND pass=?", (code, p)).fetchone()

    def _known(self, code, p=1):
        if code not in self.sample or p not in (1, 2):
            raise Refused("That case is not in the sample.")
        if p == 2 and code not in self.recode:
            raise Refused("This case is not one of the cases to code twice.")

    def recode_opens(self, code):
        r = self.row(code, 1)
        return r["locked"] + RECODE_AFTER_DAYS * DAY if r and r["locked"] else None

    def can_reveal(self, code):
        need = 2 if code in self.recode else 1
        r = self.row(code, need)
        return bool(r and r["locked"])

    def cases(self):
        out = []
        for code, s in self.sample.items():
            sc = self.db.execute("SELECT * FROM screen WHERE code=?", (code,)).fetchone()
            passes = {}
            for p in (1, 2) if code in self.recode else (1,):
                r = self.row(code, p)
                data = json.loads(r["data"]) if r else {}
                done = sum(bool(data.get("fields", {}).get(i, {}).get("value")) for i in cb.IDS)
                passes[p] = dict(done=done, seconds=r["seconds"] if r else 0, locked=r["locked"] if r else None)
            out.append(dict(code=code, region=s["region"], year=s["year_of_death"], status=s["status"],
                            screen=sc["decision"] if sc else None, passes=passes, twice=code in self.recode,
                            recode_opens=self.recode_opens(code), can_reveal=self.can_reveal(code),
                            has_pdf=self.pdf(code).exists(),
                            url=LIBRARY + s["document_id"]))
        return out

    def pdf(self, code):
        self._known(code)
        return self.private / "pdf" / f"{code}.pdf"

    def add_pdf(self, code, data):
        f = self.pdf(code)
        if data[:5] != b"%PDF-":
            raise Refused("That file is not a PDF.")
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_bytes(data)

    def get(self, code, p):
        r = self.row(code, p)
        return dict(data=json.loads(r["data"]) if r else {}, seconds=r["seconds"] if r else 0,
                    locked=r["locked"] if r else None)

    # -- writing -----------------------------------------------------------
    def set_screen(self, code, decision, reason=""):
        self._known(code)
        if decision not in ("include", "exclude"):
            raise Refused("Choose include or exclude.")
        if decision == "exclude" and not reason.strip():
            raise Refused("Write down why this case is excluded.")
        r = self.row(code, 1)
        if r and r["locked"]:
            raise Refused("This case is locked, so its screening cannot change.")
        with self.db:
            self.db.execute("REPLACE INTO screen VALUES(?,?,?,?)", (code, decision, reason, self.now()))

    def _writable(self, code, p):
        sc = self.db.execute("SELECT decision FROM screen WHERE code=?", (code,)).fetchone()
        if not sc or sc["decision"] != "include":
            raise Refused("Confirm that the case is eligible first.")
        r = self.row(code, p)
        if r and r["locked"]:
            raise Refused("This annotation is locked.")
        if p == 2:
            opens = self.recode_opens(code)
            if not opens:
                raise Refused("Lock the first pass before starting the second.")
            if self.now() < opens:
                raise Refused(f"The second pass opens {RECODE_AFTER_DAYS} days after the first was locked.")

    def save(self, code, p, data, add_seconds=0):
        self._writable(code, p)
        add = max(0, min(int(add_seconds), 3600))
        with self.db:
            self.db.execute("""INSERT INTO work(code,pass,data,seconds,saved) VALUES(?,?,?,?,?)
              ON CONFLICT(code,pass) DO UPDATE SET data=excluded.data, seconds=seconds+?, saved=excluded.saved""",
                            (code, p, json.dumps(data), add, self.now(), add))

    def problems(self, data):
        """What is still missing before an annotation can be locked."""
        out, fields = [], data.get("fields", {})
        for f in cb.FIELDS:
            a = fields.get(f["id"], {})
            v = a.get("value")
            if v not in cb.VALUES:
                out.append((f["id"], f"{f['label']}: no answer yet"))
                continue
            if v in ("yes", "no") and not str(a.get("page", "")).strip():
                out.append((f["id"], f"{f['label']}: add a page"))
            if v == "yes" and f.get("knew") and a.get("knew") not in cb.KNEW:
                out.append((f["id"], f"{f['label']}: record who knew"))
        for e in cb.EXTRAS:
            a = data.get("extras", {}).get(e["id"], {})
            if a.get("value") not in e["options"]:
                out.append((e["id"], f"{e['label']} No answer yet"))
            elif a["value"] in ("exact", "minimum") and not str(a.get("number", "")).isdigit():
                out.append((e["id"], f"{e['label']} Add the number"))
        if any(a.get("value") == "absent" for a in fields.values()) and not data.get("searched"):
            out.append(("searched", "Confirm that you searched the report before coding anything as not mentioned"))
        return out

    def lock(self, code, p):
        self._writable(code, p)
        r = self.row(code, p)
        left = self.problems(json.loads(r["data"]) if r else {})
        if left:
            raise Refused("Not ready to lock. " + left[0][1] + (f", and {len(left) - 1} more." if len(left) > 1 else "."))
        digest = hashlib.sha256(r["data"].encode()).hexdigest()
        with self.db:
            self.db.execute("UPDATE work SET locked=?, digest=? WHERE code=? AND pass=?", (self.now(), digest, code, p))
        self.backup()
        return digest

    def backup(self):
        d = self.private / "backups"
        d.mkdir(exist_ok=True)
        (d / time.strftime("%Y%m%d-%H%M%S.json", time.localtime(self.now()))).write_text(
            json.dumps(self.private_export(), indent=1), encoding="utf-8")

    # -- AI answers, only after the lock ------------------------------------
    def predictions(self, code):
        out = {}
        for f in sorted((self.private / "predictions").glob(f"*/{code}.json")):
            out[f.parent.name] = json.loads(f.read_text(encoding="utf-8"))
        return out

    def reveal(self, code):
        if not self.can_reveal(code):
            raise Refused("AI answers stay hidden until you lock your own" +
                          (" second pass." if code in self.recode else " answers."))
        with self.db:
            self.db.execute("UPDATE work SET revealed=COALESCE(revealed,?) WHERE code=? AND pass=1", (self.now(), code))
        v = self.db.execute("SELECT run,field,error,note FROM verdict WHERE code=?", (code,)).fetchall()
        return dict(mine=self.get(code, 1)["data"], runs=self.predictions(code), verdicts=[dict(x) for x in v])

    def verdict(self, code, run, field, error, note=""):
        if not self.can_reveal(code):
            raise Refused("Lock your own answers first.")
        if field not in cb.IDS or error not in cb.ERROR_TYPES:
            raise Refused("Unknown field or error type.")
        with self.db:
            self.db.execute("REPLACE INTO verdict VALUES(?,?,?,?,?,?)", (code, run, field, error, note, self.now()))

    def amend(self, code, p, field, value, why):
        """Record a later correction. The locked answer itself never changes."""
        r = self.row(code, p)
        if not (r and r["locked"]):
            raise Refused("Only locked answers need a correction.")
        if field not in cb.IDS or value not in cb.VALUES or not why.strip():
            raise Refused("A correction needs a field, a new answer and a reason.")
        was = json.loads(r["data"])["fields"][field]["value"]
        with self.db:
            self.db.execute("INSERT INTO amend VALUES(?,?,?,?,?,?,?)", (code, p, field, was, value, why, self.now()))

    # -- exports -----------------------------------------------------------
    def private_export(self):
        t = lambda n: [dict(r) for r in self.db.execute(f"SELECT * FROM {n}")]
        return dict(codebook=cb.VERSION, work=t("work"), screen=t("screen"), verdict=t("verdict"), amend=t("amend"))

    def csv(self, what="answers"):
        """Locked answers without notes or quotes, so the file can be shared after a check."""
        buf = io.StringIO()
        w = csv.writer(buf)
        locked = self.db.execute("SELECT * FROM work WHERE locked IS NOT NULL ORDER BY code,pass").fetchall()
        if what == "contacts":
            w.writerow(["code", "pass", "order", "by", "to", "learned", "page"])
            for r in locked:
                for i, c in enumerate(json.loads(r["data"]).get("contacts", []), 1):
                    w.writerow([r["code"], r["pass"], i] + [c.get(k, "") for k in ("by", "to", "learned", "page")])
            return buf.getvalue()
        w.writerow(["codebook", "code", "pass", "field", "value", "number", "knew", "page", "confidence", "flagged", "minutes"])
        for r in locked:
            d, m = json.loads(r["data"]), round(r["seconds"] / 60, 1)
            for i in cb.IDS:
                a = d["fields"][i]
                w.writerow([cb.VERSION, r["code"], r["pass"], i, a["value"], "", a.get("knew", ""), a.get("page", ""),
                            a.get("confidence", ""), int(bool(a.get("flag"))), m])
            for e in cb.EXTRAS:
                a = d["extras"][e["id"]]
                w.writerow([cb.VERSION, r["code"], r["pass"], e["id"], a["value"], a.get("number", ""), "", a.get("page", ""), "", 0, m])
        return buf.getvalue()
