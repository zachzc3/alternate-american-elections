// Primary voters: what the voters of each primary candidate do in November, on top of the demographic sliders.
// Uses the Swingometer's globals (SW, YR, Y, CR, svg, path, tip ...); swing.html calls in at the marked places.
const PRIM = {data: {}, race: null, x: [], y: [], reach: "primary", need: 1, map: "impact", tab: "groups", table: "states"};
const primSide = i => i >= PRIM.race.c.length ? (PRIM.race.p === "T" ? null : PRIM.race.p) : PRIM.race.p === "T" ? (/^[DR]$/.test(PRIM.race.c[i][1]) ? PRIM.race.c[i][1] : null) : PRIM.race.p;
const primName = i => i < PRIM.race.c.length ? PRIM.race.c[i][0] : "Everyone else";
const primLast = n => /^(Uncommitted|Everyone else)$/.test(n) ? n : n.replace(/ (Jr|Sr|II|III)\.?$/, "").split(" ").pop();
const primVoters = i => primName(i) === "Uncommitted" ? "“Uncommitted” voters" : i >= PRIM.race.c.length ? "Everyone else’s voters" : primLast(primName(i)) + " voters";
const primActive = () => PRIM.race && (PRIM.x.some(v => v) || PRIM.y.some(v => v));
const primSt = f => SW.states[f];
const nominee = p => p === "D" ? Y.Ds : Y.Rs;
const other = p => p === "D" ? "R" : "D";
const primTitle = r => r.o === "President" ? `${YR} ${r.p === "R" ? "Republican" : "Democratic"} presidential primaries` : `${primSt(r.s).n} ${r.o === "Governor" ? "governor" : "Senate"}${r.sp ? " (special)" : ""}, ${r.p === "R" ? "Republican" : r.p === "D" ? "Democratic" : "all-party"} primary`;

// Primary votes for a county: its own count, with candidates its table leaves out filled at the state's rate; or null
function primRow(f) {
  const r = PRIM.race, c = r.cty[f], s = r.st[f.slice(0, 2)];
  if (f.length === 2) return s ? {v: s, est: false} : null;
  if (!s) return null;
  if (!c) return {v: s, est: true};
  if (!c.some(v => v == null)) return {v: c, est: false};
  const S = d3.sum(s), T = d3.sum(c, v => v || 0), v = c.map((q, i) => q == null ? Math.min(c[c.length - 1], T * s[i] / S) : q);
  v[v.length - 1] = Math.max(0, T - d3.sum(v.slice(0, -1)));
  return {v, est: false, part: true};
}
// Each candidate's voters as a share of their party's real November vote. est: the row is the whole state's, used for one county
function primShares(row, own0, est, st0) {
  const f = row.map(() => 0);
  for (const p of ["D", "R"]) {
    const ix = d3.range(row.length).filter(i => primSide(i) === p), sum = d3.sum(ix, i => row[i]);
    if (!sum) continue;
    const base = est ? st0[p] : own0[p], den = PRIM.reach === "all" ? sum : Math.max(base, sum);
    ix.forEach(i => { f[i] = den ? row[i] / den : 0; });
  }
  return f;
}
function primMove(r, f, own0) {   // r: {D, R, T} -> the same after the primary voters move
  const q = primActive() ? primRow(f) : null;
  if (!q) return r;
  const st = primSt(f.slice(0, 2)), sh = primShares(q.v, own0, q.est, st), d = {D: 0, R: 0};
  let T = 0;
  for (const p of ["D", "R"]) {
    let sw = 0, hm = 0;
    sh.forEach((s, i) => { if (primSide(i) === p) { sw += s * PRIM.x[i]; hm += s * PRIM.y[i]; } });
    const moved = Math.max(r[p] * sw, -r[other(p)]), home = r[p] * hm;
    d[p] -= moved + home; d[other(p)] += moved; T -= home;
  }
  const o = {...r, D: Math.max(0, r.D + d.D), R: Math.max(0, r.R + d.R), T: r.T + T};
  o.m = (o.R - o.D) / o.T; o.before = r.m; o.est = q.est;
  return o;
}
function primState(s) {   // a state's result object (stateOf) with the primary voters moved
  s.Tg = s.T; s.mBefore = s.m;
  if (!primActive()) return s;
  const o = primMove({D: s.D, R: s.R, T: s.T, m: s.m}, s.f, s.d);
  s.D = o.D; s.R = o.R; s.T = o.T; s.m = o.m; s.m2 = (s.R - s.D) / (s.R + s.D);
  return s;
}

