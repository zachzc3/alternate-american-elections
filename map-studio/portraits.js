// Portraits for election boxes, shared by Map Studio and Make Your Own Election.
// All from the Library of Congress: official White House portraits and press photographs it lists
// as having no known publication restrictions. Anyone not here gets a gray silhouette.
const AAE_PORTRAITS = {
  trump:["donald trump","donald j trump"], harris:["kamala harris"], biden:["joe biden"], obama:["barack obama","barack h obama"],
  gwbush:["george w bush"], hclinton:["hillary clinton","hillary rodham clinton"], gore:["al gore","albert gore"],
  bclinton:["bill clinton"], dukakis:["michael dukakis","michael s dukakis"], reagan:["ronald reagan"], carter:["jimmy carter"],
  ford:["gerald ford","gerald r ford"], nixon:["richard nixon","richard m nixon"], mcgovern:["george mcgovern"],
  humphrey:["hubert humphrey","hubert h humphrey"], wallace:["george wallace","george c wallace","wallace"],
  johnson:["lyndon b johnson","lyndon johnson"], goldwater:["barry goldwater","barry m goldwater"]
};
const AAE_SILHOUETTE = "data:image/svg+xml,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 160"><rect width="120" height="160" fill="#eaecf0"/><circle cx="60" cy="62" r="27" fill="#a2a9b1"/><path d="M10 160c0-42 22-60 50-60s50 18 50 60z" fill="#a2a9b1"/></svg>');
function aaePortrait(name, base){
  const key = String(name||"").toLowerCase().replace(/[^a-z ]/g,"").replace(/\s+/g," ").trim();
  const id = Object.keys(AAE_PORTRAITS).find(k=>AAE_PORTRAITS[k].includes(key));
  return id ? base+id+".jpg" : AAE_SILHOUETTE;
}
