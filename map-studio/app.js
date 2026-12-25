(function(){
"use strict";

/* ============================== REAL DATA ============================== */
// name, abbr, ev, House seats (2020-census apportionment), real 2024 pres winner, real senate makeup [countD,countR,countI]
// Verified: sum(ev)=538, sum(house, excl. DC)=435, sum(senate seats)=100, ev===house+2 for every state but DC,
// and the split-adjusted presidential tally below reproduces the real 312-226 2024 result exactly.
const STATES = [
 ["Alabama","AL",9,7,"R",[0,2,0]],["Alaska","AK",3,1,"R",[0,2,0]],
 ["Arizona","AZ",11,9,"R",[2,0,0]],["Arkansas","AR",6,4,"R",[0,2,0]],
 ["California","CA",54,52,"D",[2,0,0]],["Colorado","CO",10,8,"D",[2,0,0]],
 ["Connecticut","CT",7,5,"D",[2,0,0]],["Delaware","DE",3,1,"D",[2,0,0]],
 ["Florida","FL",30,28,"R",[0,2,0]],["Georgia","GA",16,14,"R",[2,0,0]],
 ["Hawaii","HI",4,2,"D",[2,0,0]],["Idaho","ID",4,2,"R",[0,2,0]],
 ["Illinois","IL",19,17,"D",[2,0,0]],["Indiana","IN",11,9,"R",[0,2,0]],
 ["Iowa","IA",6,4,"R",[0,2,0]],["Kansas","KS",6,4,"R",[0,2,0]],
 ["Kentucky","KY",8,6,"R",[0,2,0]],["Louisiana","LA",8,6,"R",[0,2,0]],
 ["Maine","ME",4,2,"D",[0,1,1]],
 ["Maryland","MD",10,8,"D",[2,0,0]],["Massachusetts","MA",11,9,"D",[2,0,0]],
 ["Michigan","MI",15,13,"R",[2,0,0]],["Minnesota","MN",10,8,"D",[2,0,0]],
 ["Mississippi","MS",6,4,"R",[0,2,0]],["Missouri","MO",10,8,"R",[0,2,0]],
 ["Montana","MT",4,2,"R",[0,2,0]],
 ["Nebraska","NE",5,3,"R",[0,2,0]],
 ["Nevada","NV",6,4,"R",[2,0,0]],
 ["New Hampshire","NH",4,2,"D",[2,0,0]],["New Jersey","NJ",14,12,"D",[2,0,0]],
 ["New Mexico","NM",5,3,"D",[2,0,0]],["New York","NY",28,26,"D",[2,0,0]],
 ["North Carolina","NC",16,14,"R",[0,2,0]],["North Dakota","ND",3,1,"R",[0,2,0]],
 ["Ohio","OH",17,15,"R",[0,2,0]],["Oklahoma","OK",7,5,"R",[0,2,0]],
 ["Oregon","OR",8,6,"D",[2,0,0]],["Pennsylvania","PA",19,17,"R",[1,1,0]],
 ["Rhode Island","RI",4,2,"D",[2,0,0]],["South Carolina","SC",9,7,"R",[0,2,0]],
 ["South Dakota","SD",3,1,"R",[0,2,0]],["Tennessee","TN",11,9,"R",[0,2,0]],
 ["Texas","TX",40,38,"R",[0,2,0]],["Utah","UT",6,4,"R",[0,2,0]],
 ["Vermont","VT",3,1,"D",[1,0,1]],["Virginia","VA",13,11,"D",[2,0,0]],
 ["Washington","WA",12,10,"D",[2,0,0]],["West Virginia","WV",4,2,"R",[0,2,0]],
 ["Wisconsin","WI",10,8,"R",[1,1,0]],["Wyoming","WY",3,1,"R",[0,2,0]],
 ["District of Columbia","DC",3,0,"D",[0,0,0]]
];
// Maine/Nebraska really do this: 2 at-large EV tied to the statewide winner, plus 1 EV per
// congressional district that can split off. This is also the seed data for "Reset to Real
// 2024 Result" — any OTHER state's district split is a user toggle, see districtStates below.
const DEFAULT_DISTRICTS = {
  ME: {atLargeEv:2, districts:[{id:"ME-1",ev:1,winner:"D"},{id:"ME-2",ev:1,winner:"R"}]},
  NE: {atLargeEv:2, districts:[{id:"NE-1",ev:1,winner:"R"},{id:"NE-2",ev:1,winner:"D"},{id:"NE-3",ev:1,winner:"R"}]}
};
// Which party holds a majority of each state's U.S. House delegation at the start of the
// 119th Congress (Jan 2025). "SPLIT" = evenly divided delegation, which casts no vote in a
// 12th Amendment contingent election. Verified: 30 R, 18 D, 2 split (CO 4-4, MN 4-4).
const SPLIT = "SPLIT";
const REAL_HOUSE = {
  AL:"R",AK:"R",AZ:"R",AR:"R",CA:"D",CO:SPLIT,CT:"D",DE:"D",FL:"R",GA:"R",HI:"D",ID:"R",
  IL:"D",IN:"R",IA:"R",KS:"R",KY:"R",LA:"R",ME:"D",MD:"D",MA:"D",MI:"R",MN:SPLIT,MS:"R",
  MO:"R",MT:"R",NE:"R",NV:"D",NH:"D",NJ:"D",NM:"D",NY:"D",NC:"R",ND:"R",OH:"R",OK:"R",
  OR:"D",PA:"R",RI:"D",SC:"R",SD:"R",TN:"R",TX:"R",UT:"R",VT:"D",VA:"D",WA:"D",WV:"R",
  WI:"R",WY:"R"
};
const MAP_VIEWBOX = "0 0 1020 593";
// Hand-placed label positions (and, for the 9 small Northeast states, a combined "XX N"
// callout position instead) lifted from a cleanly hand-drawn reference map, rather than
// computed — a curated position beats any generic centering algorithm.
const LABEL_POS = {
  AK:{x:110,y:504,callout:false}, AL:{x:641,y:422,callout:false}, AR:{x:534,y:384,callout:false},
  AZ:{x:182,y:368,callout:false}, CA:{x:55,y:298,callout:false}, CO:{x:297.22601,y:281.55011,callout:false},
  FL:{x:743,y:505,callout:false}, GA:{x:697,y:419,callout:false}, HI:{x:261,y:565,callout:false},
  IA:{x:513,y:224,callout:false}, ID:{x:183,y:162,callout:false}, IL:{x:579,y:261,callout:false},
  IN:{x:630,y:262,callout:false}, KS:{x:434,y:303,callout:false}, KY:{x:666,y:311,callout:false},
  LA:{x:536,y:452,callout:false}, ME:{x:874,y:110,callout:false}, MI:{x:645,y:193,callout:false},
  MN:{x:484,y:129,callout:false}, MO:{x:525,y:306,callout:false}, MS:{x:587,y:428,callout:false},
  MT:{x:270,y:100,callout:false}, NC:{x:763,y:342,callout:false}, ND:{x:405,y:103,callout:false},
  NE:{x:411,y:232,callout:false}, NM:{x:290,y:381,callout:false}, NV:{x:120,y:242,callout:false},
  NY:{x:798,y:167,callout:false}, OH:{x:685,y:248,callout:false}, OK:{x:451,y:370,callout:false},
  OR:{x:88,y:136,callout:false}, PA:{x:764,y:220,callout:false}, SC:{x:745,y:380,callout:false},
  SD:{x:405,y:170,callout:false}, TN:{x:633,y:353,callout:false}, TX:{x:410,y:458,callout:false},
  UT:{x:209,y:265,callout:false}, VA:{x:767,y:294,callout:false}, WA:{x:105,y:62,callout:false},
  WI:{x:561,y:163,callout:false}, WV:{x:730,y:281,callout:false}, WY:{x:290,y:191,callout:false},
  CT:{x:918,y:228,callout:true}, DC:{x:864,y:327,callout:true}, DE:{x:891,y:284,callout:true},
  MA:{x:927,y:164,callout:true}, MD:{x:883,y:305,callout:true}, NH:{x:800,y:58,callout:true},
  NJ:{x:898,y:260,callout:true}, RI:{x:925,y:199,callout:true}, VT:{x:790,y:82,callout:true},
};
// Hand-placed inset spot for the one district the reference map actually draws a circle for
// (real 2024 had exactly one divergent district per state). Any OTHER divergent district —
// ME-1, NE-1, NE-3, or a district on a state you've toggled districts on for — has no curated
// spot, so it falls back to a small computed position offset from that state's own label.
const SPLIT_INSET = {
  "ME-2": {cx:889, cy:66, r:14},
  "NE-2": {cx:457, cy:236, r:14},
};
function fallbackInsetPos(stateAbbr, districtIndex){
  const base = LABEL_POS[stateAbbr];
  if(!base) return {cx:0,cy:0,r:10};
  const angle = districtIndex * 2.4; // spread multiple fallback insets apart visually
  const cx = base.x + 26 + Math.cos(angle)*16, cy = base.y - 20 + Math.sin(angle)*16;
  return {cx, cy, r:14};
}
// One path, drawn once, containing every small-state leader line as its own subpath.
const LEADER_LINES_D = "m844 62 13 29m-25-5 8 17m49 50 34 3m-41 22 41 12m-57-6 51 33m-72 13 50 22m-58-2 51 26m-55-15 46 33m-79-43 61 61";

/* ============================== STATE ============================== */
let parties = [
  {id:"D", name:"Democratic", abbr:"D", color:"#698DC5", nominee:"Kamala Harris", runningMate:"Tim Walz", homeState:"California", popularVotes:75017613},
  {id:"R", name:"Republican", abbr:"R", color:"#F07763", nominee:"Donald Trump", runningMate:"JD Vance", homeState:"Florida", popularVotes:77302580},
  {id:"I", name:"Independent", abbr:"I", color:"#8b7ab8", nominee:"", runningMate:"", homeState:"", popularVotes:null}
];
let electionMeta = {
  title: "2024 United States presidential election",
  date: "November 5, 2024",
  turnoutPct: 64.3,
  otherVotes: 2918109, // everyone outside the box, so percentages are shares of all votes cast
  priorNominee: "Joe Biden",
  priorParty: "D",
  year: 2024 // which real election this scenario started from
};
let brushStrength = "safe";
let brushMode = "cycle"; // "cycle" | "clear" | "details" | a party id (paint that party)
let assignments = {};    // abbr -> {party, strength}
let districtStates = {}; // abbr -> {atLargeEv, districts:[{id, ev, winner}]} — any state can opt in
let evOverrides = {};
let included = {};
let selectedState = null;
let houseAssign = {};
let senateAssign = {};

const STRENGTHS = ["safe","likely","lean","tilt"];
const STRENGTH_LABEL = {safe:"Safe",likely:"Likely",lean:"Lean",tilt:"Tilt"};

function cloneDefaultDistricts(){
  return JSON.parse(JSON.stringify(DEFAULT_DISTRICTS));
}

function initDefaults(){
  STATES.forEach(s=>{
    const abbr=s[1], winner=s[4];
    assignments[abbr] = {party:winner, strength:"safe"};
    included[abbr] = true;
    if(abbr!=="DC") houseAssign[abbr] = REAL_HOUSE[abbr] || winner;
  });
  districtStates = cloneDefaultDistricts();
  STATES.forEach(s=>{
    const abbr=s[1], makeup=s[5];
    const seats=[];
    for(let i=0;i<makeup[0];i++) seats.push("D");
    for(let i=0;i<makeup[1];i++) seats.push("R");
    for(let i=0;i<makeup[2];i++) seats.push("I");
    seats.forEach((p,i)=>{ senateAssign[abbr+"-"+i]=p; });
  });
}

/* ---------- real elections (elections.js) and a blank 2028 ---------- */
const BLANK_YEAR = 2028;
const canLoad = y => !!REAL_ELECTIONS[y] || y===BLANK_YEAR;
function evFor(y){ // electoral votes that differ from today's
  const e = REAL_ELECTIONS[y], out = {};
  if(e) e.ev.split(" ").forEach(t=>{ const ab=t.slice(0,2), n=+t.slice(2); if(STATES.find(s=>s[1]===ab)[2]!==n) out[ab]=n; });
  return out;
}
// Replaces the whole scenario with that year's real result. One Undo brings the old one back.
function loadElection(y){
  const e = REAL_ELECTIONS[y];
  const color = (id, c) => (partyOf(id)||{}).color || c;
  const mk = (id, name, abbr, c) => ({id, name, abbr, color:c, nominee:"", runningMate:"", homeState:"", popularVotes:null});
  parties = [mk("D","Democratic","D",color("D","#698DC5")), mk("R","Republican","R",color("R","#F07763")), mk("I","Independent","I",color("I","#8b7ab8"))];
  assignments = {}; included = {}; districtStates = {}; evOverrides = evFor(y); houseAssign = {}; senateAssign = {};
  // Today's Congress only makes sense for today's elections; older years start with those tabs unassigned
  if(y>=2024){ initDefaults(); assignments = {}; }
  STATES.forEach(s=>{ included[s[1]] = true; });
  if(!e){ // the next election: today's electoral votes, nobody has won anything
    electionMeta = {title:`${y} United States presidential election`, date:"November 7, 2028", turnoutPct:null, turnoutChange:null, otherVotes:null, priorNominee:"Donald Trump", priorParty:"R", year:y};
    Object.values(districtStates).forEach(sp=>sp.districts.forEach(d=>{ d.winner = null; }));
  } else {
    e.c.forEach(([id, nominee, runningMate, homeState, popularVotes, name, abbr, c])=>{
      if(!partyOf(id)) parties.push(mk(id, name, abbr, c));
      Object.assign(partyOf(id), {nominee, runningMate, homeState, popularVotes});
    });
    Object.entries(e.win).forEach(([id, list])=>list.split(" ").forEach(ab=>{ assignments[ab] = {party:id, strength:"safe"}; }));
    districtStates = {};
    Object.entries(e.split).forEach(([ab, wins])=>{ districtStates[ab] = {atLargeEv:2, districts:wins.map((w,i)=>({id:`${ab}-${i+1}`, ev:1, winner:w}))}; });
    electionMeta = {title:`${y} United States presidential election`, date:e.date, turnoutPct:e.turnout, turnoutChange:null, otherVotes:e.other, priorNominee:e.prior[0], priorParty:e.prior[1], year:y};
  }
  if(!["cycle","clear","details"].includes(brushMode) && !partyOf(brushMode)) brushMode = "cycle";
  selectedState = null;
  save(); renderAll();
  toast(e ? `Loaded the real ${y} result.` : `Started a blank ${y} election. Fill in the names and paint the map.`, {label:"Undo", fn:undo});
}
const loadedYear = () => canLoad(electionMeta.year) ? electionMeta.year : 2024;

function renderYearPicker(){
  const card = el("div","card");
  card.appendChild(el("h3",null,"Start from an election"));
  const sel = el("select","ev-input"); sel.id = "yearPick"; sel.setAttribute("aria-label","Start from an election");
  [BLANK_YEAR].concat(Object.keys(REAL_ELECTIONS).map(Number).sort((a,b)=>b-a)).forEach(y=>{
    const e = REAL_ELECTIONS[y], o = el("option",null, e ? `${y}: ${surname(e.c[0][1])} v. ${surname(e.c[1][1])}` : `${y}: blank map`);
    o.value = y; if(y===loadedYear()) o.selected = true; sel.appendChild(o);
  });
  sel.addEventListener("change", ()=>loadElection(+sel.value));
  card.appendChild(sel);
  return card;
}

const STORE_KEY = "electoral_studio_v2";
function snapshot(){ return {parties,assignments,districtStates,evOverrides,included,houseAssign,senateAssign,electionMeta}; }
function serial(){ return JSON.stringify(snapshot()); }
// Applies a saved/shared/undone snapshot. Throws on data that isn't a usable map.
function applyData(d){
  if(!d || !Array.isArray(d.parties) || !d.parties.length || typeof d.assignments!=="object") throw new Error("bad map data");
  parties=d.parties; assignments=d.assignments||{};
  districtStates = d.districtStates || cloneDefaultDistricts();
  evOverrides=d.evOverrides||{}; included=d.included||{}; houseAssign=d.houseAssign||{}; senateAssign=d.senateAssign||{};
  // backward-compatible: older saves won't have these fields yet
  parties.forEach(p=>{
    if(p.nominee==null) p.nominee="";
    if(p.runningMate==null) p.runningMate="";
    if(p.homeState==null) p.homeState="";
    if(p.popularVotes===undefined) p.popularVotes=null;
    // shared links are other people's data: only let real colours and embedded images through
    if(!/^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(p.color)) p.color="#8b7ab8";
    if(p.photo && !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/.test(p.photo)) delete p.photo;
  });
  // maps saved before "other votes" existed: only assume the real 2024 figure if the rest is real too
  if(d.electionMeta && d.electionMeta.otherVotes===undefined){
    const real = parties.some(p=>p.popularVotes===77302580) && parties.some(p=>p.popularVotes===75017613);
    d.electionMeta.otherVotes = real ? 2918109 : null;
  }
  electionMeta = Object.assign({}, electionMeta, {year:2024, turnoutChange:null}, d.electionMeta||{});
  if(brushMode!=="cycle" && brushMode!=="clear" && brushMode!=="details" && !partyOf(brushMode)) brushMode="cycle";
}
function loadSaved(){
  try{
    const raw = localStorage.getItem(STORE_KEY);
    if(!raw) return false;
    applyData(JSON.parse(raw));
    return true;
  }catch(e){ return false; }
}
function persist(s){ try{ localStorage.setItem(STORE_KEY, s||serial()); }catch(e){} }

/* ---------- undo / redo: every save() records a snapshot ---------- */
let undoStack = [], redoStack = [];
function save(){
  const s = serial();
  if(undoStack[undoStack.length-1]!==s){
    undoStack.push(s);
    if(undoStack.length>200) undoStack.shift();
    redoStack = [];
  }
  persist(s);
  updateHistoryButtons();
}
function undo(){
  if(undoStack.length<2) return;
  redoStack.push(undoStack.pop());
  const s = undoStack[undoStack.length-1];
  applyData(JSON.parse(s)); persist(s); renderAll(); updateHistoryButtons();
}
function redo(){
  if(!redoStack.length) return;
  const s = redoStack.pop(); undoStack.push(s);
  applyData(JSON.parse(s)); persist(s); renderAll(); updateHistoryButtons();
}
function updateHistoryButtons(){
  const u = document.getElementById("undoBtn"), r = document.getElementById("redoBtn");
  if(u) u.disabled = undoStack.length<2;
  if(r) r.disabled = !redoStack.length;
}

function evOf(abbr){
  const split = districtStates[abbr];
  if(split) return split.atLargeEv + split.districts.reduce((sum,d)=>sum+d.ev, 0);
  const s = STATES.find(x=>x[1]===abbr);
  return evOverrides[abbr] != null ? evOverrides[abbr] : s[2];
}
function partyOf(id){ return parties.find(p=>p.id===id); }
// Cycles to the next party after curId in the current party list, wrapping around;
// with no current assignment, starts at the first party.
function nextPartyId(curId){
  if(!parties.length) return null;
  const idx = curId ? parties.findIndex(p=>p.id===curId) : -1;
  return parties[(idx+1) % parties.length].id;
}
function esc(s){ return String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
function el(tag, cls, text){ const e=document.createElement(tag); if(cls) e.className=cls; if(text!=null) e.textContent=text; return e; }
const narrow = ()=>window.matchMedia("(max-width:900px)").matches;

/* ============================== TOAST ============================== */
let toastTimer = null;
function toast(msg, action){
  const t = document.getElementById("toast"); if(!t) return;
  t.innerHTML = "";
  t.appendChild(el("span", null, msg));
  if(action){
    const b = el("button","toast-btn",action.label);
    b.addEventListener("click", ()=>{ action.fn(); t.classList.remove("show"); });
    t.appendChild(b);
  }
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(()=>t.classList.remove("show"), action?7000:3500);
}

/* ============================== TABS ============================== */
let activeTab = "president";
function setTab(tab){
  activeTab = tab;
  document.querySelectorAll("#tabs .tab-btn").forEach(x=>x.classList.toggle("active", x.dataset.tab===tab));
  renderAll();
}
document.getElementById("tabs").addEventListener("click", e=>{
  const b = e.target.closest(".tab-btn"); if(!b) return;
  setTab(b.dataset.tab);
});

/* ============================== PARTY MANAGER ============================== */
function renderPartyManager(){
  const el = document.createElement("div");
  el.className = "card";
  el.innerHTML = `<h3>Parties (${parties.length}/6)</h3>`;
  parties.forEach(p=>{
    const row = document.createElement("div"); row.className="party-row";
    row.innerHTML = `
      <input type="color" class="swatch" value="${p.color}">
      <input type="text" class="pname" value="${esc(p.name)}" placeholder="Party name">
      <input type="text" class="abbr" value="${esc(p.abbr)}" maxlength="3">
      <button class="icon-btn" title="Remove">&times;</button>`;
    row.querySelector(".swatch").addEventListener("input", e=>{ p.color=e.target.value; save(); renderAll(); });
    row.querySelector(".pname").addEventListener("change", e=>{ p.name=e.target.value||"Party"; save(); renderAll(); });
    row.querySelector(".abbr").addEventListener("change", e=>{ p.abbr=(e.target.value||"?").toUpperCase().slice(0,3); save(); renderAll(); });
    row.querySelector(".icon-btn").addEventListener("click", ()=>{
      if(parties.length<=1) return;
      parties = parties.filter(x=>x.id!==p.id);
      save(); renderAll();
    });
    el.appendChild(row);
  });
  if(parties.length < 6){
    const add = document.createElement("button");
    add.className="add-party-btn"; add.textContent="+ Add party";
    add.addEventListener("click", ()=>{
      const n = parties.length+1;
      const palette = ["#3fb950","#e0a940","#3bc4b0","#c4713b","#b83bc4","#7a8bc4"];
      const id = "P"+Date.now();
      parties.push({id, name:"New Party "+n, abbr:"P"+n, color:palette[n%palette.length]});
      save(); renderAll();
    });
    el.appendChild(add);
  }
  const WIKI = {D:"#698DC5", R:"#F07763"};
  if(parties.some(p=>WIKI[p.id] && p.color.toLowerCase()!==WIKI[p.id].toLowerCase())){
    const b = document.createElement("button");
    b.className="link-btn"; b.textContent="Use Wikipedia's red and blue";
    b.addEventListener("click", ()=>{ parties.forEach(p=>{ if(WIKI[p.id]) p.color=WIKI[p.id]; }); save(); renderAll(); });
    el.appendChild(b);
  }
  return el;
}

/* ============================== SAVED MAPS ============================== */
const SCEN_KEY = "electoral_studio_scenarios";
function loadScenarios(){ try{ const v = JSON.parse(localStorage.getItem(SCEN_KEY)||"[]"); return Array.isArray(v)?v:[]; }catch(e){ return []; } }
function storeScenarios(list){ try{ localStorage.setItem(SCEN_KEY, JSON.stringify(list)); return true; }catch(e){ toast("Couldn't save: this browser's storage is full or blocked."); return false; } }

function renderScenarios(){
  const card = el("div","card");
  card.appendChild(el("h3",null,"Saved maps"));
  const form = el("form","scn-form");
  const inp = el("input","ev-input"); inp.id="scnName"; inp.placeholder="Name this map"; inp.maxLength=60; inp.autocomplete="off";
  const btn = el("button","scn-save","Save"); btn.type="submit";
  form.appendChild(inp); form.appendChild(btn);
  form.addEventListener("submit", e=>{
    e.preventDefault();
    const list = loadScenarios();
    const name = inp.value.trim() || `Map ${list.length+1}`;
    const existing = list.findIndex(x=>x.name===name);
    const entry = {name, savedAt:Date.now(), data:snapshot()};
    if(existing>=0) list[existing]=entry; else list.unshift(entry);
    if(storeScenarios(list)){ toast(existing>=0?`Updated "${name}"`:`Saved "${name}"`); renderAll(); }
  });
  card.appendChild(form);

  const list = loadScenarios();
  if(!list.length){
    card.appendChild(el("div","scn-empty","Save the current map (all three tabs) to come back to it later."));
    return card;
  }
  const ul = el("div","scn-list");
  list.forEach((sc,i)=>{
    const row = el("div","scn-row");
    const load = el("button","scn-load");
    load.innerHTML = `<span class="scn-name">${esc(sc.name)}</span><span class="scn-date">${new Date(sc.savedAt).toLocaleDateString(undefined,{month:"short",day:"numeric"})}</span>`;
    load.title = "Load this map (Undo brings yours back)";
    load.addEventListener("click", ()=>{
      try{ applyData(JSON.parse(JSON.stringify(sc.data))); }catch(e){ toast("That saved map couldn't be read."); return; }
      selectedState=null; save(); renderAll();
      toast(`Loaded "${sc.name}"`, {label:"Undo", fn:undo});
    });
    const del = el("button","icon-btn","×"); del.title="Delete"; del.setAttribute("aria-label","Delete "+sc.name);
    del.addEventListener("click", ()=>{
      const cur = loadScenarios(); const removed = cur.splice(i,1)[0];
      storeScenarios(cur); renderAll();
      toast(`Deleted "${removed.name}"`, {label:"Restore", fn:()=>{ const l=loadScenarios(); l.splice(i,0,removed); storeScenarios(l); renderAll(); }});
    });
    row.appendChild(load); row.appendChild(del);
    ul.appendChild(row);
  });
  card.appendChild(ul);
  return card;
}

/* ============================== SHARE LINK ============================== */
// The whole map goes in the URL hash (#m=...), deflated where the browser can, so the link
// works with no server: whoever opens it gets an exact copy, and their own map is one Undo away.
function b64url(bytes){ let s=""; bytes.forEach(b=>s+=String.fromCharCode(b)); return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,""); }
function unb64url(str){ const s=atob(str.replace(/-/g,"+").replace(/_/g,"/")); return Uint8Array.from(s, c=>c.charCodeAt(0)); }
async function encodeShare(){
  const d = snapshot();
  d.parties = d.parties.map(p=>{ const q=Object.assign({},p); delete q.photo; return q; }); // photos would make the link enormous
  const raw = new TextEncoder().encode(JSON.stringify(d));
  if(window.CompressionStream){
    const stream = new Blob([raw]).stream().pipeThrough(new CompressionStream("deflate-raw"));
    return "z"+b64url(new Uint8Array(await new Response(stream).arrayBuffer()));
  }
  return "j"+b64url(raw);
}
async function decodeShare(code){
  let bytes = unb64url(code.slice(1));
  if(code[0]==="z"){
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
    bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  }
  return JSON.parse(new TextDecoder().decode(bytes));
}
async function shareLink(){
  let url;
  try{ url = location.href.split("#")[0] + "#m=" + await encodeShare(); }
  catch(e){ toast("Couldn't build a link in this browser."); return; }
  try{ await navigator.clipboard.writeText(url); toast("Link copied. Anyone who opens it sees this map and box"+(parties.some(p=>p.photo)?", without your uploaded photos.":".")); }
  catch(e){ showLinkBox(url); }
}
function showLinkBox(url){
  const t = document.getElementById("toast");
  t.innerHTML = "";
  t.appendChild(el("span",null,"Copy this link:"));
  const i = el("input","link-box"); i.value=url; i.readOnly=true;
  t.appendChild(i); t.classList.add("show"); i.focus(); i.select();
  clearTimeout(toastTimer); toastTimer = setTimeout(()=>t.classList.remove("show"), 15000);
}
async function loadFromHash(){
  const m = location.hash.match(/^#m=([zj][A-Za-z0-9_-]+)$/);
  if(!m) return;
  try{
    const d = await decodeShare(m[1]);
    applyData(d); selectedState=null; save(); renderAll();
    toast("Loaded a shared map.", {label:"Undo", fn:undo});
  }catch(e){ toast("That share link is damaged or incomplete."); }
  history.replaceState(null, "", location.pathname + location.search);
}

/* ============================== IMAGE EXPORT ============================== */
function themeColors(){
  const cs = getComputedStyle(document.body), v = n => cs.getPropertyValue(n).trim();
  return {empty:v("--map-empty"), ink:v("--ink"), muted:v("--muted-2"), bg:v("--bg"), sub:v("--muted")};
}
function saveBlob(blob, suffix){
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = (electionMeta.title||"electoral-map").replace(/[^a-z0-9]+/gi,"-").replace(/^-|-$/g,"").toLowerCase()+suffix+".png";
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href), 4000);
}
// The election box as a PNG: a cleaned-up copy of the on-screen box, drawn through an SVG.
async function downloadBox(){
  try{
    const live = document.querySelector(".infobox");
    const W = 400, SCALE = 3;
    const box = live.cloneNode(true);
    box.style.cssText = `width:${W}px;max-width:none;margin:0`;
    if(activeTab==="president") box.querySelector(".infobox-map").replaceChildren(buildMapSvg(null, themeColors())); // colours baked in
    box.querySelectorAll("tr.cand-row").forEach(tr=>{ if([...tr.querySelectorAll("td")].every(td=>!td.textContent.trim())) tr.remove(); });
    box.querySelectorAll(".ed").forEach(e=>{ if(!e.textContent.trim()) e.textContent = e.closest("td.cand") ? "—" : ""; e.removeAttribute("contenteditable"); });
    await Promise.all([...box.querySelectorAll("img")].map(async i=>{
      if(i.src.startsWith("data:")) return;
      const blob = await (await fetch(i.src)).blob();
      i.src = await new Promise(res=>{ const r=new FileReader(); r.onload=()=>res(r.result); r.readAsDataURL(blob); });
    }));
    const holder = el("div"); holder.style.cssText = `position:absolute;left:-9999px;top:0;width:${W}px`;
    holder.appendChild(box); document.body.appendChild(holder);
    const H = Math.ceil(box.getBoundingClientRect().height);
    holder.remove();
    const cs = getComputedStyle(document.body);
    const vars = ["--ink","--muted","--box","--box-line","--link","--map-empty"].map(n=>`${n}:${cs.getPropertyValue(n)}`).join(";");
    const css = [...document.styleSheets].flatMap(sh=>{ try{ return [...sh.cssRules]; }catch(e){ return []; } })
      .filter(r=>r.selectorText && r.selectorText.includes(".infobox")).map(r=>r.cssText).join("\n");
    const xml = new XMLSerializer().serializeToString(box);
    const svg = `<svg xmlns="${SVG_NS}" width="${W*SCALE}" height="${H*SCALE}" viewBox="0 0 ${W} ${H}"><foreignObject width="${W}" height="${H}"><div xmlns="http://www.w3.org/1999/xhtml" style="${vars}"><style>*{box-sizing:border-box}${css.replace(/&/g,"&amp;").replace(/</g,"&lt;")}</style>${xml}</div></foreignObject></svg>`;
    const img = new Image();
    await new Promise((res,rej)=>{ img.onload=res; img.onerror=rej; img.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg); });
    const cv = document.createElement("canvas"); cv.width=W*SCALE; cv.height=H*SCALE;
    cv.getContext("2d").drawImage(img,0,0);
    cv.toBlob(b=>b ? saveBlob(b,"-box") : toast("Couldn't create the image."), "image/png");
  }catch(e){ toast("Couldn't create the image in this browser."); }
}
async function downloadPng(){
  try{
    const colors = themeColors();
    const svg = buildMapSvg(null, colors);
    const MW = 2040, MH = Math.round(MW*593/1020);
    svg.setAttribute("xmlns", SVG_NS); svg.setAttribute("width", MW); svg.setAttribute("height", MH);
    const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)], {type:"image/svg+xml"}));
    const img = new Image();
    await new Promise((res,rej)=>{ img.onload=res; img.onerror=rej; img.src=url; });
    if(document.fonts && document.fonts.ready) await document.fonts.ready;

    const pad = 60, top = 250, W = MW+pad*2, H = top+MH+90;
    const cv = document.createElement("canvas"); cv.width=W; cv.height=H;
    const g = cv.getContext("2d");
    g.fillStyle = colors.bg; g.fillRect(0,0,W,H);
    g.fillStyle = colors.ink; g.font = '700 56px Georgia, serif'; g.textBaseline="top";
    g.fillText(electionMeta.title || "Electoral map", pad, 48);

    // tally bar
    const o = presidentOutcome();
    const shown = o.ranked.filter(p=>(o.totals[p.id]||0)>0);
    const barY = 140, barH = 64, barW = W-pad*2;
    g.fillStyle = colors.empty; g.fillRect(pad, barY, barW, barH);
    let x = pad;
    shown.forEach(p=>{
      const w = barW*(o.totals[p.id]/Math.max(1,o.grandTotal));
      g.fillStyle = p.color; g.fillRect(x, barY, w, barH);
      if(w>90){ g.fillStyle=textOn(p.color); g.font='700 34px Arial, sans-serif'; g.textBaseline="middle"; g.fillText(`${p.abbr} ${o.totals[p.id]}`, x+18, barY+barH/2); }
      x += w;
    });
    g.strokeStyle = colors.ink; g.lineWidth = 3; g.beginPath(); g.moveTo(pad+barW/2, barY-10); g.lineTo(pad+barW/2, barY+barH+10); g.stroke();
    g.fillStyle = colors.sub; g.font='500 28px Arial, sans-serif'; g.textBaseline="top"; g.textAlign="right";
    const res = o.winner ? `${o.winner.nominee||o.winner.name} wins · ${o.need} to win` : (o.unassigned>0 ? `${o.unassigned} undecided · ${o.need} to win` : `No majority · ${o.need} to win`);
    g.fillText(res, W-pad, 52+10); g.textAlign="left";

    g.drawImage(img, pad, top, MW, MH);
    URL.revokeObjectURL(url);
    g.fillStyle = colors.sub; g.font='400 26px Arial, sans-serif';
    g.fillText("Made with Electoral Map Studio · zachzc3.github.io/alternate-american-elections/map-studio", pad, H-56);

    cv.toBlob(blob=>{
      if(!blob){ toast("Couldn't create the image."); return; }
      saveBlob(blob,"");
    }, "image/png");
  }catch(e){ toast("Couldn't create the image in this browser."); }
}

