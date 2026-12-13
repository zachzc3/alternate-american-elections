(() => {
  const dialog = $("mix"),
    { paths, find } = Forks;
  // Census totals, election year, approximate Ontario + Quebec residents,
  // and examples of cities prominent at each checkpoint.
  const eras = {
    1800: [
      5308483,
      1800,
      290000,
      "New York:NY|Philadelphia:PA|Baltimore:MD|Boston:MA",
      "Established Protestant churches and growing revival movements",
    ],
    1850: [
      23191876,
      1848,
      1842000,
      "New York:NY|Baltimore:MD|Boston:MA|New Orleans:LA",
      "Revival churches and expanding urban Catholic parishes",
    ],
    1900: [
      76212168,
      1900,
      3831000,
      "New York:NY|Chicago:IL|Philadelphia:PA|San Francisco:CA",
      "Immigrant congregations and independent Black churches",
    ],
    1950: [
      151325798,
      1948,
      8652000,
      "New York:NY|Chicago:IL|Detroit:MI|Los Angeles:CA",
      "Postwar suburban congregations and urban religious institutions",
    ],
    2000: [
      281421906,
      2000,
      18648000,
      "New York:NY|Chicago:IL|Houston:TX|Los Angeles:CA",
      "More diverse faith communities and rising nonaffiliation",
    ],
    2024: [
      331449281,
      2024,
      22725000,
      "New York:NY|Los Angeles:CA|Houston:TX|Phoenix:AZ|Chicago:IL",
      "Growing religious nonaffiliation alongside regional religious differences",
    ],
  };
  const selected = new Set(),
    exclusive = [
      ["limited", "equal", "backlash", "exclusion"],
      ["pacific-quota", "realignment"],
      ["pacific-quota", "no-johnson-reed"],
      ["parliament", "no-term-limit"],
    ];
  const dependencies = { boom: ["equal", "japan", "barred"] };
  function choose(id, on) {
    const path = find(id);
    if (!path) return;
    if (on) {
      for (const set of exclusive)
        if (set.includes(id))
          for (const other of set) if (other !== id) choose(other, false);
      for (const parent of dependencies[id] || [path.anchor])
        if (find(parent)) choose(parent, true);
      selected.add(id);
    } else if (selected.delete(id)) {
      for (const p of paths)
        if ((dependencies[p.id] || [p.anchor]).includes(id))
          choose(p.id, false);
    }
  }
  const sum = (a) => a.reduce((x, y) => x + y, 0),
    fmt = (n) => Math.round(n).toLocaleString("en-US"),
    signed = (x) => (x > 0 ? "+" : "") + x.toFixed(1) + "%",
    mill = (n) => (n / 1e6).toFixed(2) + "M";
  let year = 2024,
    intensity = 1,
    pressure = 1,
    records,
    pops,
    returns;
  function simulate(y, list) {
    const [base, ey, canada] = eras[y],
      data = records[ey],
      pop = pops[Math.min(y, 2020)];
    const active = list.filter((p) => p.year <= y),
      has = (id) => active.some((p) => p.id === id);
    const reach = (p) =>
      intensity *
      Math.min(1, (y - p.year) / 40) *
      (p.id === "exclusion" && has("page") ? 1.5 : 1);
    const house0 = sum(data.st.map((s) => s[4]));
    const totalFactor = active.reduce(
      (v, p) => v * (1 + (p.pop * reach(p)) / 100),
      1,
    );
    const industry = active.reduce(
      (v, p) => v * (1 + (p.output * reach(p)) / 100),
      1,
    );
    const source = Object.entries(pop).filter(
      ([k]) =>
        ![
          "United States",
          "Puerto Rico",
          "Guam",
          "Virgin Islands",
          "U.S. Virgin Islands",
          "American Samoa",
          "Northern Mariana Islands",
        ].includes(k),
    );
    const weights = source.map(([k, v]) => [
      k,
      k === "Oklahoma" && y === 1900 ? 790391 : v,
    ]);
    const weightTotal = sum(weights.map((a) => a[1]));
    const states = data.st
      .filter((a) => a[3])
      .map(([name, ab, , ev, h, w, , split]) => ({
        name,
        ab,
        ev,
        h,
        w,
        split,
      }));
    const people = weights.map(([name, v]) => {
      const ab =
        data.st.find((s) => s[0] === name)?.[1] ||
        { Utah: "UT", California: "CA" }[name];
      const pull = active.reduce(
        (v, p) =>
          v *
          (p.area.split(" ").includes(ab) ? 1 + (p.pull * reach(p)) / 100 : 1),
        1,
      );
      return { name, ab, raw: (v / weightTotal) * base, adjusted: v * pull };
    });
    const denom = sum(people.map((a) => a.adjusted));
    for (const a of people) a.size = (a.adjusted / denom) * base * totalFactor;
    if (has("deseret-free")) {
      const i = states.findIndex((r) => r.ab === "UT");
      if (i >= 0) states.splice(i, 1);
      const ut = people.find((a) => a.name === "Utah");
      if (ut) ut.size = 0;
    }
    if (has("canada-revolution"))
      for (const [ab, name, f] of [
        ["ON", "Ontario", 0.55],
        ["QC", "Quebec", 0.45],
      ]) {
        people.push({ name, ab, raw: 0, size: canada * f });
        states.push({ name, ab, ev: 0, h: 0, w: ab === "ON" ? 0 : 1 });
      }
    const population = sum(people.map((a) => a.size));
    for (const s of states) {
      const entry = people.find((a) => a.name === s.name);
      s.size = entry.size;
      s.raw = entry.raw;
    }
    const house = has("expand")
      ? Math.max(435, Math.round(population / 250000))
      : house0;
    const reapportion =
      house !== house0 ||
      has("canada-revolution") ||
      has("deseret-free") ||
      states.some(
        (r) => r.raw && Math.abs(r.size / r.raw - totalFactor) > 0.000001,
      );
    const seats = huntingtonHill(
      Object.fromEntries(
        states.filter((s) => s.ab !== "DC").map((s) => [s.ab, s.size]),
      ),
      house,
    );
    const parties = data.c.map((a) => ({
      name: a.n,
      color: a.col,
      party: a.p,
      total: 0,
      votes: 0,
      house: 0,
    }));
    for (const id of ["progressives", "farmers"])
      if (has(id))
        parties.push({
          name: find(id).topic,
          party: find(id).topic,
          color: id === "farmers" ? "#157962" : "#824aa2",
          total: 0,
          votes: 0,
          house: 0,
          id,
        });
    const chamber = has("parliament");
    for (const s of states) {
      if (reapportion && s.ab !== "DC") {
        s.h = seats[s.ab];
        s.ev = s.h + 2;
      }
      const actual = returns.find((r) => r.po === s.ab);
      let support = parties.map((a, i) =>
        i === s.w ? 55 : i < 2 ? (s.w === 2 ? 22.5 : 45) : 0,
      );
      if (y === 2024 && actual)
        support = [
          (100 * actual.R) / (actual.R + actual.D),
          (100 * actual.D) / (actual.R + actual.D),
          ...parties.slice(2).map(() => 0),
        ];
      const shift = sum(
        active
          .filter((p) => !p.area || p.area.split(" ").includes(s.ab))
          .map((p) => p.swing * pressure),
      );
      const delta = Math.max(-support[1], Math.min(support[0], shift));
      support[0] -= delta;
      support[1] += delta;
      for (const [i, a] of parties.entries())
        if (a.id) {
          const share = find(a.id).area.split(" ").includes(s.ab) ? 38 : 12;
          support = support.map((v, j) =>
            i === j ? share : v * (1 - share / 100),
          );
        }
      s.lead = support.indexOf(Math.max(...support));
      support.forEach((v, i) => (parties[i].votes += (s.size * v) / 100));
      parties[s.lead].house += s.h;
      parties[s.lead].total += s.ev;
      if (s.lead === s.w && s.split && !reapportion && !chamber) {
        const splits = s.split.d
          ? s.split.d.map((a) => [a[2], a[1]])
          : Object.entries(s.split);
        for (const [i, v] of splits) {
          parties[i].total += v;
          parties[s.w].total -= v;
        }
      }
    }
    if (has("pr1912")) {
      const count = sum(parties.map((p) => p.votes));
      for (const p of parties) {
        p.quota = (p.votes / count) * house;
        p.house = Math.floor(p.quota);
      }
      const left = house - sum(parties.map((p) => p.house));
      for (const p of [...parties]
        .sort((a, b) => b.quota - b.house - (a.quota - a.house))
        .slice(0, left))
        p.house++;
    }
    if (chamber) for (const p of parties) p.total = p.house;
    return {
      active,
      states,
      people,
      parties,
      house,
      population,
      output: (population / base) * industry * 100,
      chamber,
      reach,
    };
  }
  const table = (headers, rows) =>
    '<div class="overflow"><table><tr>' +
    headers.map((h) => "<th>" + h + "</th>").join("") +
    "</tr>" +
    rows
      .map(
        (r) => "<tr>" + r.map((c) => "<td>" + c + "</td>").join("") + "</tr>",
      )
      .join("") +
    "</table></div>";
  function atlas(m, label) {
    const total = sum(m.parties.map((p) => p.total)),
      threshold = Math.floor(total / 2) + 1;
    const leader = m.parties.find((p) => p.total >= threshold);
    return `<div><h3>${label} · ${total} ${m.chamber ? "seats" : "EV"}</h3><small>${leader ? leader.name + " majority" : m.chamber ? "Coalition needed" : "No electoral majority"} · ${threshold} needed</small>
<svg viewBox="0 0 1020 593" role="img" aria-label="${label} election map">${Object.entries(
      STATE_PATHS,
    )
      .map(([ab, d]) => {
        const s = m.states.find((r) => r.ab === ab);
        return `<path d="${d}" stroke="white" fill="${s ? m.parties[s.lead].color : "#e4e9ee"}"><title>${s ? s.name + " · " + m.parties[s.lead].name + " · " + (m.chamber ? s.h + " seats" : s.ev + " EV") : ab + " · outside election"}</title></path>`;
      })
      .join("")}</svg>