/* ---------- controls ---------- */
const primPct = v => Math.round(Math.abs(v) * 1000) / 10 + "%";
function primSay(i) {
  const p = primSide(i), x = PRIM.x[i], y = PRIM.y[i], a = [];
  if (x > 0) a.push(`${primPct(x)} switch to ${nominee(other(p))}`); if (x < 0) a.push(`${primPct(x)} come back from ${nominee(other(p))}`);
  if (y > 0) a.push(`${primPct(y)} stay home`); if (y < 0) a.push(`${primPct(y)} more turn out`);
  return a.length ? a.join(", ") : "vote as they really did";
}
function primSetTab(t) {
  PRIM.tab = t;
  d3.selectAll("#ptabs button").classed("on", function () { return this.dataset.t === t; }).attr("aria-pressed", function () { return this.dataset.t === t; });
  d3.select("#groupsTab").property("hidden", t !== "groups"); d3.select("#primTab").property("hidden", t !== "primary");
  d3.select("#needCard").property("hidden", t !== "primary" || !PRIM.race);
  if (t === "primary") primLoad().then(() => { if (!PRIM.race) primPick("president-" + (YR === 2016 || YR === 2020 ? "D" : "R")); });
}
async function primLoad() {
  const y = YR;
  if (!PRIM.data[y]) PRIM.data[y] = (await d3.json(`data/swing_prim_${y}.json` + DV)).races;
  if (y !== YR) return;
  const sel = d3.select("#primRace").html(""), rs = PRIM.data[y];
  for (const o of ["President", "Governor", "Senate"]) {
    const l = rs.filter(r => r.o === o); if (!l.length) continue;
    if (o !== "President") l.sort((a, b) => primSt(a.s).n.localeCompare(primSt(b.s).n) || a.p.localeCompare(b.p));
    sel.append("optgroup").attr("label", o === "President" ? "President (every state)" : `${o} (one state)`).selectAll("option").data(l).join("option").attr("value", r => r.id).text(primTitle);
  }
  if (PRIM.race) sel.property("value", PRIM.race.id);
}
function primPick(id, x, y) {
  const r = PRIM.data[YR].find(q => q.id === id); if (!r) return;
  PRIM.race = r; const n = r.c.length + 1;
  PRIM.x = d3.range(n).map(i => x && x[i] || 0); PRIM.y = d3.range(n).map(i => y && y[i] || 0);
  PRIM.need = r.c.length > 1 && primSide(1) ? 1 : 0; PRIM.map = "impact"; PRIM.table = r.s ? "counties" : "states";
  d3.select("#primRace").property("value", id); d3.select("#needCard").property("hidden", PRIM.tab !== "primary");
  if (r.s && layer !== "primary") { primLayer("primary"); }
  primUI(); update();
}
function primLayer(l) { layer = l; d3.selectAll("#layer button").classed("on", function () { return this.dataset.l === l; }); CF = null; svg.selectAll("*").remove(); }
function primClear() { PRIM.x = PRIM.x.map(() => 0); PRIM.y = PRIM.y.map(() => 0); if (PRIM.race) primUI(); }
function primPresets() {
  const r = PRIM.race, ix = d3.range(1, r.c.length).filter(i => primSide(i)), a = [], b = ix[0];
  const lose = r.p === "T" ? [] : d3.range(1, r.c.length + 1);
  if (b != null) {
    a.push([`1 in 4 ${primVoters(b)} switch`, [[b, .25, 0]]], [`1 in 4 ${primVoters(b)} stay home`, [[b, 0, .25]]]);
  }
  if (lose.length > 1) a.push(["1 in 4 of every loser’s voters stay home", lose.map(i => [i, 0, .25])]);
  const s = r.c.findIndex(c => c[0] === "Bernie Sanders");
  if (YR === 2016 && s >= 0) a.unshift(["Sanders–Trump voters come back (12%)", [[s, -.12, 0]]]);
  return a;
}
function primUI() {
  const r = PRIM.race, tot = i => d3.sum(Object.values(r.st), v => v[i]), all = d3.sum(d3.range(r.c.length + 1), tot);
  const box = d3.select("#primCands").html("");
  d3.select("#primSrc").html(`${fmt(all)} votes counted here${r.s ? "" : ` in ${Object.keys(r.st).length} states`}. <a href="${r.url}" target="_blank" rel="noopener">See this primary ↗</a>`);
  const pb = d3.select("#primPre").html("");
  for (const [t, l] of primPresets()) pb.append("button").text(t).on("click", () => { primClear(); l.forEach(([i, x, y]) => { PRIM.x[i] = x; PRIM.y[i] = y; }); primUI(); update(); });
  pb.append("button").text("Clear").on("click", () => { primClear(); update(); });
  d3.range(r.c.length + 1).forEach(i => {
    const p = primSide(i), v = tot(i); if (!v || !p) return;
    const g = box.append("div").attr("class", "grp prim to" + other(p)), opp = nominee(other(p));
    g.html(`<div class="hd"><span>${primName(i)}${r.p === "T" ? ` <small>(${p})</small>` : ""}</span><span class="sh">${fmt(v)} votes · ${pct(v / all)}</span></div>
      <div class="lbl"><span>Switch to ${opp}</span><b id="px${i}"></b></div><input type="range" class="vote" id="pxr${i}" min="-30" max="100" step="1" aria-label="${primVoters(i)} who switch to ${opp}, percent. Below zero: come back from ${opp}">
      <div class="lbl"><span>Stay home</span><b id="py${i}"></b></div><input type="range" class="turn" id="pyr${i}" min="-30" max="100" step="1" aria-label="${primVoters(i)} who stay home, percent. Below zero: extra turnout">
      <div class="ex" id="ps${i}"></div>${primEvidence(i)}`);
    const show = () => { for (const [k, a] of [["x", PRIM.x], ["y", PRIM.y]]) { d3.select(`#p${k}${i}`).text((a[i] < 0 ? "−" : "") + primPct(a[i])); d3.select(`#p${k}r${i}`).property("value", a[i] * 100); } d3.select("#ps" + i).classed("chg", !!(PRIM.x[i] || PRIM.y[i])).text(primVoters(i) + ": " + primSay(i) + "."); };
    const set = (k, val) => { const a = PRIM[k], o = PRIM[k === "x" ? "y" : "x"]; a[i] = val; if (Math.max(0, a[i]) + Math.max(0, o[i]) > 1) o[i] = 1 - a[i]; show(); update(); };
    g.select(".vote").on("input", function () { set("x", this.value / 100); }); g.select(".turn").on("input", function () { set("y", this.value / 100); });
    show();
  });
  const ns = d3.select("#needCand").html(""); d3.range(r.c.length).filter(i => primSide(i) && tot(i)).forEach(i => ns.append("option").attr("value", i).text(primVoters(i)));
  ns.property("value", PRIM.need);
  const ms = d3.select("#primMap").html(`<option value="impact">Change from this scenario</option><option value="result">Result in this scenario</option>`);
  d3.range(r.c.length).filter(tot).forEach(i => ms.append("option").attr("value", i).text(`${primLast(primName(i))}’s primary share`)); ms.property("value", PRIM.map);
  d3.select("#needGeo").property("value", PRIM.table);
}
function primEvidence(i) {
  const e = PRIM.race.ev[i]; if (!e || e[1] == null) return "";
  const a = Math.abs(e[1]), w = a < .2 ? "little or no link" : a < .4 ? "a weak link" : a < .6 ? "a moderate link" : "a strong link", dir = e[1] > 0 ? "Republicans" : "Democrats";
  return `<div class="trd">Real ${YR}: ${a < .2 ? `${w} between this vote and the swing since ${YR - 4}` : `counties strong for ${primLast(primName(i))} swung toward ${dir} (${w})`} · r = ${e[1].toFixed(2)}, ${fmt(e[0])} counties</div>`;
}

