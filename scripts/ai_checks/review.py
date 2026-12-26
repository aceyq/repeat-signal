"""
Sign off on AI-written sentences, one at a time.

Shows each sentence with the checker's result and asks for a decision. Decisions are
saved with your name, the date, and the exact wording, so editing a sentence later
cancels its approval.

Usage, from the repository root:  python -m scripts.ai_checks.review
"""

import json
from datetime import date

import pandas as pd

from .build_site_data import HERE, TABLE
from .checker import Checker
from .coverage import complete_months


def main() -> None:
    table = pd.read_parquet(TABLE)
    checker = Checker(table, complete_months(table))
    path = HERE / "reviews.json"
    reviews = json.loads(path.read_text())
    reviewer = input("Your name: ").strip()
    if not reviewer:
        raise SystemExit("A name is needed for the record.")

    for claim in json.loads((HERE / "claims.json").read_text())["drafts"]:
        saved = reviews.get(claim["id"])
        if saved and saved["text"] == claim["text"]:
            continue
        result = checker.check(claim["text"])
        print(f"\n{claim['id']}  {claim['text']}\n     Checker: {result.verdict}. {result.reason}")
        answer = ""
        while answer not in {"a", "r", "s", "q"}:
            answer = input("     [a]pprove  [r]eject  [s]kip  [q]uit: ").strip().lower()
        if answer == "q":
            break
        if answer == "s":
            continue
        reviews[claim["id"]] = {
            "text": claim["text"],
            "decision": "approve" if answer == "a" else "reject",
            "reviewer": reviewer,
            "date": date.today().isoformat(),
            "note": input("     Note (optional): ").strip(),
        }
        path.write_text(json.dumps(reviews, indent=2, ensure_ascii=False) + "\n")
    print("\nSaved. Run: python -m scripts.ai_checks.build_site_data")


if __name__ == "__main__":
    main()