// Optional per-party/global fields that only matter for the Wikipedia-style election box —
// left blank they simply don't appear there, and the map/tallies work fine without them.
let detailsOpen = false;
function renderCandidateDetails(){
  const el = document.createElement("details"); el.className="card"; el.open = detailsOpen;
  el.innerHTML = `<summary>Candidate details</summary><div class="tool-hint">You can also click any name or number in the election box to edit it there.</div>`;
  el.addEventListener("toggle", ()=>{ detailsOpen = el.open; });

  let fieldNo = 0;
  const mkField = (labelText, value, onChange, type)=>{
    const wrap = document.createElement("div");
    const lab = document.createElement("div"); lab.className="field-label"; lab.style.margin="8px 0 4px"; lab.textContent=labelText;
    const inp = document.createElement("input");
    inp.className="ev-input"; inp.type=type||"text"; inp.value = value==null?"":value;
    inp.addEventListener("change", e=>{ onChange(type==="number" ? (e.target.value===""?null:+e.target.value) : e.target.value); save(); renderSoon(); });
    inp.dataset.fk = "f"+(fieldNo++); inp.setAttribute("aria-label", labelText);
    wrap.appendChild(lab); wrap.appendChild(inp);
    el.appendChild(wrap);
  };

  mkField("Election title", electionMeta.title, v=>electionMeta.title=v);
  mkField("Date", electionMeta.date, v=>electionMeta.date=v);
  mkField("Turnout %", electionMeta.turnoutPct, v=>electionMeta.turnoutPct=v, "number");
  mkField("Turnout change (points)", electionMeta.turnoutChange, v=>electionMeta.turnoutChange=v, "number");
  mkField("Votes for other candidates", electionMeta.otherVotes, v=>electionMeta.otherVotes=v, "number");

  parties.forEach(p=>{
    const hd = document.createElement("div");
    hd.style.cssText = "margin-top:14px;font-weight:700;font-size:.85rem;display:flex;align-items:center;gap:6px";
    hd.innerHTML = `<span class="dot" style="background:${p.color}"></span>${esc(p.name)}`;
    el.appendChild(hd);
    mkField("Nominee", p.nominee, v=>p.nominee=v);
    mkField("Running mate", p.runningMate, v=>p.runningMate=v);
    mkField("Home state", p.homeState, v=>p.homeState=v);
    mkField("Popular votes", p.popularVotes, v=>p.popularVotes=v, "number");
    const ph = document.createElement("div");
    const up = document.createElement("button"); up.className="link-btn"; up.textContent = p.photo ? "Change photo" : "Upload photo";
    up.addEventListener("click", ()=>pickPhoto(p)); ph.appendChild(up);
    if(p.photo){
      const rm = document.createElement("button"); rm.className="link-btn"; rm.style.marginLeft="14px"; rm.textContent="Remove photo";
      rm.addEventListener("click", ()=>{ delete p.photo; save(); renderAll(); }); ph.appendChild(rm);
    }
    el.appendChild(ph);
  });

  mkField("Prior winner's name", electionMeta.priorNominee, v=>electionMeta.priorNominee=v);
  const priorLabel = document.createElement("div"); priorLabel.className="field-label"; priorLabel.style.margin="8px 0 4px"; priorLabel.textContent="Prior winner's party";
  el.appendChild(priorLabel);
  const priorGrid = document.createElement("div"); priorGrid.className="assign-grid";
  parties.forEach(p=>{
    const b = document.createElement("button");
    const picked = electionMeta.priorParty===p.id;
    b.className="assign-btn"+(picked?" picked":"");
    if(picked) { b.style.background=p.color; b.style.color=textOn(p.color); }
    b.textContent = p.abbr;
    b.addEventListener("click", ()=>{ electionMeta.priorParty=p.id; save(); renderAll(); });
    priorGrid.appendChild(b);
  });
  el.appendChild(priorGrid);

  return el;
}

