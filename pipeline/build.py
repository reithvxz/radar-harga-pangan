"""Reads the WFP price file, tests the forecasts and writes the data for the site.

python pipeline/build.py <folder with wfp_food_prices_idn.csv>
"""
import json
import os
import sys

import numpy as np
import pandas as pd
from sklearn.linear_model import Ridge

ITEMS = {
    "Chili (red, curly)": "cabai", "Onions (shallot, medium)": "bawang-merah", "Garlic (medium)": "bawang-putih",
    "Rice (medium quality)": "beras", "Eggs": "telur", "Meat (chicken)": "ayam", "Meat (beef, first quality)": "sapi",
    "Oil (vegetable)": "minyak", "Sugar (local)": "gula",
}
NAMES = {"ACEH": "Aceh", "DAERAH ISTIMEWA YOGYAKARTA": "Yogyakarta", "DKI JAKARTA": "Jakarta", "KEPULAUAN BANGKA BELITUNG": "Bangka Belitung",
         "NUSA TENGGARA BARAT": "NTB", "NUSA TENGGARA TIMUR": "NTT", "KEPULAUAN RIAU": "Kepulauan Riau"}
START, DENSE, SPLIT = "2020-01", 150, pd.Period("2025-01")
FEATURES = ["l1", "gap", "lev", "nl"]


def load(folder):
    d = pd.read_csv(f"{folder}/wfp_food_prices_idn.csv", low_memory=False)
    x = d[d.commodity.isin(ITEMS) & (d.unit == "KG") & (d.currency == "IDR") & (d.pricetype == "Retail") & d.admin1.notna() & (d.date >= START)].copy()
    x["k"], x["m"] = x.commodity.map(ITEMS), pd.PeriodIndex(x.date, freq="M")
    x = x[x.price > 0]
    # A market ten times above or below the others of that month is a typing mistake, not a price.
    mid = x.groupby(["k", "m"]).price.transform("median")
    bad = (x.price > mid * 6) | (x.price < mid / 6)
    print("left out as typing mistakes:", int(bad.sum()))
    return x[~bad]


def features(P, i, dense, months):
    """What is known at the end of month i-1. Nothing from month i or later is touched."""
    t = months[i - 1]
    p, nat = P.iloc[i - 1], P.median(axis=1)
    l1 = p - P.iloc[i - 2] if months[i - 2] in dense and t in dense else p * 0
    past = P.iloc[max(0, i - 13) : i - 1]
    usual = past.sub(nat.iloc[max(0, i - 13) : i - 1], axis=0).mean()
    f = pd.DataFrame({"l1": l1, "gap": p - nat.iloc[i - 1] - usual, "lev": p - P.iloc[max(0, i - 13) : i].mean(), "p": p})
    f["nl"] = l1.median()
    return f


def fit(tr):
    mu, sd = tr[FEATURES].mean(), tr[FEATURES].std() + 1e-9
    m = Ridge(alpha=300).fit((tr[FEATURES] - mu) / sd, tr.r.clip(-0.4, 0.4))
    return lambda q: m.predict((q[FEATURES] - mu) / sd)


