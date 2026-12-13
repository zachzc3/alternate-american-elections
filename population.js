// Census benchmarks. Enslaved counts use historical classifications.
// OTL totals are resident counts, not apportionment populations.
const PopulationLab = (() => {
  const checkpoints = [
    [1790, 3929214, 697681],
    [1800, 5308483, 893602],
    [1810, 7239881, 1191362],
    [1820, 9638453, 1538022],
    [1830, 12866020, 2009043],
    [1840, 17069453, 2487355],
    [1850, 23191876, 3204313],
    [1860, 31443321, 3953760],
    [1870, 38558371],
    [1880, 50189209],
    [1890, 62979766],
    [1900, 76212168],
    [1910, 92228496],
    [1920, 106021537],
    [1930, 123202624],
    [1940, 132164569],
    [1950, 151325798],
    [1960, 179323175],
    [1970, 203211926],
    [1980, 226545805],
    [1990, 248709873],
    [2000, 281421906],
    [2010, 308745538],
    [2020, 331449281],
  ];
  const labels = [
    "White",
    "Black",
    "American Indian / Alaska Native",
    "Asian",
    "Native Hawaiian / Pacific Islander",
    "Some other race",
    "Two or more races",
    "Hispanic or Latino",
  ];
  const south = new Set("AL AR FL GA LA MS NC SC TN TX VA".split(" "));
  const sum = (a) => a.reduce((s, x) => s + x, 0);
  const fmt = (x) => Math.round(x).toLocaleString("en-US");
  const mil = (x) => (x / 1e6).toFixed(2) + "M";
  const percent = (x) => (100 * x).toFixed(1) + "%";
  const signed = (x) => (x > 0 ? "+" : "") + fmt(x);
  const lab = $("populationLab");
  let census, land, scenario, params, swing, stateEconomics;
  const fields = {
    free: ["Voluntary Black migration & descendants", 5, 100, 5, "%"],
    labor: ["Additional labor migration & descendants", 0, 150, 5, "%"],
    european: ["European share of additional settlement", 0, 100, 5, "%"],
    migration: ["Other net immigration and descendants", -15, 15, 1, "%"],
    births: ["Annual birth rate change", -2, 2, 0.1, "‰"],
    deaths: ["Annual death rate change", -2, 2, 0.1, "‰"],
    war: ["1860s population loss avoided", 0, 750, 50, "k"],
    move: ["Southward migration", -10, 10, 1, "%"],
    industry: ["Southern output per resident", -30, 30, 1, "%"],
    urban: ["Urban share change", -15, 15, 1, " pts"],
    foreign: ["Foreign-born share change", -10, 15, 0.5, " pts"],
    composition: [
      "White non-Hispanic share of migration change",
      0,
      100,
      5,
      "%",
    ],
  };
  const profiles = {
    "no-slavery": [25, 55, 75, 0, 0, 0, 450, 1, 0, 0, 1],
    "free-farms": [20, 45, 80, 0, 0, 0, 450, 1, 2, -4, 1],
    "free-ports": [50, 55, 50, 0, 0, 0, 450, 2, 4, 3, 3],
    labor: [20, 85, 90, 0, 0, 0, 450, 2, 0, -1, 3],
    german: [20, 95, 95, 0, 0, 0, 450, 3, 2, -2, 4],
    irish: [25, 90, 95, 0, 0, 0, 450, 3, 4, 4, 4],
    industry: [30, 75, 65, 0, 0, 0, 450, 4, 10, 5, 3],
    birmingham: [30, 80, 65, 0, 0, 0, 450, 5, 14, 6, 3],
    charleston: [45, 75, 50, 0, 0, 0, 450, 5, 12, 7, 5],
    caribbean: [65, 50, 40, 0, 0, 0, 450, 2, 6, 4, 5],
    merchants: [55, 55, 50, 0, 0, 0, 450, 3, 8, 5, 4],
    populism: [20, 45, 80, 0, 0, 0, 450, 1, 2, -5, 1],
    "land-reform": [25, 60, 75, 0, 0, 0, 450, 3, 6, -3, 2],
  };
  function setup(n) {
    const path = lineage(n),
      ids = path.map((a) => a.id);
    const profile = ids
      .map((id) => profiles[id])
      .filter(Boolean)
      .at(-1);
    const policy =
      ids
        .map(
          (id) =>
            ({
              "no-johnson-reed": 2,
              "quotas-expire": 5,
              "quotas-extended": 1,
              "no-hart-celler": -4,
              "lasting-quotas": -8,
              "later-reform": -2,
            })[id],
        )
        .filter(Number.isFinite)
        .at(-1) || 0;
    const changes = path.flatMap((a) => regions[a.change][1]);
    const year = path.find((a) => !a.otl)?.year || n.year;
    const base = Object.fromEntries(
      Object.keys(fields).map((key, i) => [key, profile?.[i] ?? 0]),
    );
    if (!profile) {
      base.migration = policy;
      base.foreign = policy / 2;
      base.free = 100;
      base.composition = policy > 0 ? 75 : 25;
    }
    const territory = land.filter((r) => {
      let inUnion = r.id.startsWith("US-");
      for (const rule of changes)
        if (r.id.startsWith(rule.replace(/^-/, "")))
          inUnion = !rule.startsWith("-");
      return inUnion;
    });
    return {
      n,
      year,
      base,
      abolition: !!profile,
      policy,
      territory,
      changes,
      ids,
    };
  }
  function preset(s, level) {
    const a = { ...s.base };
    if (s.year >= 2020) return a;
    if (s.abolition) {
      a.free = Math.max(5, Math.min(100, a.free + 15 * level));
      a.labor = Math.max(0, Math.min(150, a.labor + 25 * level));
      a.war += level * 150;
    }
    a.births = level * 0.3;
    a.deaths = -level * 0.2;
    a.migration += level * 2;
    a.industry += level * 5;
    return a;
  }
  function model(s, a) {
    const us = census.filter((r) =>
      s.territory.some((p) => p.id === "US-" + r.ab),
    );
    const foreign = s.territory.filter((p) => !p.id.startsWith("US-"));
    const start = Math.min(2020, s.year);
    const southTotal = sum(
      census.filter((r) => south.has(r.ab)).map((r) => sum(r.groups)),
    );
    const total = 331449281,
      black = 39940338;
    const net = (a.births - a.deaths) / 1000;
    // Approximate break in population continuity at 1860, then carry forward
    // using the observed change in the national Black population share.
    const missing = s.abolition ? (3953760 / 4441830) * (1 - a.free / 100) : 0;
    const loss = missing * black;
    const settlement = (loss * a.labor) / 100;
    const whiteFraction = a.european / 100;
    const ageFactor = Math.exp(net * (2020 - start));
    const saved = s.abolition ? (a.war * 1000 * total) / 38558371 : 0;
    const scale = ageFactor * (1 + a.migration / 100 + saved / total);
    const before = census.map((r) => {
      const groups = r.groups.map((v, i) => {
        let value = i === 1 ? v * (1 - missing) : v;
        // Non-European settlement is distributed in proportion to the
        // remaining non-White, non-Black groups in the census.
        if (i === 0) value += (settlement * whiteFraction * v) / 191697647;
        else if (i !== 1)
          value +=
            (settlement * (1 - whiteFraction) * v) /
            (total - 191697647 - black);
        if (s.policy) {
          const weight =
            i === 0
              ? ((a.composition / 100) * total) / 191697647
              : ((1 - a.composition / 100) * total) / (total - 191697647);
          return v * ageFactor * (1 + (weight * a.migration) / 100);
        }
        return value * scale;
      });
      return { ...r, groups, actual: sum(r.groups) };
    });
    // Move each group from its origin, distributing arrivals by destination
    // population. Domestic relocation must conserve all national group totals.
    const toSouth = a.move >= 0;
    const moving = labels.map(
      (_, i) =>
        (Math.abs(a.move) / 100) *
        sum(
          before
            .filter((r) => south.has(r.ab) !== toSouth)
            .map((r) => r.groups[i]),
        ),
    );
    const destination = sum(
      before
        .filter((r) => south.has(r.ab) === toSouth)
        .map((r) => sum(r.groups)),
    );
    const rows = before
      .map((r) => {
        const arriving = south.has(r.ab) === toSouth;
        const weight = sum(r.groups) / destination;
        const groups = r.groups.map((v, i) =>
          arriving ? v + weight * moving[i] : v * (1 - Math.abs(a.move) / 100),
        );
        return { ...r, groups, pop: sum(groups) };
      })
      .filter((r) => us.some((b) => b.ab === r.ab));
    for (const r of foreign)
      rows.push({
        ab: r.id,
        name: r.name,
        actual: 0,
        pop: r.pop * ageFactor,
        groups: labels.map(() => 0),
        ev: 0,
      });
    const people = sum(rows.map((r) => r.pop));
    const groups = labels.map((_, i) => sum(rows.map((r) => r.groups[i])));
    const seats = huntingtonHill(
      Object.fromEntries(
        rows.filter((r) => r.ab !== "DC").map((r) => [r.ab, r.pop]),
      ),
      435,
    );
    for (const r of rows) r.votes = r.ab === "DC" ? 3 : seats[r.ab] + 2;
    const southern = sum(rows.filter((r) => south.has(r.ab)).map((r) => r.pop));
    const history = checkpoints.map(([y, p, enslaved]) => {
      if (y <= start) return [y, p, p];
      const t = (y - start) / (2020 - start);
      const post = Math.max(0, (y - 1860) / 160);
      const gap = s.abolition
        ? enslaved
          ? enslaved * (1 - a.free / 100)
          : missing *
            p *
            (((1 - post) * 4441830) / 31443321 + (post * black) / total)
        : 0;
      const alt =
        (p - gap + (gap * a.labor) / 100) *
        Math.exp(net * (y - start)) *
        (1 + (t * a.migration) / 100 + (y >= 1870 ? saved / total : 0));
      return [y, p, alt];
    });
    return {
      rows,
      groups,
      people,
      southern,
      southTotal,
      history,
      seats,
      scale,
      loss,
      settlement,
      saved,
      unknown: sum(rows.filter((r) => !r.ev).map((r) => r.pop)),
      urban: 0.8 + a.urban / 100,
      foreign: 0.135 + a.foreign / 100,
      productivity: 100 + a.industry,
      output: ((100 * southern) / southTotal) * (1 + a.industry / 100),
    };
  }
  function chart(m) {
    const max = Math.max(...m.history.flatMap((r) => r.slice(1)));
    const line = (i, color) =>
      '<polyline fill="none" stroke="' +
      color +
      '" stroke-width="3" points="' +
      m.history
        .map((r, j) => 24 + j * 24 + "," + (170 - (150 * r[i]) / max))
        .join(" ") +
      '"/>';
    return `<svg viewBox="0 0 606 202" role="img" aria-label="National population by census year. Values in table below.">
 ${[0, 0.5, 1].map((k) => `<path d="M24 ${170 - 150 * k}h552" stroke="#dae1e6"/><text x="24" y="${165 - 150 * k}" fill="#53657b">${Math.round((max * k) / 1e6)}M</text>`).join("")}
 ${line(1, "#b27c23")}${line(2, "#08776e")}
 ${[0, 7, 11, 16, 23].map((i) => `<text x="${24 + 24 * i}" y="191" text-anchor="middle">${m.history[i][0]}</text>`).join("")}</svg>`;
  }
  function table(head, rows) {
    return (
      '<div class="scroll"><table><thead><tr>' +
      head.map((v) => "<th>" + v + "</th>").join("") +
      "</tr></thead><tbody>" +
      rows
        .map(
          (row) =>
            "<tr>" + row.map((v) => "<td>" + v + "</td>").join("") + "</tr>",
        )
        .join("") +
      "</tbody></table></div>"
    );
  }
  function cards(items) {
    return (
      '<div class="metrics">' +
      items
        .map(
          ([a, b, c]) =>
            `<div>${a}<strong>${b}</strong><small>${c}</small></div>`,
        )
        .join("") +
      "</div>"
    );
  }
  function earlySouth(a) {
    // Sum of the 11 seceding states in 1860, including undivided Virginia.
    const base = 9103332,
      enslaved = 3521110;
    const years = 1860 - 1619;
    const growth =
      Math.exp(((a.births - a.deaths) / 1000) * years) *
      (1 + ((a.migration / 100) * years) / (2020 - 1619));
    const absent = enslaved * (1 - a.free / 100);
    const alt = (base - absent + (absent * a.labor) / 100) * growth;
    const black = (4441830 - 3953760 * (1 - a.free / 100)) * growth;
    return `<section><h3>1860 · Before the Civil War</h3>
 <p>The 11 states that later seceded counted ${fmt(enslaved)} enslaved people, ${percent(enslaved / base)} of their residents. This scenario assumes slavery never took hold in the mainland colonies. It differs from emancipation in 1860, when those residents would still have been present.</p>
 ${table(
   ["Population", "Census", "Scenario"],
   [
     ["South", mil(base), mil(alt)],
     ["Enslaved in the South", mil(enslaved), "0"],
     ["Black residents nationwide", mil(4441830), mil(black)],
   ],
 )}
 <small>Historical classifications include free and enslaved Black residents. Southern estimates use the same migration assumptions as the national model before modern interstate moves. Virginia includes present-day West Virginia.</small>
 <p>At this population level, ${alt < base ? "a smaller labor pool would make it harder to sustain historical cotton output without productivity gains" : "population alone would not tell us how many people chose plantation work"}. Paying wages would change planters’ costs and workers’ incomes. Neither acreage nor wages can be inferred from census headcounts.</p></section>`;
  }
  function render() {
    const s = scenario,
      m = model(s, params);
    const original = labels.map((_, i) => sum(census.map((r) => r.groups[i])));
    const rowList = m.rows
      .slice()
      .sort((a, b) => Math.abs(b.votes - b.ev) - Math.abs(a.votes - a.ev));
    const seats = sum(m.rows.map((r) => r.votes));
    const diff = m.people - 331449281;
    const ranges = [-1, 0, 1].map((k) => model(s, preset(s, k)));
    const changed = s.changes.length > 0;
    const replay = m.rows.length === 51 && m.rows.every((r) => r.ev);
    const elections = { D: 0, R: 0 };
    if (replay)
      for (const r of m.rows) {
        if (["ME", "NE"].includes(r.ab) && r.ev === r.votes) {
          elections.D += r.d;
          elections.R += r.r;
        } else elections[r.winner] += r.votes;
      }
    const tableRows = labels.map((name, i) => [
      name,
      mil(original[i]),
      mil(m.groups[i]),
      percent(m.groups[i] / m.people),
    ]);
    if (m.unknown)
      tableRows.push([
        "Outside U.S. census coverage",
        "—",
        mil(m.unknown),
        percent(m.unknown / m.people),
      ]);
    $("labResult").innerHTML = `
 ${cards([
   ["2020 population", mil(m.people), signed(diff) + " vs. original"],
   [
     "Black alone · NH",
     mil(m.groups[1]),
     percent(m.groups[1] / m.people) + " of total · non-Hispanic",
   ],
   [
     "Southern population",
     mil(m.southern),
     signed(m.southern - m.southTotal) + " vs. original",
   ],
 ])}
 ${replay ? '<section id="electionLab"></section>' : "<section>Election comparisons require the 50 states and DC. See representation below for these borders.</section>"}
 <section><h3>Population over time</h3>
 <small><b style="color:#a46d15">━ Census</b>　<b style="color:#10766d">━ Scenario</b> · National trend on original U.S. borders</small>
 ${chart(m)}
 <small>${changed ? "The chart isolates demographic changes. Only the 2020 dashboard applies the selected borders." : ""} Preset totals for 2020 · Low ${mil(ranges[0].people)} / Central ${mil(ranges[1].people)} / High ${mil(ranges[2].people)}. These are sensitivity tests, not confidence intervals.</small>
 <details><summary>Census years and modeled totals</summary>${table(
   ["Year", "Census", "Scenario"],
   m.history.map(([y, p, v]) => [y, fmt(p), fmt(v)]),
 )}</details></section>
 <section><h3>2020 population by group</h3>
 ${table(["Group", "Census", "Scenario", "Share"], tableRows)}
 <small>Hispanic includes all races. Other rows are non-Hispanic, single race except for the multiracial row. Census race categories are self-reported, not ancestry estimates.</small>
 ${s.abolition ? `<p>Under these assumptions, the absence of forced migration leaves a modeled gap of ${mil(m.loss)} people in the 2020 Black population before later growth adjustments. Additional voluntary settlement contributes ${mil(m.settlement)} people across other groups. These figures include descendants.</p>` : ""}
 </section>
 ${s.abolition ? earlySouth(params) : ""}
 <section><h3>Southern economy</h3>
 <p>The 11 former Confederate states form the comparison region, using current borders. ${s.abolition ? "Without enslaved labor, planters would face wage costs and stronger competition for workers. Smaller farms, port commerce and industry could expand. How quickly they did so would depend on access to land, credit and education." : ""}</p>
 ${cards([
   ["Output per person", fmt(m.productivity), "Assumed · original = 100"],
   [
     "Total output",
     fmt(m.output),
     "Population × productivity · original = 100",
   ],
   ["Regional share", percent(m.southern / m.people), "Of scenario population"],
 ])}
 <small>Output is a relative index. It does not measure the human cost of slavery or estimate historical GDP in dollars.</small>
 ${table(
   ["National measure", "Reference", "Assumed"],
   [
     ["Urban share", "80.0%", percent(m.urban)],
     ["Foreign-born share", "13.5%", percent(m.foreign)],
   ],
 )}
 <small>2020 Census urban share and approximate 2016–20 ACS foreign-born share. These two assumptions describe the population and do not add people twice.</small></section>
 <section><h3>Congress and the Electoral College</h3><p>435 House seats · ${seats} electoral votes · ${Math.floor(seats / 2) + 1} to win</p>
 ${replay ? `<p>2024 with historical state winners · Harris <b>${elections.D}</b> / Trump <b>${elections.R}</b>. Only representation changes.</p><a class="use" id="toSwing">Use these electors in Swingometer →</a>` : "<p>These borders change the state roster. Swingometer currently supports the 50 states and DC only.</p>"}
 <small>One state per region. DC has three electors. The Huntington–Hill method uses resident counts, which can differ from official apportionment totals including overseas personnel. Maine and Nebraska keep historical district splits when their seat counts match. Otherwise the statewide winner takes all electors.</small>
 ${table(
   ["State", "Population", "House", "EV", "Δ EV"],
   rowList.map((r) => [
     esc(r.name),
     fmt(r.pop),
     m.seats[r.ab] || 0,
     r.votes,
     signed(r.votes - r.ev),
   ]),
 )}
 </section>`;
    if (replay)
      ElectionLab(
        m.rows,
        census,
        swing,
        stateEconomics,
        params,
        south,
        table,
        elections,
      );
    if (replay)
      $("toSwing").href =
        "swing.html?allocation=" +
        m.rows
          .slice()
          .sort((a, b) => a.ab.localeCompare(b.ab))
          .map((r) => r.votes)
          .join("-");
    for (const id of Object.keys(params)) {
      const input = $("lab-" + id);
      if (!input) continue;
      input.value = params[id];
      input.nextElementSibling.textContent = params[id] + fields[id][4];
    }
  }
  function choose(n) {
    scenario = setup(n);
    params = preset(scenario, 0);
    $("labBranch").value = n.id;
    $("labIntro").textContent = n.story;
    $("labNote").textContent = scenario.abolition
      ? "Explore assumptions, not predictions. The first slider sets how much of the population gap is offset through voluntary migration. The second adds other settlers relative to the remaining gap."
      : scenario.policy
        ? "This policy changes the assumed migration balance. Population composition otherwise starts from each state’s census shares."
        : scenario.year >= 2020
          ? "This event occurs at or after the 2020 endpoint. The model only shows the population footprint."
          : "The model holds demographic conditions constant unless you adjust them. It carries forward mapped border changes.";
    $("knobs").innerHTML = Object.entries(fields)
      .filter(
        ([id]) =>
          scenario.year < 2020 &&
          (id !== "composition" || scenario.policy) &&
          (scenario.abolition ||
            !["free", "labor", "european", "war"].includes(id)),
      )
      .map(
        ([id, [title, min, max, step]]) =>
          `<label>${title}<input id="lab-${id}" type="range" data-param="${id}" min="${min}" max="${max}" step="${step}"><output></output></label>`,
      )
      .join("");
    $("knobs").oninput = (e) => {
      params[e.target.dataset.param] = Number(e.target.value);
      lab
        .querySelectorAll("[data-level]")
        .forEach((b) => b.setAttribute("aria-pressed", "false"));
      render();
    };
    lab.querySelectorAll("[data-level]").forEach((b) => {
      b.setAttribute("aria-pressed", b.dataset.level === "0");
      b.onclick = () => {
        params = preset(scenario, +b.dataset.level);
        lab
          .querySelectorAll("[data-level]")
          .forEach((a) => a.setAttribute("aria-pressed", a === b));
        render();
      };
    });
    render();
  }
  async function open(n) {
    if (!lab.open) lab.showModal();
    lab.innerHTML =
      '<button class="close" onclick="this.closest(\'dialog\').close()">Close</button><p>Loading census counts…</p>';
    try {
      if (!census) {
        const [rows, geo, votes, economics] = await Promise.all(
          [
            "data/census2020.json",
            "data/north_america.json",
            "data/swing.json",
            "data/economy.json",
          ].map((url) => fetch(url).then((r) => r.json())),
        );
        land = geo.features.concat(extraGeography).map(({ properties: p }) => ({
          id: p.id,
          name:
            p.n ||
            { CUB: "Cuba", PAN: "Panama", NIC: "Nicaragua", HND: "Honduras" }[
              p.id
            ] ||
            p.id,
          pop: p.pop,
        }));
        land.push(
          { id: "PHL", name: "Philippines", pop: 109035343 },
          { id: "PRI", name: "Puerto Rico", pop: 3285874 },
        );
        swing = votes;
        stateEconomics = economics;
        census = rows;
      }
      lab.innerHTML = `<div class="labHead"><button class="close" onclick="this.closest('dialog').close()">Close</button><div class="kicker">1790 – 2020　/　Scenario model</div><h2 id="labTitle">Population & economy</h2></div>
 <div class="labGrid"><div class="settings"><label>Timeline<select id="labBranch"></select></label><p id="labIntro"></p><p id="labNote"></p>
 <div class="levels"><button data-level="-1">Low</button><button data-level="0">Central</button><button data-level="1">High</button></div>
 <div id="knobs"></div>
 <details><summary>How the model works</summary>
 <p>Each checkpoint starts with the historical national census count. Before a divergence, the model leaves it unchanged. Early counts excluded many Indigenous people and used categories that changed over time.</p>
 <p>For the 1619 branch, the first slider sets how much of the historical population gap is offset by voluntary Black migration and descendants. Through 1860 the proxy is the enslaved population. After 1860, its share fades linearly from the 1860 share to a 2020 proxy using 3,953,760 / 4,441,830 times the non-Hispanic Black census share. This is a sensitivity assumption, not a genealogy. A share of 100% removes that gap.</p>
 <p>Additional settlement is a percentage of the gap, including descendants. European settlement is assigned to the White category as a simplifying proxy. Other settlement is spread across the remaining groups except the separately modeled Black population. State weights follow observed group counts. These assumptions do not reconstruct individual identities.</p>
 <p>Birth minus death changes per thousand compound continuously from the first divergence. Other migration grows linearly to the selected percentage of population. In immigration-law branches, the final slider assigns a share of the net change to non-Hispanic White residents. The rest follows the relative census shares of other groups. The weights are hypothetical, not inferred from immigration law. Avoided wartime losses, in thousands, grow with observed population after 1870. Effects overlap and are illustrative.</p>
 <p>Southward migration moves a percentage of non-Southern residents south. Negative values reverse the direction. Each group moves at the same rate from its origin. Arrivals are distributed by destination population, preserving national group totals. Outside regions use recent local totals with growth adjustments only. Unmapped treaty boundaries retain existing states. The model does not predict voting behavior.</p>
 <p>Low and high change annual natural growth by ±0.5 per thousand, other migration by ±2 points and productivity by ±5 points. On the slavery branch they also change voluntary migration by ±15 points, labor settlement by ±25 points and avoided wartime losses by ±150,000.</p>
 </details><details><summary>Data sources</summary>
 <p><a href="https://www.census.gov/data/tables/time-series/dec/popchange-data-text.html">Census population history</a> · <a href="https://www.census.gov/library/publications/1864/dec/1860a.html">1860 census</a> · <a href="https://www.census.gov/data/tables/time-series/demo/popest/pre-1980-national.html">Historical population estimates</a></p>
 <p><a href="https://data.census.gov/table/DECENNIALPL2020.P2">2020 Census P2</a> via <a href="https://en.wikipedia.org/wiki/List_of_U.S._states_and_territories_by_race/ethnicity">state table</a>. Eight categories reconcile to 331,449,281. <a href="https://data.census.gov/table/ACSDP5Y2020.DP02">ACS DP02</a> · <a href="https://www.census.gov/programs-surveys/geography/guidance/geo-areas/urban-rural.html">Urban areas</a>.</p>
 <p>Preset migration, productivity, conflict and growth inputs are hypothetical. No historical dataset observes these alternate outcomes.</p></details></div>
 <div id="labResult"></div></div>`;
      options($("labBranch"), n);
      $("labBranch").onchange = (e) => choose(get(e.target.value));
      choose(n);
    } catch (error) {
      console.error(error);
      lab.querySelector("p").textContent =
        "Could not load the model. Close and try again.";
    }
  }
  $("population").onclick = () =>
    open(
      lineage(current).some((a) => a.id === "no-slavery")
        ? current
        : get("no-slavery"),
    );
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-population]");
    if (b) open(get(b.dataset.population));
  });
  if (new URLSearchParams(location.search).has("population"))
    open(
      get(new URLSearchParams(location.search).get("population")) ||
        get("no-slavery"),
    );
  return { model, setup, preset };
})();
