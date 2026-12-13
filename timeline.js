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
  cuba: ["Annex Cuba", ["CUB"]],
  isthmus: ["Annex Panama", ["PAN"]],
  central: ["Annex Nicaragua and Honduras", ["NIC", "HND"]],
  withdrawal: [
    "Recognize Central American independence",
    ["-NIC", "-HND", "-PAN"],
  ],
  texas: ["Independent Texas", ["-US-TX"]],
  pacific: ["Independent Pacific republic", ["-US-CA", "-US-OR", "-US-WA"]],
  empire: [
    "Admit Cuba, Puerto Rico, Hawaii and the Philippines",
    ["CUB", "PRI", "PHL", "US-HI"],
  ],
  commonwealth: ["Philippine independence", ["-PHL"]],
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

add(
  "labor",
  "no-slavery",
  1700,
  "Indentured labor",
  1,
  2,
  rust,
  "Planters recruit European workers under fixed-term contracts. Coercion and debt remain serious abuses. What happens when contracts expire?",
);
add(
  "german",
  "labor",
  1740,
  "German farm settlements",
  1,
  3,
  rust,
  "Land grants attract families from German-speaking Europe to the Piedmont. Many former contract workers settle inland, supporting towns and local mills.",
);
add(
  "irish",
  "labor",
  1847,
  "Irish port migration",
  2,
  3,
  rust,
  "During the Great Famine, shipping lines recruit Irish families for Southern ports. Urban employment grows faster than inland settlement.",
);
add(
  "industry",
  "no-slavery",
  1790,
  "Southern industry",
  2,
  4,
  blue,
  "With plantation agriculture less dominant, investors fund mills and transport. The outcome depends on capital, education and whether workers share in productivity gains.",
);
add(
  "birmingham",
  "industry",
  1871,
  "Birmingham steel boom",
  1,
  5,
  blue,
  "Coal and iron deposits attract new mills. Birmingham expands through paid industrial employment and draws workers from other regions.",
);
add(
  "charleston",
  "industry",
  1850,
  "Charleston trade hub",
  2,
  5,
  blue,
  "Rail and port investment link Charleston to the interior. Merchants finance manufacturing as trade expands beyond agricultural exports.",
);
add(
  "caribbean",
  "free-ports",
  1804,
  "Caribbean migration",
  -1,
  3,
  teal,
  "After Haitian independence, port cities welcome more Caribbean families and maritime workers. Free Black communities grow through migration and family formation.",
);
add(
  "merchants",
  "free-ports",
  1820,
  "Black merchant networks",
  -1,
  4,
  teal,
  "Black-owned shipping firms finance mutual aid, schools and credit associations across Atlantic ports. The model lets you vary migration and urban employment independently.",
);
add(
  "populism",
  "free-farms",
  1890,
  "Agrarian populism",
  -2,
  3,
  violet,
  "Smallholders organize rural credit unions and campaign against railroad monopolies. The region stays more rural, even as collective bargaining expands.",
);
add(
  "land-reform",
  "populism",
  1900,
  "Broad land ownership",
  -2,
  4,
  violet,
  "Public land policy favors family farms. Local tax revenue funds schools and extension programs. Test whether better productivity offsets slower urban growth.",
);
otl(
  "revolution",
  1775,
  "Revolution begins",
  6,
  "Congress appeals to the inhabitants of Quebec. In the original timeline the Continental Army fails to take Quebec City and the province stays under British rule.",
);
add(
  "canada-revolution",
  "revolution",
  1775,
  "Canada joins the Revolution",
  1,
  7,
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
  8,
  teal,
  "Quebec’s delegates demand that federal laws be issued in French and English. Ratification hinges on whether provinces may keep their own civil codes.",
);
add(
  "atlantic-union",
  "canada-revolution",
  1783,
  "Maritimes join too",
  2,
  8,
  teal,
  "With Quebec in the rebellion, Britain loses its hold on the Atlantic colonies at the peace talks. Halifax becomes a rival to Boston for northern trade.",
  "maritimes",
);

otl(
  "start",
  1776,
  "Independence",
  8,
  "Thirteen colonies declare independence from Britain. A new republic begins along the Atlantic coast.",
);
otl(
  "constitution",
  1789,
  "Constitution in force",
  9,
  "The first federal government under the Constitution takes office. States share power with a new national government.",
);

