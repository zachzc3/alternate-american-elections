"""Builds map-studio/elections.js: every election the modern 50-state map can show (1964-2024).

State winners, electoral votes and split districts come from data/studio/<year>.json. The facts below
(tickets, official popular votes, turnout) are the published national figures, because the vote totals in
data/studio are sums of county returns and run slightly off the official count.
Each year is checked against the electoral votes its winners were pledged. Run from the repo root.
"""
import json, re

# year: date, turnout %, all votes cast, president before, [id, nominee, running mate, home state, votes, pledged EV], ..., note
F = {
 1964: ("November 3, 1964", 63.8, 70639284, ("Lyndon B. Johnson", "D"),
   [("D", "Lyndon B. Johnson", "Hubert Humphrey", "Texas", 43129040, 486), ("R", "Barry Goldwater", "William E. Miller", "Arizona", 27175754, 52)], ""),
 1968: ("November 5, 1968", 62.5, 73199998, ("Lyndon B. Johnson", "D"),
   [("R", "Richard Nixon", "Spiro Agnew", "New York", 31783783, 302), ("D", "Hubert Humphrey", "Edmund Muskie", "Minnesota", 31271839, 191),
    ("T", "George Wallace", "Curtis LeMay", "Alabama", 9901118, 45, "American Independent", "AIP", "#FF7F00")],
   "One North Carolina elector pledged to Nixon voted for Wallace, making the official count 301–191–46."),
 1972: ("November 7, 1972", 56.2, 77744027, ("Richard Nixon", "R"),
   [("R", "Richard Nixon", "Spiro Agnew", "California", 47168710, 521), ("D", "George McGovern", "Sargent Shriver", "South Dakota", 29173222, 17)],
   "One Virginia elector pledged to Nixon voted for John Hospers, making the official count 520–17."),
 1976: ("November 2, 1976", 54.8, 81531584, ("Gerald Ford", "R"),
   [("D", "Jimmy Carter", "Walter Mondale", "Georgia", 40831881, 297), ("R", "Gerald Ford", "Bob Dole", "Michigan", 39148634, 241)],
   "One Washington elector pledged to Ford voted for Ronald Reagan, making the official count 297–240."),
 1980: ("November 4, 1980", 54.2, 86509678, ("Jimmy Carter", "D"),
   [("R", "Ronald Reagan", "George H. W. Bush", "California", 43903230, 489), ("D", "Jimmy Carter", "Walter Mondale", "Georgia", 35480115, 49),
    ("I", "John B. Anderson", "Patrick Lucey", "Illinois", 5719850, 0)], ""),
 1984: ("November 6, 1984", 55.2, 92653233, ("Ronald Reagan", "R"),
   [("R", "Ronald Reagan", "George H. W. Bush", "California", 54455472, 525), ("D", "Walter Mondale", "Geraldine Ferraro", "Minnesota", 37577352, 13)], ""),
 1988: ("November 8, 1988", 52.8, 91594686, ("Ronald Reagan", "R"),
   [("R", "George H. W. Bush", "Dan Quayle", "Texas", 48886597, 426), ("D", "Michael Dukakis", "Lloyd Bentsen", "Massachusetts", 41809476, 112)],
   "One West Virginia elector pledged to Dukakis voted for Lloyd Bentsen, making the official count 426–111."),
 1992: ("November 3, 1992", 58.1, 104423923, ("George H. W. Bush", "R"),
   [("D", "Bill Clinton", "Al Gore", "Arkansas", 44909889, 370), ("R", "George H. W. Bush", "Dan Quayle", "Texas", 39104550, 168),
    ("I", "Ross Perot", "James Stockdale", "Texas", 19743821, 0)], ""),
 1996: ("November 5, 1996", 51.7, 96277634, ("Bill Clinton", "D"),
   [("D", "Bill Clinton", "Al Gore", "Arkansas", 47401185, 379), ("R", "Bob Dole", "Jack Kemp", "Kansas", 39197469, 159),
    ("T", "Ross Perot", "Pat Choate", "Texas", 8085294, 0, "Reform", "REF", "#6A287E")], ""),
 2000: ("November 7, 2000", 54.2, 105405100, ("Bill Clinton", "D"),
   [("R", "George W. Bush", "Dick Cheney", "Texas", 50456002, 271), ("D", "Al Gore", "Joe Lieberman", "Tennessee", 50999897, 267)],
   "One D.C. elector pledged to Gore abstained, making the official count 271–266."),
 2004: ("November 2, 2004", 60.1, 122295345, ("George W. Bush", "R"),
   [("R", "George W. Bush", "Dick Cheney", "Texas", 62040610, 286), ("D", "John Kerry", "John Edwards", "Massachusetts", 59028444, 252)],
   "One Minnesota elector pledged to Kerry voted for John Edwards, making the official count 286–251."),
 2008: ("November 4, 2008", 61.6, 131313820, ("George W. Bush", "R"),
   [("D", "Barack Obama", "Joe Biden", "Illinois", 69498516, 365), ("R", "John McCain", "Sarah Palin", "Arizona", 59948323, 173)], ""),
 2012: ("November 6, 2012", 58.6, 129085410, ("Barack Obama", "D"),
   [("D", "Barack Obama", "Joe Biden", "Illinois", 65915795, 332), ("R", "Mitt Romney", "Paul Ryan", "Massachusetts", 60933504, 206)], ""),
 2016: ("November 8, 2016", 60.1, 136669276, ("Barack Obama", "D"),
   [("R", "Donald Trump", "Mike Pence", "New York", 62984828, 306), ("D", "Hillary Clinton", "Tim Kaine", "New York", 65853514, 232)],
   "Seven electors broke their pledges, making the official count 304–227."),
 2020: ("November 3, 2020", 66.6, 158429631, ("Donald Trump", "R"),
   [("D", "Joe Biden", "Kamala Harris", "Delaware", 81283501, 306), ("R", "Donald Trump", "Mike Pence", "Florida", 74223975, 232)], ""),
 2024: ("November 5, 2024", 64.3, 155238302, ("Joe Biden", "D"),
   [("R", "Donald Trump", "JD Vance", "Florida", 77302580, 312), ("D", "Kamala Harris", "Tim Walz", "California", 75017613, 226)], ""),
}

