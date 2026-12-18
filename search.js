/* NIKA — căutare de biserici și Liturghii.
   Partea 1: căutare locală în parohiile din baza de date (Timișoara și județul Timiș), fără internet suplimentar.
   Partea 2: pentru orice alt loc din lume, căutăm biserici catolice în OpenStreetMap (Nominatim + Overpass). */
(function (root) {
"use strict";
const NS = {};

/* ---------------- text ---------------- */
// Fără diacritice și litere mici: „Dumbrăvița” = „dumbravita”, „Șt” = „st”.
const norm = s => String(s == null ? "" : s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const words = s => norm(s).replace(/[^a-z0-9]+/g, " ").trim();
NS.norm = norm;

// Cuvinte care nu ajută la căutare („unde e biserica cea mai aproape de mine”).
const STOP = new Set(("de la in din o un si sau pe cea cel cele mai aproape aproap langa mine mea mele noi biserica biserici bis " +
  "liturghie liturghii liturghia sfanta sfintele sfanta slujba slujbe program programul parohia parohii parohie ora orele " +
  "cauta caut unde este e sunt pentru vreau vrei care ce cand cum a al ale cu fara catolic catolica catolice catolici " +
  "limba limbi limbii sf st sfantul sfantului sfintii sfinti sfintei sfintele saint mass church churches near me times time schedule where is the in at of for and").split(/\s+/));
const AREA_WORDS = new Set(["timisoara", "timisoarei", "timis", "timisului", "tm", "judet", "judetul", "county", "romania", "ro"]);
const DAYS = { duminica: 0, duminici: 0, dum: 0, luni: 1, marti: 2, miercuri: 3, joi: 4, vineri: 5, sambata: 6, sambeta: 6, sunday: 0, monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5, saturday: 6 };
const REL_DAY = { azi: 0, astazi: 0, today: 0, maine: 1, tomorrow: 1, poimaine: 2 };
const PARTS = { dimineata: "morning", matinal: "morning", morning: "morning", pranz: "noon", amiaza: "noon", seara: "evening", diseara: "evening", evening: "evening", noaptea: "evening" };
const RIT_GC = new Set(["greco", "bizantin", "bizantina", "gc", "greek", "byzantine", "grecocatolic", "grecocatolica"]);
const RIT_RC = new Set(["romano", "latin", "latina", "rc", "roman", "romanocatolic", "romanocatolica"]);
// Limbile în care se ține Liturghia (căutate și în programul parohiei).
const LANG = { romana: "romana", romaneste: "romana", romaneasca: "romana", romanian: "romana",
  maghiara: "maghiara", maghiar: "maghiara", ungureste: "maghiara", unguresc: "maghiara", ungureasca: "maghiara", hungarian: "maghiara", magyar: "maghiara",
  germana: "germana", german: "germana", nemteste: "germana", nemteasca: "germana", deutsch: "germana",
  italiana: "italiana", italian: "italiana", italiano: "italiana",
  engleza: "engleza", english: "engleza", englezeste: "engleza" };
const AREA_SYN = { centru: "cetate", centrul: "cetate", dom: "cetate", domul: "cetate", catedrala: "cetate", millennium: "fabric" };

/* ---------------- zone și hashtag-uri ---------------- */
// Cartierele și localitățile pe care le recunoaștem în adresa sau numele parohiei.
const AREAS = [["cetate", "Cetate"], ["fabric", "Fabric"], ["elisabetin", "Elisabetin"], ["iosefin", "Iosefin"], ["mehala", "Mehala"],
  ["fratelia", "Fratelia"], ["freidorf", "Freidorf"], ["dumbravita", "Dumbrăvița"], ["giroc", "Giroc"], ["ghiroda", "Ghiroda"],
  ["mosnita", "Moșnița"], ["ronat", "Ronaț"], ["sag", "Șag"], ["recas", "Recaș"], ["lugoj", "Lugoj"]];
const LANG_LABEL = { romana: "română", maghiara: "maghiară", germana: "germană", italiana: "italiană", engleza: "engleză" };
const LABEL = { liturghie: "liturghie", "greco-catolic": "greco-catolic", "romano-catolic": "romano-catolic", timisoara: "Timișoara", timis: "Timiș",
  duminica: "duminică", zilnic: "zilnic", seara: "seara", dimineata: "dimineața", vecernie: "vecernie", spovedanie: "spovedanie", adoratie: "adorație" };
AREAS.forEach(([k, l]) => LABEL[k] = l);
Object.entries(LANG_LABEL).forEach(([k, l]) => LABEL[k] = l);
const labelOf = k => LABEL[k] || k;
NS.labelOf = labelOf;

const TIME_RX = /\b(?:[01]?\d|2[0-3])[:.][0-5]\d\b/g;
const timesIn = t => (String(t || "").match(TIME_RX) || []).map(x => { const [h, m] = x.split(/[:.]/); return +h * 60 + +m; });
const ritOf = p => p && p.rit === "rc" ? "rc" : "gc";

// Hashtag-urile unei parohii, deduse din ce știm despre ea: rit, zonă, limbi, orele Liturghiilor.
NS.tagsOf = function (p) {
  const k = new Set(["liturghie", ritOf(p) === "rc" ? "romano-catolic" : "greco-catolic", "timis"]);
  const txt = words([p.nume, p.hram, p.adresa].join(" "));
  if (/\btimisoara\b/.test(txt)) k.add("timisoara");
  AREAS.forEach(([key]) => { if (new RegExp("\\b" + key).test(txt)) k.add(key); });
  const prog = p.program || [];
  prog.forEach(r => {
    const s = words(r.slujba), z = words(r.zile), t = timesIn(r.ora);
    if (/liturghi/.test(s)) {
      if (/duminic|sarbator/.test(z)) k.add("duminica");
      if (/luni|marti|miercuri|joi|vineri|sambat/.test(z) && !/prima/.test(z)) k.add("zilnic");
      if (t.some(m => m >= 17 * 60)) k.add("seara");
      if (t.some(m => m < 12 * 60)) k.add("dimineata");
      Object.keys(LANG_LABEL).forEach(l => { if (new RegExp("\\b" + l.slice(0, 5)).test(s)) k.add(l); });
    }
    if (/vecern/.test(s)) k.add("vecernie");
    if (/spoved/.test(s)) k.add("spovedanie");
    if (/adorat/.test(s)) k.add("adoratie");
  });
  // Liturghia greco-catolică din parohii se ține în mod obișnuit în limba română.
  if (ritOf(p) === "gc") k.add("romana");
  return [...k].map(key => ({ k: key, l: labelOf(key) }));
};

// Hashtag-urile generale, pentru căutare rapidă (doar ce există în date).
NS.suggestTags = function (list) {
  const seen = new Set(), areas = [], langs = [];
  list.forEach(p => NS.tagsOf(p).forEach(t => {
    if (seen.has(t.k)) return; seen.add(t.k);
    if (AREAS.some(a => a[0] === t.k)) areas.push(t); else if (LANG_LABEL[t.k] && t.k !== "romana") langs.push(t);
  }));
  const order = AREAS.map(a => a[0]); areas.sort((a, b) => order.indexOf(a.k) - order.indexOf(b.k));
  return {
    general: [{ k: "azi", l: "azi" }, { k: "maine", l: "mâine" }, { k: "duminica", l: "duminică" }, { k: "dimineata", l: "dimineața" }, { k: "seara", l: "seara" }],
    rit: [{ k: "greco-catolic", l: "greco-catolic" }, { k: "romano-catolic", l: "romano-catolic" }],
    areas, langs
  };
};

const docOf = p => {
  const tags = NS.tagsOf(p);
  return {
    name: " " + words(p.nume + " " + p.hram) + " ",
    addr: " " + words(p.adresa) + " ",
    tags: " " + tags.map(t => words(t.k) + " " + words(t.l)).join(" ") + " ",
    prog: " " + words((p.program || []).map(r => r.zile + " " + r.slujba).join(" ") + " " + (p.nota || "")) + " ",
    langs: tags.map(t => t.k).filter(k => LANG_LABEL[k])
  };
};
// Un cuvânt tastat se potrivește cu începutul oricărui cuvânt (mehal → Mehala). Sub 3 litere cere potrivire exactă.
const hit = (field, t) => t.length >= 3 ? field.includes(" " + t) : field.includes(" " + t + " ");

/* ---------------- interpretarea căutării ---------------- */
// Din „liturghie maghiară Iosefin duminică seara” scoate: limbă, zonă, zi, parte a zilei. Ce nu se potrivește cu nicio parohie
// din Timiș (ex. „Cluj”, „Paris”) rămâne ca nume de loc și se caută în OpenStreetMap.
NS.parseQuery = function (q, list, now) {
  now = now || new Date();
  const out = { raw: String(q || "").trim(), terms: [], leftover: [], rit: null, date: null, dayLabel: "", part: null, now: false, langs: [], area: false, filters: [] };
  if (!out.raw) return out;
  const docs = list.map(docOf);
  const anyHit = t => docs.some(d => hit(d.name, t) || hit(d.addr, t) || hit(d.tags, t) || hit(d.prog, t));
  const nextDow = dow => { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate()); d.setDate(d.getDate() + ((dow - d.getDay() + 7) % 7)); return d; };
  out.raw.replace(/#/g, " ").split(/\s+/).filter(Boolean).forEach(word => {
    const pieces = words(word.replace(/-/g, " ")).split(" ").filter(Boolean);
    let miss = false;
    pieces.forEach(t => {
      if (STOP.has(t)) return;
      if (RIT_GC.has(t)) { out.rit = "gc"; return; }
      if (RIT_RC.has(t)) { out.rit = "rc"; return; }
      if (t in REL_DAY) { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + REL_DAY[t]); out.date = d; out.dayLabel = t === "azi" || t === "astazi" || t === "today" ? "azi" : t === "poimaine" ? "poimâine" : "mâine"; return; }
      if (t in DAYS) { out.date = nextDow(DAYS[t]); out.dayLabel = ["duminică", "luni", "marți", "miercuri", "joi", "vineri", "sâmbătă"][DAYS[t]]; return; }
      if (t === "acum" || t === "now") { out.now = true; return; }
      if (t in PARTS) { out.part = PARTS[t]; return; }
      if (AREA_WORDS.has(t)) { out.area = true; return; }
      if (t in LANG) { const l = LANG[t]; if (!out.langs.includes(l)) out.langs.push(l); return; }
      const term = /^[1-9]$/.test(t) ? ["", "i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix"][+t] : (AREA_SYN[t] || t);
      if (anyHit(term)) { if (!out.terms.includes(term)) out.terms.push(term); } else miss = true;
    });
    if (miss) out.leftover.push(word.replace(/[#]/g, ""));
  });
  if ((out.part || out.now) && !out.date) out.date = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (out.now) out.date = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (out.rit) out.filters.push(out.rit === "gc" ? "greco-catolice" : "romano-catolice");
  if (out.dayLabel) out.filters.push(out.dayLabel);
  if (out.now) out.filters.push("acum");
  if (out.part) out.filters.push({ morning: "dimineața", noon: "la prânz", evening: "seara" }[out.part]);
  out.langs.forEach(l => out.filters.push("în " + LANG_LABEL[l]));
  out.terms.forEach(t => out.filters.push("#" + labelOf(t)));
  return out;
};

/* ---------------- căutare locală ---------------- */
// ctx: { here:{lat,lng}|null, km(a,b), slots(p, date) -> [{min, slujba}] , ritFilter: "gc"|"rc"|null }
NS.localSearch = function (list, parsed, ctx) {
  ctx = ctx || {}; const now = ctx.now || new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const rit = parsed.rit || ctx.ritFilter || null;
  const res = [];
  list.forEach(p => {
    if (rit && ritOf(p) !== rit) return;
    const d = docOf(p);
    if (parsed.langs.some(l => !d.langs.includes(l))) return;
    let score = 0;
    for (const t of parsed.terms) {
      let s = 0;
      if (hit(d.name, t)) s += 4; if (hit(d.addr, t)) s += 3; if (hit(d.tags, t)) s += 3; if (hit(d.prog, t)) s += 1;
      if (!s) return; score += s;
    }
    let slots = null;
    if (parsed.date && ctx.slots) {
      const isToday = parsed.date.toDateString() === now.toDateString();
      slots = ctx.slots(p, parsed.date).filter(s => {
        if (parsed.part === "morning" && s.min >= 12 * 60) return false;
        if (parsed.part === "noon" && (s.min < 11 * 60 || s.min > 15 * 60)) return false;
        if (parsed.part === "evening" && s.min < 17 * 60) return false;
        if (isToday && s.min < nowMin) return false;   // Liturghiile de azi care au trecut nu mai ajută pe nimeni
        return true;
      });
      if (!slots.length) return;
    }
    const dist = ctx.here && ctx.km && typeof p.lat === "number" && typeof p.lng === "number" ? ctx.km(ctx.here, { lat: p.lat, lng: p.lng }) : null;
    res.push({ p, score, d: dist, slots });
  });
  res.sort((a, b) => (b.score - a.score) || ((a.d == null ? 1e9 : a.d) - (b.d == null ? 1e9 : b.d)) || ((a.p.ordine || 0) - (b.p.ordine || 0)));
  return res;
};

// Dacă locația e departe de orice parohie din listă, nu suntem „acasă” și căutăm în OpenStreetMap.
NS.nearestKm = function (list, here, km) {
  let best = Infinity;
  list.forEach(p => { if (typeof p.lat === "number" && typeof p.lng === "number") best = Math.min(best, km(here, { lat: p.lat, lng: p.lng })); });
  return best;
};
NS.HOME_RADIUS_KM = 40;

/* ---------------- în afara Timișului: OpenStreetMap ---------------- */
const NOMINATIM = "https://nominatim.openstreetmap.org/search";
const OVERPASS = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"];

NS.geocode = async function (q, signal) {
  const r = await fetch(NOMINATIM + "?format=jsonv2&limit=1&accept-language=ro&q=" + encodeURIComponent(q), { headers: { Accept: "application/json" }, signal });
  if (!r.ok) throw new Error("geocode " + r.status);
  const a = await r.json(); if (!a || !a.length) return null;
  const parts = String(a[0].display_name || q).split(",").map(s => s.trim());
  return { lat: +a[0].lat, lng: +a[0].lon, name: parts.length > 2 ? parts[0] + ", " + parts[parts.length - 1] : parts.join(", ") };
};

const DAY_RO = { Mo: "Lun", Tu: "Mar", We: "Mie", Th: "Joi", Fr: "Vin", Sa: "Sâm", Su: "Dum", PH: "Sărbători", SH: "Vacanțe" };
// service_times din OSM, de ex. „Su 10:00,18:00; Mo-Fr 07:30” → „Dum 10:00,18:00; Lun-Vin 07:30”.
NS.formatTimes = s => String(s || "").replace(/\b(Mo|Tu|We|Th|Fr|Sa|Su|PH|SH)\b/g, m => DAY_RO[m]).replace(/\s*;\s*/g, " · ");
const osmRit = den => /greek|byzantin|ukrain|ruthen|melkite|eastern_catholic/i.test(den) ? "gc" : /maronite|syro|armenian|chaldean|coptic|oriental/i.test(den) ? "other" : "rc";

NS.parseOverpass = function (elements, from, km) {
  const seen = new Set();
  return (elements || []).map(e => {
    const t = e.tags || {}, lat = e.lat != null ? e.lat : e.center && e.center.lat, lng = e.lon != null ? e.lon : e.center && e.center.lon;
    if (lat == null || lng == null) return null;
    const addr = [t["addr:street"], t["addr:housenumber"]].filter(Boolean).join(" ") + ([t["addr:city"]].filter(Boolean).length ? ", " + t["addr:city"] : "");
    return {
      id: "osm-" + e.type + "-" + e.id, name: t["name:ro"] || t.name || "Biserică catolică", rit: osmRit(t.denomination || ""), lat, lng, d: km(from, { lat, lng }),
      addr: addr.replace(/^, /, ""), times: t.service_times ? NS.formatTimes(t.service_times) : "", web: /^https?:\/\//i.test(t.website || t["contact:website"] || "") ? (t.website || t["contact:website"]) : "",
      phone: t.phone || t["contact:phone"] || ""
    };
  }).filter(Boolean).filter(x => { const k = x.name + "|" + x.lat.toFixed(4) + "|" + x.lng.toFixed(4); if (seen.has(k)) return false; seen.add(k); return true; })
    .sort((a, b) => a.d - b.d);
};

// Biserici catolice (romano- și greco-catolice) din jurul unui punct. Prima încercare 5 km, apoi 20 km dacă sunt puține.
NS.nearby = async function (lat, lng, km, signal) {
  let last = null;
  for (const radius of [5000, 20000]) {
    const ql = `[out:json][timeout:20];nwr["amenity"="place_of_worship"]["religion"="christian"]["denomination"~"catholic"](around:${radius},${lat},${lng});out center tags 80;`;
    let json = null;
    for (const ep of OVERPASS) {
      try {
        const r = await fetch(ep, { method: "POST", body: "data=" + encodeURIComponent(ql), headers: { "Content-Type": "application/x-www-form-urlencoded" }, signal });
        if (r.ok) { json = await r.json(); break; }
      } catch (e) { if (e && e.name === "AbortError") throw e; }
    }
    if (!json) { if (last) return last; throw new Error("overpass"); }
    last = { radius, items: NS.parseOverpass(json.elements, { lat, lng }, km) };
    if (last.items.length >= 3) return last;
  }
  return last;
};

root.NikaSearch = NS;
if (typeof module !== "undefined" && module.exports) module.exports = NS;
})(typeof window !== "undefined" ? window : globalThis);
