// Data-driven regions: groups neighboring counties by politics, ancestry, economy and
// who moves where. Reads data/regions.json (scripts/build_regions.py). No page access here.
const REGION_GROUPS = [
  "politics",
  "ancestry",
  "economy",
  "migration",
  "distance",
];
// spots: each county's center as a point [x, y, z] on a unit globe.
function regionEngine(data, adj, pop, area, spots) {
  const N = pop.length,
    sum = (a) => a.reduce((x, y) => x + y, 0),
    totalPop = sum(pop),
    totalArea = sum(area);
  // Square roots keep big metros from deciding everything while still counting for more.
  const mass = pop.map((p) => Math.sqrt(Math.max(p, 1))),
    totalMass = sum(mass);
  // Rare ancestries spread out on a square-root scale; money and density on a log scale.
  const scale = (key, group) =>
    group === "ancestry"
      ? (x) => Math.sqrt(Math.max(x, 0))
      : key === "density"
        ? (x) => Math.log(x + 0.5)
        : key === "income" || key === "home"
          ? Math.log
          : (x) => x;
  // Columns are centered, capped at four deviations, then scaled so each group has variance 1.
  // Distance counts triple, so its slider runs on the same scale as the rest.
  function standardize(columns, even) {
    const out = columns.map((c) => {
      // Distance keeps its true shape: the same scale each way, and no cap.
      if (even) {
        const m = sum(c.map((x, i) => x * mass[i])) / totalMass;
        return c.map((x) => x - m);
      }
      const mean = sum(c.map((x, i) => x * mass[i])) / totalMass,
        dev = Math.sqrt(sum(c.map((x) => (x - mean) ** 2)) / N) || 1;
      const z = c.map((x) => Math.max(-4, Math.min(4, (x - mean) / dev)));
      const m = sum(z.map((x, i) => x * mass[i])) / totalMass;
      return z.map((x) => x - m);
    });
    const spread = Math.sqrt(
      sum(out.map((c) => sum(c.map((x, i) => x * x * mass[i])) / totalMass)) /
        (even ? 3 : 1),
    );
    return Float64Array.from(
      { length: N * out.length },
      (_, k) => out[k % out.length][Math.floor(k / out.length)] / spread,
    );
  }
  const raw = {};
  for (const g of REGION_GROUPS)
    raw[g] = standardize(
      g === "distance"
        ? [0, 1, 2].map((d) => spots.map((s) => s[d]))
        : g === "migration"
        ? data.mig[0].map((_, d) => data.mig.map((r) => r[d]))
        : data.cols.flatMap(([key, , group], j) =>
            group === g ? [data.v[j].map(scale(key, group))] : [],
          ),
      g === "distance",
    );
  // Blend each county with its neighbors so one odd county doesn't cut a region in two.
  function blend(Z, rounds = 3) {
    const D = Z.length / N;
    // Skip the sea links that tie Alaska and Hawaii to the mainland.
    const near = adj.map((l, i) =>
      l.filter((j) => Math.hypot(...spots[i].map((v, d) => v - spots[j][d])) < 0.15),
    );
    for (let r = 0; r < rounds; r++) {
      const next = new Float64Array(Z.length);
      for (let i = 0; i < N; i++) {
        const w = sum(near[i].map((j) => mass[j]));
        for (let d = 0; d < D; d++) {
          let s = 0;
          for (const j of near[i]) s += mass[j] * Z[j * D + d];
          next[i * D + d] = w ? (Z[i * D + d] + s / w) / 2 : Z[i * D + d];
        }
      }
      Z = next;
    }
    return Z;
  }
  const smooth = {};
  for (const g of REGION_GROUPS) smooth[g] = blend(raw[g]);
  function mix(weights) {
    const parts = REGION_GROUPS.map((g, k) => [
        smooth[g],
        smooth[g].length / N,
        Math.sqrt(Math.max(0, weights[k])),
      ]).filter((p) => p[2] > 0),
      D = sum(parts.map((p) => p[1])),
      Z = new Float64Array(N * D);
    let at = 0;
    for (const [src, d, w] of parts) {
      for (let i = 0; i < N; i++)
        for (let k = 0; k < d; k++) Z[i * D + at + k] = src[i * d + k] * w;
      at += d;
    }
    return { Z, D };
  }
  const size = (p, a, n) => n * Math.max(p / totalPop, (0.55 * a) / totalArea);
  // Start with every county alone, then keep joining the two neighbors that differ least.
  // Pass a parent map to stop regions from crossing its borders.
  function join({ Z, D }, n, balance, parent) {
    const total = 2 * N,
      m = new Float64Array(total),
      p = new Float64Array(total),
      ar = new Float64Array(total),
      mu = Array(total),
      near = Array(total),
      members = Array(total);
    for (let i = 0; i < N; i++) {
      m[i] = mass[i];
      p[i] = pop[i];
      ar[i] = area[i];
      mu[i] = Z.slice(i * D, i * D + D);
      near[i] = new Set(adj[i]);
      members[i] = [i];
    }
    const heap = [];
    const less = (x, y) =>
      x[0] < y[0] || (x[0] === y[0] && (x[1] < y[1] || (x[1] === y[1] && x[2] < y[2])));
    function push(e) {
      let k = heap.push(e) - 1;
      while (k) {
        const up = (k - 1) >> 1;
        if (!less(e, heap[up])) break;
        heap[k] = heap[up];
        k = up;
      }
      heap[k] = e;
    }
    function pop1() {
      const top = heap[0],
        e = heap.pop();
      if (heap.length) {
        let k = 0;
        for (;;) {
          let c = 2 * k + 1;
          if (c >= heap.length) break;
          if (c + 1 < heap.length && less(heap[c + 1], heap[c])) c++;
          if (!less(heap[c], e)) break;
          heap[k] = heap[c];
          k = c;
        }
        heap[k] = e;
      }
      return top;
    }
    function offer(a, b) {
      let d = 0;
      for (let k = 0; k < D; k++) d += (mu[a][k] - mu[b][k]) ** 2;
      const s = size(p[a] + p[b], ar[a] + ar[b], n);
      push([
        ((m[a] * m[b]) / (m[a] + m[b])) * (d + 1e-9) * (1 + 4 * balance * s ** 3),
        a,
        b,
      ]);
    }
    if (parent)
      near.forEach((set, i) =>
        set.forEach((j) => parent[i] !== parent[j] && set.delete(j)),
      );
    for (let i = 0; i < N; i++) for (const j of near[i]) if (i < j) offer(i, j);
    let id = N;
    for (let left = N; left > n && heap.length; ) {
      const [, a, b] = pop1();
      if (!members[a] || !members[b]) continue;
      const c = id++;
      m[c] = m[a] + m[b];
      p[c] = p[a] + p[b];
      ar[c] = ar[a] + ar[b];
      mu[c] = mu[a].map((x, k) => (x * m[a] + mu[b][k] * m[b]) / m[c]);
      members[c] = members[a].concat(members[b]);
      near[c] = new Set([...near[a], ...near[b]]);
      near[c].delete(a);
      near[c].delete(b);
      members[a] = members[b] = mu[a] = mu[b] = null;
      for (const q of near[c]) {
        near[q].delete(a);
        near[q].delete(b);
        near[q].add(c);
        offer(q, c);
      }
      left--;
    }
    const a = Array(N);
    members
      .filter(Boolean)
      .forEach((list, k) => list.forEach((i) => (a[i] = k)));
    return a;
  }
  function centers({ Z, D }, a) {
    const n = Math.max(...a) + 1,
      c = new Float64Array(n * D),
      w = new Float64Array(n);
    for (let i = 0; i < N; i++) {
      w[a[i]] += mass[i];
      for (let d = 0; d < D; d++) c[a[i] * D + d] += Z[i * D + d] * mass[i];
    }
    for (let k = 0; k < n; k++)
      for (let d = 0; d < D; d++) c[k * D + d] /= w[k] || 1;
    return c;
  }
  const gap = (Z, D, i, c, k) => {
    let s = 0;
    for (let d = 0; d < D; d++) s += (Z[i * D + d] - c[k * D + d]) ** 2;
    return s;
  };
  function linked(i, a) {
    const own = adj[i].filter((j) => a[j] === a[i]);
    if (!own.length) return false;
    const seen = new Set([i, own[0]]),
      todo = [own[0]];
    for (const j of todo)
      for (const q of adj[j])
        if (a[q] === a[i] && !seen.has(q)) {
          seen.add(q);
          todo.push(q);
        }
    return own.every((j) => seen.has(j));
  }
  // Then let border counties switch to the neighboring region they resemble more.
  function settle(mixed, a, n, balance, parent) {
    const { Z, D } = mixed,
      p = Array(n).fill(0),
      ar = Array(n).fill(0);
    a.forEach((k, i) => {
      p[k] += pop[i];
      ar[k] += area[i];
    });
    for (let round = 0; round < 30; round++) {
      const c = centers(mixed, a);
      let moved = 0;
      for (let i = 0; i < N; i++) {
        const from = a[i],
          options = new Set(
            adj[i]
              .filter((j) => !parent || parent[i] === parent[j])
              .map((j) => a[j]),
          );
        options.delete(from);
        if (!options.size) continue;
        const cost = (k) =>
          gap(Z, D, i, c, k) -
          (0.45 * adj[i].filter((j) => a[j] === k).length) / adj[i].length +
          0.05 * balance * size(p[k], ar[k], n) ** 2;
        let best = cost(from) - 1e-9,
          to = -1;
        for (const k of options) {
          const v = cost(k);
          if (v < best) {
            best = v;
            to = k;
          }
        }
        if (to < 0 || !linked(i, a)) continue;
        a[i] = to;
        p[from] -= pop[i];
        p[to] += pop[i];
        ar[from] -= area[i];
        ar[to] += area[i];
        moved++;
      }
      if (!moved) break;
    }
    return a;
  }
  function build(weights, n, balance) {
    const mixed = mix(weights);
    return settle(mixed, join(mixed, n, balance), n, balance);
  }
  // Divide an existing map into n smaller regions that never cross its borders.
  function split(weights, n, balance, parent) {
    const mixed = mix(weights);
    return settle(
      mixed,
      join(mixed, n, balance, parent),
      n,
      balance,
      parent,
    );
  }
  // Compact shapes that ignore the data: the yardstick for the scorecard.
  function blobs(n) {
    return join({ Z: raw.distance, D: 3 }, n, 0.5);
  }
  const flow = [];
  for (let k = 0, i = 0; k < data.flows.length; k += 3)
    flow.push([(i += data.flows[k]), data.flows[k + 1], data.flows[k + 2]]);
  const movers = sum(flow.map((f) => f[2]));
  // Share of the variation between counties that a map's borders account for.
  function score(a) {
    const out = {};
    for (const g of ["politics", "ancestry", "economy"]) {
      const Z = raw[g],
        D = Z.length / N,
        c = centers({ Z, D }, a);
      let inside = 0;
      for (let i = 0; i < N; i++) inside += mass[i] * gap(Z, D, i, c, a[i]);
      out[g] = 1 - inside / totalMass;
    }
    out.moves =
      sum(flow.map(([i, j, m]) => (a[i] === a[j] ? m : 0))) / movers;
    return out;
  }
  // How far county i sits from every region, in total and by group.
  function compare(i, a, weights) {
    const n = Math.max(...a) + 1,
      parts = REGION_GROUPS.map((g) => {
        const Z = smooth[g],
          D = Z.length / N,
          c = centers({ Z, D }, a);
        return Array.from({ length: n }, (_, k) => gap(Z, D, i, c, k));
      });
    const moves = Array(n).fill(0);
    let moved = 0;
    for (const [x, y, m] of flow)
      if (x === i || y === i) {
        moves[a[x === i ? y : x]] += m;
        moved += m;
      }
    return Array.from({ length: n }, (_, k) => ({
      id: k,
      parts: parts.map((p) => p[k]),
      gap: sum(parts.map((p, g) => p[k] * weights[g])),
      moves: moved ? moves[k] / moved : null,
    })).sort((x, y) => x.gap - y.gap);
  }
  // Traits in display units. Medians average as resident-weighted county medians.
  const traits = data.cols.map(([key, label, group, unit], j) => {
    const v = data.v[j].map((x) => (unit === "pct" ? x / 10 : x));
    const f = scale(key, group),
      t = v.map(f),
      m = sum(t.map((x, i) => x * mass[i])) / totalMass,
      dev = Math.sqrt(sum(t.map((x, i) => (x - m) ** 2 * mass[i])) / totalMass);
    const of = (list) => {
      const w = sum(list.map((i) => pop[i])) || 1;
      if (unit === "den")
        return w / (sum(list.map((i) => pop[i] / Math.max(v[i], 0.1))) || 1);
      return sum(list.map((i) => v[i] * pop[i])) / w;
    };
    return { key, label, group, unit, v, of, dev, scaled: f };
  });
  const everyone = Array.from({ length: N }, (_, i) => i);
  for (const t of traits) t.us = t.of(everyone);
  return { build, split, blobs, score, compare, traits, linked };
}
if (typeof module !== "undefined") module.exports = { regionEngine, REGION_GROUPS };
