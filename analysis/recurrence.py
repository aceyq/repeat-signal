"""
Do events repeat at a place more than that place's own volume would produce by chance?

A corner store with a theft every other day will nearly always have "another theft within
a week". That says the store is busy, not that one theft leads to the next. So every
observed repeat rate here is compared with the rate after shuffling.

The shuffle: within one city and one kind of event, deal the same dates back out to the
same events at random. Every place keeps its exact number of events, and every date keeps
its exact citywide number, so weekends, seasons, and trends are preserved. The only thing
destroyed is the link between WHEN one event happened at a place and WHEN the next did.
Whatever the real data has beyond the shuffled data is the repeat signal.
"""

from __future__ import annotations

from dataclasses import dataclass

import numpy as np
import pandas as pd
from numba import njit

WINDOWS = np.array([7, 14, 30, 90])
MAX_LAG = 90
PERMUTATIONS = 499


@njit(cache=True)
def count_repeats(offsets, days, end, windows, max_lag, min_lag):
    """
    offsets/days: events grouped by place, sorted by day within each place.
    Returns, per place and window: events with enough follow-up, and how many of those had
    another event min_lag..window days later. Also, per exact lag: eligible events and hits.
    An event only counts toward a window it could have been observed for in full.
    """
    n_places = len(offsets) - 1
    eligible = np.zeros((n_places, len(windows)))
    repeated = np.zeros((n_places, len(windows)))
    lag_eligible = np.zeros(max_lag + 1)
    lag_hits = np.zeros(max_lag + 1)
    for p in range(n_places):
        for i in range(offsets[p], offsets[p + 1]):
            room = end - days[i]
            for d in range(min(max_lag, room) + 1):
                lag_eligible[d] += 1
            first = -1  # first later event at least min_lag days on
            previous = -1
            for j in range(i + 1, offsets[p + 1]):
                gap = days[j] - days[i]
                if gap > max_lag or gap > room:
                    break
                if gap != previous:
                    lag_hits[gap] += 1
                    previous = gap
                if first < 0 and gap >= min_lag:
                    first = gap
            for w in range(len(windows)):
                if room >= windows[w]:
                    eligible[p, w] += 1
                    if 0 <= first <= windows[w]:
                        repeated[p, w] += 1
    return eligible, repeated, lag_eligible, lag_hits


@njit(cache=True)
def _sort_within(offsets, days):
    for p in range(len(offsets) - 1):
        days[offsets[p]:offsets[p + 1]].sort()


@dataclass
class RepeatResult:
    events: int
    places: int
    windows: list[dict]
    lags: list[dict]
    per_place: tuple[np.ndarray, np.ndarray, np.ndarray]  # eligible, repeated, expected


def measure(
    events: pd.DataFrame,
    place: str = "place",
    permutations: int = PERMUTATIONS,
    min_lag: int = 1,
    strata: str | None = None,
    end: int | None = None,
    seed: int = 20241,
) -> RepeatResult:
    """
    `events` needs a `day` column and a place column, for one city and one kind.
    `strata`: shuffle dates only within this column, e.g. calendar quarter. That also keeps
    each place's number of events per quarter, so slow local change can't pose as signal.
    """
    end = int(events["day"].max()) if end is None else end
    ordered = events.sort_values([place, "day"], kind="stable")
    codes, _ = pd.factorize(ordered[place], sort=False)
    offsets = np.r_[0, np.flatnonzero(np.diff(codes)) + 1, len(codes)].astype(np.int64)
    days = ordered["day"].to_numpy(np.int64)
    groups = None
    if strata:
        labels = ordered[strata].to_numpy()
        groups = [np.flatnonzero(labels == g) for g in np.unique(labels)]

    eligible, repeated, lag_eligible, lag_hits = count_repeats(offsets, days, end, WINDOWS, MAX_LAG, min_lag)

    rng = np.random.default_rng(seed)
    null_totals = np.zeros((permutations, len(WINDOWS)))
    null_rate = np.zeros((permutations, len(WINDOWS)))
    null_lag = np.zeros((permutations, MAX_LAG + 1))
    expected_place = np.zeros_like(repeated)
    for b in range(permutations):
        if groups is None:
            shuffled = rng.permutation(days)
        else:
            shuffled = days.copy()
            for index in groups:
                shuffled[index] = days[rng.permutation(index)]
        _sort_within(offsets, shuffled)
        e, r, le, lh = count_repeats(offsets, shuffled, end, WINDOWS, MAX_LAG, min_lag)
        null_totals[b] = r.sum(0)
        null_rate[b] = r.sum(0) / e.sum(0)
        null_lag[b] = lh / np.maximum(le, 1)
        expected_place += r / permutations

    observed = repeated.sum(0) / eligible.sum(0)
    low, high = ratio_interval(repeated, expected_place, seed=seed)
    windows = []
    for w, length in enumerate(WINDOWS):
        expected = null_rate[:, w].mean()
        windows.append({
            "window": int(length),
            "eligible": int(eligible[:, w].sum()),
            "observed": float(observed[w]),
            "expected": float(expected),
            "ratio": float(observed[w] / expected) if expected else None,
            "ratio_low": float(low[w]), "ratio_high": float(high[w]),
            "extra_per_1000": float(1000 * (observed[w] - expected)),
            "p": float((1 + (null_rate[:, w] >= observed[w]).sum()) / (permutations + 1)),
        })
    rate = lag_hits / np.maximum(lag_eligible, 1)
    lags = [
        {"lag": d, "observed": float(rate[d]), "expected": float(null_lag[:, d].mean()),
         "null_low": float(np.quantile(null_lag[:, d], 0.025)),
         "null_high": float(np.quantile(null_lag[:, d], 0.975))}
        for d in range(1, MAX_LAG + 1)
    ]
    return RepeatResult(len(events), len(offsets) - 1, windows, lags, (eligible, repeated, expected_place))


