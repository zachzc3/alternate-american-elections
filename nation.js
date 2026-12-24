function rewindRing(ring, dir) {
  let area = 0;
  for (let i = 0, n = ring.length; i < n; i++) {
    const a = ring[i],
      b = ring[(i + 1) % n];
    area += (b[0] - a[0]) * (b[1] + a[1]);
  }
  if (area > 0 !== dir) ring.reverse();
}
function rewind(feat) {
  const g = feat.geometry;
  if (!g) return feat;
  if (g.type === "Polygon")
    g.coordinates.forEach((r, i) => rewindRing(r, i === 0));
  else if (g.type === "MultiPolygon")
    g.coordinates.forEach((p) => p.forEach((r, i) => rewindRing(r, i === 0)));
  return feat;
}
const $ = (id) => document.getElementById(id),
  fmt = (n) => Math.round(n).toLocaleString("en-US"),
  pct = (x) => (x * 100).toFixed(1) + "%",
  esc = (v) =>
    String(v)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
let DC = -1,
  dcIndex,
  separateDC = false;
function district(a) {
  if (a !== original && (a !== owner || !separateDC)) return -1;
  const id = a[dcIndex];
  return a.indexOf(id) === a.lastIndexOf(id) ? id : -1;
}
const categories = [
  "White",
  "Black",
  "Hispanic",
  "Asian",
  "Native American",
  "Other / multiple",
];
const colors = [
  "#6a87bc",
  "#7657a2",
  "#e99337",
  "#40a699",
  "#c25c72",
  "#82964b",
  "#c9d3e1",
];
const fields = [
  "Population balance",
  "Compactness",
  "River barriers",
  "Keep original borders",
];
const dataFields = [
  "Politics · votes 1976–2024",
  "Ancestry, race and language",
  "Economy, age and density",
  "Migration · who moves where",
  "Keep regions close together",
  "Even out region sizes",
];
const DATA_RECIPE = [60, 60, 45, 70, 70, 30];
const NAMED_MAPS = ["regions18", "nate18", "levels"];
const isData = (style) => style === "data" || NAMED_MAPS.includes(style);
const fieldsFor = (style) => (isData(style) ? dataFields : fields);
const presets = {
  regions18: [
    ...DATA_RECIPE,
    "Eighteen named regions drawn from votes, ancestry, economy and migration. Names and capitals are ours.",
  ],
  levels: [
    ...DATA_RECIPE,
    "Click one of the 18 regions to split it into named subregions, 34 in all. The same recipe draws both levels.",
  ],
  nate18: [
    ...DATA_RECIPE,
    "Nate Silver’s 18 regions from Silver Bulletin, traced from his published map. He drew them by judgment, so the sliders don’t apply.",
  ],
  data: [
    ...DATA_RECIPE,
    "Join neighboring counties that are most alike. Move a slider to change what counts.",
  ],
  capital: [
    0,
    0,
    0,
    0,
    "Grow around the 50 existing capitals, using distance from county centers.",
  ],
  river: [
    45,
    35,
    100,
    0,
    "Make crossings of mapped rivers costly when growing the new states.",
  ],
  city: [35, 40, 0, 0, "Start at the largest counties by population."],
  "most-compact": [
    0,
    100,
    0,
    0,
    "Maximize compactness by shortening shared boundaries relative to state area. Whole counties stay connected.",
  ],
  compact: [15, 100, 0, 0, "Spread out centers and minimize boundary edges."],
  area: [95, 35, 0, 0, "Balance geographic area instead of residents."],
  random: [10, 5, 0, 0, "Start at random counties with uneven growth costs."],
  original: [0, 0, 0, 100, "The existing state lines, for comparison."],
  balance: [
    100,
    15,
    0,
    0,
    "Aim for similarly sized populations without splitting counties.",
  ],
  demographics: [
    60,
    20,
    0,
    0,
    "Seek majority-state counts near each group’s share of the population. Compare the actual counts below.",
  ],
  diverse: [
    45,
    25,
    0,
    0,
    "Move each state’s demographic shares closer to the national mix.",
  ],
  R: [
    40,
    15,
    0,
    0,
    "Look for county swaps that increase Republican state wins in 2024.",
  ],
  D: [
    40,
    15,
    0,
    0,
    "Look for county swaps that increase Democratic state wins in 2024.",
  ],
  swing: [45, 20, 0, 0, "Bring 2024 two-party margins closer to zero."],
  sort: [
    40,
    15,
    0,
    0,
    "Grow politically similar regions with wider 2024 margins.",
  ],
};
let rows,
  adj,
  topo,
  geoms,
  features,
  capitals,
  rivers,
  original,
  names = [],
  owner = [],
  pick = 0,
  year = 2024,
  mode = "inspect",
  mapPaths,
  cache = {},
  target,
  shares,
  applied,
  past = [],
  future = [],
  drawing = false,
  archive = [],
  request = 0,
  engine,
  atlases = {},
  tests,
  why = -1,
  zoomLevel = 1;
const svg = d3.select("svg"),
  root = svg.select("g"),
  path = d3.geoPath(d3.geoAlbersUsa().scale(1280).translate([488, 305]));
const zoom = d3
  .zoom()
  .scaleExtent([1, 14])
  .filter((e) => e.type === "wheel" || (mode === "inspect" && !e.button))
  .on("zoom", (e) => {
    root.attr("transform", e.transform);
    if (zoomLevel !== e.transform.k) {
      zoomLevel = e.transform.k;
      drawLabels();
    }
  });
const pair = (a, b) => `<div class="pair"><span>${a}</span><b>${b}</b></div>`;
const table = (h, r) =>
  "<table><tr>" +
  h.map((a) => "<th>" + a + "</th>").join("") +
  "</tr>" +
  r
    .map((x) => "<tr>" + x.map((v) => "<td>" + v + "</td>").join("") + "</tr>")
    .join("") +
  "</table>";
const dot = (c) => `<i class="dot" style="background:${c}"></i>`;
const hue = (i) =>
  applied?.style === "levels" && atlases.levels
    ? shade(i)
    : i === DC
    ? "#8290a5"
    : `hsl(${(i * 137.508 + 178) % 360} 49% ${[61, 71, 55][i % 3]}%)`;
const distance = (a, b) => d3.geoDistance(a, b) * 6371;

const all = () => rows.map((r) => r.i);
const edge = (i, j) => Math.min(i, j) * 4000 + Math.max(i, j);
const majority = (s) => s.groups.findIndex((v) => v > s.pop / 2);
function empty() {
  return { pop: 0, area: 0, r: 0, d: 0, n: 0, groups: categories.map(() => 0) };
}
function change(s, c, k) {
  for (const key of ["pop", "area", "r", "d"]) s[key] += c[key] * k;
  s.n += k;
  c.groups.forEach((v, j) => (s.groups[j] += v * k));
}
function summary(a) {
  const states = Array.from({ length: Math.max(...a) + 1 }, empty);
  rows.forEach((c, i) => change(states[a[i]], c, 1));
  return states;
}
function connected(i, a) {
  const k = a[i],
    neighbors = adj[i].filter((j) => a[j] === k);
  if (neighbors.length < 2) return neighbors.length === 1;
  const todo = [neighbors[0]],
    seen = new Set([i, neighbors[0]]);
  for (const j of todo) {
    for (const q of adj[j])
      if (!seen.has(q) && a[q] === k) {
        todo.push(q);
        seen.add(q);
      }
    if (neighbors.every((q) => seen.has(q))) return true;
  }
  return false;
}
function connectIslands() {
  const remaining = new Set(all()),
    parts = [];
  while (remaining.size) {
    const part = [remaining.values().next().value];
    remaining.delete(part[0]);
    for (const i of part)
      for (const j of adj[i]) if (remaining.delete(j)) part.push(j);
    parts.push(part);
  }
  parts.sort((a, b) => b.length - a.length);
  for (const part of parts.slice(1)) {
    let best = Infinity,
      x,
      y;
    for (const i of part)
      for (const j of parts[0]) {
        const dist = distance(rows[i].center, rows[j].center);
        if (dist < best) {
          best = dist;
          x = i;
          y = j;
        }
      }
    adj[x].push(y);
    adj[y].push(x);
    parts[0].push(...part);
  }
}
// Cut a connected tree at a time. Each side must have enough counties
// for its assigned number of states. Try several roots before committing.
function divide(pool, count, a, titles, measure, rand, w) {
  if (count === 1) {
    const c = rows[d3.greatest(pool, (i) => rows[i].pop)];
    let label = c.name.replace(/ (County|Parish|Borough)$/, "");
    if (titles.includes(label)) label += " · " + c.ab;
    if (titles.includes(label)) label += " " + titles.length;
    for (const i of pool) a[i] = titles.length;
    titles.push(label);
    return;
  }
  const members = new Set(pool),
    total = d3.sum(pool, (i) => rows[i][measure]);
  let best = Infinity,
    cut;
  for (let attempt = 0; attempt < 14; attempt++) {
    const order = [pool[Math.floor(rand() * pool.length)]],
      parents = new Map([[order[0], -1]]),
      sums = new Map(),
      sizes = new Map();
    for (const i of order) {
      const ns = adj[i].filter((j) => members.has(j) && !parents.has(j));
      if (rand() < 0.5) ns.reverse();
      for (const j of ns) {
        parents.set(j, i);
        order.push(j);
      }
    }
    for (let pos = order.length - 1; pos > 0; pos--) {
      const i = order[pos],
        parent = parents.get(i),
        size = 1 + (sizes.get(i) || 0),
        sum = rows[i][measure] + (sums.get(i) || 0);
      sizes.set(parent, (sizes.get(parent) || 0) + size);
      sums.set(parent, (sums.get(parent) || 0) + sum);
      const k = Math.min(
        count - 1,
        size,
        Math.max(
          1,
          count - (pool.length - size),
          Math.round((sum / total) * count),
        ),
      );
      if (pool.length - size < count - k) continue;
      const score =
        Math.abs((sum / total) * count - k) / Math.min(k, count - k) +
        0.018 * Math.abs(k / count - 0.5);
      if (score < best) {
        best = score;
        cut = { i, k, parents, order };
      }
    }
  }
  const left = new Set([cut.i]);
  for (const i of cut.order) if (left.has(cut.parents.get(i))) left.add(i);
  divide([...left], cut.k, a, titles, measure, rand, w);
  divide(
    pool.filter((i) => !left.has(i)),
    count - cut.k,
    a,
    titles,
    measure,
    rand,
    w,
  );
}

