"""Build data/six_party.json: how each county and state might vote in a six-party system, from who was popular in primaries.

Usage: python -I -X utf8 scripts/build_six_party.py ../politics .
Reads the Real Politics Atlas repo (data/ and its untracked county religion file).

Idea: Harris's and Trump's November 2024 votes are split by the primary candidates each place liked.
  Democratic side  Sanders -> Progressive; Clinton 2016 -> Labor or Centrist, using the share of non-Sanders/Warren votes
                   that went to Buttigieg, Klobuchar and Bloomberg (instead of Biden) in the 2020 contests through Super Tuesday
  Republican side  2016: Trump -> America First; Cruz, Carson, Huckabee, Santorum -> Christian Conservative;
                   Rubio, Bush, Fiorina, Christie -> Reform Conservative; Kasich -> Centrist
Real 2016 county counts are used where the contest was still open: Republican states voting through March 15, and
Democratic primaries (not caucuses). Everywhere else is an estimate from similar counties (a weighted ridge regression on
race and education, religion, size, region and past vote), matched to the statewide result where there is a usable one.
County files list the top three candidates; the ones below them are estimated from the statewide totals.
Writes {states, names, check, cty: {fips: [D, R, sanders, moderate share of the rest, trump, christian, reform, kasich, srcD, srcR, haley 2024 or null]}}
  src: 0 = real count, 1 = estimate matched to the statewide primary, 2 = estimate only.  Shares are per thousand.
"""
import html, json, os, re, sys
import numpy as np

SRC, OUT = sys.argv[1:3]
load = lambda f: json.load(open(os.path.join(SRC, "data", f), encoding="utf8"))
SW, RES, GEO = load("swing.json"), load("results.json")["counties"], None
REL = json.load(open(os.path.join(SRC, "Politics rebuild files", "shifts", "relig.json"), encoding="utf8"))["2020"]
PO = {f: s["po"] for f, s in SW["states"].items()}
H12 = {g["properties"]["f"]: g["properties"]["v"] for g in load("h/2012.json")["topo"]["objects"]["c"]["geometries"] if g["properties"].get("f") and g["properties"].get("v")}
MAPS = load("primaries_maps.json")["maps"]

REGION = {**dict.fromkeys("CT ME MA NH RI VT NJ NY PA".split(), 0), **dict.fromkeys("IL IN MI OH WI IA KS MN MO NE ND SD".split(), 1),
          **dict.fromkeys("DE FL GA MD NC SC VA DC WV AL KY MS TN AR LA OK TX".split(), 2)}
FIPS = [f for f, r in RES.items() if r["T"] and f[:2] in PO]


def features(f):
    st, r = SW["states"][f[:2]], RES[f]
    c = SW["counties"].get(f, st["c"] + [0] * 3)[:5]
    n = sum(c) or 1
    c = [x / n for x in c]
    v = H12.get(f)
    r12 = v[0] / sum(v[:2]) if v and sum(v[:2]) else None
    r24 = r["R"] / (r["R"] + r["D"])
    g = REL.get(f)
    rel = [max(0, x) / g[0] for x in (g[5] + g[8], g[1], g[3], g[4], g[6], g[7])   # Baptist and Pentecostal, Catholic, Latter-day Saint, Lutheran, Methodist, oldline
          ] if g and g[0] else None
    return c, r12, r24, rel, np.log10(max(n, 300))


raw = {f: features(f) for f in FIPS}
# fill counties without a 2012 result or religion count (Alaska, Connecticut's new regions) with their state's or the national average
def fill(k, f):
    v = raw[f][k]
    if v is not None: return v
    same = [raw[g][k] for g in FIPS if g[:2] == f[:2] and raw[g][k] is not None] or ([raw[f][2]] if k == 1 else [raw[g][k] for g in FIPS if raw[g][k] is not None])
    return np.mean(same, axis=0)
rows = []
for f in FIPS:
    c, _, r24, _, size = raw[f]
    r12, rel, reg = fill(1, f), list(fill(3, f)), REGION.get(PO[f[:2]], 3)
    rel = [min(x, .8) for x in rel]
    rows.append([c[0], c[1], c[2], c[3], size, r12, r24 - r12, (r24 - r12) * c[0], *rel, c[2] * (reg == 2), c[1] * size, *[float(reg == k) for k in range(3)]])
