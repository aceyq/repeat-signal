"""
Checks an AI-written sentence against the project's own data.

The checker never asks a model whether a sentence is true. It reads the sentence with
fixed rules, works out which figure it is about, computes that figure from the
aggregate table, and compares. Same sentence and same data always give the same answer.

Three outcomes:
    pass    every number matches and no wording rule is broken
    block   a number is wrong, or the wording breaks a rule in docs/ETHICS.md
    human   the checker can't tell what to compute, so a person has to decide

A pass is not approval. Nothing counts as approved until a person signs it off
(see review.py).
"""

from __future__ import annotations

import re
from dataclasses import asdict, dataclass, field

import pandas as pd

CITIES = {
    "chicago": ["Chicago"],
    "nyc": ["New York City", "New York"],
    "sf": ["San Francisco"],
}
CITY_LABEL = {"chicago": "Chicago", "nyc": "New York", "sf": "San Francisco"}

# Longest phrases first, so "motor vehicle theft" is never read as "theft".
CATEGORY_PHRASES = [
    ("motor vehicle theft", "motor_vehicle_theft"),
    ("criminal damage", "criminal_damage_vandalism"),
    ("vandalism", "criminal_damage_vandalism"),
    ("sexual offense", "sexual_offense"),
    ("kidnapping", "kidnapping"),
    ("narcotics", "narcotics_drug"),
    ("homicide", "homicide"),
    ("burglar", "burglary"),
    ("robber", "robbery"),
    ("weapons", "weapons"),
    ("assault", "assault_battery"),
    ("arson", "arson"),
    ("fraud", "fraud_deception"),
    ("theft", "theft"),
]

MONTHS = {
    m: i + 1
    for i, m in enumerate(
        ["January", "February", "March", "April", "May", "June", "July",
         "August", "September", "October", "November", "December"]
    )
}

# Wording this project's ethics policy rules out, whatever the numbers say.
WORDING_RULES = [
    (r"\b(because|caused?|causing|due to|led to|drove|driven by|thanks to|as a result)\b",
     "Claims a cause. This data shows patterns, not reasons."),
    (r"\b(proves?|proven|proof|clearly shows)\b",
     "Claims proof. Reported incidents can't prove this."),
    (r"\b(safer|safest|unsafe|dangerous|crime-ridden)\b",
     "Judges a place. Reports measure reporting, not safety."),
    (r"\b(will|is going to|expected to|likely to)\b",
     "Predicts the future. This project doesn't forecast."),
]

UP = r"\b(rose|increased|grew|climbed)\b"
DOWN = r"\b(fell|dropped|declined|decreased)\b"
NUMBER = re.compile(r"(?<![\w.])(\d[\d,]*(?:\.\d+)?)(\s?%)?")


@dataclass
class Step:
    label: str
    detail: str
    ok: bool | None = None


@dataclass
class Result:
    verdict: str
    reason: str
    query: str | None = None
    expected: str | None = None
    steps: list[Step] = field(default_factory=list)

    def to_dict(self) -> dict:
        return asdict(self)


def find_cities(text: str) -> list[str]:
    hits = []
    for key, names in CITIES.items():
        positions = [text.find(n) for n in names if n in text]
        if positions:
            hits.append((min(positions), key))
    return [key for _, key in sorted(hits)]


def find_category(text: str) -> str | None:
    lowered = text.lower()
    return next((cat for phrase, cat in CATEGORY_PHRASES if phrase in lowered), None)


def find_months(text: str) -> list[pd.Timestamp]:
    pattern = r"\b(" + "|".join(MONTHS) + r")\s+(20\d\d)\b"
    return [pd.Timestamp(int(y), MONTHS[m], 1) for m, y in re.findall(pattern, text)]


