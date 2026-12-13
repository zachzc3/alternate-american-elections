const $ = (id) => document.getElementById(id);
const gold = "#a46d15",
  teal = "#10766d",
  blue = "#376398",
  rust = "#ad4e37",
  violet = "#73579f";
const regions = {
  same: ["Keep inherited borders", []],
  prairie: ["Add the Prairie provinces", ["CA-AB", "CA-SK", "CA-MB"]],
  canada: ["Add Canada", ["CA-"]],
  quebec: ["Separate Quebec", ["-CA-QC"]],
  metis: ["Separate the Red River region", ["-CA-MB"]],
  mexico: ["Add Mexico", ["MX-"]],
  north: [
    "Add northern Mexico",
    ["MX-BCN", "MX-SON", "MX-CHH", "MX-COA", "MX-NLE", "MX-TAM"],
  ],
  west: [
    "Leave the Southwest outside the U.S.",
    ["-US-CA", "-US-NV", "-US-UT", "-US-AZ", "-US-NM"],
  ],
  south: [
    "Separate the Confederacy",
    "SC MS FL AL GA LA TX VA AR TN NC".split(" ").map((x) => "-US-" + x),
  ],
  lakes: ["Separate a Great Lakes federation", ["-US-MI", "-US-WI", "-US-IN"]],
};
const nodes = [];
function add(
  id,
  parent,
  year,
  title,
  x,
  y,
  color,
  story,
  change = "same",
  extra = {},
) {
  nodes.push({ id, parent, year, title, x, y, color, story, change, ...extra });
}
let trunk;
function otl(id, year, title, y, story, sim) {
  add(id, trunk, year, title, 0, y, gold, story, "same", { otl: true, sim });
  trunk = id;
}
otl(
  "start",
  1776,
  "Independence",
  0,
  "Thirteen colonies declare independence from Britain. A new republic begins along the Atlantic coast.",
);
otl(
  "constitution",
  1789,
  "Constitution in force",
  1,
  "The first federal government under the Constitution takes office. States share power with a new national government.",
);
otl(
  "war",
  1812,
  "War of 1812",
  2,
  "The United States declares war on Britain. In the original timeline the Treaty of Ghent largely restores the prewar borders. What if the peace settlement had gone differently?",
);
add(
  "brit",
  "war",
  1815,
  "British victory",
  -1,
  3,
  blue,
  "Britain enters peace negotiations with the upper hand. Indigenous negotiators seek guarantees against further U.S. expansion around the Great Lakes.",
);
add(
  "lakes",
  "brit",
  1817,
  "Great Lakes federation",
  -1,
  4,
  blue,
  "A treaty recognizes an independent federation of Indigenous nations. Its representatives negotiate lake trade with both powers. Modern Michigan, Wisconsin and Indiana approximate the region.",
  "lakes",
);
add(
  "neutral",
  "lakes",
  1861,
  "Armed neutrality",
  -2,
  5,
  blue,
  "The federation stays outside the Civil War. Its neutrality complicates Union access to western railways and ports.",
);
add(
  "ally",
  "lakes",
  1861,
  "Alliance with the Union",
  -1,
  5,
  blue,
  "A trade agreement guarantees Union access to lake ports in exchange for formal recognition of the federation’s sovereignty.",
);
add(
  "win",
  "war",
  1815,
  "American victory",
  1,
  3,
  teal,
  "A different settlement at Ghent gives Washington leverage over Britain’s North American holdings. How far will the negotiators press their advantage?",
);
add(
  "rupert",
  "win",
  1816,
  "Rupert’s Land",
  1,
  4,
  teal,
  "Britain cedes its claims around Hudson Bay. Indigenous nations and Métis communities challenge Washington’s authority. Will Congress push for statehood or negotiate self-government?",
  "prairie",
);
add(
  "canada",
  "win",
  1816,
  "Canada annexed",
  2,
  4,
  "#2d7390",
  "Britain withdraws from the northern colonies. The new union faces competing demands over language, religion and representation.",
  "canada",
);
add(
  "free",
  "rupert",
  1850,
  "Northern free states",
  1,
  5,
  teal,
  "Three new free states gain six Senate seats. Southern leaders demand stronger guarantees for slavery as the balance in Congress shifts.",
);
add(
  "home",
  "rupert",
  1851,
  "Métis self-rule",
  2,
  5,
  teal,
  "A Red River assembly wins the right to govern local land and language policy. Statehood is postponed.",
);
add(
  "crisis",
  "free",
  1856,
  "Early secession crisis",
  1,
  6,
  teal,
  "A coalition of slaveholding states threatens to leave the Union four years before Lincoln’s election. The new northern senators oppose further concessions.",
);
add(
  "republic",
  "home",
  1869,
  "Métis republic",
  2,
  6,
  teal,
  "Red River delegates secure independence by treaty. Manitoba stands in for the new republic on this map.",
  "metis",
);
add(
  "qc",
  "canada",
  1838,
  "Quebec independence",
  2,
  7,
  "#2d7390",
  "A constitutional convention recognizes an independent Quebec. The rest of the northern union remains intact.",
  "quebec",
);
add(
  "bilingual",
  "canada",
  1840,
  "Bilingual federation",
  1,
  7,
  "#2d7390",
  "A constitutional amendment protects French-language courts and schools. Quebec remains in the federation.",
);
otl(
  "cession",
  1848,
  "Mexican Cession",
  4,
  "The Treaty of Guadalupe Hidalgo ends the Mexican-American War. The acquisition of western lands intensifies the dispute over the expansion of slavery.",
);
add(
  "mex",
  "cession",
  1848,
  "All Mexico movement",
  -1,
  7,
  rust,
  "The movement to annex all of Mexico wins a congressional majority. The terms of admission become the central dispute.",
  "mexico",
);
add(
  "keeps",
  "cession",
  1848,
  "Mexico keeps the West",
  -2,
  7,
  rust,
  "A limited peace settlement leaves the Pacific Southwest outside the Union. The map approximates the cession with whole modern states.",
  "west",
);
add(
  "grad",
  "mex",
  1854,
  "Territorial government",
  -2,
  8,
  rust,
  "Congress delays full representation. Territorial leaders organize a campaign for equal political rights.",
);
add(
  "equal",
  "mex",
  1854,
  "Equal admission",
  -1,
  8,
  rust,
  "New delegations enter Congress. A bilingual coalition demands federal guarantees for local civil law.",
);
otl(
  "lincoln",
  1860,
  "Lincoln elected",
  6,
  "Lincoln wins a four-way presidential race. Secession begins in December.",
  1860,
);
otl(
  "civil",
  1861,
  "Civil War begins",
  8,
  "The attack on Fort Sumter begins the Civil War. In the original timeline the Union survives and slavery is abolished.",
);
add(
  "conf",
  "civil",
  1865,
  "Confederate separation",
  1,
  9,
  violet,
  "A negotiated settlement leaves eleven states outside the Union and slavery intact there. Political conflict continues over emancipation and the border.",
  "south",
);
add(
  "reunion",
  "conf",
  1880,
  "Reunification talks",
  1,
  10,
  violet,
  "Economic isolation brings both governments to negotiations. Abolition and equal citizenship become conditions of reunion.",
);
add(
  "divide",
  "conf",
  1880,
  "Permanent division",
  2,
  10,
  violet,
  "Two separate governments build competing institutions. The border remains in place into the twentieth century.",
);
otl(
  "wilson",
  1912,
  "Wilson elected",
  10,
  "Republicans split between Taft and Roosevelt. Woodrow Wilson wins the presidency.",
  1912,
);
add(
  "teddy",
  "wilson",
  1912,
  "Roosevelt wins",
  -1,
  11,
  blue,
  "The Progressive ticket takes the White House. Its leaders must decide whether to reunite with the Republicans.",
);
add(
  "third",
  "teddy",
  1916,
  "Three-party system",
  -2,
  12,
  blue,
  "Progressives keep their own ballot line. Coalition agreements become a regular part of congressional elections.",
  "same",
  { sim: 1912 },
);
add(
  "merge",
  "teddy",
  1916,
  "Republican reunion",
  -1,
  12,
  blue,
  "Roosevelt negotiates a joint ticket and the two wings of the party reunite.",
);
otl(
  "watergate",
  1974,
  "Nixon resigns",
  12,
  "Gerald Ford becomes president following Nixon’s resignation. The scandal opens a debate about electoral reform.",
);
add(
  "reform",
  "watergate",
  1975,
  "Proportional reform",
  1,
  13,
  violet,
  "Reformers secure a proportional House system. Smaller parties can now win representation without carrying whole districts.",
  "same",
  { sim: 1974 },
);
otl(
  "today",
  2024,
  "2024 election",
  14,
  "Donald Trump wins the Electoral College. Explore a different electoral system in the party simulator.",
  2024,
);
add(
  "six",
  "today",
  2025,
  "Six-party realignment",
  -1,
  15,
  rust,
  "A new electoral system lets factions leave both major parties and compete on separate tickets.",
  "same",
  { sim: 2024 },
);
const key = "aae-tree-v1";
let custom = JSON.parse(localStorage.getItem(key) || "[]");
nodes.push(...custom);
const get = (id) => nodes.find((n) => n.id === id),
  children = (n) => nodes.filter((a) => a.parent === n.id);
