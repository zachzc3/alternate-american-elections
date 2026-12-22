"""Build data/swing_prim_<year>.json: primary results for the Swingometer's "Primary voters" scenarios.

Reads the Real Politics Atlas repo (its data/ folder and its untracked cache of Wikipedia state articles).

Usage: python -I -X utf8 scripts/build_swing_primaries.py ../politics .
Each race: {id, o: office, p: party of the primary (T = everyone on one ballot), s: state fips or null, sp, src, url,
  c: [[name, party]], st: {fips: [votes per candidate, everyone else]}, cty: {fips: [the same]},
  ev: per candidate [counties, r with the swing since the last presidential election, r with the November margin]}
"""
import json, math, os, re, sys

SRC, OUT = sys.argv[1], sys.argv[2]
MAXC = 4
# County or delegate units published instead of people's votes, so they can't be moved between parties.
NOT_VOTES = {"2016_D": {"IA", "NV", "WA", "WY", "ME", "ND"}}
MIN_SHARE = 0.01   # skip conventions and tiny caucuses: under 1% of the party's November vote


def load(f):
    with open(os.path.join(SRC, "data", f), encoding="utf8") as h:
        return json.load(h)


def county_row(v, listed, total):
    """The atlas keeps each county's top four: with four listed (or votes left over),
    a missing candidate's votes are unknown (None), not zero."""
    gap = total - sum(x or 0 for x in v) > 0.005 * total
    v = [x if x is not None else None if listed >= 4 or gap else 0 for x in v]
    return v + [max(0, total - sum(x or 0 for x in v))]


def infobox(race, po):
    """Statewide votes from the infobox of a cached state article."""
    fn = os.path.join(SRC, "Politics rebuild files", "primaries_pres_states", race, po + ".wiki")
    if not os.path.exists(fn):
        return {}
    t = open(fn, encoding="utf8").read()
    # some states held a primary and a party caucus: use the box with the most votes
    boxes = [box_votes(re.split(r"\n}}\n|\nThe '''", b)[0]) for b in t.split("{{Infobox election")[1:3]]
    return max(boxes, key=lambda d: sum(d.values()), default={})


def box_votes(t):
    out = {}
    for n, nm in re.findall(r"\|\s*candidate(\d)\s*=\s*(.+)", t):
        v = re.search(r"\|\s*popular_vote%s\s*=\s*'*([\d,]+)" % n, t)
        nm = re.sub(r"\[\[(?:[^\]|]*\|)?([^\]]*)\]\]", r"\1", nm)
        nm = re.sub(r"<.*", "", nm)
        nm = re.sub(r"\(.*", "", nm).replace("'", "").strip()
        if re.search(r"uncommitted|uninstructed|no preference|none of|noncommitted", nm, re.I):
            nm = "Uncommitted"
        if v:
            out[nm] = int(v[1].replace(",", ""))
    return out


def corr(rows):
    if len(rows) < 12:
        return None
    w = sum(r[3] for r in rows)
    out = [len(rows)]
    for k in (1, 2):
        a, b = sum(r[0] * r[3] for r in rows) / w, sum(r[k] * r[3] for r in rows) / w
        xy = sum((r[0] - a) * (r[k] - b) * r[3] for r in rows)
        xx, yy = sum((r[0] - a) ** 2 * r[3] for r in rows), sum((r[k] - b) ** 2 * r[3] for r in rows)
        out.append(round(xy / math.sqrt(xx * yy), 2) if xx and yy else None)
    return out


def demean(rows):
    """Compare counties only with others in their own state."""
    by = {}
    for r in rows:
        by.setdefault(r[4], []).append(r)
    out = []
    for l in by.values():
        if len(l) < 8:
            continue
        w = sum(r[3] for r in l)
        m = [sum(r[k] * r[3] for r in l) / w for k in range(3)]
        out += [(r[0] - m[0], r[1] - m[1], r[2] - m[2], r[3], r[4]) for r in l]
    return out


def history(y):
    g = load(f"h/{y}.json")["topo"]["objects"]["c"]["geometries"]
    return {q["properties"]["f"]: q["properties"]["v"] for q in g if q["properties"].get("f") and q["properties"].get("v")}


def november(y):
    """fips -> (margin, margin four years earlier, votes)"""
    out = {}
    if y == 2024:
        for f, r in load("results.json")["counties"].items():
            p = r.get("p")
            if p and p[2] and r["T"]:
                out[f] = ((r["R"] - r["D"]) / r["T"], (p[0] - p[1]) / p[2], r["T"])
        return out
    a, b = history(y), history(y - 4)
    for f, v in a.items():
        if f in b and sum(v) and sum(b[f]):
            out[f] = ((v[0] - v[1]) / sum(v), (b[f][0] - b[f][1]) / sum(b[f]), sum(v))
    return out


def evidence(cty, nc, nov):
    ev = []
    for i in range(nc):
        rows = [(v[i] / sum(x or 0 for x in v), nov[f][0] - nov[f][1], nov[f][0], nov[f][2], f[:2]) for f, v in cty.items() if f in nov and v[i] is not None and sum(x or 0 for x in v)]
        ev.append(corr(demean(rows)))
    return ev