def ratio_interval(repeated, expected, draws: int = 1000, seed: int = 0):
    """
    95% bootstrap interval for observed/expected repeats, resampling whole places. Events at
    one place aren't independent, so resampling events would make this look too precise.
    Places with no expected and no observed repeats can't move the ratio and are skipped.
    """
    keep = (expected.sum(1) + repeated.sum(1)) > 0
    repeated, expected = repeated[keep], expected[keep]
    if len(repeated) == 0:
        return np.full(repeated.shape[1], np.nan), np.full(repeated.shape[1], np.nan)
    rng = np.random.default_rng(seed)
    n = len(repeated)
    ratios = np.empty((draws, repeated.shape[1]))
    for b in range(draws):
        weight = np.bincount(rng.integers(0, n, n), minlength=n)
        ratios[b] = (weight @ repeated) / (weight @ expected)
    return np.quantile(ratios, 0.025, axis=0), np.quantile(ratios, 0.975, axis=0)


@njit(cache=True)
def count_alarms(offsets, days, needed, span):
    """Non-overlapping alarms: `needed` events at one place within `span` days."""
    alarms = 0
    for p in range(len(offsets) - 1):
        i = offsets[p]
        while i + needed - 1 < offsets[p + 1]:
            if days[i + needed - 1] - days[i] <= span:
                alarms += 1
                i += needed
            else:
                i += 1
    return alarms


def alarm_test(events: pd.DataFrame, needed: int, span: int, permutations: int = 199, seed: int = 7) -> dict:
    """How many "N reports in S days" alarms appear, and how many the shuffled data sets off."""
    ordered = events.sort_values(["place", "day"], kind="stable")
    codes, _ = pd.factorize(ordered["place"], sort=False)
    offsets = np.r_[0, np.flatnonzero(np.diff(codes)) + 1, len(codes)].astype(np.int64)
    days = ordered["day"].to_numpy(np.int64)
    observed = count_alarms(offsets, days, needed, span)
    rng = np.random.default_rng(seed)
    null = np.empty(permutations)
    for b in range(permutations):
        shuffled = rng.permutation(days)
        _sort_within(offsets, shuffled)
        null[b] = count_alarms(offsets, shuffled, needed, span)
    return {"needed": needed, "span": span, "observed": int(observed), "expected": float(null.mean()),
            "share_expected_by_chance": float(null.mean() / observed) if observed else None}


def kaplan_meier(gaps: np.ndarray, censor: np.ndarray, horizon: int = 365) -> np.ndarray:
    """
    Chance that a place has seen another event by day 1..horizon. `gaps` is NaN where no
    later event was seen; those are followed for `censor` days and then drop out, which is
    different from "never repeated".
    """
    time = np.where(np.isnan(gaps), censor, gaps).astype(int)
    happened = ~np.isnan(gaps)
    surviving, curve = 1.0, np.zeros(horizon + 1)
    at_risk = len(time) - np.r_[0, np.cumsum(np.bincount(np.minimum(time, horizon + 1), minlength=horizon + 2))]
    hits = np.bincount(np.minimum(time[happened], horizon + 1), minlength=horizon + 2)
    for d in range(1, horizon + 1):
        if at_risk[d] > 0:
            surviving *= 1 - hits[d] / at_risk[d]
        curve[d] = 1 - surviving
    return curve