function lineage(n) {
  const a = [];
  while (n) {
    a.unshift(n);
    n = get(n.parent);
  }
  return a;
}
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
let current = get(location.hash.slice(1)) || get("rupert"),
  scale = 1,
  folded = new Set(),
  geos = [];
const vp = $("viewport"),
  graph = $("graph");
const X = (n) => 510 + n.x * 202,
  Y = (n) => 78 + n.y * 111;
function draw() {
  const shown = nodes.filter((n) =>
    lineage(n).every((a) => a.otl || !folded.has(a.parent)),
  );
  const h = Math.max(...shown.map(Y)) + 78,
    w = 1020;
  graph.style.transform = "scale(" + scale + ")";
  $("plane").style.cssText =
    "width:" + w * scale + "px;height:" + h * scale + "px;margin:auto";
  let lines = "",
    cards = "";
  for (const n of shown) {
    const p = get(n.parent),
      x = X(n),
      y = Y(n),
      c = n.color;
    if (p) {
      const a = X(p),
        b = Y(p),
        mid = b + 55;
      let path =
        "M" + a + " " + (b + 38) + " V" + mid + " H" + x + " V" + (y - 38);
      if (n.y - p.y > 1 && (!n.otl || a !== x)) {
        const lane = p.otl ? (x > a ? 611 : 409) : a > 510 ? 1015 : 5;
        const offset = p.otl ? 10 : -10;
        path =
          "M" +
          a +
          " " +
          (b + 38) +
          " V" +
          (mid + offset) +
          " H" +
          lane +
          " V" +
          (y - 56 + offset) +
          " H" +
          x +
          " V" +
          (y - 38);
      }
      lines +=
        '<path d="' +
        path +
        '" fill="none" stroke="' +
        c +
        '" stroke-linejoin="round" stroke-width="' +
        (n.otl ? 4 : 2.4) +
        '"/>';
    }
    const pos = "--c:" + c + ";left:" + (x - 92) + "px;top:" + (y - 38) + "px";
    cards +=
      '<button data-id="' +
      n.id +
      '" style="' +
      pos +
      '" class="node ' +
      (n.otl ? "otl " : "") +
      (n === current ? "active" : "") +
      '" aria-pressed="' +
      (n === current) +
      '"><b>' +
      n.year +
      (n.otl ? "　·　OTL" : "") +
      "</b><span>" +
      esc(n.title) +
      "</span></button>";
    if (children(n).some((a) => !a.otl))
      cards +=
        '<button class="fold" data-fold="' +
        n.id +
        '" aria-label="Toggle branches of ' +
        esc(n.title) +
        '" aria-expanded="' +
        !folded.has(n.id) +
        '" style="--c:' +
        c +
        ";left:" +
        (x + 58) +
        "px;top:" +
        (y - 32) +
        'px">' +
        (folded.has(n.id) ? "+" : "−") +
        "</button>";
  }
  graph.innerHTML =
    '<svg width="' + w + '" height="' + h + '">' + lines + "</svg>" + cards;
  $("reset").textContent = Math.round(scale * 100) + "%";
}
function map(n) {
  const edits = lineage(n).flatMap((a) => regions[a.change][1]);
  let count = 0,
    population = 0;
  const paths = geos
    .map(([id, d, pop]) => {
      const base = id.startsWith("US-");
      let member = base;
      for (const e of edits)
        if (id.startsWith(e.replace(/^-/, ""))) member = !e.startsWith("-");
      if (member) {
        count++;
        population += pop;
      }
      const fill = member
        ? base
          ? "#345878"
          : "#159485"
        : base
          ? "#cc7957"
          : "#d1d8d7";
      return (
        '<path d="' +
        d +
        '" fill="' +
        fill +
        '"><title>' +
        id +
        "</title></path>"
      );
    })
    .join("");
  return (
    '<svg class="map" viewBox="0 0 420 278" role="img" aria-label="Modern border comparison" stroke="white" stroke-width=".65" fill-rule="evenodd">' +
    paths +
    '</svg><small><b style="color:#345878">■ U.S.</b>　<b style="color:#10776d">■ Added</b>　<b style="color:#ad4e37">■ Removed</b></small><small><b>Modern footprint · ' +
    (population / 1e6).toFixed(1) +
    "M people</b><br>" +
    count +
    " present-day regions, including DC. Borders are approximate.</small>"
  );
}
function entry(n) {
  return (
    '<div class="kicker" style="--c:' +
    n.color +
    '">' +
    n.year +
    "　/　" +
    (n.otl
      ? "Original timeline"
      : n.user
        ? "Your branch"
        : "Alternate history") +
    "</div><h2>" +
    esc(n.title) +
    "</h2><p>" +
    esc(n.story) +
    "</p>" +
    map(n)
  );
}
function details() {
  const path = lineage(current),
    next = children(current);
  $("details").innerHTML =
    '<div class="route">' +
    path
      .filter((a, i) => !a.otl || !path[i + 1]?.otl)
      .map(
        (a) =>
          '<button data-id="' +
          a.id +
          '" title="' +
          esc(a.title) +
          '">' +
          a.year +
          "</button>",
      )
      .join(" › ") +
    "</div>" +
    entry(current) +
    (next.length
      ? "<h3>What happens next?</h3>" +
        next
          .map(
            (a) =>
              '<button class="next" style="--c:' +
              a.color +
              '" data-id="' +
              a.id +
              '"><b>' +
              a.year +
              "</b>" +
              esc(a.title) +
              "</button>",
          )
          .join("")
      : "<h3>Continue this timeline</h3>") +
    '<button class="next" id="extend">＋ Create a branch here</button>' +
    (current.sim
      ? '<a class="link" href="simulator.html?timeline=' +
        current.sim +
        '">Explore the ' +
        current.sim +
        " party model →</a>"
      : "") +
    '<a class="link" href="studio.html#/' +
    Math.min(2024, Math.max(1788, Math.floor(current.year / 4) * 4)) +
    '">Open historical election baseline →</a>';
  $("extend").onclick = edit;
  $("details").scrollTop = 0;
}
function options(sel, n) {
  sel.replaceChildren(
    ...nodes
      .slice()
      .sort((a, b) => a.year - b.year)
      .map((a) => new Option(a.year + " · " + a.title, a.id)),
  );
  sel.value = n.id;
}
function focus(n) {
  vp.scrollLeft = X(n) * scale - vp.clientWidth / 2;
  vp.scrollTop = Y(n) * scale - vp.clientHeight * 0.46;
}
function select(n, center = true) {
  current = n;
  lineage(n)
    .slice(0, -1)
    .forEach((a) => folded.delete(a.id));
  history.replaceState(null, "", "#" + n.id);
  $("jump").value = n.id;
  draw();
  details();
  if (center) focus(n);
}
$("jump").onchange = (e) => select(get(e.target.value));
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-id],[data-fold]");
  if (!b) return;
  if (b.dataset.id) {
    select(get(b.dataset.id), !graph.contains(b));
    if (innerWidth <= 850)
      $("details").scrollIntoView({ behavior: "smooth", block: "start" });
  } else {
    const id = b.dataset.fold;
    if (folded.has(id)) folded.delete(id);
    else {
      folded.add(id);
      const child = lineage(current).find((a) => a.parent === id);
      if (child && !child.otl) select(get(id), false);
    }
    draw();
  }
});
let drag;
vp.onpointerdown = (e) => {
  if (e.target.closest("button") || e.pointerType === "touch" || e.button !== 0)
    return;
  drag = [e.clientX + vp.scrollLeft, e.clientY + vp.scrollTop];
  vp.setPointerCapture(e.pointerId);
};
vp.onpointermove = (e) => {
  if (drag) {
    vp.scrollLeft = drag[0] - e.clientX;
    vp.scrollTop = drag[1] - e.clientY;
  }
};
vp.onlostpointercapture = () => (drag = null);
function zoom(value) {
  const x = (vp.scrollLeft + vp.clientWidth / 2) / scale,
    y = (vp.scrollTop + vp.clientHeight / 2) / scale;
  scale = Math.min(1.8, Math.max(0.32, value));
  draw();
  vp.scrollLeft = x * scale - vp.clientWidth / 2;
  vp.scrollTop = y * scale - vp.clientHeight / 2;
}
$("minus").onclick = () => zoom(scale / 1.2);
$("plus").onclick = () => zoom(scale * 1.2);
$("reset").onclick = () => zoom(vp.clientWidth / 1020);
vp.addEventListener(
  "wheel",
  (e) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      zoom(scale * Math.exp(-e.deltaY * 0.003));
    }
  },
  { passive: false },
);
$("compare").onclick = () => {
  const pair = $("pair");
  pair.replaceChildren();
  const original = lineage(current)
    .filter((a) => a.otl)
    .at(-1);
  for (const node of [
    current === original ? get("rupert") : original,
    current,
  ]) {
    const section = document.createElement("section"),
      sel = document.createElement("select"),
      box = document.createElement("div");
    section.className = "entry";
    options(sel, node);
    sel.setAttribute("aria-label", "Choose a timeline");
    sel.onchange = () => (box.innerHTML = entry(get(sel.value)));
    sel.onchange();
    section.append(sel, box);
    pair.append(section);
  }
  $("comparison").showModal();
};
function edit() {
  $("edit").reset();
  $("year").min = current.year;
  $("year").value = current.year + 1;
  $("from").textContent =
    "Branching from " + current.year + " · " + current.title;
  $("editor").showModal();
}
$("create").onclick = edit;
for (const [id, [title]] of Object.entries(regions))
  $("territory").add(new Option(title, id));