// Name each region for its biggest city, or its biggest county where none is listed.
function hub(members) {
  const city = d3.greatest(
    members.filter((i) => engine.city[i]),
    (i) => engine.city[i][1],
  );
  const i = city ?? d3.greatest(members, (j) => rows[j].pop);
  return {
    i,
    name:
      city === undefined
        ? rows[i].name.replace(/ (County|Parish|Borough|Municipality)$/, "")
        : engine.city[i][0],
  };
}
function generateData(style) {
  if (NAMED_MAPS.includes(style))
    return {
      a: atlases[style].a.slice(),
      names: atlases[style].regions
        .slice(0, d3.max(atlases[style].a) + 1)
        .map((r) => r.name),
    };
  const w = dataFields.map((_, i) => +$("w" + i).value / 50);
  if (!w.slice(0, 5).some(Boolean))
    throw Error("Raise at least one of the first five sliders.");
  const n = Math.min(435, Math.max(5, Math.round(+$("count").value) || 18));
  const a = engine.build(w.slice(0, 5), n, w[5] / 2),
    titles = [];
  for (const members of d3.group(d3.range(a.length), (i) => a[i])) {
    const h = hub(members[1]);
    let label = h.name;
    if (titles.includes(label)) label += " · " + rows[h.i].ab;
    if (titles.includes(label)) label += " " + members[0];
    titles[members[0]] = label;
  }
  return { a, names: titles };
}
function generate() {
  if (isData($("preset").value)) return generateData($("preset").value);
  if ($("preset").value !== "most-compact") return generateOnce(0);
  // Compare several independent connected starts using the displayed metric.
  const attempts = +$("count").value > 100 ? 2 : 4;
  let best,
    bestScore = -1;
  for (let i = 0; i < attempts; i++) {
    const candidate = generateOnce(i * 7919);
    const score = d3.mean(seats(candidate.a), (s) =>
      compactness(s.area, perimeter(s.members).length),
    );
    if (score > bestScore) {
      best = candidate;
      bestScore = score;
    }
  }
  return best;
}
function generateOnce(offset) {
  const style = $("preset").value,
    w = fields.map((_, i) => +$("w" + i).value / 100);
  const n = ["original", "capital"].includes(style)
    ? 50
    : Math.min(435, Math.max(5, Math.round(+$("count").value) || 50));
  $("count").value = n;
  let seed = (+$("seed").value + offset) >>> 0;
  const rand = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const eligible = all(),
    seeds = [],
    centers = [],
    titles = [];
  const a = rows.map(() => -1);
  if (style === "original")
    return {
      a: original.slice(),
      names: originalNames.slice(),
      separateDC: true,
    };
  const measure = style === "area" ? "area" : "pop";
  const goal = d3.sum(eligible, (i) => rows[i][measure]) / n;
  if (["balance", "area"].includes(style)) {
    divide(eligible, n, a, titles, measure, rand, w);
    refine(a, summary(a), style, w, measure, goal, rand);
    return { a, names: titles };
  }
  const protectedSeed = new Map();
  const nearest = eligible.map(() => Infinity);
  const add = (i, center, title) => {
    a[i] = titles.length;
    seeds.push(i);
    centers.push(center);
    let label = title || rows[i].name.replace(/ (County|Parish|Borough)$/, "");
    if (titles.includes(label)) label += " · " + rows[i].ab;
    if (titles.includes(label)) label += " " + titles.length;
    titles.push(label);
  };
  if (style === "capital") {
    for (const cap of capitals) {
      const center = [cap.lon, cap.lat],
        i = d3.least(
          eligible.filter((i) => rows[i].state === cap.state),
          (i) => distance(center, rows[i].center),
        );
      add(i, center, cap.city);
    }
  } else {
    const pool = eligible.slice().sort((i, j) => rows[j].pop - rows[i].pop);
    if (style === "demographics") {
      for (const g of [1, 2, 3, 4, 5]) {
        const count = Math.round(n * shares[g]);
        let chosen = 0;
        for (const i of pool) {
          if (chosen >= count || seeds.length >= n - 1) break;
          const r = rows[i];
          if (
            r.groups[g] <= r.pop * 0.5 ||
            a[i] >= 0 ||
            seeds.some((j) => distance(rows[j].center, r.center) < 80)
          )
            continue;
          protectedSeed.set(titles.length, g);
          add(i, r.center);
          chosen++;
        }
      }
    }
    while (seeds.length < n) {
      let i;
      if (style === "city") i = pool[seeds.length];
      else if (style === "random" || !seeds.length) {
        do {
          i = pool[Math.floor(rand() * pool.length)];
        } while (a[i] >= 0);
      } else {
        let best = -1;
        eligible.forEach((j, k) => {
          if (a[j] >= 0) return;
          const r = rows[j],
            d = distance(r.center, centers.at(-1));
          nearest[k] = Math.min(nearest[k], d);
          const score =
            nearest[k] *
            (0.92 + rand() * 0.16) *
            (style === "area" ? 1 : Math.pow(1 + r.pop / 15000, 0.24 * w[0]));
          if (score > best) {
            best = score;
            i = j;
          }
        });
      }
      add(i, rows[i].center);
    }
  }
  const states = Array.from({ length: n }, empty);
  const frontier = new Map();
  function visit(i, id) {
    a[i] = id;
    change(states[id], rows[i], 1);
    frontier.delete(i);
    for (const j of adj[i])
      if (a[j] < 0) {
        if (!frontier.has(j)) frontier.set(j, new Map());
        const options = frontier.get(j);
        const cost =
          distance(centers[id], rows[j].center) *
            (style === "random" ? 0.3 + 1.5 * rand() : 1) +
          w[2] * 480 * rivers.has(edge(i, j)) +
          w[3] * 550 * (rows[i].ab !== rows[j].ab);
        options.set(id, Math.min(cost, options.get(id) ?? Infinity));
      }
  }
  seeds.forEach((i, k) => visit(i, k));
  while (frontier.size) {
    let best = Infinity,
      win,
      id;
    for (const [i, opts] of frontier)
      for (const [k, d] of opts) {
        const g = protectedSeed.get(k),
          s = states[k];
        const penalty =
          g !== undefined &&
          (s.groups[g] + rows[i].groups[g]) * 2 <= s.pop + rows[i].pop
            ? 10000
            : 0;
        const cost =
          penalty + d + 350 * w[0] * Math.pow(states[k][measure] / goal, 2);
        if (cost < best) {
          best = cost;
          win = i;
          id = k;
        }
      }
    visit(win, id);
  }
  if (style !== "capital" || w.some(Boolean))
    refine(a, states, style, w, measure, goal, rand);
  return { a, names: titles };
}
// TopoJSON arcs are shared by both counties, so interior arcs cancel.
let lengths;
function measureBorders() {
  lengths = topo.arcs.map((_, i) =>
    d3.geoLength(topojson.feature(topo, { type: "LineString", arcs: [i] })),
  );
  for (const c of rows) {
    c.arcs = geoms[c.i].arcs.flat(Infinity).map((i) => (i < 0 ? ~i : i));
  }
}
function perimeter(members) {
  const edges = new Set();
  for (const c of members)
    for (const i of c.arcs)
      if (edges.has(i)) edges.delete(i);
      else edges.add(i);
  return { edges, length: d3.sum(edges, (i) => lengths[i]) };
}
function compactness(area, length) {
  return length > 0 ? (4 * Math.PI * area) / (length * length) : 0;
}
function toggle(border, c) {
  for (const i of c.arcs) {
    if (border.edges.delete(i)) border.length -= lengths[i];
    else {
      border.edges.add(i);
      border.length += lengths[i];
    }
  }
}
function refine(a, states, style, w, measure, goal, rand) {
  const borders =
    style === "most-compact"
      ? states.map((_, k) => perimeter(rows.filter((c) => a[c.i] === k)))
      : null;
  const counts = categories.map(
    (_, g) => states.filter((s, i) => majority(s) === g).length,
  );
  const desired = shares.map((x) => x * states.length);
  const cost = (s) => {
    let score = w[0] * 3 * (s[measure] / goal - 1) ** 2;
    const m = (s.r - s.d) / Math.max(1, s.r + s.d);
    if (style === "R" || style === "D") {
      const lead = m * (style === "R" ? 1 : -1);
      score += lead > 0 ? 0 : 2 + Math.abs(lead);
    } else if (style === "swing") score += 6 * Math.abs(m);
    else if (style === "sort") score -= 4 * Math.abs(m);
    else if (style === "diverse")
      score += 5 * d3.sum(shares, (v, j) => Math.abs(s.groups[j] / s.pop - v));
    else if (style === "demographics")
      score -=
        4 *
        d3.sum(shares, (v, j) =>
          counts[j] < desired[j] && v > 0.035
            ? Math.min(0.501, s.groups[j] / s.pop) ** 2
            : 0,
        );
    return score;
  };
  const pool = all();
  for (let pass = 0; pass < 36; pass++) {
    let moved = 0;
    for (let k = pool.length - 1; k > 0; k--) {
      const j = Math.floor(rand() * (k + 1));
      [pool[k], pool[j]] = [pool[j], pool[k]];
    }
    for (const i of pool) {
      const from = a[i],
        s = states[from],
        c = rows[i];
      if (s.n <= 1 || !adj[i].some((j) => a[j] !== from)) continue;
      let best = -0.000001,
        to;
      for (const k of new Set(adj[i].map((j) => a[j]))) {
        if (k === from) continue;
        const t = states[k],
          m1 = majority(s),
          m2 = majority(t);
        let delta = -cost(s) - cost(t);
        if (borders) {
          const left = borders[from],
            right = borders[k];
          const before =
            compactness(s.area, left.length) +
            compactness(t.area, right.length);
          toggle(left, c);
          toggle(right, c);
          const after =
            compactness(s.area - c.area, left.length) +
            compactness(t.area + c.area, right.length);
          toggle(left, c);
          toggle(right, c);
          delta += w[1] * (before - after);
        }
        change(s, c, -1);
        change(t, c, 1);
        delta += cost(s) + cost(t);
        if (style === "demographics") {
          const l = majority(s),
            r = majority(t);
          counts.forEach((v, j) => {
            const diff = (l === j) + (r === j) - (m1 === j) - (m2 === j);
            delta +=
              4 * (Math.abs(v + diff - desired[j]) - Math.abs(v - desired[j]));
          });
        }
        change(s, c, 1);
        change(t, c, -1);
        for (const j of adj[i])
          delta +=
            ((a[j] === from) - (a[j] === k)) *
            ((borders ? 0 : 0.025) * w[1] -
              0.08 * w[2] * rivers.has(edge(i, j)) -
              0.06 * w[3] * (c.ab !== rows[j].ab));
        if (delta < best) {
          best = delta;
          to = k;
        }
      }
      if (to !== undefined && connected(i, a)) {
        const t = states[to];
        for (const v of [s, t]) if (majority(v) >= 0) counts[majority(v)]--;
        change(s, c, -1);
        change(t, c, 1);
        for (const v of [s, t]) if (majority(v) >= 0) counts[majority(v)]++;
        if (borders) {
          toggle(borders[from], c);
          toggle(borders[to], c);
        }
        a[i] = to;
        moved++;
      }
    }
    if (!moved) break;
  }
}
let originalNames, basePop, states, results, outline, frame, selection;
const endpoint = "https://zachzc3.github.io/politics/data/h/";
function seats(a) {
  const DC = district(a);
  const sums = summary(a),
    house = huntingtonHill(
      Object.fromEntries(
        sums.flatMap((s, i) => (i === DC ? [] : [[i, s.pop]])),
      ),
      435,
    );
  sums.forEach((s, i) => {
    s.ev = i === DC ? 3 : house[i] + 2;
    s.id = i;
    s.members = [];
  });
  rows.forEach((c, i) => sums[a[i]].members.push(c));
  return sums;
}
function tally(sums, y) {
  const data = cache[y];
  const votes = sums.map((s) => {
    const v = data.labels.map(() => 0);
    let missing = 0;
    for (const c of s.members) {
      const x = data.v[c.i];
      if (!x) {
        missing++;
        continue;
      }
      v.forEach((_, j) => (v[j] += x[j] || 0));
    }
    const order = d3.range(v.length).sort((i, j) => v[j] - v[i]),
      lead = order[0],
      diff = v[lead] - v[order[1]];
    return {
      v,
      missing,
      win: diff ? lead : -1,
      margin: diff / (d3.sum(v) || 1),
    };
  });
  const ev = data.labels.map((_, i) =>
    d3.sum(sums, (s) => (votes[s.id].win === i ? s.ev : 0)),
  );
  return { ev, votes, free: d3.sum(sums, (s) => s.ev) - d3.sum(ev) };
}
const margin = (v) =>
  v.win < 0
    ? "—"
    : cache[year].abbr[v.win] +
      "+" +
      (v.margin * 100).toFixed(1) +
      (v.missing ? "*" : "");
