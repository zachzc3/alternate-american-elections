// Six-Party America: 2024 votes split by the primary candidates each place liked. Data: scripts/build_six_party.py
const P = [
  {id: "PRG", n: "Progressive", c: "#1d8f5c", who: "Sanders voters"}, {id: "LAB", n: "Labor", c: "#2166ac", who: "Clinton and Biden voters"},
  {id: "CTR", n: "Centrist", c: "#d4a017", who: "Buttigieg, Klobuchar, Bloomberg and Kasich voters"}, {id: "REF", n: "Reform Conservative", c: "#d96b1f", who: "Rubio and Bush voters"},
  {id: "CHR", n: "Christian Conservative", c: "#7b4ea3", who: "Cruz and Carson voters"}, {id: "AMF", n: "America First", c: "#b3201c", who: "Trump voters"}];
const $ = s => document.querySelector(s), fmt = d3.format(","), pc = v => Math.round(v * 100) + "%", pc1 = v => (v * 100).toFixed(1) + "%";
let D, FE = {}, MESH, geo = "s", view = "win", pull = 0, pick = null, C = {}, S = {}, NAT;
const svg = d3.select("#map"), path = d3.geoPath(d3.geoAlbersUsa().scale(1300).translate([487.5, 305]));
const HOME = {TX: "Cruz’s", FL: "Rubio’s", OH: "Kasich’s", VT: "Sanders’s"};

function split([d, r, s, m, t, c, f, k]) {
  s /= 1e3; m /= 1e3; const sum = t + c + f + k, q = 1 - pull / 100; [t, c, f, k] = [t, c, f, k].map(v => v / sum);
  return [d * s, d * (1 - s) * (1 - m), d * (1 - s) * m + r * k * q, r * f * q, r * c * q, r * (1 - (1 - t) * q)];
}
function mk(v) { const T = d3.sum(v), o = d3.range(6).sort((a, b) => v[b] - v[a]); return {v, T, sh: v.map(x => x / T), o, lead: (v[o[0]] - v[o[1]]) / T}; }
function run() {
  const st = {}; NAT = Array(6).fill(0); C = {};
  for (const [f, r] of Object.entries(D.cty)) { const v = split(r), k = f.slice(0, 2); C[f] = mk(v); st[k] = st[k] || Array(6).fill(0); v.forEach((x, i) => { st[k][i] += x; NAT[i] += x; }); }
  S = {}; for (const k in st) S[k] = mk(st[k]);
}
const get = id => id.length === 2 ? S[id] : C[id], name = id => id.length === 2 ? D.states[id][0] : `${D.names[id]}, ${D.states[id.slice(0, 2)][1]}`;
const lean = r => { const [a, b, c] = r.o; return r.lead > .1 ? `a clear <b>${P[a].n}</b> place` : r.lead > .03 ? `leans <b>${P[a].n}</b>, with <b>${P[b].n}</b> second` : r.sh[a] - r.sh[c] < .03 ? `a toss-up between <b>${P[a].n}</b>, <b>${P[b].n}</b> and <b>${P[c].n}</b>` : `a toss-up between <b>${P[a].n}</b> and <b>${P[b].n}</b>`; };