/* ============================== TALLY ============================== */
function computeTally(mode){
  const totals = {}; parties.forEach(p=>totals[p.id]=0);
  let grandTotal = 0;
  if(mode==="president"){
    STATES.forEach(s=>{
      const abbr=s[1];
      if(!included[abbr]) return;
      const split = districtStates[abbr];
      if(split){
        const a = assignments[abbr];
        grandTotal+=split.atLargeEv;
        if(a && totals[a.party]!=null) totals[a.party]+=split.atLargeEv;
        split.districts.forEach(d=>{
          grandTotal+=d.ev;
          if(totals[d.winner]!=null) totals[d.winner]+=d.ev;
        });
      } else {
        const ev = evOf(abbr);
        const a = assignments[abbr];
        if(a && totals[a.party]!=null){ totals[a.party]+=ev; grandTotal+=ev; }
        else grandTotal+=ev;
      }
    });
  } else if(mode==="house"){
    STATES.forEach(s=>{
      const abbr=s[1];
      if(!included[abbr] || abbr==="DC") return;
      grandTotal++;
      const p = houseAssign[abbr];
      if(p && totals[p]!=null) totals[p]++;
    });
  } else if(mode==="senate"){
    Object.keys(senateAssign).forEach(k=>{
      const abbr = k.split("-")[0];
      if(!included[abbr]) return;
      grandTotal++;
      const p = senateAssign[k];
      if(p && totals[p]!=null) totals[p]++;
    });
  }
  return {totals, grandTotal};
}