def find_numbers(text: str) -> list[tuple[str, float, bool]]:
    """(as written, value, is_percent) for every number except years in a date."""
    without_dates = re.sub(r"\b(" + "|".join(MONTHS) + r")\s+20\d\d\b", " ", text)
    out = []
    for match in NUMBER.finditer(without_dates):
        raw = match.group(1).rstrip(",")
        out.append((match.group(0).strip().rstrip(","), float(raw.replace(",", "")), bool(match.group(2))))
    return out


def rounds_to(written: str, stated: float, actual: float) -> bool:
    """True if `actual`, rounded to as many decimals as were written, equals `stated`."""
    digits = written.replace("%", "").strip()
    decimals = len(digits.split(".")[1]) if "." in digits else 0
    return abs(round(actual, decimals) - stated) < 10 ** -(decimals + 6)


class Checker:
    def __init__(self, table: pd.DataFrame, complete_months: dict[str, tuple[pd.Timestamp, pd.Timestamp]]):
        self.table = table
        self.complete = complete_months

    def _sum(self, city: str | None = None, category: str | None = None, month=None) -> int:
        rows = self.table
        if city:
            rows = rows[rows["city"] == city]
        if category:
            rows = rows[rows["category"] == category]
        if month is not None:
            rows = rows[rows["year_month"] == month]
        return int(rows["incident_count"].sum())

    def check(self, text: str) -> Result:
        steps: list[Step] = []

        for pattern, why in WORDING_RULES:
            hit = re.search(pattern, text, re.IGNORECASE)
            if hit:
                steps.append(Step("Check the wording", f"Found “{hit.group(0)}”. {why}", False))
                return Result("block", why, steps=steps)
        steps.append(Step("Check the wording", "No cause, proof, safety, or forecast language.", True))

        cities, category = find_cities(text), find_category(text)
        months, numbers = find_months(text), find_numbers(text)
        city = cities[0] if len(cities) == 1 else None
        is_change = bool(re.search(f"{UP}|{DOWN}", text, re.IGNORECASE))
        is_top = bool(re.search(r"\b(most common|most-reported|largest category)\b", text, re.IGNORECASE))

        if is_change and len(months) == 2 and city and category:
            return self._check_change(text, city, category, months, numbers, steps)
        if is_top and city and category:
            return self._check_top(city, category, numbers, steps)
        if len(cities) > 1 and category and numbers and all(n[2] for n in numbers):
            return self._check_share_list(cities, category, numbers, steps)
        if numbers and not is_change and not is_top and not months:
            if len(cities) > 1 and not category and len(numbers) == len(cities):
                return self._check_total_list(cities, numbers, steps)
            if len(cities) <= 1 and len(numbers) == 1:
                return self._check_single(city, category, numbers[0], steps)

        steps.append(Step("Work out what to compute", "No rule covers this sentence.", None))
        return Result("human", "The checker can't tie this sentence to a figure it knows how to compute.", steps=steps)

    # --- one method per kind of claim -------------------------------------------------

    def _finish(self, steps, query, pairs) -> Result:
        steps.append(Step("Compute it from the data", query, True))
        expected = ", ".join(shown for _, shown, _ in pairs)
        wrong = [(written, shown) for written, shown, ok in pairs if not ok]
        if wrong:
            detail = "; ".join(f"says {w}, data says {s}" for w, s in wrong)
            steps.append(Step("Compare", detail, False))
            return Result("block", f"Wrong number: {detail}.", query, expected, steps)
        steps.append(Step("Compare", f"Matches: {expected}.", True))
        return Result("pass", "Every number matches the data.", query, expected, steps)

    def _check_single(self, city, category, number, steps) -> Result:
        written, stated, is_percent = number
        scope = " and ".join(filter(None, [city and f"city = {city}", category and f"category = {category}"])) or "all rows"
        if is_percent:
            if not (city and category):
                steps.append(Step("Work out what to compute", "A percentage needs one city and one category.", None))
                return Result("human", "It isn't clear what this is a percentage of.", steps=steps)
            actual = 100 * self._sum(city, category) / self._sum(city)
            query = f"SUM(incident_count) WHERE {scope}, divided by the {CITY_LABEL[city]} total"
            return self._finish(steps, query, [(written, f"{actual:.1f}%", rounds_to(written, stated, actual))])
        actual = self._sum(city, category)
        query = "SUM(incident_count) over all rows" if scope == "all rows" else f"SUM(incident_count) WHERE {scope}"
        return self._finish(steps, query, [(written, f"{actual:,}", stated == actual)])

    def _check_total_list(self, cities, numbers, steps) -> Result:
        pairs = []
        for city, (written, stated, _) in zip(cities, numbers):
            actual = self._sum(city)
            pairs.append((written, f"{actual:,}", stated == actual))
        return self._finish(steps, "SUM(incident_count) for each city named, in order", pairs)

    def _check_share_list(self, cities, category, numbers, steps) -> Result:
        if len(numbers) != len(cities):
            steps.append(Step("Work out what to compute", "Cities and percentages don't pair up.", None))
            return Result("human", "The checker can't tell which percentage belongs to which city.", steps=steps)
        pairs = []
        for city, (written, stated, _) in zip(cities, numbers):
            actual = 100 * self._sum(city, category) / self._sum(city)
            pairs.append((written, f"{actual:.1f}%", rounds_to(written, stated, actual)))
        return self._finish(steps, f"{category} as a share of each city's total, in the order named", pairs)

    def _check_top(self, city, category, numbers, steps) -> Result:
        totals = self.table[self.table["city"] == city].groupby("category")["incident_count"].sum()
        top = totals.idxmax()
        query = f"Largest category WHERE city = {city}"
        if top != category:
            steps.append(Step("Compute it from the data", query, True))
            steps.append(Step("Compare", f"says {category}, data says {top}", False))
            return Result("block", f"Wrong category: the largest is {top}.", query, top, steps)
        pairs = [("category", top, True)]
        for written, stated, is_percent in numbers:
            actual = 100 * totals[top] / totals.sum() if is_percent else float(totals[top])
            shown = f"{actual:.1f}%" if is_percent else f"{int(actual):,}"
            pairs.append((written, shown, rounds_to(written, stated, actual)))
        return self._finish(steps, query, pairs)

    def _check_change(self, text, city, category, months, numbers, steps) -> Result:
        first, last = self.complete[city]
        for month in months:
            if not first <= month <= last:
                why = (f"{month:%B %Y} isn't a complete month for {CITY_LABEL[city]} "
                       f"(complete months run {first:%b %Y} to {last:%b %Y}).")
                steps.append(Step("Check the dates", why, False))
                return Result("block", why, steps=steps)
        steps.append(Step("Check the dates", "Both months are complete for this city.", True))

        before, after = (self._sum(city, category, m) for m in months)
        actual = 100 * (after - before) / before
        query = f"SUM(incident_count) WHERE city = {city} and category = {category}, {months[0]:%b %Y} vs {months[1]:%b %Y}"
        said_up = bool(re.search(UP, text, re.IGNORECASE))
        if said_up != (after > before):
            steps.append(Step("Compute it from the data", query, True))
            detail = f"says it {'rose' if said_up else 'fell'}, but it went from {before:,} to {after:,}"
            steps.append(Step("Compare", detail, False))
            return Result("block", f"Wrong direction: {detail}.", query, f"{actual:+.1f}%", steps)
        pairs = []
        for written, stated, is_percent in numbers:
            if is_percent:
                pairs.append((written, f"{abs(actual):.1f}%", rounds_to(written, stated, abs(actual))))
            else:
                match = next((v for v in (before, after) if v == stated), None)
                pairs.append((written, f"{match:,}" if match is not None else f"{before:,} and {after:,}", match is not None))
        if not pairs:
            pairs = [("direction", f"{before:,} to {after:,}", True)]
        return self._finish(steps, query, pairs)