X = np.array(rows); X = (X - X.mean(0)) / X.std(0); X = np.hstack([np.ones((len(X), 1)), X])
IX = {f: i for i, f in enumerate(FIPS)}


def ridge(ix, Y, w, lam):
    A = X[ix]; P = np.eye(A.shape[1]) * lam; P[0, 0] = 0
    return np.linalg.solve(A.T @ (A * w[:, None]) + P, A.T @ (Y * w[:, None]))


def soft(Z):
    Z = np.hstack([Z, np.zeros((len(Z), 1))]); E = np.exp(Z - Z.max(1, keepdims=True)); return E / E.sum(1, keepdims=True)


LAM = float(os.environ.get('LAM', 80))
def fit(train, lam=LAM):
    """train: {fips: (shares, votes)} -> predicted shares for every county, plus the error when each state is left out."""
    fs = list(train); ix = np.array([IX[f] for f in fs]); S = np.array([train[f][0] for f in fs]); S = (S + .004) / (S + .004).sum(1, keepdims=True)
    v = np.array([train[f][1] for f in fs]); w = np.sqrt(v); w = w / w.mean(); L = np.log(S[:, :-1] / S[:, -1:]); err = np.zeros_like(S); base = np.zeros_like(S)
    for s in {f[:2] for f in fs}:
        o = np.array([f[:2] == s for f in fs]); B = ridge(ix[~o], L[~o], w[~o], lam)
        err[o] = soft(X[ix[o]] @ B) - S[o]; base[o] = (S[~o] * v[~o, None]).sum(0) / v[~o].sum() - S[o]
    mae = lambda e: [round(float(x) * 100, 1) for x in (np.abs(e) * v[:, None]).sum(0) / v.sum()]
    return X @ ridge(ix, L, w, lam), mae(err), mae(base), len({f[:2] for f in fs})


def match(Z, fs, target, vote):
    """Shift one state's predictions so they add up to its real statewide primary."""
    ix = [IX[f] for f in fs]; z = Z[ix].copy(); t = np.array(target); t = (t + .002) / (t + .002).sum(); v = np.array(vote, float)
    for _ in range(200):
        s = (soft(z) * v[:, None]).sum(0) / v.sum(); z += np.log(t[:-1] / t[-1]) - np.log(s[:-1] / s[-1])
    return z


LANES = [["Donald Trump"], ["Ted Cruz", "Ben Carson", "Mike Huckabee", "Rick Santorum"], ["Marco Rubio", "Jeb Bush", "Carly Fiorina", "Chris Christie"], ["John Kasich"]]
# Every candidate's statewide votes, 2016 R, from the saved Wikipedia results page (the county file and maps list only the top few)
def full_2016():
    t = open(os.path.join(SRC, "Politics rebuild files", "primaries", "2016_R_results.html"), encoding="utf8").read(); out, cols = {}, None
    known = {re.sub(" ", "", n): n for n in sum(LANES, []) + ["Rand Paul", "Jim Gilmore"]}
    for row in re.findall(r"<tr.*?</tr>", t, re.S):
        c = [html.unescape(re.sub("<[^>]+>", "", x)).strip() for x in re.findall(r"<t[dh][^>]*>(.*?)</t[dh]>", row, re.S)]
        if "Dates" in c and "Contest" in c: cols = [known.get(re.sub(r"\s", "", x)) for x in c[2:]]; continue
        if not cols or len(c) < len(cols): continue
        po = next((SW["states"][f]["po"] for f in sorted(PO, key=lambda f: -len(SW["states"][f]["n"])) for x in c[:2] if x.startswith(SW["states"][f]["n"])), None)
        if not po or po in out: continue
        v = {}
        for n, x in zip(cols, c[-len(cols):]):
            m = re.search(r"\(([\d,]+)\s*vot", x)
            if n: v[n] = int(m[1].replace(",", "")) if m else 0
        if sum(v.values()): out[po] = v
    return out


FULL = {}
def rest_fill(rows, state):
    """Votes below each county's top three: start from the statewide mix, then scale until counties match both their own leftover
    votes and the statewide totals; nobody may pass the county's third place."""
    names = [n for n, v in state.items() if v]
    K = np.array([[g.get(n, np.nan) for n in names] for g, _ in rows]); un = np.isnan(K); left = np.array([x for _, x in rows], float)
    goal = np.maximum(0, np.array([state[n] for n in names]) - np.nansum(K, 0)); cap = np.array([min(g.values()) for g, _ in rows])[:, None]
    A = un * np.maximum(goal, 1e-9)
    for _ in range(80):
        A *= (goal / np.maximum(A.sum(0), 1e-9)); A = np.minimum(A, cap); A *= (left / np.maximum(A.sum(1), 1e-9))[:, None]; A = np.minimum(A, cap)
    return [{**g, **{n: float(A[i, j]) for j, n in enumerate(names) if un[i, j]}} for i, (g, _) in enumerate(rows)]