/* ============================== PRESIDENT TAB (real SVG map) ============================== */
const SVG_NS = "http://www.w3.org/2000/svg";

function renderPresidentLeft(){
  const wrap = document.getElementById("sideLeft"); wrap.innerHTML="";
  if(selectedState) wrap.appendChild(renderStateDetail());
  wrap.appendChild(renderYearPicker());
  wrap.appendChild(renderPartyManager());
  wrap.appendChild(renderCandidateDetails());
  wrap.appendChild(renderEvEditor());
  wrap.appendChild(renderScenarios());
  const reset = document.createElement("button");
  const y = loadedYear();
  reset.className="reset-btn"; reset.textContent = y===BLANK_YEAR ? "Start 2028 over" : `Reset to the real ${y} result`;
  reset.addEventListener("click", ()=>loadElection(y));
  wrap.appendChild(reset);
}

function applyStateVisual(el, abbr){
  const inc = included[abbr] !== false;
  el.classList.toggle("excluded", !inc);
  el.classList.toggle("selected", selectedState===abbr);
  const a = assignments[abbr];
  if(inc && a){
    const p = partyOf(a.party);
    el.style.fill = p ? shade(p.color, a.strength) : "";
  } else {
    el.style.fill = "";
  }
}

function renderPresidentCenter(){
  const c = document.getElementById("center"); c.innerHTML="";
  c.appendChild(renderToolbar());
  c.appendChild(presidentBox());
  c.appendChild(renderDistrictChips());
}

/* ---------- results: winner / tie / contingent, and paths to a majority ---------- */
function presidentOutcome(){
  const {totals, grandTotal} = computeTally("president");
  const need = Math.floor(grandTotal/2)+1;
  const ranked = parties.slice().sort((a,b)=>(totals[b.id]||0)-(totals[a.id]||0));
  const assigned = parties.reduce((s,p)=>s+(totals[p.id]||0),0);
  const winner = ranked.find(p=>(totals[p.id]||0)>=need) || null;
  return {totals, grandTotal, need, ranked, assigned, unassigned: grandTotal-assigned, winner};
}

// Every separately-awarded unit a party currently holds: whole states, plus at-large and
// district votes for split states. Largest first.
function unitsWonBy(pid){
  const units = [];
  STATES.forEach(s=>{
    const abbr = s[1];
    if(included[abbr]===false) return;
    const a = assignments[abbr], split = districtStates[abbr];
    if(split){
      if(a && a.party===pid && split.atLargeEv>0) units.push({label:abbr, ev:split.atLargeEv});
      split.districts.forEach(d=>{ if(d.winner===pid && d.ev>0) units.push({label:d.id, ev:d.ev}); });
    } else if(a && a.party===pid){
      const ev = evOf(abbr); if(ev>0) units.push({label:abbr, ev});
    }
  });
  return units.sort((x,y)=>y.ev-x.ev);
}
// Fewest units to take from `from` so that `to` reaches `need` (largest-first is optimal for count).
function fewestToWin(to, from, totals, need){
  let have = totals[to]||0; const picks = [];
  for(const u of unitsWonBy(from)){ if(have>=need) break; picks.push(u); have+=u.ev; }
  return have>=need ? picks : null;
}
// Fewest units to take from `from` so that it falls below `need`.
function fewestToDeny(from, totals, need){
  let have = totals[from]||0; const picks = [];
  for(const u of unitsWonBy(from)){ if(have<need) break; picks.push(u); have-=u.ev; }
  return have<need ? picks : null;
}
const unitList = picks => picks.map(u=>`${u.label} (${u.ev})`).join(", ");

function renderPresidentResult(){
  const o = presidentOutcome();
  const card = el("div","card result");
  const head = el("div","result-head");
  const lines = [];
  const top = o.ranked[0], second = o.ranked[1];
  const t = p => o.totals[p.id]||0;

  if(o.winner){
    head.innerHTML = `<span class="dot big" style="background:${esc(o.winner.color)}"></span><b>${esc(o.winner.nominee||o.winner.name)} wins</b> <span class="mono">${t(o.winner)}–${second?t(second):0}</span>`;
    const rival = o.ranked.find(p=>p.id!==o.winner.id);
    if(rival){
      const flip = fewestToWin(rival.id, o.winner.id, o.totals, o.need);
      if(flip) lines.push(`<b>${esc(rival.name)}</b> wins by flipping ${flip.length} ${flip.length===1?"state":"states"}: ${esc(unitList(flip))}.`);
    }
    const deny = fewestToDeny(o.winner.id, o.totals, o.need);
    if(deny) lines.push(`Fewest flips to deny ${esc(o.winner.name)} a majority: ${esc(unitList(deny))} (sends it to the House).`);
  } else if(o.unassigned>0){
    head.innerHTML = `<b>Undecided</b> <span class="muted">${o.unassigned} electoral votes unassigned</span>`;
    o.ranked.filter(p=>t(p)>0 || p===top).slice(0,3).forEach(p=>{
      const more = o.need - t(p);
      lines.push(more<=o.unassigned
        ? `<span class="dot" style="background:${esc(p.color)}"></span>${esc(p.name)} needs <b>${more}</b> more of the ${o.unassigned} left.`
        : `<span class="dot" style="background:${esc(p.color)}"></span>${esc(p.name)} can't reach ${o.need} even with every unassigned vote.`);
    });
  } else {
    const tie = second && t(top)===t(second);
    head.innerHTML = tie
      ? `<b>${t(top)}–${t(second)} tie</b> <span class="muted">no majority</span>`
      : `<b>No majority</b> <span class="muted">${esc(top.name)} leads with ${t(top)} of ${o.need} needed</span>`;
    const elig = o.ranked.filter(p=>t(p)>0).slice(0,3);
    lines.push(`Goes to a contingent election: the House picks the President from ${esc(elig.map(p=>p.name).join(", "))}; the Senate picks the Vice President from the top two.`);
    const go = el("button","link-btn","See the House vote →");
    go.addEventListener("click", ()=>setTab("house"));
    card.appendChild(head);
    if(lines.length){ const ul=el("div","result-lines"); ul.innerHTML=lines.map(l=>`<div>${l}</div>`).join(""); card.appendChild(ul); }
    card.appendChild(go);
    return withCompetitive(card);
  }
  card.appendChild(head);
  if(lines.length){ const ul=el("div","result-lines"); ul.innerHTML=lines.map(l=>`<div>${l}</div>`).join(""); card.appendChild(ul); }
  return withCompetitive(card);
}
// Chips for every state not rated Safe, largest first — the map's battleground at a glance.
function withCompetitive(card){
  const comp = STATES.filter(s=>{
    const a = assignments[s[1]];
    return included[s[1]]!==false && a && a.strength && a.strength!=="safe" && partyOf(a.party);
  }).sort((x,y)=>evOf(y[1])-evOf(x[1]));
  if(comp.length){
    const row = el("div","comp-row");
    row.appendChild(el("span","comp-label","Not safe:"));
    comp.forEach(s=>{
      const a = assignments[s[1]], p = partyOf(a.party);
      const chip = el("button","comp-chip");
      chip.innerHTML = `<span class="dot" style="background:${esc(p.color)}"></span>${s[1]} <span class="mono">${evOf(s[1])}</span> <span class="muted">${STRENGTH_LABEL[a.strength]} ${esc(p.abbr)}</span>`;
      chip.title = `${s[0]}: ${STRENGTH_LABEL[a.strength]} ${p.name}`;
      chip.addEventListener("click", ()=>openDetails(s[1]));
      row.appendChild(chip);
    });
    card.appendChild(row);
  }
  return card;
}

/* ---------- brush toolbar (works the same with mouse or touch) ---------- */
function renderToolbar(){
  const card = el("div","toolbar");
  const tools = el("div","tool-row");
  const mk = (id, label, color, title)=>{
    const b = el("button","tool-btn"+(brushMode===id?" active":""), label);
    if(color){ b.style.setProperty("--pc", color); b.style.setProperty("--pt", textOn(color)); b.classList.add("party-tool"); }
    if(title) b.title = title;
    b.addEventListener("click", ()=>{ brushMode=id; renderPresidentCenter(); });
    tools.appendChild(b);
  };
  mk("cycle","Cycle",null,"Each tap moves a state to the next party");
  parties.forEach(p=>mk(p.id, p.abbr, p.color, "Paint "+p.name));
  mk("clear","Clear",null,"Tap a state to make it unassigned");
  mk("details","Details",null,"Tap a state to edit it");
  card.appendChild(tools);

  const srow = el("div","strength-row");
  STRENGTHS.forEach(st=>{
    const b = el("button","strength-btn"+(brushStrength===st?" active":""), STRENGTH_LABEL[st]);
    b.addEventListener("click", ()=>{ brushStrength=st; renderPresidentCenter(); });
    srow.appendChild(b);
  });
  card.appendChild(srow);
  return card;
}

function openDetails(abbr){
  selectedState = abbr;
  if(activeTab!=="president") setTab("president"); else renderAll();
  if(narrow()) document.getElementById("sideLeft").scrollIntoView({behavior:"smooth", block:"start"});
}

/* ---------- the map ---------- */
function hexToRgb(h){
  h = String(h).replace("#","");
  if(h.length===3) h = h.split("").map(c=>c+c).join("");
  const n = parseInt(h,16); return [(n>>16)&255,(n>>8)&255,n&255];
}
// Weaker ratings are lighter tints of the party colour, as on Wikipedia's prediction maps.
const STRENGTH_TINT = {safe:1, likely:0.76, lean:0.54, tilt:0.34};
function shade(hex, strength){
  const k = STRENGTH_TINT[strength] || 1;
  return "#"+hexToRgb(hex).map(c=>Math.round(255-(255-c)*k).toString(16).padStart(2,"0")).join("");
}
// Black or white, whichever reads better on this fill.
function textOn(hex){
  const [r,g,b] = hexToRgb(hex).map(c=>{ c/=255; return c<=0.03928 ? c/12.92 : Math.pow((c+0.055)/1.055,2.4); });
  return 0.2126*r+0.7152*g+0.0722*b > 0.179 ? "#000" : "#fff";
}
// LABEL_POS came from a map whose text starts at x and sits on baseline y. Labels here are
// centred, so shift by half the width of the real electoral-vote count that spot was placed for.
function labelCentre(s, pos){ return pos.x + String(s[2]).length*7.8; }