$("edit").onsubmit = (e) => {
  e.preventDefault();
  let y = current.y + 1,
    x;
  while (x === undefined) {
    x = (current.x < 0 ? [-1, -2, 1, 2] : [1, 2, -1, -2]).find(
      (k) => !nodes.some((a) => a.y === y && a.x === k),
    );
    if (x === undefined) y++;
  }
  const n = {
    id: "user" + Date.now(),
    parent: current.id,
    year: +$("year").value,
    title: $("name").value,
    story: $("story").value,
    x,
    y,
    color: "#745395",
    user: true,
    change: $("territory").value,
  };
  custom.push(n);
  nodes.push(n);
  localStorage.setItem(key, JSON.stringify(custom));
  $("editor").close();
  options($("jump"), n);
  select(n);
};
function project([lon, lat]) {
  const r = Math.PI / 180,
    t = (lon + 99) * r * 0.65,
    rho = 751 - 6.6 * lat;
  return (
    (210 + rho * Math.sin(t)).toFixed(1) +
    "," +
    (rho * Math.cos(t) - 331).toFixed(1)
  );
}
options($("jump"), current);
scale = Math.max(0.67, Math.min(1.1, vp.clientWidth / 1020));
draw();
details();
vp.scrollLeft =
  innerWidth <= 850
    ? 510 * scale - vp.clientWidth / 2
    : (vp.scrollWidth - vp.clientWidth) / 2;
if (location.hash) focus(current);
fetch("data/north_america.json")
  .then((r) => r.json())
  .then((data) => {
    geos = data.features.map(({ geometry: g, properties: p }) => {
      const rings = g.type === "Polygon" ? g.coordinates : g.coordinates.flat();
      return [
        p.id,
        rings
          .map(
            (r) =>
              "M" +
              r.map(([x, y]) => project([x > 0 ? x - 360 : x, y])).join("L") +
              "Z",
          )
          .join(""),
        p.pop,
      ];
    });
    details();
  });