${m.states
  .filter((s) => !STATE_PATHS[s.ab])
  .map(
    (s) =>
      `<b style="color:${m.parties[s.lead].color}">${s.ab} · ${m.chamber ? s.h : s.ev}</b> `,
  )
  .join("")}
${m.parties
  .filter((p) => p.total || p.house)
  .map(
    (p) =>
      `<div class="legendRow"><i style="background:${p.color}"></i>${p.name} <b>${p.total}</b></div>`,
  )
  .join("")}</div>`;
  }
  function render() {
    const list = paths
      .filter((p) => selected.has(p.id))
      .sort((a, b) => a.year - b.year);
    const m = simulate(year, list),
      o = simulate(year, []),
      [base, ey, , cities, religion] = eras[year];
    dialog
      .querySelectorAll("[data-fork]")
      .forEach((e) => (e.checked = selected.has(e.dataset.fork)));
    dialog
      .querySelectorAll("[data-year-mix]")
      .forEach((e) =>
        e.setAttribute("aria-pressed", +e.dataset.yearMix === year),
      );
    const active = m.active;
    // Approximate national foreign-born shares. Keep the geography constant for this comparison.
    const historical = {
      1850: 9.7,
      1900: 13.6,
      1950: 6.9,
      2000: 11.1,
      2024: 13.5,
    }[year];
    const migrationFactor = active
      .filter((p) => p.category === "Immigration")
      .reduce((v, p) => v * (1 + (p.pop * m.reach(p)) / 100), 1);
    const foreign =
      historical === undefined
        ? null
        : Math.max(
            0,
            (historical + 35 * (migrationFactor - 1)) / migrationFactor,
          );
    const regions = {
      Pacific: "CA OR WA HI AK",
      Northeast: "NY NJ MA PA CT NH ME VT RI",
      South: "AL AR FL GA LA MS NC SC TN TX VA",
      "Great Lakes": "OH MI IN IL WI",
    };
    const share = (model, area) =>
      (sum(
        model.people
          .filter((r) => area.split(" ").includes(r.ab))
          .map((r) => r.size),
      ) /
        model.population) *
      100;
    const regional = Object.entries(regions).map(([region, area]) => [
      region,
      ...[o, m].map((model) => share(model, area).toFixed(1) + "%"),
    ]);

    const affected = active.filter(
      (p) => p.topic && !["progressives", "farmers"].includes(p.id),
    );
    const stat = (label, v, note) =>
      `<div>${label}<b>${v}</b><small>${note}</small></div>`;
    $("mixResults").innerHTML = `
