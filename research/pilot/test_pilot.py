from pilot import results


def test_figures_quoted_in_the_proposal():
    r = results()
    assert r["sf_dv_calls"] == 76704 and r["sf_with_place"] == 0
    assert (r["week_calls"], r["week_linked"]) == (101, 11)
    assert r["dhr_prior_police"][0] == 6 and r["dhr_reviews"] == 8
