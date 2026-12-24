"""County traits and moves for the data-driven region presets in nation.html.
Usage: python3 scripts/build_regions.py <politics checkout> <state-migration checkout>
(from this repository's root; needs numpy, scipy and shapely).
Reads politics: data/cty, data/h; state-migration: social_cty.json, home_cty.json, groups/, countyflows/, places.json.
Writes data/regions.json, every list in the county order of data/h/2020.json:
  years    elections behind the politics columns
  cols     [key, label, group, unit] per trait
  v        one list per trait: tenths of a point (pct), dollars (usd) or residents per square mile (den)
  mig      migration map: 18 coordinates per county, scaled by 1000. Counties that trade movers sit close together
  flows    [county gap, county, movers, ...]: IRS 2023-24 movers between each pair, both directions summed
  city     [name, residents] of the largest city or town centered in the county, or 0
"""
import collections, glob, json, re, sys
import numpy as np
from scipy.sparse import coo_matrix, diags
from scipy.sparse.linalg import eigsh
from shapely import STRtree
from shapely.geometry import Point, Polygon

POL, MIG = [p.rstrip('/') + '/' for p in sys.argv[1:3]]
load = lambda p: json.load(open(p, encoding='utf8'))
topo = load('data/h/2020.json')['topo']
geo = topo['objects']['c']['geometries']
FIPS = [g['properties']['f'] for g in geo]
STATE = [g['properties']['s'] for g in geo]
N = len(FIPS)
at = {f: i for i, f in enumerate(FIPS)}

# Census rows. Chugach and Copper River share the figures of the old Valdez-Cordova area.
social, home, groups = load(MIG + 'social_cty.json'), load(MIG + 'home_cty.json'), load(MIG + 'groups/counties.json')
assert social['f'] == home['f'] == groups['f']
src = {f: i for i, f in enumerate(social['f'])}
pick = [src[{'02063': '02261', '02066': '02261'}.get(f, f)] for f in FIPS]
num = lambda rows: np.array([[v or 0 for v in rows[i]] for i in pick], float)
S, H = num(social['s']), num(home['s'])
residents = np.maximum(S[:, 0] + S[:, 1], 1)
share = lambda A, idx, base: 100 * A[:, idx].sum(1) / np.maximum(A[:, base].sum(1), 1)

# Geometry
tr = topo.get('transform')
arcs = []
for a in topo['arcs']:
    a = np.array(a, float)
    arcs.append(np.cumsum(a[:, :2], 0) * tr['scale'] + tr['translate'] if tr else a)
def ring(r):
    out = []
    for k in r:
        a = arcs[k] if k >= 0 else arcs[~k][::-1]
        out += [tuple(p) for p in (a[1:] if out else a)]
    return out
shapes, owner, uses = [], [], collections.defaultdict(set)
square_miles = np.zeros(N)
for i, g in enumerate(geo):
    for poly in [g['arcs']] if g['type'] == 'Polygon' else g['arcs']:
        for r in poly:
            for k in r: uses[k if k >= 0 else ~k].add(i)
        pts = ring(poly[0])
        if len(pts) < 4: continue
        p = Polygon(pts).buffer(0)
        shapes.append(p); owner.append(i)
        square_miles[i] += p.area * np.cos(np.radians(p.centroid.y)) * 69.17 * 69.0
adj = [set() for _ in range(N)]
for s in uses.values():
    for i in s: adj[i] |= s - {i}

# Politics: Republican minus Democratic share of the two-party vote, in points
YEARS = [1976, 1984, 1992, 2000, 2008, 2012, 2016, 2020, 2024]
margin = lambda r, d: 100 * (r - d) / (r + d) if r + d else np.nan
M = np.full((N, len(YEARS)), np.nan)
for fn in glob.glob(POL + 'data/cty/[0-9][0-9].json'):
    for f, c in load(fn).items():
        if f in at and isinstance(c, dict):
            for j, y in enumerate(YEARS):
                h = c.get('h', {}).get(str(y))
                if h: M[at[f], j] = margin(h[0], h[1])
results = load('data/results.json')
res = results['counties']
def js(path):     # the traditional Connecticut counties and the Alaska and Hawaii units nation.js uses for 2024
    for f, r, d in re.findall(r'"?(\d{5})"?: \{\s*n: .*?\n(?:.*?\n)*?\s*((?:R|D): \d+),\s*((?:R|D): \d+)', open(path, encoding='utf8').read()):
        v = dict(x.split(': ') for x in (r, d)); yield f, int(v['R']), int(v['D'])
for i, f in enumerate(FIPS):
    if f in res: M[i, -1] = margin(res[f]['R'], res[f]['D'])
for path in ('ct.js', 'island-counties.js'):
    for f, r, d in js(path): M[at[f], -1] = margin(r, d)
# Alaska has no older borough returns: shift each borough's 2024 margin by the statewide change.
st = {}
ak24 = results['states']['02']
st[2024] = margin(ak24['R'], ak24['D'])
for y in YEARS[:-1]:
    r, d = load(f'{POL}data/h/{y}.json')['st'].get('Alaska', [0, 0])[:2]; st[y] = margin(r, d)
ak = [i for i in range(N) if STATE[i] == 'Alaska']
for i in ak:
    for j, y in enumerate(YEARS[:-1]): M[i, j] = np.clip(M[i, -1] + st[y] - st[2024], -95, 95)
filled = int(np.isnan(M).sum())
for _ in range(9):
    for i, j in np.argwhere(np.isnan(M)):
        v = [M[k, j] for k in adj[i] if not np.isnan(M[k, j])]
        if v: M[i, j] = np.mean(v)
