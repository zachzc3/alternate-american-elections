"""
Build data/north_america.json for Alternate American Elections — Populations,
North American Annexations (US + Canada + Mexico), and Borderless Migration Simulator.
Uses public-domain Natural Earth 50m (US/Canada) + open Mexico 32-states GeoJSON.
"""
import json, os, math

SCRATCH = r"C:\Users\zachc\.gemini\antigravity\brain\fb3dba07-68d0-48e3-8d84-b171e8422c45\scratch"
BASE = r"c:\Users\zachc\Documents\Websites\alternate-american-elections"
DATA = os.path.join(BASE, "data")

ne = json.load(open(os.path.join(SCRATCH, "ne_50m_admin1.geojson"), encoding="utf-8"))
mx = json.load(open(os.path.join(SCRATCH, "mexico_states.geojson"), encoding="utf-8"))
res = json.load(open(os.path.join(DATA, "results.json"), encoding="utf-8"))
sw = json.load(open(os.path.join(DATA, "swing.json"), encoding="utf-8"))

# Build US 2024 state populations & 2024 D-margin from results.json / swing.json
US_POP = {}
US_LEAN = {} # D_share - R_share (-1..+1)
for fips, st in sw["states"].items():
    US_POP[st["n"]] = 0
    US_LEAN[st["n"]] = 0.0

st_votes = {}
fips_to_name = {f: info["n"] for f, info in sw["states"].items()}
for cfips, c in res["counties"].items():
    sf = cfips[:2]
    nm = fips_to_name.get(sf)
    if not nm:
        continue
    US_POP[nm] = US_POP.get(nm, 0) + (c.get("pop") or 0)
    r, d = c.get("R", 0), c.get("D", 0)
    sv = st_votes.setdefault(nm, [0, 0])
    sv[0] += r
    sv[1] += d

# Prefer state-level 2024 population totals from results.json when available
# (avoids undercounting Alaska election districts & Hawaii's Kalawao County)
for fips, st in res.get("states", {}).items():
    nm = fips_to_name.get(fips)
    if nm and st.get("pop"):
        US_POP[nm] = int(st["pop"])

for nm, (r, d) in st_votes.items():
    tot = r + d
    US_LEAN[nm] = round((d - r) / tot, 3) if tot else 0.0

# Canada 2024 Statistics Canada population estimates & rough US-equivalent partisan lean (+D / -R)
CAN_META = {
    "Ontario":                   (16124000, "ON",  0.14, "canada_east",  {"north_corr": 1.0, "sunbelt": 0.0, "border": 0.9}),
    "Quebec":                    ( 9056000, "QC",  0.26, "canada_east",  {"north_corr": 0.8, "sunbelt": 0.0, "border": 0.6}),
    "British Columbia":          ( 5698000, "BC",  0.18, "canada_west",  {"north_corr": 1.0, "sunbelt": 0.2, "border": 0.9}),
    "Alberta":                   ( 4888000, "AB", -0.22, "canada_west",  {"north_corr": 0.7, "sunbelt": 0.0, "border": 0.6}),
    "Manitoba":                  ( 1494000, "MB",  0.06, "canada_west",  {"north_corr": 0.4, "sunbelt": 0.0, "border": 0.5}),
    "Saskatchewan":              ( 1239000, "SK", -0.26, "canada_west",  {"north_corr": 0.3, "sunbelt": 0.0, "border": 0.4}),
    "Nova Scotia":               ( 1076000, "NS",  0.16, "canada_east",  {"north_corr": 0.5, "sunbelt": 0.0, "border": 0.3}),
    "New Brunswick":             (  854000, "NB",  0.08, "canada_east",  {"north_corr": 0.4, "sunbelt": 0.0, "border": 0.4}),
    "Newfoundland and Labrador": (  545000, "NL",  0.12, "canada_east",  {"north_corr": 0.2, "sunbelt": 0.0, "border": 0.1}),
    "Prince Edward Island":      (  178000, "PE",  0.12, "canada_east",  {"north_corr": 0.3, "sunbelt": 0.0, "border": 0.2}),
    "Northwest Territories":     (   45000, "NT",  0.10, "canada_north", {"north_corr": 0.1, "sunbelt": 0.0, "border": 0.0}),
    "Yukon":                     (   46000, "YT",  0.12, "canada_north", {"north_corr": 0.2, "sunbelt": 0.0, "border": 0.2}),
    "Nunavut":                   (   41000, "NU",  0.14, "canada_north", {"north_corr": 0.1, "sunbelt": 0.0, "border": 0.0}),
}