// Builds the map SVG. With handlers, it's the live interactive map; with exportColors it's
// a self-contained picture (all colours and fonts inline) for the election box and PNG download.
// view = {fill(abbr), label(abbr)} draws something other than the presidential result.
function buildMapSvg(handlers, exportColors, view){
  const X = exportColors;
  const svg = document.createElementNS(SVG_NS,"svg");
  svg.setAttribute("viewBox",MAP_VIEWBOX);
  if(!X) svg.setAttribute("class","usmap");
  const labelAttrs = (t, size)=>{
    if(!X) return;
    t.setAttribute("fill",X.ink); t.setAttribute("font-family","Helvetica Neue, Arial, sans-serif");
    t.setAttribute("font-weight","700"); t.setAttribute("font-size",size);
  };

  STATES.forEach(s=>{
    const abbr = s[1];
    const d = STATE_PATHS[abbr];
    if(!d) return;
    const path = document.createElementNS(SVG_NS,"path");
    path.setAttribute("d", d); path.setAttribute("data-abbr", abbr);
    if(X){
      const a = assignments[abbr], p = included[abbr]!==false && a && partyOf(a.party);
      if(included[abbr]===false){ path.setAttribute("fill","none"); path.setAttribute("stroke",X.muted); path.setAttribute("stroke-dasharray","3 2"); }
      else { path.setAttribute("fill", (view ? view.fill(abbr, svg) : p && shade(p.color, a.strength)) || X.empty); path.setAttribute("stroke","#0d1117"); }
      path.setAttribute("stroke-width","1");
    } else {
      const title = document.createElementNS(SVG_NS,"title");
      title.textContent = `${s[0]} — ${evOf(abbr)} EV`;
      path.appendChild(title);
      applyStateVisual(path, abbr);
      if(handlers) handlers(path, abbr);
    }
    svg.appendChild(path);
  });

  // Leader lines for the small Northeast cluster — one static decorative path, hand-drawn
  // to connect each of those states to its callout label position below.
  const leaderLines = document.createElementNS(SVG_NS,"path");
  leaderLines.setAttribute("d", LEADER_LINES_D);
  leaderLines.setAttribute("class","leader-line");
  leaderLines.setAttribute("fill","none");
  if(X){ leaderLines.setAttribute("stroke",X.ink); leaderLines.setAttribute("stroke-width","1.6"); leaderLines.setAttribute("stroke-linecap","round"); }
  svg.appendChild(leaderLines);

  // Electoral-vote labels at hand-placed positions: inline on the shape for normal-sized
  // states, or as a combined "XX N" callout label for the small Northeast cluster.
  const labelLayer = document.createElementNS(SVG_NS,"g");
  labelLayer.setAttribute("class","map-labels");
  STATES.forEach(s=>{
    const abbr = s[1];
    const pos = LABEL_POS[abbr];
    if(!pos) return;
    const text = document.createElementNS(SVG_NS,"text");
    text.setAttribute("x",pos.callout ? pos.x : labelCentre(s,pos)); text.setAttribute("y",pos.y);
    text.setAttribute("class","ev-label"+(pos.callout?" callout-label":""));
    labelAttrs(text, pos.callout?22:28);
    if(X) text.setAttribute("text-anchor", pos.callout?"start":"middle");
    const n = view ? view.label(abbr) : evOf(abbr);
    text.textContent = pos.callout ? `${abbr} ${n}` : n;
    if(!pos.callout && abbr!=="HI" && included[abbr]!==false){ // Hawaii's number sits in the ocean
      const a = assignments[abbr], p = a && partyOf(a.party);
      const fill = view ? view.fill(abbr) : p && shade(p.color, a.strength);
      if(fill){ const ink = fill[0]==="#" ? textOn(fill) : "#000"; if(X) text.setAttribute("fill",ink); else text.style.fill = ink; }
    }
    if(handlers && pos.callout){ // tiny states: the label is a much easier target than the shape
      text.classList.add("hit"); handlers(text, abbr);
    }
    labelLayer.appendChild(text);
  });

  // Congressional-district insets — drawn for ANY district (on ANY state with districts turned
  // on) whose winner actually differs from its state's own at-large winner, same rule a real
  // results map uses: no need to call out a district that already matches the color it sits on.
  // ME-2/NE-2 use the reference map's own hand-placed spot; anything else falls back to a small
  // computed position near that state's label, since no curated spot exists for it.
  if(!view) Object.entries(districtStates).forEach(([stateAbbr, split])=>{
    if(included[stateAbbr]===false) return;
    const stateWinner = assignments[stateAbbr] && assignments[stateAbbr].party;
    let fallbackI = 0;
    split.districts.forEach(d=>{
      if(d.winner === stateWinner || !partyOf(d.winner)) return;
      const inset = SPLIT_INSET[d.id] || fallbackInsetPos(stateAbbr, fallbackI++);

      const circle = document.createElementNS(SVG_NS,"circle");
      circle.setAttribute("cx",inset.cx); circle.setAttribute("cy",inset.cy); circle.setAttribute("r",inset.r);
      circle.setAttribute("class","district-inset");
      const p = partyOf(d.winner);
      if(X){ circle.setAttribute("fill", p ? p.color : X.empty); circle.setAttribute("stroke","#0d1117"); }
      else {
        if(p) circle.style.fill = p.color;
        const dTitle = document.createElementNS(SVG_NS,"title");
        dTitle.textContent = `${d.id} — ${d.ev} EV (congressional district)`;
        circle.appendChild(dTitle);
        if(handlers) wireDistrict(circle, stateAbbr, d);
      }
      svg.appendChild(circle);
      const dLabel = document.createElementNS(SVG_NS,"text");
      dLabel.setAttribute("x",inset.cx); dLabel.setAttribute("y",inset.cy+8);
      dLabel.setAttribute("text-anchor","middle");
      dLabel.setAttribute("class","ev-label district-inset-label");
      labelAttrs(dLabel, 22);
      if(p){ if(X) dLabel.setAttribute("fill",textOn(p.color)); else dLabel.style.fill = textOn(p.color); }
      dLabel.textContent = d.ev;
      labelLayer.appendChild(dLabel);
    });
  });

  svg.appendChild(labelLayer);
  return svg;
}

// One district (inset circle or chip) responds to the current tool just like a state does.
function applyToolToDistrict(stateAbbr, d){
  const stateWinner = assignments[stateAbbr] && assignments[stateAbbr].party;
  if(brushMode==="details"){ openDetails(stateAbbr); return; }
  if(brushMode==="clear") d.winner = stateWinner || parties[0].id;
  else if(brushMode==="cycle") d.winner = nextPartyId(d.winner);
  else d.winner = brushMode;
  save(); renderAll();
}
function wireDistrict(node, stateAbbr, d){
  node.addEventListener("click", ()=>applyToolToDistrict(stateAbbr, d));
  node.addEventListener("contextmenu", e=>{
    e.preventDefault();
    if(lastPointerType==="touch") return;
    d.winner=(assignments[stateAbbr]&&assignments[stateAbbr].party)||parties[0].id; save(); renderAll();
  });
}

// Touch: long-press opens details (the phone stand-in for double-click); a long-press also
// fires contextmenu on Android, which must not clear the state.
let lastPointerType = "mouse", lpTimer = null, lpStart = null, suppressClickUntil = 0;
let lastClick = null; // {abbr, before, t} — lets a double-click undo the two clicks that made it

function wireStateHandlers(node, abbr){
  node.addEventListener("pointerdown", e=>{
    lastPointerType = e.pointerType;
    clearTimeout(lpTimer);
    if(e.pointerType!=="touch") return;
    lpStart = {x:e.clientX, y:e.clientY};
    lpTimer = setTimeout(()=>{
      suppressClickUntil = Date.now()+800;
      if(navigator.vibrate) try{ navigator.vibrate(15); }catch(_){}
      openDetails(abbr);
    }, 550);
  });
  node.addEventListener("pointermove", e=>{
    if(lpStart && Math.hypot(e.clientX-lpStart.x, e.clientY-lpStart.y)>10){ clearTimeout(lpTimer); lpStart=null; }
  });
  ["pointerup","pointercancel","pointerleave"].forEach(ev=>node.addEventListener(ev, ()=>{ clearTimeout(lpTimer); lpStart=null; }));

  node.addEventListener("click", ()=>{
    if(Date.now()<suppressClickUntil) return;
    if(included[abbr]===false){ if(brushMode==="details") openDetails(abbr); return; }
    if(brushMode==="details"){ openDetails(abbr); return; }
    const cur = assignments[abbr];
    const now = Date.now();
    if(lastClick && lastClick.abbr===abbr && now-lastClick.t<450) lastClick.t = now;
    else lastClick = {abbr, before: cur ? Object.assign({},cur) : null, t:now};
    if(brushMode==="clear") delete assignments[abbr];
    else if(brushMode==="cycle") assignments[abbr] = {party:nextPartyId(cur && cur.party), strength:brushStrength};
    else assignments[abbr] = {party:brushMode, strength:brushStrength};
    // districts nobody has been given yet follow their state
    if(districtStates[abbr] && assignments[abbr]) districtStates[abbr].districts.forEach(d=>{ if(!partyOf(d.winner)) d.winner = assignments[abbr].party; });
    save(); renderAll();
  });
  node.addEventListener("contextmenu", e=>{
    e.preventDefault();
    if(lastPointerType==="touch" || included[abbr]===false) return;
    delete assignments[abbr];
    save(); renderAll();
  });
  node.addEventListener("dblclick", ()=>{
    if(brushMode==="details") return;
    // put back whatever the two clicks of this double-click changed
    if(lastClick && lastClick.abbr===abbr && Date.now()-lastClick.t<800){
      if(lastClick.before) assignments[abbr] = lastClick.before; else delete assignments[abbr];
      lastClick = null; save();
    }
    openDetails(abbr);
  });
}

function renderDistrictChips(){
  const c = el("div","district-chips");
  // Split-vote controls — full editable chip list for every district on every state that
  // currently has districts turned on; only the ones that diverge also get a map inset above.
  const splitRow = document.createElement("div"); splitRow.className="split-votes";
  Object.entries(districtStates).forEach(([stateAbbr, sd])=>{
    sd.districts.forEach(d=>{
      const p = partyOf(d.winner);
      const chip = document.createElement("button");
      chip.className="split-chip";
      chip.style.background = p ? p.color : "var(--map-empty)"; if(p) chip.style.color = textOn(p.color);
      chip.title = `${d.id} (${d.ev} EV, congressional district)`;
      chip.innerHTML = `${esc(d.id)} <span class="n">${d.ev} EV</span>`;
      wireDistrict(chip, stateAbbr, d);
      splitRow.appendChild(chip);
    });
  });
  c.appendChild(splitRow);

  c.appendChild(el("div","tool-hint",""+(Object.keys(districtStates).length ? "States split by district give 2 votes to the statewide winner and 1 per congressional district. Click a district above to change it. " : "")+"On the map: right-click clears a state; double-click or long-press opens its details."));
  return c;
}

// Mirrors how Wikipedia's own election infoboxes phrase "states carried": states won outright,
// plus DC and any congressional district picked up separately from that state's at-large winner
// (e.g. Trump: "31 + ME-02", Harris: "19 + DC + NE-02" in the real 2024 box).
function statesCarried(partyId){
  let count = 0; const extras = [];
  STATES.forEach(s=>{
    const abbr = s[1];
    if(included[abbr]===false) return;
    const a = assignments[abbr];
    const won = a && a.party===partyId;
    if(abbr==="DC"){ if(won) extras.push("DC"); return; }
    if(won) count++;
  });
  Object.entries(districtStates).forEach(([abbr, sd])=>{
    if(included[abbr]===false) return;
    const stateWinner = assignments[abbr] && assignments[abbr].party;
    sd.districts.forEach(d=>{
      if(d.winner===partyId && d.winner!==stateWinner) extras.push(d.id.replace("-","-0"));
    });
  });
  return {count, extras};
}

/* ============================== ELECTION BOX (Wikipedia-style) ============================== */
const photoOf = (p, name) => p.photo && name===p.nominee ? p.photo : aaePortrait(name, "portraits/");

// Uploads are shrunk to portrait size so they fit in this browser's storage.
function pickPhoto(p){
  const inp = document.createElement("input"); inp.type="file"; inp.accept="image/*";
  inp.addEventListener("change", async ()=>{
    const f = inp.files[0]; if(!f) return;
    const url = URL.createObjectURL(f);
    try{
      const img = new Image();
      await new Promise((res,rej)=>{ img.onload=res; img.onerror=rej; img.src=url; });
      const W=330, H=440, k=Math.max(W/img.width, H/img.height);
      const cv = document.createElement("canvas"); cv.width=W; cv.height=H;
      const g = cv.getContext("2d"); g.fillStyle="#fff"; g.fillRect(0,0,W,H);
      g.drawImage(img, (W-img.width*k)/2, 0, img.width*k, img.height*k); // crop from the bottom, keep the face
      const cur = partyOf(p.id); if(!cur) return;
      cur.photo = cv.toDataURL("image/jpeg",0.85);
      save(); renderAll();
    }catch(e){ toast("That file couldn't be read as an image."); }
    finally{ URL.revokeObjectURL(url); }
  });
  inp.click();
}

// A piece of box text you can click and retype. `who` is a party id, or "" for the election itself.
function editable(who, field, value, hint){
  const text = value==null ? "" : typeof value==="number" ? value.toLocaleString("en-US") : value;
  return `<span class="ed" contenteditable="plaintext-only" role="textbox" spellcheck="false" aria-label="${esc(hint)}" data-who="${esc(who)}" data-field="${field}" data-fk="b-${esc(who)}-${field}" data-hint="${esc(hint)}">${esc(text)}</span>`;
}
const NUMERIC = ["popularVotes","turnoutPct"];
function wireEditable(node){
  const before = node.textContent;
  node.addEventListener("keydown", e=>{
    if(e.key==="Enter"){ e.preventDefault(); node.blur(); }
    else if(e.key==="Escape"){ node.textContent = before; node.blur(); }
  });
  node.addEventListener("blur", ()=>{
    const text = node.textContent.trim();
    if(!node.isConnected || text===before.trim()) return;
    const {who, field} = node.dataset;
    const target = who ? partyOf(who) : electionMeta;
    if(!target) return;
    let v = text;
    if(NUMERIC.includes(field)){
      v = text==="" ? null : Number(text.replace(/[,%\s]/g,""));
      if(v!==null && !(v>=0 && isFinite(v))){ node.textContent = before; toast("That needs to be a number."); return; }
    }
    if(field==="name" && !v) v = "Party";
    target[field] = v;
    save(); renderSoon();
  });
}

