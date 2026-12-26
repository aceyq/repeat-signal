"""Does the method find a signal that's there, and stay quiet when there isn't one?"""

import numpy as np
import pandas as pd
import pytest

from analysis.recurrence import alarm_test, kaplan_meier, measure


def frame(rows):
    return pd.DataFrame(rows, columns=["place", "day"])


def week(result):
    return result.windows[0]


def test_repeat_rate_by_hand():
    # A: days 0 and 5 repeat within 7. B: 0 and 20 don't. Everything has 7 days of follow-up.
    result = measure(frame([("A", 0), ("A", 5), ("B", 0), ("B", 20)]), permutations=5, end=100)
    assert week(result)["eligible"] == 4
    assert week(result)["observed"] == pytest.approx(1 / 4)


def test_window_edges():
    inside = measure(frame([("A", 0), ("A", 7)]), permutations=5, end=100)
    outside = measure(frame([("A", 0), ("A", 8)]), permutations=5, end=100)
    assert week(inside)["observed"] == pytest.approx(0.5)
    assert week(outside)["observed"] == 0


def test_same_day_events_are_not_repeats():
    assert week(measure(frame([("A", 3), ("A", 3)]), permutations=5, end=100))["observed"] == 0


def test_events_without_full_follow_up_are_left_out():
    # Day 95 has only 5 days of follow-up, so it can't be judged on a 7-day window.
    result = measure(frame([("A", 10), ("A", 95)]), permutations=5, end=100)
    assert week(result)["eligible"] == 1


def test_skipping_the_next_day():
    events = frame([("A", 0), ("A", 1), ("B", 0), ("B", 2)])
    result = measure(events, permutations=5, end=100, min_lag=2)
    assert week(result)["observed"] == pytest.approx(1 / 4)


def test_no_signal_in_random_data():
    """Uneven places, busy season, no memory. Naive repeat rates look high; the ratio must not."""
    rng = np.random.default_rng(0)
    popularity = rng.pareto(1.2, 800) + 0.1
    season = 1 + 0.5 * np.sin(np.arange(700) / 58)
    events = pd.DataFrame({
        "place": rng.choice(800, 12_000, p=popularity / popularity.sum()),
        "day": rng.choice(700, 12_000, p=season / season.sum()),
    })
    result = week(measure(events, permutations=80, end=699))
    assert result["observed"] > 0.2  # looks alarming on its own
    assert result["ratio"] == pytest.approx(1, abs=0.03)
    assert result["p"] > 0.01


def test_finds_a_planted_signal():
    rng = np.random.default_rng(1)
    first = pd.DataFrame({"place": rng.integers(0, 4000, 6000), "day": rng.integers(0, 680, 6000)})
    echo = first.sample(300, random_state=2).assign(day=lambda d: d["day"] + rng.integers(1, 6, 300))
    result = week(measure(pd.concat([first, echo]), permutations=80, end=699))
    assert result["ratio"] > 1.5 and result["ratio_low"] > 1 and result["p"] < 0.02


def test_quarter_shuffle_removes_slow_change():
    """A place that is simply busier for one season fools the main shuffle, not the strict one."""
    rng = np.random.default_rng(3)
    rows = [(p, int(d)) for p in range(400) for d in rng.integers(90 * (p % 7), 90 * (p % 7) + 90, 8)]
    events = frame(rows).assign(quarter=lambda d: d["day"] // 90)
    loose = week(measure(events, permutations=60, end=719))["ratio"]
    strict = week(measure(events, permutations=60, end=719, strata="quarter"))["ratio"]
    assert loose > 2
    assert strict == pytest.approx(1, abs=0.06)


def test_shuffle_matches_the_closed_form():
    """Independent check: the chance rate can also be worked out with a formula."""
    rng = np.random.default_rng(4)
    events = pd.DataFrame({"place": rng.integers(0, 500, 5000), "day": rng.integers(0, 700, 5000)})
    end, total = 699, len(events)
    running = np.r_[0, np.cumsum(np.bincount(events["day"], minlength=end + 1))]
    size = events.groupby("place")["day"].transform("size").to_numpy()
    day = events["day"].to_numpy()
    ok = day <= end - 7
    in_window = (running[day[ok] + 8] - running[day[ok] + 1]) / (total - 1)
    formula = (1 - (1 - in_window) ** (size[ok] - 1)).mean()
    assert week(measure(events, permutations=80, end=end))["expected"] == pytest.approx(formula, rel=0.02)


def test_same_seed_same_answer():
    events = frame([("A", 0), ("A", 5), ("B", 9), ("B", 30)])
    assert measure(events, permutations=9, end=99).windows == measure(events, permutations=9, end=99).windows


def test_alarms_do_not_overlap():
    events = frame([("A", d) for d in (0, 1, 2, 3, 4, 5)] + [("B", 0), ("B", 30), ("B", 60)])
    assert alarm_test(events, needed=3, span=14, permutations=5)["observed"] == 2


def test_kaplan_meier_does_not_treat_unfinished_as_never():
    # Two repeat on day 10; two are only followed for 5 days, so they say nothing about day 10.
    curve = kaplan_meier(np.array([10, 10, np.nan, np.nan]), np.array([50, 50, 5, 5]), horizon=20)
    assert curve[9] == 0
    assert curve[10] == pytest.approx(1.0)