add(
  "parliament",
  "constitution",
  1789,
  "Parliamentary republic",
  1,
  10,
  blue,
  "In a different constitutional settlement, Congress selects the executive. A prime minister needs House confidence to govern, while the Senate retains a veto over legislation. Who forms a government when no party wins a majority?",
);
add(
  "coalition",
  "parliament",
  1796,
  "Coalition cabinet",
  1,
  11,
  blue,
  "Neither faction commands the House. A group of independents backs the Federalists in exchange for a narrower banking charter. A budget defeat could bring down the cabinet between elections.",
);
add(
  "confidence",
  "parliament",
  1796,
  "Minority government",
  2,
  11,
  blue,
  "The opposition agrees to support a budget without taking cabinet posts. Foreign policy splits the alliance, and the House can replace the prime minister only by electing a successor.",
);

otl(
  "tie",
  1800,
  "Jefferson–Burr tie",
  13,
  "Each elector casts two undifferentiated votes for different people. Jefferson and Burr tie at 73 votes. The House chooses Jefferson on its 36th ballot. In 1804 the Twelfth Amendment separates the two offices.",
);
add(
  "runner-up",
  "tie",
  1804,
  "Runner-up becomes VP",
  1,
  14,
  blue,
  "The Twelfth Amendment fails. Under Article II, the second-place finisher normally becomes vice president. Voters choose electors where state law allows. Party managers must coordinate those electors’ two votes to keep the intended running mate just behind the presidential nominee.",
);
add(
  "ticket",
  "runner-up",
  1808,
  "One elector holds back",
  1,
  15,
  blue,
  "One elector shifts a vote away from the running mate. The intended president wins outright, but divert too many votes and the other party’s nominee becomes vice president. Try the example below.",
);
add(
  "rival",
  "runner-up",
  1808,
  "An opposition VP",
  2,
  15,
  blue,
  "An opposition vice president can break Senate ties and stands next in succession. The president can still exclude the VP from cabinet meetings. Would parties strike a public coalition deal or shut one another out?",
);
add(
  "popular",
  "tie",
  1804,
  "End the Electoral College",
  -1,
  14,
  violet,
  "Instead of separate electoral ballots, a constitutional amendment establishes a national popular vote for presidential tickets. State voting qualifications remain unequal. Enslaved people still cannot vote, but the three-fifths rule no longer boosts a state’s weight in presidential selection.",
);
add(
  "plurality",
  "popular",
  1808,
  "Plurality wins",
  -1,
  15,
  violet,
  "Every ballot counts toward a national total. A voter who prefers a small party may back a stronger second choice to stop a disliked candidate. Campaigns now have a reason to turn out supporters even in lopsided states.",
);
add(
  "runoff",
  "popular",
  1808,
  "National runoff",
  -2,
  15,
  violet,
  "If no ticket wins a majority, the top two meet again. Voters can try a smaller party in round one, but may still vote tactically to decide who survives.",
);
add(
  "popular-vp",
  "rival",
  1812,
  "Popular runner-up VP",
  2,
  16,
  blue,
  "A second amendment replaces electors with one national ballot per voter, awarding the presidency to first place and the vice presidency to second. Supporters of a runaway leader may lend votes to an ally, risking an upset if too many defect.",
);

otl(
  "purchase",
  1803,
  "Louisiana Purchase",
  17,
  "France sells Louisiana to the United States for $15 million. The treaty transfers French claims, while Indigenous nations retain control across much of the interior.",
);
add(
  "no-purchase",
  "purchase",
  1803,
  "No Louisiana Purchase",
  -1,
  18,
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
  19,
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
  19,
  rust,
  "A navigation treaty gives American farmers access to the Gulf without a land sale. An independent commercial network grows along the western bank, and Congress faces fewer western statehood petitions.",
);