assert not np.isnan(M).any()

# Ancestry (B04006), race, Spanish at home
table = load(MIG + 'groups/B04006.json')
name = [l[0] for l in table['l']]
total = np.maximum(np.array(groups['pop'], float), 1)
def ancestry(label):
    flat = table['c'][str(name.index(label))]
    a = np.zeros(len(total)); a[flat[::2]] = flat[1::2]
    return (100 * a / total)[pick]
KINDS = ['American', 'Cajun', 'Czech', 'Danish', 'Dutch', 'English', 'French (except Basque)', 'French Canadian', 'German', 'Irish',
         'Italian', 'Norwegian', 'Polish', 'Portuguese', 'Scotch-Irish', 'Scottish', 'Swedish', 'Finnish']
cols, vals = [], []
def add(key, label, group, unit, v): cols.append([key, label, group, unit]); vals.append(np.round(v * (10 if unit == 'pct' else 1)).astype(int).tolist())
for j, y in enumerate(YEARS): add(f'm{y}', f'{y} margin', 'politics', 'pct', M[:, j])
for k in KINDS: add('a_' + re.sub(r'\W.*', '', k.replace('French C', 'FrenchC').replace('Scotch-', 'Scotch')), k.replace(' (except Basque)', '') + ' ancestry', 'ancestry', 'pct', ancestry(k))
for j, k in enumerate(['White', 'Black', 'Hispanic', 'Asian or Pacific Islander', 'Native American']): add('r_' + k.split()[0], k, 'ancestry', 'pct', share(S, [62 + j], range(62, 68)))
add('spanish', 'Speak Spanish at home', 'ancestry', 'pct', share(H, [1], range(13)))
add('nohs', 'No high school diploma', 'economy', 'pct', share(S, [39], range(39, 45)))
add('college', 'Bachelor’s degree or more', 'economy', 'pct', share(S, [43, 44], range(39, 45)))
def known(v):     # a few tiny counties have no published median: use the neighbors'
    for i in np.where(v <= 0)[0]: v[i] = np.mean([v[k] for k in adj[i] if v[k] > 0] or [np.median(v[v > 0])])
    return v
add('income', 'Median household income', 'economy', 'usd', known(S[:, 61].copy()))
add('home', 'Median home value', 'economy', 'usd', known(H[:, 28] * 1.0))
add('young', 'Under 20', 'economy', 'pct', 100 * (S[:, 2:6].sum(1) + S[:, 20:24].sum(1)) / residents)
add('old', '65 and older', 'economy', 'pct', 100 * (S[:, 15:20].sum(1) + S[:, 33:38].sum(1)) / residents)
add('density', 'Residents per square mile', 'economy', 'den', np.maximum(residents / np.maximum(square_miles, .1), 0))

# Movers. IRS files use Connecticut's planning regions: assign each to the old county it mostly covers.
CT = {'09110': '09003', '09120': '09001', '09130': '09007', '09140': '09009', '09150': '09015', '09160': '09005', '09170': '09009', '09180': '09011', '09190': '09001'}
pairs = collections.Counter()
for fn in glob.glob(MIG + 'countyflows/*.json'):
    for f, c in load(fn)['c'].items():
        for d, m, _ in c['i']:
            a, b = at.get(CT.get(f, f)), at.get(CT.get(d, d))
            if a is not None and b is not None and a != b and m > 0: pairs[min(a, b), max(a, b)] += m
rows, cs, w = [], [], []
for (a, b), m in pairs.items(): rows += [a, b]; cs += [b, a]; w += [m, m]
for i in range(N):      # a weak tie to neighbors places the counties whose moves the IRS withholds
    for k in adj[i]: rows.append(i); cs.append(k); w.append(10)
W = coo_matrix((w, (rows, cs)), (N, N)).tocsr()
deg = np.asarray(W.sum(1)).ravel() + W.sum() / N * .05
D = diags(deg ** -.5)
ev, U = eigsh(D @ W @ D, k=19, which='LA', v0=np.ones(N))
E = (U[:, np.argsort(-ev)] * (deg ** -.5)[:, None])[:, 1:]
E *= np.sign(E[np.abs(E).argmax(0), range(E.shape[1])])
E = np.clip(E, np.percentile(E, 1, 0), np.percentile(E, 99, 0))
E = (E - E.mean(0)) / E.std(0)
flows, last = [], 0
for (a, b), m in sorted(pairs.items()): flows += [a - last, b, m]; last = a

def plain(n):   # "Nashville-Davidson metropolitan government (balance)" -> "Nashville"
    if '(balance)' in n: n = re.split(r'[-/]| city \(', n)[0].replace(' (balance)', '')
    return {'Boise City': 'Boise', 'Urban Honolulu': 'Honolulu'}.get(n, n)
tree, best = STRtree(shapes), {}
for c in load(MIG + 'places.json')['c']:
    for k in tree.query(Point(c[4], c[5]), predicate='within'):
        i = owner[k]
        if i not in best or c[6] > best[i][0]: best[i] = (c[6], plain(c[0]))
out = dict(years=YEARS, cols=cols, v=vals, mig=np.round(E * 1000).astype(int).tolist(), flows=flows, city=[[best[i][1], best[i][0]] if i in best else 0 for i in range(N)])
json.dump(out, open('data/regions.json', 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
print(N, 'counties ·', len(cols), 'traits ·', len(pairs), 'pairs ·', sum(pairs.values()), 'movers ·', filled, 'margins filled from neighbors ·', len(best), 'counties with a city')