# Mexico 2024 INEGI population estimates, region tags (north_mex, yucatan, central_mex), and rough US-equivalent lean
MEX_META = {
    "Baja California":       ( 3920000, "BCN",  0.12, "north_mex",   {"sunbelt": 1.0, "border": 1.0, "north_corr": 0.0}),
    "Baja California Sur":   (  860000, "BCS",  0.08, "north_mex",   {"sunbelt": 1.0, "border": 0.5, "north_corr": 0.0}),
    "Sonora":                ( 3050000, "SON",  0.04, "north_mex",   {"sunbelt": 0.85, "border": 0.95, "north_corr": 0.0}),
    "Chihuahua":             ( 3890000, "CHH", -0.04, "north_mex",   {"sunbelt": 0.4, "border": 0.95, "north_corr": 0.0}),
    "Coahuila":              ( 3290000, "COA", -0.06, "north_mex",   {"sunbelt": 0.3, "border": 0.9, "north_corr": 0.0}),
    "Nuevo León":            ( 6130000, "NLE", -0.08, "north_mex",   {"sunbelt": 0.4, "border": 1.0, "north_corr": 0.0}),
    "Tamaulipas":            ( 3610000, "TAM",  0.02, "north_mex",   {"sunbelt": 0.6, "border": 0.95, "north_corr": 0.0}),
    "Sinaloa":               ( 3110000, "SIN",  0.08, "north_mex",   {"sunbelt": 0.7, "border": 0.4, "north_corr": 0.0}),
    "Durango":               ( 1890000, "DUR",  0.02, "north_mex",   {"sunbelt": 0.2, "border": 0.3, "north_corr": 0.0}),
    "Yucatán":               ( 2420000, "YUC",  0.06, "yucatan",     {"sunbelt": 1.0, "border": 0.4, "north_corr": 0.0}),
    "Quintana Roo":          ( 2020000, "ROO",  0.14, "yucatan",     {"sunbelt": 1.0, "border": 0.5, "north_corr": 0.0}),
    "Campeche":              (  960000, "CAM",  0.10, "yucatan",     {"sunbelt": 0.75, "border": 0.3, "north_corr": 0.0}),
    "Tabasco":               ( 2480000, "TAB",  0.16, "yucatan",     {"sunbelt": 0.45, "border": 0.2, "north_corr": 0.0}),
    "Chiapas":               ( 5780000, "CHP",  0.14, "central_mex", {"sunbelt": 0.3, "border": 0.1, "north_corr": 0.0}),
    "Oaxaca":                ( 4230000, "OAX",  0.18, "central_mex", {"sunbelt": 0.5, "border": 0.1, "north_corr": 0.0}),
    "Veracruz":              ( 8120000, "VER",  0.14, "central_mex", {"sunbelt": 0.4, "border": 0.2, "north_corr": 0.0}),
    "Puebla":                ( 6780000, "PUE",  0.12, "central_mex", {"sunbelt": 0.2, "border": 0.2, "north_corr": 0.0}),
    "Guerrero":              ( 3610000, "GRO",  0.16, "central_mex", {"sunbelt": 0.5, "border": 0.1, "north_corr": 0.0}),
    "Michoacán":             ( 4890000, "MIC",  0.10, "central_mex", {"sunbelt": 0.3, "border": 0.2, "north_corr": 0.0}),
    "Jalisco":               ( 8680000, "JAL", -0.02, "central_mex", {"sunbelt": 0.65, "border": 0.5, "north_corr": 0.0}),
    "Colima":                (  760000, "COL",  0.08, "central_mex", {"sunbelt": 0.7, "border": 0.2, "north_corr": 0.0}),
    "Nayarit":               ( 1290000, "NAY",  0.10, "central_mex", {"sunbelt": 0.75, "border": 0.2, "north_corr": 0.0}),
    "Zacatecas":             ( 1650000, "ZAC",  0.06, "central_mex", {"sunbelt": 0.1, "border": 0.2, "north_corr": 0.0}),
    "San Luis Potosí":       ( 2890000, "SLP",  0.04, "central_mex", {"sunbelt": 0.2, "border": 0.3, "north_corr": 0.0}),
    "Aguascalientes":        ( 1490000, "AGU", -0.10, "central_mex", {"sunbelt": 0.2, "border": 0.4, "north_corr": 0.0}),
    "Guanajuato":            ( 6360000, "GUA", -0.14, "central_mex", {"sunbelt": 0.2, "border": 0.4, "north_corr": 0.0}),
    "Querétaro":             ( 2520000, "QUE", -0.08, "central_mex", {"sunbelt": 0.3, "border": 0.5, "north_corr": 0.0}),
    "Hidalgo":               ( 3180000, "HID",  0.16, "central_mex", {"sunbelt": 0.1, "border": 0.2, "north_corr": 0.0}),
    "México":                (17620000, "MEX",  0.16, "central_mex", {"sunbelt": 0.2, "border": 0.3, "north_corr": 0.0}),
    "Ciudad de México":      ( 9210000, "CDMX", 0.28, "central_mex", {"sunbelt": 0.35, "border": 0.5, "north_corr": 0.0}),
    "Distrito Federal":      ( 9210000, "CDMX", 0.28, "central_mex", {"sunbelt": 0.35, "border": 0.5, "north_corr": 0.0}),
    "Morelos":               ( 2020000, "MOR",  0.16, "central_mex", {"sunbelt": 0.45, "border": 0.2, "north_corr": 0.0}),
    "Tlaxcala":              ( 1390000, "TLA",  0.18, "central_mex", {"sunbelt": 0.1, "border": 0.1, "north_corr": 0.0}),
}