const color = (i) => {
  const s = states[i],
    v = results.votes[i];
  switch ($("view").value) {
    case "vote":
      return v.win < 0
        ? "#d4dde6"
        : d3.interpolateRgb(
            "#f0f3f7",
            cache[year].colors[v.win],
          )(0.3 + Math.min(0.7, v.margin * 1.4));
    case "majority":
      return colors[majority(s)] || colors[6];
    case "pop":
      return i === DC
        ? "#cbd3df"
        : d3.interpolateRdYlBu(Math.min(0.99, s.pop / target / 2));
    default:
      return hue(i);
  }
};
function selectState(i) {
  pick = i;
  $("pick").value = i;
  $("name").value = names[i];
  $("name").disabled = false;
  const s = states[i],
    v = results.votes[i],
    data = cache[year];
  $("detail").innerHTML =
    pair("Residents", fmt(s.pop)) +
    pair("Compactness", pct(compactness(s.area, perimeter(s.members).length))) +
    pair("Counties", s.n) +
    pair("House seats", i === DC ? 0 : s.ev - 2) +
    pair("Electoral votes", s.ev) +
    pair(year + " margin", margin(v)) +
    data.labels.map((l, j) => pair(esc(l), fmt(v.v[j]))).join("") +
    (v.missing
      ? "<small>* Missing returns for " + v.missing + " counties.</small>"
      : "") +
    "<hr>" +
    categories
      .map((l, j) => pair(dot(colors[j]) + l, pct(s.groups[j] / s.pop)))
      .join("") +
    "<small>Hispanic includes all races. Other categories exclude Hispanic residents.</small>";
  $("single").disabled = false;
  levelPanel();
  selection.attr(
    "d",
    path(
      rewind({
        type: "Feature",
        geometry: topojson.merge(
          topo,
          s.members.map((c) => geoms[c.i]),
        ),
      }),
    ),
  );
}
function locate() {
  const from = $("origin").value;
  const group = rows.filter((c) => c.state === from);
  const byOwner = d3.group(group, (c) => owner[c.i]);
  $("destinations").innerHTML = Array.from(
    byOwner,
    ([i, members]) =>
      `<button data-pick="${i}">${esc(names[i])} · ${members.length} of ${group.length}</button><small>${members
        .map((c) => esc(c.name))
        .sort()
        .join(", ")}</small>`,
  ).join("");
}
function render() {
  locate();
  DC = district(owner);
  states = seats(owner);
  results = tally(states, year);
  const data = cache[year],
    total = d3.sum(states, (s) => s.ev);
  target =
    (basePop - (states[DC]?.pop || 0)) / (states.length - Number(DC >= 0));
  const run = states.filter((s) => s.id !== DC);
  const winners = run.filter((s) => results.votes[s.id].win >= 0);
  const carried = data.labels.map(
    (_, i) => winners.filter((s) => results.votes[s.id].win === i).length,
  );
  const keep =
    d3.sum(
      rows,
      (c) => adj[c.i].filter((j) => owner[c.i] === owner[j]).length,
    ) / d3.sum(adj, (a) => a.length);
  $("pick").innerHTML = names
    .map((n, i) => `<option value="${i}">${esc(n)}</option>`)
    .join("");
  $("totals").innerHTML =
    '<div class="row">' +
    results.ev
      .map(
        (v, j) =>
          `<b style="color:${data.colors[j]}">${esc(data.labels[j])} · ${v}</b>`,
      )
      .join(" · ") +
    (results.free ? " · Unassigned " + results.free : "") +
    '</div><div class="bar">' +
    results.ev
      .map(
        (v, j) =>
          `<i style="width:${(v / total) * 100}%;background:${data.colors[j]}"></i>`,
      )
      .join("") +
    "</div><small>" +
    run.length +
    (DC >= 0 ? " states + DC · " : " states · ") +
    total +
    " EV · " +
    (Math.floor(total / 2) + 1) +
    " to win</small>";
  $("coverage").textContent = data.note;
  $("score").innerHTML =
    pair("Target", fmt(target)) +
    pair(
      "Within 10%",
      run.filter((s) => Math.abs(s.pop / target - 1) <= 0.1).length +
        " / " +
        run.length,
    ) +
    pair("Smallest", fmt(d3.min(run, (s) => s.pop))) +
    pair("Largest", fmt(d3.max(run, (s) => s.pop))) +
    pair(
      "Under 5 points",
      run.filter(
        (s) =>
          results.votes[s.id].win >= 0 && results.votes[s.id].margin < 0.05,
      ).length,
    ) +
    pair("House", 435) +
    pair("Senate", 2 * run.length) +
    pair(
      "Compactness",
      pct(
        d3.mean(run, (s) => compactness(s.area, perimeter(s.members).length)),
      ),
    ) +
    pair("Internal links", pct(keep)) +
    "<hr><small>States carried · Senate proxy</small>" +
    data.abbr
      .map((l, i) => pair(esc(l), carried[i] + " · " + 2 * carried[i]))
      .join("");
  $("bench").innerHTML = table(
    ["Group", "Residents", "Benchmark", "Majorities"],
    categories
      .map((l, j) => [
        dot(colors[j]) + l,
        pct(shares[j]),
        (shares[j] * run.length).toFixed(1),
        run.filter((s) => majority(s) === j).length,
      ])
      .concat([
        ["No majority", "—", "—", run.filter((s) => majority(s) < 0).length],
      ]),
  );
  const baseline = seats(original);
  $("replay").innerHTML = table(
    ["Year", "Tickets", "Current EV", "New EV"],
    [...new Set([year, 2024, 2020])].map((y) => {
      const score = (s) => {
        const r = tally(s, y);
        return r.ev.join(" / ") + (r.free ? " + " + r.free + " open" : "");
      };
      return [
        y,
        cache[y].abbr.map(esc).join(" / "),
        score(baseline),
        score(states),
      ];
    }),
  );
  $("legend").innerHTML = {
    states: "Colors distinguish states · dark outline marks your selection",
    pop: "Red · below target　 Cream · near target　 Blue · above target",
    vote: "Darker shades indicate wider margins. Gray indicates a tie or no returns.",
    majority: [...categories, "No majority"]
      .map((l, j) => dot(colors[j]) + l)
      .join("　"),
  }[$("view").value];
  mapPaths.attr("fill", (_, i) => color(owner[i]));
  outline.attr(
    "d",
    path(
      topojson.mesh(
        topo,
        topo.objects.c,
        (a, b) => a === b || owner[a.index] !== owner[b.index],
      ),
    ),
  );
  levels();
  selectState(pick);
  rankings();
  drawLabels();
  scorecard();
  versus();
  guide();
  explain();
  $("undo").disabled = !past.length;
  $("redo").disabled = !future.length;
  $("year").value = year;
  document
    .querySelectorAll("[data-y]")
    .forEach((b) => b.classList.toggle("on", +b.dataset.y === year));
}
function rankings() {
  const k = $("rank").value;
  $("list").innerHTML = states
    .slice()
    .sort((a, b) =>
      k === "alpha"
        ? names[a.id].localeCompare(names[b.id])
        : k === "close"
          ? results.votes[a.id].margin - results.votes[b.id].margin
          : b[k] - a[k],
    )
    .map(
      (s) =>
        `<button class="pair" data-pick="${s.id}"><span>${dot(color(s.id))}${esc(names[s.id])}<br><small>${fmt(s.pop)}</small></span><b>${s.ev} EV · ${margin(results.votes[s.id])}</b></button>`,
    )
    .join("");
}
// ---- Data regions: labels, scorecard, region guide and county explainer ----
const countyLabel = (c) => c.name + ", " + c.ab;
const usesData = () => isData(applied?.style);
// ---- Two-level map: each of the 18 regions can split into its subregions and merge back ----
const twoLevel = () => applied?.style === "levels" && !!atlases.levels;
// The region a state on the map belongs to, by name, or by its first county if it was renamed.
function parentOf(k) {
  const L = atlases.levels,
    known = L.regions.find((r) => r.name === names[k]);
  return known ? known.parent : L.a[owner.indexOf(k)];
}
const subregions = (p) =>
  atlases.regions34.regions.flatMap((r, id) =>
    r.parent === p ? [{ ...r, id }] : [],
  );