otl(
  "war",
  1812,
  "War of 1812",
  19,
  "The United States declares war on Britain. In the original timeline the Treaty of Ghent largely restores the prewar borders. What if the peace settlement had gone differently?",
);
add(
  "brit",
  "war",
  1815,
  "British victory",
  -1,
  20,
  blue,
  "Britain enters peace negotiations with the upper hand. Indigenous negotiators seek guarantees against further U.S. expansion around the Great Lakes.",
);
add(
  "lakes",
  "brit",
  1817,
  "Great Lakes federation",
  -1,
  21,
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
  22,
  blue,
  "The federation stays outside the Civil War. Its neutrality complicates Union access to western railways and ports.",
);
add(
  "ally",
  "lakes",
  1861,
  "Alliance with the Union",
  -1,
  22,
  blue,
  "A trade agreement guarantees Union access to lake ports in exchange for formal recognition of the federation’s sovereignty.",
);
add(
  "win",
  "war",
  1815,
  "American victory",
  1,
  20,
  teal,
  "A different settlement at Ghent gives Washington leverage over Britain’s North American holdings. How far will the negotiators press their advantage?",
);
add(
  "rupert",
  "win",
  1816,
  "Rupert’s Land",
  1,
  21,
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
  21,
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
  22,
  teal,
  "Three new free states gain six Senate seats. Southern leaders demand stronger guarantees for slavery as the balance in Congress shifts.",
);
add(
  "home",
  "rupert",
  1851,
  "Métis self-rule",
  2,
  22,
  teal,
  "A Red River assembly wins the right to govern local land and language policy. Statehood is postponed.",
);
add(
  "crisis",
  "free",
  1856,
  "Early secession crisis",
  1,
  23,
  teal,
  "A coalition of slaveholding states threatens to leave the Union four years before Lincoln’s election. The new northern senators oppose further concessions.",
);
add(
  "republic",
  "home",
  1869,
  "Métis republic",
  2,
  23,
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
  24,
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
  24,
  "#2d7390",
  "A constitutional amendment protects French-language courts and schools. Quebec remains in the federation.",
);

otl(
  "removal",
  1830,
  "Indian Removal Act",
  22,
  "Congress authorizes the negotiation of land exchanges. Federal and state coercion leads to forced removals, including the Cherokee Trail of Tears. Tribal nations retain sovereignty despite dispossession.",
);
add(
  "cherokee",
  "removal",
  1832,
  "Cherokee jurisdiction",
  -1,
  23,
  teal,
  "In Worcester v. Georgia, the Supreme Court held that Georgia law had no force in Cherokee territory. In this branch federal officials enforce the ruling and uphold Cherokee jurisdiction in the Southeast.",
);
add(
  "compact",
  "cherokee",
  1838,
  "Treaty partnership",
  -1,
  24,
  teal,
  "The Cherokee Nation remains on its southeastern homeland. Its government negotiates road access and customs agreements directly with Washington. Georgia challenges the agreement at the next election.",
);
add(
  "recognition",
  "cherokee",
  1838,
  "Independent Cherokee nation",
  -2,
  24,
  teal,
  "A new treaty recognizes the Cherokee Nation as an independent neighbor. Its council controls entry and land sales. The agreement leaves neighboring nations free to negotiate their own terms.",
);

otl(
  "annex-texas",
  1845,
  "Texas joins the U.S.",
  25,
  "The Republic of Texas accepts annexation and enters the Union as the 28th state. The disputed southern border becomes a flashpoint with Mexico.",
);
add(
  "independent-texas",
  "annex-texas",
  1845,
  "Texas stays independent",
  -1,
  26,
  rust,
  "Texas rejects annexation. Its leaders seek Mexican recognition and a settlement of the border dispute. Without Texas in the Union, the expansion of slavery and the case for war with Mexico look different. The map uses modern Texas as a proxy.",
  "texas",
);
add(
  "texas-neutral",
  "independent-texas",
  1861,
  "Neutral Texas",
  -1,
  27,
  rust,
  "Texas refuses to join the Confederacy. Merchants push for neutrality to protect Gulf trade, while enslaved Texans seek freedom across the Mexican border.",
);
add(
  "texas-alliance",
  "independent-texas",
  1861,
  "Confederate alliance",
  -2,
  27,
  rust,
  "The slaveholding republic signs a treaty with the Confederacy but keeps its own congress. A Union blockade divides merchants and plantation owners over the cost of the alliance.",
);

otl(
  "cession",
  1848,
  "Mexican Cession",
  28,
  "The Treaty of Guadalupe Hidalgo ends the Mexican-American War. The acquisition of western lands intensifies the dispute over the expansion of slavery.",
);
add(
  "mex",
  "cession",
  1848,
  "All Mexico movement",
  -1,
  29,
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
  29,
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
  30,
  rust,
  "Congress delays full representation. Territorial leaders organize a campaign for equal political rights.",
);
add(
  "equal",
  "mex",
  1854,
  "Equal admission",
  -1,
  30,
  rust,
  "New delegations enter Congress. A bilingual coalition demands federal guarantees for local civil law.",
);

