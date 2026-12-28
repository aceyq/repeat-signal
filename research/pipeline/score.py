"""Scores the extractors against the Home Office labels, on reviews neither was built from."""
import hashlib, math, random


def side(doc):
    """A fixed split by document id. Rules and models may only be shaped by "build"."""
    return "build" if int(hashlib.sha256(f"repeat-signal:{doc}".encode()).hexdigest(), 16) % 10 < 6 else "held"


def tally(pairs):
    tp = sum(t and p for t, p in pairs)
    fp = sum((not t) and p for t, p in pairs)
    fn = sum(t and (not p) for t, p in pairs)
    tn = len(pairs) - tp - fp - fn
    pr, rc = tp / (tp + fp) if tp + fp else None, tp / (tp + fn) if tp + fn else None
    f1 = 2 * tp / (2 * tp + fp + fn) if tp + fp + fn else None
    po = (tp + tn) / len(pairs) if pairs else None
    pe = ((tp + fp) * (tp + fn) + (fn + tn) * (fp + tn)) / len(pairs) ** 2 if pairs else None
    return dict(n=len(pairs), tp=tp, fp=fp, fn=fn, tn=tn, precision=pr, recall=rc, f1=f1, agree=po,
                kappa=(po - pe) / (1 - pe) if pairs and pe < 1 else None)


def interval(pairs, key, draws=2000, seed=7):
    rnd, got = random.Random(seed), []
    for _ in range(draws):
        v = tally([pairs[rnd.randrange(len(pairs))] for _ in pairs])[key]
        if v is not None:
            got.append(v)
    got.sort()
    return [got[int(len(got) * .025)], got[int(len(got) * .975)]] if got else None


def wilson(k, n, z=1.96):
    if not n:
        return [0, 1]
    p, d = k / n, 1 + z * z / n
    c, h = p + z * z / (2 * n), z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n))
    return [(c - h) / d, (c + h) / d]
