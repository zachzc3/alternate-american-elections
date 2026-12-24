// Freeze "The 18 regions": the default Build from data map, with names and capitals picked by hand.
// Serve the repository root on port 8652, then run: node scripts/build_regions18.js
// Needs Playwright and Chromium, and data/regions.json from scripts/build_regions.py. Writes data/regions18.json.
// Each entry: capital county FIPS (its region takes the entry), region name, capital, description.
const NAMED = [
  ["26163", "Greater Michigan", "Detroit", "Michigan plus the Toledo area, with the country’s strongest Dutch and Polish mix."],
  ["49035", "Deseret", "Salt Lake City", "Utah, southern Idaho and western Wyoming, named for the state Mormon settlers proposed in 1849. The most English ancestry of any region, and the youngest."],
  ["36061", "Greater New York", "New York", "New York City, Long Island and northern New Jersey. By far the densest region."],
  ["12095", "Peninsular Florida", "Orlando", "Florida from Jacksonville south. The Panhandle and Tallahassee group with Georgia and Alabama instead."],
  ["37183", "Carolina", "Raleigh", "Nearly all of both Carolinas plus southeastern Virginia. Scotch-Irish roots and a large Black population."],
  ["42003", "Steel Valley", "Pittsburgh", "Western Pennsylvania with northern and central Ohio. German, Irish and Italian ancestry, and low home prices."],
  ["25025", "New England", "Boston", "The classic region, minus Connecticut’s three western counties. The most Irish and French Canadian ancestry."],
  ["24510", "Chesapeake", "Baltimore", "Washington, Baltimore and Richmond. The highest incomes and the most college degrees."],
  ["42101", "Mid-Atlantic", "Philadelphia", "Eastern Pennsylvania, upstate New York, Delaware, southern New Jersey and western Connecticut. The most Italian ancestry."],
  ["31055", "Corn Belt", "Omaha", "Iowa, Nebraska, downstate Illinois and most of the Dakotas, reaching into Montana. German, Czech and Danish roots."],
  ["39061", "Ohio Valley", "Cincinnati", "Most of Indiana with southwestern Ohio and about half of Kentucky."],
  ["40143", "Ozark Plains", "Tulsa", "Missouri, Oklahoma, Arkansas and eastern Kansas. Low home prices and one of the larger Native American shares."],
  ["22071", "Gulf South", "New Orleans", "Louisiana, Mississippi and Alabama, reaching up to Memphis. The lowest incomes of the 18."],
  ["13121", "Appalachian South", "Atlanta", "Georgia, Tallahassee and the mountains from Tennessee to West Virginia. Many residents call their ancestry simply “American.”"],
  ["48453", "Greater Texas", "Austin", "Texas with eastern New Mexico. The most Hispanic region, just ahead of California."],
  ["55079", "Upper Lakes", "Milwaukee", "Minnesota, Wisconsin and Chicagoland. Norwegian, Swedish and Polish ancestry stand out."],
  ["06067", "Greater California", "Sacramento", "California without its far north, plus Las Vegas and Hawaii. The highest home values and the largest Asian share."],
  ["08031", "Outer West", "Denver", "Seattle, Portland, Denver, Phoenix and Alaska, wrapped around Deseret. The largest Native American share."],
];
const { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch(),
    page = await browser.newPage({ ignoreHTTPSErrors: true });
  await page.goto("http://localhost:8652/nation.html?preset=data");
  await page.waitForFunction("engine && owner.length");
  const map = await page.evaluate(() => ({ a: engine.build(DATA_RECIPE.slice(0, 4).map((v) => v / 50), 18, DATA_RECIPE[4] / 100), fips: rows.map((c) => c.f) }));
  await browser.close();
  const slot = NAMED.map(([f]) => map.a[map.fips.indexOf(f)]);
  if (new Set(slot).size !== 18) throw Error("Two capitals share a region: " + slot);
  const out = { a: map.a.map((k) => slot.indexOf(k)), regions: NAMED.map(([fips, name, capital, about]) => ({ name, capital, fips, about })) };
  require("fs").writeFileSync("data/regions18.json", JSON.stringify(out));
  console.log("18 regions,", out.a.length, "counties");
})();