otl(
  "fugitive-act",
  1850,
  "Fugitive Slave Act",
  29,
  "The Compromise of 1850 strengthens federal enforcement of slavery in free states. Black communities, vigilance committees and abolitionists organize resistance to the capture of fugitives.",
);
add(
  "northern-separation",
  "fugitive-act",
  1854,
  "Northern separation",
  1,
  30,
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
  31,
  blue,
  "An independent republic refuses extradition under the Fugitive Slave Act. Boston and New York negotiate access to the Great Lakes. Without the breakaway states’ congressional seats, slaveholders gain influence in Washington.",
);
add(
  "northern-canada",
  "northern-separation",
  1867,
  "Northeast joins Canada",
  2,
  31,
  blue,
  "After a provisional union, the seven states enter Canadian Confederation as provinces. Their population shifts parliamentary power toward the Atlantic coast. Quebec seeks stronger language protections in return for its support.",
);

otl(
  "lincoln",
  1860,
  "Lincoln elected",
  32,
  "Lincoln wins a four-way presidential race. Secession begins in December.",
  1860,
);
otl(
  "civil",
  1861,
  "Civil War begins",
  33,
  "The attack on Fort Sumter begins the Civil War. In the original timeline the Union survives and slavery is abolished.",
);
add(
  "conf",
  "civil",
  1865,
  "Confederate separation",
  1,
  34,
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
  35,
  violet,
  "Economic isolation brings both governments to negotiations. Abolition and equal citizenship become conditions of reunion.",
);
add(
  "divide",
  "conf",
  1880,
  "Permanent division",
  2,
  35,
  violet,
  "Two separate governments build competing institutions. The border remains in place into the twentieth century.",
);

add(
  "imperial",
  "cession",
  1848,
  "Imperial America",
  -1,
  31,
  rust,
  "A larger Mexican Cession brings six northern regions into the U.S., represented here by today’s Mexican border states. Congress postpones statehood. A generation later, a bloc of territorial delegates demands an equal voice in Washington.",
  "north",
);
add(
  "cuba",
  "imperial",
  1898,
  "Cuba annexed",
  -1,
  43,
  rust,
  "The U.S. wins the Spanish–American War as it did historically, but Congress reverses the Teller Amendment’s promise to leave Cuba to its people. Annexation puts Washington in conflict with Cuban independence leaders.",
  "cuba",
);
add(
  "independent-cuba",
  "imperial",
  1902,
  "Cuban independence",
  -2,
  43,
  rust,
  "Washington honors the promise of Cuban independence. Cuban leaders seek a trading partnership with the northern Mexican territories, whose delegates still lack voting seats in Congress.",
);
add(
  "panama",
  "cuba",
  1903,
  "Panama annexed",
  -1,
  44,
  rust,
  "In actual history Panama separated from Colombia and granted the U.S. rights in the Canal Zone. Here Washington claims the entire isthmus instead. Panamanian independence leaders contest the settlement.",
  "isthmus",
);
add(
  "filibusters",
  "panama",
  1907,
  "Filibuster expansion",
  -1,
  45,
  rust,
  "A revival of private expansionist expeditions, known as filibustering, ends in U.S. annexation of Nicaragua and Honduras. Local governments reject the claim. Congress faces a choice between representation and withdrawal.",
  "central",
);
add(
  "statehood",
  "filibusters",
  1912,
  "Equal statehood",
  -1,
  46,
  rust,
  "A coalition of territorial delegates wins voting representation and statehood. Spanish-speaking constituencies hold the balance in several presidential contests. The map shows the union’s extent, not a forecast of voter preferences.",
);
add(
  "withdraw",
  "filibusters",
  1912,
  "Independence treaties",
  -2,
  46,
  rust,
  "Washington recognizes Nicaragua, Honduras and Panama as independent states. A multilateral canal treaty replaces direct rule. Cuba and the northern Mexican territories remain in the union.",
  "withdrawal",
);
otl(
  "fort-laramie",
  1868,
  "Fort Laramie treaty",
  36,
  "The treaty establishes the Great Sioux Reservation, including the Black Hills. The U.S. takes the Black Hills in 1877 despite treaty protections.",
);
add(
  "black-hills",
  "fort-laramie",
  1877,
  "Black Hills retained",
  1,
  37,
  teal,
  "The U.S. honors the treaty. Lakota communities retain the Black Hills and determine access to the land. The Dakota statehood debate must now address jurisdiction and treaty boundaries.",
);
add(
  "dakota",
  "black-hills",
  1889,
  "States around treaty land",
  1,
  38,
  teal,
  "North and South Dakota enter the Union with treaty land excluded from state jurisdiction. Lakota leaders negotiate cross-border rail and grazing agreements.",
);
add(
  "plains",
  "black-hills",
  1889,
  "Independent Plains union",
  2,
  38,
  teal,
  "Several Lakota and allied communities form a voluntary diplomatic union. Washington recognizes its external independence. Other Plains nations decide separately whether to join.",
);