function surname(name){
  const w = String(name||"").trim().split(/\s+/).filter(x=>!/^(jr|sr|ii|iii|iv)\.?$/i.test(x));
  return w[w.length-1] || "";
}
function ticketOf(p){ return [surname(p.nominee), surname(p.runningMate)].filter(Boolean).join("/") || "the "+p.name+" ticket"; }
function colorName(hex){
  const [r,g,b] = hexToRgb(hex).map(c=>c/255);
  const mx=Math.max(r,g,b), mn=Math.min(r,g,b), d=mx-mn;
  if(d<0.09) return mx>0.8 ? "white" : mx<0.2 ? "black" : "gray";
  let h = mx===r ? ((g-b)/d+6)%6 : mx===g ? (b-r)/d+2 : (r-g)/d+4; h*=60;
  return h<18||h>=340 ? "red" : h<42 ? "orange" : h<68 ? "yellow" : h<165 ? "green" : h<195 ? "teal" : h<250 ? "blue" : h<295 ? "purple" : "pink";
}
const capital = t => t.charAt(0).toUpperCase()+t.slice(1);
const listOf = a => a.length<2 ? a.join("") : a.slice(0,-1).join(", ")+(a.length>2?",":"")+" and "+a[a.length-1];

const navYear = (y, text) => !y ? "" : canLoad(y) ? `<button type="button" data-year="${y}" title="Load the ${y} election">${text}</button>` : text;

// Lays out one box. rows = [label, party => html, plain?]; foot = up to two [heading, name html, party html].
function buildBox({title, date, prev, next, meta, cands, rows, nameOf, svg, caption, foot}){
  const box = el("div","infobox");
  // like Wikipedia: up to three candidates side by side, then a second block underneath
  const per = cands.length===4 ? 2 : 3;
  const blocks = [];
  for(let i=0;i<cands.length;i+=per) blocks.push(cands.slice(i,i+per));
  const blockHtml = blocks.map(b=>`<table class="infobox-cands">
    <tr><td class="lab"></td>${b.map(p=>`<td class="pic"><button type="button" class="photo" data-photo="${esc(p.id)}" title="Upload a photo" aria-label="Upload a photo for ${esc(p.name)}"><img src="${esc(photoOf(p,nameOf(p)))}" alt="${esc(nameOf(p)||p.name)}"></button><div class="band" style="background:${esc(p.color)}"></div></td>`).join("")}</tr>
    ${rows.map(([label,fn])=>`<tr class="cand-row"><th scope="row">${label}</th>${b.map(p=>`<td class="cand">${fn(p)??""}</td>`).join("")}</tr>`).join("")}
  </table>`).join("");
  box.innerHTML = `<div class="infobox-title">${title}</div>
    <div class="infobox-nav"><span>${navYear(prev,"← "+prev)}</span><b>${date}</b><span>${navYear(next,next+" →")}</span></div>
    <div class="infobox-meta">${meta.join("<br>")}</div>
    ${blockHtml}
    <div class="infobox-map"></div>
    <div class="infobox-caption">${caption}</div>
    <table class="infobox-foot"><tr>${foot.map(f=>`<td><b>${f[0]}</b><br><br>${f[1]}<br>${f[2]}</td>`).join("")}</tr></table>`;
  box.querySelector(".infobox-map").appendChild(svg);
  box.querySelectorAll(".ed").forEach(wireEditable);
  box.querySelectorAll("[data-year]").forEach(b=>b.addEventListener("click", ()=>loadElection(+b.dataset.year)));
  box.querySelectorAll("[data-photo]").forEach(b=>b.addEventListener("click", ()=>pickPhoto(partyOf(b.dataset.photo))));
  return box;
}
const partyLink = p => `<span class="lk">${esc(p.name)}</span>`;

// True while the totals still match the real result, so its faithless-elector note applies.
function asRecorded(o){
  const e = REAL_ELECTIONS[electionMeta.year];
  if(!e || !e.note) return false;
  return Object.entries(e.win).every(([id, list])=>list.split(" ").every(ab=>included[ab]!==false && assignments[ab] && assignments[ab].party===id)) && o.grandTotal===538;
}
function presidentBox(){
  const o = presidentOutcome();
  const ev = p => o.totals[p.id]||0;
  const allVotes = parties.reduce((n,p)=>n+(p.popularVotes||0),0) + (+electionMeta.otherVotes||0);
  const pct = p => p.popularVotes && allVotes ? p.popularVotes/allVotes*100 : 0;
  // Wikipedia lists whoever won electoral votes or at least 5% of the popular vote
  let cands = o.ranked.filter(p=>ev(p)>0 || pct(p)>=5);
  if(!cands.length) cands = parties.slice(0,2);

  const year = +((electionMeta.title||"").match(/\b(1[7-9]|2\d)\d\d\b/)||[])[0] || null;
  const change = electionMeta.turnoutChange;
  const meta = [
    `${o.grandTotal} members of the <span class="lk">Electoral College</span>`,
    `${o.need} electoral votes needed to win`,
    `<b>Turnout</b> ${editable("","turnoutPct",electionMeta.turnoutPct,"Add turnout ")}%${change ? ` <span class="${change>0?"up":"down"}">${change>0?"▲":"▼"}</span> ${Math.abs(change)} pp` : ""}`
  ];
  const bold = (p,t) => o.winner && o.winner.id===p.id ? `<b>${t}</b>` : t;
  const rows = [
    ["Nominee", p=>`<b class="lk">${editable(p.id,"nominee",p.nominee,"Add name")}</b>`],
    ["Party", p=>`<span class="lk">${editable(p.id,"name",p.name,"Party")}</span>`],
    ["Home state", p=>`<span class="lk">${editable(p.id,"homeState",p.homeState,"Add state")}</span>`],
    ["Running mate", p=>`<b class="lk">${editable(p.id,"runningMate",p.runningMate,"Add name")}</b>`],
    ["Electoral vote", p=>bold(p, ev(p))],
    ["States carried", p=>{ const {count,extras}=statesCarried(p.id); return bold(p, [count].concat(extras.map(x=>esc(x.replace("-","\u2011")))).join(" + ")); }],
    ["Popular vote", p=>{ const top = Math.max(...cands.map(q=>q.popularVotes||0)); const t=editable(p.id,"popularVotes",p.popularVotes,"Add votes"); return p.popularVotes && p.popularVotes===top ? `<b>${t}</b>` : t; }],
    ["Percentage", p=>pct(p) ? (pct(p)===Math.max(...cands.map(pct)) ? `<b>${pct(p).toFixed(1)}%</b>` : pct(p).toFixed(1)+"%") : "—"],
  ];

  const holders = o.ranked.filter(p=>ev(p)>0);
  const weak = STATES.some(s=>{ const a=assignments[s[1]]; return included[s[1]]!==false && a && a.strength && a.strength!=="safe"; });
  const caption = "Presidential election results map. " +
    (holders.length ? capital(listOf(holders.map(p=>`${colorName(p.color)} denotes states won by ${esc(ticketOf(p))}`)))+". " : "") +
    (weak ? "Lighter shades mark closer states. " : "") +
    "Numbers indicate electoral votes cast by each state and the District of Columbia." +
    (asRecorded(o) ? " "+REAL_ELECTIONS[electionMeta.year].note : "");

  // Nobody is elected without a majority: say what happens instead of naming the leader
  let elected;
  if(o.winner) elected = ["Elected President", `<span class="lk">${esc(o.winner.nominee||o.winner.name)}</span>`, partyLink(o.winner)];
  else if(o.unassigned>0) elected = ["Elected President", "To be determined", o.unassigned===o.grandTotal ? "" : `${o.unassigned} electoral votes unassigned`];
  else {
    const c = contingent("house"), h = c.winner;
    if(c.noVote===c.grandTotal) elected = ["Elected President", "Decided by the House", ""]; else
    elected = ["Elected President", h ? `<span class="lk">${esc(h.p.nominee||h.p.name)}</span>` : "None (House deadlocked)", h ? partyLink(h.p)+"<br><small>by contingent election</small>" : ""];
  }
  const prior = partyOf(electionMeta.priorParty);
  return buildBox({
    title: editable("","title",electionMeta.title,"Election title"), date: editable("","date",electionMeta.date,"Date"),
    prev: year && year-4, next: year && year+4, meta, cands, rows, nameOf:p=>p.nominee,
    svg: buildMapSvg(wireStateHandlers), caption,
    foot: [["President before election", `<span class="lk">${editable("","priorNominee",electionMeta.priorNominee,"Add name")}</span>`, prior?partyLink(prior):""], elected]
  });
}

// The House and Senate tabs get their own box for the 12th Amendment vote they simulate.
function contingentBox(mode){
  const r = contingent(mode), house = mode==="house";
  const field = house ? "nominee" : "runningMate";
  const votes = {}; r.votes.forEach(v=>votes[v.p.id]=v.n);
  const cands = r.votes.length ? r.votes.map(v=>v.p) : parties.slice(0,2);
  const isWin = p => r.winner && r.winner.p.id===p.id;
  const n = p => votes[p.id]||0;
  const bold = (p,t)=> isWin(p) ? `<b>${t}</b>` : t;
  const seats = abbr => [0,1].map(i=>partyOf(senateAssign[abbr+"-"+i]));
  const view = {
    label: abbr => abbr==="DC" || (house && !partyOf(houseAssign[abbr])) ? "–" : house ? 1 : 2,
    fill: (abbr, svg) => {
      if(abbr==="DC") return null;
      if(house){ const p = partyOf(houseAssign[abbr]); return p ? shade(p.color) : null; }
      const [a,b] = seats(abbr);
      if(!a && !b) return null;
      if(a && b && a.id===b.id) return shade(a.color);
      if(svg){ // one senator each: stripes
        const c1 = a ? a.color : "#c8ccd1", c2 = b ? b.color : "#c8ccd1";
        const g = document.createElementNS(SVG_NS,"pattern");
        [["id","sp-"+abbr],["width",12],["height",12],["patternUnits","userSpaceOnUse"],["patternTransform","rotate(45)"]].forEach(([k,v])=>g.setAttribute(k,v));
        [[0,c1],[6,c2]].forEach(([x,c])=>{ const q=document.createElementNS(SVG_NS,"rect"); q.setAttribute("x",x); q.setAttribute("width",6); q.setAttribute("height",12); q.setAttribute("fill",c); g.appendChild(q); });
        svg.appendChild(g);
      }
      return `url(#sp-${abbr})`;
    }
  };
  const map = buildMapSvg(null, themeColors(), view);
  map.classList.add("clickable");
  map.addEventListener("click", e=>{
    const abbr = e.target.getAttribute("data-abbr");
    if(!abbr || abbr==="DC" || included[abbr]===false) return;
    if(house) houseAssign[abbr] = nextHouse(houseAssign[abbr]);
    else { // a split state goes to its first senator's party, then both seats cycle together
      const [a,b] = [senateAssign[abbr+"-0"], senateAssign[abbr+"-1"]];
      senateAssign[abbr+"-0"] = senateAssign[abbr+"-1"] = a && a!==b ? a : nextPartyId(a);
    }
    save(); renderAll();
  });
  const holders = parties.filter(p=>computeTally(mode).totals[p.id]>0);
  const office = house ? "President" : "Vice President";
  const caption = (house ? "Vote by state delegation. " : "Senators by state. ") +
    (holders.length ? capital(listOf(holders.map(p=>`${colorName(p.color)} denotes ${esc(p.name)} ${house?"delegations":"senators"}`)))+". " : "") +
    (house ? "Evenly split delegations cast no vote." : "Stripes mark states with one senator from each of two parties.");
  return buildBox({
    title: `Contingent election for ${office}`, date: house ? "House of Representatives" : "United States Senate",
    meta: [house ? `${r.grandTotal} state delegations` : `${r.grandTotal} members of the Senate`, `${r.need} votes needed to win`],
    cands, nameOf:p=>p[field],
    rows: [
      ["Candidate", p=>`<b class="lk">${editable(p.id,field,p[field],"Add name")}</b>`],
      ["Party", partyLink],
      ["Electoral vote", p=>r.o.totals[p.id]||0],
      [house?"States carried":"Senate vote", p=>bold(p,n(p))],
      ["Percentage", p=>bold(p, r.grandTotal ? (n(p)/r.grandTotal*100).toFixed(1)+"%" : "—")],
    ],
    svg: map, caption,
    foot: [[`Elected ${office}`, r.winner ? `<span class="lk">${esc(r.winner.p[field]||r.winner.p.name)}</span>` : "None (deadlocked)", r.winner ? partyLink(r.winner.p) : ""]]
  });
}

function renderPresidentRight(){
  const wrap = document.getElementById("sideRight"); wrap.innerHTML="";
  wrap.appendChild(renderPresidentResult());
  wrap.appendChild(renderResultsTable());
}