def counts(key, lanes, states):
    d = load(f"prim_cty/{key}.json"); out, st = {}, {}
    for f, r in d["c"].items():
        if len(r) < 4 or not r[2] or f not in IX or PO[f[:2]] not in states: continue
        got = {d["cands"][i]: n for i, n, _ in r[3]}
        st.setdefault(PO[f[:2]], []).append((f, got, max(0, r[2] - sum(got.values()))))
    for po, l in st.items():
        full = FULL.get(po) if key == "2016_R" else None
        gs = rest_fill([(g, x) for _, g, x in l], full) if full else [g for _, g, _ in l]
        for (f, _, _), g in zip(l, gs):
            v = [sum(g.get(n, 0) for n in q) for q in lanes]
            if sum(v) >= 20: out[f] = (np.array(v) / sum(v), sum(v))
    return out


def statewide(key, lanes, po):
    t = FULL[po] if key == "2016_R" else {n: v or 0 for n, _, v, _ in MAPS[key]["prim"][po]["top"]}
    return np.array([sum(t.get(n, 0) for n in l) for l in lanes], float)


# ---- Republican side: contests through March 15, 2016, while at least four candidates were running
EARLY = set("IA NH SC NV AL AR GA MA OK TN TX VT VA KY LA HI ID MI MS FL IL MO NC OH".split())
FULL.update(full_2016())
assert EARLY <= set(FULL), EARLY - set(FULL)
realR = counts("2016_R", LANES, EARLY)
print("statewide vs. counties, 2016 R (lanes, %):", {po: [[int(round(x)) for x in 100 * statewide("2016_R", LANES, po) / statewide("2016_R", LANES, po).sum()], [int(round(x)) for x in 100 * sum(v[0] * v[1] for f, v in realR.items() if PO[f[:2]] == po) / sum(v[1] for f, v in realR.items() if PO[f[:2]] == po)]] for po in sorted({PO[f[:2]] for f in realR})})
HOME = {"TX", "FL", "OH"}   # Cruz, Rubio and Kasich at home: real counts kept, but not used to estimate other states
ZR, maeR, baseR, nR = fit({f: v for f, v in realR.items() if PO[f[:2]] not in HOME})
# ---- Democratic side: Sanders vs. Clinton primaries, 2016 (caucuses drew few voters and favored Sanders)
CAUCUS = set("IA NV CO MN KS NE ME ID UT AK HI WA WY ND".split())
DL = [["Bernie Sanders"], ["Hillary Clinton"]]
realD = counts("2016_D", DL, set(PO.values()) - CAUCUS)
ZD, maeD, baseD, nD = fit({f: v for f, v in realD.items() if PO[f[:2]] != "VT"})
srcR, srcD = {f: 0 if f in realR else 2 for f in FIPS}, {f: 0 if f in realD else 2 for f in FIPS}
by = {}
for f in FIPS: by.setdefault(PO[f[:2]], []).append(f)
for po, fs in by.items():
    for key, lanes, Z, real, src, ok, p in (("2016_R", LANES, ZR, realR, srcR, po in EARLY, "R"), ("2016_D", DL, ZD, realD, srcD, po not in CAUCUS, "D")):
        if ok and not any(f in real for f in fs):
            Z[[IX[f] for f in fs]] = match(Z, fs, statewide(key, lanes, po), [RES[f][p] for f in fs])
            for f in fs: src[f] = 1
PR, PD = soft(ZR), soft(ZD)
for f, (s, _) in realR.items(): PR[IX[f]] = s
for f, (s, _) in realD.items(): PD[IX[f]] = s

# ---- moderate lane, 2020: state results through Super Tuesday, spread to counties by race and education
MODS = {"Pete Buttigieg", "Amy Klobuchar", "Michael Bloomberg"}
pts = []
for c in load("prim_time/2020_D.json")["contests"]:
    if c["ab"] and c["d"] <= "2020-03-03":
        p = dict(c["p"]); m, b = sum(p.get(n, 0) for n in MODS), p.get("Joe Biden", 0)
        f = next(k for k, v in PO.items() if v == c["ab"]); q = np.array(SW["states"][f]["c"], float); q /= q.sum()
        if m + b: pts.append((c["ab"], m / (m + b), q[2], q[1]))
