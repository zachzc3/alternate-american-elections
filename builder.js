const el = (id) => document.getElementById(id);
const past = [],
  future = [];
const snapshot = () => ({
  name: el("stName").value,
  ab: el("stAbbr").value,
  fips: [...selected],
  sen: el("sen").value,
});
function remember() {
  past.push(snapshot());
  if (past.length > 80) past.shift();
  future.length = 0;
}
function validName(name, ab) {
  return (
    !/[<>&"]/.test(name) &&
    !Object.hasOwn(Object.prototype, name) &&
    /^[a-z]{0,3}$/i.test(ab)
  );
}
function restore(d, save = true) {
  if (
    save &&
    (!d ||
      typeof d.name !== "string" ||
      typeof d.ab !== "string" ||
      !validName(d.name, d.ab) ||
      !Array.isArray(d.fips) ||
      d.fips.length > COUNTIES.length ||
      d.fips.some((f) => typeof f !== "string" || !Object.hasOwn(BY_FIPS, f)))
  )
    throw Error("Invalid design");
  if (save) remember();
  selected.clear();
  d.fips.forEach((f) => selected.add(f));
  el("stName").value = d.name.slice(0, 48);
  el("stAbbr").value = d.ab.slice(0, 3);
  el("sen").value = ["0", "1", "2"].includes(d.sen) ? d.sen : "";
  refreshClasses();
}
function step(from, to) {
  if (!from.length) return;
  to.push(snapshot());
  restore(from.pop(), false);
}
let groups, baseline, outline, names, features;
const district = "District of Columbia";
function totals(rows) {
  return {
    pop: d3.sum(rows, (c) => c.pop),
    D: d3.sum(rows, (c) => c.D),
    R: d3.sum(rows, (c) => c.R),
  };
}
function project(states) {
  const seats = huntingtonHill(
    Object.fromEntries(
      Object.entries(states)
        .filter(([s]) => s !== district)
        .map(([s, c]) => [s, c.pop]),
    ),
    435,
  );
  let dem = 0,
    rep = 0,
    sd = 0,
    sr = 0;
  for (const [s, c] of Object.entries(states)) {
    const ev = (seats[s] || 1) + 2;
    if (c.D > c.R) dem += ev;
    if (c.D < c.R) rep += ev;
    if (s === district) continue;
    if (s === "custom" && el("sen").value !== "") {
      sd += +el("sen").value;
      sr += 2 - el("sen").value;
    } else if (c.D > c.R) sd += 2;
    else if (c.R > c.D) sr += 2;
  }
  return { seats, dem, rep, sd, sr };
}
function selectionTotals() {
  const rows = [...selected].map((f) => BY_FIPS[f]);
  const states = {},
    parts = [],
    partial = [];
  for (const [s, all] of groups) {
    const rest = all.filter((c) => !selected.has(c.f));
    if (rest.length === all.length) states[s] = all.total;
    else if (!rest.length) parts.push(all.total);
    else {
      if (all.incomplete) partial.push(s);
      states[s] = totals(rest);
      parts.push(totals(all.filter((c) => selected.has(c.f))));
    }
  }
  return { rows, states, partial, ...totals(parts) };
}
function analyze(data) {
  const { rows, states, partial, pop, D, R } = data;
  el("undo").disabled = !past.length;
  el("redo").disabled = !future.length;
  el("sheet").textContent =
    "State details · " +
    rows.length +
    " counties · " +
    (partial.length ? "Incomplete" : fmt(pop) + " people");
  el("sheet").setAttribute(
    "aria-expanded",
    el("sheet").parentElement.classList.contains("open"),
  );
  outline.attr(
    "d",
    rows.length
      ? geoPath(
          topojson.merge(
            features.topo,
            rows.map((c) => c.g),
          ),
        )
      : null,
  );
  el("sEv").textContent = "—";
  el("summary").textContent = "";
  el("impact").textContent = el("trend").textContent =
    "Select counties to begin.";

  el("sendBtn").disabled = !rows.length || !!partial.length;
  if (!rows.length) return;
  if (partial.length) {
    el("summary").textContent =
      "Incomplete county data for " +
      partial.join(", ") +
      ". Select the entire state or remove its counties.";
    el("impact").textContent = el("trend").textContent = "Incomplete selection";
    for (const id of ["sPop", "sLean", "vTxtD", "vTxtR"])
      el(id).textContent = "—";
    el("vBarD").style.width = el("vBarR").style.width = "0%";
    return;
  }
  const result = project({ ...states, custom: data });
  const house = result.seats.custom;
  el("sEv").textContent = house + 2;
  const rank =
    1 +
    Object.entries(states).filter(([s, c]) => s !== district && c.pop > pop)
      .length;
  const largest = rows.some((c) => c.missing)
    ? "Unavailable"
    : d3.greatest(rows, (c) => c.pop).n;
  el("summary").textContent =
    "House seats " +
    house +
    " · Population rank #" +
    rank +
    "\nLargest county · " +
    largest +
    "\nVote margin · " +
    fmt(Math.abs(D - R)) +
    (rows.some((c) => c.missing)
      ? "\nUsing statewide totals for missing county data."
      : "");
  if (rows.some((c) => c.s === "Alaska"))
    el("summary").textContent += "\nAlaska borough returns are estimated.";
  const changes = [];
  for (const [s, n] of Object.entries(baseline.seats)) {
    const diff = (result.seats[s] || 0) - n;
    if (!states[s]) changes.push(s + " absorbed (−" + (n + 2) + " EV)");
    else if (diff) changes.push(s + " " + (diff > 0 ? "+" : "") + diff + " EV");
    else if (states[s] !== groups.get(s).total)
      changes.push(s + " unchanged EV");
    if (states[s] !== groups.get(s).total && states[s])
      changes.push(
        "Remaining " +
          s +
          " · " +
          fmt(states[s].pop) +
          " people · " +
          lean(states[s].D, states[s].R),
      );
  }
  const line = (d, r) => "D " + d + " / R " + r;
  el("impact").textContent =
    "Electoral votes · " +
    line(baseline.dem, baseline.rep) +
    " → " +
    line(result.dem, result.rep) +
    "\nSenate · " +
    line(baseline.sd, baseline.sr) +
    " → " +
    line(result.sd, result.sr) +
    "\nCustom state +" +
    (house + 2) +
    " EV\n" +
    changes.join("\n");
  el("trend").replaceChildren();
  const previous = rows.map(
    (c) => ISLAND_COUNTIES[c.f]?.prior || c.feat.properties.v,
  );
  for (const [year, d, r] of [
    [2020, d3.sum(previous, (v) => v?.[1]), d3.sum(previous, (v) => v?.[0])],
    [2024, D, R],
  ]) {
    const bar = document.createElement("div");
    bar.textContent =
      year +
      " · " +
      (year === 2020 && previous.some((v) => !v)
        ? "Incomplete returns"
        : lean(d, r));
    if (d + r && !bar.textContent.includes("Incomplete")) {
      const pct = (100 * d) / (d + r);
      bar.style.cssText =
        "padding-bottom:11px;margin:6px 0;background:linear-gradient(to right,var(--dem) " +
        pct +
        "%,var(--rep) " +
        pct +
        "%) bottom/100% 7px no-repeat";
    }
    el("trend").append(bar);
  }
}
function lean(d, r) {
  return d === r
    ? "Even"
    : (d > r ? "D+" : "R+") + ((100 * Math.abs(d - r)) / (d + r)).toFixed(1);
}
function showNames(k) {
  if (!names) return;
  names
    .attr("display", el("labels").checked && k >= 4 ? null : "none")
    .attr("font-size", 12 / k)
    .attr("stroke-width", 3 / k);
}
function initialize(res, h) {
  features = h;
  const list = COUNTIES.map((feat, i) => {
    const c = BY_FIPS[feat.properties.f];
    return Object.assign(c, {
      feat,
      g: h.topo.objects.c.geometries[i],
      missing: !res.counties[c.f],
    });
  });
  groups = d3.group(list, (c) => c.s);
  for (const [s, all] of groups) {
    all.incomplete = all.some((c) => c.missing);
    all.total = all.incomplete ? res.states[all[0].f.slice(0, 2)] : totals(all);
  }
  baseline = project(
    Object.fromEntries(Array.from(groups, ([s, a]) => [s, a.total])),
  );
  outline = gRoot.append("path").attr("id", "outline");
  names = gRoot
    .append("g")
    .attr("display", "none")
    .attr("pointer-events", "none")
    .attr("text-anchor", "middle")
    .attr("stroke", "white")
    .attr("paint-order", "stroke");
  names
    .selectAll("text")
    .data(list.filter((c) => geoPath(c.feat)))
    .join("text")
    .attr("transform", (c) => "translate(" + geoPath.centroid(c.feat) + ")")
    .text((c) => c.n.replace(/ County$/, ""));
  el("labels").onchange = () => showNames(d3.zoomTransform(svg.node()).k);
  el("borders").onchange = (e) =>
    gRoot.select(".st-mesh").style("display", e.target.checked ? "" : "none");
  const places = new Map([
    ...STATE_LIST.map((s) => [s, s]),
    ...list.map((c) => [c.n + ", " + c.s, c]),
  ]);
  for (const key of places.keys()) el("places").append(new Option(key, key));
  function find(add) {
    const key = el("search").value.trim().toLowerCase();
    const matches = [...places.keys()].filter((k) =>
      k.toLowerCase().includes(key),
    );
    const c = places.get(
      matches.find((k) => k.toLowerCase() === key) ||
        (matches.length === 1 ? matches[0] : ""),
    );
    if (!c) {
      if (add) alert("Choose a county or state from the list.");
      return;
    }
    if (typeof c === "string") {
      const select = el(add ? "loadStateSel" : "zoomStateSel");
      select.value = c;
      select.onchange();
    } else if (add) {
      remember();
      selected.add(c.f);
      refreshClasses();
    } else {
      const [x, y] = geoPath.centroid(c.feat);
      svg.call(
        zoom.transform,
        d3.zoomIdentity.translate(488, 305).scale(10).translate(-x, -y),
      );
    }
  }
  el("search").onchange = () => find(false);
  el("addFound").onclick = () => find(true);
  const presets = PROPOSED.filter(
    (p) => p.parts && !p.keep && !p.sub && !p.remove,
  );
  presets.push(
    {
      n: "Greater Idaho",
      ab: "GI",
      parts: { Idaho: "*", Oregon: { at: ([x]) => x > -121.4 } },
    },
    { n: "Chicago (Cook County)", ab: "CHI", parts: { Illinois: ["Cook"] } },
  );
  for (const north of [true, false])
    presets.push({
      n: (north ? "North" : "South") + " California",
      ab: north ? "NCA" : "SCA",
      parts: { California: { at: ([x, y]) => north === y >= 36 } },
    });
  const texas = ([x, y]) =>
    y >= 33 ? 0 : x < -100 ? 1 : y < 29 ? 2 : x > -96 ? 3 : 4;
  ["North", "West", "South", "East", "Central"].forEach((dir, i) =>
    presets.push({
      n: dir + " Texas",
      ab: dir[0] + "TX",
      parts: { Texas: { at: (p) => texas(p) === i } },
    }),
  );
  presets.forEach((p, i) => el("preset").add(new Option(p.n, String(i))));
  el("preset").onchange = (e) => {
    const p = presets[e.target.value];
    if (!p) return;
    restore({
      name: p.n,
      ab: p.ab,
      fips: proposalCounties(p, list, h.topo).map((c) => c.f),
    });
    e.target.value = "";
    el("zRst").click();
  };
  bindTools();
  bindFiles();
  refreshClasses();
  if (location.hash.startsWith("#state=")) {
    try {
      restore(JSON.parse(decodeURIComponent(location.hash.slice(7))));
    } catch {
      alert("This design link is invalid.");
    }
  }
}
function bindTools() {
  el("menu").onclick = () =>
    document.querySelector("nav").classList.toggle("open");
  el("sheet").onclick = () => {
    el("sheet").parentElement.classList.toggle("open");
    updateStats();
  };
  el("sen").onchange = updateStats;
  el("undo").onclick = () => step(past, future);
  el("redo").onclick = () => step(future, past);
  el("full").onclick = () => {
    const expanded = document
      .querySelector("section.card")
      .classList.toggle("expanded");
    el("full").textContent = expanded ? "Exit" : "⛶ Expand";
  };
  let adding = false,
    pointer = null,
    changed = false,
    frame;
  function paint(e) {
    if (e.pointerId !== pointer) return;
    const path = document
      .elementFromPoint(e.clientX, e.clientY)
      ?.closest(".cty");
    if (!path) return;
    const f = path.__data__.properties.f;
    if (selected.has(f) === adding) return;
    if (!changed) remember();
    changed = true;
    if (adding) selected.add(f);
    else selected.delete(f);
    path.classList.toggle("picked", selected.has(f));
    if (!frame)
      frame = requestAnimationFrame(() => {
        frame = null;
        updateStats();
      });
  }
  svg
    .on("contextmenu", (e) => e.preventDefault())
    .on("pointerdown", (e) => {
      if (
        !e.isPrimary ||
        (e.button !== 2 && (mode === "pan" || e.button !== 0))
      )
        return;
      adding = mode === "add" && e.button === 0;
      pointer = e.pointerId;
      changed = false;
      svg.node().setPointerCapture(pointer);
      paint(e);
    })
    .on("pointermove", paint)
    .on("lostpointercapture pointercancel pointerup", (e) => {
      if (e.pointerId === pointer) pointer = null;
    });
  document.addEventListener("keydown", (e) => {
    if (e.target.matches("input,select,textarea") || el("library").open) return;
    const key = e.key.toLowerCase();
    if (e.ctrlKey || e.metaKey) {
      if (key === "z" || key === "y") {
        e.preventDefault();
        el(key === "y" || e.shiftKey ? "redo" : "undo").click();
      }
      return;
    }
    if (key === "escape" && document.querySelector(".expanded"))
      el("full").click();
    const m = { a: "add", r: "rem", p: "pan" }[key];
    if (m) document.querySelector('[data-m="' + m + '"]').click();
  });
}
function download(blob, ext) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = (snapshot().name || "state") + "." + ext;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
function exportMap(png) {
  const copy = svg.node().cloneNode(true);
  copy.setAttribute("width", 1950);
  copy.setAttribute("height", 1220);
  copy.removeAttribute("id");
  copy.removeAttribute("style");
  for (const node of copy.querySelectorAll("path")) {
    node.setAttribute("stroke", node.matches(".picked") ? "#003d46" : "white");
    node.setAttribute("stroke-width", node.matches(".picked") ? "1" : ".32");
    if (node.matches(".st-mesh,#outline")) {
      node.setAttribute("fill", "none");
      node.setAttribute("stroke", node.id ? "#007565" : "#43556b");
      node.setAttribute("stroke-width", node.id ? "4" : "1");
    }
  }
  const blob = new Blob([new XMLSerializer().serializeToString(copy)], {
    type: "image/svg+xml",
  });
  if (!png) return download(blob, "svg");
  const img = new Image();
  img.onload = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 1950;
    canvas.height = 1220;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, 1950, 1220);
    ctx.drawImage(img, 0, 0);
    URL.revokeObjectURL(img.src);
    canvas.toBlob((b) => download(b, "png"));
  };
  img.src = URL.createObjectURL(blob);
}
function bindFiles() {
  const key = "aae-designs";
  const read = () => JSON.parse(localStorage.getItem(key) || "[]");
  function render() {
    el("saved").replaceChildren();
    read().forEach((d, i) => {
      const row = document.createElement("div");
      row.className = "row";
      const load = document.createElement("button"),
        remove = load.cloneNode();
      load.className = remove.className = "btn";
      load.textContent = d.name + " (" + d.fips.length + ")";
      remove.textContent = "Delete";
      load.onclick = () => {
        restore(d);
        el("library").close();
      };
      remove.onclick = () => {
        if (!confirm("Delete this saved design?")) return;
        const all = read();
        all.splice(i, 1);
        localStorage.setItem(key, JSON.stringify(all));
        render();
      };
      row.append(load, remove);
      el("saved").append(row);
    });
  }
  el("files").onclick = () => {
    el("library").showModal();
    render();
  };
  el("save").onclick = () => {
    try {
      localStorage.setItem(key, JSON.stringify([snapshot(), ...read()]));
      render();
    } catch {
      alert("Unable to save. Export JSON instead.");
    }
  };
  el("json").onclick = () =>
    download(
      new Blob([JSON.stringify(snapshot())], { type: "application/json" }),
      "json",
    );
  el("png").onclick = () => exportMap(true);
  el("vector").onclick = () => exportMap(false);
  el("upload").onchange = async (e) => {
    try {
      restore(JSON.parse(await e.target.files[0].text()));
      el("library").close();
    } catch {
      alert("Choose a valid design JSON file.");
    }
    e.target.value = "";
  };
  el("share").onclick = async () => {
    const url =
      location.href.split("#")[0] +
      "#state=" +
      encodeURIComponent(JSON.stringify(snapshot()));
    try {
      await navigator.clipboard.writeText(url);
      el("share").textContent = "Copied!";
      setTimeout(() => (el("share").textContent = "Share"), 1800);
    } catch {
      prompt("Copy your design link", url);
    }
  };
}