maps = load("primaries_maps.json")["maps"]
for year, sw in ((2024, "swing.json"), (2020, "swing_2020.json"), (2016, "swing_2016.json")):
    states = load(sw)["states"]
    fips = {d["po"]: f for f, d in states.items()}
    nov, races, skipped = november(year), [], []
    for p in "RD":
        key = f"{year}_{p}"
        cd, st = load(f"prim_cty/{key}.json"), {}
        for po, d in maps[key]["prim"].items():
            st[po] = {n: v for n, _, v, _ in d["top"] if v}
        if year == 2024:
            for po in fips:
                box = infobox(key, po)
                if sum(box.values()) > sum(st.get(po, {}).values()):
                    st[po] = {**{n: v for n, v in st.get(po, {}).items() if n not in box}, **box}
        exact = {f: r for f, r in cd["c"].items() if len(r) > 3 and r[2]}
        tot = {}
        for d in st.values():
            for n, v in d.items():
                tot[n] = tot.get(n, 0) + v
        names = [n for n, _ in sorted(tot.items(), key=lambda x: -x[1])][:MAXC]
        S, C, part = {}, {}, {}
        for f, r in exact.items():
            if any(fips.get(po) == f[:2] for po in NOT_VOTES.get(key, ())):
                continue
            v = {cd["cands"][i]: n for i, n, _ in r[3]}
            C[f] = county_row([v.get(n) for n in names], len(r[3]), r[2])
        for po, d in st.items():
            f = fips.get(po)
            if not f or po in NOT_VOTES.get(key, ()):
                if d: skipped.append(f"{key} {po}: not people's votes")
                continue
            row = [d.get(n, 0) for n in names]
            row += [sum(d.values()) - sum(row)]
            cs = [sum(y or 0 for y in x) for x in zip(*(v for g, v in C.items() if g[:2] == f))]
            if cs and sum(cs) >= 0.97 * sum(row):
                known = [max(a, b) for a, b in zip(row[:-1], cs[:-1])]
                row = known + [max(0, max(sum(row), sum(cs)) - sum(known))]
            elif cs and sum(cs) >= 0.9 * sum(row):   # election-night county counts: kept as reported, labeled on the page
                part[f] = round(sum(cs) / sum(row), 3)
            elif cs:
                print("  county sum short", key, po, sum(cs), sum(row))
                for g in [g for g in C if g[:2] == f]:
                    del C[g]
            if sum(row) < MIN_SHARE * states[f][p]:
                skipped.append(f"{key} {po}: {sum(row)} votes")
                for g in [g for g in C if g[:2] == f]:
                    del C[g]
                continue
            S[f] = row
        races.append({"id": f"president-{p}", "o": "President", "p": p, "s": None, "sp": 0,
                      "src": f"Wikipedia, {year} {'Republican' if p == 'R' else 'Democratic'} primaries" + (" and CNN/AP county returns" if year == 2016 else ""),
                      "url": f"https://zachzc3.github.io/politics/primaries.html#{key}",
                      "c": [[n, p] for n in names], "st": S, "cty": C, "part": part, "ev": evidence(C, len(names), nov)})
    if year == 2024:
        for office, fn in (("Governor", "gov_2024.json"), ("Senate", "sen_2024.json")):
            for r in load("prim_races/" + fn)["races"]:
                if len(r["c"]) < 2 or not r["t"] or r["s"] not in fips or r["ro"]:
                    continue
                f, c = fips[r["s"]], r["c"][:MAXC]
                row = [x[2] or 0 for x in c]
                C = {}
                if r["mode"] == "votes":
                    for g, q in r["cty"].items():
                        v = {i: n for i, n, _ in q[3]}
                        C[g] = county_row([v.get(i) for i in range(len(c))], len(q[3]), q[2])
                races.append({"id": f"{office.lower()}-{r['s']}-{r['p']}{'-special' if r['sp'] else ''}", "o": office, "p": r["p"], "s": f, "sp": r["sp"],
                              "src": r.get("src") or "Wikipedia", "url": f"https://zachzc3.github.io/politics/primaries.html#{office.lower()}/2024/{r['s']}/{r['p']}",
                              "c": [[x[0], x[1]] for x in c], "st": {f: row + [max(0, r["t"] - sum(row))]}, "cty": C, "ev": evidence(C, len(c), nov)})
    fn = os.path.join(OUT, "data", f"swing_prim_{year}.json")
    with open(fn, "w", encoding="utf8") as h:
        json.dump({"y": year, "races": races}, h, ensure_ascii=False, separators=(",", ":"))
    print(year, len(races), "races", os.path.getsize(fn) // 1024, "KB; skipped:", skipped)
    for r in races[:2]:
        print("  ", r["id"], [c[0] for c in r["c"]], len(r["st"]), "states", len(r["cty"]), "counties", r["ev"])