otl(
  "reconstruction",
  1877,
  "Reconstruction ends",
  39,
  "Federal troops withdraw from the vicinity of the last contested Southern statehouses. White supremacist violence and discriminatory laws undermine Black political participation.",
);
add(
  "protected-vote",
  "reconstruction",
  1877,
  "Reconstruction endures",
  1,
  40,
  teal,
  "A congressional coalition keeps funding federal election supervision and enforcement of the Reconstruction amendments. Black voters and local organizers retain more political power. The next test is whether these protections survive a change in government.",
);
add(
  "elections-bill",
  "protected-vote",
  1891,
  "Federal elections law",
  1,
  41,
  teal,
  "The Federal Elections Bill survives the Senate. Voters can petition for federal supervision of congressional elections. Black officeholders and their allies press for enforcement beyond federal races.",
);
add(
  "fusion",
  "protected-vote",
  1894,
  "A durable fusion party",
  2,
  41,
  teal,
  "Black Republicans and white Populists build a cross-racial coalition around public education and farm credit. With intimidation prosecuted, the coalition survives a contested election and challenges one-party rule.",
);

otl(
  "spanish-war",
  1898,
  "War with Spain",
  42,
  "The United States defeats Spain. Spain relinquishes sovereignty over Cuba. Following U.S. military occupation, the Republic of Cuba is inaugurated in 1902.",
);

add(
  "american-empire",
  "spanish-war",
  1900,
  "American Empire",
  1,
  43,
  violet,
  "Rather than a patchwork of territorial arrangements, Congress offers statehood to Hawaii, Cuba, Puerto Rico and the Philippines. In this scenario all four enter as states. Cuban and Filipino independence movements challenge whether admission can settle the question of consent.",
  "empire",
);
add(
  "island-bloc",
  "american-empire",
  1912,
  "Island voting bloc",
  1,
  44,
  violet,
  "The four states send eight senators to Washington. Their delegations coordinate on shipping, tariffs and language rights, but split over whether Congress should offer an exit referendum.",
);
add(
  "island-exit",
  "american-empire",
  1946,
  "Philippine referendum",
  2,
  44,
  violet,
  "A negotiated constitutional process lets the Philippines vote for independence. Hawaii, Cuba and Puerto Rico remain states. Philippine representation ends and the House is reapportioned.",
  "commonwealth",
);

otl(
  "wilson",
  1912,
  "Wilson elected",
  47,
  "Republicans split between Taft and Roosevelt. Woodrow Wilson wins the presidency.",
  1912,
);
add(
  "teddy",
  "wilson",
  1912,
  "Roosevelt wins",
  -1,
  48,
  blue,
  "The Progressive ticket takes the White House. Its leaders must decide whether to reunite with the Republicans.",
);
add(
  "third",
  "teddy",
  1916,
  "Three-party system",
  -2,
  49,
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
  49,
  blue,
  "Roosevelt negotiates a joint ticket and the two wings of the party reunite.",
);

otl(
  "suffrage",
  1920,
  "19th Amendment",
  48,
  "Ratification bars federal and state governments from denying voting rights on account of sex. Many women already voted in western states. Racial discrimination and citizenship restrictions still keep many others from the polls.",
);
add(
  "no-19th",
  "suffrage",
  1920,
  "Ratification falls short",
  1,
  49,
  violet,
  "Tennessee votes no and the amendment stalls. Women keep voting wherever state law already permits it. Presidential campaigns face different electorates across state lines, and suffrage groups choose where to focus next.",
);
add(
  "by-state",
  "no-19th",
  1924,
  "State by state",
  1,
  50,
  violet,
  "Organizers secure presidential voting rights in several more states. A woman can vote for president there while remaining excluded from some state elections. Neither party can assume women would vote as a bloc.",
);
add(
  "late-vote",
  "no-19th",
  1936,
  "New Deal ratification",
  2,
  50,
  violet,
  "A renewed coalition secures the remaining ratifications in 1936. Campaigns rush to register newly eligible voters. Poll taxes and discriminatory registration still exclude many Black women and men.",
);