out = {}
for y, (date, turnout, total, prior, cands, note) in F.items():
    d = json.load(open(f"data/studio/{y}.json")); keys = [c["k"] for c in d["c"]]
    third = cands[2][0] if len(cands) > 2 else None
    pid = lambda i: {"O": third}.get(keys[i], keys[i])
    ev, win, split, tally = {}, {}, {}, {}
    def add(p, n): tally[p] = tally.get(p, 0) + n
    for r in d["st"]:
        ab, n, w = r[1], r[3], pid(r[5])
        if y == 2000 and ab == "DC": n = 3   # one elector abstained; D.C. still had three votes
        ev[ab], win[ab] = n, w
        if (ab == "ME" and y >= 1972) or (ab == "NE" and y >= 1992):
            flip = {x[0]: pid(x[2]) for x in ((r[7] or {}).get("d") or [])}
            split[ab] = [flip.get(f"{ab}-{i}", w) for i in range(1, n - 1)]
            add(w, 2); [add(p, 1) for p in split[ab]]
        else: add(w, n)
    want = {c[0]: c[5] for c in cands if c[5]}
    assert len(ev) == 51 and sum(ev.values()) == 538 and tally == want, (y, tally, want)
    votes = sum(c[4] for c in cands); assert 0 < total - votes < total * .06, y
    for c in cands:   # official votes should be close to this repo's county sums
        got = next((x["pv"] for x in d["c"] if x["k"] == c[0]), None)
        assert not got or abs(got / c[4] - 1) < .015, (y, c[1], got)
    groups = {}
    for ab, w in win.items(): groups.setdefault(w, []).append(ab)
    e = {"date": date, "turnout": turnout, "other": total - votes, "prior": prior,
         "c": [[c[0], c[1], c[2], c[3], c[4], *c[6:]] for c in cands], "win": {k: " ".join(sorted(v)) for k, v in groups.items()},
         "ev": " ".join(f"{a}{n}" for a, n in sorted(ev.items())), "split": split}
    if note: e["note"] = note
    out[y] = e
    print(y, tally, [f"{c[1]} {c[4]/total*100:.1f}%" for c in cands])

with open("map-studio/elections.js", "w") as f:
    f.write("// Generated by scripts/build_map_studio_elections.py; edit that, not this.\nconst REAL_ELECTIONS = {\n")
    f.write(",\n".join(f"{y}:{json.dumps(e, ensure_ascii=False, separators=(',', ':'))}" for y, e in out.items()) + "\n};\n")