/* ---------- what it would take ---------- */
function primNeed(S) {
  const card = d3.select("#needCard"); if (card.property("hidden") || !PRIM.race) return;
  const r = PRIM.race, i = PRIM.need, p = primSide(i), geo = PRIM.table, rows = [];
  const add = (f, n, D, R, est) => {
    const q = primRow(f); if (!q || !(D + R)) return;
    const own = p === "D" ? D : R, opp = p === "D" ? R : D, sh = primShares(q.v, {D, R}, q.est, primSt(f.slice(0, 2)))[i], v = sh * own;
    if (v < 1 || own <= opp) return;
    rows.push({f, n, v, lead: own - opp, sw: (own - opp) / 2 / v, hm: (own - opp) / v, est: q.est});
  };
  if (geo === "states") for (const [f, d] of Object.entries(SW.states)) add(f, d.n, d.D, d.R);
  else { const nm = {}; for (const f of primFeats()) nm[f.properties.i] = f.properties.n;
    for (const [f, c] of Object.entries(CR)) if (r.st[f.slice(0, 2)] && r.cty[f]) add(f, (nm[f] || f) + (r.s ? "" : ", " + primSt(f.slice(0, 2)).po), c.D0, c.R0); }
  rows.sort((a, b) => a.sw - b.sw);
  const can = rows.filter(a => a.sw <= 1), show = (can.length ? can : rows).slice(0, geo === "states" ? 51 : 40), opp = nominee(other(p));
  const pc = v => v > 1 ? "not enough" : v < .001 ? "under 0.1%" : pct(v);
  d3.select("#needSub").html(`How many ${primVoters(i)} would have had to leave ${nominee(p)} to flip each ${geo === "states" ? "state" : "county"} he or she really won? ${can.length ? `Switching could flip <b>${can.length}</b> of the ${rows.length} with usable counts.` : "Even all of them switching would not have flipped any."}${geo === "counties" && !rows.length ? " This primary has no county counts." : ""}`.replace("he or she", nominee(p)));
  d3.select("#needTable").html(`<thead><tr><th>${geo === "states" ? "State" : "County"}</th><th>${nominee(p)} lead</th><th>${PRIM.reach === "all" ? "Est. voters" : "Primary votes"}</th><th>Switch to ${opp}</th><th>Or stay home</th></tr></thead><tbody>` +
    show.map(a => `<tr><td>${a.n}</td><td>${fmt(Math.round(a.lead))}</td><td>${fmt(Math.round(a.v))}</td><td><b>${pc(a.sw)}</b></td><td>${pc(a.hm)}</td></tr>`).join("") + "</tbody>");
}