# Normalize Mexico GeoJSON names (some lack accents or use Distrito Federal)
import unicodedata
def norm_key(s):
    return "".join(c for c in unicodedata.normalize("NFD", s.lower().strip()) if unicodedata.category(c) != "Mn")

CAN_LOOKUP = {norm_key(k): (k, v) for k, v in CAN_META.items()}
MEX_LOOKUP = {norm_key(k): (k, v) for k, v in MEX_META.items()}

# Helper: simplify & round GeoJSON coordinates to keep file compact & fast
def simplify_ring(ring, tol=0.04):
    if len(ring) <= 5:
        return [[round(p[0], 2), round(p[1], 2)] for p in ring]
    out = [ring[0]]
    for p in ring[1:-1]:
        prev = out[-1]
        if abs(p[0] - prev[0]) >= tol or abs(p[1] - prev[1]) >= tol:
            out.append(p)
    out.append(ring[-1])
    if len(out) < 4:
        return None
    return [[round(p[0], 2), round(p[1], 2)] for p in out]

def ring_bbox_span(ring):
    xs = [p[0] for p in ring]
    ys = [p[1] for p in ring]
    return max(max(xs) - min(xs), max(ys) - min(ys))

def clean_geom(geom, tol=0.04, min_span=0.14):
    t = geom["type"]
    if t == "Polygon":
        ext = simplify_ring(geom["coordinates"][0], tol)
        if not ext:
            return None
        return {"type": "Polygon", "coordinates": [ext]}
    elif t == "MultiPolygon":
        polys = []
        # Always keep the largest polygon even if small
        scored = []
        for poly in geom["coordinates"]:
            span = ring_bbox_span(poly[0])
            scored.append((span, poly))
        scored.sort(key=lambda x: -x[0])
        for idx, (span, poly) in enumerate(scored):
            if idx > 0 and span < min_span:
                continue
            ext = simplify_ring(poly[0], tol)
            if ext:
                polys.append([ext])
        if not polys:
            return None
        return {"type": "MultiPolygon", "coordinates": polys}
    return None

# US Mexican Cession states (fully removed: CA, NV, UT, AZ, NM; partial: CO loses ~13.5% pop in Western Slope/San Luis, WY loses ~11%)
MEX_CESSION_FULL = {"California", "Nevada", "Utah", "Arizona", "New Mexico"}
MEX_CESSION_PARTIAL = {"Colorado": 0.865, "Wyoming": 0.89} # fraction of state pop REMAINING in US if Mexican Cession returned

