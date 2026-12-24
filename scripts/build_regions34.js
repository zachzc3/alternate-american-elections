// Divide "The 18 regions" into 34: the same recipe, never crossing an existing border, with names and capitals picked by hand.
// Serve the repository root on port 8652, then run: node scripts/build_regions34.js
// Run scripts/build_regions18.js first. Needs Playwright and Chromium. Writes data/regions34.json.
// Each entry: capital county FIPS (its subregion takes the entry), name, capital, description. Regions not listed stay whole.
const NAMED = [
  ["37119", "Carolina Core", "Charlotte", "All of South Carolina and most of North Carolina."],
  ["51760", "Tidewater", "Richmond", "Richmond, Norfolk and Virginia Beach, with a corner of North Carolina."],
  ["47093", "Southern Highlands", "Knoxville", "East Tennessee, eastern Kentucky, southwest Virginia and most of West Virginia."],
  ["21111", "Ohio Valley", "Louisville", "Louisville, Lexington, Cincinnati and Dayton."],
  ["04013", "Desert Southwest", "Phoenix", "Arizona and most of New Mexico, with southern Colorado."],
  ["08031", "Front Range", "Denver", "Denver, Colorado Springs, Fort Collins and the mountains to their west."],
  ["55079", "Dairyland", "Milwaukee", "Most of Wisconsin, Michigan’s Upper Peninsula, and Des Moines with northern and eastern Iowa."],
  ["17031", "Chicagoland", "Chicago", "Chicago and its suburbs, into Indiana and Wisconsin."],
  ["27053", "North Star", "Minneapolis", "Nearly all of Minnesota, with Fargo and northwest Wisconsin."],
  ["49035", "Deseret", "Salt Lake City", "Utah with southern Idaho and much of Wyoming."],
  ["16001", "Northern Rockies", "Boise", "Boise, Spokane and most of Montana."],
  ["42101", "Philadelphia Corridor", "Philadelphia", "Philadelphia, most of New Jersey, New York’s northern suburbs and the Connecticut coast."],
  ["36061", "New York City", "New York", "All five boroughs and Long Island, with New Jersey’s Hudson and Bergen counties."],
  ["29510", "Gateway", "St. Louis", "St. Louis, Kansas City and Springfield, with much of downstate Illinois."],
  ["18097", "Hoosierland", "Indianapolis", "Most of Indiana, with east-central Illinois."],
  ["48141", "Borderlands", "El Paso", "The Rio Grande from El Paso to Brownsville, with Corpus Christi, Lubbock and the Panhandle."],
  ["48453", "Texas Triangle", "Austin", "Dallas, Houston, San Antonio and Austin."],
  ["20173", "Central Plains", "Wichita", "Most of Kansas and Nebraska, without Omaha and Lincoln."],
  ["31055", "Northern Plains", "Omaha", "The Dakotas with Omaha, Lincoln, western Iowa and eastern Montana."],
  ["40109", "Ozark Plains", "Oklahoma City", "Most of Oklahoma, nearly all of Arkansas, and northeast Texas."],
  ["22071", "Bayou Country", "New Orleans", "All of Louisiana, with Beaumont and a strip of Mississippi."],
  ["26163", "Auto Belt", "Detroit", "Michigan’s Lower Peninsula, with Toledo."],
  ["39035", "Steel Valley", "Cleveland", "Cleveland, Columbus and Pittsburgh."],
  ["01073", "Magnolia", "Birmingham", "Alabama, most of Mississippi, and Tennessee from Memphis to Chattanooga."],
  ["13121", "Peach State", "Atlanta", "Nearly all of Georgia, with Tallahassee."],
  ["06075", "Northern California", "San Francisco", "San Francisco, Oakland, San Jose and Sacramento, with Stockton and Modesto."],
  ["53033", "Cascadia", "Seattle", "Seattle, Portland and Reno, with the northern edge of California."],
  ["15003", "Hawaii", "Honolulu", "On its own at this level. Nearly half of residents are Asian or Pacific Islander."],
  ["42043", "Susquehanna", "Harrisburg", "Upstate New York, eastern and central Pennsylvania outside Philadelphia, Delaware and the Eastern Shore."],
  ["11001", "Chesapeake", "Washington", "Washington, Baltimore and Northern Virginia."],
];
// The one hand edit at this level. The recipe puts Staten Island with New Jersey and Philadelphia; it belongs with New York City.
const MOVES = [["36061", ["36085"]]];
const fs = require("fs"),
  { chromium } = require("playwright");
(async () => {
  const top = JSON.parse(fs.readFileSync("data/regions18.json")),
    browser = await chromium.launch(),
    page = await browser.newPage({ ignoreHTTPSErrors: true });
  await page.goto("http://localhost:8652/nation.html?preset=data");
  await page.waitForFunction("engine && owner.length");
  const map = await page.evaluate((a) => ({ a: engine.split(DATA_RECIPE.slice(0, 5).map((v) => v / 50), 34, DATA_RECIPE[5] / 100, a), fips: rows.map((c) => c.f) }), top.a);
  await browser.close();
  const at = (f) => map.fips.indexOf(f);
  for (const [home, counties] of MOVES) for (const f of counties) map.a[at(f)] = map.a[at(home)];
  const regions = NAMED.map(([fips, name, capital, about]) => ({ name, capital, fips, about, parent: top.a[at(fips)] })),
    whole = top.regions.map((r, parent) => ({ ...r, parent })).filter((r) => new Set(map.a.filter((_, i) => top.a[i] === r.parent)).size === 1);
  const list = [...regions, ...whole].sort((p, q) => p.parent - q.parent),
    slot = list.map((r) => map.a[at(r.fips)]);
  if (list.length !== 34 || new Set(slot).size !== 34) throw Error("Each subregion needs exactly one entry: " + slot);
  fs.writeFileSync("data/regions34.json", JSON.stringify({ a: map.a.map((k) => slot.indexOf(k)), regions: list }));
  console.log("34 regions, whole:", whole.map((r) => r.name).join(", "));
})();