otl(
  "quotas",
  1924,
  "Johnson–Reed Act",
  51,
  "The Immigration Act of 1924 tightens the quotas introduced in 1921, favors northern and western Europe and largely excludes Asian immigration. Immigration continues, including from the Western Hemisphere.",
);
add(
  "no-johnson-reed",
  "quotas",
  1924,
  "No Johnson–Reed Act",
  1,
  52,
  teal,
  "Congress rejects the 1924 bill. The temporary 1921 quotas still matter, as do existing Asian exclusion laws. The next vote determines whether restrictions persist.",
);
add(
  "quotas-expire",
  "no-johnson-reed",
  1924,
  "Quotas expire",
  1,
  53,
  teal,
  "The temporary quotas lapse. More families from southern and eastern Europe settle in industrial cities before the Depression. The U.S. population could be larger by 1940, although jobs and passage costs still limit migration.",
);
add(
  "quotas-extended",
  "no-johnson-reed",
  1924,
  "1921 limits extended",
  2,
  53,
  teal,
  "Congress keeps the earlier formula. It permits more arrivals from southern and eastern Europe than Johnson–Reed would have allowed, but families still face long waits.",
);

otl(
  "term-limit",
  1951,
  "22nd Amendment",
  54,
  "After Franklin Roosevelt wins four elections, the states ratify a constitutional limit on presidential elections. Harry Truman is exempt.",
);
add(
  "no-term-limit",
  "term-limit",
  1951,
  "No presidential term cap",
  -1,
  55,
  blue,
  "Ratification fails. Presidents can still seek a third elected term, but they must win a nomination and another election. Which matters more, the precedent of stepping aside or the appeal of incumbency?",
);
add(
  "ike",
  "no-term-limit",
  1960,
  "Eisenhower runs again",
  -1,
  56,
  blue,
  "Eisenhower decides to run despite concerns about his health. Nixon must decide whether to wait, and Kennedy faces a popular incumbent instead of the sitting vice president.",
);
add(
  "obama",
  "no-term-limit",
  2016,
  "Obama seeks a third term",
  -2,
  56,
  blue,
  "Earlier presidents keep the two-term custom. Obama breaks it in 2016 and asks Democrats for another nomination. His challengers turn the primary into a referendum on presidential succession.",
);

otl(
  "reform-1965",
  1965,
  "Hart–Celler Act",
  57,
  "The Immigration and Nationality Act of 1965 phases out national-origins quotas and prioritizes family reunification and certain skills. It also introduces a numerical ceiling for the Western Hemisphere.",
);
add(
  "no-hart-celler",
  "reform-1965",
  1965,
  "No Hart–Celler Act",
  -1,
  58,
  violet,
  "The reform fails. The existing quota system still favors European origins. Without the new Western Hemisphere ceiling, migration from the Americas could follow a different course. Total immigration depends on what Congress does next.",
);
add(
  "lasting-quotas",
  "no-hart-celler",
  1980,
  "Quotas stay in place",
  -2,
  59,
  violet,
  "Assume Congress keeps the old quotas and adds tight limits across the Americas. Fewer people immigrate over subsequent decades. In this branch the U.S. has a smaller population and a higher non-Hispanic White share than in the original timeline. The size of either change is uncertain.",
);
add(
  "later-reform",
  "no-hart-celler",
  1980,
  "Delayed reform",
  -1,
  59,
  violet,
  "A later coalition abolishes national-origins quotas in favor of employment visas. Immigration rebounds, but different family networks shape where newcomers settle and which cities grow fastest.",
);

otl(
  "watergate",
  1974,
  "Nixon resigns",
  60,
  "Gerald Ford becomes president following Nixon’s resignation. The scandal opens a debate about electoral reform.",
);
add(
  "reform",
  "watergate",
  1975,
  "Proportional reform",
  1,
  61,
  violet,
  "Reformers secure a proportional House system. Smaller parties can now win representation without carrying whole districts.",
  "same",
  { sim: 1974 },
);