/* ---------- map ---------- */
let PRFE = {};
function primFeats() {
  if (!PRFE[YR]) { const cg = YR === 2024 || !CGEO[YR] ? GEO : CGEO[YR]; PRFE[YR] = topojson.feature(cg, cg.objects.counties || cg.objects.c).features.map(rewind); PRFE[YR].forEach(f => { f.properties.i = f.properties.i || f.properties.f; }); }
  return PRFE[YR];
}
const primShareCol = v => d3.interpolateLab("#f3f0f8", "#4b2a86")(Math.min(1, v));
function drawPrimary() {
  svg.selectAll("*").remove(); CF = null;
  const r = PRIM.race;
  if (!r) { d3.select("#splits").text("Loading primary results…"); return; }
  const mode = PRIM.map, ci = +mode, share = !isNaN(ci), one = r.s, F = primFeats().filter(f => !one || f.properties.i.slice(0, 2) === one);
  const val = {}, info = {};
  for (const f of F) {
    const id = f.properties.i, sf = id.slice(0, 2), q = primRow(id) , c = CR[id] || (LASTS && LASTS[sf] ? {...LASTS[sf], before: LASTS[sf].mBefore, state: true} : null);
    info[id] = {q, c};
    val[id] = share ? (q && d3.sum(q.v) ? q.v[ci] / d3.sum(q.v) : null) : !c ? null : mode === "result" ? c.m : q ? c.m - (c.before ?? c.m) : null;
  }
  const vs = Object.values(val).filter(v => v != null), mx = share ? Math.max(.1, Math.ceil(d3.max(vs) * 10) / 10) : Math.max(.02, Math.ceil((d3.quantile(vs.map(Math.abs).sort(d3.ascending), .98) || 0) * 50) / 50);
  const col = v => v == null ? "#d9d7d2" : share ? primShareCol(v / mx) : mode === "result" ? marginColor(v) : d3.interpolateRdBu(.5 - Math.max(-.5, Math.min(.5, v / mx / 2)));
  const flips = F.filter(f => { const c = info[f.properties.i].c; return c && !c.state && c.m0 != null && (c.m > 0) !== (c.m0 > 0); });
  svg.append("g").selectAll("path").data(F).join("path").attr("class", "cty").attr("d", path).attr("fill", f => col(val[f.properties.i]))
    .on("mousemove click", (e, f) => primTip(e, f, info[f.properties.i])).on("mouseleave", () => tip.style("display", "none"));
  svg.append("path").attr("class", "cmesh").attr("d", one ? path({type: "FeatureCollection", features: F}) : null);
  if (!one) svg.append("path").attr("class", "smesh").attr("d", path(topojson.mesh(GEO, GEO.objects.states, (a, b) => a !== b)));
  if (!share) svg.append("path").attr("class", "cflip").attr("d", flips.length ? path({type: "FeatureCollection", features: flips}) : null);
  if (one) { const [[a, b], [c, d]] = path.bounds({type: "FeatureCollection", features: F}), m = .05 * Math.max(c - a, d - b); svg.attr("viewBox", `${a - m} ${b - m} ${c - a + 2 * m} ${d - b + 2 * m}`).classed("zoom", true); }
  const own = F.filter(f => r.cty[f.properties.i]).length, est = F.filter(f => info[f.properties.i].q && info[f.properties.i].q.est).length, no = F.length - own - est, part = Object.keys(r.part || {}).length;
  d3.select("#splits").html(`${primTitle(r)}. ${own ? `${fmt(own)} counties use their own primary count.` : ""} ${est ? `<b>${fmt(est)} counties are estimates</b>: they have no usable count, so they take their state’s rate.` : ""} ${no ? `${fmt(no)} are gray: no usable primary result.` : ""} ${part ? `In ${part} states the county counts are from election night and hold 90–97% of the final vote.` : ""} ${!share && flips.length ? `Outlined: ${fmt(flips.length)} ${flips.length === 1 ? "county" : "counties"} that flipped from the real ${YR} result.` : ""}`);
  const L = (a, b, fn, t) => d3.select("#legend").html(`<span>${a}</span><span class="grad" style="background:linear-gradient(90deg,${fn})"></span><span>${b}</span><span>${t}</span>`);
  if (share) L("0%", pct(mx), d3.range(0, 1.01, .1).map(primShareCol).join(","), `${primLast(primName(ci))}’s share of the primary vote`);
  else if (mode === "result") d3.select("#legend").html(LEG);
  else L(`D +${+(mx * 100).toFixed(0)}`, `R +${+(mx * 100).toFixed(0)}`, d3.range(-1, 1.001, .1).map(t => d3.interpolateRdBu(.5 - t / 2)).join(","), primActive() ? "change in margin" : "change in margin (move a slider to start)");
}
function primTip(e, f, {q, c}) {
  const id = f.properties.i, st = primSt(id.slice(0, 2)), T = q ? d3.sum(q.v) : 0;
  tip.style("display", "block").html(`<div class="t">${f.properties.n}, ${st ? st.po : ""}</div>` + (q ? `<div style="color:#6b6f78">${q.est ? `Estimate: ${st.n}’s statewide primary` : `Primary: ${fmt(T)} votes`}</div>` + q.v.map((v, i) => [i, v]).filter(a => a[1] > 0).sort((a, b) => b[1] - a[1]).map(([i, v]) => `<div class="r"><span>${primName(i)}${PRIM.race.cty[id] && PRIM.race.cty[id][i] == null ? " (est.)" : ""}</span><b>${q.est ? "" : fmt(Math.round(v)) + " · "}${pct(v / T)}</b></div>`).join("") : "<div>No usable primary result</div>") +
    (c && !c.state ? `<div class="r" style="margin-top:5px;border-top:1px solid #e3e1dc;padding-top:4px"><span>November, this scenario</span><b>${mtxt(c.m)}</b></div><div class="r"><span>Real ${YR}</span><span>${mtxt(c.m0)}</span></div>` : ""))
    .style("left", Math.max(4, Math.min(innerWidth - 270, e.clientX + 14)) + "px").style("top", Math.max(4, Math.min(innerHeight - 240, e.clientY + 14)) + "px");
}
function primSummary() {
  if (!primActive()) return "";
  return `<div><b>${primTitle(PRIM.race)}</b> &middot; ${d3.range(PRIM.x.length).filter(i => PRIM.x[i] || PRIM.y[i]).map(i => `${primVoters(i)}: ${primSay(i)}`).join("; ")}</div>`;
}

