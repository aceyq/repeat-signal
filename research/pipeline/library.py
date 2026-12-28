"""Collects the Home Office library: which reviews carry which labels, and the PDFs themselves."""
import csv, re, subprocess, time, urllib.parse

from codes import CATEGORIES, LABELS, YEARS

SITE = "https://homicide-review.homeoffice.gov.uk"


def get(url):
    # curl uses the Mac's own certificates, which some Python installs lack.
    for wait in (0, 3, 10):
        time.sleep(wait)
        r = subprocess.run(["curl", "-fsSL", "--max-time", "60", url], capture_output=True)
        if r.returncode == 0:
            time.sleep(.3)  # One polite request at a time.
            return r.stdout.decode("utf-8", "replace")
    raise SystemExit(f"The library didn't answer: {r.stderr.decode()[:200]}")


def ids_on(html):
    return list(dict.fromkeys(re.findall(r'href="[^"]*/download/([0-9a-f]{24})', html)))


def search(name, value):
    """Every review the library lists for one filter, reading all of its pages."""
    found = []
    for page in range(20):
        q = urllib.parse.urlencode({name: value, "pagination[pageNumber]": page, "pagination[pageSize]": 100} if name else {"pagination[pageNumber]": page, "pagination[pageSize]": 100})
        new = [i for i in ids_on(get(f"{SITE}/?{q}")) if i not in found]
        found += new
        if len(new) < 100:
            break
    return found


def collect(path):
    everything = search("", "")
    if len(everything) < 600:
        raise SystemExit(f"Only {len(everything)} reviews were listed. The library's page may have changed, so nothing was saved.")
    col = {k: set(search("Keywords[]", v)) for k, v in LABELS.items()}
    col |= {k: set(search("internal.dhr-category[]", v)) for k, v in CATEGORIES.items()}
    years = {y: set(search("Basic Case Details.Date of death - year[]", y)) for y in YEARS}
    if any(len(v) == len(everything) for v in col.values()):
        raise SystemExit("A filter returned the whole library, so the site is ignoring it. Nothing was saved.")
    with open(path, "w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["id", "years", *col])
        for i in sorted(everything):
            w.writerow([i, next((y.replace(",", "-") for y, s in years.items() if i in s), ""), *(int(i in s) for s in col.values())])
    return len(everything)


def frame(rows):
    """Partner homicides. Deaths by suicide are reviewed too, but they are a different question."""
    return [r for r in rows if r["partner_homicide"] == "1" and r["victim_suicide"] == "0" and r["not_ruled"] == "0"]


def load(path):
    with open(path, newline="") as f:
        return list(csv.DictReader(f))


def pdfs(ids, folder):
    folder.mkdir(parents=True, exist_ok=True)
    missing = []
    for n, i in enumerate(ids, 1):
        dest = folder / f"{i}.pdf"
        if not dest.exists():
            part = dest.with_suffix(".part")
            r = subprocess.run(["curl", "-fsSL", "--max-time", "180", "-o", str(part), f"{SITE}/download/{i}"])
            if r.returncode == 0 and part.read_bytes()[:5] == b"%PDF-":
                part.replace(dest)
                time.sleep(.3)
            else:
                part.unlink(missing_ok=True)
                missing.append(i)
        if n % 25 == 0:
            print(f"{n} of {len(ids)}")
    return missing