<div class="pills">${list.map((p) => `<button data-remove="${p.id}">${p.year} · ${p.title}${p.year > year ? " (later)" : ""} ×</button>`).join("") || "Original timeline · Select a path to begin."}</div>
<h2>${year} · ${active.length} active changes</h2>
<small>${year === 2024 ? "2020 Census baseline · " : ""}${ey} election · ${ey !== year ? "nearest preceding presidential contest · " : ""}Scenario assumptions are illustrative.</small>
<div class="stats">${stat("Population", mill(m.population), "OTL " + mill(base) + " · " + signed((m.population / base - 1) * 100))}${stat("Output index", m.output.toFixed(1), "OTL = 100")}${stat("House seats", m.house, "OTL " + o.house + " · " + (m.states.length - m.states.filter((s) => s.ab === "DC").length) * 2 + " senators")}</div>
<div class="atlas">${atlas(o, "OTL")}${atlas(m, "Your timeline")}</div>
<small>Modern outlines show statewide leaders. Gray areas did not vote in this comparison. Added Canadian provinces appear below the map.</small>
<h3>Party balance · House</h3>
${table(
  ["Party", "OTL proxy", "Scenario"],
  m.parties.map((p, i) => [
    p.party || p.name,
    o.parties[i]?.house || 0,
    p.house,
  ]),
)}
<details><summary>State populations and representation</summary>${table(
      ["Region", "OTL pop.", "Scenario", "House", "EV", "Leader"],
      m.states.map((s) => [
        s.name,
        fmt(s.raw),
        fmt(s.size),
        s.h,
        m.chamber ? "—" : s.ev,
        m.parties[s.lead].name,
      ]),
    )}</details>