# US migration sender/receiver tags
US_NORTH_BORDER = {"Washington", "Michigan", "New York", "Minnesota", "Maine", "Vermont", "Montana", "Ohio", "Pennsylvania", "Illinois", "Wisconsin"}
US_SOUTH_BORDER = {"Texas", "California", "Arizona", "New Mexico", "Florida"}
US_COLD_SENDERS = {"New York", "Illinois", "Ohio", "Pennsylvania", "Michigan", "Massachusetts", "New Jersey", "Minnesota", "Wisconsin", "Connecticut"}

features = []

# 1. US & Canada from Natural Earth 50m
for f in ne["features"]:
    p = f["properties"]
    iso = p.get("adm0_a3")
    if iso not in ("USA", "CAN"):
        continue
    name = p.get("name")
    geom = clean_geom(f["geometry"], tol=0.05 if iso == "CAN" else 0.03, min_span=0.35 if iso == "CAN" else 0.14)
    if not geom:
        continue
    if iso == "USA":
        pop = US_POP.get(name, 700000)
        lean = US_LEAN.get(name, 0.0)
        ab = p.get("postal") or name[:2].upper()
        tag = "mex_cession" if name in MEX_CESSION_FULL else ("mex_cession_part" if name in MEX_CESSION_PARTIAL else "us_core")
        mig = {
            "sunbelt": 0.35 if name in US_SOUTH_BORDER else (-0.25 if name in US_COLD_SENDERS else 0.0),
            "north_corr": 0.45 if name in US_NORTH_BORDER else 0.0,
            "border": 0.40 if name in US_SOUTH_BORDER else 0.0,
        }
        props = {
            "id": "US-" + ab, "n": name, "ab": ab, "c": "US", "tag": tag,
            "pop": int(pop), "lean": lean, "mig": mig,
            "mc_keep": MEX_CESSION_PARTIAL.get(name, 0.0 if name in MEX_CESSION_FULL else 1.0),
        }
    else:
        entry = CAN_LOOKUP.get(norm_key(name))
        if not entry:
            continue
        disp_name, (pop, ab, lean, tag, mig) = entry
        props = {
            "id": "CA-" + ab, "n": disp_name, "ab": ab, "c": "CA", "tag": tag,
            "pop": int(pop), "lean": lean, "mig": mig, "mc_keep": 1.0,
        }
    features.append({"type": "Feature", "properties": props, "geometry": geom})

# 2. Mexico 32 states
for f in mx["features"]:
    raw_name = f["properties"].get("name", "")
    nk = norm_key(raw_name)
    if nk not in MEX_LOOKUP:
        print("WARN unmatched Mexico state:", raw_name)
        continue
    disp_name, (pop, ab, lean, tag, mig) = MEX_LOOKUP[nk]
    if disp_name == "Distrito Federal":
        disp_name = "Ciudad de México"
    geom = clean_geom(f["geometry"], tol=0.03, min_span=0.12)
    if not geom:
        continue
    props = {
        "id": "MX-" + ab, "n": disp_name, "ab": ab, "c": "MX", "tag": tag,
        "pop": int(pop), "lean": lean, "mig": mig, "mc_keep": 1.0,
    }
    features.append({"type": "Feature", "properties": props, "geometry": geom})

out_geo = {"type": "FeatureCollection", "features": features}
out_path = os.path.join(DATA, "north_america.json")
with open(out_path, "w", encoding="utf-8") as fp:
    json.dump(out_geo, fp, separators=(",", ":"))

counts = {}
pops = {}
for f in features:
    c = f["properties"]["c"]
    counts[c] = counts.get(c, 0) + 1
    pops[c] = pops.get(c, 0) + f["properties"]["pop"]

print(f"Wrote {out_path} ({os.path.getsize(out_path)/1024:.1f} KB)")
for c in ("US", "CA", "MX"):
    print(f"  {c}: {counts.get(c,0)} regions, total pop = {pops.get(c,0):,}")
co = [f["properties"] for f in features if f["properties"]["n"] == "Colorado"][0]
print(f"  Colorado full pop: {co['pop']:,} | after Mexican Cession removal ({co['mc_keep']*100:.1f}%): {int(co['pop']*co['mc_keep']):,}")