function shade(i) {
  const p = parentOf(i),
    kids = subregions(p),
    at = kids.findIndex((r) => r.name === names[i]),
    light = [61, 71, 55][p % 3];
  // Subregions keep their region's hue in lighter and darker shades.
  const step = kids.length < 2 || at < 0 ? 0 : [-9, 9, 20][at];
  return `hsl(${(p * 137.508 + 178) % 360} 49% ${Math.min(80, light + step)}%)`;
}
const listNames = (kids) =>
  kids
    .map((r) => r.name)
    .join(", ")
    .replace(/, ([^,]*)$/, " and $1");
// What a click can do here: split, merge, or say why not.
function levelMove(k) {
  const L = atlases.levels,
    fine = atlases.regions34,
    p = parentOf(k),
    parent = L.regions[p],
    kids = subregions(p);
  if (kids.length === 1) return { parent, kids, kind: "whole" };
  const ids = new Set(owner.filter((_, i) => L.a[i] === p)),
    exact = owner.every((v, i) => ids.has(v) === (L.a[i] === p));
  if (exact && ids.size === 1) return { p, parent, kids, ids, kind: "split" };
  const intact =
    exact &&
    ids.size === kids.length &&
    owner.every(
      (v, i) => L.a[i] !== p || v === owner[fine.a.indexOf(fine.a[i])],
    );
  return { p, parent, kids, ids, kind: intact ? "merge" : "edited" };
}
function relabel(a, titles, focus) {
  remember();
  const used = [...new Set(a)].sort((x, y) => x - y);
  load({
    a: a.map((k) => used.indexOf(k)),
    names: used.map((k) => titles[k]),
    pick: used.indexOf(a[focus]),
    style: "levels",
    weights: applied.weights,
    seed: applied.seed,
    separateDC: false,
  });
}
// Give a subregion name, unless someone already used it for another state.
function freeName(name, titles) {
  while (titles.includes(name)) name = "New " + name;
  return name;
}
function splitRegion(k, focus = owner.indexOf(k)) {
  const m = levelMove(k);
  if (m.kind !== "split") return false;
  const a = owner.slice(),
    titles = names.slice();
  titles[k] = "";
  m.kids.forEach((r, j) => {
    const id = j ? titles.length : k;
    titles[id] = freeName(r.name, titles);
    atlases.regions34.a.forEach((v, i) => v === r.id && (a[i] = id));
  });
  relabel(a, titles, focus);
  return true;
}
function mergeRegion(k) {
  const m = levelMove(k);
  if (m.kind !== "merge") return;
  const keep = Math.min(...m.ids),
    titles = names.map((n, i) => (m.ids.has(i) ? "" : n));
  titles[keep] = freeName(m.parent.name, titles);
  relabel(
    owner.map((v) => (m.ids.has(v) ? keep : v)),
    titles,
    owner.indexOf(k),
  );
}
function showLevel(all) {
  const from = all ? atlases.regions34 : atlases.levels,
    focus = owner.indexOf(pick);
  relabel(
    from.a.slice(),
    from.regions.map((r) => r.name),
    focus,
  );
}
function levels() {
  const on = twoLevel();
  $("levels").hidden = $("level-panel").hidden = !on;
  frame
    .attr("d", null)
    .attr("stroke-width", svg.node().clientWidth < 600 ? 1.5 : 2.4);
  outline.attr("stroke-width", on ? 0.8 : 1);
  if (!on) return;
  const parents = names.map((_, k) => parentOf(k)),
    count = names.length;
  $("level-18").classList.toggle("on", count === 18);
  $("level-34").classList.toggle("on", count === 34);
  // Heavy lines mark the 18 regions, thin ones their subregions.
  frame.attr(
    "d",
    path(
      topojson.mesh(
        topo,
        topo.objects.c,
        (a, b) => a !== b && parents[owner[a.index]] !== parents[owner[b.index]],
      ),
    ),
  );
  levelPanel();
}
function levelPanel() {
  if (!twoLevel()) return;
  const m = levelMove(pick),
    name = esc(m.parent.name),
    kids = esc(listNames(m.kids));
  $("level-panel").innerHTML = {
    whole: `<p>${name} stays whole at both levels.</p>`,
    split: `<p>Splits into ${kids}.</p><button data-split="${pick}">Split ${name}</button>`,
    merge: `<p>Part of <b>${name}</b>, with ${esc(listNames(m.kids.filter((r) => r.name !== names[pick])))}.</p><button data-merge="${pick}">Merge back into ${name}</button>`,
    edited: `<p>Part of <b>${name}</b>. Its borders were edited, so it can’t split or merge. Undo the edits, or start over with a button above the map.</p>`,
  }[m.kind];
}
const signed = (m) =>
  Math.abs(m) < 0.05
    ? "Even"
    : (m > 0 ? "R+" : "D+") + Math.abs(m).toFixed(1);