add(
  "pacific-republic",
  "watergate",
  1976,
  "Pacific republic",
  -1,
  61,
  teal,
  "After Watergate, a constitutional crisis produces a negotiated separation. California, Oregon and Washington form an independent republic. Ports, water agreements and citizenship dominate the first negotiations.",
  "pacific",
);
add(
  "pacific-market",
  "pacific-republic",
  1980,
  "Common market",
  -1,
  62,
  teal,
  "The republic and the U.S. agree to free movement and shared customs rules. Residents can work across the border, but only U.S. states participate in presidential elections.",
);
add(
  "pacific-currency",
  "pacific-republic",
  1980,
  "A Pacific dollar",
  -2,
  62,
  teal,
  "The republic chooses its own currency and trade policy. Exporters favor Pacific trade agreements while inland communities seek guaranteed access to American markets.",
);
otl(
  "florida",
  2000,
  "Florida recount",
  62,
  "George W. Bush wins the Electoral College while Al Gore wins the national popular vote. Florida’s narrow margin prompts debate over how states award electors.",
);
add(
  "proportional",
  "florida",
  2004,
  "Proportional electors",
  1,
  63,
  violet,
  "All states and DC divide their electors by statewide vote share. Maine and Nebraska replace their district rules. Campaigns have a reason to seek votes even in states they are unlikely to win.",
);
add(
  "contingent",
  "proportional",
  2008,
  "House decides ties",
  1,
  64,
  violet,
  "The existing majority requirement remains. If no presidential candidate wins a majority of electors, the House chooses among the top three, with one vote per state delegation. A small party could deny both major candidates a majority.",
);
add(
  "ev-runoff",
  "proportional",
  2008,
  "Popular runoff",
  2,
  64,
  violet,
  "A second amendment sends the two leading presidential candidates to a national popular runoff whenever nobody wins an electoral majority. Smaller parties bargain for endorsements between rounds.",
);

