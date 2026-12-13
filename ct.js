// Traditional county FIPS, matching the 2020 county topology.
// July 2020 population and groups from https://zachzc3.github.io/state-migration/demog.json
// 2024 returns by traditional county, CC BY-SA 4.0, adapted from
// https://en.wikipedia.org/wiki/2024_United_States_presidential_election_in_Connecticut#By_county
// https://creativecommons.org/licenses/by-sa/4.0/
const CT_COUNTIES = {
  "09001": {
    n: "Fairfield",
    D: 267019,
    R: 178263,
    T: 452303,
    pop: 942426,
    counts: [942426, 568368, 106380, 197200, 54537, 1297],
  },
  "09003": {
    n: "Hartford",
    D: 259366,
    R: 162572,
    T: 429325,
    pop: 889226,
    counts: [889226, 526870, 120525, 169413, 53950, 1680],
  },
  "09005": {
    n: "Litchfield",
    D: 47940,
    R: 56452,
    T: 105969,
    pop: 179610,
    counts: [179610, 156014, 3323, 13449, 3800, 294],
  },
  "09007": {
    n: "Middlesex",
    D: 54173,
    R: 41654,
    T: 97519,
    pop: 161657,
    counts: [161657, 133971, 8128, 10893, 5276, 263],
  },
  "09009": {
    n: "New Haven",
    D: 218981,
    R: 171435,
    T: 397987,
    pop: 851948,
    counts: [851948, 518447, 112473, 166904, 36284, 1589],
  },
  "09011": {
    n: "New London",
    D: 76190,
    R: 58858,
    T: 137500,
    pop: 264999,
    counts: [264999, 197333, 15070, 31032, 10950, 2127],
  },
  "09013": {
    n: "Tolland",
    D: 43311,
    R: 36773,
    T: 81520,
    pop: 150600,
    counts: [150600, 125392, 5300, 9302, 7676, 238],
  },
  "09015": {
    n: "Windham",
    D: 25073,
    R: 30911,
    T: 56887,
    pop: 116540,
    counts: [116540, 95207, 2298, 14736, 1588, 452],
  },
};