M = np.array([[1, b, w] for _, _, b, w in pts]); y = np.log([p[1] / (1 - p[1]) for p in pts])
P2 = np.diag([0, .02, .02]); B2 = np.linalg.solve(M.T @ M + P2, M.T @ y)
looE = [abs(1 / (1 + np.exp(-M[i] @ np.linalg.solve(np.delete(M, i, 0).T @ np.delete(M, i, 0) + P2, np.delete(M, i, 0).T @ np.delete(y, i)))) - pts[i][1]) for i in range(len(pts))]
mod = {f: float(1 / (1 + np.exp(-(B2 @ [1, raw[f][0][2], raw[f][0][1]])))) for f in FIPS}

# ---- a check the model never saw: does the non-Trump, non-Cruz 2016 vote line up with Haley in 2024?
h24 = load("prim_cty/2024_R.json"); T, H = h24["cands"].index("Donald Trump"), h24["cands"].index("Nikki Haley"); haley = {}
for f, r in h24["c"].items():
    if len(r) > 3 and r[2] and f in IX:
        g = {i: n for i, n, _ in r[3]}
        if g.get(T) and g.get(H): haley[f] = g[H] / r[2]
def within(fs):
    a = np.array([(PR[IX[f], 2] + PR[IX[f], 3], haley[f], RES[f]["R"], int(f[:2])) for f in fs])
    for s in set(a[:, 3]):
        o = a[:, 3] == s; a[o, :2] -= np.average(a[o, :2], axis=0, weights=a[o, 2])
    w = a[:, 2]; return round(float((a[:, 0] * a[:, 1] * w).sum() / np.sqrt((a[:, 0] ** 2 * w).sum() * (a[:, 1] ** 2 * w).sum())), 2), len(fs)

cty = {}
for f in FIPS:
    i = IX[f]; r = RES[f]; k = lambda x: int(round(float(x) * 1000))
    cty[f] = [r["D"], r["R"], k(PD[i, 0]), k(mod[f]), *[k(x) for x in PR[i]], srcD[f], srcR[f], k(haley[f]) if f in haley else None]
check = {"rep": {"mae": maeR, "flat": baseR, "states": nR}, "dem": {"mae": maeD, "flat": baseD, "states": nD}, "mod": {"mae": round(float(np.mean(looE)) * 100, 1), "states": len(pts)},
         "haley_real": within([f for f in haley if srcR[f] == 0]), "haley_est": within([f for f in haley if srcR[f] != 0])}
out = {"states": {f: [s["n"], s["po"], s["ev"]] for f, s in SW["states"].items()}, "names": {f: RES[f]["n"] for f in FIPS}, "check": check, "cty": cty}
fn = os.path.join(OUT, "data", "six_party.json"); json.dump(out, open(fn, "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"))
print(os.path.getsize(fn) // 1024, "KB", len(cty), "counties; real R", len(realR), "real D", len(realD)); print(json.dumps(check)); print("mod", [(p[0], round(p[1], 2)) for p in pts], B2)

if "--show" in sys.argv:
    for pull in (0, .25):
        nat, wins, ev = np.zeros(6), np.zeros(6, int), np.zeros(6, int); cw = np.zeros(6, int); lines = []
        for po, fs in by.items():
            t = np.zeros(6)
            for f in fs:
                D, R, s, m, a, c, r, k = [x / (1 if j < 2 else 1000) for j, x in enumerate(cty[f][:8])]
                q = 1 - pull; v = np.array([D * s, D * (1 - s) * (1 - m), D * (1 - s) * m + R * k * q, R * r * q, R * c * q, R * (a + (1 - a) * pull)]); t += v; cw[v.argmax()] += 1
            nat += t; wins[t.argmax()] += 1; ev[t.argmax()] += SW["states"][fs[0][:2]]["ev"]; lines.append(po + " " + " ".join(f"{x:.0f}" for x in t / t.sum() * 100))
        print("pull", pull, "PRG LAB CTR REF CHR AMF", (nat / nat.sum() * 100).round(1), "states", wins, "EV", ev, "counties", cw); print(" | ".join(lines))
