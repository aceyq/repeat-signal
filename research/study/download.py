"""Downloads the sampled reviews from the UK government library to your private folder."""
import subprocess, sys, tempfile
from pathlib import Path

from store import PRIVATE, load_sample

BASE = "https://homicide-review.homeoffice.gov.uk/download/"


def main(codes):
    out = PRIVATE / "pdf"
    out.mkdir(parents=True, exist_ok=True)
    bad = 0
    for r in load_sample():
        if (codes and r["code"] not in codes) or (not codes and r["status"] != "pilot"):
            continue
        dest = out / f"{r['code']}.pdf"
        if dest.exists():
            print(f"{r['code']}  already here")
            continue
        tmp = Path(tempfile.mkstemp(dir=out, suffix=".part")[1])
        # curl uses the Mac's own certificates, which some Python installs lack.
        ok = subprocess.run(["curl", "-fsSL", "--max-time", "120", "-o", str(tmp), BASE + r["document_id"]]).returncode == 0
        if ok and tmp.read_bytes()[:5] == b"%PDF-":
            tmp.replace(dest)
            print(f"{r['code']}  saved, {dest.stat().st_size // 1024} KB")
        else:
            tmp.unlink()
            bad += 1
            print(f"{r['code']}  failed. Open {BASE}{r['document_id']} in a browser and save it as {dest}")
    return bad


if __name__ == "__main__":
    sys.exit(1 if main(sys.argv[1:]) else 0)
