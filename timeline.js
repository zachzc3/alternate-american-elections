const $ = (id) => document.getElementById(id);
const gold = "#a46d15",
  teal = "#10766d",
  blue = "#376398",
  rust = "#ad4e37",
  violet = "#73579f";
const regions = {
  same: ["Keep inherited borders", []],
  canada1775: ["Add Quebec and Ontario", ["CA-QC", "CA-ON"]],
  maritimes: ["Add the Maritime provinces", ["CA-NS", "CA-NB", "CA-PE"]],
  noPurchase: [
    "Exclude the Louisiana core",
    "LA AR MO IA MN ND SD NE KS OK MT WY CO".split(" ").map((k) => "-US-" + k),
  ],
  orleans: ["Add Louisiana", ["US-LA"]],
  northeast: [
    "Separate New England and New York",
    "ME NH VT MA RI CT NY".split(" ").map((k) => "-US-" + k),
  ],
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
  "colonies",
  1607,
  "Jamestown founded",
  0,
  "English settlers establish Jamestown in Virginia. In the decades that follow, colonial lawmakers gradually make racial slavery hereditary. What if the colonies had rejected it from the beginning?",
);
add(
  "no-slavery",
  "colonies",
  1619,
  "No slavery",
  -1,
  1,
  violet,
  "In this scenario, the mainland colonies prohibit owning people and enforce that ban. Far fewer Africans are forcibly transported here. The Black population could be considerably smaller than in the original timeline, but free migration and subsequent generations would also shape it.",
);
add(
  "free-farms",
  "no-slavery",
  1700,
  "A society of small farms",
  -2,
  2,
  violet,
  "Without enslaved plantation labor, tobacco growers rely on family farms and paid workers. By independence, the South has fewer large estates. What becomes of the planter elite’s political influence?",
);
add(
  "free-ports",
  "no-slavery",
  1700,
  "Free Atlantic ports",
  -1,
  2,
  violet,
  "Charleston and Philadelphia offer free Black sailors, artisans and merchants the right to settle and own property. Their communities attract more voluntary migration than in the small-farm branch.",
);
otl(
  "revolution",
  1775,
  "Revolution begins",
  2,
  "Congress appeals to the inhabitants of Quebec. In the original timeline the Continental Army fails to take Quebec City and the province stays under British rule.",
);
add(
  "canada-revolution",
  "revolution",
  1775,
  "Canada joins the Revolution",
  1,
  3,
  teal,
  "Before independence, Congress promises protection for Catholic worship and French civil law. Delegates from the Province of Quebec join the rebellion. Modern Quebec and Ontario approximate the northern territory.",
  "canada1775",
);
add(
  "french-union",
  "canada-revolution",
  1787,
  "Bilingual constitution",
  1,
  4,
  teal,
  "Quebec’s delegates demand that federal laws be issued in French and English. Ratification hinges on whether provinces may keep their own civil codes.",
);
add(
  "atlantic-union",
  "canada-revolution",
  1783,
  "Maritimes join too",
  2,
  4,
  teal,
  "With Quebec in the rebellion, Britain loses its hold on the Atlantic colonies at the peace talks. Halifax becomes a rival to Boston for northern trade.",
  "maritimes",
);

otl(
  "start",
  1776,
  "Independence",
  4,
  "Thirteen colonies declare independence from Britain. A new republic begins along the Atlantic coast.",
);
otl(
  "constitution",
  1789,
  "Constitution in force",
  5,
  "The first federal government under the Constitution takes office. States share power with a new national government.",
);

otl(
  "purchase",
  1803,
  "Louisiana Purchase",
  6,
  "France sells Louisiana to the United States for $15 million. The treaty transfers French claims, while Indigenous nations retain control across much of the interior.",
);
add(
  "no-purchase",
  "purchase",
  1803,
  "No Louisiana Purchase",
  -1,
  7,
  rust,
  "Napoleon rejects the American offer. Western farmers still need New Orleans to ship their crops. The map uses whole modern states to approximate the land outside the U.S., including some states only partly in the purchase.",
  "noPurchase",
);
add(
  "port-only",
  "no-purchase",
  1804,
  "A port-only deal",
  -2,
  8,
  rust,
  "Jefferson buys New Orleans and its approaches. The map uses modern Louisiana as a proxy. Congress must negotiate river access with its neighbors instead of organizing the interior into states.",
  "orleans",
);
add(
  "mississippi",
  "no-purchase",
  1812,
  "A Mississippi frontier",
  -1,
  8,
  rust,
  "A navigation treaty gives American farmers access to the Gulf without a land sale. An independent commercial network grows along the western bank, and Congress faces fewer western statehood petitions.",
);