// "Results by state", laid out like the table in a Wikipedia election article. Rows open the state editor.
function renderResultsTable(){
  const o = presidentOutcome();
  const cols = o.ranked.filter(p=>(o.totals[p.id]||0)>0);
  const wrap = el("section","by-state");
  wrap.appendChild(el("h2",null,"Results by state"));
  wrap.appendChild(el("div","tool-hint","Click a state to change its electoral votes, split it by district, or leave it out."));
  const states = STATES.slice().sort((a,b)=>a[0].localeCompare(b[0]));
  const head = `<tr><th>State</th><th>EV</th>${cols.map(p=>`<th style="background:${esc(p.color)};color:${textOn(p.color)}" title="${esc(p.name)}">${esc(surname(p.nominee)||p.abbr)}</th>`).join("")}</tr>`;
  const row = s=>{
    const abbr = s[1], a = assignments[abbr], split = districtStates[abbr], inc = included[abbr]!==false;
    const got = {};
    if(inc){
      if(a) got[a.party] = split ? split.atLargeEv : evOf(abbr);
      if(split) split.districts.forEach(d=>{ got[d.winner]=(got[d.winner]||0)+d.ev; });
    }
    const cells = cols.map(p=>got[p.id] ? `<td style="background:${shade(p.color, a&&a.party===p.id?a.strength:"safe")};color:${textOn(shade(p.color, a&&a.party===p.id?a.strength:"safe"))}">${got[p.id]}</td>` : `<td class="none">–</td>`).join("");
    return `<tr class="${inc?"":"excluded"}${selectedState===abbr?" sel":""}"><th scope="row"><button type="button" class="lk" data-state="${abbr}">${esc(s[0])}</button></th><td>${evOf(abbr)}</td>${cells}</tr>`;
  };
  const total = `<tr class="total"><th>Total</th><th>${o.grandTotal}</th>${cols.map(p=>`<th>${o.totals[p.id]}</th>`).join("")}</tr><tr class="total"><th>To win</th><th colspan="${cols.length+1}">${o.need}</th></tr>`;
  const grid = el("div","by-state-grid");
  grid.innerHTML = `<table class="wikitable">${head}${states.map(row).join("")}${total}</table>`;
  grid.addEventListener("click", e=>{ const b=e.target.closest("[data-state]"); if(b){ openDetails(b.dataset.state); if(!narrow()) document.getElementById("sideLeft").scrollIntoView({behavior:"smooth", block:"start"}); } });
  wrap.appendChild(grid);
  return wrap;
}

let evOpen = false, evScroll = 0;
function renderEvEditor(){
  const wrap = document.createElement("details"); wrap.className="card ev-editor"; wrap.open = evOpen;
  wrap.appendChild(el("summary",null,"Electoral votes per state"));
  wrap.addEventListener("toggle", ()=>{ evOpen = wrap.open; if(evOpen) list.scrollTop = evScroll; });

  const hd = document.createElement("div"); hd.className="ev-editor-hd";
  const totalEv = STATES.reduce((sum,s)=>sum+evOf(s[1]),0);
  hd.innerHTML = `<span class="mono">Total: ${totalEv}</span>`;
  wrap.appendChild(hd);

  const resetBtn = document.createElement("button");
  resetBtn.className="scenario-btn"; resetBtn.textContent="Reset all to real apportionment";
  resetBtn.addEventListener("click", ()=>{ evOverrides=evFor(electionMeta.year); save(); renderAll(); });
  wrap.appendChild(resetBtn);

  const list = document.createElement("div"); list.className="ev-edit-list";
  STATES.slice().sort((a,b)=>a[0].localeCompare(b[0])).forEach(s=>{
    const abbr = s[1];
    const split = districtStates[abbr];
    const row = document.createElement("div"); row.className="ev-edit-row";
    const name = document.createElement("span"); name.className="ev-edit-name";
    name.textContent = s[0] + (split ? " (districts)" : "");
    const slider = document.createElement("input");
    slider.type="range"; slider.min="0"; slider.max="60"; slider.value=evOf(abbr);
    slider.className="ev-slider";
    if(split){ slider.disabled = true; slider.title="Total is derived from its district split — edit that state's districts in the map's State Detail panel instead."; }
    const val = document.createElement("span"); val.className="ev-edit-val mono"; val.textContent = evOf(abbr);
    slider.addEventListener("input", e=>{ val.textContent = e.target.value; });
    slider.addEventListener("change", e=>{ evOverrides[abbr] = +e.target.value; save(); renderAll(); });
    row.appendChild(name); row.appendChild(slider); row.appendChild(val);
    list.appendChild(row);
  });
  list.addEventListener("scroll", ()=>{ evScroll = list.scrollTop; });
  wrap.appendChild(list);
  return wrap;
}

function renderStateDetail(){
    const s = STATES.find(x=>x[1]===selectedState);
    const card = document.createElement("div"); card.className="card";
    const hd = document.createElement("div"); hd.className="detail-hd";
    hd.innerHTML = `<h3>${s[0]}</h3><button class="close-x">&times;</button>`;
    hd.querySelector(".close-x").setAttribute("aria-label","Close");
    hd.querySelector(".close-x").addEventListener("click", ()=>{
      selectedState=null; renderAll();
      if(narrow()) document.getElementById("center").scrollIntoView({behavior:"smooth", block:"start"});
    });
    card.appendChild(hd);

    const abbr = s[1];
    const split = districtStates[abbr];

    if(!split){
      const evLabel = document.createElement("div"); evLabel.className="field-label"; evLabel.textContent="Electoral Votes";
      card.appendChild(evLabel);
      const evInput = document.createElement("input");
      evInput.className="ev-input"; evInput.type="number"; evInput.min="0"; evInput.value=evOf(abbr);
      evInput.addEventListener("change", e=>{
        const v = Math.max(0, parseInt(e.target.value)||0);
        evOverrides[abbr] = v; save(); renderAll();
      });
      card.appendChild(evInput);
    }

    const distLabel = document.createElement("div"); distLabel.className="field-label"; distLabel.textContent="Congressional Districts";
    card.appendChild(distLabel);
    const distRow = document.createElement("div"); distRow.className="toggle-row";
    distRow.innerHTML = `<span>Split EVs by district (like Maine/Nebraska)</span>
      <label class="switch"><input type="checkbox" ${split?"checked":""}><span class="slider"></span></label>`;
    distRow.querySelector("input").addEventListener("change", e=>{
      if(e.target.checked){
        const totalEv = evOf(abbr);
        const winner = (assignments[abbr]&&assignments[abbr].party) || parties[0].id;
        districtStates[abbr] = {atLargeEv: Math.max(0,totalEv-1), districts:[{id:`${abbr}-1`, ev:1, winner}]};
      } else {
        evOverrides[abbr] = evOf(abbr); // preserve the total instead of silently reverting to the real default
        delete districtStates[abbr];
      }
      save(); renderAll();
    });
    card.appendChild(distRow);

    if(split){
      const atLargeLabel = document.createElement("div"); atLargeLabel.className="field-label"; atLargeLabel.textContent="At-Large EV (goes to the winner below)";
      card.appendChild(atLargeLabel);
      const atLargeInput = document.createElement("input");
      atLargeInput.className="ev-input"; atLargeInput.type="number"; atLargeInput.min="0"; atLargeInput.value=split.atLargeEv;
      atLargeInput.addEventListener("change", e=>{ split.atLargeEv = Math.max(0, parseInt(e.target.value)||0); save(); renderAll(); });
      card.appendChild(atLargeInput);

      split.districts.forEach((d,i)=>{
        const dCard = document.createElement("div");
        dCard.style.cssText = "margin-top:10px; padding:8px; border:1px solid var(--line); border-radius:8px";
        const dHd = document.createElement("div");
        dHd.style.cssText = "display:flex; justify-content:space-between; align-items:center; margin-bottom:6px";
        dHd.innerHTML = `<span style="font-weight:700; font-size:.82rem">${esc(d.id)}</span>`;
        const rm = document.createElement("button"); rm.className="icon-btn"; rm.textContent="×"; rm.title="Remove district";
        rm.addEventListener("click", ()=>{
          split.districts.splice(i,1);
          if(split.districts.length===0){
            evOverrides[abbr] = split.atLargeEv;
            delete districtStates[abbr];
          }
          save(); renderAll();
        });
        dHd.appendChild(rm);
        dCard.appendChild(dHd);

        const idInput = document.createElement("input");
        idInput.className="ev-input"; idInput.type="text"; idInput.value=d.id; idInput.style.marginBottom="6px";
        idInput.addEventListener("change", e=>{ d.id = e.target.value || d.id; save(); renderAll(); });
        dCard.appendChild(idInput);

        const evInput = document.createElement("input");
        evInput.className="ev-input"; evInput.type="number"; evInput.min="0"; evInput.value=d.ev; evInput.style.marginBottom="6px";
        evInput.addEventListener("change", e=>{ d.ev = Math.max(0, parseInt(e.target.value)||0); save(); renderAll(); });
        dCard.appendChild(evInput);

        const dGrid = document.createElement("div"); dGrid.className="assign-grid";
        parties.forEach(p=>{
          const b = document.createElement("button");
          const picked = d.winner===p.id;
          b.className="assign-btn"+(picked?" picked":"");
          if(picked) { b.style.background=p.color; b.style.color=textOn(p.color); }
          b.textContent = p.abbr;
          b.addEventListener("click", ()=>{ d.winner=p.id; save(); renderAll(); });
          dGrid.appendChild(b);
        });
        dCard.appendChild(dGrid);
        card.appendChild(dCard);
      });

      const addBtn = document.createElement("button");
      addBtn.className="add-party-btn"; addBtn.style.marginTop="8px"; addBtn.textContent="+ Add district";
      addBtn.addEventListener("click", ()=>{
        const n = split.districts.length+1;
        const winner = (assignments[abbr]&&assignments[abbr].party) || parties[0].id;
        split.districts.push({id:`${abbr}-${n}`, ev:1, winner});
        save(); renderAll();
      });
      card.appendChild(addBtn);
    }

    const incLabel = document.createElement("div"); incLabel.className="field-label"; incLabel.textContent="Participation";
    card.appendChild(incLabel);
    const trow = document.createElement("div"); trow.className="toggle-row";
    trow.innerHTML = `<span>Include in election</span>
      <label class="switch"><input type="checkbox" ${included[s[1]]!==false?"checked":""}><span class="slider"></span></label>`;
    trow.querySelector("input").addEventListener("change", e=>{
      included[s[1]] = e.target.checked; save(); renderAll();
    });
    card.appendChild(trow);
    const note = document.createElement("div");
    note.style.cssText="font-size:.76rem;color:var(--muted);margin-top:8px";
    note.textContent = "Excluding a state removes its EVs, House delegation, and Senate seats from every tab's totals.";
    card.appendChild(note);

    const assignLabel = document.createElement("div"); assignLabel.className="field-label"; assignLabel.textContent=split?"At-large winner":"Assign winner";
    card.appendChild(assignLabel);
    const grid = document.createElement("div"); grid.className="assign-grid";
    parties.forEach(p=>{
      const b = document.createElement("button");
      const cur = assignments[s[1]];
      const picked = cur && cur.party===p.id;
      b.className="assign-btn"+(picked?" picked":"");
      if(picked) { b.style.background=p.color; b.style.color=textOn(p.color); }
      b.textContent = p.abbr;
      b.addEventListener("click", ()=>{ assignments[s[1]] = {party:p.id, strength:(cur&&cur.strength)||"safe"}; save(); renderAll(); });
      grid.appendChild(b);
    });
    card.appendChild(grid);
    return card;
}

/* ============================== CONTINGENT ELECTION ============================== */
// 12th Amendment: with no electoral-vote majority, the House picks the President from the top
// 3 electoral-vote finishers (one vote per state delegation, majority of all states needed) and
// the Senate picks the VP from the top 2 (majority of the whole Senate). Running mates are
// assumed to finish exactly as their tickets did.
function contingent(mode){
  const o = presidentOutcome();
  const finishers = o.ranked.filter(p=>(o.totals[p.id]||0)>0);
  const eligible = finishers.slice(0, mode==="house"?3:2);
  const {totals, grandTotal} = computeTally(mode);
  const need = Math.floor(grandTotal/2)+1;
  const votes = eligible.map(p=>({p, n:totals[p.id]||0})).sort((a,b)=>b.n-a.n);
  const cast = votes.reduce((s,v)=>s+v.n,0);
  const winner = votes.find(v=>v.n>=need) || null;
  return {o, eligible, votes, need, grandTotal, noVote:grandTotal-cast, winner};
}
function renderContingentCard(mode){
  const r = contingent(mode);
  const card = el("div","card result");
  const body = el("div","result-lines");
  const unit = mode==="house" ? "delegations" : "senators";
  const office = mode==="house" ? "President" : "Vice President";
  const head = el("div","result-head");
  if(!r.eligible.length){
    head.innerHTML = `<b>No candidates yet</b>`;
    body.innerHTML = `<div>Assign states on the President tab first: only candidates who won electoral votes can be chosen here.</div>`;
    card.appendChild(head); card.appendChild(body); return card;
  }
  if(r.winner){
    head.innerHTML = `<span class="dot big" style="background:${esc(r.winner.p.color)}"></span><b>${esc(r.winner.p.name)} ticket elected ${office}</b> <span class="mono">${r.winner.n} of ${r.grandTotal}</span>`;
  } else {
    head.innerHTML = `<b>Deadlock</b> <span class="muted">no one has ${r.need} ${unit}</span>`;
  }
  const lines = [];
  lines.push(r.o.winner
    ? `${esc(r.o.winner.name)} already has an electoral-vote majority, so this vote wouldn't happen. Showing it as a what-if.`
    : `No electoral-vote majority, so this vote decides the ${office}.`);
  lines.push(`Eligible: ${r.votes.map(v=>`<span class="dot" style="background:${esc(v.p.color)}"></span>${esc(v.p.name)} <b class="mono">${v.n}</b>`).join(" &nbsp; ")} &nbsp;·&nbsp; ${r.need} needed.`);
  if(r.noVote>0) lines.push(`${r.noVote} ${unit} cast no vote for an eligible candidate${mode==="house"?" (evenly split, unassigned, or held by a party not in the top three)":" (unassigned, or held by a party not in the top two)"}.`);
  if(!r.winner) lines.push(mode==="house"
    ? "Under the 20th Amendment, if the House hasn't chosen by Inauguration Day, the Vice President-elect acts as President until it does."
    : "If the Senate also can't choose, the Presidential Succession Act puts the Speaker of the House next in line to act as President.");
  body.innerHTML = lines.map(l=>`<div>${l}</div>`).join("");
  card.appendChild(head); card.appendChild(body);
  return card;
}