/* ---------- links ---------- */
function primUrl() {
  const u = new URLSearchParams(location.search); ["primary", "move", "reach"].forEach(k => u.delete(k));
  if (PRIM.race && PRIM.tab === "primary") {
    u.set("primary", PRIM.race.id);
    if (primActive()) u.set("move", PRIM.x.map((v, i) => `${Math.round(v * 100)}_${Math.round(PRIM.y[i] * 100)}`).join("."));
    if (PRIM.reach === "all") u.set("reach", "all");
  }
  const s = u.toString(), t = location.pathname + (s ? "?" + s : "") + location.hash;
  if (t !== location.pathname + location.search + location.hash) history.replaceState(null, "", t);
}
let primTimer;
function primAfter(S) { primNeed(S); clearTimeout(primTimer); primTimer = setTimeout(primUrl, 300); }
async function primYear() {   // a new election year: the same tab, that year's races
  PRIM.race = null; PRIM.x = []; PRIM.y = []; d3.select("#needCard").property("hidden", true);
  const u = new URLSearchParams(location.search), id = u.get("primary"), first = !PRIM.booted;   // the link's settings belong to the year it opened with
  PRIM.booted = true;
  if (layer === "primary" && PRIM.tab !== "primary") primSetTab("primary");
  if (!id && PRIM.tab !== "primary") return;
  await primLoad();
  if (id && PRIM.data[YR].some(r => r.id === id)) {
    const cl = v => Math.max(-30, Math.min(100, +v || 0)) / 100, mv = (first && u.get("move") || "").split(".").map(s => s.split("_"));
    PRIM.reach = u.get("reach") === "all" ? "all" : "primary"; d3.select("#primReach").property("value", PRIM.reach);
    primPick(id, mv.map(a => cl(a[0])), mv.map(a => cl(a[1]))); primSetTab("primary"); update();
  } else primSetTab("primary");
}
function primInit() {
  d3.selectAll("#ptabs button").on("click", function () { primSetTab(this.dataset.t); update(); });
  d3.select("#primRace").on("change", function () { primPick(this.value); });
  d3.select("#primReach").on("change", function () { PRIM.reach = this.value; update(); });
  d3.select("#needCand").on("change", function () { PRIM.need = +this.value; update(); });
  d3.select("#needGeo").on("change", function () { PRIM.table = this.value; update(); });
  d3.select("#primMap").on("change", function () { PRIM.map = this.value; update(); });
}
