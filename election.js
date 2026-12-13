const ElectionLab = (() => {
  const modes = {
    allocation: "EVs only",
    voters: "2024 voters",
    economy: "New parties",
  };
  let mode = new URLSearchParams(location.search).get("mode");
  if (!Object.hasOwn(modes, mode)) mode = "voters";
  const knobs = {
    income: 100,
    education: 100,
    rural: 100,
    labor: 0,
    turnout: 0,
    shift: 0,
  };
  let group = 0;
  const sum = (a) => a.reduce((s, v) => s + v, 0);
  const pct = (x) => (100 * x).toFixed(1) + "%";
  const fmt = (x) => Math.round(x).toLocaleString("en-US");
  const parties = [
    "Industrial Labor",
    "Agrarian",
    "Commercial Liberal",
    "Conservative Federalist",
  ];
  const colors = ["#a33b53", "#287458", "#275da6", "#86550f"];
  function seats(v) {
    const quotas = v.map((x) => (435 * x) / sum(v)),
      s = quotas.map(Math.floor);
    const order = s
      .map((x, i) => i)
      .sort((i, j) => quotas[j] - s[j] - (quotas[i] - s[i]));
    for (const i of order.slice(0, 435 - sum(s))) s[i]++;
    return s;
  }
  function economic(r, profile, p, south) {
    const [pay, degree, city] = profile;
    const income = pay * (south.has(r.ab) ? 1 + p.industry / 100 : 1);
    const urban = Math.min(100, Math.max(0, city + p.urban));
    const x = (((income - 77719) / 20000) * knobs.income) / 100;
    const y = (((degree - 35) / 10) * knobs.education) / 100;
    const z = (((80 - urban) / 25) * knobs.rural) / 100;
    const scores = [
      29 - 7 * x - 4 * z + knobs.labor,
      16 + 10 * z,
      26 + 4 * x + 7 * y - 3 * z,
      29 + 3 * x - 7 * y - 3 * z,
    ].map((v) => Math.max(1, v));
    return {
      votes: scores.map((v) => (r.pop * 0.47 * v) / sum(scores)),
      inputs: ["$" + fmt(income), degree + "%", urban.toFixed(1) + "%"],
    };
  }
  function modern(r, base, d, adjust) {
    const cells = (g) => [g[0], g[0], g[1], g[7], sum(g.slice(2, 7))];
    const orig = cells(base.groups),
      now = cells(r.groups);
    const votes = [d.D, d.R, d.T - d.D - d.R];
    if (adjust)
      d.c.forEach((c, i) => {
        const scale = orig[i] ? now[i] / orig[i] : 1;
        const t = d.t[i],
          o = d.o[i],
          h = d.h[i];
        const turnout =
          i === group ? Math.min(1, Math.max(0, t + knobs.turnout / 100)) : t;
        const share =
          i === group ? Math.max(0, Math.min(1 - o, h + knobs.shift / 100)) : h;
        const before = [h, 1 - o - h, o];
        [share, 1 - o - share, o].forEach(
          (v, j) => (votes[j] += c * (scale * turnout * v - t * before[j])),
        );
      });
    return {
      votes: votes.map((v) => Math.max(0, v)),
      inputs: [pct(d.h[0]), pct(d.h[1])],
    };
  }
  return function (rows, census, sw, profiles, p, south, table, replay) {
    const box = document.getElementById("electionLab");
    const slider = (key, label, min = 0, max = 200) =>
      `<label>${label} <output>${knobs[key]}</output><input style="width:100%;accent-color:#10766d" type="range" data-weight="${key}" min="${min}" max="${max}" value="${knobs[key]}"></label>`;
    function draw() {
      const alt = mode === "economy";
      box.innerHTML = `<h3>How would the election change?</h3>
<div class="levels">${Object.entries(modes)
        .map(
          ([k, v]) =>
            `<button data-mode="${k}" aria-pressed="${mode === k}">${v}</button>`,
        )
        .join("")}</div>
<p>${alt ? "Four fictional parties compete on income, education and rural interests. Every state casts 47 ballots per 100 residents. Race and 2024 party preferences have no role in support." : mode === "voters" ? "Apply each state’s own 2024 turnout and vote estimates to the changed population. Compare with EVs only to isolate the effect of the electorate." : "Keep all 2024 ballots and change only representation."}</p>
${alt ? `<div class="levels">${slider("income", "Income %")}${slider("education", "Education %")}${slider("rural", "Rurality %")}</div>${slider("labor", "Labor bonus (score points)", -15, 15)}` : mode === "voters" ? `<label>Adjust one group across states <select id="bloc" style="max-width:100%">${sw.groups.map((g, i) => `<option value="${i}" ${i === group ? "selected" : ""}>${g.n}</option>`).join("")}</select></label><div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">${slider("turnout", "Turnout Δ (pp)", -20, 20)}${slider("shift", "Harris Δ (pp)", -20, 20)}</div>` : ""}
${mode === "allocation" ? "" : '<button id="resetPolitics">Reset election assumptions</button>'}
<div id="voteResults"></div>`;
      box.querySelectorAll("[data-mode]").forEach(
        (b) =>
          (b.onclick = () => {
            mode = b.dataset.mode;
            draw();
          }),
      );
      box.querySelectorAll("[data-weight]").forEach(
        (el) =>
          (el.oninput = () => {
            knobs[el.dataset.weight] = +el.value;
            el.previousElementSibling.value = el.value;
            update();
          }),
      );
      if (box.querySelector("#bloc"))
        box.querySelector("#bloc").onchange = (e) => {
          group = +e.target.value;
          update();
        };
      if (box.querySelector("#resetPolitics"))
        box.querySelector("#resetPolitics").onclick = () => {
          if (alt)
            Object.assign(knobs, {
              income: 100,
              education: 100,
              rural: 100,
              labor: 0,
            });
          else knobs.turnout = knobs.shift = 0;
          draw();
        };
      update();
    }
    function update() {
      const alt = mode === "economy",
        names = alt ? parties : ["Harris", "Trump", "Others"],
        ev = names.map(() => 0);
      const results = rows
        .map((r) => {
          const [id, d] = Object.entries(sw.states).find(
            ([, v]) => v.po === r.ab,
          );
          const { votes, inputs } = alt
            ? economic(r, profiles[r.ab], p, south)
            : modern(
                r,
                census.find((a) => a.ab === r.ab),
                d,
                mode === "voters",
              );
          const order = names
            .map((_, i) => i)
            .filter((i) => alt || i < 2)
            .sort((a, b) => votes[b] - votes[a]);
          const w = order[0],
            margin = (votes[w] - votes[order[1]]) / sum(votes);
          const districts =
            !alt && r.ev === r.votes
              ? sw.districts.filter((a) => a[0] === id)
              : [];
          ev[w] += r.votes - districts.length;
          for (const [, , h, t] of districts)
            ev[
              h / (h + t) +
                votes[0] / (votes[0] + votes[1]) -
                d.D / (d.D + d.R) >
              0.5
                ? 0
                : 1
            ]++;
          return {
            r,
            votes,
            inputs,
            w,
            margin,
            flip: !alt && r.winner !== (w ? "R" : "D"),
          };
        })
        .sort((a, b) => a.margin - b.margin);
      const total = names.map((_, i) => sum(results.map((a) => a.votes[i])));
      const house = seats(total),
        winner = ev.findIndex((v) => v >= 270);
      const flips = results.filter((v) => v.flip).map((a) => a.r.ab);
      const row = (a) => [
        a.r.name + (a.flip ? " ↺" : ""),
        a.r.votes,
        names[a.w],
        pct(a.margin),
        ...a.votes.map((v) => pct(v / sum(a.votes))),
        ...a.inputs,
      ];
      const headers = [
        "State",
        "EV",
        "Leader",
        "Lead",
        ...names,
        ...(alt
          ? ["Income proxy", "BA+", "Urban"]
          : ["White no BA · Harris 2024", "White BA+ · Harris 2024"]),
      ];
      const pair = ["AL", "VT"].map((ab) => results.find((a) => a.r.ab === ab));
      const alliances = [];
      if (alt)
        house.forEach((x, i) =>
          house.forEach((y, j) => {
            if (j > i && x + y >= 218 && Math.max(x, y) < 218)
              alliances.push(
                names[i] + " + " + names[j] + " (" + (x + y) + ")",
              );
          }),
        );
      box.querySelector("#voteResults").innerHTML = `
<p><b>${winner < 0 ? "No electoral majority · House decision required" : names[winner] + " wins with " + ev[winner] + " EV"}</b> · 270 needed</p>
<div style="display:flex;height:10px;border-radius:6px;overflow:hidden">${ev.map((v, i) => `<div style="flex:${v};background:${alt ? colors[i] : ["#275da6", "#bb4239"][i]}"></div>`).join("")}</div>
${table(
  ["Candidate / party", "EV", "Votes", "Share", ...(alt ? ["PR seats"] : [])],
  names.map((n, i) => [
    `<span style="color:${alt ? colors[i] : ["#275da6", "#bb4239", "#666"][i]}">●</span> ${n}`,
    ev[i],
    fmt(total[i]),
    pct(total[i] / sum(total)),
    ...(alt ? [house[i]] : []),
  ]),
)}
<p>${alt ? "Separate proportional House experiment · 218 seats for control. " + (alliances.join(" · ") || "A single party has a majority.") : "Actual 2024 · Harris 226 / Trump 312. EVs only · Harris " + replay.D + " / Trump " + replay.R + ". Statewide flips · " + (flips.join(", ") || "none")}</p>
<h3>Alabama and Vermont</h3>
${table(
  [
    "State",
    ...(alt
      ? ["Income proxy", "BA+", "Urban"]
      : ["White, no BA", "White, BA+"]),
    "Leader",
    "Lead",
  ],
  pair.map((a) => [a.r.name, ...a.inputs, names[a.w], pct(a.margin)]),
)}
<small>${alt ? "State averages. Compare rural Vermont’s higher degree share with Alabama’s lower median income at baseline." : "White columns show baseline modeled Harris shares within each group. These are estimates, not individual ballots."}</small>
<details><summary>All states and DC · closest first</summary>${table(headers, results.map(row))}</details>
<details><summary>Assumptions and sources</summary>
${
  alt
    ? `<p>Inspired by Nordic agrarian and labor parties and <a href="https://doi.org/10.1093/qje/qjab036">research across 21 Western democracies</a>. All weights are invented for exploration. State averages cannot describe individual choices. Religion, unions, historical institutions and feedback into education are omitted. Ending slavery alone would not guarantee equal political participation.</p>
<p>Inputs are <a href="https://en.wikipedia.org/wiki/List_of_U.S._states_and_territories_by_income">2023 household median income</a>, <a href="https://en.wikipedia.org/wiki/List_of_U.S._states_and_territories_by_educational_attainment">2021 ACS degrees at age 25+</a> and <a href="https://en.wikipedia.org/wiki/Urbanization_in_the_United_States">2020 urban shares</a>. Southern output changes scale Southern incomes one for one as a proxy. The urban shift applies equally to each state.</p>
<p>X = income above $77,719 in $20,000 units, Y = BA+ above 35% in 10-point units, Z = urban share below 80% in 25-point units. Sliders multiply these factors. Scores in party order are 29 − 7X − 4Z + bonus, 16 + 10Z, 26 + 4X + 7Y − 3Z and 29 + 3X − 7Y − 3Z. Floor each at one and normalize. State plurality takes all EVs. National PR uses largest remainders for 435 seats. It cannot resolve a presidential tie by state delegation.</p>`
    : `<p>EVs only keeps recorded totals. Voter mode adds changes to 2024 returns using Swingometer’s five state groups. Citizen counts scale with each group’s population relative to 2020. Both White education groups scale together. Hispanic residents form one group and remaining non-Hispanic categories outside White and Black are pooled. Eligibility and education mix stay fixed. Adjustments are percentage points, with other votes held at their group share. Only Harris and Trump compete for electors.</p><p>Maine and Nebraska apply the statewide two-party shift to each district if seat counts hold. Otherwise statewide plurality takes all. The Swingometer link below transfers EVs only.</p>`
}
<p>Exact ties favor the first listed statewide option and Trump in districts. These scenarios illustrate assumptions, not forecasts.</p></details>`;
    }
    draw();
  };
})();
