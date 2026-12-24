// Freeze "The 18 regions": the default Build from data map with one hand edit (MOVES), and names and capitals picked by hand.
// Serve the repository root on port 8652, then run: node scripts/build_regions18.js
// Needs Playwright and Chromium, and data/regions.json from scripts/build_regions.py. Writes data/regions18.json.
// Each entry: capital county FIPS (its region takes the entry), region name, capital, description.
const NAMED = [
  ["06037", "Southern California", "Los Angeles", "Los Angeles, San Diego and the Central Valley from Fresno south, with Las Vegas. The most Hispanic region."],
  ["02020", "Alaska", "Anchorage", "On its own. The largest Native American share by far, and one resident per square mile."],
  ["12095", "Peninsular Florida", "Orlando", "Florida from Jacksonville south. The Panhandle and Tallahassee group with the Deep South instead."],
  ["37183", "Carolina", "Raleigh", "Both Carolinas, nearly complete, plus Richmond and Norfolk. The most Scotch-Irish ancestry."],
  ["25025", "New England", "Boston", "The classic region minus Connecticut’s Fairfield and New Haven counties. The most Irish and French Canadian ancestry."],
  ["21067", "Appalachia", "Lexington", "Most of Kentucky and West Virginia with East Tennessee, southwest Virginia and Cincinnati. The most people who call their ancestry “American.”"],
  ["35001", "Southwest", "Albuquerque", "Arizona, Colorado and most of New Mexico. The largest Native American share outside Alaska."],
  ["55079", "Upper Lakes", "Milwaukee", "Minnesota, Wisconsin, Chicago and northern Iowa. The most Norwegian ancestry."],
  ["49035", "Intermountain West", "Salt Lake City", "Utah, Idaho and western Montana with Spokane. The most English ancestry, and the youngest."],
  ["36061", "Greater New York", "New York", "New York, northern and central New Jersey, Philadelphia and the Connecticut coast. The densest region."],
  ["29510", "Heartland", "St. Louis", "St. Louis, Kansas City, Indianapolis and downstate Illinois. Heavily German, with low home prices."],
  ["48453", "Greater Texas", "Austin", "Texas without its northeast corner, plus the edge of New Mexico."],
  ["31055", "Great Plains", "Omaha", "Nebraska, the Dakotas and most of Kansas, with western Iowa and eastern Montana. The most German and Czech ancestry."],
  ["05119", "Arklatex", "Little Rock", "Louisiana, Arkansas, Oklahoma and northeast Texas. The lowest incomes and home prices of the 18."],
  ["39035", "Steel Belt", "Cleveland", "Michigan, northern and central Ohio and western Pennsylvania. Strong Polish and Dutch ancestry."],
  ["13121", "Deep South", "Atlanta", "Georgia, Alabama, most of Mississippi, and Tennessee west of the mountains. The largest Black population share."],
  ["06075", "Pacific Coast", "San Francisco", "The Bay Area to Seattle, with Hawaii. The highest incomes and home values, and the largest Asian share."],
  ["24510", "Mid-Atlantic", "Baltimore", "Washington, Baltimore, most of Pennsylvania east of the mountains, and upstate New York."],
];
// The one hand edit. The recipe puts San Jose and its neighbors with Los Angeles; they belong with San Francisco.
// San Mateo, Santa Clara, Santa Cruz, San Benito, San Joaquin, Stanislaus, Merced and Calaveras counties.
const MOVES = [["06075", ["06081", "06085", "06087", "06069", "06077", "06099", "06047", "06009"]]];
const { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch(),
    page = await browser.newPage({ ignoreHTTPSErrors: true });
  await page.goto("http://localhost:8652/nation.html?preset=data");
  await page.waitForFunction("engine && owner.length");
  const map = await page.evaluate(() => ({ a: engine.build(DATA_RECIPE.slice(0, 5).map((v) => v / 50), 18, DATA_RECIPE[5] / 100), fips: rows.map((c) => c.f) }));
  await browser.close();
  for (const [home, counties] of MOVES) for (const f of counties) map.a[map.fips.indexOf(f)] = map.a[map.fips.indexOf(home)];
  const slot = NAMED.map(([f]) => map.a[map.fips.indexOf(f)]);
  if (new Set(slot).size !== 18) throw Error("Two capitals share a region: " + slot);
  const out = { a: map.a.map((k) => slot.indexOf(k)), regions: NAMED.map(([fips, name, capital, about]) => ({ name, capital, fips, about })) };
  require("fs").writeFileSync("data/regions18.json", JSON.stringify(out));
  console.log("18 regions,", out.a.length, "counties");
})();