function show(t, v) {
  if (t.group === "politics") return signed(v);
  if (t.unit === "usd") return "$" + fmt(Math.round(v / 1000)) + "k";
  if (t.unit === "den") return fmt(v);
  return v.toFixed(1) + "%";
}
function capitalOf(s) {
  const r =
    atlases[applied?.style]?.regions.find(
      (r) =>
        r.name === names[s.id] &&
        owner[rows.findIndex((c) => c.f === r.fips)] === s.id,
    ) ||
    atlases[applied?.style]?.regions.find((r) => {
      const c = rows.find((c) => c.f === r.fips);
      return c && owner[c.i] === s.id;
    });
  if (r) return { i: rows.find((c) => c.f === r.fips).i, name: r.capital };
  return hub(s.members.map((c) => c.i));
}
function drawLabels() {
  if (!root) return;
  root.select("#labels").remove();
  if (!engine || !states || !usesData() || states.length > 60) return;
  const g = root
      .append("g")
      .attr("id", "labels")
      .attr("pointer-events", "none"),
    // Keep names readable on narrow screens, where the map is drawn smaller.
    k =
      zoomLevel /
      Math.max(1, (0.62 * 975) / (svg.node().clientWidth || 975)),
    boxes = [];
  for (const s of states.slice().sort((a, b) => b.pop - a.pop)) {
    const at = path.centroid(features[capitalOf(s).i]);
    if (!at || Number.isNaN(at[0])) continue;
    const half = (names[s.id].length * 3.3 + 4) / k,
      fit = (x) => Math.max(half, Math.min(975 - half, x));
    // Try below the star, above it, then either side. Skip a name that would cover another.
    const spot = [
      [fit(at[0]), at[1] + 13 / k],
      [fit(at[0]), at[1] - 8 / k],
      [fit(at[0] - half - 6 / k), at[1] + 4 / k],
      [fit(at[0] + half + 6 / k), at[1] + 4 / k],
      [fit(at[0]), at[1] + 24 / k],
      [fit(at[0]), at[1] - 19 / k],
    ].find(
      ([x, y]) =>
        !boxes.some(
          (b) => Math.abs(b[0] - x) < b[2] + half && Math.abs(b[1] - y) < 11 / k,
        ),
    );
    g.append("text")
      .attr("class", "star")
      .attr("x", at[0])
      .attr("y", at[1] + 4 / k)
      .attr("font-size", 12 / k)
      .attr("stroke-width", 2.5 / k)
      .text("★");
    if (!spot) continue;
    const [x, y] = spot;
    boxes.push([x, y, half]);
    g.append("text")
      .attr("x", x)
      .attr("y", y)
      .attr("font-size", 11 / k)
      .attr("stroke-width", 3 / k)
      .text(names[s.id]);
  }
}
const yardstick = {};
function scorecard() {
  $("explains").hidden = !engine;
  if (!engine) return;
  const n = states.length;
  yardstick.now ??= engine.score(original);
  yardstick[n] ??= engine.score(
    engine.blobs(n),
  );
  const here = engine.score(owner);
  $("explains-table").innerHTML = table(
    [
      "",
      `This map (${n})`,
      `Compact shapes (${n})`,
      `Current states + DC (${originalNames.length})`,
    ],
    [
      ["politics", "Politics"],
      ["ancestry", "Ancestry, race and language"],
      ["economy", "Economy, age and density"],
      ["moves", "Moves that stay inside a region"],
    ].map(([k, label]) => [
      label,
      ...[here, yardstick[n], yardstick.now].map((s) => pct(s[k])),
    ]),
  );
}
// The full set of 34 subregions against today's states.
function versusStates() {
  $("versus-states").hidden = !twoLevel() || !tests?.regions34;
  if ($("versus-states").hidden || $("versus-states-table").innerHTML) return;
  const [fine, now, top] = [
    [atlases.regions34.a, "regions34"],
    [original, "states"],
    [atlases.regions18.a, "regions18"],
  ].map(([a, k]) => ({ ...engine.score(a), ...tests[k] }));
  const head = (t) => [`<b>${t}</b>`, "", "", ""],
    line = ([k, label]) => {
      const lead = Math.abs(fine[k] - now[k]) < 0.005 ? 0 : fine[k] - now[k];
      return [
        label,
        lead > 0 ? `<b>${pct(fine[k])}</b>` : pct(fine[k]),
        lead < 0 ? `<b>${pct(now[k])}</b>` : pct(now[k]),
        pct(top[k]),
      ];
    };
  $("versus-states-table").innerHTML = table(
    ["", "34 subregions", "50 states + DC", "The 18 regions"],
    [
      head("Tests our map wasn’t drawn from"),
      ...[
        ["religion", "Religion"],
        ["industry", "Industry mix"],
        ["friends", "Facebook friendships kept inside"],
        ["commute", "Commutes kept inside"],
      ].map(line),
      head("Data our map was drawn from"),
      ...[
        ["politics", "Politics"],
        ["ancestry", "Ancestry, race and language"],
        ["economy", "Economy, age and density"],
        ["moves", "Moves kept inside"],
      ].map(line),
    ],
  );
}
// The 18 regions against Nate Silver's, on both the data ours was drawn from and data neither used.
function versus() {
  versusStates();
  const { regions18: a, nate18: b } = atlases;
  $("versus").hidden =
    !engine ||
    !a ||
    !b ||
    !tests ||
    !["regions18", "nate18"].includes(applied?.style);
  if ($("versus").hidden || $("versus-table").innerHTML) return;
  const ours = { ...engine.score(a.a), ...tests.regions18 },
    his = { ...engine.score(b.a), ...tests.nate18 };
  const line = ([k, label]) => {
    // Under half a point is a tie.
    const lead = Math.abs(ours[k] - his[k]) < 0.005 ? 0 : ours[k] - his[k];
    return [
      label,
      lead > 0 ? `<b>${pct(ours[k])}</b>` : pct(ours[k]),
      lead < 0 ? `<b>${pct(his[k])}</b>` : pct(his[k]),
    ];
  };
  const head = (t) => [`<b>${t}</b>`, "", ""];
  $("versus-table").innerHTML = table(
    ["", "The 18 regions", "Nate Silver’s 18"],
    [
      head("Tests neither map was drawn from"),
      ...[
        ["religion", "Religion"],
        ["industry", "Industry mix"],
        ["friends", "Facebook friendships kept inside"],
        ["commute", "Commutes kept inside"],
      ].map(line),
      head("Data ours was drawn from"),
      ...[
        ["politics", "Politics"],
        ["ancestry", "Ancestry, race and language"],
        ["economy", "Economy, age and density"],
        ["moves", "Moves kept inside"],
      ].map(line),
    ],
  );
}
// The traits that set a group of counties furthest from the country.
function standouts(list, count) {
  const out = [];
  const twins = { spanish: "r_Hispanic", young: "old", nohs: "college" };
  for (const x of engine.traits
    .filter((t) => t.group !== "politics" && t.key !== "r_White")
    .map((t) => {
      const v = t.of(list);
      return { t, v, z: (t.scaled(v) - t.scaled(t.us)) / t.dev };
    })
    .filter((x) => x.t.unit !== "pct" || Math.abs(x.v - x.t.us) >= 0.5)
    .sort((a, b) => Math.abs(b.z) - Math.abs(a.z))) {
    const twin = (a, b) => twins[a] === b || twins[b] === a;
    if (out.some((o) => twin(o.t.key, x.t.key))) continue;
    out.push(x);
    if (out.length === count) break;
  }
  return out;
}
function guide() {
  $("guide-section").hidden = !engine;
  if (!engine) return;
  $("guide").innerHTML = states
    .filter((s) => s.id !== DC)
    .sort((a, b) => b.pop - a.pop)
    .map((s) => {
      const list = s.members.map((c) => c.i),
        r = d3.sum(s.members, (c) => c.r),
        d = d3.sum(s.members, (c) => c.d),
        about = atlases[applied?.style]?.regions.find(
          (x) => x.name === names[s.id],
        )?.about;
      return (
        `<button class="card" data-pick="${s.id}"><b>${dot(hue(s.id))}${esc(names[s.id])}</b>` +
        `<small>${usesData() ? "★ " + esc(capitalOf(s).name) + " · " : ""}${(s.pop / 1e6).toFixed(1)}M residents · 2024 ${signed((100 * (r - d)) / (r + d || 1))}</small>` +
        (about ? `<span>${esc(about)}</span>` : "") +
        standouts(list, 3)
          .map(
            (x) =>
              `<span class="trait"><i>${esc(x.t.label)}</i> ${show(x.t, x.v)} <small>US ${show(x.t, x.t.us)}</small></span>`,
          )
          .join("") +
        "</button>"
      );
    })
    .join("");
}
function explain() {
  $("why-section").hidden = !engine;
  if (!engine) return;
  if (why < 0) {
    $("why").innerHTML =
      "<p>Click a county on the map or search for one to see which regions it resembles.</p>";
    return;
  }
  const c = rows[why],
    home = owner[why],
    w = (applied.style === "data" ? applied.weights : DATA_RECIPE)
      .slice(0, 5)
      .map((v) => v / 50),
    order = engine.compare(why, owner, w),
    mine = order.find((o) => o.id === home),
    rival = order.find((o) => o.id !== home);
  $("county").value = countyLabel(c);
  if (!rival) return;
  const touches = adj[why].some((j) => owner[j] === rival.id),
    H = esc(names[home]),
    V = esc(names[rival.id]),
    name = esc(c.name);
  const verdict =
    order[0] === mine
      ? `<b>${H}</b> is its closest match. <b>${V}</b> is next.`
      : `On data alone it is closer to <b>${V}</b>` +
        (!touches
          ? ", but that region doesn’t reach this county."
          : usesData()
            ? ". Region size, its neighbors or a border edit keep it here."
            : ". These borders weren’t drawn from this data.");
  const members = (id) => states[id].members.map((m) => m.i);
  const a = members(home),
    b = members(rival.id);
  const m24 = engine.traits.find((t) => t.key === "m2024");
  const telling = engine.traits
    .filter((t) => t.group !== "politics" && t.key !== "spanish")
    .map((t) => ({ t, x: t.of(a), y: t.of(b) }))
    .filter((o) => o.t.unit !== "pct" || Math.abs(o.x - o.y) >= 1)
    .sort(
      (p, q) =>
        Math.abs(q.t.scaled(q.x) - q.t.scaled(q.y)) / q.t.dev -
        Math.abs(p.t.scaled(p.x) - p.t.scaled(p.y)) / p.t.dev,
    )
    .slice(0, 5);
  const line = ({ t, x, y }) => [
    esc(t.label),
    show(t, t.v[why]),
    show(t, x),
    show(t, y),
  ];
  const groups = ["Politics", "Ancestry", "Economy", "Migration", "Distance"];
  $("why").innerHTML =
    `<p>${verdict}</p>` +
    table(
      ["Closer on", ""],
      groups.map((g, k) => [
        g + (w[k] ? "" : " (off)"),
        mine.parts[k] <= rival.parts[k] ? H : V,
      ]),
    ) +
    table(
      ["", name, H, V],
      [
        line({ t: m24, x: m24.of(a), y: m24.of(b) }),
        ...telling.map(line),
        ...(mine.moves === null
          ? []
          : [["Its movers to and from", "", pct(mine.moves), pct(rival.moves)]]),
      ],
    ) +
    `<small>Rows are the traits that differ most between the two regions. Region figures average counties by residents. Movers exclude moves within the county.${applied.style === "data" ? "" : " Matches use the default data recipe."}</small>`;
}
const settings = () => ({
  style: $("preset").value,
  seed: $("seed").value,
  weights: fieldsFor($("preset").value).map((_, j) => $("w" + j).value),
});
const snapshot = () => ({
  separateDC,
  a: owner.slice(),
  names: names.slice(),
  pick,
  ...applied,
});
function remember() {
  past.push(snapshot());
  if (past.length > 40) past.shift();
  future = [];
}
function load(o) {
  // Earlier maps used slot 2 for Connecticut and slot 3 for DC.
  if (
    o?.names?.[2] === "Connecticut" &&
    o.names[3] === "District of Columbia" &&
    Array.isArray(o.a)
  ) {
    const swap = (i) => (i === 2 ? 3 : i === 3 ? 2 : i);
    o.names[2] = "District of Columbia";
    o.names[3] = "Connecticut";
    o.a = o.a.map(swap);
    o.pick = swap(o.pick);
  }
  if (
    !o ||
    !Array.isArray(o.names) ||
    !Array.isArray(o.a) ||
    o.a.length !== rows.length ||
    o.names.length > 436 ||
    o.names.length < 5 ||
    o.names.some(
      (v, i) =>
        typeof v !== "string" || v.length > 48 || !v.trim() || /[<>&"]/.test(v),
    ) ||
    new Set(o.names).size !== o.names.length ||
    new Set(o.a).size !== o.names.length ||
    o.a.some((v, i) => !Number.isInteger(v) || v >= o.names.length || v < 0)
  )
    throw Error("Invalid map");
  if (Object.hasOwn(presets, o.style)) {
    $("preset").value = o.style;
    preset();
    $("seed").value = Number(o.seed) || 0;
    if (Array.isArray(o.weights))
      fieldsFor(o.style).forEach((_, i) => {
        if (!Number.isFinite(Number(o.weights[i]))) return;
        const el = $("w" + i);
        el.value = Number(o.weights[i]);
        el.previousElementSibling.value = el.value + "%";
      });
  }
  applied = settings();
  separateDC =
    o.separateDC === true ||
    (o.separateDC === undefined &&
      o.names[2] === "District of Columbia" &&
      o.a[dcIndex] === 2);
  owner = o.a;
  names = o.names;
  pick =
    Number.isInteger(o.pick) && o.pick >= 0 && o.pick < names.length
      ? o.pick
      : 0;
  $("count").value = names.length - Number(district(owner) >= 0);
  render();
}
async function rebuild() {
  const style = $("preset").value;
  $("status").textContent = "Growing regions…";
  if (isData(style)) {
    await dataReady;
    if ($("preset").value !== style) return;
    if (!engine || (NAMED_MAPS.includes(style) && !atlases[style])) {
      $("status").textContent =
        "Could not load the county data for these regions. Try another starting point or reload.";
      return;
    }
  }
  requestAnimationFrame(() => {
    try {
      const map = generate();
      if (owner.length) remember();
      load(map);
      $("status").textContent = "";
    } catch (e) {
      console.error(e);
      $("status").textContent = e.message;
    }
  });
}
function paint(i) {
  if (
    owner[i] === pick ||
    !adj[i].some((j) => owner[j] === pick) ||
    (owner[i] !== DC && !connected(i, owner))
  ) {
    $("hover").textContent =
      "Choose an adjacent county that keeps both states connected.";
    return;
  }
  if (!drawing) {
    remember();
    drawing = true;
  }
  if (owner[i] === DC) {
    const old = DC;
    names.splice(old, 1);
    owner[i] = pick;
    owner = owner.map((k) => (k > old ? k - 1 : k));
    if (pick > old) pick--;
    separateDC = false;
    DC = -1;
    render();
    return;
  }
  owner[i] = pick;
  mapPaths.filter((_, j) => j === i).attr("fill", color(pick));
}
async function replay(y) {
  const token = ++request;
  try {
    if (!cache[y]) {
      $("status").textContent = "Matching historical counties…";
      const h = await d3.json(endpoint + y + ".json"),
        entry = archive.find((e) => e.y === y);
      const candidates = entry.c
        ? entry.c.filter((c) => c.k !== "O")
        : [
            { n: entry.R, k: "R", col: "#bd3d38" },
            { n: entry.D, k: "D", col: "#2166ac" },
          ];
      if (candidates.length < 2) throw Error("No competing tickets available.");
      const votes = rows.map(() => null),
        lookup = new Map(rows.map((c) => [c.f, c])),
        byName = new Map(
          rows.map((c) => [c.state + "|" + c.name.toLowerCase(), c]),
        );

      for (const { properties: p } of h.topo.objects.c.geometries) {
        if (!p?.v) continue;

        const c = lookup.get(p.f) || byName.get(p.s + "|" + p.n.toLowerCase());
        if (!c || c.state !== p.s || votes[c.i]) continue;
        votes[c.i] = p.v;
      }
      let estimated = false;
      for (const ab of ["AK", "HI", "DC"]) {
        const group = rows.filter((c) => c.ab === ab),
          state = h.st[group[0].state];
        if (!state || group.some((c) => votes[c.i])) continue;
        const total = d3.sum(group, (c) => c.pop);
        let cumulative = 0;
        for (const c of group) {
          votes[c.i] = state.map(
            (n) =>
              Math.round((n * (cumulative + c.pop)) / total) -
              Math.round((n * cumulative) / total),
          );
          cumulative += c.pop;
        }
        if (group.length > 1) estimated = true;
      }
      cache[y] = {
        labels: candidates.map((c) => c.n),
        abbr: candidates.map((c) => c.k),
        colors: candidates.map((c) => c.col),
        v: votes,
        note:
          y +
          " · " +
          votes.filter(Boolean).length +
          " / " +
          rows.length +
          " modern county units covered. " +
          (estimated
            ? "Statewide-only returns distributed by population. "
            : "") +
          (votes.includes(null)
            ? "Partial replay · * marks states with missing returns. "
            : "") +
          "Historical boundaries differ. " +
          (entry.c
            ? "Named tickets only."
            : "Republican and Democratic returns only. ") +
          (entry.o ? "Excludes " + entry.o + "." : ""),
      };
    }
    if (token === request) {
      year = y;
      render();
      $("status").textContent = "";
    }
  } catch (e) {
    if (token === request) {
      $("status").textContent =
        "Unable to load " + y + " returns. " + e.message;
      $("year").value = year;
    }
  }
}
function preset() {
  const style = $("preset").value,
    p = presets[style],
    fixedSize = ["capital", "original", ...NAMED_MAPS].includes(style);
  $("description").textContent = p.at(-1);
  $("count").disabled = fixedSize;
  if (fixedSize) $("count").value = isData(style) ? 18 : 50;
  $("seed").parentElement.hidden = isData(style);
  $("shuffle").hidden = isData(style);
  $("weights").innerHTML = fieldsFor(style)
    .map(
      (f, i) =>
        `<label>${f}<output>${p[i]}%</output><input type="range" id="w${i}" value="${p[i]}" ${["original", ...NAMED_MAPS].includes(style) ? "disabled" : ""}></label>`,
    )
    .join("");
  $("shuffle").disabled = fixedSize || style === "city";
}
function bind() {
  $("origin").replaceChildren(
    ...originalNames
      .slice()
      .sort()
      .map((n) => new Option(n, n)),
  );
  $("origin").value = "Alaska";
  $("origin").onchange = locate;
  $("preset").onchange = () => {
    preset();
    rebuild();
  };
  $("weights").oninput = (e) =>
    (e.target.previousElementSibling.value = e.target.value + "%");
  $("weights").onchange = () => {
    if ($("preset").value === "data") rebuild();
  };
  $("generate").onclick = rebuild;
  $("county").onchange = (e) => {
    const typed = e.target.value.trim().toLowerCase(),
      bare = (v) => v.toLowerCase().replace(/ (county|parish|borough)(?=,)/, "");
    const c =
      rows.find((r) => countyLabel(r).toLowerCase() === typed) ||
      rows.find((r) => bare(countyLabel(r)) === bare(typed));
    if (!c) return;
    why = c.i;
    selectState(owner[c.i]);
    explain();
  };
  $("shuffle").onclick = () => {
    $("seed").value = Math.floor(Math.random() * 1e6);
    rebuild();
  };
  $("view").onchange = render;
  $("year").onchange = (e) => replay(+e.target.value);
  $("rank").onchange = rankings;
  $("pick").onchange = (e) => selectState(+e.target.value);
  $("name").onchange = (e) => {
    const name = e.target.value.trim();
    if (!name || /[<>&"]/.test(name) || names.includes(name)) {
      e.target.value = names[pick];
      return;
    }
    remember();
    names[pick] = name;
    render();
  };
  $("undo").onclick = () => {
    if (past.length) {
      future.push(snapshot());
      load(past.pop());
    }
  };
  $("redo").onclick = () => {
    if (future.length) {
      past.push(snapshot());
      load(future.pop());
    }
  };
  document.onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const d = b.dataset;
    if (d.pick) selectState(+d.pick);
    if (d.split) splitRegion(+d.split);
    if (d.merge) mergeRegion(+d.merge);
    if (d.level) showLevel(d.level === "34");
    if (d.y) replay(+d.y);
    if (d.n) {
      if ($("count").disabled) {
        $("preset").value = isData($("preset").value) ? "data" : "balance";
        preset();
      }
      $("count").value = d.n;
      rebuild();
    }
    if (["inspect", "paint"].includes(b.id)) {
      mode = b.id;
      for (const k of ["inspect", "paint"])
        $(k).classList.toggle("on", k === mode);
      svg.style("cursor", mode === "paint" ? "crosshair" : "pointer");
    }
  };
  $("inspect").click();
  svg.call(zoom);
  $("plus").onclick = () => svg.call(zoom.scaleBy, 1.5);
  $("minus").onclick = () => svg.call(zoom.scaleBy, 0.67);
  $("home").onclick = () => svg.call(zoom.transform, d3.zoomIdentity);
  mapPaths
    .on("pointerenter", (e, c) => {
      const r = rows[c.index];
      $("hover").textContent =
        r.name +
        ", " +
        r.ab +
        " · " +
        fmt(r.pop) +
        " residents · " +
        names[owner[r.i]];
      if (mode === "inspect" && twoLevel()) {
        const m = levelMove(owner[r.i]);
        if (m.kind === "split")
          $("hover").textContent += " · click to split into " + listNames(m.kids);
      }
      if (mode === "paint" && e.buttons === 1) paint(r.i);
    })
    .on("pointerdown", (e, c) => {
      if (mode === "paint" && e.button === 0) paint(c.index);
    })
    .on("click", (e, c) => {
      if (mode !== "inspect") return;
      why = c.index;
      if (twoLevel() && splitRegion(owner[c.index], c.index)) return;
      selectState(owner[c.index]);
      explain();
    })
    .on("contextmenu", (e, c) => {
      e.preventDefault();
      selectState(owner[c.index]);
    });
  window.addEventListener("resize", drawLabels);
  for (const event of ["pointerup", "pointercancel", "blur"])
    window.addEventListener(event, () => {
      if (drawing) {
        drawing = false;
        render();
      }
    });
  $("save").onclick = () => {
    localStorage.setItem("nation-v1", JSON.stringify(snapshot()));
    $("status").textContent = "Map saved in this browser.";
  };
  $("restore").onclick = () => {
    try {
      remember();
      load(JSON.parse(localStorage.getItem("nation-v1")));
      $("status").textContent = "Saved map restored.";
    } catch {
      $("status").textContent = "No saved map available.";
    }
  };
  $("share").onclick = async () => {
    const bytes = new Uint8Array(
      await new Response(
        new Blob([JSON.stringify({ ...snapshot(), year })])
          .stream()
          .pipeThrough(new CompressionStream("gzip")),
      ).arrayBuffer(),
    );
    const url =
      location.href.split("#")[0] +
      "#map=" +
      btoa(String.fromCharCode(...bytes));
    try {
      await navigator.clipboard.writeText(url);
      $("status").textContent = "Map link copied.";
    } catch {
      prompt("Copy map link", url);
    }
  };
  $("single").onclick = () => {
    location.href =
      "designer.html#state=" +
      encodeURIComponent(
        JSON.stringify({
          name: names[pick],
          ab: "NS",
          fips: states[pick].members.map((c) => c.f),
        }),
      );
  };
  $("studio").onclick = () => {
    const used = new Set(originalNames);
    const custom = states
      .filter((s) => s.id !== DC)
      .map((s) => {
        let name = names[s.id];
        while (used.has(name) || Object.hasOwn(Object.prototype, name))
          name = "New " + name;
        used.add(name);
        const group = s.members;
        return {
          type: "custom",
          id: "nation_" + s.id,
          name,
          ab: "N" + (s.id + 1),
          fips: group.map((c) => c.f),
          population: s.pop,
          init: true,
        };
      });
    sessionStorage.setItem("nation-transfer", JSON.stringify(custom));
    location.href = "studio.html?nation=1#/2024";
  };
  $("download").onclick = () => {
    const csv = d3.csvFormat(
      rows.map((c) => ({
        FIPS: c.f,
        County: c.name,
        Original: c.state,
        State: names[owner[c.i]].replace(/^[=+@-]/, "'$&"),
        Population: c.pop,
      })),
    );
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "federation.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
}
// The historical topology has gaps on interstate seams. Use shared
// Census cartographic boundaries for the contiguous states and retain
// the archive's Alaska and Hawaii units in their original FIPS order.
function seamless(base, atlas) {
  const byId = new Map(atlas.objects.counties.geometries.map((g) => [g.id, g]));
  const decode = (t) =>
    t.arcs.map((arc) => arc.map(topojson.transform(t.transform)));
  const arcs = decode(atlas),
    offset = arcs.length;
  arcs.push(...decode(base));
  const shift = (a) =>
    Array.isArray(a) ? a.map(shift) : a < 0 ? a - offset : a + offset;
  const geometries = base.objects.c.geometries.map((g) => {
    const f = g.properties.f;
    const match = /^(02|15)/.test(f) ? null : byId.get(f);
    return {
      ...(match || g),
      properties: g.properties,
      arcs: match ? match.arcs : shift(g.arcs),
    };
  });
  return {
    type: "Topology",
    arcs,
    objects: { c: { type: "GeometryCollection", geometries } },
  };
}
function repairConnecticut() {
  // Shared arcs in us-atlas 3, retained locally for offline fallback.
  const links = {
    "09015": ["44003", "44007", "25027"],
    "09011": ["44003", "44009"],
    "09001": ["36119", "36079", "36027"],
    "09013": ["25013", "25027"],
    "09005": ["25003", "25013", "36027"],
    "09003": ["25013"],
  };
  const ids = new Map(rows.map((c) => [c.f, c.i]));
  for (const [f, neighbors] of Object.entries(links))
    for (const other of neighbors) {
      const i = ids.get(f),
        j = ids.get(other);
      if (!adj[i].includes(j)) {
        adj[i].push(j);
        adj[j].push(i);
      }
    }
}
let dataReady = Promise.resolve();
async function loadData() {
  try {
    const [data, ...extra] = await Promise.all([
      d3.json("data/regions.json"),
      ...["regions18", "nate18", "regions34", "compare18"].map((k) =>
        d3.json("data/" + k + ".json").catch(() => null),
      ),
    ]);
    engine = regionEngine(
      data,
      adj,
      rows.map((c) => c.pop),
      rows.map((c) => c.area),
      rows.map((c) => {
        const [x, y] = c.center.map((v) => (v * Math.PI) / 180);
        return [
          Math.cos(y) * Math.cos(x),
          Math.cos(y) * Math.sin(x),
          Math.sin(y),
        ];
      }),
    );
    engine.city = data.city;
    const [regions18, nate18, regions34, compare18] = extra;
    atlases = { regions18, nate18, regions34 };
    // Starts as the 18. The subregions come along for their capitals and descriptions.
    if (regions18 && regions34)
      atlases.levels = {
        a: regions18.a,
        regions: [
          ...regions18.regions.map((r, parent) => ({ ...r, parent })),
          ...regions34.regions.filter(
            (r) => r.name !== regions18.regions[r.parent].name,
          ),
        ],
      };
    tests = compare18;
    if (owner.length) render();
  } catch (e) {
    console.error(e);
  }
}
async function init() {
  const boundaries = d3
    .json("https://cdn.jsdelivr.net/npm/us-atlas@3/counties-10m.json")
    .catch(() => null);
  const [h, res, extra, census] = await Promise.all(
    ["h/2020", "results", "nation", "census2020"].map((s) =>
      d3.json("data/" + s + ".json"),
    ),
  );
  const atlas = await boundaries;
  topo = atlas ? seamless(h.topo, atlas) : h.topo;
  geoms = topo.objects.c.geometries;
  features = topojson.feature(topo, topo.objects.c).features.map(rewind);
  capitals = extra.caps;
  rivers = new Set(extra.cross);
  originalNames = census.map((c) => c.name);
  const v20 = [],
    v24 = [];
  rows = features.map((f, i) => {
    const { n: name, s: state, f: id, v } = f.properties,
      rc = CT_COUNTIES[id] || ISLAND_COUNTIES[id] || res.counties[id],
      ab = res.states[id.slice(0, 2)].po;
    geoms[i].index = i;
    f.index = i;
    const [pop, ...groups] = CT_COUNTIES[id]?.counts ||
      extra.counts[i] || [0, 0, 0, 0, 0, 0];
    groups.push(pop - d3.sum(groups));
    v20.push(rc?.prior || v);
    v24.push(rc ? [rc.R, rc.D] : null);
    return {
      i,
      state,
      ab,
      name,
      f: id,
      pop,
      groups,

      center: d3.geoCentroid(f),
      area: d3.geoArea(f),
    };
  });
  dcIndex = rows.findIndex((c) => c.ab === "DC");
  rows.forEach((c, i) => {
    [c.r, c.d] = v24[i];
  });
  cache[2024] = {
    v: v24,
    labels: ["Trump", "Harris"],
    abbr: ["R", "D"],
    colors: ["#bd3d38", "#2166ac"],
    note: "2024 · Two-party returns · Alaska borough results estimated",
  };
  cache[2020] = {
    v: v20,
    labels: ["Trump", "Biden"],
    abbr: ["R", "D"],
    colors: ["#bd3d38", "#2166ac"],
    note: "2020 · Alaska estimates use 2024 geographic shares",
  };
  measureBorders();
  // A county whose outline touches itself is listed as its own neighbor. Drop those links.
  adj = topojson.neighbors(geoms).map((near, i) => near.filter((j) => j !== i));
  repairConnecticut();
  // Virtual routes make island and noncontiguous counties reachable.
  const ids = new Map(rows.map((c) => [c.f, c.i]));
  for (const [left, right] of [
    ["02110", "53033"],
    ["02020", "53061"],
    ["15003", "06075"],
    ["15009", "06037"],
    ["15005", "15009"],
    ["15009", "15001"],
    ["15003", "15007"],
    ["15003", "15009"],
  ]) {
    const i = ids.get(left),
      j = ids.get(right);
    if (!adj[i].includes(j)) {
      adj[i].push(j);
      adj[j].push(i);
    }
  }
  connectIslands();
  original = rows.map((c) => originalNames.indexOf(c.state));
  basePop = d3.sum(rows, (c) => c.pop);
  shares = categories.map((_, i) => d3.sum(rows, (c) => c.groups[i]) / basePop);
  mapPaths = root
    .selectAll("path")
    .data(features)
    .join("path")
    .attr("d", path)
    .attr("stroke", "#fff")
    .attr("stroke-opacity", 0.38)
    .attr("stroke-width", 0.35);
  const border = () =>
    root
      .append("path")
      .attr("fill", "none")
      .attr("pointer-events", "none")
      .attr("vector-effect", "non-scaling-stroke");
  outline = border().attr("stroke", "#253e59").attr("stroke-width", 1);
  frame = border().attr("stroke", "#253e59").attr("stroke-width", 2.4);
  selection = border().attr("stroke", "#10243a").attr("stroke-width", 2.8);
  $("year").innerHTML = "<option>2024</option><option>2020</option>";
  const requested = new URLSearchParams(location.search).get("preset");
  if (Object.hasOwn(presets, requested)) $("preset").value = requested;
  $("layout").hidden = false;
  $("counties").replaceChildren(
    ...rows.map((c) => new Option("", countyLabel(c))),
  );
  dataReady = loadData();
  preset();
  bind();
  let saved;
  if (location.hash.startsWith("#map=")) {
    try {
      const payload = Uint8Array.from(atob(location.hash.slice(5)), (c) =>
        c.charCodeAt(0),
      );
      saved = JSON.parse(
        await new Response(
          new Blob([payload])
            .stream()
            .pipeThrough(new DecompressionStream("gzip")),
        ).text(),
      );
      load(saved);
      $("status").textContent = "Shared map loaded.";
    } catch {
      saved = null;
      rebuild();
      alert("Invalid map link. Loading the default map.");
    }
  } else rebuild();
  try {
    archive = (await d3.json(endpoint + "index.json")).years;
    for (const e of archive.slice().reverse())
      if (e.y < 2020) $("year").add(new Option(e.y, e.y));
    if (saved && archive.some((e) => e.y === saved.year)) replay(saved.year);
  } catch {
    $("status").textContent =
      "Historical archive unavailable. 2020 and 2024 are ready.";
  }
}
init().catch((e) => {
  console.error(e);
  $("status").textContent = "Could not build map. " + e.message;
});
