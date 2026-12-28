"""A second reader that shares nothing with the rules: word counts and logistic regression.

It learns from the Home Office labels on the "build" reviews only. It can't point to a sentence,
so its answers are used to compare and never appear as evidence.
"""
from codes import SCORED


def fit_predict(texts, labels, build, held):
    """texts and labels are keyed by document id. Returns {field: {doc: probability}} for the held reviews."""
    from sklearn.feature_extraction.text import TfidfVectorizer
    from sklearn.linear_model import LogisticRegression

    v = TfidfVectorizer(ngram_range=(1, 2), min_df=5, max_df=.9, max_features=20000, sublinear_tf=True, token_pattern=r"(?u)\b[a-zA-Z]{3,}\b")
    X, H = v.fit_transform([texts[d] for d in build]), v.transform([texts[d] for d in held])
    out = {}
    for f in SCORED:
        # One fixed setting for every field, chosen in advance, so nothing is tuned to the answers.
        m = LogisticRegression(C=3.0, class_weight="balanced", max_iter=2000, random_state=0)
        m.fit(X, [labels[d][f] for d in build])
        out[f] = dict(zip(held, m.predict_proba(H)[:, 1].tolist()))
    return out