otl(
  "today",
  2024,
  "2024 election",
  65,
  "Donald Trump wins the Electoral College. Explore a different electoral system in the party simulator.",
  2024,
);
add(
  "six",
  "today",
  2025,
  "Six-party realignment",
  -1,
  66,
  rust,
  "A new electoral system lets factions leave both major parties and compete on separate tickets.",
  "same",
  { sim: 2024 },
);
Forks.attach(nodes,add,regions);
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
        mid = p.id === "imperial" ? y - 55 : b + 55;
      let path =
        "M" + a + " " + (b + 38) + " V" + mid + " H" + x + " V" + (y - 38);
      if (n.y - p.y > 1 && (!n.otl || a !== x) && p.id !== "imperial") {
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
  const route = lineage(n);
  if (route.some((a) => ["cherokee", "black-hills"].includes(a.id)))
    return "<small>These jurisdictions cut across modern state lines. The state map cannot represent their boundaries or population accurately.</small>";
  const expanded = route.some((a) =>
    ["cuba", "isthmus", "central", "empire"].includes(a.change),
  );
  const joinsCanada = lineage(n).some((a) => a.id === "northern-canada");
  const republic = lineage(n).some((a) => a.id === "northern-republic");
  const edits = lineage(n).flatMap((a) => regions[a.change][1]);
  let count = 0,
    population = 0;
  const empire = route.some((a) => a.change === "empire");
  const islands = [];
  const paths = geos
    .concat(islandInsets.slice(1))
    .map(([id, d, pop]) => {
      const islandIndex = islandInsets.findIndex(([key]) => key === id);
      if (islandIndex >= 0 && empire) d = islandInsets[islandIndex][1];
      if (islandIndex > 0 && !empire) return "";
      const base = id.startsWith("US-");
      let member = base;
      for (const e of edits)
        if (id.startsWith(e.replace(/^-/, ""))) member = !e.startsWith("-");
      if (member) {
        count++;
        population += pop;
      }
      if (empire && ["US-HI", "PRI", "PHL", "CUB"].includes(id)) {
        islands.push(
          {
            "US-HI": "Hawaii",
            PRI: "Puerto Rico",
            PHL: "Philippines",
            CUB: "Cuba",
          }[id] + (member ? " · State" : " · Independent"),
        );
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
        (empire && islandIndex >= 0
          ? `<rect x="${7 + islandIndex * 62}" y="330" width="58" height="60" rx="5" fill="white"/><text x="${36 + 62 * islandIndex}" y="385" text-anchor="middle" font-size="11" stroke="none" fill="#172c45">${["HI", "PH", "PR"][islandIndex]}</text>`
          : "") +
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
    '<svg class="map" viewBox="0 0 420 ' +
    (expanded ? 405 : 278) +
    '" role="img" aria-label="Modern border comparison" stroke="white" stroke-width=".65" fill-rule="evenodd">' +
    paths +
    '</svg><small><b style="color:#345878">■ U.S.</b>　<b style="color:#10776d">■ Added</b>　<b style="color:#ad4e37">■ ' +
    (joinsCanada
      ? "Canada"
      : republic
        ? 'Outside U.S.</b>　<b style="color:#73579f">■ Republic'
        : "Removed") +
    "</b></small>" +
    (empire
      ? "<small>" +
        islands.join("<br>") +
        "<br>Hawaii is already in the modern baseline. The Philippines and Puerto Rico use 2020 census counts.</small>"
      : "") +
    "<small><b>Modern footprint · " +
    (population / 1e6).toFixed(1) +
    "M people</b><br>" +
    count +
    " present-day regions, including DC. Approximate modern totals, not a forecast. Cuba and Central America use Natural Earth 2019 estimates.</small>"
  );
}
let returns2024;
function allocation(n) {
  if (!lineage(n).some((a) => a.id === "proportional")) return "";
  if (!returns2024) return "<small>2024 results unavailable.</small>";
  const states = Object.values(returns2024).sort((a, b) =>
    a.n.localeCompare(b.n),
  );
  const rows = states.map((s) => {
    const r = Math.round((s.ev * s.R) / (s.R + s.D));
    return { ...s, r, d: s.ev - r };
  });
  const total = (k) => rows.reduce((sum, s) => sum + s[k], 0);
  return `<section style="background:#eef4fb;padding:12px;border-radius:10px">
 <b>Replay the 2024 election</b>
 <p>Actual · Trump ${total("evR")} / Harris ${total("evD")}<br>Proportional · Trump ${total("r")} / Harris ${total("d")}</p>
 <small>270 needed. Holds votes fixed, uses only the two major candidates and rounds each state’s split to whole electors.</small>
 <details><summary style="cursor:pointer">See all 51 allocations</summary>
 <table style="width:100%;font-size:12px;text-align:right"><tr><th>State</th><th>Trump</th><th>Harris</th></tr>${rows.map((s) => `<tr><td>${s.po}</td><td>${s.r}</td><td>${s.d}</td></tr>`).join("")}</table></details></section>`;
}
function ballotExample(n) {
  if (!["runner-up", "ticket", "rival"].includes(n.id)) return "";
  return `<div style="background:#eff4fa;padding:12px;border-radius:9px;margin-bottom:12px">
  <b>Try a 100-elector contest</b>
  <p>54 electors back Adams and Baker. The other 46 back Clark, with 45 also backing Diaz and one backing Ellis. How many Adams electors switch their second vote from Baker to Ellis?</p>
  <input type="range" aria-label="Second votes diverted" style="width:100%" min="0" max="15" value="1">
  <output style="display:block"></output>
  <small>Fictional example under the original Article II rules.</small></div>`;
}
function score(input) {
  const k = Number(input.value);
  input.nextElementSibling.textContent =
    k +
    " switched · Adams 54, Baker " +
    (54 - k) +
    ", Clark 46, Diaz 45, Ellis " +
    (k + 1) +
    ". " +
    (!k
      ? "House decides between Adams and Baker."
      : k === 8
        ? "Adams wins. Senate picks Baker or Clark for VP."
        : k > 8
          ? "Adams wins. Rival Clark is VP."
          : "Adams wins. Ally Baker is VP.");
}
document.addEventListener("input", (e) => {
  if (e.target.matches("#details input[type=range],#pair input[type=range]"))
    score(e.target);
});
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
    (Forks.find(n.id)?.anchor ? "" : '<button class="next" data-population="' +
    esc(n.id) +
    '">Population & economy</button>') +
    (Forks.find(n.id) ? `<button class="next" data-mix="${n.id}">Combine timelines · See effects</button>` : "") +
    allocation(n) +
    ballotExample(n) +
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
  $("details").querySelectorAll("input[type=range]").forEach(score);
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
    sel.onchange = () => {
      box.innerHTML = entry(get(sel.value));
      box.querySelectorAll("input[type=range]").forEach(score);
    };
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
fetch("data/results.json")
  .then((r) => r.json())
  .then((data) => {
    returns2024 = data.states;
    if (lineage(current).some((a) => a.id === "proportional")) details();
  })
  .catch(() => {});
fetch("data/north_america.json")
  .then((r) => r.json())
  .then((data) => {
    geos = data.features
      .concat(extraGeography)
      .map(({ geometry: g, properties: p }) => {
        const rings =
          g.type === "Polygon" ? g.coordinates : g.coordinates.flat();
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