<h3>Settlement and demographics</h3>
${table(["Population share", "OTL", "Scenario"], [...(foreign === null ? [] : [["Foreign-born · U.S. core", historical + "%", foreign.toFixed(1) + "%"]]), ...regional])}
<small>Selected regions use modern state groupings where the archive has state codes. ${foreign === null ? "Federal birthplace data begin in 1850." : "The nativity estimate assigns 35% of the immigration-driven difference to foreign-born residents and the remainder to descendants. It excludes border changes."}</small>
<p>Population pressure around major cities · change in host state versus OTL</p>
${table(
  ["City", "State", "Change"],
  cities.split("|").map((c) => {
    const [name, ab] = c.split(":"),
      s = m.states.find((s) => s.ab === ab);
    return [name, ab, s ? signed(100 * (s.size / s.raw - 1)) : "Outside"];
  }),
)}
<p>Largest population shifts by state or province</p>${table(
      ["Region", "Residents gained or lost"],
      m.states
        .slice()
        .sort((a, b) => Math.abs(b.size - b.raw) - Math.abs(a.size - a.raw))
        .slice(0, 4)
        .map((s) => [s.name, fmt(s.size - s.raw)]),
    )}
<h3>Religion and civic life</h3><p>OTL · ${religion}.</p>${affected.map((p) => `<p><b>${p.title}</b> · ${p.topic}</p>`).join("") || "<p>No additional religious change assumed.</p>"}
<h3>What changed?</h3>
${active.map((p) => `<details><summary>${p.year} · ${p.title}</summary><p>${p.story || get(p.id).story}</p>Population ${signed(p.pop * m.reach(p))} · regional weight ${signed(p.pull * m.reach(p))} ${p.area} · output per capita ${signed(p.output * m.reach(p))} · second ticket ${(p.swing * pressure).toFixed(1)} points<br><button data-visit="${p.id}">Find on tree</button></details>`).join("")}
<details><summary>Sources, assumptions and limits</summary>
<p>Approximate <a href="https://www.census.gov/topics/population/foreign-born.html">foreign-born shares</a> use Census benchmarks and a recent ACS reference for the final checkpoint. National totals come from <a href="https://www.census.gov/data/tables/time-series/dec/popchange-data-text.html">historical censuses</a>. Early counts exclude many Indigenous residents. State weights use the site’s apportionment series scaled to those totals, including historical undercounts and fractional counting of enslaved people. The 1900 Oklahoma weight combines both territories. Canada uses rounded Ontario and Quebec benchmarks with a fixed 55/45 split. Deseret removes Utah. City indicators describe states, not municipal populations.</p>
<p>Each change builds over 40 years. National and regional multipliers compound, then regional shares normalize before border changes. No Page Act amplifies the population effect of defeating exclusion by half. Output combines population with hypothetical productivity. Migration, cultural effects and electoral shifts are illustrative. This simplified comparison runs separately from the detailed population lab.</p>
<p>OTL reproduces the election archive. Alternate elections start with 2024 two-party returns or an assumed 55–45 lead for earlier winners (55–22.5–22.5 for third tickets). Ontario favors the first ticket and Quebec the second by assumption. Political pressure moves points toward the second ticket, with negative values reversing direction. New parties take 38% locally and 12% elsewhere, sequentially. Ties favor the earlier listed ticket. State winners keep historical splits until the winner or allocation changes. Reapportionment uses Huntington–Hill and two senators per state.</p>
<p>House control uses presidential state sweeps as a proxy. Proportional representation uses population-weighted support and largest remainders. Parliament uses House seats for government formation. Names identify historical tickets even in alternate institutions. No new candidates or historical turnout estimates are inferred.</p></details>`;
  }
  const presets = {
    pacific: ["page", "exclusion", "japan", "barred", "no-johnson-reed"],
    union: [
      "no-slavery",
      "canada-revolution",
      "exclusion",
      "no-johnson-reed",
      "protected-vote",
      "highways",
      "pr1912",
    ],
    industry: ["rust", "highways", "ac", "nafta", "farmers"],
    clear: [],
  };
  function reset(ids) {
    selected.clear();
    ids.forEach((id) => choose(id, true));
  }
  async function open(ids) {
    if (ids) {
      reset(ids);
      year = 2024;
    }
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    dialog.innerHTML =
      '<button id="mixClose">Close</button><p>Loading six elections…</p>';
    try {
      if (!records) {
        const years = Object.values(eras).map((a) => a[1]);
        const [counts, votes, ...elections] = await Promise.all(
          ["studio/pop", "results", ...years.map((y) => "studio/" + y)].map(
            (u) => fetch("data/" + u + ".json").then((r) => r.json()),
          ),
        );
        pops = counts;
        returns = Object.values(votes.states);
        records = Object.fromEntries(elections.map((d) => [d.y, d]));
      }
      dialog.innerHTML = `<header><strong>Combine timelines</strong><button id="linkMix">Copy link</button><button id="mixClose">Close</button></header>
