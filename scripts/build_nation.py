# Rebuild data/nation.json from the repository root with a local server on 8652.
# Download cc-est2023-alldata.csv, us-state-capitals.json and ne_50m_rivers_lake_centerlines.geojson
# from the sources linked in nation.html to /tmp/cc.csv, /tmp/caps and /tmp/riv.json.
# Requires Python Playwright and Chromium.
from playwright.sync_api import sync_playwright
import json,csv,collections,math
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 t=b.new_page(ignore_https_errors=True);t.goto('http://localhost:8652/designer.html');t.wait_for_function('COUNTIES.length>3000')
 centers,links=t.evaluate('''async()=>{const {topo}=await d3.json('data/h/2020.json');return [COUNTIES.map(c=>d3.geoCentroid(c)),topojson.neighbors(topo.objects.c.geometries)]}''')
g=json.load(open('data/h/2020.json'))['topo']['objects']['c']['geometries']
rivers=collections.defaultdict(list)
def grid(a,b):
 for x in range(math.floor(min(a[0],b[0])),math.floor(max(a[0],b[0]))+1):
  for y in range(math.floor(min(a[1],b[1])),math.floor(max(a[1],b[1]))+1):yield (x,y)
for f in json.load(open('/tmp/riv.json'))['features']:
 geom=f['geometry']
 for line in [geom['coordinates']] if geom['type']=='LineString' else geom['coordinates']:
  for a,b in zip(line,line[1:]):
   if -130<a[0]<-60 and 24<a[1]<51:
    for k in grid(a,b):rivers[k].append((a,b))
def side(a,b,c):return (b[0]-a[0])*(c[1]-a[1])>(b[1]-a[1])*(c[0]-a[0])
cross=[]
for i,ns in enumerate(links):
 for j in ns:
  if j<i:continue
  a,b=centers[i],centers[j]
  if any(side(a,b,c)!=side(a,b,d) and side(c,d,a)!=side(c,d,b) for k in grid(a,b) for c,d in rivers[k]):cross.append(i*4000+j)
county={}
for r in csv.DictReader(open('/tmp/cc.csv',encoding='latin1')):
 if r['YEAR']=='1' and r['AGEGRP']=='0':
  county[r['STATE']+r['COUNTY']]=[int(r['TOT_POP'])]+[int(r[k+'_MALE'])+int(r[k+'_FEMALE']) for k in ['NHWA','NHBA','H','NHAA','NHIA']]
print(len(cross),len(county),centers[0])
json.dump(dict(caps=json.load(open('/tmp/caps')),cross=cross,counts=[county.get(c['properties']['f']) for c in g]),open('data/nation.json','w'),separators=(',',':'))