def main(folder):
    x = load(folder)
    months = pd.period_range(START, x.m.max(), freq="M")
    markets = x.groupby("m").market_id.nunique().reindex(months, fill_value=0)
    dense = {m for m in months if markets[m] >= DENSE}
    keys = sorted(x.admin1.unique())
    med = x.groupby(["k", "m", "admin1"]).price.median()
    out = {"months": [str(m) for m in months], "markets": markets.tolist(),
           "provinces": [{"key": k, "name": NAMES.get(k, k.title())} for k in keys], "items": {}, "range": {}, "forecast": {}}
    rng = np.random.default_rng(26)
    for k in ITEMS.values():
        W = med.loc[k].unstack().reindex(index=months, columns=keys)
        out["items"][k] = [[None if pd.isna(v) else int(round(v)) for v in W[a]] for a in keys]
        g = x[x.k == k]
        L = []
        for a in keys:
            q = g[g.admin1 == a]
            q = q[q.m == q.m.max()]
            L.append([str(q.m.max()), int(q.price.min()), int(q.price.max()), int(q.market_id.nunique())])
        out["range"][k] = L

        P = np.log(W)
        rows = []
        for i in range(12, len(months)):
            if months[i - 1] in dense and months[i] in dense and P.iloc[i].notna().sum() > 20 and P.iloc[i - 1].notna().sum() > 20:
                f = features(P, i, dense, months).assign(y=P.iloc[i], m=months[i]).reset_index(names="a")
                rows.append(f[f.p.notna() & f.y.notna()].fillna(0))
        z = pd.concat(rows)
        z["r"] = z.y - z.p
        tests = []
        for m in sorted(z.m.unique()):
            tr, te = z[z.m < m], z[z.m == m].copy()
            if tr.m.nunique() >= 10 and m >= pd.Period("2022-01"):
                te["model"] = fit(tr)(te)
                tests.append(te)
        t = pd.concat(tests)
        t["e0"], t["e1"] = (np.exp(t.p - t.y) - 1).abs(), (np.exp(t.p + t.model - t.y) - 1).abs()
        # The choice is made on 2022 to 2024 only. The model has to win in 95 of 100 redraws of the months.
        by = t[t.m < SPLIT].groupby("m")[["e0", "e1"]].mean()
        d = (by.e0 - by.e1).to_numpy()
        win = float((rng.choice(d, (4000, len(d))).mean(1) > 0).mean())
        use = win >= 0.95
        t["guess"] = t.model if use else 0.0
        t["res"] = t.y - t.p - t.guess
        # The range comes from the errors before each month, so it is tested the way it is used.
        hit = []
        for m in sorted(t[t.m >= SPLIT].m.unique()):
            lo, hi = t[t.m < m].res.quantile([0.1, 0.9])
            now = t[t.m == m]
            hit += list((now.res >= lo) & (now.res <= hi))
        test = t[t.m >= SPLIT]
        lo, hi = t.res.quantile([0.1, 0.9])
        f = features(pd.concat([P, pd.DataFrame(np.nan, index=[months[-1] + 1], columns=keys)]), len(months), dense, list(months) + [months[-1] + 1])
        step = pd.Series(fit(z)(f.fillna(0)), index=keys) if use else pd.Series(0.0, index=keys)
        guess = [None if pd.isna(f.p[a]) else [int(round(np.exp(f.p[a] + step[a] + q))) for q in (lo, 0, hi)] for a in keys]
        track = t.groupby("m").apply(lambda q: pd.Series({"was": np.exp(q.y.median()), "said": np.exp((q.p + q.guess).median())}))
        out["forecast"][k] = {
            "model": use, "win": round(win, 3), "next": guess, "lo": round(float(np.expm1(lo)), 4), "hi": round(float(np.expm1(hi)), 4),
            "pick": [round(float(v) * 100, 2) for v in t[t.m < SPLIT][["e0", "e1"]].mean()],
            "test": [round(float(v) * 100, 2) for v in test[["e0", "e1"]].mean()], "months": int(test.m.nunique()), "inside": round(float(np.mean(hit)), 3),
            "track": [[str(m), int(q.was), int(q.said)] for m, q in track.iterrows()],
        }
        # The usual size of a change in one month, for judging a price that is newer than the data.
        out["forecast"][k]["usual"] = round(float(z.r.abs().quantile(0.8)), 4)
        print(f"{k:13} win {win:.2f} model {use!s:5} pick {out['forecast'][k]['pick']} test {out['forecast'][k]['test']} ({test.m.nunique()} months) inside {np.mean(hit):.2f} range {np.expm1(lo):+.2f} {np.expm1(hi):+.2f}")
    # A broken download must stop here and leave the old data on the site.
    old = json.loads(open("lib/data/prices.json").read()) if os.path.exists("lib/data/prices.json") else None
    assert len(keys) == 34 and len(out["items"]) == 9 and markets.iloc[-1] > 30, "the file looks incomplete"
    assert not old or out["months"][-1] >= old["months"][-1], "the file is older than the data on the site"
    json.dump(out, open("lib/data/prices.json", "w"), separators=(",", ":"))
    print(months[-1], "markets", markets.iloc[-1], "thin months", [str(m) for m in months if m not in dense])


main(sys.argv[1])