otl(
  "war",
  1812,
  "War of 1812",
  8,
  "The United States declares war on Britain. In the original timeline the Treaty of Ghent largely restores the prewar borders. What if the peace settlement had gone differently?",
);
add(
  "brit",
  "war",
  1815,
  "British victory",
  -1,
  9,
  blue,
  "Britain enters peace negotiations with the upper hand. Indigenous negotiators seek guarantees against further U.S. expansion around the Great Lakes.",
);
add(
  "lakes",
  "brit",
  1817,
  "Great Lakes federation",
  -1,
  10,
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
  11,
  blue,
  "The federation stays outside the Civil War. Its neutrality complicates Union access to western railways and ports.",
);
add(
  "ally",
  "lakes",
  1861,
  "Alliance with the Union",
  -1,
  11,
  blue,
  "A trade agreement guarantees Union access to lake ports in exchange for formal recognition of the federation’s sovereignty.",
);
add(
  "win",
  "war",
  1815,
  "American victory",
  1,
  9,
  teal,
  "A different settlement at Ghent gives Washington leverage over Britain’s North American holdings. How far will the negotiators press their advantage?",
);
add(
  "rupert",
  "win",
  1816,
  "Rupert’s Land",
  1,
  10,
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
  10,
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
  11,
  teal,
  "Three new free states gain six Senate seats. Southern leaders demand stronger guarantees for slavery as the balance in Congress shifts.",
);
add(
  "home",
  "rupert",
  1851,
  "Métis self-rule",
  2,
  11,
  teal,
  "A Red River assembly wins the right to govern local land and language policy. Statehood is postponed.",
);
add(
  "crisis",
  "free",
  1856,
  "Early secession crisis",
  1,
  12,
  teal,
  "A coalition of slaveholding states threatens to leave the Union four years before Lincoln’s election. The new northern senators oppose further concessions.",
);
add(
  "republic",
  "home",
  1869,
  "Métis republic",
  2,
  12,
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
  13,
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
  13,
  "#2d7390",
  "A constitutional amendment protects French-language courts and schools. Quebec remains in the federation.",
);
otl(
  "cession",
  1848,
  "Mexican Cession",
  10,
  "The Treaty of Guadalupe Hidalgo ends the Mexican-American War. The acquisition of western lands intensifies the dispute over the expansion of slavery.",
);
add(
  "mex",
  "cession",
  1848,
  "All Mexico movement",
  -1,
  13,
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
  13,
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
  14,
  rust,
  "Congress delays full representation. Territorial leaders organize a campaign for equal political rights.",
);
add(
  "equal",
  "mex",
  1854,
  "Equal admission",
  -1,
  14,
  rust,
  "New delegations enter Congress. A bilingual coalition demands federal guarantees for local civil law.",
);

otl(
  "fugitive-act",
  1850,
  "Fugitive Slave Act",
  13,
  "The Compromise of 1850 strengthens federal enforcement of slavery in free states. Black communities, vigilance committees and abolitionists organize resistance to the capture of fugitives.",
);
add(
  "northern-separation",
  "fugitive-act",
  1854,
  "Northern separation",
  1,
  14,
  blue,
  "In this alternate crisis, resistance to the Fugitive Slave Act becomes a secession movement. The six New England states and New York leave together. Their convention faces a choice between independence and ties to British North America.",
  "northeast",
);
add(
  "northern-republic",
  "northern-separation",
  1855,
  "Northeastern republic",
  1,
  15,
  blue,
  "An independent republic refuses extradition under the Fugitive Slave Act. Boston and New York negotiate access to the Great Lakes. Without the breakaway states’ congressional seats, slaveholders gain influence in Washington.",
);
add(
  "northern-canada",
  "northern-separation",
  1867,
  "Northeast joins Canada",
  2,
  15,
  blue,
  "After a provisional union, the seven states enter Canadian Confederation as provinces. Their population shifts parliamentary power toward the Atlantic coast. Quebec seeks stronger language protections in return for its support.",
);

otl(
  "lincoln",
  1860,
  "Lincoln elected",
  16,
  "Lincoln wins a four-way presidential race. Secession begins in December.",
  1860,
);
otl(
  "civil",
  1861,
  "Civil War begins",
  17,
  "The attack on Fort Sumter begins the Civil War. In the original timeline the Union survives and slavery is abolished.",
);
add(
  "conf",
  "civil",
  1865,
  "Confederate separation",
  1,
  18,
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
  19,
  violet,
  "Economic isolation brings both governments to negotiations. Abolition and equal citizenship become conditions of reunion.",
);
add(
  "divide",
  "conf",
  1880,
  "Permanent division",
  2,
  19,
  violet,
  "Two separate governments build competing institutions. The border remains in place into the twentieth century.",
);
otl(
  "wilson",
  1912,
  "Wilson elected",
  19,
  "Republicans split between Taft and Roosevelt. Woodrow Wilson wins the presidency.",
  1912,
);
add(
  "teddy",
  "wilson",
  1912,
  "Roosevelt wins",
  -1,
  20,
  blue,
  "The Progressive ticket takes the White House. Its leaders must decide whether to reunite with the Republicans.",
);
add(
  "third",
  "teddy",
  1916,
  "Three-party system",
  -2,
  21,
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
  21,
  blue,
  "Roosevelt negotiates a joint ticket and the two wings of the party reunite.",
);

