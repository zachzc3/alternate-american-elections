"""Score The 18 regions, their 35 subregions, Nate Silver's 18 regions and today's states on data none of them was drawn from.
Usage: python3 scripts/compare18.py <folder> <politics checkout>   (needs numpy, pandas and openpyxl)
<folder> holds:
  sci.csv    Meta Social Connectedness Index, us_counties.csv, https://data.humdata.org/dataset/social-connectedness-index
  comm.xlsx  Census 2016-2020 county commuting flows, table1.xlsx,
             https://www.census.gov/data/tables/2020/demo/metro-micro/commuting-flows-2020.html
  relx.xlsx  2020 U.S. Religion Census, 2020_USRC_Group_Detail.xlsx, https://www.usreligioncensus.org/node/1639
             (Grammich et al. 2022; the file itself may not be redistributed, so only scores are kept)
  cbp22co.txt  Census County Business Patterns 2022, https://www2.census.gov/programs-surveys/cbp/datasets/2022/cbp22co.zip
Writes data/compare18.json. Run again after scripts/build_regions18.js or scripts/build_regions35.js.
"""
import collections, csv, json, sys
import numpy as np, openpyxl, pandas as pd
D = sys.argv[1].rstrip('/') + '/'
geo = json.load(open('data/h/2020.json'))['topo']['objects']['c']['geometries']
FIPS = [g['properties']['f'] for g in geo]; N = len(FIPS); ix = {f: i for i, f in enumerate(FIPS)}
OLD = {'09110': '09003', '09120': '09001', '09130': '09007', '09140': '09009', '09150': '09015', '09160': '09005', '09170': '09009',
       '09180': '09011', '09190': '09001', '02261': '02063', '46113': '46102'}   # Connecticut planning regions and renamed areas
at = lambda f: ix.get(OLD.get(f, f), -1)
soc = json.load(open(sys.argv[2].rstrip('/') + '/data/cty/pop.json'))
cols = json.load(open('data/nation.json'))['counts']
pop = np.array([c[0] if c else 0 for c in cols], float)
for i, f in enumerate(FIPS):      # Connecticut's old counties come from ct.js in the page
    if f[:2] == '09': pop[i] = soc['c'][f][soc['cy'].index(2020)]
pop = np.maximum(pop, 1); mass = np.sqrt(pop)

d = pd.read_csv(D + 'sci.csv', dtype={'user_region': str, 'friend_region': str}, keep_default_na=False)
a, b = d.user_region.map(at).values, d.friend_region.map(at).values
ok = (a >= 0) & (b >= 0) & (a != b)
S, C = np.zeros((N, N)), np.zeros((N, N))
np.add.at(S, (a[ok], b[ok]), d.scaled_sci.values[ok]); np.add.at(C, (a[ok], b[ok]), 1)
friends = S / np.maximum(C, 1) * pop[:, None] * pop[None]      # the index is friendships per possible pair
commute = np.zeros((N, N))
for r in openpyxl.load_workbook(D + 'comm.xlsx', read_only=True)['Table 1'].iter_rows(min_row=9, values_only=True):
    if r[4] and r[8]:
        a, b = at(str(r[0]).zfill(2) + str(r[1]).zfill(3)), at(str(r[4])[-2:] + str(r[5]).zfill(3))
        if a >= 0 and b >= 0 and a != b: commute[a, b] += r[8]
g = collections.defaultdict(lambda: np.zeros(N))
for r in openpyxl.load_workbook(D + 'relx.xlsx', read_only=True)['2020 Group by County'].iter_rows(min_row=2, values_only=True):
    if r[0] and isinstance(r[6], (int, float)) and at(str(r[0]).zfill(5)) >= 0: g[r[3]][at(str(r[0]).zfill(5))] += r[6]
top = sorted(g, key=lambda k: -g[k].sum())[:20]
religion = np.sqrt(np.column_stack([g[k] / pop for k in top]))      # members per resident, 20 largest bodies
v = collections.defaultdict(lambda: np.zeros(N))
for r in csv.DictReader(open(D + 'cbp22co.txt')):
    if r['naics'].endswith('----') and r['naics'] != '------' and at(r['fipstate'] + r['fipscty']) >= 0:
        v[r['naics'][:2]][at(r['fipstate'] + r['fipscty'])] += float(r['emp'])
X = np.column_stack([v[k] for k in sorted(v)]); industry = np.sqrt(X / np.maximum(X.sum(1, keepdims=True), 1))

def kept(W, a):
    R = np.eye(a.max() + 1)[:, a]; B = R @ W @ R.T; return np.trace(B) / B.sum()
def explained(X, a):      # the same measure as the page's scorecard
    X = np.clip((X - X.mean(0)) / np.maximum(X.std(0), 1e-9), -4, 4)
    m = lambda q: np.average(X[q], 0, mass[q]); every = np.ones(N, bool)
    ss = lambda q: (((X[q] - m(q)) ** 2).sum(1) * mass[q]).sum()
    return 1 - sum(ss(a == k) for k in np.unique(a)) / ss(every)
out = {}
maps = {key: json.load(open(f'data/{key}.json'))['a'] for key in ('regions18', 'nate18', 'regions35')}
maps['states'] = np.unique([f[:2] for f in FIPS], return_inverse=True)[1]      # 50 states and DC
for key, a in maps.items():
    a = np.array(a)
    out[key] = {k: round(float(x), 4) for k, x in dict(religion=explained(religion, a), industry=explained(industry, a), friends=kept(friends, a), commute=kept(commute, a)).items()}
json.dump(out, open('data/compare18.json', 'w')); print(out)