function score() {
  const T = d3.sum(NAT), ev = Array(6).fill(0), n = Array(6).fill(0), cn = Array(6).fill(0);
  for (const k in S) { ev[S[k].o[0]] += D.states[k][2]; n[S[k].o[0]]++; } for (const k in C) cn[C[k].o[0]]++;
  $("#score").innerHTML = P.map((p, i) => `<div style="border-color:${p.c}"><b>${p.n}</b><strong>${pc1(NAT[i] / T)}</strong>${n[i]} ${n[i] === 1 ? "state" : "states"} · ${ev[i]} EV<br>${fmt(cn[i])} ${cn[i] === 1 ? "county" : "counties"}</div>`).join("");
  const b = d3.maxIndex(ev); $("#scoreNote").textContent = (ev[b] >= 270 ? `${P[b].n} would win the Electoral College with ${ev[b]}.` : `Nobody reaches 270 electoral votes, so the House would choose the president. ${P[b].n} is closest with ${ev[b]}.`) + " States go to whoever finishes first; Maine and Nebraska districts are not split.";
}
function draw() {
  const one = pick && geo === "c" ? pick.slice(0, 2) : null, F = FE[geo].filter(f => !one || f.id.slice(0, 2) === one), vi = view === "win" ? -1 : +view;
  const mx = vi < 0 ? 0 : d3.quantile(F.map(f => (get(f.id) || {sh: []}).sh[vi] || 0).sort(d3.ascending), .99) || .1;
  const col = f => { const r = get(f.id); if (!r) return "#d9d7d2"; return vi < 0 ? d3.interpolateLab("#fff", P[r.o[0]].c)(Math.max(.35, Math.min(1, .4 + r.lead * 2.4))) : d3.interpolateLab("#f4f5f8", P[vi].c)(Math.min(1, r.sh[vi] / mx)); };
  svg.html(""); let vb = "0 0 975 610";
  if (one) { const [[a, b], [c, d]] = path.bounds({type: "FeatureCollection", features: F}), m = .05 * Math.max(c - a, d - b); vb = `${a - m} ${b - m} ${c - a + 2 * m} ${d - b + 2 * m}`; }
  svg.attr("viewBox", vb).style("max-height", one ? "620px" : null);
  svg.append("g").selectAll("path").data(F).join("path").attr("class", "a").attr("d", path).attr("fill", col).attr("stroke", geo === "s" || one ? "#fff" : "none").attr("stroke-width", .8).attr("vector-effect", "non-scaling-stroke")
    .on("mousemove", tip).on("mouseleave", () => { $("#tip").style.display = "none"; }).on("click", (e, f) => { $("#tip").style.display = "none"; go(f.id); });
  if (geo === "c" && !one) svg.append("path").attr("class", "m").attr("d", path(MESH));
  const sel = pick && F.find(f => f.id === pick); if (sel) svg.append("path").attr("class", "pick").attr("vector-effect", "non-scaling-stroke").attr("d", path(sel));
  $("#back").hidden = !pick;
  $("#leg").innerHTML = vi < 0 ? P.map(p => `<span><span class="sw" style="background:${p.c}"></span>${p.n}</span>`).join("") + "<span>Darker = bigger lead</span>" : `<span><span class="sw" style="background:${P[vi].c}"></span>${P[vi].n}: darkest = ${pc(mx)} or more</span>`;
  const e = F.filter(f => D.cty[f.id] && (D.cty[f.id][8] || D.cty[f.id][9])).length;
  const n = F.filter(f => D.cty[f.id]).length;
  $("#mapNote").textContent = geo === "c" ? `${fmt(n - e)} of these ${fmt(n)} counties use their own 2016 primary counts for both parties. In ${fmt(e)}, at least one party’s split is an estimate. Tap a county to see which.` : "Tap a state to see its breakdown, then its counties.";
  document.querySelectorAll("[data-g]").forEach(b => { b.classList.toggle("on", b.dataset.g === geo); b.setAttribute("aria-pressed", b.dataset.g === geo); });
  document.querySelectorAll("[data-p]").forEach(b => { b.classList.toggle("on", +b.dataset.p === pull); b.setAttribute("aria-pressed", +b.dataset.p === pull); });
  $("#pull").value = pull; $("#pullL").textContent = `${pull}% of other 2016 Republicans’ voters move to America First`;
}
function tip(e, f) {
  if (e.sourceEvent && e.sourceEvent.pointerType === "touch") return;
  const r = get(f.id), t = $("#tip"); if (!r) return;
  t.innerHTML = `<b>${name(f.id)}</b>` + r.o.map(i => `<div style="display:flex;justify-content:space-between"><span><span class="sw" style="background:${P[i].c}"></span>${P[i].n}</span><b>${pc(r.sh[i])}</b></div>`).join("");
  t.style.display = "block"; t.style.left = Math.max(4, Math.min(innerWidth - 236, e.clientX + 14)) + "px"; t.style.top = Math.max(4, Math.min(innerHeight - 170, e.clientY + 14)) + "px";
}
function place() {
  const el = $("#place"), bars = r => r.o.map(i => `<div class="bar"><span>${P[i].n}</span><b>${pc1(r.sh[i])}</b><i><span style="width:${r.sh[i] / r.sh[r.o[0]] * 100}%;background:${P[i].c}"></span></i></div>`).join("");
  if (!pick) {
    const top = i => Object.keys(S).sort((a, b) => S[b].sh[i] - S[a].sh[i]).slice(0, 4).map(k => `<button class="lk" data-id="${k}">${D.states[k][0]}</button> ${pc(S[k].sh[i])}`).join(", ");
    el.innerHTML = `<h2>Each party’s strongest states</h2>` + P.map((p, i) => `<h3><span class="sw" style="background:${p.c}"></span>${p.n}</h3><div class="note" style="margin:0">${p.who}</div><div>${top(i)}</div>`).join("");
  } else {
    const st = pick.length === 2, r = get(pick), k = pick.slice(0, 2), po = D.states[k][1];
    const all = Object.keys(st ? S : C).filter(q => q !== pick && (st || C[q].T > 5000)).map(q => [q, d3.sum(P, (_, i) => Math.abs(get(q).sh[i] - r.sh[i]))]).sort((a, b) => a[1] - b[1]).slice(0, 4);
    let ev = "";
    if (st) {
      const cs = Object.keys(C).filter(f => f.slice(0, 2) === k), n = d3.rollups(cs, v => v.length, f => C[f].o[0]).sort((a, b) => b[1] - a[1]), real = j => cs.filter(f => !D.cty[f][j]).length, ma = j => cs.some(f => D.cty[f][j] === 1);
      const src = j => real(j) ? `<span class="tag">${real(j)} of ${cs.length} counties counted</span>` : ma(j) ? `<span class="tag est">counties estimated, matched to the statewide primary</span>` : `<span class="tag est">estimate only</span>`;
      ev = `<h3>${po === "AK" ? "House districts" : "Counties"} won</h3><div>${n.map(([i, c]) => `<span class="sw" style="background:${P[i].c}"></span>${P[i].n} ${c}`).join(" · ")}</div><div class="tools" style="margin-top:8px"><button id="see">${geo === "c" ? "Show all states" : "See its counties"}</button></div>
        <h3>What this is based on</h3><div>Democratic split: ${src(8)}</div><div style="margin-top:4px">Republican split: ${src(9)}</div>`;
    } else {
      const [d, R, s, m, t, c, f, K, a, b, h] = D.cty[pick], sum = t + c + f + K, w = x => pc(x / sum), tag = x => x ? `<span class="tag est">${x === 1 ? "estimate, matched to the statewide primary" : "estimate"}</span>` : `<span class="tag">real count</span>`;
      ev = `<h3>Who was popular here</h3><div><b>2016 Democratic</b> ${tag(a)}<br>Sanders ${pc(s / 1e3)}, Clinton ${pc(1 - s / 1e3)}</div><div style="margin-top:6px"><b>2016 Republican</b> ${tag(b).replace("real count", "real count, top three")}<br>Trump ${w(t)}, Cruz/Carson ${w(c)}, Rubio/Bush ${w(f)}, Kasich ${w(K)}</div><div style="margin-top:6px"><b>2020 moderate lane</b> <span class="tag est">estimate</span><br>${pc(m / 1e3)} of the vote that didn’t go to Sanders or Warren went to Buttigieg, Klobuchar or Bloomberg over Biden</div>${h == null ? "" : `<div style="margin-top:6px"><b>2024 Republican</b> <span class="tag">real count</span><br>Haley ${pc(h / 1e3)} (shown for comparison, not used)</div>`}
        <h3>Real 2024 vote used</h3><div>Harris ${fmt(d)}, Trump ${fmt(R)}</div><div class="tools" style="margin-top:8px"><button data-id="${k}">All of ${D.states[k][0]}</button></div>`;
    }
    el.innerHTML = `<h2>${name(pick)}</h2><p class="kind">${(t => t[0].toUpperCase() + t.slice(1))(lean(r).replace("place", st ? "state" : "county"))}.</p>${bars(r)}${HOME[po] ? `<div class="note">${HOME[po]} home state, which lifts ${po === "TX" ? "Christian Conservative" : po === "FL" ? "Reform Conservative" : po === "OH" ? "Centrist" : "Progressive"} here.</div>` : ""}${ev}
      <h3>Votes most like</h3><div>${all.map(([q]) => `<button class="lk" data-id="${q}">${name(q)}</button>`).join(" · ")}</div>`;
    const see = $("#see"); if (see) see.onclick = () => { if (geo === "c") { geo = "s"; } else geo = "c"; draw(); place(); url(); };
  }
  el.querySelectorAll("[data-id]").forEach(b => { b.onclick = () => go(b.dataset.id); });
}
function table() {
  $("#tab").innerHTML = `<thead><tr><th>State</th><th>First place</th>${P.map(p => `<th title="${p.n}" style="color:${p.c}">${p.id}</th>`).join("")}</tr></thead><tbody>` + Object.keys(S).sort((a, b) => D.states[a][0].localeCompare(D.states[b][0])).map(k => `<tr><td><button class="lk" data-id="${k}">${D.states[k][0]}</button></td><td>${P[S[k].o[0]].n}</td>${S[k].sh.map((v, i) => `<td>${S[k].o[0] === i ? `<b>${pc(v)}</b>` : pc(v)}</td>`).join("")}</tr>`).join("") + "</tbody>";
  document.querySelectorAll("#tab [data-id]").forEach(b => { b.onclick = () => { go(b.dataset.id); $("#place").scrollIntoView({block: "nearest"}); }; });
}
function about() {
  const k = D.check, r = k.rep, d = k.dem, n = Object.values(D.cty), rr = n.filter(x => !x[9]).length, rd = n.filter(x => !x[8]).length;
  $("#about").innerHTML = `<p><b>The split.</b> Harris’s 2024 voters are divided by Sanders vs. Clinton in 2016. Clinton’s part is then divided between Labor and Centrist by how the 2020 vote split between Biden and the other moderates. Trump’s 2024 voters are divided by the 2016 Republican primary. Which candidate stands for which party is my judgment call.</p>
  <p><b>Real counts.</b> ${fmt(rr)} counties use their own 2016 Republican count and ${fmt(rd)} their own Democratic count. Republican counts are used only where the state voted by March 15, 2016, while at least four candidates were still running. The county file gives the top three candidates; anyone below that is estimated so each state’s counties add up to its real statewide totals. Rand Paul’s and Jim Gilmore’s voters are left out of the split. Democratic caucuses are left out because few people voted in them.</p>
  <p><b>Estimates.</b> The rest are estimated from similar counties, using race and education, religion, size, region and past votes. To test that, I hid one state at a time. The typical county miss was ${d.mae[0]} points for Sanders, ${r.mae[0]} for Trump, ${r.mae[1]} for Cruz/Carson, ${r.mae[2]} for Rubio/Bush and ${r.mae[3]} for Kasich. For Cruz/Carson that is a bit worse than simply using the national average (${r.flat[1]}), so treat estimated Christian Conservative numbers as rough. The 2020 moderate lane rests on only ${k.mod.states} state results and misses by about ${k.mod.mae} points, so the line between Labor and Centrist is the weakest part.</p>
  <p><b>An outside check.</b> Haley’s 2024 vote was not used. Within states, counties where Rubio, Bush and Kasich did well in 2016 are strongly the ones where she did well in 2024: r = ${k.haley_real[0].toFixed(2)} in ${fmt(k.haley_real[1])} counties with real counts, and ${k.haley_est[0].toFixed(2)} in ${fmt(k.haley_est[1])} estimated ones.</p>
  <p><b>What it can’t show.</b> Primary voters are more engaged than November voters. A real six-party system would change who runs, who votes and how people vote tactically. Third-party votes are left out. Some 2016 Sanders voters in places like West Virginia were voting against Clinton, which can overstate Progressives there. The <a href="simulator.html?timeline=2024">party simulator</a> has an older six-party version based on demographics and polls, so its numbers differ.</p>
  <p><b>Sources.</b> 2024 results and primary counts from the <a href="https://zachzc3.github.io/politics/primaries.html">Real Politics Atlas</a> (2016 counties: CNN/AP, collected by Ben Hamner, and Wikipedia; 2020 state results: Wikipedia; 2024 primary: Wikipedia and state election offices). County religion: 2020 U.S. Religion Census, from the Association of Religion Data Archives.</p>`;
}
function url() { const u = new URLSearchParams(); if (geo === "c") u.set("map", "counties"); if (view !== "win") u.set("view", P[+view].id); if (pull) u.set("pull", pull); const s = u.toString(); history.replaceState(null, "", location.pathname + (s ? "?" + s : "") + (pick ? "#" + (pick.length === 2 ? D.states[pick][1] : pick) : "")); }
function go(id) { pick = id; if (id && id.length === 5) geo = "c"; draw(); place(); url(); }
function fromHash() { const h = decodeURIComponent(location.hash.slice(1)); return D.cty[h] ? h : Object.keys(D.states).find(k => D.states[k][1] === h.toUpperCase()) || null; }
function all() { run(); score(); draw(); place(); table(); url(); }
// d3 wants rings wound the other way from this file
const area = r => d3.sum(d3.pairs(r), ([a, b]) => a[0] * b[1] - b[0] * a[1]);
const wind = f => { const g = f.geometry; if (g) (g.type === "Polygon" ? [g.coordinates] : g.coordinates).forEach(p => p.forEach((r, i) => { if (i ? area(r) < 0 : area(r) > 0) r.reverse(); })); f.id = f.properties.i; return f; };
Promise.all([d3.json("data/six_party.json?v=20261222b"), d3.json("data/geo.json")]).then(([d, g]) => {
  D = d; FE = {s: topojson.feature(g, g.objects.states).features.map(wind), c: topojson.feature(g, g.objects.counties).features.map(wind)}; MESH = topojson.mesh(g, g.objects.states, (a, b) => a !== b);
  const q = new URLSearchParams(location.search); geo = q.get("map") === "counties" ? "c" : "s"; pull = Math.max(0, Math.min(75, +q.get("pull") || 0)); const v = P.findIndex(p => p.id === q.get("view")); if (v >= 0) view = String(v);
  $("#view").innerHTML = `<option value="win">Who finishes first</option>` + P.map((p, i) => `<option value="${i}">${p.n} strength</option>`).join(""); $("#view").value = view;
  pick = fromHash(); if (pick && pick.length === 5) geo = "c";
  document.querySelectorAll("[data-g]").forEach(b => { b.onclick = () => { geo = b.dataset.g; if (geo === "s" && pick && pick.length === 5) pick = pick.slice(0, 2); draw(); place(); url(); }; });
  document.querySelectorAll("[data-p]").forEach(b => { b.onclick = () => { pull = +b.dataset.p; all(); }; });
  $("#view").onchange = e => { view = e.target.value; draw(); url(); }; $("#pull").oninput = e => { pull = +e.target.value; all(); }; $("#back").onclick = () => go(null);
  addEventListener("hashchange", () => { const h = fromHash(); if (h !== pick) go(h); });
  all(); about();
}).catch(e => { $("#scoreNote").textContent = "The data didn’t load. Refresh to try again."; console.error(e); });