otl(
  "quotas",
  1924,
  "Johnson–Reed Act",
  20,
  "The Immigration Act of 1924 tightens the quotas introduced in 1921, favors northern and western Europe and largely excludes Asian immigration. Immigration continues, including from the Western Hemisphere.",
);
add(
  "no-johnson-reed",
  "quotas",
  1924,
  "No Johnson–Reed Act",
  1,
  21,
  teal,
  "Congress rejects the 1924 bill. The temporary 1921 quotas still matter, as do existing Asian exclusion laws. The next vote determines whether restrictions persist.",
);
add(
  "quotas-expire",
  "no-johnson-reed",
  1924,
  "Quotas expire",
  1,
  22,
  teal,
  "The temporary quotas lapse. More families from southern and eastern Europe settle in industrial cities before the Depression. The U.S. population could be larger by 1940, although jobs and passage costs still limit migration.",
);
add(
  "quotas-extended",
  "no-johnson-reed",
  1924,
  "1921 limits extended",
  2,
  22,
  teal,
  "Congress keeps the earlier formula. It permits more arrivals from southern and eastern Europe than Johnson–Reed would have allowed, but families still face long waits.",
);
otl(
  "reform-1965",
  1965,
  "Hart–Celler Act",
  23,
  "The Immigration and Nationality Act of 1965 phases out national-origins quotas and prioritizes family reunification and certain skills. It also introduces a numerical ceiling for the Western Hemisphere.",
);
add(
  "no-hart-celler",
  "reform-1965",
  1965,
  "No Hart–Celler Act",
  -1,
  24,
  violet,
  "The reform fails. The existing quota system still favors European origins. Without the new Western Hemisphere ceiling, migration from the Americas could follow a different course. Total immigration depends on what Congress does next.",
);
add(
  "lasting-quotas",
  "no-hart-celler",
  1980,
  "Quotas stay in place",
  -2,
  25,
  violet,
  "Assume Congress keeps the old quotas and adds tight limits across the Americas. Fewer people immigrate over subsequent decades. In this branch the U.S. has a smaller population and a higher non-Hispanic White share than in the original timeline. The size of either change is uncertain.",
);
add(
  "later-reform",
  "no-hart-celler",
  1980,
  "Delayed reform",
  -1,
  25,
  violet,
  "A later coalition abolishes national-origins quotas in favor of employment visas. Immigration rebounds, but different family networks shape where newcomers settle and which cities grow fastest.",
);

otl(
  "watergate",
  1974,
  "Nixon resigns",
  26,
  "Gerald Ford becomes president following Nixon’s resignation. The scandal opens a debate about electoral reform.",
);
add(
  "reform",
  "watergate",
  1975,
  "Proportional reform",
  1,
  27,
  violet,
  "Reformers secure a proportional House system. Smaller parties can now win representation without carrying whole districts.",
  "same",
  { sim: 1974 },
);
otl(
  "today",
  2024,
  "2024 election",
  28,
  "Donald Trump wins the Electoral College. Explore a different electoral system in the party simulator.",
  2024,
);
add(
  "six",
  "today",
  2025,
  "Six-party realignment",
  -1,
  29,
  rust,
  "A new electoral system lets factions leave both major parties and compete on separate tickets.",
  "same",
  { sim: 2024 },
);
const key = "aae-tree-v1";
let custom = JSON.parse(localStorage.getItem(key) || "[]");
// Restore pre-expansion saves relative to their parents, avoiding occupied slots.
for (const saved of custom) {
  const parent = nodes.find((n) => n.id === saved.parent);
  if (!parent) continue;
  saved.y = parent.y + 1;
  while (nodes.some((n) => n.y === saved.y && n.x === saved.x)) saved.y++;
  nodes.push(saved);
}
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
let current = get(location.hash.slice(1)) || get("canada-revolution"),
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
  const joinsCanada = lineage(n).some((a) => a.id === "northern-canada");
  const republic = lineage(n).some((a) => a.id === "northern-republic");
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
      const northeast = regions.northeast[1].includes("-" + id);
      const fill =
        !member && joinsCanada && (northeast || id.startsWith("CA-"))
          ? "#ad4e37"
          : !member && republic && northeast
            ? "#73579f"
            : member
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
    '</svg><small><b style="color:#345878">■ U.S.</b>　<b style="color:#10776d">■ Added</b>　<b style="color:#ad4e37">■ ' +
    (joinsCanada
      ? "Canada"
      : republic
        ? 'Outside U.S.</b>　<b style="color:#73579f">■ Republic'
        : "Removed") +
    "</b></small><small><b>Modern footprint · " +
    (population / 1e6).toFixed(1) +
    "M people</b><br>" +
    count +
    " present-day regions, including DC. Current population within approximate borders, not a demographic forecast.</small>"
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
    (current.year < 1788
      ? ""
      : '<a class="link" href="studio.html#/' +
        Math.min(2024, Math.max(1788, Math.floor(current.year / 4) * 4)) +
        '">Open historical election baseline →</a>');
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