<div class="panels"><div class="choices"><h3>Start with a scenario</h3>
<div class="years"><button data-preset="pacific">Pacific ports</button><button data-preset="union">Wider union</button><button data-preset="industry">Industrial belt</button><button data-preset="clear">Clear</button></div>
<small>Related choices add prerequisites. Selecting a competing path replaces the previous choice.</small>
${[...new Set(paths.map((p) => p.category))]
  .map(
    (c) =>
      `<details ${c === "Immigration" ? "open" : ""}><summary>${c}</summary>${paths
        .filter((p) => p.category === c)
        .map(
          (p) =>
            `<label title="${esc(p.story || get(p.id).story)}"><input type="checkbox" data-fork="${p.id}">${p.year} · ${p.title}</label>`,
        )
        .join("")}</details>`,
  )
  .join("")}
<h3>Test assumptions</h3>
<label>Economic and population effects <output>${Math.round(intensity * 100)}%</output></label><input aria-label="Economic and population effects" type="range" id="strength" min="0" max="200" value="${Math.round(intensity * 100)}">
<label>Political pressure <output>${Math.round(pressure * 100)}%</output></label><input aria-label="Political pressure" type="range" id="pressure" min="-200" max="200" value="${Math.round(pressure * 100)}"></div>
<article><small>COMPARE WITH THE ORIGINAL TIMELINE</small><div class="years">${Object.keys(
        eras,
      )
        .map((y) => `<button data-year-mix="${y}">${y}</button>`)
        .join("")}</div><div id="mixResults"></div></article></div>`;
      render();
    } catch (e) {
      console.error(e);
      dialog.innerHTML =
        '<button id="mixClose">Close</button><p>Unable to load comparisons. Reopen to retry.</p>';
    }
  }
  dialog.oninput = (e) => {
    const el = e.target;
    if (el.dataset.fork) choose(el.dataset.fork, el.checked);
    else if (el.type === "range") {
      if (el.id === "strength") intensity = el.value / 100;
      else pressure = el.value / 100;
      el.previousElementSibling.querySelector("output").value = el.value + "%";
    } else return;
    render();
  };
  dialog.onclick = async (e) => {
    const b = e.target,
      d = b.dataset;
    if (b.id === "mixClose") dialog.close();
    else if (d.visit) {
      dialog.close();
      select(get(d.visit), true);
    } else if (b.id === "linkMix") {
      const url = new URL(location.href);
      url.hash = "";
      url.search = new URLSearchParams({
        mix: [...selected].join(","),
        year,
        intensity,
        pressure,
      });
      try {
        await navigator.clipboard.writeText(url.href);
        b.textContent = "Copied";
        setTimeout(() => (b.textContent = "Copy link"), 1600);
      } catch {
        prompt("Copy scenario link", url.href);
      }
    } else if (d.yearMix || d.remove || d.preset) {
      if (d.yearMix) year = +d.yearMix;
      if (d.remove) choose(d.remove, false);
      if (d.preset) reset(presets[d.preset]);
      render();
    }
  };
  $("combine").onclick = () => open();
  document.addEventListener("click", (e) => {
    if (e.target.dataset.mix) open([e.target.dataset.mix]);
  });
  const query = new URLSearchParams(location.search);
  if (query.has("mix")) {
    if (eras[+query.get("year")]) year = +query.get("year");
    const read = (k, min) =>
      query.has(k) && Number(query.get(k)) >= min && Number(query.get(k)) <= 2
        ? Number(query.get(k))
        : 1;
    intensity = read("intensity", 0);
    pressure = read("pressure", -2);
    open(query.get("mix").split(","));
  } else reset(presets.pacific);
})();
