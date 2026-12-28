"""Checks every answer against the original page. It shares no code with the reader on purpose."""
import re, unicodedata


def bare(s):
    """Letters and digits only, so spacing, hyphens and curly quotes can't cause a false alarm."""
    return re.sub(r"[^a-z0-9]", "", unicodedata.normalize("NFKC", s).lower())


def check(pages, answers):
    """Returns a list of problems. An answer with a problem must not be used."""
    text = [bare(p) for p in pages]
    bad = []
    for f, a in answers.items():
        for page, quote, side in ((a["page"], a["quote"], "for"), (a["against_page"], a["against"], "against")):
            if not quote:
                continue
            if not page or not 1 <= page <= len(pages):
                bad.append((f, side, "page does not exist"))
            elif bare(quote) not in text[page - 1]:
                bad.append((f, side, "quote is on another page" if any(bare(quote) in t for t in text) else "quote is not in the document"))
        if a["value"] in ("yes", "conflicting") and not a["quote"]:
            bad.append((f, "for", "answer has no quote"))
        if a["value"] == "no" and not a["against"]:
            bad.append((f, "against", "answer has no quote"))
        if a["number"] is not None and not re.search(rf"\b{a['number']}\b", a["quote"]) and not re.search(r"(?i)\b(two|three|four|five|six|seven|eight|nine|ten|\w+teen|eleven|twelve|twenty)\b", a["quote"]):
            bad.append((f, "for", "number is not in the quote"))
    return bad


def year_conflict(pages, years):
    """The library gives a range of years for the death. Flags a review that never mentions any of them."""
    lo, hi = years
    text = " ".join(pages)
    return not any(re.search(rf"\b{y}\b", text) for y in range(lo, hi + 1))