/* ============================== HOUSE TAB ============================== */
const nextHouse = cur => {
  const order = parties.map(p=>p.id).concat(SPLIT);
  const i = order.indexOf(cur);
  return order[(i+1) % order.length];
};
function renderHouseLeft(){
  const wrap = document.getElementById("sideLeft"); wrap.innerHTML="";
  const brush = el("div","card");
  brush.innerHTML = `<h3>Assign Delegation</h3>`;
  brush.appendChild(el("div","tool-hint","Tap a state on the map or in the grid below it to cycle its delegation's one vote through your parties, then Split (an evenly divided delegation casts no vote)."));
  wrap.appendChild(brush);

  const scen = el("div","card"); scen.innerHTML = `<h3>Delegations</h3>`;
  const mk = (label, fn) => { const b=el("button","scenario-btn",label); b.addEventListener("click", ()=>{ fn(); save(); renderAll(); }); return b; };
  scen.appendChild(mk("Real delegations (119th Congress, 2025)", ()=>{ Object.keys(REAL_HOUSE).forEach(a=>houseAssign[a]=REAL_HOUSE[a]); }));
  scen.appendChild(mk("Match the presidential map", ()=>{ STATES.forEach(s=>{ if(s[1]!=="DC"){ const a=assignments[s[1]]; houseAssign[s[1]] = a ? a.party : undefined; } }); }));
  scen.appendChild(mk("Clear all", ()=>{ Object.keys(houseAssign).forEach(k=>delete houseAssign[k]); }));
  wrap.appendChild(scen);

  wrap.appendChild(renderPartyManager());
  const note = el("div","card amend-note");
  note.innerHTML = `<h3>12th Amendment — House</h3>
    Triggered if no candidate gets an electoral-vote majority.<br><br>
    &bull; Each state delegation gets <b>1 vote</b><br>
    &bull; Only the <b>top 3</b> electoral-vote finishers are eligible<br>
    &bull; A majority of all states is needed to win<br>
    &bull; A split delegation casts no vote<br>
    &bull; DC does not vote (not a state)`;
  wrap.appendChild(note);
}
function renderHouseCenter(){
  const c = document.getElementById("center"); c.innerHTML="";
  c.appendChild(contingentBox("house"));
  const eligibleIds = contingent("house").eligible.map(p=>p.id);
  const grid = el("div","house-grid");
  STATES.filter(s=>s[1]!=="DC").sort((a,b)=>a[0].localeCompare(b[0])).forEach(s=>{
    const abbr=s[1]; const inc = included[abbr]!==false;
    const cell = el("button","house-cell"+(inc?"":" excluded"));
    const val = houseAssign[abbr];
    const p = inc ? partyOf(val) : null;
    if(p){ cell.style.background=p.color; cell.style.color=textOn(p.color); if(eligibleIds.length && !eligibleIds.includes(p.id)) cell.classList.add("ineligible"); }
    else if(inc && val===SPLIT) cell.classList.add("split");
    cell.title = `${s[0]}: ${p ? p.name : val===SPLIT ? "split delegation (no vote)" : "unassigned"}`;
    cell.innerHTML = `<span class="abbr">${abbr}</span><span class="n">${val===SPLIT && inc ? "Split" : s[3]+" seats"}</span>`;
    cell.addEventListener("click", ()=>{ if(inc){ houseAssign[abbr]=nextHouse(val); save(); renderAll(); } });
    grid.appendChild(cell);
  });
  c.appendChild(grid);
}
function renderHouseRight(){
  const wrap = document.getElementById("sideRight"); wrap.innerHTML="";
  wrap.appendChild(renderContingentCard("house"));
  const card = el("div","card");
  card.innerHTML = `<h3>Delegation Breakdown</h3>`;
  const list = el("div","states-list");
  const {totals} = computeTally("house");
  let split = 0, none = 0;
  STATES.forEach(s=>{ const a=s[1]; if(a==="DC"||included[a]===false) return; const v=houseAssign[a]; if(v===SPLIT) split++; else if(!partyOf(v)) none++; });
  const rows = parties.map(p=>[p.color, p.name, totals[p.id]||0]);
  if(split) rows.push(["repeating-linear-gradient(45deg,var(--muted-2) 0 2px,transparent 2px 4px)","Split (no vote)",split]);
  if(none) rows.push(["var(--map-empty)","Unassigned",none]);
  list.innerHTML = rows.map(([c,n,v])=>`<div class="row"><span><span class="dot" style="background:${esc(c)}"></span>${esc(n)}</span><span class="mono">${v}</span></div>`).join("");
  card.appendChild(list);
  wrap.appendChild(card);
}

/* ============================== SENATE TAB ============================== */
function renderSenateLeft(){
  const wrap = document.getElementById("sideLeft"); wrap.innerHTML="";
  const brush = document.createElement("div"); brush.className="card";
  brush.innerHTML = `<h3>Assign Seat</h3>`;
  const hint = document.createElement("div");
  hint.style.cssText="font-size:.78rem;color:var(--muted)";
  hint.textContent = "Click a seat below the map to cycle it through your parties, right-click to clear it. Click a state on the map to change both its seats at once.";
  brush.appendChild(hint);
  wrap.appendChild(brush);
  wrap.appendChild(renderPartyManager());

  const scen = document.createElement("div"); scen.className="card";
  scen.innerHTML = `<h3>Scenarios</h3>`;
  const seatKeys = Object.keys(senateAssign).filter(k=>included[k.split("-")[0]]!==false);
  const mk = (label, fn) => { const b=document.createElement("button"); b.className="scenario-btn"; b.textContent=label; b.addEventListener("click", ()=>{ fn(); save(); renderAll(); }); return b; };
  scen.appendChild(mk("Real current Senate", ()=>{
    STATES.forEach(s=>{
      const abbr=s[1], makeup=s[5]; const seats=[];
      for(let i=0;i<makeup[0];i++) seats.push("D");
      for(let i=0;i<makeup[1];i++) seats.push("R");
      for(let i=0;i<makeup[2];i++) seats.push("I");
      seats.forEach((p,i)=>{ senateAssign[abbr+"-"+i]=p; });
    });
  }));
  scen.appendChild(mk("50 / 50 split", ()=>{
    const two = parties.slice(0,2);
    seatKeys.forEach((k,i)=>{ senateAssign[k]= i%2===0?two[0].id:two[1].id; });
  }));
  scen.appendChild(mk("Clear all", ()=>{ seatKeys.forEach(k=>delete senateAssign[k]); }));
  wrap.appendChild(scen);

  const note = document.createElement("div"); note.className="card amend-note";
  note.innerHTML = `<h3>12th Amendment — Senate</h3>
    Elects the VP if no candidate gets an electoral-vote majority.<br><br>
    &bull; Each senator gets <b>1 vote</b><br>
    &bull; Only the <b>top 2</b> VP finishers are eligible<br>
    &bull; A majority of the <b>whole Senate</b> is needed to win`;
  wrap.appendChild(note);
}
function renderSenateCenter(){
  const c = document.getElementById("center"); c.innerHTML="";
  c.appendChild(contingentBox("senate"));
  const grid = el("div","senate-grid");
  STATES.forEach(s=>{
    const abbr=s[1]; if(included[abbr]===false) return;
    const makeup=s[5]; const n = makeup[0]+makeup[1]+makeup[2];
    for(let i=0;i<n;i++){
      const key = abbr+"-"+i;
      const seat = el("button","seat", abbr);
      const p = partyOf(senateAssign[key]);
      if(p){ seat.style.background=p.color; seat.style.color=textOn(p.color); }
      seat.title = s[0]+" seat "+(i+1)+(p?": "+p.name:"");
      seat.addEventListener("pointerdown", e=>{ lastPointerType=e.pointerType; });
      seat.addEventListener("click", ()=>{ senateAssign[key]=nextPartyId(senateAssign[key]); save(); renderAll(); });
      seat.addEventListener("contextmenu", e=>{ e.preventDefault(); if(lastPointerType==="touch") return; delete senateAssign[key]; save(); renderAll(); });
      grid.appendChild(seat);
    }
  });
  c.appendChild(grid);
}
function renderSenateRight(){
  const wrap = document.getElementById("sideRight"); wrap.innerHTML="";
  wrap.appendChild(renderContingentCard("senate"));
  const card = el("div","card");
  card.innerHTML = `<h3>Seat Breakdown</h3>`;
  const list = el("div","states-list");
  const {totals, grandTotal} = computeTally("senate");
  const rows = parties.map(p=>[p.color, p.name, totals[p.id]||0]);
  const assigned = rows.reduce((s,r)=>s+r[2],0);
  if(grandTotal-assigned>0) rows.push(["var(--map-empty)","Unassigned",grandTotal-assigned]);
  list.innerHTML = rows.map(([c,n,v])=>`<div class="row"><span><span class="dot" style="background:${esc(c)}"></span>${esc(n)}</span><span class="mono">${v}</span></div>`).join("");
  card.appendChild(list);
  wrap.appendChild(card);
}

/* ============================== MAIN RENDER ============================== */
function renderAll(){
  // Everything is rebuilt, so put the cursor (and anything half-typed) back where it was.
  const act = document.activeElement, fk = act && act.dataset && act.dataset.fk;
  const typed = fk && ("value" in act ? act.value : act.textContent);
  if(activeTab==="president"){ renderPresidentLeft(); renderPresidentCenter(); renderPresidentRight(); }
  else if(activeTab==="house"){ renderHouseLeft(); renderHouseCenter(); renderHouseRight(); }
  else { renderSenateLeft(); renderSenateCenter(); renderSenateRight(); }
  if(fk){
    const again = [...document.querySelectorAll("[data-fk]")].find(e=>e.dataset.fk===fk);
    if(again){ again.focus({preventScroll:true}); if("value" in again) again.value=typed; else if(again.textContent!==typed) again.textContent=typed; }
  }
}
// After a text field is committed: wait for focus (and any click in progress) to land first,
// so Tab moves to the next field and a click on a button isn't swallowed by the rebuild.
let soonTimer = null;
function renderSoon(){ clearTimeout(soonTimer); soonTimer = setTimeout(renderAll, 200); }

/* ============================== THEME ============================== */
function applyTheme(theme){
  document.documentElement.setAttribute("data-theme", theme);
  document.querySelectorAll("#themeToggle .tab-btn").forEach(b=>{
    b.classList.toggle("active", b.dataset.themeChoice===theme);
  });
  try{ localStorage.setItem("electoral_studio_theme_v2", theme); }catch(e){}
}
function initTheme(){
  let theme;
  try{ theme = localStorage.getItem("electoral_studio_theme_v2"); }catch(e){}
  if(theme!=="dark") theme = "light";
  applyTheme(theme);
  document.getElementById("themeToggle").addEventListener("click", e=>{
    const b = e.target.closest("[data-theme-choice]"); if(!b) return;
    applyTheme(b.dataset.themeChoice);
    renderAll(); // the box's map has its colours baked in
  });
}

/* ============================== TOOLBAR & SHORTCUTS ============================== */
document.getElementById("undoBtn").addEventListener("click", undo);
document.getElementById("redoBtn").addEventListener("click", redo);
document.getElementById("shareBtn").addEventListener("click", shareLink);
document.getElementById("pngBtn").addEventListener("click", downloadPng);
document.getElementById("boxBtn").addEventListener("click", downloadBox);
document.addEventListener("keydown", e=>{
  const t = e.target;
  if(t && (t.tagName==="INPUT" || t.tagName==="TEXTAREA" || t.isContentEditable)) return;
  if(!(e.ctrlKey||e.metaKey)) return;
  const k = e.key.toLowerCase();
  if(k==="z" && !e.shiftKey){ e.preventDefault(); undo(); }
  else if(k==="y" || (k==="z" && e.shiftKey)){ e.preventDefault(); redo(); }
});
window.addEventListener("hashchange", loadFromHash);

initTheme();
if(!loadSaved()) initDefaults();
undoStack = [serial()];
updateHistoryButtons();
renderAll();
loadFromHash();
})();
