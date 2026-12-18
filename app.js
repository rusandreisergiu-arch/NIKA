/* NIKA — Online Christian Community */
(function () {
"use strict";

const CFG = window.IMPREUNA_CONFIG || {};
const sb = (CFG.url && CFG.key && window.supabase) ? window.supabase.createClient(CFG.url, CFG.key, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
}) : null;

/* ---------------- stare ---------------- */
const S = {
  screen: "loading",          // loading | setup | auth | recover | app
  authMode: "login",          // login | signup | forgot
  authMsg: "", authErr: "", busy: false,
  session: null, uid: null, me: null,
  tab: "home", filter: "all",
  posts: [], feedLimit: 40, feedMore: false, feedLoaded: false,
  comments: {}, open: new Set(), imgUrls: {},
  profiles: {},
  cal: {}, calRc: {}, calLoaded: false, calErr: false, lit: [], litLoaded: false, rit: null,
  day: new Date(),
  composing: false, kind: "post", postVis: "community", photo: null, formErr: "",
  confirm: null, reportOpen: null, editDay: false, editLit: null, editProfile: false,
  pending: [], reports: [], toast: "", stats: null, statsLoading: false,
  friends: new Set(), friendReqs: [], friendSent: new Set(), friendsLoaded: false,
  here: null, locBusy: false, locMsg: "", locErr: "",
  embed: null, installEvt: null, installHidden: false,
  msgs: [], msgsLoaded: false, blocks: new Set(), peer: null, msgSel: null, msgMenu: false, newQuery: "", forceBottom: false,
  skipRit: false,             // vizitator care vrea să caute fără să aleagă ritul
  q: "", sRit: "all", world: null, worldOpen: false,   // căutarea de biserici și Liturghii
  resurseItems: [], resurseAddCat: null, resurseErr: "", resurseOpenCat: null, resursePlay: null,  // secțiunea de resurse
  prog: { text: "", updated_at: null }, progLoaded: false, progMissing: false, editProg: false, progErr: "",   // programul liturgic de pe Acasă
  anunturi: [], anuntAutori: new Set(), anunLoaded: false, anunMissing: false, anunOpen: false, anunErr: "", comSub: "wall", prSub: "cereri",          // Comunitate: Evenimente / Cereri de rugăciune
  reels: [], reelsLoaded: false, reelIdx: 0, reelPlaying: false, reelsWatched: 0, reelPauza: false, reelAddOpen: false, reelErr: "", reelOpen: false,  // Reeluri video
  homeVideoOpen: false,  // overlay fullscreen video pe Acasă
  homeVideoIdx: 0,       // indexul reelului curent în overlay
  videoPosts: []         // toate posturile cu video R2 (pentru reeluri home)
};
const NS = window.NikaSearch;
let lastLitAt = 0;   // când s-a încărcat ultima dată programul bisericilor (pentru reîmprospătarea zilnică)

try { const r0 = localStorage.getItem("jhs-rit"); if (r0 === "gc" || r0 === "rc") S.rit = r0; } catch (e) { }

/* ---------------- ajutoare ---------------- */
const $ = s => document.querySelector(s);
const LOC = () => (window.NikaI18n ? NikaI18n.loc() : "ro-RO");   // limba pentru date si ore
// Alegerea limbii aplicatiei (ro, en, de, it, hu). Numele limbilor nu se traduc.
function langPicker(label) {
  if (!window.NikaI18n) return "";
  return `<div class="rit-row lang-row" role="group" aria-label="Limba aplicației"><span class="muted small">${label || "Limba aplicației"}</span><div class="seg small-seg" translate="no" style="flex-wrap:wrap">${NikaI18n.langs.map(l => `<button type="button" data-act="lang" data-k="${l.c}" lang="${l.c}" aria-pressed="${NikaI18n.lang === l.c}">${l.n}</button>`).join("")}</div></div>`;
}
async function setLang(c) {
  if (!window.NikaI18n || !NikaI18n.valid(c) || c === NikaI18n.lang) return;
  await NikaI18n.set(c); render();
  if (sb && S.uid) { try { await sb.auth.updateUser({ data: { lang: c } }); } catch (e) { } }
}
// La intrarea in cont: limba din cont se aplica, iar daca omul a ales una chiar acum (pe ecranul de intrare), ea se salveaza in cont.
function syncLang(session) {
  if (!window.NikaI18n || !session || !session.user) return;
  const ul = session.user.user_metadata && session.user.user_metadata.lang;
  if (NikaI18n.picked && NikaI18n.lang !== ul) { if (sb) sb.auth.updateUser({ data: { lang: NikaI18n.lang } }).catch(() => { }); }
  else if (NikaI18n.valid(ul) && ul !== NikaI18n.lang) NikaI18n.set(ul, { silent: true }).then(() => render());
}
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ZILE = ["Duminică", "Luni", "Marți", "Miercuri", "Joi", "Vineri", "Sâmbătă"];
// Zi / luna pentru AFISARE, in limba aplicatiei (ZILE si LUNI raman in romana: ele se scriu in programul din baza de date).
const ZD = i => { if (!window.NikaI18n || NikaI18n.lang === "ro") return ZILE[i]; const x = new Date(2021, 0, 3 + i).toLocaleDateString(NikaI18n.loc(), { weekday: "long" }); return x.charAt(0).toUpperCase() + x.slice(1); };
const MD = i => (!window.NikaI18n || NikaI18n.lang === "ro") ? LUNI[i] : new Date(2021, i, 1).toLocaleDateString(NikaI18n.loc(), { month: "short" });
const LUNI = ["ian", "feb", "mar", "apr", "mai", "iun", "iul", "aug", "sep", "oct", "noi", "dec"];
const KINDS = { post: "Gând / veste", prayer: "Cerere de rugăciune", event: "Eveniment", suggestion: "Sugestie" };
const RE_ICON = { post: "🙏", prayer: "🙏", event: "✅", suggestion: "👍" };
const REACT = { post: ["Amin", "spun Amin"], prayer: ["Mă rog", "se roagă"], event: ["Particip", "participă"], suggestion: ["De acord", "sunt de acord"] };
const BOOKS = { Mt: "Matei", Mc: "Marcu", Lc: "Luca", In: "Ioan", FA: "Faptele Apostolilor", Fp: "Faptele Apostolilor", Rom: "Romani", "1Cor": "1 Corinteni", "2Cor": "2 Corinteni", Gal: "Galateni", Ef: "Efeseni", Fil: "Filipeni", Col: "Coloseni", "1Tes": "1 Tesaloniceni", "2Tes": "2 Tesaloniceni", "1Tim": "1 Timotei", "2Tim": "2 Timotei", Tit: "Tit", Flm: "Filimon", Evr: "Evrei", Iac: "Iacob", "1Pt": "1 Petru", "2Pt": "2 Petru", "1In": "1 Ioan", Iuda: "Iuda",
  Gen: "Geneza", Ex: "Exodul", Lev: "Leviticul", Num: "Numeri", Dt: "Deuteronomul", Ios: "Iosue", Jud: "Judecători", Rut: "Rut", "1Sam": "1 Samuel", "2Sam": "2 Samuel", "1Rg": "1 Regi", "2Rg": "2 Regi",
  Tob: "Tobit", Est: "Estera", "1Mac": "1 Macabei", "2Mac": "2 Macabei", Iob: "Iob", Ps: "Psalmul", Prov: "Proverbele", Ecl: "Ecleziastul", Ct: "Cântarea Cântărilor", Înț: "Înțelepciunea", Sir: "Ecleziasticul (Sirah)",
  Is: "Isaia", Ier: "Ieremia", Plâng: "Plângerile", Bar: "Baruh", Ez: "Ezechiel", Dan: "Daniel", Os: "Osea", Il: "Ioel", Am: "Amos", Abd: "Abdia", Iona: "Iona", Mih: "Miheia", Na: "Naum", Hab: "Habacuc", Sof: "Sofonia", Ag: "Ageu", Zah: "Zaharia", Mal: "Maleahi",
  Fap: "Faptele Apostolilor", Ap: "Apocalipsul", "2In": "2 Ioan", "3In": "3 Ioan" };
const dayKey = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const isToday = d => dayKey(d) === dayKey(new Date());
const approved = () => S.me && S.me.status === "approved";
const READONLY = () => (window.IMPREUNA_CONFIG || {}).url === "local";   // versiunea fara server: continutul vine din Google Sheet / data/, fara conturi
const guest = () => !S.uid;      // vizitator fără cont: vede doar Liturghiile, lecturile și sfinții zilei
const isAdmin = () => approved() && S.me.role === "admin";
const canEditResurse = () => approved() && (S.me.role === "admin" || S.me.role === "resource_admin");

// Pagina zilei din Agenda liturgică greco-catolică (Editura Viața Creștină), cu textul Apostolului și Evangheliei.
const RITES = { gc: "Greco-catolic", rc: "Romano-catolic" };
const isRC = () => S.rit === "rc";
const curCal = () => isRC() ? S.calRc : S.cal;
const ritOf = p => p && p.rit === "rc" ? "rc" : "gc";
function agendaUrl(d) { return `https://mobile.catholica.ro/${isRC() ? "arc" : "agc"}${d.getFullYear()}/zile/lectura${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}.html`; }
function fullRef(r) { const m = String(r).match(/^(\d?[A-Za-zĂÎÂȘȚăîâșț]+)\s*(.*)$/); return m && BOOKS[m[1]] ? BOOKS[m[1]] + " " + m[2] : r; }
// Data exactă dintr-un rând de program (ex. „Miercuri 21 oct”, „1 noiembrie”): {d, m} sau null.
// „Luni-Vineri, fără 26 oct”: rândul nu se aplică în ziua exceptată (apare când administratorul schimbă ora doar pentru o zi).
const EXCL_RX = /,?\s*f[ăa]r[ăa]\s+\d{1,2}\s*\.?\s*[a-zăîâșț]{3,}/gi;
function exactDate(txt) { return parseDM(String(txt || "").replace(EXCL_RX, "")); }
function parseDM(txt) {
  const m = String(txt || "").toLowerCase().match(/(?:^|[^\d])(\d{1,2})\s*\.?\s*(ian|feb|mar|apr|mai|iun|iul|aug|sep|oct|noi|nov|dec)[a-zăîâșț]*/);
  if (!m) return null;
  const mo = { ian: 0, feb: 1, mar: 2, apr: 3, mai: 4, iun: 5, iul: 6, aug: 7, sep: 8, oct: 9, noi: 10, nov: 10, dec: 11 }[m[2]];
  return +m[1] >= 1 && +m[1] <= 31 ? { d: +m[1], m: mo } : null;
}
// Rândurile cu dată exactă care au trecut deja nu se mai arată (anul se deduce: cel mai apropiat de azi).
function rowPast(txt, now) {
  const x = exactDate(txt); if (!x) return false;
  const t0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let dt = new Date(now.getFullYear(), x.m, x.d);
  if (dt - t0 > 183 * 864e5) dt = new Date(now.getFullYear() - 1, x.m, x.d);
  else if (t0 - dt > 183 * 864e5) dt = new Date(now.getFullYear() + 1, x.m, x.d);
  return dt < t0;
}
// Excepție pentru o singură zi (ex. sărbătoare): rândul marcat cu _ex nu se mai potrivește în ziua aceea (aaaa-ll-zz).
const dayIso = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
function daysOf(txt, date) {
  if (txt && typeof txt === "object") { if (txt._ex && txt._ex === dayIso(date)) return false; txt = txt.zile; }
  const raw = String(txt).toLowerCase();
  for (const m of raw.matchAll(EXCL_RX)) { const x = parseDM(m[0]); if (x && date.getDate() === x.d && date.getMonth() === x.m) return false; }
  const t = raw.replace(EXCL_RX, "");
  // Rând cu dată exactă (din programul pe săptămâni al parohiei): se potrivește doar în ziua aceea.
  const ex = exactDate(t);
  if (ex) return date.getDate() === ex.d && date.getMonth() === ex.m;
  // Aceeași zi din fiecare lună: „Pe 13 ale lunii”, „13 a lunii”, „13 ale fiecărei luni”.
  const dm = t.match(/(?:^|\D)(\d{1,2})\s*(?:a|ale)\s+(?:fiecarei\s+|fiecărei\s+)?lun(?:ii|i)(?![a-zăîâșț])/);
  if (dm) return date.getDate() === +dm[1];
  if (t.includes("prima")) return t.includes("vineri") && date.getDay() === 5 && date.getDate() <= 7;
  const RX = [/duminic/, /(^|[^a-zăîâșț])luni([^a-zăîâșț]|$)/, /mar[tț]i/, /miercuri/, /(^|[^a-zăîâșț])joi([^a-zăîâșț]|$)/, /vineri/, /s[aâ]mb[aă]t/];
  const found = RX.map((rx, i) => ({ i, p: t.search(rx) })).filter(o => o.p >= 0).sort((a, b) => a.p - b.p);
  // Interval de zile (ex: „Marți-Sâmbătă") — verificăm că cratima e între cele 2 zile, nu în orar (ex: „17:00-18:00")
  if (found.length === 2 && /[–-]/.test(t)) {
    const between = t.slice(found[0].p, found[1].p);
    if (/[–-]/.test(between) && !/\d[–-]\d/.test(between)) {
      const set = []; for (let k = found[0].i; set.length < 7; k = (k + 1) % 7) { set.push(k); if (k === found[1].i) break; }
      return set.includes(date.getDay());
    }
  }
  return found.some(o => o.i === date.getDay());
}
/* ---------------- locatie ---------------- */
// Locația se folosește doar pe telefon, ca să calculăm distanța. Nu se salvează și nu se trimite nicăieri.
function getPosition(high) {
  const opt = high ? { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 } : { enableHighAccuracy: false, timeout: 15000, maximumAge: 300000 };
  const out = p => ({ lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy });
  const Geo = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Geolocation;
  if (Geo) return Geo.getCurrentPosition(opt).then(out);
  return new Promise((res, rej) => {
    if (!navigator.geolocation) return rej({ code: 99 });
    navigator.geolocation.getCurrentPosition(p => res(out(p)), rej, opt);
  });
}
// Citește coordonatele dintr-un text: „45.7545, 21.2505" sau un link lung Google Maps.
function parseCoord(txt) {
  const t = String(txt || "").trim(); if (!t) return null;
  const m = t.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/) || t.match(/@(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/)
    || t.match(/(-?\d{1,2}\.\d+)\s*[,;\s]\s*(-?\d{1,3}\.\d+)/) || t.match(/(-?\d{1,2},\d+)\s*[;\s]\s*(-?\d{1,3},\d+)/);
  if (!m) return false;
  const lat = Number(m[1].replace(",", ".")), lng = Number(m[2].replace(",", "."));
  if (!isFinite(lat) || !isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return false;
  return { lat: Math.round(lat * 1e7) / 1e7, lng: Math.round(lng * 1e7) / 1e7 };
}
const safeUrl = u => /^https?:\/\//i.test(String(u || "").trim()) ? String(u).trim() : "";
/* ---------------- linkuri ---------------- */
const URL_RE = /\b(?:https?:\/\/|www\.)[^\s<>"]+/gi;
const trimUrl = u => u.replace(/[.,;:!?…)\]}»"'"]+$/, "");
const fullUrl = u => /^www\./i.test(u) ? "https://" + u : u;
function firstUrl(text) { const m = String(text || "").match(URL_RE); return m ? fullUrl(trimUrl(m[0])) : ""; }
// Textul se escapează întâi, apoi linkurile devin clicabile și se deschid în afara aplicației.
function rich(text) {
  const t = String(text == null ? "" : text); let out = "", last = 0;
  for (const m of t.matchAll(URL_RE)) {
    const u = trimUrl(m[0]); if (!u) continue;
    out += esc(t.slice(last, m.index)) + `<a class="tlink" href="${esc(fullUrl(u))}" target="_blank" rel="noopener nofollow ugc">${esc(u)}</a>`;
    last = m.index + u.length;
  }
  return out + esc(t.slice(last));
}
const hostOf = u => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch (e) { return ""; } };
function linkCard(l, removable) {
  if (!l || !safeUrl(l.url)) return "";
  const img = /^https:\/\//.test(l.image || "") ? l.image : "";
  const inner = `${img ? `<img class="lp-img" src="${esc(img)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ""}<span class="lp-body"><span class="lp-site">${esc(hostOf(l.url))}</span>${l.title ? `<span class="lp-title">${esc(l.title)}</span>` : ""}${l.description ? `<span class="lp-desc">${esc(l.description)}</span>` : ""}</span>`;
  if (removable) return `<div class="lp-wrap"><div class="lp">${inner}</div><button class="lp-x" data-act="link-off" aria-label="Fără previzualizare">×</button></div>`;
  return `<a class="lp" href="${esc(safeUrl(l.url))}" target="_blank" rel="noopener nofollow ugc">${inner}</a>`;
}
/* ---------------- YouTube / Instagram direct în postări ---------------- */
// Recunoaște linkuri YouTube (watch, shorts, youtu.be, live, embed) și Instagram (reel, p, tv) și întoarce adresa de embed.
function socialEmbed(url) {
  let u; try { u = new URL(String(url || "").trim()); } catch (e) { return null; }
  if (!/^https?:$/.test(u.protocol)) return null;
  const h = u.hostname.replace(/^(www\.|m\.|music\.)/, "").toLowerCase();
  const parts = u.pathname.split("/").filter(Boolean);
  if (h === "youtu.be" || h === "youtube.com" || h === "youtube-nocookie.com") {
    // Canal întreg (youtube.com/channel/UC…) sau listă de redare (playlist?list=…): player cu toate videoclipurile, unul după altul
    const lst = parts[0] === "channel" && /^UC[\w-]{22}$/.test(parts[1] || "") ? "UU" + parts[1].slice(2) : (parts[0] === "playlist" && /^[\w-]{10,60}$/.test(u.searchParams.get("list") || "") ? u.searchParams.get("list") : "");
    if (lst) return { kind: "yt", id: lst, short: false, label: "YouTube", thumb: "", src: `https://www.youtube-nocookie.com/embed/videoseries?list=${lst}&autoplay=1&playsinline=1&rel=0` };
    let id = "";
    if (h === "youtu.be") id = parts[0] || "";
    else if (parts[0] === "watch") id = u.searchParams.get("v") || "";
    else if (["shorts", "embed", "live", "v"].includes(parts[0])) id = parts[1] || "";
    if (!/^[\w-]{11}$/.test(id)) return null;
    const short = parts[0] === "shorts";
    let start = 0; const t = u.searchParams.get("t") || u.searchParams.get("start") || "";
    const tm = t.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/);
    if (tm) start = (+tm[1] || 0) * 3600 + (+tm[2] || 0) * 60 + (+tm[3] || 0);
    return { kind: "yt", id, short, label: "YouTube", thumb: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0&modestbranding=1${start ? "&start=" + start : ""}` };
  }
  if (h === "instagram.com" || h === "instagr.am") {
    const i = parts.findIndex(x => ["reel", "reels", "p", "tv"].includes(x));
    const code = i >= 0 ? parts[i + 1] : "";
    if (!/^[\w-]{5,20}$/.test(code || "")) return null;
    const type = parts[i] === "reels" ? "reel" : parts[i];
    return { kind: "ig", id: code, short: true, label: "Instagram", thumb: "",
      src: `https://www.instagram.com/${type}/${code}/embed/` };
  }
  return null;
}
const isPodFeed = u => /^https:\/\/(www\.vaticannews\.va\/[^?#]*\.podcast\.xml|catholiccultureaudiobooks\.libsyn\.com\/rss)\/?$/.test(String(u || ""));
async function podLoad(u) {
  S.podEps = S.podEps || {}; if (S.podEps[u] && !S.podEps[u].err) return;
  try { const r = await fetch("/podcast?u=" + encodeURIComponent(u)); const j = r.ok ? await r.json() : null; S.podEps[u] = j && j.items && j.items.length ? { items: j.items } : { err: "Nu am putut încărca episoadele acum. Încearcă mai târziu sau deschide linkul." }; } catch (e) { S.podEps[u] = { err: "Fără conexiune." }; }
  render();
}
// Numele versiunii biblice, ca să se vadă clar când textul e ediția romano-catolică
const VER_NAMES = { VBRC2020: "Biblia Romano-Catolică (VBRC2020)", NTR: "Noua Traducere Românească (NTR) · nu este ediția romano-catolică" };
function verName(c) { return VER_NAMES[c] || c || ""; }
function embedBlock(pid, emb, l) {
  const open = S.embedOpen && S.embedOpen.has(pid);
  const link = esc(safeUrl((l && l.url) || ""));
  if (open) {
    const style = emb.kind === "ig" ? "height:min(78vh,640px)" : (emb.short ? "aspect-ratio:9/16;max-height:78vh" : "aspect-ratio:16/9");
    return `<div class="emb emb-${emb.kind}">
      <iframe class="emb-frame" src="${esc(emb.src)}" style="${style}" title="${esc(emb.label)}" loading="lazy" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>
      <button class="emb-fs-x" data-act="embed-fs-off" aria-label="Ieși din ecran complet">✕</button>
      <div class="emb-bar"><button class="btn small" data-act="embed-fs">⛶ Tot ecranul</button><button class="btn ghost small" data-act="close-embed" data-id="${esc(pid)}">Închide</button>${link ? `<a class="btn ghost small" href="${link}" target="_blank" rel="noopener nofollow ugc">Deschide în ${esc(emb.label)} ↗</a>` : ""}</div>
    </div>`;
  }
  const img = emb.thumb || ((l && /^https:\/\//.test(l.image || "")) ? l.image : "");
  return `<button class="emb-thumb emb-${emb.kind}" data-act="play-embed" data-id="${esc(pid)}" aria-label="Redă ${esc(emb.label)}"${emb.short ? ' data-short="1"' : ""}>
    ${img ? `<img src="${esc(img)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ""}
    <span class="emb-badge">${esc(emb.label)}${emb.short ? " · Reel" : ""}</span>
    <span class="emb-play">▶</span>
  </button>`;
}
let prevTimer = null;
function watchLink() {
  clearTimeout(prevTimer);
  prevTimer = setTimeout(async () => {
    const url = firstUrl($("#c-text")?.value);
    if (!url) { if (S.linkPrev) { S.linkPrev = null; render(); } return; }
    if (S.linkPrev && S.linkPrev.url === url) return;
    S.linkPrev = { url, loading: true, data: { url, site: hostOf(url) } }; render();
    let data = { url, site: hostOf(url) };
    try {
      const { data: d, error } = await sb.functions.invoke("link-preview", { body: { url } });
      if (!error && d && d.url) data = { url, title: d.title || "", description: d.description || "", image: d.image || "", site: d.site || hostOf(url) };
    } catch (e) { }
    if (S.linkPrev && S.linkPrev.url === url) { S.linkPrev = { url, data }; render(); }
  }, 700);
}
function geoErr(e) {
  const c = e && e.code, m = String((e && e.message) || "");
  if (c === 1 || /denied|permission/i.test(m)) return "Nu ai permis accesul la locație. Îl poți porni din setările telefonului sau poți alege parohia din listă.";
  if (c === 3 || /timeout/i.test(m)) return "Locația nu a răspuns la timp. Verifică dacă e pornită și încearcă din nou.";
  if (c === 99) return "Telefonul sau browserul nu oferă locația. Alege parohia din listă.";
  return "Nu am putut afla unde ești. Alege parohia din listă.";
}
function km(a, b) {
  const R = 6371, rad = x => x * Math.PI / 180;
  const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
const fmtKm = d => d < 1 ? Math.round(d * 1000 / 10) * 10 + " m" : d.toFixed(1).replace(".", ",") + " km";
const parishLabel = p => p.nume + " · " + p.hram;
function byDistance(rit) {
  if (!S.here) return null;
  return S.lit.filter(p => !rit || ritOf(p) === rit).filter(p => typeof p.lat === "number" && typeof p.lng === "number").map(p => ({ p, d: km(S.here, { lat: p.lat, lng: p.lng }) })).sort((a, b) => a.d - b.d);
}
async function locate() {
  S.locBusy = true; S.locErr = ""; S.locMsg = ""; render();
  try {
    if (!S.litLoaded) await loadLiturgii();
    S.here = await getPosition();
  } catch (e) { S.locErr = geoErr(e); }
  S.locBusy = false;
  if (S.here) syncWorld(true);       // dacă ești în afara Timișului, căutăm bisericile din jurul tău în OpenStreetMap
}
async function fillNearest(inputId) {
  await locate();
  const list = byDistance(S.rit);
  if (S.here && list && list.length) {
    const n = list[0]; const el = document.getElementById(inputId);
    if (el) el.value = parishLabel(n.p);
    S.locMsg = `Cea mai apropiată: ${parishLabel(n.p)}, la ${fmtKm(n.d)} de tine.${n.d > 25 ? " Pari să fii în afara Timișoarei; poți schimba parohia oricând." : ""}`;
  } else if (S.here) S.locErr = "Încă nu avem locațiile bisericilor. Alege parohia din listă.";
  render();
}
function nearBtn(inputId) {
  return `<div class="row" style="gap:6px"><button type="button" class="btn small" data-act="near-fill" data-target="${inputId}" ${S.locBusy ? "disabled" : ""}>${S.locBusy ? "Caut locația…" : "Găsește cea mai apropiată biserică"}</button></div>
    ${S.locMsg ? `<div class="ok">${esc(S.locMsg)}</div>` : ""}${S.locErr ? `<div class="err">${esc(S.locErr)}</div>` : ""}`;
}
const mapUrl = p => `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`;
// Locația exactă a bisericii pe hartă (pe telefon se deschide în aplicația de hărți).
const placeUrl = p => typeof p.lat === "number" ? `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}` : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent((p.adresa || p.hram) + ", Timișoara")}`;
const PIN = `<svg class="pin" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>`;
// Punct de locatie + indicatie mica, pentru randurile din programul Liturghiilor.
const PIN_HINT = `<span class="pin-wrap">${PIN}<span class="pin-hint">apasă ca să vezi locația</span></span>`;

function rel(iso) {
  const d = new Date(iso); const s = (Date.now() - d) / 1000;
  if (isNaN(s)) return "";
  if (s < 60) return "acum";
  if (s < 3600) return "acum " + Math.floor(s / 60) + " min";
  if (s < 86400) { const h = Math.floor(s / 3600); return h === 1 ? "acum o oră" : "acum " + h + " ore"; }
  if (s < 172800) return "ieri";
  return d.toLocaleDateString(LOC(), { day: "numeric", month: "long" });
}
function hue(str) { let h = 0; for (const c of String(str)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; }
function nameOf(id) { if (!id) return "Anonim"; return (S.profiles[id] && S.profiles[id].name) || "Membru"; }
function avatar(id, zoom) {
  if (!id) return `<div class="av anon" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5"/></svg></div>`;
  const n = nameOf(id);
  const ini = n.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join("").toUpperCase() || "?";
  const pr = S.profiles[id], url = pr && pr.avatar_path && S.imgUrls[pr.avatar_path];
  if (pr && String(pr.name || "").trim().toUpperCase() === "NIKA") return `<div class="av has-img nika-av" style="background:#14102e" aria-hidden="true">N<img src="icons/icon-192.png" alt="" decoding="async"></div>`;
  const bg = `background:hsl(${hue(id)} 38% 42%)`;
  // Poza stă peste inițiale: dacă nu se încarcă, inițialele rămân vizibile.
  if (url && zoom !== false) return `<div class="av has-img zoomable" style="${bg}" data-zoom="${esc(id)}" role="button" tabindex="0" aria-label="Mărește poza lui ${esc(n)}">${esc(ini)}<img src="${esc(url)}" alt="" decoding="async"></div>`;
  if (url) return `<div class="av has-img" style="${bg}" aria-hidden="true">${esc(ini)}<img src="${esc(url)}" alt="" decoding="async"></div>`;
  return `<div class="av" style="${bg}" aria-hidden="true">${esc(ini)}</div>`;
}
// Pozele de profil: 384 px pătrate (~30 KB), în același spațiu privat ca pozele din postări. Linkurile sunt valabile 7 zile.
async function signAvatars(paths) {
  const now = Date.now(); let cache = {}; try { cache = JSON.parse(localStorage.getItem("jhs-img") || "{}"); } catch (e) { }
  const need = [];
  [...new Set(paths.filter(Boolean))].forEach(p => { const c = cache[p]; if (c && c.exp > now + 3600e3) S.imgUrls[p] = c.url; else if (!S.imgUrls[p]) need.push(p); });
  if (!need.length) return;
  const { data } = await sb.storage.from("photos").createSignedUrls(need, 60 * 60 * 24 * 7);
  (data || []).forEach(u => { if (u.signedUrl) { S.imgUrls[u.path] = u.signedUrl; cache[u.path] = { url: u.signedUrl, exp: now + 7 * 864e5 }; } });
  const keep = {}; Object.entries(cache).forEach(([k, v]) => { if (v.exp > now) keep[k] = v; });
  try { localStorage.setItem("jhs-img", JSON.stringify(keep)); } catch (e) { }
}
async function shrinkSquare(file, side) {
  const bmp = await createImageBitmap(file);
  const m = Math.min(bmp.width, bmp.height), sx = (bmp.width - m) / 2, sy = (bmp.height - m) / 2;
  const c = document.createElement("canvas"); c.width = c.height = Math.min(side, m);
  c.getContext("2d").drawImage(bmp, sx, sy, m, m, 0, 0, c.width, c.height);
  const b = await new Promise(r => c.toBlob(r, "image/jpeg", 0.82));
  if (!b) throw new Error("encode");
  return b;
}
async function setAvatar(file) {
  if (S.avBusy) return; S.avBusy = true; S.formErr = ""; render();
  let step = "pregătirea pozei";
  try {
    const blob = await shrinkSquare(file, 384);
    const old = S.me && S.me.avatar_path, path = `${S.uid}/avatar-${Date.now()}.jpg`;
    step = "încărcarea pozei în stocare";
    const up = await sb.storage.from("photos").upload(path, blob, { contentType: "image/jpeg", upsert: false });
    if (up.error) throw up.error;
    step = "salvarea în profil (coloana avatar_path)";
    const r = await sb.from("profiles").update({ avatar_path: path }).eq("id", S.uid);
    if (r.error) { sb.storage.from("photos").remove([path]); throw r.error; }
    if (old) sb.storage.from("photos").remove([old]);
    S.me.avatar_path = path; S.profiles[S.uid] = S.me;
    await signAvatars([path]);
    toast("Poza ta de profil a fost schimbată.");
  } catch (e) {
    const m = String((e && e.message) || e || "");
    S.formErr = /Failed to fetch|NetworkError|network/i.test(m) ? errText(e) : `Poza nu s-a salvat la pasul „${step}". Mesaj: ${m}`;
  }
  S.avBusy = false; render();
}
async function removeAvatar() {
  if (S.avBusy || !S.me || !S.me.avatar_path) return; S.avBusy = true; S.formErr = ""; render();
  const old = S.me.avatar_path;
  const r = await sb.from("profiles").update({ avatar_path: null }).eq("id", S.uid);
  if (r.error) S.formErr = errText(r.error, "Poza nu s-a putut scoate. Încearcă din nou.");
  else { sb.storage.from("photos").remove([old]); S.me.avatar_path = null; S.profiles[S.uid] = S.me; toast("Poza ta de profil a fost scoasă."); }
  S.avBusy = false; render();
}
/* ---------------- poze și linkuri în mesaje ---------------- */
// Poza dintr-un mesaj se păstrează în același spațiu privat „photos”; mesajul poartă la sfârșit un marcaj ⟦img:cale⟧.
const DM_IMG_RE = /\n?⟦img:([^⟧\s]+)⟧\s*$/;
function dmParse(m) {
  const t = String(m.text || ""), x = t.match(DM_IMG_RE);
  if (!x) return { text: t, img: null };
  let cap = t.slice(0, x.index).trim(); if (cap === "📷 Poză") cap = "";
  return { text: cap, img: x[1].startsWith(m.sender + "/") ? x[1] : null }; // poza trebuie să fie din folderul expeditorului
}
const dmPreview = m => { const p = dmParse(m); return p.img ? "📷 " + (p.text || "Poză") : p.text; };
function lightbox() {
  if (S.zoomImg) {
    const u = S.imgUrls[S.zoomImg]; if (!u) return "";
    return `<div class="lightbox" data-act="zoom-close" role="dialog" aria-modal="true" aria-label="Poză"><button class="lb-x" data-act="zoom-close" aria-label="Închide">✕</button><img class="lb-photo" src="${esc(u)}" alt="Poză trimisă"></div>`;
  }
  const id = S.zoomAv, pr = id && S.profiles[id], url = pr && pr.avatar_path && S.imgUrls[pr.avatar_path];
  if (!url) return "";
  return `<div class="lightbox" data-act="zoom-close" role="dialog" aria-modal="true" aria-label="Poza lui ${esc(nameOf(id))}"><button class="lb-x" data-act="zoom-close" aria-label="Închide">✕</button><img src="${esc(url)}" alt="Poza lui ${esc(nameOf(id))}"><div class="lb-cap">${esc(nameOf(id))}</div></div>`;
}
function toast(msg) { S.toast = msg; render(); clearTimeout(toast.t); toast.t = setTimeout(() => { S.toast = ""; render(); }, 3500); }
function errText(e, fallback) {
  const m = String((e && (e.message || e.error_description)) || "");
  if (/Invalid login credentials/i.test(m)) return "E-mail sau parolă greșită.";
  if (/already registered|already been registered/i.test(m)) return "Există deja un cont cu acest e-mail. Intră în cont sau resetează parola.";
  if (/Password should be at least|weak|password.*(short|length)/i.test(m)) return "Parola e prea scurtă sau prea simplă. Folosește cel puțin 8 caractere.";
  if (/Email not confirmed/i.test(m)) return "Confirmă-ți mai întâi adresa de e-mail: deschide linkul primit pe e-mail.";
  if (/rate limit|too many/i.test(m)) return "Prea multe încercări. Mai așteaptă puțin și încearcă din nou.";
  if (/valid email|invalid.*email/i.test(m)) return "Adresa de e-mail nu pare corectă.";
  if (/Failed to fetch|NetworkError|network/i.test(m)) return "Nu ai conexiune la internet. Încearcă din nou când ai semnal.";
  if (/row-level security|permission denied/i.test(m)) return "Nu ai drept să faci asta.";
  if (/exceeded the maximum allowed size|Payload too large/i.test(m)) return "Poza e prea mare.";
  return fallback || "Ceva n-a mers. Încearcă din nou.";
}

/* ---------------- randare ---------------- */
function captureDrafts() {
  const a = document.activeElement; const out = { vals: {}, focus: null, sel: null, checks: {} };
  document.querySelectorAll("[data-keep]").forEach(el => { if (el.type === "checkbox") out.checks[el.id] = el.checked; else out.vals[el.id] = el.value; });
  if (a && a.id && a.matches("[data-keep]")) { out.focus = a.id; try { out.sel = [a.selectionStart, a.selectionEnd]; } catch (e) { } }
  return out;
}
function restoreDrafts(d) {
  for (const [id, v] of Object.entries(d.vals)) { const el = document.getElementById(id); if (el && v != null) el.value = v; }
  for (const [id, v] of Object.entries(d.checks)) { const el = document.getElementById(id); if (el) el.checked = v; }
  if (d.focus) { const el = document.getElementById(d.focus); if (el) { el.focus({ preventScroll: true }); if (d.sel) try { el.setSelectionRange(d.sel[0], d.sel[1]); } catch (e) { } } }
}
// Istoric de navigare pentru butonul Back (ca pe Facebook/Instagram): fiecare schimbare de meniu se ține minte, cu poziția de derulare.
const _nav = { stack: [], last: null, skip: false };
// Back ca pe telefon: istoricul de meniuri se salvează, ca să supraviețuiască dacă telefonul reîncarcă pagina (altă aplicație, memorie puțină).
const _NAV_DEEP = (location.hash && location.hash.length > 1) || (location.search && location.search.length > 1);
const NAV_KEY = "nika-nav";
function navSave() {
  try {
    if (S.screen !== "app" || !_nav.last) return;
    const cur = { tab: S.tab, comSub: S.comSub, homeOpen: S.homeOpen || null, filter: S.filter, prSub: S.prSub, resurseOpenCat: S.resurseOpenCat || null, y: window.scrollY || 0 };
    const stack = _nav.stack.slice(-20).map(e => ({ k: e.k, tab: e.tab, comSub: e.comSub, homeOpen: e.homeOpen, filter: e.filter, y: e.y || 0 }));
    localStorage.setItem(NAV_KEY, JSON.stringify({ t: Date.now(), cur, stack }));
  } catch (e) { }
}
let _navSaveT = 0;
function navSaveSoon() { clearTimeout(_navSaveT); _navSaveT = setTimeout(navSave, 400); }
window.addEventListener("pagehide", navSave);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") navSave(); });
window.addEventListener("scroll", navSaveSoon, { passive: true });
function navTrack() {
  if (S.screen !== "app") { _nav.last = null; return; }
  const cur = { k: [S.tab, S.tab === "community" ? (S.comSub || "wall") : "", S.homeOpen || ""].join("|"), tab: S.tab, comSub: S.comSub, homeOpen: S.homeOpen || null, filter: S.filter, y: 0 };
  const l = _nav.last;
  if (l && l.k !== cur.k) {
    if (_nav.skip) _nav.skip = false;
    else {
      l.y = window.scrollY || 0;
      const top = _nav.stack[_nav.stack.length - 1];
      if (!top || top.k !== l.k) { _nav.stack.push(l); if (_nav.stack.length > 40) _nav.stack.shift(); }
    }
  }
  _nav.last = cur;
  navSaveSoon();
  try { trackScreen([S.tab, S.tab === "community" ? (S.comSub || "") : "", S.homeOpen || "", S.tab === "resurse" ? (S.resurseOpenCat || "") : ""].filter(Boolean).join(" · ")); } catch (e) { }
}
// Statistici anonime (doar pentru administrator): ce ecran e deschis și când. Fără IP; un cod aleator pe dispozitiv.
let _trk = { e: "", t: 0, sid: "" };
function trackScreen(e, force) {
  if (!e) return; if (!_trk.sid) { try { _trk.sid = localStorage.getItem("nika-sid") || ""; if (!_trk.sid) { _trk.sid = (crypto.randomUUID ? crypto.randomUUID() : Date.now() + "" + Math.random()).replace(/[^A-Za-z0-9]/g, "").slice(0, 24); localStorage.setItem("nika-sid", _trk.sid); } } catch (x) { _trk.sid = "s" + Math.random().toString(36).slice(2, 14); } }
  const ch = e !== _trk.e; if (!ch && !force && Date.now() - _trk.t < 55000) return;
  _trk.e = e; _trk.t = Date.now();
  try { fetch("/ping", { method: "POST", keepalive: true, headers: { "content-type": "application/json" }, body: JSON.stringify({ sid: _trk.sid, u: S.uid || null, e, n: ch ? 1 : 0 }) }).catch(() => { }); } catch (x) { }
}
window.NikaTrack = e => trackScreen(String(e || ""));
setInterval(() => { if (document.visibilityState === "visible" && _trk.e) trackScreen(_trk.e, true); }, 60000);
function render() {
  navTrack();
  const d = captureDrafts();
  const inThread = S.screen === "app" && S.tab === "messages" && S.peer;
  const nearBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 160;
  let h;
  if (S.screen === "loading") h = `<div class="auth" aria-hidden="true"></div>`;
  else if (S.screen === "setup") h = setupScreen();
  else if ((S.screen === "auth" || S.screen === "app") && !S.rit && !S.skipRit) h = riteScreen();
  else if (S.screen === "auth") h = authScreen() + blessing();
  else if (S.screen === "recover") h = recoverScreen() + blessing();
  else h = appShell();
  if (S.zoomAv || S.zoomImg) h += lightbox();
  if (S.videoPlayer) h += `<div class="video-fullscreen" data-act="close-video"><div class="vfs-inner" onclick="event.stopPropagation()"><button class="vfs-back" data-act="close-video" aria-label="Înapoi">‹ Înapoi</button><video src="${esc(S.videoPlayer)}" controls autoplay playsinline style="width:100%;height:100%;background:#000;object-fit:contain"></video></div></div>`;
  if (S.reelOpen && S.reels.length) h += reelOverlay();
  if (S.shareGame) h += gameShareSheet();
  if (S.toast) h += `<div class="toast" role="status">${esc(S.toast)}</div>`;
  const root = $("#app"); if (!root) return; root.innerHTML = h;
  if (S.freshForm) S.freshForm = false; else restoreDrafts(d);
  if (inThread && (S.forceBottom || nearBottom)) window.scrollTo(0, document.documentElement.scrollHeight);
  S.forceBottom = false;
  setupReelSwipe();
}
function setupReelSwipe() {
  // Swipe pentru reeluri Cloudflare Stream
  const wrap = document.getElementById("rol-overlay") || document.getElementById("reel-fs-wrap");
  if (wrap) {
    let startY = null;
    wrap.addEventListener("touchstart", e => { startY = e.touches[0].clientY; }, { passive: true });
    wrap.addEventListener("touchend", e => {
      if (startY === null) return;
      const dy = startY - e.changedTouches[0].clientY;
      startY = null;
      if (Math.abs(dy) < 40) return;
      const max = S.reels.length - 1;
      if (dy > 0 && S.reelIdx < max) { S.reelIdx++; render(); }
      else if (dy < 0 && S.reelIdx > 0) { S.reelIdx--; render(); }
    }, { passive: true });
  }
  // Swipe pentru reeluri R2 (home video overlay)
  const hvWrap = document.getElementById("home-video-fs-wrap");
  if (hvWrap) {
    const vids = homeVideoPosts();
    let startY = null;
    hvWrap.addEventListener("touchstart", e => { startY = e.touches[0].clientY; }, { passive: true });
    hvWrap.addEventListener("touchend", e => {
      if (startY === null) return;
      const dy = startY - e.changedTouches[0].clientY;
      startY = null;
      if (Math.abs(dy) < 40) return;
      const idx = S.homeVideoIdx || 0;
      const max = vids.length - 1;
      if (dy > 0 && idx < max) { S.homeVideoIdx = idx + 1; render(); }
      else if (dy < 0 && idx > 0) { S.homeVideoIdx = idx - 1; render(); }
    }, { passive: true });
  }
}

/* ---------------- ecrane de intrare ---------------- */
function brand(sub) { return `<div class="brand"><h1>NIKA</h1><p>${esc(sub)}</p></div>`; }
const EYE_ON = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`;
const EYE_OFF = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`;
function eyeBtn(inputId) { return `<button type="button" class="pass-eye" data-act="toggle-pass" data-for="${inputId}" aria-label="Arată/ascunde parola" title="Arată parola">${EYE_ON}</button>`; }
function setupDiag() {
  const miss = [];
  if (!CFG.url) miss.push("adresa Supabase");
  if (!CFG.key) miss.push("cheia publică");
  if (!window.supabase) miss.push("biblioteca Supabase");
  return miss.length ? "Lipsește: " + miss.join(", ") + "." : "";
}
function setupScreen() {
  return `<div class="auth">${brand("Online Christian Community")}
    <div class="card"><h2>Se actualizează aplicația…</h2><p class="muted" style="margin:0 0 12px">Dacă mesajul rămâne, apasă butonul de mai jos ca să descarci din nou aplicația.</p>
    <button class="btn primary" data-act="hard-reload" style="width:100%">Actualizează acum</button>
    <p class="muted small" style="margin:10px 0 0">${esc(setupDiag())}</p></div></div>`;
}
// Repară instalările rămase cu fișiere vechi: șterge service worker-ul și cache-ul, apoi reîncarcă de pe server.
async function hardReload(auto) {
  try {
    if (auto) { const t = +localStorage.getItem("nika-heal") || 0; if (Date.now() - t < 60000) return false; localStorage.setItem("nika-heal", String(Date.now())); }
  } catch (e) { }
  // NU mai dezinregistrăm service worker-ul: odată cu el se șterge și abonamentul de notificări al telefonului (de aici dispăreau notificările după o actualizare).
  try { if (navigator.serviceWorker) { const regs = await navigator.serviceWorker.getRegistrations(); await Promise.all(regs.map(r => r.update().catch(() => { }))); } } catch (e) { }
  try { if (window.caches) { const ks = await caches.keys(); await Promise.all(ks.filter(k => k !== "jhs-share").map(k => caches.delete(k))); } } catch (e) { }
  const u = new URL(location.href); u.searchParams.set("r", Date.now().toString(36));
  location.replace(u.toString());
  return true;
}
const RULES = [
  "Vorbim unii cu alții cu dragoste și respect, chiar și când nu suntem de acord.",
  "Respectăm Biserica, păstorii noștri și credincioșii celorlalte confesiuni.",
  "Fără politică de partid, reclame sau strângeri de bani neanunțate administratorului.",
  "Cererile de rugăciune rămân în comunitate. Postările și evenimentele se pot distribui și în afara aplicației, cu butonul de distribuire.",
  "Ce nu e în regulă se raportează, nu se discută în contradictoriu în comentarii."
];
const PRIVACY = `<p>Ce păstrăm: adresa de e-mail (doar pentru cont), numele, parohia și descrierea pe care le scrii tu, postările, comentariile, reacțiile și pozele tale.</p>
  <p>Cine vede: doar membrii comunității, adică cei cu cont confirmat. E-mailul tău nu îl vede nimeni în aplicație.</p>
  <p>Cererile de rugăciune anonime: numele autorului nu ajunge la ceilalți membri; îl pot vedea doar autorul și administratorul.</p>
  <p>Mesajele private le văd doar cel care le trimite și cel care le primește. Administratorul nu le poate citi; vede doar textul unui mesaj pe care destinatarul l-a raportat.</p>
  <p>Unde: pe serverele Supabase din Uniunea Europeană (Irlanda).</p>
  <p>Vizitatorii fără cont: pot vedea programul Liturghiilor, lecturile și sfinții zilei. Nu păstrăm nimic despre ei.</p>
  <p>Locația: dacă apeși „Lângă mine" sau „Găsește cea mai apropiată biserică", locația ta e folosită pe telefon ca să calculăm distanța. Nu o salvăm. Doar dacă ești în afara județului Timiș sau cauți un alt oraș, trimitem coordonatele (sau numele orașului) către OpenStreetMap ca să găsim bisericile catolice de acolo.</p>
  <p>Ștergere: din „Cont → Șterge contul" îți ștergi definitiv contul și tot ce ai scris. Pentru orice întrebare scrie administratorului comunității.</p>`;
function riteScreen() {
  return `<div class="auth">${brand("Comunitatea greco-catolicilor din Timișoara")}<p class="seo-about">Aplicația comunității greco-catolice din Timișoara: lecturile și sfinții zilei, programul Sfintelor Liturghii din parohiile greco-catolice și romano-catolice, cereri de rugăciune și evenimente.</p><p class="seo-about"><a href="/liturghii-greco-catolice-timisoara/">Program Liturghii greco-catolice în Timișoara</a> · <a href="/liturghii-romano-catolice-timisoara/">Program Liturghii romano-catolice în Timișoara</a></p>
    <div class="card">${langPicker()}</div>
    <div class="card stack"><h2 style="margin:0">Ce rit urmezi?</h2>
      <p class="muted small" style="margin:0">Alegem după el calendarul, lecturile zilei, sfinții și bisericile pe care le vezi primele. Poți schimba oricând din Comunitate.</p>
      <button class="rite-btn" data-act="rit" data-k="gc"><b>Greco-catolic</b><span>Rit bizantin · Agenda liturgică greco-catolică</span></button>
      <button class="rite-btn" data-act="rit" data-k="rc"><b>Romano-catolic</b><span>Rit latin · Agenda liturgică romano-catolică</span></button>
    </div>
    ${guest() ? `<div class="card stack"><p class="muted small" style="margin:0">Nu ai nevoie de cont ca să vezi programul Liturghiilor, lecturile și sfinții zilei.</p>
      <button class="btn block" data-act="skip-rit">Caută o biserică sau o Liturghie</button>
      <button class="linkbtn" data-act="go-auth" data-k="login">Am deja cont: intru</button></div>` : ""}</div>${blessing()}`;
}
async function setRit(r) {
  if (r !== "gc" && r !== "rc") return;
  S.rit = r; try { localStorage.setItem("jhs-rit", r); } catch (e) { }
  S.editDay = false; S.dayDraft = null; S.editLit = null;
  render(); window.scrollTo({ top: 0 });
  if (S.uid && S.me && S.me.rit !== r) { S.me.rit = r; const { error } = await sb.from("profiles").update({ rit: r }).eq("id", S.uid); if (error) console.warn("rit", error); }
}
function authScreen() {
  const m = S.authMode;
  const msg = (S.authErr ? `<div class="err">${esc(S.authErr)}</div>` : "") + (S.authMsg ? `<div class="ok">${esc(S.authMsg)}</div>` : "");
  if (m === "forgot") return `<div class="auth">${brand("Resetează parola")}${langPicker()}
    <form class="card stack" data-form="forgot">
      <p class="muted small" style="margin:0">Îți trimitem pe e-mail un link cu care îți alegi o parolă nouă.</p>
      <label class="f">E-mail<input type="email" id="au-email" data-keep autocomplete="email" required></label>
      ${msg}
      <button class="btn primary block" ${S.busy ? "disabled" : ""}>${S.busy ? "Se trimite…" : "Trimite linkul"}</button>
      <button type="button" class="linkbtn" data-act="auth-mode" data-k="login">Înapoi la intrare</button>
    </form></div>`;
  return `<div class="auth">${brand("Online Christian Community")}
    ${!S.session ? `<button type="button" class="linkbtn" data-act="guest-back">‹ Înapoi, fără cont (Liturghii, lecturi, sfinți)</button>` : ""}
    ${langPicker()}
    <div class="seg" role="tablist"><button data-act="auth-mode" data-k="login" aria-pressed="${m === "login"}">Intră în cont</button><button data-act="auth-mode" data-k="signup" aria-pressed="${m === "signup"}">Cont nou</button></div>
    <form class="card stack" data-form="${m}">
      ${m === "signup" ? `<p class="muted small" style="margin:0">Lăudat să fie Isus Cristos! După ce îți confirmi adresa de e-mail, contul trebuie aprobat de administrator înainte să poți intra în comunitate.</p>
        <label class="f">Numele tău<input type="text" id="au-name" data-keep maxlength="60" autocomplete="name" required></label>
        <label class="f">Parohia (opțional)<input type="text" id="au-par" data-keep maxlength="80" list="parohii" placeholder="Alege din listă, scrie sau lasă gol"></label>
        ${nearBtn("au-par")}` : ""}
      <label class="f">E-mail<input type="email" id="au-email" data-keep autocomplete="email" required></label>
      <label class="f">Parola<div class="pass-wrap"><input type="password" id="au-pass" data-keep minlength="${m === "signup" ? 8 : 6}" autocomplete="${m === "signup" ? "new-password" : "current-password"}" required>${eyeBtn("au-pass")}</div></label>
      ${m === "signup" ? `<label class="check"><input type="checkbox" id="au-ok" data-keep> <span>Sunt de acord cu regulile comunității și cu politica de confidențialitate.</span></label>
        <details class="legal"><summary>Regulile comunității</summary><ol class="rules">${RULES.map(r => `<li>${esc(r)}</li>`).join("")}</ol></details>
        <details class="legal"><summary>Politica de confidențialitate</summary>${PRIVACY}</details>` : ""}
      ${msg}
      <button class="btn primary block" ${S.busy ? "disabled" : ""}>${S.busy ? "Așteaptă…" : m === "signup" ? "Creează contul" : "Intră"}</button>
      ${m === "login" ? `<button type="button" class="linkbtn" data-act="auth-mode" data-k="forgot">Am uitat parola</button>` : ""}
    </form></div>`;
}
function recoverScreen() {
  return `<div class="auth">${brand("Alege o parolă nouă")}
    <form class="card stack" data-form="recover">
      <label class="f">Parola nouă (cel puțin 8 caractere)<div class="pass-wrap"><input type="password" id="au-pass" data-keep minlength="8" autocomplete="new-password" required>${eyeBtn("au-pass")}</div></label>
      ${S.authErr ? `<div class="err">${esc(S.authErr)}</div>` : ""}
      <button class="btn primary block" ${S.busy ? "disabled" : ""}>Salvează parola</button>
    </form></div>`;
}
async function submitAuth(kind) {
  const email = ($("#au-email")?.value || "").trim(); const pass = $("#au-pass")?.value || "";
  S.authErr = ""; S.authMsg = "";
  if (kind === "signup") {
    const name = ($("#au-name")?.value || "").trim();
    if (!name) { S.authErr = "Scrie-ți numele."; return render(); }
    if (!$("#au-ok")?.checked) { S.authErr = "Bifează acordul cu regulile și politica de confidențialitate."; return render(); }
  }
  if ((kind === "signup" || kind === "recover") && pass.length < 8) { S.authErr = "Alege o parolă de cel puțin 8 caractere."; return render(); }
  S.busy = true; render();
  try {
    if (kind === "login") {
      const { error } = await sb.auth.signInWithPassword({ email, password: pass });
      if (error) throw error;
    } else if (kind === "signup") {
      const { data, error } = await sb.auth.signUp({ email, password: pass, options: { data: { name: ($("#au-name")?.value || "").trim(), parohie: ($("#au-par")?.value || "").trim(), lang: window.NikaI18n ? NikaI18n.lang : "ro" }, emailRedirectTo: CFG.siteUrl || undefined } });
      if (error) throw error;
      if (!data.session) { S.authMode = "login"; S.authMsg = "Ți-am trimis un e-mail. Deschide linkul din el ca să-ți confirmi adresa. Apoi contul tău așteaptă aprobarea administratorului."; }
    } else if (kind === "forgot") {
      const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: CFG.siteUrl || undefined });
      if (error) throw error;
      S.authMsg = "Dacă adresa are cont, ai primit un e-mail cu linkul de resetare.";
    } else if (kind === "recover") {
      const { error } = await sb.auth.updateUser({ password: pass });
      if (error) throw error;
      S.screen = "loading"; toast("Parola a fost schimbată."); await onSession((await sb.auth.getSession()).data.session);
    }
  } catch (e) { S.authErr = errText(e); }
  S.busy = false; render();
}

/* ---------------- cadrul aplicatiei ---------------- */
const ICONS = {
  home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
  events: '<rect x="4" y="5.5" width="16" height="14.5" rx="2.5"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
  readings: '<path d="M12 6c-2-1.5-5-2-8-1.5V19c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V4.5c-3-.5-6 0-8 1.5z"/><path d="M12 6v14.5"/>',
  saints: '<circle cx="12" cy="8" r="3.2"/><circle cx="12" cy="8" r="6" stroke-dasharray="2 2.2"/><path d="M6 21c0-3.5 2.7-6 6-6s6 2.5 6 6"/>',
  liturgy: '<path d="M12 2v5M9.5 4.5h5"/><path d="M5 21V11l7-4 7 4v10"/><path d="M10 21v-5h4v5"/>',
  community: '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.4"/><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5"/><path d="M15.5 15c3 0 5.5 1.8 5.5 5"/>',
  anunturi: '<path d="M3 11v3l12 5V6L3 11z"/><path d="M15 9.5a3 3 0 0 1 0 5"/><path d="M6.5 14.5V19"/>',
  rugaciuni: '<path d="M12 2.5v13M7.5 7h9"/><path d="M5 20c0-2.2 1.8-4 4-4h6c2.2 0 4 1.8 4 4"/><path d="M12 15.5V20"/>',
  resurse: '<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/>'
};
const NAV = [["home", "Azi"], ["liturgy", "Liturghii"], ["community", "Comunitate"], ["resurse", "Resurse"], ["rugaciuni", "Rugăciuni"]];
function appShell() {
  const pend = isAdmin() ? S.pending.length + S.reports.length : 0;
  const titles = { home: "", events: "Evenimente", readings: "Lecturi și sfinți", saints: "Lecturi și sfinți", liturgy: "Sfintele Liturghii", community: "Comunitate", messages: "Mesaje", rugaciuni: "Rugăciuni", resurse: "Resurse", anunturi: "Anunțuri", members: "Membri", calls: "Apeluri", account: "Cont" };
  const unread = unreadCount();
  const inThread = S.tab === "messages" && S.peer;
  if (inThread) return threadView();
  if (S.embed) return gameView();
  if (S.gamesList) return gamesView();
  const home = S.tab === "home" || S.tab === "readings" || S.tab === "saints";
  const msgSvg = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/></svg>`;
  const msgLabel = `Mesaje${unread ? ", " + unread + " necitite" : ""}`;
  const hdrBtn = (k, cap, svg, n, label) => home
    ? `<button class="hbtn" data-act="tab" data-k="${k}" aria-label="${label}"><span class="iconbtn">${svg}${n ? `<span class="badge">${n}</span>` : ""}</span><span class="cap">${cap}</span></button>`
    : `<button class="iconbtn" data-act="tab" data-k="${k}" aria-label="${label}" aria-current="${S.tab === k}">${svg}${n ? `<span class="badge">${n}</span>` : ""}</button>`;
  const membersSvg = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS.community}</svg>`;
  const msgBtn = !approved() ? "" : hdrBtn("messages", "Mesaje", msgSvg, unread, msgLabel);
  const memBtn = !approved() ? "" : hdrBtn("members", "Membri", membersSvg, 0, "Membri");
  const phoneSvg = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/></svg>`;
  const callBtn = !approved() || !window.ApelNika ? "" : hdrBtn("calls", "Sună", phoneSvg, 0, "Apeluri");
  const userSvg = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5"/></svg>`;
  const loginBtn = "";
  const accBtn = guest() ? hdrBtn("account", "Setări", userSvg, 0, "Setări și contact") : hdrBtn("account", "Cont", userSvg, pend, pend ? `Cont, ${pend} de rezolvat` : "Cont");
  const quick = home ? `<a class="hbtn" href="${BIBLE_URL}" target="_blank" rel="noopener" aria-label="Citește Biblia"><span class="iconbtn"><svg viewBox="0 0 24 24" aria-hidden="true">${ICON_BIBLE}</svg></span><span class="cap">Biblia</span></a><button class="hbtn" data-act="games" aria-label="Jocuri"${blinkOnce("gbtn", 5, 0.6)}><span class="iconbtn"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 7.5h11a4.5 4.5 0 0 1 4.5 4.5v2.2a2.6 2.6 0 0 1-4.5 1.8L15.8 14H8.2l-1.7 2a2.6 2.6 0 0 1-4.5-1.8V12a4.5 4.5 0 0 1 4.5-4.5z" fill="#3949ab" stroke="none"/><path d="M7.6 10v3.6M5.8 11.8h3.6" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/><circle cx="16" cy="10.8" r="1.1" fill="#ffd54f" stroke="none"/><circle cx="18.2" cy="12.9" r="1.1" fill="#ff8a65" stroke="none"/></svg></span><span class="cap">Jocuri</span></button>` : (home ? `<button class="hbtn" data-act="guest-quiz" aria-label="Jocuri"><span class="iconbtn"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 7.5h11a4.5 4.5 0 0 1 4.5 4.5v2.2a2.6 2.6 0 0 1-4.5 1.8L15.8 14H8.2l-1.7 2a2.6 2.6 0 0 1-4.5-1.8V12a4.5 4.5 0 0 1 4.5-4.5z" fill="#3949ab" stroke="none"/><path d="M7.6 10v3.6M5.8 11.8h3.6" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/><circle cx="16" cy="10.8" r="1.1" fill="#ffd54f" stroke="none"/><circle cx="18.2" cy="12.9" r="1.1" fill="#ff8a65" stroke="none"/></svg></span><span class="cap">Jocuri</span></button>` : "");
  const dateTxt = esc(new Date().toLocaleDateString(LOC(), { weekday: "long", day: "numeric", month: "long" }));
  return `<header class="top${home ? " top-home" : ""}"><div class="ttl"><div class="ttl-row"><h1>${home ? `NIKA` : esc(titles[S.tab])}</h1>${window.NikaMusic ? NikaMusic.btn() : ""}</div>${home ? `` : `<div class="today">${dateTxt}</div>`}</div>
    <div class="top-actions">${quick}${loginBtn}${msgBtn}${callBtn}${accBtn}</div></header>
    <main>${tabBody()}${blessing()}</main>
    <nav class="nav" aria-label="Secțiuni">${NAV.map(([k, l]) => `<button data-act="tab" data-k="${k}" aria-current="${S.tab === k || (k === "home" && (S.tab === "readings" || S.tab === "saints"))}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[k]}</svg>${l}</button>`).join("")}</nav>`;
}
// Textul de la baza paginilor (formularea aprobată).
function blessing() {
  return `<footer class="blessing"><span class="bl-cross" aria-hidden="true">✠</span><p>Aplicație realizată cu binecuvântarea Pr. Ieromonah Atanasie, stareț al Mănăstirii „Preasfânta Treime" din Giroc, și cu acordul Pr. Mihai-Răzvan Oprișa, protopop de Timișoara.</p><p class="bl-dio">Episcopia Greco-Catolică de Lugoj</p></footer>`;
}
function tabBody() {
  if (S.tab === "readings" || S.tab === "saints") return home();
  if (S.tab === "liturgy") return liturgies();
  if (S.tab === "events") { S.tab = "community"; S.filter = "event"; return community(); }
  if (S.tab === "community") return community();
  if (S.tab === "messages") return inbox();
  if (S.tab === "calls") return approved() ? callsView() : membersOnly("Apelurile");
  if (S.tab === "members") return approved() ? membersView() : membersOnly("Membrii");
  if (S.tab === "account") return guest() ? guestCommunity() : accountView();
  if (S.tab === "anunturi") { S.tab = "community"; S.comSub = "anunturi"; return community(); }
  if (S.tab === "rugaciuni") return window.NikaRugaciuni ? window.NikaRugaciuni.html() : "";
  if (S.tab === "resurse") return resurseTab();
  return home();
}
// Foldere Google Drive deschise direct din Resurse. Dacă lași un link gol, rândul respectiv nu apare.
const RES_DRIVE = {
  audio: "",   // folderul Audio a fost scos (nu mai există în Drive); pune aici linkul dacă îl readaugi
  carti: ""   // Drive-ul a fost golit (fără probleme de licență); pune aici un link dacă adaugi din nou un folder
};
// ---- Bibliotecă Drive: Audio și Cărți, citite automat din Google Drive ----
function dvRootId(k) { const m = String(RES_DRIVE[k] || "").match(/folders\/([A-Za-z0-9_-]+)/); return m ? m[1] : ""; }
function dvClean(name, isFile) {
  let t = String(name || "");
  if (isFile) t = t.replace(/\.(mp3|m4a|wav|ogg|aac|flac|pdf|docx?|epub|txt|pptx?)$/i, "").replace(/\.epub$/i, "");
  t = t.replace(/\(z-lib\.org\)/gi, "").replace(/\.epub\b/gi, "").replace(/_/g, " ")
    .replace(/\s+ep\d+\s+[\w-]{16,}.*$/i, "").replace(/\s{2,}/g, " ").replace(/\s+,/g, ",").trim();
  return t || String(name || "");
}
function dvIcon(t) {
  if (t === "d") return '<path d="M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z"/>';
  if (t === "a") return '<polygon points="6 4 20 12 6 20 6 4"/>';
  return '<path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/>';
}
function dvSize(n) { return !n ? "" : n >= 1048576 ? (n / 1048576).toFixed(n >= 104857600 ? 0 : 1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB"; }
async function dvLoad() {
  const dv = S.dv; if (!dv) return;
  const cur = dv.stack[dv.stack.length - 1];
  dv.loading = true; dv.err = ""; dv.items = null; render();
  try {
    // Trimitem și pid (folderul-părinte) ca hint de securitate pentru worker
    const parent = dv.stack.length >= 2 ? dv.stack[dv.stack.length - 2] : null;
    const pidParam = parent ? "&pid=" + encodeURIComponent(parent.id) : "";
    const r = await fetch("/drive-list?id=" + encodeURIComponent(cur.id) + pidParam + (cur.g ? "&g=" + encodeURIComponent(cur.g) : ""));
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || "Nu am putut citi folderul.");
    if (S.dv !== dv || dv.stack[dv.stack.length - 1].id !== cur.id) return;
    dv.items = (j.items || []).slice().sort((a, b) => (a.t === "d" ? 0 : 1) - (b.t === "d" ? 0 : 1) || dvClean(a.n, a.t !== "d").localeCompare(dvClean(b.n, b.t !== "d"), "ro", { numeric: true, sensitivity: "base" }));
  } catch (e) { dv.err = String(e.message || "Eroare"); }
  dv.loading = false; render();
}
function driveBrowser() {
  const dv = S.dv, cur = dv.stack[dv.stack.length - 1];
  const root = dv.root, ext = safeUrl(root === "audio" ? RES_DRIVE.audio : RES_DRIVE.carti);
  const isRoot = dv.stack.length === 1;
  const row = (it, i) => {
    const folder = it.t === "d", name = dvClean(it.n, !folder);
    const act = folder ? `data-act="drive-folder" data-id="${esc(it.id)}" data-g="${esc(it.g || "")}" data-n="${esc(name)}"` : it.t === "a" ? `data-act="drive-play" data-i="${i}"` : it.t === "p" ? `data-act="drive-view" data-i="${i}"` : `data-act="drive-ext" data-id="${esc(it.id)}"`;
    return `<button ${act} style="all:unset;width:100%;box-sizing:border-box;cursor:pointer"><div class="card" style="padding:12px 14px;display:flex;align-items:center;gap:12px">
      <span style="width:36px;height:36px;border-radius:10px;background:rgba(139,0,0,.1);display:flex;align-items:center;justify-content:center;flex-shrink:0"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8B0000" stroke-width="1.8" stroke-linejoin="round">${dvIcon(it.t)}</svg></span>
      <span style="flex:1;min-width:0"><span style="display:block;font-size:15px;font-weight:${folder ? 700 : 600};color:var(--fg);line-height:1.3;word-break:break-word">${esc(name)}</span>${!folder && it.s ? `<span style="display:block;font-size:12px;color:#5A6576;margin-top:2px">${esc(dvSize(it.s))}</span>` : ""}</span>
      ${folder ? `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#5A6576" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>` : ""}
    </div></button>`;
  };
  let body;
  if (dv.loading) body = `<p class="muted" style="text-align:center;padding:32px 0">Se încarcă…</p>`;
  else if (dv.err) body = `<div class="card stack"><p style="margin:0">${esc(dv.err)}</p><div class="row"><button class="btn small" data-act="drive-retry">Reîncearcă</button>${ext ? `<a class="btn small" href="${esc(ext)}" target="_blank" rel="noopener">Deschide în Drive</a>` : ""}</div></div>`;
  else if (!dv.items || !dv.items.length) body = `<p class="muted" style="text-align:center;padding:32px 0">Folderul e gol.</p>`;
  else body = `<div style="display:flex;flex-direction:column;gap:8px">${dv.items.map(row).join("")}</div>`;
  return `<section class="stack" style="padding:16px 16px 80px">
    <div style="display:flex;align-items:center;gap:10px;margin-bottom:6px">
      <button data-act="drive-back" aria-label="Înapoi" style="all:unset;cursor:pointer;display:flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:50%;background:rgba(139,0,0,.08);flex-shrink:0"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8B0000" stroke-width="2"><polyline points="15 18 9 12 15 6"/></svg></button>
      <span style="flex:1;font-size:18px;font-weight:700;color:var(--fg);line-height:1.25;word-break:break-word">${esc(isRoot ? (root === "audio" ? "Audio" : "Cărți") : dvClean(cur.name, false))}</span>
      ${ext ? `<a href="${esc(ext)}" target="_blank" rel="noopener" class="btn ghost small" style="flex-shrink:0;font-size:13px">Drive ↗</a>` : ""}
    </div>
    
    ${body}
  </section>`;
}
// Player/vizualizator: panou propriu, în afara randării aplicației, ca redarea să nu se oprească la reîmprimare
function dvClosePlayer() {
  const o = document.getElementById("dv-player");
  if (o) { const au = o.querySelector("audio"); if (au) { au.pause(); au.src = ""; } o.remove(); }
  document.body.style.overflow = "";
}
function dvOpenPlayer(list, idx, folderId) {
  dvClosePlayer();
  const o = document.createElement("div"); o.id = "dv-player";
  o.style.cssText = "position:fixed;inset:0;z-index:9999;background:linear-gradient(160deg,#1a0a0a 0%,#2c1010 100%);display:flex;flex-direction:column;padding-top:env(safe-area-inset-top,0px)";

  // Stiluri injectate o singură dată
  if (!document.getElementById("dv-player-css")) {
    const st = document.createElement("style"); st.id = "dv-player-css";
    st.textContent = `
      #dv-player audio{width:100%;outline:none}
      #dv-player audio::-webkit-media-controls-panel{background:#2c1010}
      #dv-player .dv-btn{all:unset;cursor:pointer;display:flex;align-items:center;justify-content:center;color:#d8b45a;font-size:22px;min-width:44px;height:44px;border-radius:50%;-webkit-tap-highlight-color:transparent}
      #dv-player .dv-btn:active{background:rgba(216,180,90,.15)}
      #dv-player .dv-btn:disabled{opacity:.3;cursor:default}
      #dv-player .dv-art{width:140px;height:140px;border-radius:20px;background:rgba(139,0,0,.25);display:flex;align-items:center;justify-content:center;margin:0 auto 20px;flex-shrink:0}
      #dv-player .dv-progress{width:100%;height:4px;border-radius:2px;background:rgba(255,255,255,.15);cursor:pointer;-webkit-appearance:none;appearance:none}
      #dv-player .dv-progress::-webkit-slider-thumb{-webkit-appearance:none;width:14px;height:14px;border-radius:50%;background:#d8b45a;cursor:pointer}
      #dv-player .dv-progress::-moz-range-thumb{width:14px;height:14px;border-radius:50%;background:#d8b45a;border:none;cursor:pointer}
      #dv-player .dv-progress::-webkit-slider-runnable-track{background:linear-gradient(to right,#d8b45a var(--pct,0%),rgba(255,255,255,.15) var(--pct,0%));border-radius:2px;height:4px}
    `;
    document.head.appendChild(st);
  }

  o.innerHTML = `
    <div style="display:flex;align-items:center;padding:4px 4px 0;gap:2px">
      <button data-p="close" class="dv-btn" aria-label="Închide" style="font-size:18px">✕</button>
      <span style="flex:1;color:rgba(242,237,225,.5);font:600 12px sans-serif;text-align:center;letter-spacing:.05em;text-transform:uppercase">Player Audio</span>
      <a data-p="ext" target="_blank" rel="noopener" class="dv-btn" style="font-size:14px;text-decoration:none" aria-label="Deschide în Drive">↗</a>
    </div>
    <div style="flex:1;overflow-y:auto;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:16px 20px 0">
      <div class="dv-art">
        <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#8B0000" stroke-width="1.5">
          <path d="M4 15v-3a8 8 0 0 1 16 0v3"/>
          <rect x="3" y="14" width="4" height="6" rx="1.5"/>
          <rect x="17" y="14" width="4" height="6" rx="1.5"/>
        </svg>
      </div>
      <div data-p="title" style="color:#f2ede1;font:700 17px/1.35 sans-serif;text-align:center;margin-bottom:4px;word-break:break-word"></div>
      <div data-p="num" style="color:rgba(216,180,90,.7);font:600 13px sans-serif;margin-bottom:20px"></div>
      <div data-p="err" style="color:#f55;font:14px sans-serif;text-align:center;margin-bottom:12px;display:none"></div>
      <audio data-p="audio" preload="auto" playsinline style="display:none"></audio>
      <div style="width:100%;margin-bottom:8px">
        <input data-p="prog" type="range" class="dv-progress" min="0" max="1" step="0.001" value="0" style="--pct:0%">
      </div>
      <div style="display:flex;justify-content:space-between;width:100%;margin-bottom:20px">
        <span data-p="cur" style="color:rgba(242,237,225,.6);font:13px sans-serif">0:00</span>
        <span data-p="dur" style="color:rgba(242,237,225,.6);font:13px sans-serif">--:--</span>
      </div>
      <div style="display:flex;align-items:center;justify-content:center;gap:8px;margin-bottom:16px">
        <button data-p="prev" class="dv-btn" aria-label="Anteriorul" style="font-size:26px">⏮</button>
        <button data-p="rw" class="dv-btn" aria-label="-15s" style="font-size:20px">↺</button>
        <button data-p="play" class="dv-btn" aria-label="Play/Pauză" style="font-size:36px;min-width:64px;height:64px;background:rgba(139,0,0,.5);border-radius:50%;border:2px solid #8B0000">▶</button>
        <button data-p="ff" class="dv-btn" aria-label="+15s" style="font-size:20px">↻</button>
        <button data-p="next" class="dv-btn" aria-label="Următorul" style="font-size:26px">⏭</button>
      </div>
    </div>
    <div style="padding:0 12px calc(12px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;gap:6px;max-height:35vh;overflow-y:auto" data-p="list-wrap"></div>
  `;

  let i = idx;
  const q = k => o.querySelector(`[data-p="${k}"]`);
  const au = q("audio");

  const fmtTime = s => { if (!isFinite(s) || s < 0) return "--:--"; const m = Math.floor(s / 60), ss = Math.floor(s % 60); return m + ":" + String(ss).padStart(2, "0"); };

  function buildList() {
    const wrap = q("list-wrap");
    wrap.innerHTML = list.map((it, ix) => `<button data-p="li-${ix}" style="all:unset;cursor:pointer;padding:9px 12px;border-radius:10px;display:flex;align-items:center;gap:10px;${ix===i?"background:rgba(139,0,0,.35);":""}"
      ><span style="width:24px;height:24px;border-radius:50%;background:rgba(216,180,90,.${ix===i?'5':'15'});display:flex;align-items:center;justify-content:center;flex-shrink:0;font:700 11px sans-serif;color:#d8b45a">${ix+1}</span
      ><span style="flex:1;font-size:14px;color:${ix===i?"#f2ede1":"rgba(242,237,225,.6)"};line-height:1.3;word-break:break-word">${dvClean(it.n, true)}</span></button>`).join("");
    list.forEach((_, ix) => {
      const b = o.querySelector(`[data-p="li-${ix}"]`);
      if (b) b.addEventListener("click", () => { i = ix; show(true); });
    });
  }

  function updateProg() {
    const pct = au.duration ? (au.currentTime / au.duration * 100) : 0;
    q("prog").value = au.duration ? au.currentTime / au.duration : 0;
    q("prog").style.setProperty("--pct", pct.toFixed(2) + "%");
    q("cur").textContent = fmtTime(au.currentTime);
  }

  function show(autoplay) {
    const it = list[i];
    q("title").textContent = dvClean(it.n, true);
    q("num").textContent = list.length > 1 ? `${i + 1} din ${list.length}` : "";
    q("ext").href = `https://drive.google.com/file/d/${encodeURIComponent(it.id)}/view`;
    q("prev").disabled = i === 0; q("next").disabled = i === list.length - 1;
    q("err").style.display = "none";
    q("play").textContent = "▶";
    au.pause(); au.src = "";
    const pidQ = folderId ? `&pid=${encodeURIComponent(folderId)}` : "";
    au.src = `/drive-file?id=${encodeURIComponent(it.id)}${pidQ}${it.g ? "&g=" + encodeURIComponent(it.g) : ""}`;
    q("dur").textContent = "--:--"; q("cur").textContent = "0:00";
    q("prog").value = 0; q("prog").style.setProperty("--pct", "0%");
    buildList();
    if ('mediaSession' in navigator) {
      try {
        navigator.mediaSession.metadata = new MediaMetadata({ title: dvClean(it.n, true), artist: "NIKA", album: "Audio" });
        navigator.mediaSession.setActionHandler("play", () => au.play());
        navigator.mediaSession.setActionHandler("pause", () => au.pause());
        navigator.mediaSession.setActionHandler("previoustrack", i > 0 ? () => { i--; show(true); } : null);
        navigator.mediaSession.setActionHandler("nexttrack", i < list.length - 1 ? () => { i++; show(true); } : null);
      } catch (_) {}
    }
    if (autoplay !== false) { au.play().then(() => { q("play").textContent = "⏸"; }).catch(err => { if (err && err.name !== "AbortError") { q("err").textContent = "Apasă ▶ pentru a reda."; q("err").style.display = "block"; } }); }
  }

  au.addEventListener("timeupdate", updateProg);
  au.addEventListener("durationchange", () => { q("dur").textContent = fmtTime(au.duration); });
  au.addEventListener("play", () => q("play").textContent = "⏸");
  au.addEventListener("pause", () => q("play").textContent = "▶");
  au.addEventListener("ended", () => { if (i < list.length - 1) { i++; show(true); } else { q("play").textContent = "▶"; } });
  au.addEventListener("error", () => { const code = au.error ? au.error.code : "?"; const msg = au.error ? au.error.message : ""; q("err").textContent = "Eroare " + code + (msg ? ": " + msg : "") + " — Nu s-a putut reda."; q("err").style.display = "block"; });

  q("prog").addEventListener("input", e => {
    if (au.duration) { au.currentTime = e.target.value * au.duration; updateProg(); }
  });

  o.addEventListener("click", e => {
    const b = e.target.closest("[data-p]"); if (!b) return;
    const k = b.dataset.p;
    if (k === "close") dvClosePlayer();
    else if (k === "play") { au.paused ? au.play().then(() => { q("play").textContent = "⏸"; q("err").style.display = "none"; }).catch(err => { q("err").textContent = "Eroare redare: " + (err && err.name ? err.name : "necunoscută"); q("err").style.display = "block"; }) : au.pause(); }
    else if (k === "prev" && i > 0) { i--; show(true); }
    else if (k === "next" && i < list.length - 1) { i++; show(true); }
    else if (k === "rw") { au.currentTime = Math.max(0, au.currentTime - 15); }
    else if (k === "ff") { au.currentTime = Math.min(au.duration || 0, au.currentTime + 15); }
  });

  document.body.appendChild(o); document.body.style.overflow = "hidden"; show();
}

/* ---- Viewer documente (PDF, ePub, docx) din Google Drive ---- */
function dvCloseViewer() {
  const o = document.getElementById("dv-viewer"); if (o) o.remove();
  document.body.style.overflow = "";
}
function dvOpenViewer(list, idx, folderId) {
  dvCloseViewer();
  const o = document.createElement("div"); o.id = "dv-viewer";
  o.style.cssText = "position:fixed;inset:0;z-index:9999;background:#1a1a1a;display:flex;flex-direction:column;padding-top:env(safe-area-inset-top,0px)";

  const btnS = "all:unset;cursor:pointer;display:flex;align-items:center;justify-content:center;color:#d8b45a;min-width:44px;height:44px;border-radius:50%;-webkit-tap-highlight-color:transparent";

  o.innerHTML = `
    <div style="display:flex;align-items:center;padding:4px 4px 0;gap:2px;background:#111;flex-shrink:0;border-bottom:1px solid #333">
      <button data-p="close" aria-label="Închide" style="${btnS};font-size:18px">✕</button>
      <div data-p="title" style="flex:1;min-width:0;color:#f2ede1;font:600 14px sans-serif;text-align:center;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;padding:0 4px"></div>
      <button data-p="prev" aria-label="Anteriorul" style="${btnS};font-size:22px">‹</button>
      <button data-p="next" aria-label="Următorul" style="${btnS};font-size:22px">›</button>
      <a data-p="ext" target="_blank" rel="noopener" style="${btnS};font-size:14px;text-decoration:none" aria-label="Deschide în Drive">↗</a>
    </div>
    <div data-p="body" style="flex:1;display:flex;flex-direction:column;overflow:hidden"></div>
  `;

  let i = idx;
  const q = k => o.querySelector(`[data-p="${k}"]`);

  function show() {
    const it = list[i];
    const name = dvClean(it.n, true);
    q("title").textContent = name + (list.length > 1 ? `  (${i+1}/${list.length})` : "");
    q("ext").href = `https://drive.google.com/file/d/${encodeURIComponent(it.id)}/view`;
    q("prev").style.opacity = i > 0 ? 1 : .3;
    q("next").style.opacity = i < list.length - 1 ? 1 : .3;

    const body = q("body"); body.innerHTML = "";
    const ext = (it.n || "").split(".").pop().toLowerCase();
    const isPdf = ext === "pdf" || it.mt === "application/pdf";

    const pidQ = folderId ? `&pid=${encodeURIComponent(folderId)}` : "";
    if (isPdf) {
      // PDF: proxy prin worker → iframe cu PDF.js viewer nativ al browser-ului
      const src = `/drive-file?id=${encodeURIComponent(it.id)}${pidQ}${it.g ? "&g=" + encodeURIComponent(it.g) : ""}`;
      body.innerHTML = `<iframe src="${esc(src)}" style="flex:1;border:0;width:100%;height:100%;background:#1a1a1a" title="${esc(name)}"></iframe>`;
    } else {
      // ePub, docx, txt etc. → Google Docs viewer (nu necesită login pentru fișiere publice)
      const gDocsUrl = `https://docs.google.com/viewer?url=${encodeURIComponent('https://drive.google.com/uc?export=download&id=' + it.id)}&embedded=true`;
      body.innerHTML = `
        <div style="flex:1;display:flex;flex-direction:column;overflow:hidden">
          <iframe src="${esc(gDocsUrl)}" style="flex:1;border:0;width:100%;background:#fff" title="${esc(name)}" allow="fullscreen"></iframe>
        </div>
        <div style="padding:8px 12px calc(8px + env(safe-area-inset-bottom,0px));text-align:center;border-top:1px solid #333;flex-shrink:0">
          <a href="/drive-file?id=${esc(it.id)}${pidQ}${it.g ? "&g=" + encodeURIComponent(it.g) : ""}" download="${esc(name)}" style="color:#d8b45a;font:600 14px sans-serif;text-decoration:none">⬇ Descarcă</a>
        </div>`;
    }
  }

  o.addEventListener("click", e => {
    const b = e.target.closest("[data-p]"); if (!b) return;
    const k = b.dataset.p;
    if (k === "close") dvCloseViewer();
    else if (k === "prev" && i > 0) { i--; show(); }
    else if (k === "next" && i < list.length - 1) { i++; show(); }
  });

  document.body.appendChild(o); document.body.style.overflow = "hidden"; show();
}

/* Panou „Proiect în desfășurare": starea traducerilor și a motoarelor, doar pentru administrator */
async function admProjLoad() {
  S._apBusy = true;
  try {
    const { data: { session } } = await sb.auth.getSession();
    const r = await fetch("/status-traduceri", { headers: { Authorization: "Bearer " + (session && session.access_token) } });
    S._ap = r.ok ? await r.json() : { err: "Eroare " + r.status };
    try { const r2 = await fetch("/status-vizitatori", { headers: { Authorization: "Bearer " + (session && session.access_token) } }); S._av = r2.ok ? await r2.json() : { err: "Eroare " + r2.status }; } catch (e) { S._av = { err: "Fără conexiune" }; }
  } catch (e) { S._ap = { err: "Fără conexiune" }; }
  S._apT = Date.now(); S._apBusy = false;
  if (S.tab === "resurse" && !S.resurseOpenCat && !S.dv) render();
}
function admProj() {
  if (!isAdmin()) return "";
  if (!S._apBusy && (!S._ap || Date.now() - (S._apT || 0) > 120000)) setTimeout(admProjLoad, 0);
  const d = S._ap, bar = (a, t) => { const c = t > 0 ? Math.floor(100 * a / t) : 0; return `<div style="height:6px;border-radius:3px;background:rgba(128,128,128,.22);overflow:hidden;margin:4px 0 8px"><div style="height:100%;width:${Math.max(c, 1)}%;background:#8B0000"></div></div>`; };
  const line = (n, o) => `<div style="font-size:13px"><b>${esc(n)}</b> · ${o.ro.toLocaleString("ro-RO")} / ${o.tot.toLocaleString("ro-RO")} (${o.tot > 0 ? Math.floor(100 * o.ro / o.tot) : 0}%)</div>${bar(o.ro, o.tot)}`;
  let inner;
  if (!d) inner = `<div style="font-size:13px;color:#5A6576">Se încarcă starea…</div>`;
  else if (d.err) inner = `<div style="font-size:13px;color:#8B0000">${esc(d.err)}</div>`;
  else {
    const eng = (d.motoare || []).map(e => {
      const ok = e.ok_la ? new Date(e.ok_la).getTime() : 0, er = e.eroare_la ? new Date(e.eroare_la).getTime() : 0;
      let st, col;
      if (!e.on) { st = "neactivat"; col = "#8a8f98"; }
      else if (!ok && !er) { st = "încă neîncercat"; col = "#8a8f98"; }
      else if (er > ok && Date.now() - er < 3600000) { st = "OPRIT · " + (e.eroare || "eroare"); col = "#b3261e"; }
      else if (ok && Date.now() - ok < 6 * 3600000) { st = "merge"; col = "#2e7d32"; }
      else { st = "fără activitate recentă"; col = "#8a8f98"; }
      return `<div style="font-size:13px;display:flex;gap:6px;align-items:baseline"><span style="width:8px;height:8px;border-radius:50%;background:${col};flex-shrink:0;position:relative;top:-1px"></span><span style="flex:1"><b>${esc(e.n)}</b> · ${esc(st)}${e.on ? `<br><span style="color:#5A6576">azi ${e.ok_azi || 0} reușite, ${e.err_azi || 0} erori${ok ? " · ultima reușită " + esc(rel(e.ok_la)) : ""}</span>${e.err_azi > 0 && e.eroare ? `<br><span style="color:#b3261e;font-size:12px">ultima eroare (${esc(rel(e.eroare_la))}): ${esc(String(e.eroare).slice(0, 110))}</span>` : ""}` : ""}</span></div>`;
    }).join("");
    const LB = { home: "Acasă", readings: "Lecturi", saints: "Sfinți", liturgy: "Liturghii", community: "Comunitate", wall: "Zidul comunității", messages: "Mesaje", resurse: "Resurse", rugaciuni: "Rugăciuni", account: "Cont", events: "Evenimente", anunturi: "Anunțuri", members: "Membri", calls: "Apeluri" }, lb = s => String(s || "").split(" · ").map(x => LB[x] || x).join(" › ");
    const v = S._av, lst = o => (o || []).map(x => `<div style="margin-left:8px">• ${esc(lb(x[0]))} — <b>${x[1]}</b></div>`).join("") || `<div style="margin-left:8px">—</div>`;
    const hh = t => { try { return new Date(t).toLocaleTimeString("ro-RO", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Bucharest" }); } catch (e) { return ""; } };
    const dz = t => { try { return new Date(t).toLocaleDateString("ro-RO", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Bucharest" }); } catch (e) { return ""; } };
    let recHtml = "", lastD = ""; (v && v.recente || []).forEach(r => { const d = dz(r.t); if (d !== lastD) { lastD = d; recHtml += `<div style="font-weight:700;margin:8px 0 2px;text-transform:capitalize">${esc(d)}</div>`; } recHtml += `<div style="margin-left:6px">• ${esc(hh(r.t))} · ${esc(r.n)} → ${esc(lb(r.e))}</div>`; });
    if (!recHtml) recHtml = "—";
    const visHtml = !v ? "" : v.err ? `<div style="font-size:13px;color:#8B0000;margin-top:8px">Vizitatori: ${esc(v.err)}</div>` :
      `<div style="font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#5A6576;margin:14px 0 6px">Vizitatori</div>
      <div style="font-size:13px;line-height:1.5"><b>Acum în aplicație (ultimele 2 minute):</b> ${v.online} ${v.online === 1 ? "persoană" : "persoane"}${(v.onlineConturi || []).length ? `<div style="margin-left:8px">• Cu cont: ${esc(v.onlineConturi.join(", "))}</div>` : ""}${v.onlineAnonimi ? `<div style="margin-left:8px">• Fără cont: ${v.onlineAnonimi}</div>` : ""}</div>
      <div style="font-size:13px;line-height:1.5;margin-top:6px"><b>Ce ecran au deschis acum:</b>${lst(v.onlineEcrane)}</div>
      <div style="font-size:13px;line-height:1.5;margin-top:6px"><b>Azi:</b> ${v.azi} ${v.azi === 1 ? "dispozitiv" : "dispozitive"} diferite au intrat, în total ${v.vizAzi || 0} deschideri de ecrane</div>
      <div style="font-size:13px;line-height:1.5;margin-top:6px"><b>Pe zile (dispozitive diferite):</b>${(v.zile || []).map(z => `<div style="margin-left:8px">• ${esc(z[0].slice(8) + "." + z[0].slice(5, 7))} — <b>${z[1]}</b></div>`).join("") || lst([])}</div>
      <div style="font-size:13px;line-height:1.5;margin-top:6px"><b>Ecrane vizitate azi:</b>${lst(v.topAzi)}</div>
      <div style="font-size:13px;line-height:1.5;margin-top:6px"><b>Ecrane vizitate în ultimele 7 zile:</b>${lst(v.top7)}</div>
      <div style="font-size:13px;line-height:1.5;margin-top:6px"><b>Cine a intrat în ultimele 3 zile</b> <span style="color:#5A6576">(derulează în căsuță)</span>:<div style="max-height:360px;overflow-y:auto;-webkit-overflow-scrolling:touch;border:1px solid rgba(128,128,128,.3);border-radius:10px;padding:6px 10px;margin-top:4px">${recHtml}</div></div>
      <div style="font-size:12px;color:#5A6576;margin-top:6px">Un „dispozitiv" = un telefon sau un browser; o persoană poate avea mai multe. „Deschideri" = de câte ori s-a schimbat ecranul.</div>`;
    inner = `<div style="font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#5A6576;margin:2px 0 6px">Traducere</div>
      ${line("Catena Aurea", d.catena)}${line("Catehismul Roman", d.catehism)}${line("Summa Theologica", d.summa)}
      <div style="font-size:13px"><b>Sfinții Părinți la Biblie</b> · ${d.parinti.fisiere_ok.toLocaleString("ro-RO")} fișiere importate, ${d.parinti.fisiere_nou.toLocaleString("ro-RO")} în așteptare · ${d.parinti.tot.toLocaleString("ro-RO")} comentarii (${d.parinti.ro.toLocaleString("ro-RO")} traduse la cerere)</div>
      <div style="font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#5A6576;margin:12px 0 6px">Motoare de traducere</div>
      <div style="display:flex;flex-direction:column;gap:6px">${eng}</div>
      ${d.db ? `<div style="font-size:13px;margin-top:10px"><b>Spațiu bază de date</b> · ${Math.round(d.db / 1048576)} MB din 500 MB ${bar(d.db, 500 * 1048576)}</div>` : ""}
      ${visHtml}<div style="font-size:12px;color:#5A6576;margin-top:10px">Actualizat ${esc(rel(d.ora))} · vizibil doar pentru tine</div>`;
  }
  return `<div class="card" style="padding:14px 16px"><div style="display:flex;align-items:center;gap:8px;margin-bottom:8px"><b style="flex:1;font-size:15px">🚧 Proiect în desfășurare</b><button type="button" class="btn ghost small" data-act="ap-refresh">Reîmprospătează</button></div>${inner}</div>`;
}
function resurseTab() {
  if (S.dv) return driveBrowser();
  const showAdd = canEditResurse();
  const items = S.resurseItems || [];
  const predici = items.filter(i => i.categorie === "predici");
  const cateheze = items.filter(i => i.categorie === "cateheze");
  const altele = items.filter(i => i.categorie === "altele");
  const familie = items.filter(i => i.categorie === "familie");

  // Categoria deschisă (folder activ): null = pagina principală, altfel "predici"|"cateheze"|"altele"
  const openCat = S.resurseOpenCat || null;

  function audioCard(item) {
    const autor = item.autor_name || "Necunoscut";
    const isOwner = S.uid && item.autor_id === S.uid;
    const canDel = canEditResurse() || isOwner;
    const isPlaying = S.resursePlay === item.id;
    const name = String(item.titlu || "").trim();
    const canEdit = isAdmin() || (canEditResurse() && isOwner);
    if (S.resurseEdit === item.id && canEdit) return `<div class="card stack" style="padding:14px 16px">
      <b style="font-size:14px">Editează resursa</b>
      <label class="f">Titlu (opțional)<input type="text" id="re-titlu" data-keep maxlength="200" value="${esc(item.titlu || "")}" placeholder="Scrie titlul…"></label>
      <label class="f">Descriere (opțional)<input type="text" id="re-desc" data-keep maxlength="400" value="${esc(item.descriere || "")}" placeholder="Scurtă descriere"></label>
      <label class="f">Link audio (Archive.org sau Google Drive)<input type="url" id="re-audio" data-keep value="${esc(item.url_audio || "")}" placeholder="https://…"></label>
      <label class="f">Sau alt link extern (YouTube, site etc.)<input type="url" id="re-link" data-keep value="${esc(item.url_link || "")}" placeholder="https://…"></label>
      <label class="f">Data (opțional)<input type="text" id="re-data" data-keep maxlength="40" value="${esc(item.data_predica || "")}" placeholder="ex: 27 apr 2025"></label>
      <div class="row"><button class="btn primary small" data-act="resursa-edit-save" data-id="${esc(item.id)}">Salvează</button><button class="btn small" data-act="resursa-edit-cancel">Anulează</button></div>
      ${S.resurseErr ? `<p style="color:#c00;font-size:13px;margin:0">${esc(S.resurseErr)}</p>` : ""}
    </div>`;

    let audioHtml = "";
    if (item.url_audio) {
      const archiveMatch = item.url_audio.match(/^https:\/\/(?:www\.)?archive\.org\/(?:details|download|embed)\/([A-Za-z0-9._-]+)/);
      const archiveId = archiveMatch ? archiveMatch[1] : null;
      const driveMatch = item.url_audio.match(/^https:\/\/drive\.google\.com\/(?:file\/d\/|open\?id=)([A-Za-z0-9_-]+)/);
      const driveId = driveMatch ? driveMatch[1] : null;
      if (archiveId) {
        const embedUrl = `https://archive.org/embed/${encodeURIComponent(archiveId)}`;
        audioHtml = isPlaying
          ? `<div style="display:flex;flex-direction:column;gap:10px">
               <iframe src="${esc(embedUrl)}" sandbox="allow-scripts allow-same-origin allow-popups" referrerpolicy="no-referrer" width="100%" height="90" frameborder="0" allowfullscreen style="border-radius:10px;margin-top:2px;display:block"></iframe>
               <div style="background:rgba(139,0,0,.06);border-radius:10px;padding:10px 12px;font-size:12px;color:#5A6576;line-height:1.5;display:flex;align-items:flex-start;gap:8px">
                 <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8B0000" stroke-width="2" style="flex-shrink:0;margin-top:1px"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                 <span>Pentru a asculta cu ecranul închis sau în alte aplicații, nu închide browserul — lasă-l deschis în fundal și apasă butonul de blocare.</span>
               </div>
               <button class="btn ghost small" data-act="resursa-play" data-id="${esc(item.id)}" style="font-size:13px;align-self:flex-start">✕ Ascunde player</button>
             </div>`
          : `<button class="btn primary" data-act="resursa-play" data-id="${esc(item.id)}" style="gap:8px;display:flex;align-items:center;justify-content:center;padding:13px 20px;font-size:15px;border-radius:12px">
               <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>Ascultă predica
             </button>`;
      } else if (isPodFeed(item.url_audio)) {
        const pe = (S.podEps || {})[item.url_audio];
        audioHtml = isPlaying
          ? `<div style="display:flex;flex-direction:column;gap:10px">${!pe ? `<span style="font-size:13px;color:#5A6576">Se încarcă episoadele…</span>` : pe.err ? `<span style="font-size:13px;color:#8B0000">${esc(pe.err)}</span>` :
              pe.items.slice(0, S.podMax || 8).map(ep => `<div style="border-top:1px solid rgba(128,128,128,.25);padding-top:8px"><div style="font-size:14px;font-weight:600;line-height:1.3">${esc(ep.t)}</div><div style="font-size:12px;color:#5A6576;margin-bottom:4px">${esc(ep.d.replace(/ \d\d:\d\d:\d\d.*$/, ""))}${ep.u ? " · " + esc(ep.u) : ""}</div><audio controls preload="none" src="${esc(ep.a)}" style="width:100%"></audio></div>`).join("") + (pe.items.length > (S.podMax || 8) ? `<button class="btn ghost small" data-act="pod-more" style="align-self:flex-start">Mai multe episoade</button>` : "")}
               <button class="btn ghost small" data-act="resursa-play" data-id="${esc(item.id)}" style="font-size:13px;align-self:flex-start">✕ Închide</button></div>`
          : `<button class="btn primary" data-act="resursa-play" data-id="${esc(item.id)}" style="gap:8px;display:flex;align-items:center;justify-content:center;padding:13px 20px;font-size:15px;border-radius:12px"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>Ascultă episoadele</button>`;
      } else if (driveId) {
        // Google Drive — deschide extern prin Capacitor Browser sau window.open
        const drivePlayerUrl = `https://drive.google.com/file/d/${driveId}/view`;
        audioHtml = `<button class="btn primary" data-act="open-drive" data-url="${esc(drivePlayerUrl)}"
          style="gap:8px;display:flex;align-items:center;justify-content:center;padding:13px 20px;font-size:15px;border-radius:12px">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>Ascultă predica
        </button>`;
      } else {
        // fallback: link extern direct (safeUrl verifică că e http/https)
        const safeAudio = safeUrl(item.url_audio);
        audioHtml = safeAudio ? `<a href="${esc(safeAudio)}" target="_blank" rel="noopener" class="btn ghost small" style="align-self:flex-start">▶ Ascultă</a>` : "";
      }
    }

    if (!audioHtml && item.url_link) { const em = socialEmbed(item.url_link); if (em && em.kind === "yt") audioHtml = isPlaying
      ? `<div style="display:flex;flex-direction:column;gap:8px"><iframe src="${esc(em.src)}" title="Video" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" style="width:100%;aspect-ratio:16/9;border:0;border-radius:12px;background:#000"></iframe><button class="btn ghost small" data-act="resursa-play" data-id="${esc(item.id)}" style="font-size:13px;align-self:flex-start">✕ Închide video</button></div>`
      : `<button class="btn primary" data-act="resursa-play" data-id="${esc(item.id)}" style="gap:8px;display:flex;align-items:center;justify-content:center;padding:13px 20px;font-size:15px;border-radius:12px"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>Redă videoul aici</button>`; }
    return `<div class="card${S.flashPost === item.id ? " flash" : ""}" id="res-${esc(item.id)}" style="padding:12px 14px;display:flex;flex-direction:column;gap:10px">
      <div style="display:flex;align-items:flex-start;gap:10px">
        <span style="width:36px;height:36px;border-radius:10px;background:rgba(139,0,0,.12);display:flex;align-items:center;justify-content:center;flex-shrink:0;margin-top:2px">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8B0000" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M19.07 4.93a10 10 0 010 14.14"/><path d="M15.54 8.46a5 5 0 010 7.07"/></svg>
        </span>
        <span style="flex:1;min-width:0">
          <span style="display:block;font-size:15px;font-weight:${name ? 700 : 400};${name ? "" : "font-style:italic;"}color:${name ? "var(--fg)" : "#5A6576"};line-height:1.3">${name ? esc(name) : (canEdit ? "Fără titlu · apasă ✎ ca să adaugi unul" : "Fără titlu")}</span>
          <span style="display:block;font-size:12px;color:#5A6576;margin-top:2px">${esc(autor)}${item.data_predica ? " · " + esc(item.data_predica) : ""}</span>
        </span>
        <button class="iconbtn share-btn" data-act="share-resursa" data-id="${esc(item.id)}" aria-label="Distribuie resursa" title="Distribuie" style="flex-shrink:0"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4"/></svg></button>
        ${canEdit ? `<button class="btn ghost small" data-act="resursa-edit" data-id="${esc(item.id)}" style="flex-shrink:0;padding:2px 8px;font-size:14px" title="Editează" aria-label="Editează">✎</button>` : ""}
        ${canDel ? `<button class="btn ghost small" data-act="resursa-del" data-id="${esc(item.id)}" style="flex-shrink:0;padding:2px 8px;font-size:12px" title="Șterge resursa">✕</button>` : ""}
      </div>
      ${item.descriere ? `<p style="margin:0;font-size:13px;color:#5A6576">${esc(item.descriere)}</p>` : ""}
      ${audioHtml}
      ${safeUrl(item.url_link)
        ? `<a href="${esc(safeUrl(item.url_link))}" target="_blank" rel="noopener" class="btn ghost small" style="align-self:flex-start;font-size:13px">🔗 Deschide linkul</a>`
        : ""}
      ${canDel && S.confirm === "rd:" + item.id
        ? `<div class="confirm">Ștergi definitiv ${name ? `„${esc(name)}"` : "această resursă"}? Nu se poate recupera.<span class="grow"></span><button class="btn danger small" data-act="resursa-del-yes" data-id="${esc(item.id)}">Da, șterge</button><button class="btn small" data-act="cancel">Nu</button></div>`
        : ""}
    </div>`;
  }

  // Pagina principală: 3 rânduri-folder clicabile
  function folderRow(key, label, icon, count) {
    return `<button data-act="resursa-open" data-k="${key}" style="all:unset;width:100%;box-sizing:border-box;cursor:pointer">
      <div class="card" style="padding:14px 16px;display:flex;align-items:center;gap:12px">
        <span style="width:40px;height:40px;border-radius:12px;background:rgba(139,0,0,.1);display:flex;align-items:center;justify-content:center;flex-shrink:0">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#8B0000" stroke-width="1.8">${icon}</svg>
        </span>
        <span style="flex:1;font-size:16px;font-weight:700;color:var(--fg)">${esc(label)}</span>
        <span style="font-size:13px;color:#5A6576;margin-right:4px">${count > 0 ? count : ""}</span>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#5A6576" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
      </div>
    </button>`;
  }

  // Rând-folder care deschide direct un folder Google Drive
  function linkRow(label, icon, url) {
    const u = safeUrl(url); if (!u) return "";
    return `<a href="${esc(u)}" target="_blank" rel="noopener" style="all:unset;display:block;width:100%;box-sizing:border-box;cursor:pointer">
      <div class="card" style="padding:14px 16px;display:flex;align-items:center;gap:12px">
        <span style="width:40px;height:40px;border-radius:12px;background:rgba(139,0,0,.1);display:flex;align-items:center;justify-content:center;flex-shrink:0">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#8B0000" stroke-width="1.8">${icon}</svg>
        </span>
        <span style="flex:1;font-size:16px;font-weight:700;color:var(--fg)">${esc(label)}</span>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#5A6576" stroke-width="2" aria-hidden="true"><path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
      </div>
    </a>`;
  }

  // Pagina categoriei deschise
  function categoryPage(key, label, icon, list) {
    const addForm = S.resurseAddCat === key ? `<div class="card stack" style="padding:14px 16px;margin-bottom:4px">
      <b style="font-size:14px">Adaugă în ${esc(label)}</b>
      <label class="f">Titlu (opțional, îl poți adăuga și mai târziu)<input type="text" id="ra-titlu" data-keep placeholder="ex: Predică la Duminica Tomii" maxlength="200"></label>
      <label class="f">Descriere (opțional)<input type="text" id="ra-desc" data-keep placeholder="Scurtă descriere" maxlength="400"></label>
      <label class="f">Link audio (Archive.org sau Google Drive)<input type="url" id="ra-audio" data-keep placeholder="ex: https://drive.google.com/file/d/… sau https://archive.org/details/…"></label>
      <label class="f">Sau alt link extern (YouTube, site etc.)<input type="url" id="ra-link" data-keep placeholder="https://…"></label>
      <label class="f">Data (opțional)<input type="text" id="ra-data" data-keep placeholder="ex: 27 apr 2025" maxlength="40"></label>
      <div class="row"><button class="btn primary small" data-act="resursa-save">Salvează</button><button class="btn small" data-act="resursa-cancel">Anulează</button></div>
      ${S.resurseErr ? `<p style="color:#c00;font-size:13px;margin:0">${esc(S.resurseErr)}</p>` : ""}
    </div>` : "";

    return `<div style="display:flex;flex-direction:column;gap:0">
      <!-- Header categorie cu buton Înapoi -->
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:14px">
        <button data-act="resursa-back" style="all:unset;cursor:pointer;display:flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:50%;background:rgba(139,0,0,.08)">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8B0000" stroke-width="2"><polyline points="15 18 9 12 15 6"/></svg>
        </button>
        <span style="display:flex;align-items:center;gap:8px;flex:1">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8B0000" stroke-width="1.8">${icon}</svg>
          <span style="font-size:18px;font-weight:700;color:var(--fg)">${esc(label)}</span>
        </span>
        ${showAdd && key !== "filme" && key !== "carti-audio" && S.resurseAddCat !== key ? `<button class="btn small" data-act="resursa-add" data-k="${key}" style="flex-shrink:0">+ Adaugă</button>` : ""}
      </div>
      ${addForm}
      ${key === "cateheze" && S.resurseAddCat !== key && (((window.IMPREUNA_CONFIG || {}).catehezeChannels || []).length) ? `<button type="button" data-cat-open="1" style="all:unset;width:100%;box-sizing:border-box;cursor:pointer;display:block;margin-bottom:10px"><div class="card" style="padding:14px 16px;display:flex;align-items:center;gap:12px"><span style="width:40px;height:40px;border-radius:12px;background:rgba(139,0,0,.1);display:flex;align-items:center;justify-content:center;flex-shrink:0"><svg width="20" height="20" viewBox="0 0 24 24" fill="#8B0000"><polygon points="6 3 20 12 6 21 6 3"/></svg></span><span style="flex:1"><span style="display:block;font-size:16px;font-weight:700;color:var(--fg)">Ascultă cateheze non-stop</span><span style="display:block;font-size:12px;color:#5A6576;margin-top:2px">Greco-catolice și romano-catolice, una după alta, și când mergi în alte secțiuni</span></span><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#5A6576" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg></div></button>` : ""}
      
      ${key === "predici" && S.resurseAddCat !== key ? `<button type="button" data-radio-open="1" style="all:unset;width:100%;box-sizing:border-box;cursor:pointer;display:block;margin-bottom:10px"><div class="card" style="padding:14px 16px;display:flex;align-items:center;gap:12px"><span style="width:40px;height:40px;border-radius:12px;background:rgba(139,0,0,.1);display:flex;align-items:center;justify-content:center;flex-shrink:0"><svg width="20" height="20" viewBox="0 0 24 24" fill="#8B0000"><polygon points="6 3 20 12 6 21 6 3"/></svg></span><span style="flex:1"><span style="display:block;font-size:16px;font-weight:700;color:var(--fg)">Ascultă predici non-stop</span><span style="display:block;font-size:12px;color:#5A6576;margin-top:2px">Se continuă singur, și când mergi în alte secțiuni</span></span><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#5A6576" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg></div></button>` : ""}
      ${key === "familie" && S.resurseAddCat !== key && window.NikaFamilie ? window.NikaFamilie.html() : ""}
      ${key === "filme" && window.NikaFamilie ? window.NikaFamilie.filmeHtml() : ""}
      ${key === "carti-audio" && window.NikaFamilie ? window.NikaFamilie.cartiHtml() : ""}
      ${key === "familie" && list.length && window.NikaFamilie ? `<h3 class="fam-h">Adăugate de comunitate</h3>` : ""}
      ${list.length
        ? `<div style="display:flex;flex-direction:column;gap:10px">${list.map(audioCard).join("")}</div>`
        : ((key === "familie" || key === "filme" || key === "carti-audio") && window.NikaFamilie ? "" : `<p class="muted" style="text-align:center;padding:32px 0">Nicio resursă adăugată încă.</p>`)}
    </div>`;
  }

  const ICONS = {
    predici: '<path d="M12 2a10 10 0 1 0 0 20A10 10 0 0 0 12 2z"/><path d="M12 8v4l3 3"/>',
    cateheze: '<path d="M4 19.5A2.5 2.5 0 016.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z"/><path d="M12 6.5v6M9.5 9h5"/>',
    altele: '<path d="M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z"/>',
    "carti-audio": '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><path d="M4 14h3v6H4zM17 14h3v6h-3z"/><path d="M10 9h4M10 12h4"/>',
    filme: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/>',
    familie: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M12 20v-5M10 13a2 2 0 104 0 2 2 0 00-4 0z"/>',
    audio: '<path d="M4 15v-3a8 8 0 0116 0v3"/><rect x="3" y="14" width="4" height="6" rx="1"/><rect x="17" y="14" width="4" height="6" rx="1"/>',
    carti: '<path d="M4 19.5A2.5 2.5 0 016.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z"/>'
  };

  const teoRows = `
      <div style="margin:10px 2px 0;font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#5A6576">Cărți și biblioteci</div>
      <button type="button" data-pat-open="1" style="all:unset;width:100%;box-sizing:border-box;cursor:pointer;display:block;margin-bottom:10px"><div class="card" style="padding:14px 16px;display:flex;align-items:center;gap:12px"><span style="width:40px;height:40px;border-radius:12px;background:rgba(139,0,0,.1);display:flex;align-items:center;justify-content:center;flex-shrink:0"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#8B0000" stroke-width="1.8"><path d="M4 19.5A2.5 2.5 0 016.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z"/></svg></span><span style="flex:1"><span style="display:block;font-size:16px;font-weight:700;color:var(--fg)">Biblioteca tradusă</span><span style="display:block;font-size:12px;color:#5A6576;margin-top:2px">Catena Aurea, Catehismul Roman, Summa Theologica · domeniu public · proiect în construcție</span></span><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#5A6576" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg></div></button>
      ${dvRootId("carti") ? folderRow("drive:carti", "Cărțile mele (Drive)", ICONS.carti, 0) : ""}
      <div style="margin:10px 2px 0;font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#5A6576">Predici, cateheze și audio</div>
      ${folderRow("predici", "Predici", ICONS.predici, predici.length)}
      ${folderRow("cateheze", "Cateheze", ICONS.cateheze, cateheze.length)}
      ${dvRootId("audio") ? folderRow("drive:audio", "Audio", ICONS.audio, 0) : ""}
  `;
  let body;
  if (openCat === "teologie") {
    body = `<div style="display:flex;flex-direction:column;gap:10px"><div style="display:flex;align-items:center;gap:10px;margin-bottom:4px"><button data-act="resursa-back" style="all:unset;cursor:pointer;display:flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:50%;background:rgba(139,0,0,.08)"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8B0000" stroke-width="2"><polyline points="15 18 9 12 15 6"/></svg></button><span style="display:flex;align-items:center;gap:8px;flex:1"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8B0000" stroke-width="1.8">${ICONS.carti}</svg><span style="font-size:18px;font-weight:700;color:var(--fg)">Teologie</span></span></div>${teoRows}</div>`;
  } else if (openCat === "predici") {
    body = categoryPage("predici", "Predici", ICONS.predici, predici);
  } else if (openCat === "cateheze") {
    body = categoryPage("cateheze", "Cateheze", ICONS.cateheze, cateheze);
  } else if (openCat === "familie") {
    body = categoryPage("familie", "Viața de familie", ICONS.familie, familie);
  } else if (openCat === "carti-audio") {
    body = categoryPage("carti-audio", "Cărți audio", ICONS["carti-audio"], []);
  } else if (openCat === "filme") {
    body = categoryPage("filme", "Filme", ICONS.filme, []);
  } else {
    body = `<div style="display:flex;flex-direction:column;gap:10px">
      ${admProj()}
      ${folderRow("teologie", "Teologie", ICONS.carti, predici.length + cateheze.length)}
      <div style="margin:10px 2px 0;font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#5A6576">Viața de familie</div>
      ${folderRow("familie", "Viața de familie", ICONS.familie, familie.length + (window.NikaFamilie ? window.NikaFamilie.count : 0))}
      ${window.NikaFamilie && window.NikaFamilie.filmCount ? folderRow("filme", "Filme", ICONS.filme, window.NikaFamilie.filmCount) : ""}
      ${window.NikaFamilie && window.NikaFamilie.cartiHtml ? folderRow("carti-audio", "Cărți audio", ICONS["carti-audio"], 0) : ""}
      <button type="button" data-act="embed" data-k="ghid" style="all:unset;width:100%;box-sizing:border-box;cursor:pointer;display:block;margin-bottom:10px"><div class="card" style="padding:14px 16px;display:flex;align-items:center;gap:12px"><span style="width:40px;height:40px;border-radius:12px;background:rgba(139,0,0,.1);display:flex;align-items:center;justify-content:center;flex-shrink:0"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#8B0000" stroke-width="1.8" aria-hidden="true"><path d="M3 20L12 4l9 16z"/><path d="M12 4v16M8.5 20L12 13l3.5 7"/></svg></span><span style="flex:1;min-width:0"><span style="display:block;font-size:16px;font-weight:700;color:var(--fg)">Ce este un supraviețuitor?</span><span style="display:block;font-size:13px;color:#5A6576">PreperGuide: ghid de pregătire și supraviețuire</span></span><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#5A6576" stroke-width="2" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg></div></button>
    </div>`;
  }

  return `<section class="stack" style="padding:16px 16px 80px">
    <h2 style="margin:0 0 14px;font-size:18px;font-weight:700;color:var(--fg)">Resurse</h2>
    ${body}
  </section>`;
}
function statusCard() {
  if (!S.me) return "";
  if (S.me.status === "pending") return `<div class="card stack"><h2>Lăudat să fie Isus Cristos, ${esc(S.me.name || "")}!</h2><p class="muted" style="margin:0">Contul tău așteaptă aprobarea administratorului. Dacă încă nu ți-ai confirmat adresa de e-mail, deschide mai întâi linkul primit pe e-mail. Imediat ce ești aprobat, vei putea folosi comunitatea: redeschide aplicația sau intră din nou în cont.</p></div>`;
  if (S.me.status === "blocked") return `<div class="card stack"><h2>Cont suspendat</h2><p class="muted" style="margin:0">Contul tău nu mai are acces la postările comunității. Dacă crezi că e o greșeală, vorbește cu administratorul.</p></div>`;
  return "";
}

/* ---------------- ACASA ---------------- */
// Aplicații incluse: se deschid pe tot ecranul, în interiorul NIKA.
const EMBEDS = {
  game: { title: "Cunoaște-ți credința", sub: "Joc de catehism", url: "https://www.cunoasteticredinta.ro", external: true },
  lumina: { title: "Privește Lumina", sub: "Joc biblic · 50 de nivele", url: "/joc/", external: false },
  lumea: { title: "Lumea Credinței", sub: "Joc 3D de construit cu credință", url: "/lumea/", external: false },
  calea: { title: "Pe calea Sfințeniei", sub: "Joc de creștere duhovnicească", url: "https://copilot-teologic.pages.dev", external: true },
  ghid: { title: "Ghid de supraviețuire", sub: "PreperGuide", url: "https://www.preperguide.com/ro/what-is-a-survivalist/", external: true, frameCheck: true },
  sfant: { title: "Cum să devii sfânt", sub: "Ghid zilnic de creștere duhovnicească", url: "/sfant/", external: false, share: "Cum să devii sfânt: o lectură pe zi din Oficiul lecturilor, întrebări seara, un pas practic și reamintirea spovezii." }
};
// Biblia: Bible.com (YouVersion), Versiunea Biblia Romano-Catolică 2020, Evanghelia după Ioan, cap. 1.
// Pe telefon, linkul se deschide direct în aplicația Bible dacă e instalată.
const BIBLE_URL = "https://www.bible.com/bible/1467/JHN.1.VBRC2020";
const ICON_BIBLE = '<path d="M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M4 18a2 2 0 0 1 2-2h13"/><path d="M12 6.5v6M9.5 9h5"/>';
const ICON_PUZZLE = '<path d="M4 7h3a1 1 0 0 0 1-1V5a2 2 0 0 1 4 0v1a1 1 0 0 0 1 1h3a1 1 0 0 1 1 1v3a1 1 0 0 0 1 1h1a2 2 0 0 1 0 4h-1a1 1 0 0 0-1 1v3a1 1 0 0 1-1 1h-3a1 1 0 0 1-1-1v-1a2 2 0 0 0-4 0v1a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h1a2 2 0 0 0 0-4H5a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1"/>';
// Jocul se deschide direct cu contul tău NIKA: funcția „game-sso" dă un bilet de unică folosință,
// pe care jocul îl schimbă într-o sesiune proprie (parola și sesiunea NIKA nu pleacă din aplicație).
// Dacă funcția nu răspunde, jocul se deschide oricum (acolo te poți conecta cu e-mailul și parola).
const SSO_FN = (window.IMPREUNA_CONFIG && window.IMPREUNA_CONFIG.ssoFn) || "game-sso";
async function embedStart(k) {
  const e = EMBEDS[k]; if (!e) return;
  let src = e.url;
  if (e.frameCheck) {
    // Site extern: îl afișăm în NIKA doar dacă permite asta; altfel se deschide normal, într-o filă nouă.
    let ok = null;
    try { const r = await Promise.race([fetch("/frame-ok?u=" + encodeURIComponent(e.url)), new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 5000))]); const d = await r.json(); if (d && typeof d.ok === "boolean") ok = d.ok; } catch (err) { }
    if (ok === false) {
      S.embed = null; S.embedSrc = null; render();
      try { const w = window.open(e.url, "_blank", "noopener"); if (!w) location.href = e.url; } catch (err) { location.href = e.url; }
      return;
    }
  }
  if (k === "game" && !S.uid) src = e.url + "#guest=1";   // vizitator: 3 niveluri libere, apoi jocul cere cont NIKA
  if (k === "game" && sb && S.uid) {
    try {
      const r = await Promise.race([sb.functions.invoke(SSO_FN, { body: {} }), new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 6000))]);
      const d = r && r.data;
      if (!r.error && d && typeof d.token_hash === "string" && /^[A-Za-z0-9_-]{8,200}$/.test(d.token_hash)) src = e.url + "#sso=" + encodeURIComponent(d.token_hash) + "&u=" + encodeURIComponent(S.uid);
    } catch (err) { }
  }
  if (S.embed === k) { S.embedSrc = src; render(); }
}
function gamesView() {
  // Trei butoane 3D, compacte, ca toate jocurile să se vadă pe un singur ecran.
  const ART = {
    quiz: '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="10" y="8" width="38" height="48" rx="5" fill="#fff" opacity=".95"/><rect x="16" y="8" width="4" height="48" fill="#cfd8e6"/><path d="M33 17v12M27 23h12" stroke="#B8860B" stroke-width="4" stroke-linecap="round"/><circle cx="48" cy="46" r="13" fill="#FFC83D" stroke="#fff" stroke-width="3"/><text x="48" y="52" font-size="17" font-weight="800" text-anchor="middle" fill="#7a4b00" font-family="system-ui,sans-serif">?</text></svg>',
    lumina: '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="24" r="20" fill="#FFE27A" opacity=".35"/><circle cx="32" cy="24" r="12" fill="#FFE27A" opacity=".5"/><path d="M32 8c5 6 6 11 0 17-6-6-5-11 0-17z" fill="#FFD23F"/><path d="M32 14c2 3 3 6 0 9-3-3-2-6 0-9z" fill="#fff"/><rect x="25" y="26" width="14" height="24" rx="3" fill="#fff"/><rect x="19" y="50" width="26" height="6" rx="3" fill="#fff" opacity=".9"/></svg>',
        sfant: '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="26" r="22" fill="#D8A850" opacity=".3"/><rect x="28" y="8" width="8" height="40" rx="2" fill="#D8A850"/><rect x="17" y="19" width="30" height="8" rx="2" fill="#D8A850"/><path d="M12 54h40" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg>',
    calea: '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="22" r="20" fill="#fff" opacity=".22"/><path d="M32 4v26M22 13h20" stroke="#FFE27A" stroke-width="5" stroke-linecap="round"/><path d="M25 58 29 34h6l4 24z" fill="#fff" opacity=".95"/><path d="M32 58V34" stroke="#7a5bb8" stroke-width="2" stroke-dasharray="4 3"/></svg>',
    lumea: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 6 54 18v24L32 54 10 42V18z" fill="#c9843f"/><path d="M32 30 10 18 32 6l22 12z" fill="#7ee08a"/><path d="M32 30v24L10 42V18z" fill="#a8672e"/><path d="M32 30v24l22-12V18z" fill="#8a5424"/><path d="M32 30 10 18M32 30l22-12M32 30v24" stroke="#00000033" stroke-width="1.5"/><path d="M32 2v10M27 6h10" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>'
  };
  const SHARE_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 10.6l6.8-4M8.6 13.4l6.8 4"/></svg>';
  const g = (act, k, cls, art, title, tag, cta) => `<div class="g-wrap"><button type="button" class="g3d ${cls}" data-act="${act}"${k ? ` data-k="${k}"` : ""}><span class="g-art">${ART[art]}</span><span class="g-main"><span class="g-name">${esc(title)}</span><span class="g-tag">${esc(tag)}</span></span><span class="g-play">${esc(cta || "Joacă")}</span></button><button type="button" class="g-share" data-act="game-share-k" data-k="${art}" aria-label="Distribuie ${esc(title)}">${SHARE_ICON}</button></div>`;
  return `<header class="top thread-top"><button class="iconbtn" data-act="games-close" aria-label="Înapoi"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
    <div class="ttl" style="flex:1;min-width:0"><div class="th-name">Jocuri</div><div class="today">Alege un joc</div></div></header>
    <section class="stack" style="padding:18px 16px 80px"><div class="tcards games">
      ${g("quiz-play", "", "g-quiz", "quiz", "Cunoaște-ți credința", "Catehism pe nivele. Urcă până la Doctor în teologie!")}
      ${g("embed", "lumina", "g-lumina", "lumina", "Privește Lumina", "Potrivește piesele și deblochează versete. 50 de nivele!")}
      ${g("embed", "lumea", "g-lumea", "lumea", "Lumea Credinței", "Construiește în 3D, în lumea ta, pe telefonul tău.")}
      ${g("embed", "calea", "g-calea", "calea", "Pe calea Sfințeniei", "Un drum de urcuș duhovnicesc, pas cu pas, spre desăvârșire.")}
    </div></section>`;
}
// Distribuie un joc: se deschide o fereastră cu previzualizare (imagine + titlu + descriere) și butoane pentru WhatsApp, Facebook, alte aplicații și copiere link.
// Linkul (/s/joc/<joc>) are propria previzualizare când e lipit în chat sau pe Facebook (vezi _worker.js) și duce direct în joc.
const GAME_PREVIEW = {
  quiz: ["Cunoaște-ți credința", "Catehism pe nivele. Urcă până la Doctor în teologie!"],
  lumina: ["Privește Lumina", "Potrivește piesele și deblochează versete. 50 de nivele!"],
  lumea: ["Lumea Credinței", "Construiește în 3D, în lumea ta, pe telefonul tău."],
  calea: ["Pe calea Sfințeniei", "Un drum de urcuș duhovnicesc, pas cu pas, spre desăvârșire."],
  sfant: ["Cum să devii sfânt", "O lectură pe zi din Oficiul lecturilor, întrebări, pas practic și reamintirea spovezii."]
};
function gameShareKey(k) { return k === "game" ? "quiz" : k; }
function gameShareUrl(k) { const app = siteLink(); return app ? app + "s/joc/" + gameShareKey(k) : ""; }
function shareEmbed(k) { const key = gameShareKey(k); if (!GAME_PREVIEW[key]) return; S.shareGame = key; render(); }
function gameShareSheet() {
  const k = S.shareGame, pv = GAME_PREVIEW[k]; if (!pv) return "";
  const url = gameShareUrl(k), app = siteLink();
  const img = app ? app + "joc/og-" + k + ".png" : "";
  return `<div class="modal-back gs-back" data-act="game-share-close"><div class="gs-sheet card" role="dialog" aria-label="Distribuie jocul" data-act="gs-noop">
    <div class="gs-head"><strong>Distribuie jocul</strong><button type="button" class="iconbtn" data-act="game-share-close" aria-label="Închide"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <div class="gs-prev">${img ? `<img src="${esc(img)}" alt="" loading="lazy">` : ""}<div class="gs-prev-t"><span class="gs-site">NIKA</span><b>${esc(pv[0])}</b><span>${esc(pv[1])}</span></div></div>
    <div class="gs-btns">
      <button type="button" class="gs-b gs-wa" data-act="game-share-wa">${ICON_WA}<span>WhatsApp</span></button>
      <button type="button" class="gs-b gs-fb" data-act="game-share-fb">${ICON_FB}<span>Facebook</span></button>
      <button type="button" class="gs-b gs-more" data-act="game-share-native">${ICON_SHARE_SM}<span>Altele</span></button>
      <button type="button" class="gs-b gs-copy" data-act="game-share-copy">${ICON_LINK}<span>Copiază linkul</span></button>
    </div></div></div>`;
}
const ICON_WA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" stroke="none" d="M12.04 2a9.9 9.9 0 0 0-8.5 14.9L2 22l5.25-1.38A9.9 9.9 0 1 0 12.04 2zm0 1.8a8.1 8.1 0 1 1-4.2 15.03l-.3-.18-3.1.82.83-3.03-.2-.31A8.1 8.1 0 0 1 12.04 3.8zM8.6 7.6c-.2 0-.5.07-.75.35-.26.28-1 .97-1 2.37s1.02 2.75 1.16 2.94c.14.2 2 3.2 4.95 4.36 2.45.96 2.95.77 3.48.72.53-.05 1.7-.7 1.94-1.37.24-.67.24-1.25.17-1.37-.07-.12-.26-.19-.55-.33-.28-.14-1.7-.84-1.96-.94-.26-.1-.45-.14-.64.14-.19.29-.74.94-.9 1.13-.17.2-.33.22-.62.07-.28-.14-1.2-.44-2.28-1.4-.84-.75-1.4-1.68-1.57-1.96-.16-.29-.02-.44.12-.58.13-.13.29-.33.43-.5.14-.17.19-.29.28-.48.1-.2.05-.36-.02-.5-.07-.15-.64-1.58-.9-2.16-.23-.5-.47-.5-.64-.51h-.55z"/></svg>';
const ICON_FB = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" stroke="none" d="M13.5 21v-7.6h2.6l.4-3h-3V8.5c0-.87.24-1.46 1.5-1.46h1.6V4.36A21 21 0 0 0 14.3 4.2c-2.3 0-3.9 1.4-3.9 4v2.2H7.8v3h2.6V21h3.1z"/></svg>';
const ICON_SHARE_SM = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 10.6l6.8-4M8.6 13.4l6.8 4"/></svg>';
const ICON_LINK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>';
async function gameShareDo(how) {
  const k = S.shareGame, pv = GAME_PREVIEW[k]; if (!pv) return;
  const url = gameShareUrl(k);
  const text = "Joacă „" + pv[0] + "” în aplicația NIKA.";
  const full = text + (url ? "\n" + url : "");
  const openUrl = u => { try { const w = window.open(u, "_blank", "noopener"); if (!w) location.href = u; } catch (e) { location.href = u; } };
  if (how === "wa") { openUrl("https://wa.me/?text=" + encodeURIComponent(full)); return; }
  if (how === "fb") {
    if (!url) { toast("Linkul nu e disponibil încă."); return; }
    openUrl("https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(url) + "&quote=" + encodeURIComponent(text)); return;
  }
  if (how === "native") {
    const CapShare = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Share;
    try {
      if (CapShare) { await CapShare.share({ title: pv[0], text, url: url || undefined, dialogTitle: "Distribuie" }); return; }
      if (navigator.share) { await navigator.share(url ? { title: pv[0], text, url } : { title: pv[0], text }); return; }
    } catch (err) { if (err && err.name === "AbortError") return; }
  }
  try { await navigator.clipboard.writeText(full); toast("Linkul a fost copiat. Lipește-l unde vrei."); }
  catch (err) { toast("Nu s-a putut copia pe acest dispozitiv."); }
}
function gameView() {
  const e = EMBEDS[S.embed];
  if (S.embed === "lumea") {
    return S.embedSrc ? `<iframe class="game-frame game-immersive" src="${esc(S.embedSrc)}" title="${esc(e.title)}" allow="fullscreen; web-share; accelerometer; gyroscope" sandbox="allow-scripts allow-same-origin allow-popups allow-forms allow-pointer-lock allow-orientation-lock allow-downloads" referrerpolicy="no-referrer"></iframe>` : `<div class="game-immersive" style="display:flex;align-items:center;justify-content:center;background:#0b1226;color:#fff">Se încarcă…</div>`;
  }
  return `<header class="top thread-top"><button class="iconbtn" data-act="game-close" aria-label="Înapoi"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
    <div class="ttl" style="flex:1;min-width:0"><div class="th-name">${esc(e.title)}</div><div class="today">${esc(e.sub)}</div></div>
    ${e.external || S.embed === "ghid" ? `<a class="btn small" href="${esc(e.url)}" target="_blank" rel="noopener">Deschide separat</a>` : ""}${S.embed === "ghid" ? "" : `<button type="button" class="btn small" data-act="game-share">Distribuie</button>`}</header>
    ${S.embedSrc ? `<iframe class="game-frame" src="${esc(S.embedSrc)}" title="${esc(e.title)}" allow="fullscreen; web-share" sandbox="allow-scripts allow-same-origin allow-popups allow-forms allow-pointer-lock allow-orientation-lock allow-downloads" referrerpolicy="no-referrer"></iframe>` : `<div class="note" style="margin:24px 16px">Se deschide jocul…</div>`}`;
}
// Vizitator fără cont: ziua de azi (lecturi, sfinți, Liturghii), căutarea de biserici și invitația de a intra în comunitate.
// Contact pe WhatsApp (în locul comunității din aplicație): linkurile se pun în config.js (whatsapp).
function waCard() {
  const w = CFG.whatsapp || {}, num = String(w.numar || "").replace(/\D/g, "");
  const b = (href, t) => `<a class="btn primary grow" href="${esc(href)}" target="_blank" rel="noopener">${t}</a>`;
  const list = [safeUrl(w.canal) && b(w.canal, "Canalul cu anunțuri"), safeUrl(w.grup) && b(w.grup, "Grupul comunității"), num && b("https://wa.me/" + num, "Scrie-ne un mesaj")].filter(Boolean);
  return `<section class="card stack"><h2>Comunitatea NIKA pe WhatsApp</h2>
    <p class="muted small" style="margin:0">Anunțurile, cererile de rugăciune și mesajele dintre membri sunt acum pe WhatsApp, nu în aplicație.</p>
    ${list.length ? `<div class="row" style="flex-wrap:wrap">${list.join("")}</div>` : `<p class="muted small" style="margin:0">Linkurile apar aici în curând.</p>`}</section>`;
}
function guestHome() {
  return installCard() + `<section class="card stack"><h2>Caută o biserică sau o Liturghie</h2>
    <p class="muted small" style="margin:0">Cea mai apropiată biserică greco-catolică sau romano-catolică, după locația ta, cartier, limbă sau oră. Funcționează și în afara Timișoarei.</p>
    <div class="row"><button class="btn primary grow" data-act="near-go">Lângă mine</button><button class="btn grow" data-act="tab" data-k="liturgy">Caută după nume sau zonă</button></div></section>
    ${waCard()}`;
}
function ritRow() {
  return `<div class="rit-row"><span class="muted small">Ritul:</span><div class="seg small-seg" role="group" aria-label="Ritul">${["gc", "rc"].map(r => `<button data-act="rit" data-k="${r}" aria-pressed="${S.rit === r}">${RITES[r]}</button>`).join("")}</div></div>`;
}
function guestCommunity() {
  return (READONLY() ? `<h3 style="margin:0 0 8px">Anunțuri</h3>` + anunturiTab() : "") + waCard() + infoFolder() + `<section class="card">${ritRow()}${langPicker()}</section>
    <section class="card"><details class="legal"><summary>Politica de confidențialitate</summary>${PRIVACY}</details></section>`;
}
// Programul liturgic pe scurt: mereu primul pe Acasă. Îl editează doar administratorul.
// În text, o adresă (sau butonul „Adaugă link") apare ca simplul cuvânt „link", clicabil.
function progRich(text) {
  const t = String(text == null ? "" : text); let out = "", last = 0;
  const re = /\[[^\]\n]*\]\((https?:\/\/[^)\s]+)\)|\b(?:https?:\/\/|www\.)[^\s<>"]+/gi;
  for (const m of t.matchAll(re)) {
    const raw = m[1] ? m[1] : trimUrl(m[0]);
    const end = m[1] ? m.index + m[0].length : m.index + raw.length;
    const url = safeUrl(fullUrl(raw)); if (!url) continue;
    out += esc(t.slice(last, m.index)) + `<a class="tlink" href="${esc(url)}" target="_blank" rel="noopener nofollow ugc">link</a>`;
    last = end;
  }
  return out + esc(t.slice(last));
}
// Slujbele și evenimentele care urmează, luate automat din programul Liturghiilor (ritul ales) și din evenimentele comunității.
// Link opțional pe o slujbă din program (ex. grupul de WhatsApp de la „Cateheză copii”): doar adrese http(s)/www.
function rowLink(r) { const u = String((r && r.link) || "").trim(); return /^(https?:\/\/|www\.)\S+$/i.test(u) ? fullUrl(u) : ""; }
const isWa = u => /(^|\/\/)(chat\.whatsapp\.com|wa\.me|whatsapp\.com)/i.test(u);
// O slujba ramane in program inca 30 de minute dupa ora de inceput (lumea mai poate prinde din ea), cu mentiunea „in desfasurare”.
const START_GRACE_MIN = 30;
function homeNextItems(now) {
  const out = [], seen = new Set(), rit = S.rit || "gc", nowMin = now.getHours() * 60 + now.getMinutes();
  for (let i = 0; i < 31; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    S.lit.filter(p => ritOf(p) === rit).forEach(p => (p.program || []).forEach(r => {
      if (!daysOf(r, d)) return;
      const mins = startMinutes(r);
      if (!mins.length) return; // oră necunoscută — nu o afișăm deloc
      mins.forEach(m => {
        if (i === 0 && m < nowMin - START_GRACE_MIN) return;
        const k = [p.id, i, m, r.slujba].join("|"); if (seen.has(k)) return; seen.add(k);
        out.push({ t: +d + m * 60000, d, min: m, p, slujba: r.slujba || "Slujbă", link: rowLink(r), oi: r._oi, hol: !!r._hol, live: i === 0 && m < nowMin, since: m });
      });
    }));
  }
  if (approved() && S.feedLoaded) S.posts.forEach(p => {
    if (p.kind !== "event" || !p.event_at || S.blocks.has(p.author)) return;
    const e = new Date(p.event_at); if (isNaN(e) || e < new Date(+now - START_GRACE_MIN * 60000) || e - now > 31 * 864e5) return;
    out.push({ t: +e, d: new Date(e.getFullYear(), e.getMonth(), e.getDate()), min: e.getHours() * 60 + e.getMinutes(), ev: p, live: e < now });
  });
  return out.sort((x, y) => x.t - y.t);
}
function homeNext() {
  if (!S.litLoaded) return `<div id="home-next"></div>`;
  const now = new Date(), today0 = +new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const items = homeNextItems(now);
  if (!items.length) return `<div id="home-next"><p class="muted" style="margin:0">Nu avem slujbe sau evenimente în program pentru luna următoare.</p></div>`;
  const dl = d => { const diff = Math.round((+d - today0) / 864e5); return diff === 0 ? "Azi" : diff === 1 ? "Mâine" : cap(ZD(d.getDay()).toLowerCase()) + " " + d.getDate() + " " + MD(d.getMonth()); };
  let last = "", h = "";
  items.forEach(it => {
    const lab = dl(it.d); if (lab !== last) { h += `<div class="muted small tl-day">${esc(lab)}</div>`; last = lab; }
    if (it.ev) {
      const t = String(it.ev.text || "").replace(/\s+/g, " ").trim();
      h += `<div class="tl-row" role="button" tabindex="0" data-act="tab" data-k="community" style="cursor:pointer"><span class="tl-t">${hhmm(it.min)}</span><span><b>${esc(t.length > 70 ? t.slice(0, 70).trimEnd() + "…" : t || "Eveniment")}</b><br><span class="muted small tl-church">Eveniment${it.ev.place ? " · " + esc(it.ev.place) : ""}</span></span></div>`;
    } else if (it.link) {
      h += `<a class="tl-row place-link" href="${esc(it.link)}" target="_blank" rel="noopener nofollow"><span class="tl-t">${hhmm(it.min)}</span><span><b>${esc(it.slujba)}</b><br><span class="muted small tl-church">${esc(it.p.nume)} · ${esc(it.p.hram)}</span><br><span class="tl-go">${isWa(it.link) ? "💬 Intră în grupul de WhatsApp" : "Deschide linkul"} ↗</span></span></a>`;
    } else {
      h += `<a class="tl-row place-link" href="${esc(placeUrl(it.p))}" target="_blank" rel="noopener"><span class="tl-t">${hhmm(it.min)}</span><span><b>${esc(it.slujba)}</b><br><span class="muted small tl-church">${esc(it.p.nume)} · ${esc(it.p.hram)} ${PIN_HINT}</span></span></a>`;
    }
  });
  return `<div id="home-next" class="tl tl-scroll" tabindex="0" aria-label="Programul pe o lună, derulează în jos">${h}</div>`;
}
setInterval(() => { const el = document.getElementById("home-next"); if (el && document.visibilityState === "visible" && S.tab === "home" && S.litLoaded) { const st = el.scrollTop; el.outerHTML = homeNext(); const n = document.getElementById("home-next"); if (n) n.scrollTop = st; } }, 60000);
let _hn7Items = null, _hn7Shown = 0, _hn7Sig = "";
const HN_PEN = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/></svg>`;
function _hn7Row(it, dayLabel) {
  let h = "";
  const pen = canEditProgram() && !it.ev ? `<button type="button" class="hn-edit" aria-label="Editează ora" title="Editează ora" data-pid="${esc(String(it.p.id))}" data-d="${dayIso(it.d)}" data-m="${it.min}" data-oi="${it.oi == null ? "" : it.oi}" data-hol="${it.hol ? 1 : 0}">${HN_PEN}</button>` : "";
  const adm = pen ? " hn-adm" : "";
  const lv = it.live ? ` <span class="tl-live">în desfășurare</span>` : "";
  if (dayLabel) h += `<div class="muted small tl-day" style="padding:4px 0 2px;font-weight:700">${esc(dayLabel)}</div>`;
  if (it.ev) {
    const t = String(it.ev.text || "").replace(/\s+/g, " ").trim();
    h += `<div class="tl-row" role="button" tabindex="0" data-act="tab" data-k="community" style="cursor:pointer"><span class="tl-t">${hhmm(it.min)}</span><span><b>${esc(t.length > 60 ? t.slice(0, 60).trimEnd() + "…" : t || "Eveniment")}</b>${lv}<br><span class="muted small tl-church">Eveniment</span></span></div>`;
  } else if (it.link) {
    h += `<a class="tl-row place-link${adm}" href="${esc(it.link)}" target="_blank" rel="noopener nofollow"><span class="tl-t">${hhmm(it.min)}</span><span><b>${esc(it.slujba)}</b>${lv}<br><span class="muted small tl-church">${esc(it.p.nume)} · ${esc(it.p.hram)}</span></span>${pen}</a>`;
  } else {
    h += `<a class="tl-row place-link${adm}" href="${esc(placeUrl(it.p))}" target="_blank" rel="noopener"><span class="tl-t">${hhmm(it.min)}</span><span><b>${esc(it.slujba)}</b>${lv}<br><span class="muted small tl-church">${esc(it.p.nume)} · ${esc(it.p.hram)}</span></span>${pen}</a>`;
  }
  return h;
}
/* ---- Editarea orei direct din programul de pe Acasă (doar administrator) ---- */
const TIME_RX = /\b(?:[01]?\d|2[0-3])[:.][0-5]\d\b/g;
function replaceTime(str, m, nt) {
  let done = false;
  const out = String(str || "").replace(TIME_RX, x => { if (done) return x; const [h, mm] = x.split(/[:.]/); if (+h * 60 + +mm === m) { done = true; return nt; } return x; });
  return done ? out : null;
}
const hnKey = r => [r && r.zile, r && r.ora, r && r.slujba].map(x => String(x || "").trim().toLowerCase()).join("|");
const hnClean = r => { const o = Object.assign({}, r); delete o._oi; delete o._ex; delete o._hol; return o; };
function hnClose() { const m = document.getElementById("hn-modal"); if (m) m.remove(); }
function hnOpen(btn) {
  const p = S.lit.find(x => String(x.id) === btn.dataset.pid); if (!p) return;
  const [Y, M, Dd] = btn.dataset.d.split("-").map(Number), d = new Date(Y, M - 1, Dd), m = +btn.dataset.m, hol = btn.dataset.hol === "1";
  const orig = p.program0 || p.program || [], r = hol ? null : orig[+btn.dataset.oi];
  if (!hol && !r) return toast("Nu am găsit slujba în program. Reîncarcă aplicația.");
  const dlabel = ZILE[d.getDay()] + " " + d.getDate() + " " + LUNI[d.getMonth()];
  const exact = r && exactDate(r.zile);
  const slujba = hol ? "Sfânta Liturghie" : (r.slujba || "Slujbă");
  hnClose();
  const el = document.createElement("div"); el.className = "modal-back"; el.id = "hn-modal";
  el.innerHTML = `<div class="card stack modal" role="dialog" aria-label="Editează ora"><h3 style="margin:0">Editează ora</h3>
    <div class="muted small">${esc(slujba)} · ${esc(p.nume)}<br>${esc(dlabel)}${exact || hol ? "" : " · program: " + esc(r.zile)}</div>
    <label class="f">Ora<input type="time" id="hn-time" value="${hhmm(m)}" style="font-size:18px"></label>
    ${exact || hol ? "" : `<label class="row" style="gap:8px;font-size:15px"><input type="radio" name="hn-mode" value="day" checked> Doar în ziua de ${esc(dlabel.toLowerCase())}</label>
    <label class="row" style="gap:8px;font-size:15px"><input type="radio" name="hn-mode" value="all"> În toate zilele (${esc(r.zile)})</label>`}
    <div class="err" id="hn-err" hidden></div>
    <div class="row" style="gap:8px"><button type="button" class="btn primary" id="hn-save">Salvează</button><button type="button" class="btn ghost" id="hn-cancel">Anulează</button></div></div>`;
  document.body.appendChild(el);
  el.addEventListener("click", e => { if (e.target === el) hnClose(); });
  el.querySelector("#hn-cancel").onclick = hnClose;
  el.querySelector("#hn-save").onclick = () => hnSave({ p, d, m, hol, r, exact, dlabel, el });
}
async function hnSave(o) {
  const { p, d, m, hol, r, exact, dlabel, el } = o;
  const err = t => { const e = el.querySelector("#hn-err"); e.textContent = t; e.hidden = !t; };
  const nt = (el.querySelector("#hn-time").value || "").trim();
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(nt)) return err("Alege o oră validă.");
  const mode = (el.querySelector('input[name="hn-mode"]:checked') || {}).value || "day";
  const btn = el.querySelector("#hn-save"); btn.disabled = true; btn.textContent = "Se salvează…"; err("");
  const was = hhmm(m), sl = hol ? "Sfânta Liturghie" : (r.slujba || "Slujbă");
  const summary = hol || (!exact && mode !== "all")
    ? `${sl} · ${dlabel}: ${was} → ${nt} (doar în ziua aceea)`
    : exact ? `${sl} · ${dlabel}: ${was} → ${nt}` : `${sl} (${r.zile}): ${was} → ${nt} (în toate zilele)`;
  try {
    const q = await sb.from("liturgii").select("program").eq("id", p.id).single();
    let base = q && q.data && Array.isArray(q.data.program) ? q.data.program.map(hnClean) : null;
    const find = row => base ? base.findIndex(x => hnKey(x) === hnKey(row)) : -1;
    const memo = (p.program0 || p.program || []).map(hnClean);
    const needs = hol ? p.program.filter(x => x._ex === dayIso(d)) : [r];
    if (!base || needs.some(x => find(x) < 0)) base = memo; // programul vine dintr-un duplicat unit: lucrăm pe lista din aplicație
    const idxOf = row => { const i = base.findIndex(x => hnKey(x) === hnKey(row)); return i; };
    if (hol) {
      needs.forEach(x => { const i = idxOf(x); if (i >= 0 && !/f[ăa]r[ăa]\s+\d/i.test(base[i].zile)) base[i].zile += ", fără " + d.getDate() + " " + LUNI[d.getMonth()]; });
      // Rândul de sărbătoare poate avea mai multe ore (ex. „10:00 și 18:00”): schimbăm doar ora editată, nu o pierdem pe cealaltă.
      const hr = (p.program || []).find(x => x._hol), o2 = hr ? replaceTime(hr.ora, m, nt) : null;
      base.push({ zile: dlabel, ora: o2 != null ? o2 : nt, slujba: "Sfânta Liturghie" });
    } else {
      const i = idxOf(r); if (i < 0) throw new Error("Slujba nu s-a găsit în program.");
      if (exact || mode === "all") {
        const o2 = replaceTime(base[i].ora, m, nt), z2 = o2 == null ? replaceTime(base[i].zile, m, nt) : null;
        if (o2 != null) base[i].ora = o2; else if (z2 != null) base[i].zile = z2; else base[i].ora = nt;
      } else {
        const o2 = replaceTime(base[i].ora, m, nt);
        const nr = Object.assign({}, base[i], { zile: dlabel, ora: o2 != null ? o2 : nt });
        base[i] = Object.assign({}, base[i], { zile: base[i].zile + ", fără " + d.getDate() + " " + LUNI[d.getMonth()] });
        base.splice(i + 1, 0, nr);
      }
    }
    const act = "actualizat " + new Date().toLocaleDateString(LOC(), { day: "numeric", month: "long", year: "numeric" });
    // Salvarea trece prin funcția set_lit_program (verifică dreptul și ține jurnalul). Dacă nu e creată încă, doar administratorul salvează direct.
    let { error } = await sb.rpc("set_lit_program", { p_id: String(p.id), p_program: base, p_summary: summary, p_actualizat: act });
    if (error && /set_lit_program|schema cache|could not find/i.test(error.message || "")) {
      if (!isAdmin()) throw new Error("Funcția set_lit_program lipsește din Supabase. Administratorul trebuie să ruleze o dată fișierul program-editare.sql.");
      ({ error } = await sb.from("liturgii").update({ program: base, actualizat: act }).eq("id", p.id));
    }
    if (error) throw error;
    hnNotifyAdmins(p, summary);
    hnClose(); await loadLiturgii(); toast("Ora a fost salvată."); render();
  } catch (e) { btn.disabled = false; btn.textContent = "Salvează"; err(errText(e, "Ora nu s-a salvat.")); }
}
// Administratorii primesc notificare (mesaj în NIKA + alertă pe telefon) cu cine a schimbat și ce. Cine e administrator nu se anunță pe sine.
async function hnNotifyAdmins(p, summary) {
  try {
    const admins = Object.values(S.profiles || {}).filter(x => x.role === "admin" && x.status === "approved" && x.id !== S.uid);
    const text = `✎ ${nameOf(S.uid)} a schimbat programul · ${p.nume}\n${summary}`;
    for (const a of admins) {
      const { data, error } = await sb.from("messages").insert({ recipient: a.id, text }).select("id").maybeSingle();
      if (!error && data && data.id) sb.functions.invoke(NOTIFY_FN, { body: { action: "message", message_id: data.id } }).catch(() => { });
    }
  } catch (e) { console.warn("notify admins", e); }
}
/* ---- Adăugarea unei slujbe (ex. o Liturghie) direct din programul de pe Acasă ---- */
const HN_SLUJBE = ["Sfânta Liturghie", "Vecernie", "Acatist", "Paraclis", "Spovedanii", "Adorație euharistică", "Cateheză"];
function hnAddOpen() {
  const rit = S.rit || "gc";
  const parishes = S.lit.filter(p => ritOf(p) === rit).slice().sort((a, b) => String(a.nume).localeCompare(String(b.nume), "ro"));
  if (!parishes.length) return toast("Programul încă se încarcă. Încearcă din nou în câteva secunde.");
  const mine = myParish(), sel = mine && ritOf(mine) === rit ? String(mine.id) : String(parishes[0].id);
  const now = new Date(), iso = dayIso(now);
  hnClose();
  const el = document.createElement("div"); el.className = "modal-back"; el.id = "hn-modal";
  el.innerHTML = `<div class="card stack modal" role="dialog" aria-label="Adaugă o slujbă" style="max-height:92vh;overflow-y:auto"><h3 style="margin:0">Adaugă o slujbă în program</h3>
    <label class="f">Parohia<select id="hn-par">${parishes.map(p => `<option value="${esc(String(p.id))}"${String(p.id) === sel ? " selected" : ""}>${esc(parishLabel(p))}</option>`).join("")}</select></label>
    <label class="f">Slujba<select id="hn-sl">${HN_SLUJBE.map(x => `<option>${esc(x)}</option>`).join("")}<option value="__alta">Altă slujbă…</option></select></label>
    <label class="f" id="hn-sl-o-w" hidden>Numele slujbei<input type="text" id="hn-sl-o" maxlength="80" placeholder="ex. Rugăciune pentru tineri"></label>
    <label class="f">Data<input type="date" id="hn-date" value="${iso}" min="${iso}" style="font-size:18px"></label>
    <label class="f">Ora<input type="time" id="hn-time" value="18:00" style="font-size:18px"></label>
    <label class="row" style="gap:8px;font-size:15px"><input type="radio" name="hn-rep" value="day" checked> <span id="hn-rep-day">Doar în ziua aceea</span></label>
    <label class="row" style="gap:8px;font-size:15px"><input type="radio" name="hn-rep" value="week"> <span id="hn-rep-week">În fiecare săptămână</span></label>
    <div class="err" id="hn-err" hidden></div>
    <div class="row" style="gap:8px"><button type="button" class="btn primary" id="hn-save">Adaugă</button><button type="button" class="btn ghost" id="hn-cancel">Anulează</button></div></div>`;
  document.body.appendChild(el);
  const parse = () => { const v = el.querySelector("#hn-date").value; if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return null; const [Y, M, D] = v.split("-").map(Number); return new Date(Y, M - 1, D); };
  const labels = () => { const d = parse(); if (!d) return; el.querySelector("#hn-rep-day").textContent = "Doar în ziua de " + (ZILE[d.getDay()] + " " + d.getDate() + " " + LUNI[d.getMonth()]).toLowerCase(); el.querySelector("#hn-rep-week").textContent = "În fiecare " + ZILE[d.getDay()].toLowerCase() + ", de acum înainte"; };
  labels();
  el.querySelector("#hn-date").addEventListener("input", labels);
  el.querySelector("#hn-sl").addEventListener("change", e => { el.querySelector("#hn-sl-o-w").hidden = e.target.value !== "__alta"; });
  el.addEventListener("click", e => { if (e.target === el) hnClose(); });
  el.querySelector("#hn-cancel").onclick = hnClose;
  el.querySelector("#hn-save").onclick = () => hnAddSave(el, parse);
}
async function hnAddSave(el, parse) {
  const err = t => { const e = el.querySelector("#hn-err"); e.textContent = t; e.hidden = !t; };
  const p = S.lit.find(x => String(x.id) === el.querySelector("#hn-par").value); if (!p) return err("Alege parohia.");
  const d = parse(); if (!d) return err("Alege o dată validă.");
  const t0 = new Date(); t0.setHours(0, 0, 0, 0); if (d < t0) return err("Data nu poate fi în trecut.");
  const nt = (el.querySelector("#hn-time").value || "").trim();
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(nt)) return err("Alege o oră validă.");
  let sl = el.querySelector("#hn-sl").value; if (sl === "__alta") sl = (el.querySelector("#hn-sl-o").value || "").trim().replace(/\s+/g, " ");
  if (!sl) return err("Scrie numele slujbei.");
  const week = (el.querySelector('input[name="hn-rep"]:checked') || {}).value === "week";
  const dlabel = ZILE[d.getDay()] + " " + d.getDate() + " " + LUNI[d.getMonth()];
  const row = { zile: week ? ZILE[d.getDay()] : dlabel, ora: nt, slujba: sl };
  const summary = `Adăugat: ${sl} · ${week ? "în fiecare " + ZILE[d.getDay()].toLowerCase() + " (din " + dlabel + ")" : dlabel} la ${nt}`;
  const btn = el.querySelector("#hn-save"); btn.disabled = true; btn.textContent = "Se salvează…"; err("");
  try {
    const q = await sb.from("liturgii").select("program").eq("id", p.id).single();
    let base = q && q.data && Array.isArray(q.data.program) ? q.data.program.map(hnClean) : (p.program0 || p.program || []).map(hnClean);
    if (base.some(x => hnKey(x) === hnKey(row))) throw new Error("Această slujbă este deja în program la ora aceea.");
    base.push(row);
    const act = "actualizat " + new Date().toLocaleDateString(LOC(), { day: "numeric", month: "long", year: "numeric" });
    let { error } = await sb.rpc("set_lit_program", { p_id: String(p.id), p_program: base, p_summary: summary, p_actualizat: act });
    if (error && /set_lit_program|schema cache|could not find/i.test(error.message || "")) {
      if (!isAdmin()) throw new Error("Funcția set_lit_program lipsește din Supabase. Administratorul trebuie să ruleze o dată fișierul program-editare.sql.");
      ({ error } = await sb.from("liturgii").update({ program: base, actualizat: act }).eq("id", p.id));
    }
    if (error) throw error;
    hnNotifyAdmins(p, summary);
    hnClose(); await loadLiturgii(); toast("Slujba a fost adăugată în program."); render();
  } catch (e) { btn.disabled = false; btn.textContent = "Adaugă"; err(errText(e, "Slujba nu s-a salvat.")); }
}
document.addEventListener("click", e => {
  const a = e.target.closest && e.target.closest(".hn-add"); if (!a || !canEditProgram()) return;
  e.preventDefault(); e.stopPropagation(); hnAddOpen();
}, true);
document.addEventListener("click", e => {
  const b = e.target.closest && e.target.closest(".hn-edit"); if (!b) return;
  e.preventDefault(); e.stopPropagation(); hnOpen(b);
}, true);
function _hn7Load(more) {
  const el = document.getElementById("hn7-list");
  if (!el || !_hn7Items) return;
  const PAGE = 12;
  const now = new Date(), today0 = +new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dl = d => { const diff = Math.round((+d - today0) / 864e5); return diff === 0 ? "Azi" : diff === 1 ? "Mâine" : cap(ZD(d.getDay()).toLowerCase()) + " " + d.getDate() + " " + MD(d.getMonth()); };
  const end = Math.min(_hn7Shown + PAGE, _hn7Items.length);
  let lastDay = _hn7Shown > 0 ? dl(_hn7Items[_hn7Shown - 1].d) : "";
  let h = "";
  for (let i = _hn7Shown; i < end; i++) {
    const it = _hn7Items[i], lab = dl(it.d);
    h += _hn7Row(it, lab !== lastDay ? lab : null);
    lastDay = lab;
  }
  _hn7Shown = end;
  const sentinel = document.getElementById("hn7-sentinel");
  if (sentinel) sentinel.insertAdjacentHTML("beforebegin", h);
  if (_hn7Shown >= _hn7Items.length && sentinel) sentinel.remove();
}
function homeNext7() {
  if (!S.litLoaded) return `<div class="muted small" style="margin:0">Se încarcă programul…</div>`;
  const now = new Date();
  _hn7Items = homeNextItems(now);
  _hn7Shown = 0;
  _hn7Sig = _hn7Signature();
  if (!_hn7Items.length) return `<div class="muted small" style="margin:0">Nu avem slujbe în program pentru luna următoare.</div>`;
  const html = `<div class="hn7-wrap"${blinkAttr("prog", !!String(S.prog.text || "").trim())}><div id="hn7-list" class="tl" style="max-height:300px;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch" tabindex="0" aria-label="Programul pe o lună, derulează în jos"><div id="hn7-sentinel" style="height:1px"></div></div></div>`;
  setTimeout(() => {
    _hn7Load(false);
    const el = document.getElementById("hn7-list");
    if (!el) return;
    // Se văd exact 5 slujbe; restul lunii se derulează.
    const fit5 = () => { const rows = el.querySelectorAll(".tl-row"); if (rows.length > 5) { const h = rows[5].getBoundingClientRect().top - el.getBoundingClientRect().top; if (h > 0) el.style.maxHeight = Math.ceil(h) + "px"; } };
    fit5();
    let ticking = false;
    el.addEventListener("scroll", () => {
      if (ticking || _hn7Shown >= (_hn7Items || []).length) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        if (el.scrollTop + el.clientHeight >= el.scrollHeight - 80) _hn7Load(true);
      });
    }, { passive: true });
  }, 0);
  return html;
}
function programCard(noteOnly) {
  const admin = isAdmin();
  const pen = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/></svg>`;
  if (S.editProg && admin) return `<section class="card stack prog" aria-label="Editează nota de pe Program"><h3 style="margin:0">Notă deasupra programului (opțional)</h3>
    <textarea id="prog-text" data-keep maxlength="4000" style="min-height:150px" placeholder="Ex. Programul de Paști: link">${esc(S.prog.text || "")}</textarea>
    <div class="row" style="gap:6px"><input type="text" id="prog-url" data-keep class="grow" inputmode="url" autocapitalize="off" placeholder="Lipește adresa linkului (https://…)"><button class="btn" data-act="prog-link">Adaugă link</button></div>
    <p class="muted small" style="margin:0">Slujbele și evenimentele de dedesubt apar singure, din programul Liturghiilor. Aici scrii doar o notă, dacă vrei. Linkul apare ca cuvântul <b>link</b>. Lasă gol ca să nu apară nimic.</p>
    ${S.progErr ? `<div class="err">${esc(S.progErr)}</div>` : ""}
    <div class="row"><span class="grow"></span><button class="btn" data-act="prog-cancel">Renunț</button><button class="btn primary" data-act="prog-save" ${S.busy ? "disabled" : ""}>${S.busy ? "Se salvează…" : "Salvează"}</button></div></section>`;
  const txt = String(S.prog.text || "").trim();
  if (noteOnly && !txt && !admin) return "";
  return `<section class="card stack prog" aria-label="Urmează">${admin ? `<button class="iconbtn prog-pen" data-act="prog-edit" aria-label="Editează nota" title="Editează nota">${pen}</button>` : ""}
    ${txt ? `<div class="prog-text${admin ? " pad-r" : ""}"${blinkAttr("main")}>${progRich(txt)}</div>` : ""}
    ${noteOnly ? "" : `<div class="row" style="align-items:center;gap:8px"><div class="hc-lab grow" style="margin:0">${hIcon("church")}Programul ${isRC() ? "romano-catolic" : "greco-catolic"} · luna următoare</div>${canEditProgram() ? `<button type="button" class="btn small hn-add" aria-label="Editează programul: adaugă o slujbă" title="Editează programul">${HN_PEN}<span>Editează</span></button>` : ""}</div>`}
    ${noteOnly ? "" : homeNext7()}
    ${noteOnly ? "" : `<button class="btn ghost small" data-act="tab" data-k="liturgy" style="align-self:flex-start;padding-left:0">Toate Liturghiile →</button>`}
    ${admin && S.progMissing ? `<div class="err">Nota nu se poate salva încă: rulează o dată fișierul supabase/program-anunturi.sql în Supabase.</div>` : ""}</section>`;
}
function nearbyChurches() {
  // Logo-ul aplicatiei (in loc de crucea rosie) - mic, langa distante si pe butonul de reimprospatare.
  const LOGO_SM = `<img src="icons/icon-192.png" alt="" aria-hidden="true" width="18" height="18" style="width:18px;height:18px;border-radius:5px;flex:none">`;
  const locBtn = `<button class="btn ghost small" data-act="near-list" style="align-self:flex-start;gap:.4rem">${LOGO_SM}<span>${S.locBusy ? "Se caută…" : "Lângă mine"}</span></button>`;
  // Butonul mare, inainte de prima cautare: logo + NIKA + "Apasa aici..."
  const bigBtn = `<button class="near-big" data-act="near-list" ${S.locBusy ? "disabled" : ""}>
      <img src="icons/icon-192.png" alt="" aria-hidden="true" width="64" height="64">
      <span class="near-big-t"><span class="near-big-brand">NIKA</span><span class="near-big-txt">${S.locBusy ? "Se caută bisericile din apropiere…" : "Apasă aici pentru a vedea bisericile din apropiere"}</span></span>
    </button>`;
  let body = "";
  if (S.locBusy) {
    body = S.here ? `<div class="note" style="margin:0">Se determină locația…</div>` : "";
  } else if (S.locErr) {
    body = `<div class="err" style="margin:0">${esc(S.locErr)}</div>`;
  } else if (S.here) {
    const near = byDistance(S.rit || "gc");
    if (near && near.length) {
      body = near.slice(0, 5).map(({ p, d }) => `<div class="ts-row" style="align-items:center">
        <a href="${esc(mapUrl(p))}" target="_blank" rel="noopener" style="display:flex;align-items:center;gap:.3rem;color:var(--fg2);font-size:.82rem;min-width:3.5rem;text-decoration:none">${LOGO_SM}<span>${esc(fmtKm(d))}</span></a>
        <a href="${esc(placeUrl(p))}" target="_blank" rel="noopener" class="grow" style="color:var(--fg);text-decoration:none">${esc(parishLabel(p))}</a>
      </div>`).join("");
    } else {
      body = `<div class="note" style="margin:0">Nu s-au găsit biserici în apropiere.</div>`;
    }
  }
  return `<section class="card stack"><div class="row" style="align-items:center"><h3 class="grow" style="margin:0">Biserici în apropiere</h3>${S.here ? locBtn : ""}</div>${!S.here ? bigBtn : ""}${body}${nearCard()}<button class="btn ghost small" data-act="tab" data-k="liturgy" style="align-self:flex-start;padding-left:0;margin-top:.25rem">Tot programul Liturghiilor →</button></section>`;
}
function quickLinks() {
  return `<div class="qlinks">${[["readings", "Lecturi și sfinți"], ["liturgy", "Liturghii"], ["community", "Comunitate"]].map(([k, l]) => `<button class="btn" data-act="tab" data-k="${k}" data-today="1">${l}</button>`).join("")}</div>`;
}
function fromCommunity() {
  if (!S.feedLoaded) return "";
  const list = S.posts.filter(p => !S.blocks.has(p.author) && !(p.link && p.link.r2url) && (p.visibility !== "friends" || p.author === S.uid || (S.friends && S.friends.has(p.author)))).slice(0, 3);
  let h = `<section class="stack"><div class="row" style="align-items:center"><h3 class="grow" style="margin:0">Din comunitate</h3><button class="btn ghost small" data-act="tab" data-k="community">Vezi tot în Comunitate →</button></div>`;
  if (!list.length) return h + `<div class="note">Încă nu sunt postări. Prima poate fi a ta, în Comunitate.</div></section>`;
  h += list.map(p => {
    const sn = String(p.text || "").trim();
    const hasVideo = p.link && p.link.r2url;
    const hasImg = p.image_path && S.imgUrls[p.image_path];
    const imgPending = p.image_path && !S.imgUrls[p.image_path];
    let mediaHtml = "";
    if (hasVideo) {
      const vid = esc(p.link.r2url);
      mediaHtml = `<div class="cfc-video" data-act="open-home-video" data-vurl="${vid}" style="cursor:pointer;position:relative;width:100%;aspect-ratio:16/9;overflow:hidden;background:#000;border-radius:8px;margin:6px 0 4px">
        <video src="${vid}" preload="metadata" muted playsinline style="width:100%;height:100%;object-fit:cover;display:block;pointer-events:none"></video>
        <div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:28px;color:#fff;background:rgba(0,0,0,.22)">▶</div>
      </div>`;
    } else if (hasImg) {
      mediaHtml = `<img src="${esc(S.imgUrls[p.image_path])}" alt="Poză" loading="lazy" style="width:100%;max-height:220px;object-fit:cover;border-radius:8px;display:block;margin:6px 0 4px">`;
    } else if (imgPending) {
      mediaHtml = `<div style="width:100%;height:120px;background:var(--surface2,#222);border-radius:8px;margin:6px 0 4px"></div>`;
    }
    const clickable = !hasVideo;
    return `<div class="card cfc"${clickable ? ` role="button" tabindex="0" data-act="tab" data-k="community"` : ""}>
      <div class="who">${avatar(p.author)}<div><div class="nm">${esc(nameOf(p.author))}</div><div class="meta">${esc(rel(p.created_at))}</div></div>${p.kind === "prayer" ? `<span class="spacer"></span><span class="chip prayer">Rugăciune</span>` : p.kind === "event" ? `<span class="spacer"></span><span class="chip event">Eveniment</span>` : ""}</div>
      ${sn ? `<p class="text" style="white-space:pre-wrap;margin:4px 0 0">${esc(sn)}</p>` : ""}
      ${mediaHtml}
      ${hasVideo ? `<button class="btn ghost small" data-act="tab" data-k="community" style="margin-top:4px;padding-left:0">Vezi în Comunitate →</button>` : ""}
    </div>`;
  }).join("");
  return h + `</section>`;
}
// Pot pune anunțuri importante: administratorul și membrii pe care îi alege el (tabelul anunt_autori).
const canImportant = () => isAdmin() || (approved() && S.anuntAutori && S.anuntAutori.has(S.uid));
// Pot edita orele din program: toți membrii aprobați (administratorii primesc notificare cu cine și ce a schimbat).
const canEditProgram = () => approved();
async function loadAnuntAutori() {
  if (!approved()) return;
  const { data, error } = await sb.from("anunt_autori").select("user_id");
  S.anuntAutori = new Set(error ? [] : (data || []).map(r => r.user_id));
  // Dacă tabelul nu se poate citi (sau nu apari în listă), întrebăm direct serverul dacă ai dreptul (funcția can_edit_program din program-editare.sql).
  if (S.uid && !S.anuntAutori.has(S.uid)) {
    try { const r = await sb.rpc("can_edit_program"); if (!r.error && r.data === true) S.anuntAutori.add(S.uid); } catch (e) { }
  }
}
async function toggleAutor(id) {
  if (!isAdmin() || id === S.uid) return;
  const has = S.anuntAutori.has(id);
  const { error } = has ? await sb.from("anunt_autori").delete().eq("user_id", id) : await sb.from("anunt_autori").insert({ user_id: id });
  if (error) { toast(/anunt_autori|schema cache|does not exist/i.test(error.message || "") ? "Rulează o dată fișierul anunturi-autori.sql în Supabase." : errText(error, "Nu s-a putut schimba.")); return; }
  await loadAnuntAutori(); toast(has ? nameOf(id) + " nu mai poate pune anunțuri importante." : nameOf(id) + " poate pune acum anunțuri importante."); render();
}
// Mesaj de bun venit: apare o singură dată, pe Acasă, la conturile noi (mai noi de 14 zile) sau la cei care
// au văzut „contul se activează" pe acest telefon. Contul trebuie aprobat de administrator.
const welKey = () => "nika-welcome-" + S.uid;
function showWelcome() {
  if (!approved()) return false;
  try {
    if (localStorage.getItem(welKey())) return false;
    if (localStorage.getItem("nika-pend-" + S.uid)) return true;
  } catch (e) { return false; }
  const c = Date.parse((S.me && S.me.created_at) || ""); return !isNaN(c) && Date.now() - c < 14 * 864e5;
}
function welcomeCard() {
  if (!showWelcome()) return "";
  const li = (ic, t, d) => `<li style="display:flex;gap:10px;align-items:flex-start"><span aria-hidden="true" style="font-size:20px;line-height:1.3">${ic}</span><span><b>${t}</b> ${d}</span></li>`;
  return `<section class="card stack welcome" aria-label="Bun venit"><h2 style="margin:0">Bun venit în NIKA! 🙏</h2>
    <p style="margin:0">Contul tău este activ. NIKA funcționează ca Facebook-ul, dar doar pentru comunitatea noastră. Iată unde găsești fiecare lucru:</p>
    <ul class="welcome-list" style="list-style:none;padding-left:0;gap:10px">
      ${li("🏠", "Azi", "este pagina principală: programul slujbelor, anunțurile, lecturile și sfântul zilei.")}
      ${li("👥", "Comunitate", "este „peretele” cu postări. Scrii, pui poze, apeși „Amin” (ca „Like”) și comentezi. Cererile de rugăciune sunt la „Rugăciuni”: ceilalți apasă „Mă rog”.")}
      ${li("⛪", "Liturghii", "arată orarul din parohii, cu hartă și căutare „Lângă mine”.")}
      ${li("🎧", "Resurse", "înseamnă predici, cateheze și radio, de ascultat oricând.")}
      ${li("💬", "Mesaje și Sună", "(sus) sunt ca Messenger: scrii privat sau suni pe oricine din comunitate.")}
      ${li("👤", "Cont", "(sus, dreapta) este profilul tău: poza, lista membrilor și notificările.")}
    </ul>
    <p class="muted" style="margin:0">🔔 Pornește notificările din Cont ca să afli când îți scrie sau te sună cineva. Poți adăuga NIKA și pe ecranul telefonului, ca pe orice aplicație.</p>
    <button class="btn primary" data-act="welcome-ok">Am înțeles</button></section>`;
}
// Anunțurile importante (puse de administrator sau de cei aleși de el): apar pe Acasă, imediat după program.
// Tip special: "mesaj pentru toți" = important + pinned → banner albastru deasupra celorlalte.
// Clipire la deschiderea aplicației: anunțul important (nota de deasupra programului) de 3 ori, apoi, după 1 secundă,
// programul interactiv derulabil de 2 ori. Pornește o singură dată pe sesiune; dacă ecranul se redesenează în timpul
// clipirii, animația continuă de unde era.
const _blink = {};
// Butonul „Jocuri” și jocurile noi clipesc la deschiderea aplicației (o singură dată pe sesiune), ca să se vadă că sunt jocuri noi.
function blinkOnce(key, n, start) {
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return "";
  const PULSE = 0.9, t0 = _blink[key] || (_blink[key] = Date.now()), el = (Date.now() - t0) / 1000;
  if (el > start + n * PULSE + 0.2) return "";
  return ` data-blink="g" style="--bd:${(start - el).toFixed(2)}s;--bn:${n}"`;
}
const sfantSeen = () => { try { return !!localStorage.getItem("nika-sfant-seen"); } catch (e) { return false; } };
function blinkAttr(kind, afterMain) {
  if (kind === "main") return "";   // anunțul nu mai clipește; clipesc doar programul și butonul Jocuri
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return "";
  if (!S.progLoaded || (kind === "prog" && !S.litLoaded)) return "";   // așteptăm datele, ca ordinea să fie corectă
  const PULSE = 0.9, MAIN_N = 3, START = 0.4, GAP = 1;
  const t0 = _blink.t0 || (_blink.t0 = Date.now());
  const el = (Date.now() - t0) / 1000;
  const delay = kind === "main" ? START : (afterMain ? START + MAIN_N * PULSE + GAP : START), n = kind === "main" ? MAIN_N : 2;
  if (el > delay + n * PULSE + 0.2) return "";
  return ` data-blink="${kind}" style="--bd:${(delay - el).toFixed(2)}s;--bn:${n}"`;
}
function importanteHome() {
  const all = (S.anunturi || []).filter(a => a.important).sort((x, y) => String(y.created_at).localeCompare(String(x.created_at))).slice(0, 5);
  if (!all.length) return "";
  const broadcast = all.filter(a => a.pinned);
  const normal = all.filter(a => !a.pinned);
  const renderAn = (a, isBroadcast, first) => `<article class="card imp${isBroadcast ? " broadcast" : ""}">
    ${isBroadcast ? `<div class="broadcast-label">📢 Mesaj pentru toți</div>` : ""}
    <p class="text" translate="no">${rich(a.text)}</p>
    <div class="meta">${a.autor_nume ? esc(a.autor_nume) + " · " : S.profiles[a.author] ? esc(nameOf(a.author)) + " · " : ""}${esc(rel(a.created_at))}</div>
    <div class="acts"><button class="btn ghost small" data-act="an-share" data-id="${esc(a.id)}">Distribuie linkul</button></div>
    ${(isAdmin() || a.author === S.uid) ? `<div class="acts"><span class="grow"></span>${isAdmin() ? `<button class="btn ghost small" data-act="an-imp" data-id="${esc(a.id)}">Mută la anunțuri simple</button>` : ""}<button class="btn ghost small" data-act="an-del" data-id="${esc(a.id)}">Șterge</button></div>` : ""}
    ${S.confirm === "a:" + a.id ? `<div class="confirm">Ștergi definitiv anunțul?<span class="grow"></span><button class="btn danger small" data-act="an-del-yes" data-id="${esc(a.id)}">Da, șterge</button><button class="btn small" data-act="cancel">Nu</button></div>` : ""}
  </article>`;
  return `<section class="stack">
    ${broadcast.length ? broadcast.map((a, i) => renderAn(a, true, i === 0)).join("") : ""}
    ${normal.length ? `<h3 style="margin:0">Anunțuri importante</h3>${normal.map(a => renderAn(a, false)).join("")}` : ""}
  </section>`;
}
/* ==================== REELURI VIDEO (Cloudflare Stream) ====================
   Reelurile sunt stocate în tabelul Supabase "reels":
     id, uid (cine a urcat), cf_uid (id-ul videoclipului pe Cloudflare Stream),
     title (text scurt opțional), created_at, expires_at (= created_at + 90 zile)
   Ștergerea automată după 90 zile: Edge Function "delete-expired-reels" (cron zilnic).
   Uploadul: doar adminul sau resource_admin; se face direct la Cloudflare Stream prin API
     (Token API din Cloudflare Dashboard → My Profile → API Tokens, scope Stream:Edit).
   =========================================================================== */

async function loadReels() {
  if (!sb) return;
  const now = new Date().toISOString();
  const { data, error } = await sb.from("reels").select("id, cf_uid, title, created_at, expires_at").gt("expires_at", now).order("created_at", { ascending: false }).limit(50);
  S.reels = error ? [] : (data || []);
  S.reelsLoaded = true;
  render();
}

function reelEmbedUrl(cfUid) {
  return `https://iframe.cloudflarestream.com/${encodeURIComponent(cfUid)}?muted=false&controls=true&autoplay=false`;
}

// Reeluri pe home: toate posturile cu video R2 (din S.videoPosts dacă sunt încărcate, altfel din S.posts)
function homeVideoPosts() {
  if (!S.feedLoaded) return [];
  const src = S.videoPosts && S.videoPosts.length ? S.videoPosts : S.posts.filter(x => x.link && x.link.r2url);
  return src.filter(x => !S.blocks.has(x.author));
}
function homeReelPreview() {
  const vids = homeVideoPosts();
  if (!vids.length) return "";
  const idx = Math.max(0, Math.min(S.homeVideoIdx || 0, vids.length - 1));
  // Fullscreen overlay
  if (S.homeVideoOpen) {
    const p = vids[idx];
    const vid = esc(p.link.r2url);
    const sn = String(p.text || "").trim();
    return `<div class="home-video-overlay" id="home-video-overlay">
      <button class="home-video-close" data-act="close-home-video">✕</button>
      <div class="home-video-fs-wrap" id="home-video-fs-wrap">
        <div class="home-video-fs-track" id="home-video-fs-track" style="transform:translateY(-${idx * 100}%)">
          ${vids.map((p2, i) => {
            const v2 = esc(p2.link.r2url);
            const sn2 = String(p2.text || "").trim();
            return `<div class="home-video-fs-slide">
              <video src="${v2}" class="home-video-fs-vid" ${i === idx ? "autoplay" : ""} controls playsinline style="width:100%;height:100%;object-fit:contain;background:#000;display:block"></video>
              <div class="home-video-fs-info">
                ${avatar(p2.author)}<div><div class="nm" style="color:#fff">${esc(nameOf(p2.author))}</div>${sn2 ? `<div style="color:rgba(255,255,255,.8);font-size:13px;margin-top:2px">${esc(sn2)}</div>` : ""}</div>
              </div>
            </div>`;
          }).join("")}
        </div>
      </div>
      ${vids.length > 1 ? `<div class="home-video-dots">${vids.map((_, i) => `<span class="home-video-dot${i === idx ? " on" : ""}" data-act="home-video-goto" data-ridx="${i}"></span>`).join("")}</div>` : ""}
    </div>`;
  }
  // Preview thumbnail (primul reel)
  const p = vids[idx];
  const vid = esc(p.link.r2url);
  const sn = String(p.text || "").trim();
  return `<div class="home-reel-wrap">
    <div class="home-reel-thumb" data-act="open-home-video" data-vurl="${vid}" style="cursor:pointer">
      <video src="${vid}" preload="metadata" playsinline muted style="width:100%;height:100%;object-fit:cover;display:block;pointer-events:none"></video>
      <div class="home-reel-play">▶${vids.length > 1 ? `<span style="font-size:14px;margin-left:6px">${vids.length} reeluri</span>` : ""}</div>
    </div>
    <div class="home-reel-author">
      ${avatar(p.author)}<div><div class="nm">${esc(nameOf(p.author))}</div>${sn ? `<div class="home-reel-desc">${esc(sn)}</div>` : ""}</div>
    </div>
  </div>`;
}

// Overlay fullscreen reeluri (ca Instagram Reels)
function reelOverlay() {
  const canManage = canEditResurse();
  const idx = Math.max(0, Math.min(S.reelIdx || 0, S.reels.length - 1));
  const slides = S.reels.map((reel, i) => {
    const isActive = i === idx;
    const src = isActive ? reelEmbedUrl(reel.cf_uid) + "&autoplay=1" : "";
    return `<div class="rol-slide" data-ridx="${i}">
      <div class="rol-video">${isActive ? `<iframe src="${src}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen title="${esc(reel.title || 'Reel')}"></iframe>` : `<div class="rol-placeholder" data-act="reel-goto" data-ridx="${i}"></div>`}</div>
      <div class="rol-info">
        ${reel.title ? `<div class="rol-title">${esc(reel.title)}</div>` : ""}
        <div class="rol-count">${i + 1} / ${S.reels.length}</div>
        ${canManage ? `<button class="btn ghost small danger" data-act="reel-del" data-id="${esc(reel.id)}" data-cfuid="${esc(reel.cf_uid)}" style="margin-top:8px">Șterge</button>` : ""}
      </div>
    </div>`;
  }).join("");
  return `<div class="rol-overlay" id="rol-overlay">
    <button class="rol-close" data-act="reel-close" aria-label="Închide">✕</button>
    <div class="rol-track" id="rol-track" style="transform:translateY(-${idx * 100}%)">${slides}</div>
    <div class="rol-dots">${S.reels.map((_, i) => `<span class="rol-dot${i === idx ? " on" : ""}" data-act="reel-goto" data-ridx="${i}"></span>`).join("")}</div>
    ${canManage ? `<button class="btn ghost small rol-add" data-act="reel-add" style="position:absolute;bottom:90px;right:16px;background:rgba(0,0,0,.55)!important;color:#fff!important;border:1px solid rgba(255,255,255,.3)!important;z-index:3">+ Adaugă reel</button>` : ""}
    ${S.confirm && S.confirm.startsWith("reel:") ? `<div class="confirm" style="position:absolute;bottom:80px;left:16px;right:16px;z-index:10">Ștergi definitiv reel-ul?<span class="grow"></span><button class="btn danger small" data-act="reel-del-yes" data-id="${S.confirm.slice(5)}" data-cfuid="">Da, șterge</button><button class="btn small" data-act="cancel">Nu</button></div>` : ""}
    ${reelAddForm()}
  </div>`;
}

// Reeluri full-screen vertical (ca Instagram/TikTok), cu swipe între ele
function reelsFullscreen() {
  if (!S.reelsLoaded || !S.reels.length) return "";
  const canManage = canEditResurse();
  const idx = Math.max(0, Math.min(S.reelIdx || 0, S.reels.length - 1));
  const slides = S.reels.map((reel, i) => {
    const active = i === idx;
    return `<div class="reel-fs-slide${active ? " active" : ""}" data-ridx="${i}">
      <iframe src="${reelEmbedUrl(reel.cf_uid)}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen style="width:100%;height:100%;border:0" title="${esc(reel.title || 'Reel')}"></iframe>
      ${reel.title ? `<div class="reel-fs-title">${esc(reel.title)}</div>` : ""}
      ${canManage ? `<button class="reel-fs-del btn ghost small danger" data-act="reel-del" data-id="${esc(reel.id)}" data-cfuid="${esc(reel.cf_uid)}">Șterge</button>` : ""}
    </div>`;
  }).join("");
  return `<div class="reel-fs-wrap" id="reel-fs-wrap">
    <div class="reel-fs-track" id="reel-fs-track" style="transform:translateY(-${idx * 100}%)">${slides}</div>
    <div class="reel-fs-dots">${S.reels.map((_, i) => `<span class="reel-fs-dot${i === idx ? " on" : ""}" data-act="reel-goto" data-ridx="${i}"></span>`).join("")}</div>
    ${canManage ? `<button class="btn ghost small reel-fs-add" data-act="reel-add">+ Adaugă reel</button>` : ""}
  </div>
  ${S.confirm && S.confirm.startsWith("reel:") ? `<div class="confirm" style="position:fixed;bottom:80px;left:16px;right:16px;z-index:200">Ștergi definitiv reel-ul?<span class="grow"></span><button class="btn danger small" data-act="reel-del-yes" data-id="${S.confirm.slice(5)}" data-cfuid="">Da, șterge</button><button class="btn small" data-act="cancel">Nu</button></div>` : ""}
  ${reelAddForm()}`;
}

function reelsSection() {
  if (!S.reelsLoaded) return `<section class="card stack"><p class="muted" style="margin:0">Se încarcă reelurile…</p></section>`;
  if (!S.reels.length) return "";
  const idx = Math.max(0, Math.min(S.reelIdx, S.reels.length - 1));
  const reel = S.reels[idx];
  const total = S.reels.length;

  // Mesaj pauză de rugăciune după fiecare 10 reeluri vizionate
  if (S.reelPauza) {
    return `<section class="card stack reel-section" style="text-align:center;padding:32px 16px">
      <div style="font-size:2.2em;margin-bottom:8px">🙏</div>
      <h2 style="margin:0 0 8px">Fă o pauză și roagă-te.</h2>
      <p class="muted" style="margin:0 0 20px">Ai văzut deja 10 reeluri. E un moment bun să te oprești o clipă și să te rogi.</p>
      <button class="btn primary" data-act="reel-resume">Continuă reelurile</button>
    </section>`;
  }

  const canManage = canEditResurse();
  const prev = idx > 0;
  const next = idx < total - 1;
  return `<section class="card stack reel-section">
    <div class="reel-header">
      <h3 style="margin:0">Reeluri</h3>
      <span class="muted small">${idx + 1} / ${total}</span>
      ${canManage ? `<button class="btn ghost small" data-act="reel-add">+ Adaugă reel</button>` : ""}
    </div>
    <div class="reel-wrap">
      <iframe src="${reelEmbedUrl(reel.cf_uid)}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen style="width:100%;aspect-ratio:9/16;border:0;border-radius:10px;background:#000" title="${esc(reel.title || 'Reel')}"></iframe>
    </div>
    ${reel.title ? `<p style="margin:6px 0 0;font-weight:600">${esc(reel.title)}</p>` : ""}
    <div class="reel-nav">
      <button class="btn${prev ? "" : " ghost"}" data-act="reel-prev" ${prev ? "" : "disabled"}>‹ Anterior</button>
      <span class="muted small">${esc(new Date(reel.created_at).toLocaleDateString(LOC()))}</span>
      <button class="btn${next ? "" : " ghost"}" data-act="reel-next" ${next ? "" : "disabled"}>Următor ›</button>
    </div>
    ${canManage && reel ? `<button class="btn ghost small danger" data-act="reel-del" data-id="${esc(reel.id)}" data-cfuid="${esc(reel.cf_uid)}" style="align-self:flex-end">Șterge reel</button>` : ""}
    ${S.confirm === "reel:" + reel.id ? `<div class="confirm">Ștergi definitiv reel-ul?<span class="grow"></span><button class="btn danger small" data-act="reel-del-yes" data-id="${esc(reel.id)}" data-cfuid="${esc(reel.cf_uid)}">Da, șterge</button><button class="btn small" data-act="cancel">Nu</button></div>` : ""}
  </section>`;
}

// Formular de upload reel (deschis în modal)
function reelAddForm() {
  if (!S.reelAddOpen) return "";
  return `<div class="modal-back" data-act="reel-add-close">
    <div class="modal card stack" onclick="event.stopPropagation()">
      <h3 style="margin:0">Adaugă reel</h3>
      <p class="muted small" style="margin:0">Copiază ID-ul videoclipului de pe <a href="https://dash.cloudflare.com" target="_blank" rel="noopener">Cloudflare Stream</a> după ce l-ai urcat acolo. Reelul se va șterge automat după 90 de zile.</p>
      <label class="lbl">ID videoclip Cloudflare Stream<input id="reel-cfuid" class="inp" placeholder="ex: 5d5bc37ffcf54c9b82e996823bdd9ef1" /></label>
      <label class="lbl">Titlu scurt (opțional)<input id="reel-title" class="inp" placeholder="ex: Duminica Floriilor la Catedrală" /></label>
      <div class="row"><button class="btn primary grow" data-act="reel-save">Salvează</button><button class="btn grow" data-act="reel-add-close">Renunță</button></div>
      ${S.reelErr ? `<p class="err">${esc(S.reelErr)}</p>` : ""}
    </div>
  </div>`;
}

async function saveReel() {
  const cfUid = (document.getElementById("reel-cfuid") || {}).value?.trim();
  const title = (document.getElementById("reel-title") || {}).value?.trim() || null;
  if (!cfUid) { S.reelErr = "Pune ID-ul videoclipului."; render(); return; }
  const expires = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString();
  const { error } = await sb.from("reels").insert({ uid: S.uid, cf_uid: cfUid, title, expires_at: expires });
  if (error) { S.reelErr = errText(error, "Nu s-a salvat."); render(); return; }
  S.reelAddOpen = false; S.reelErr = ""; S.reelIdx = 0;
  await loadReels();
  toast("Reel adăugat!");
}

async function deleteReel(id, cfUid) {
  await sb.from("reels").delete().eq("id", id);
  // Opțional: poți apela o Edge Function să șteargă și din Cloudflare Stream
  S.confirm = null; S.reelIdx = 0;
  await loadReels();
  toast("Reel șters.");
}

/* ---- Ecranul „Azi”: salutul, programul parohiei tale și cele patru carduri ale zilei ---- */
const HOME_IC = {
  book: '<path d="M6 4h11a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z"/><path d="M8.5 8h6M8.5 11.5h6"/>',
  sun: '<circle cx="12" cy="12" r="3.2"/><path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M6 6l1.4 1.4M16.6 16.6L18 18M6 18l1.4-1.4M16.6 7.4L18 6"/>',
  quiz: '<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1.1.9-1.1 1.6v.4"/><circle cx="12" cy="16.6" r=".6" fill="currentColor"/>',
  heart: '<path d="M12 19.5s-7.5-4.4-7.5-9.6A4.1 4.1 0 0 1 12 7.6a4.1 4.1 0 0 1 7.5 2.3c0 5.2-7.5 9.6-7.5 9.6z"/>',
  church: '<path d="M12 3v4M10.5 4.5h3"/><path d="M7 21v-8l5-4 5 4v8"/><path d="M4 21h16"/><path d="M10.5 21v-3.5a1.5 1.5 0 0 1 3 0V21"/>'
};
const hIcon = k => `<svg class="hc-ic" viewBox="0 0 24 24" aria-hidden="true">${HOME_IC[k]}</svg>`;
// Parohia aleasă în profil (câmpul „Parohia”), găsită în lista de biserici. Se potrivește după „nume · hram”, după nume sau după hram.
function myParish() {
  const raw = String((S.me && S.me.parohie) || "").trim(); if (!raw || !S.lit.length) return null;
  const nk = s => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "");
  const t = nk(raw);
  return S.lit.find(p => nk(parishLabel(p)) === t) || S.lit.find(p => nk(p.nume) === t) || S.lit.find(p => nk(p.hram) === t)
    || S.lit.find(p => nk(p.nume).length > 5 && t.includes(nk(p.nume))) || null;
}
function firstName() {
  const n = String((S.me && S.me.name) || "").trim().split(/\s+/);
  return n.length > 1 ? n[n.length - 1] : n[0] || "";   // în profil: „Nume Prenume”
}
function greetCard() {
  const fn = firstName(), now = new Date();
  const zi = now.toLocaleDateString(LOC(), { weekday: "long", day: "numeric", month: "long" }).toLowerCase();
  const c = S.calLoaded && !S.calErr ? curCal()[dayKey(now)] : null;
  let sf = null; try { if (c) { const it = saintItems(c); sf = (it.filter(x => !x.latin)[0] || it[0] || {}).nume || null; } } catch (e) { }
  return `<section class="hello"><h2>Lăudat să fie Iisus${fn ? ", " + esc(fn) : ""}</h2><div class="today">Astăzi este ${esc(zi)}</div>${sf ? `<div class="today" style="margin-top:4px">Biserica celebrează pe Sfântul: <b>${esc(sf)}</b></div>` : ""}</section>`;
}
// Slujbele unei parohii în următoarele zile (din programul ei), de acum înainte.
function parishNext(p, days, max) {
  const now = new Date(), nowMin = now.getHours() * 60 + now.getMinutes(), out = [];
  for (let i = 0; i < days && out.length < max; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    const day = [];
    (p.program || []).forEach(r => { if (!daysOf(r, d)) return; startMinutes(r).forEach(m => { if (i === 0 && m < nowMin) return; day.push({ d, i, min: m, slujba: r.slujba || "Slujbă", link: rowLink(r) }); }); });
    day.sort((a, b) => a.min - b.min).forEach(x => out.length < max && out.push(x));
  }
  return out;
}
function parishHome() {
  if (!S.litLoaded) return `<section class="card stack hcard"><div class="hc-lab">${hIcon("church")}Programul parohiei</div><div class="muted small">Se încarcă programul…</div></section>`;
  const p = myParish();
  const dayLab = x => x.i === 0 ? "Azi" : x.i === 1 ? "Mâine" : cap(ZD(x.d.getDay()).toLowerCase()) + " " + x.d.getDate() + " " + MD(x.d.getMonth());
  if (p) {
    const items = parishNext(p, 31, 4);
    const rows = items.map(x => { const inner = `<span class="pn-d">${esc(dayLab(x))}</span><span class="tl-t">${hhmm(x.min)}</span><span class="pn-s">${esc(x.slujba)}</span>`;
      return x.link ? `<a class="pn-row place-link" href="${esc(x.link)}" target="_blank" rel="noopener nofollow">${inner}</a>` : `<div class="pn-row">${inner}</div>`; }).join("");
    return `<section class="card stack hcard" aria-label="Programul parohiei tale"><div class="hc-lab">${hIcon("church")}Parohia mea</div>
      <a class="place-link" href="${esc(placeUrl(p))}" target="_blank" rel="noopener"><div class="hc-title">${esc(p.hram)}</div><div class="muted small">${esc(p.nume)}${p.adresa ? " · " + esc(p.adresa) : ""}</div></a>
      ${items.length ? `<div class="pn">${rows}</div>` : `<p class="muted small" style="margin:0">Parohia ta nu are slujbe trecute în program pentru zilele următoare.</p>`}
      <div class="row" style="gap:8px"><button class="btn ghost small" data-act="tab" data-k="liturgy" style="padding-left:0">Toate Liturghiile →</button><span class="grow"></span><button class="btn ghost small" data-act="pick-parish">Schimbă parohia</button></div></section>`;
  }
  const ritTxt = isRC() ? "romano-catolic" : "greco-catolic";
  const had = String((S.me && S.me.parohie) || "").trim();
  return `<section class="card stack hcard" aria-label="Programul liturgic"><div class="hc-lab">${hIcon("church")}Programul ${ritTxt}</div>
    <div class="hc-note">${had ? `Nu găsim parohia „${esc(had)}” în lista noastră.` : "Încă nu ți-ai ales parohia."} Actualizează-ți parohia în profil ca să vezi aici programul exact al parohiei tale. Până atunci, iată programul general pe ritul ${ritTxt}.</div>
    <button class="btn primary small" data-act="pick-parish" style="align-self:flex-start">Alege parohia</button>
    ${homeNext7()}
    <button class="btn ghost small" data-act="tab" data-k="liturgy" style="align-self:flex-start;padding-left:0">Toate Liturghiile →</button></section>`;
}
// Seria de zile la rând în care ai deschis jocul din „Întrebarea zilei” (păstrată pe telefon).
const QUIZ_KEY = () => "nika-quiz-days-" + (S.uid || "guest");
function quizDays() { try { return JSON.parse(localStorage.getItem(QUIZ_KEY()) || "[]"); } catch (e) { return []; } }
function quizStreak() {
  const set = new Set(quizDays()); let n = 0, d = new Date();
  if (!set.has(dayKey(d))) d = addDays(d, -1);           // seria nu se rupe până nu trece și ziua de azi
  while (set.has(dayKey(d))) { n++; d = addDays(d, -1); }
  return n;
}
function quizMark() { try { const a = quizDays(), k = dayKey(new Date()); if (!a.includes(k)) { a.push(k); localStorage.setItem(QUIZ_KEY(), JSON.stringify(a.slice(-60))); } } catch (e) { } }
// Câți oameni (alții decât tine) s-au rugat pentru cererile tale de rugăciune.
function prayedForMe() {
  if (!approved() || !S.feedLoaded) return null;
  const mine = S.posts.filter(p => p.kind === "prayer" && p.author === S.uid);
  if (!mine.length) return { n: 0, has: false };
  const who = new Set(); mine.forEach(p => (p.reactions || []).forEach(r => { if (r.user_id && r.user_id !== S.uid) who.add(r.user_id); }));
  return { n: who.size, has: true };
}

/* ---------------- Audio: Apostolul și Evanghelia zilei (YouVersion / Bible.com, NTR) ---------------- */
const YV_VER = 126, YV_ABBR = "NTR";   // Noua Traducere Românească pe Bible.com
const YV_USFM = { Mt: "MAT", Mc: "MRK", Lc: "LUK", In: "JHN", FA: "ACT", Fp: "ACT", Rom: "ROM", "1Cor": "1CO", "2Cor": "2CO", Gal: "GAL", Ef: "EPH", Fil: "PHP", Col: "COL", "1Tes": "1TH", "2Tes": "2TH", "1Tim": "1TI", "2Tim": "2TI", Tit: "TIT", Flm: "PHM", Evr: "HEB", Iac: "JAS", "1Pt": "1PE", "2Pt": "2PE", "1In": "1JN", "2In": "2JN", "3In": "3JN", Iuda: "JUD", Ap: "REV", Apoc: "REV" };
let _yvItems = [];
function yvParse(ref) {
  const m = String(ref || "").trim().match(/^(\d?[A-Za-zĂÎÂȘȚăîâșț]+)\s*(\d+)?/);
  if (!m || !YV_USFM[m[1]]) return null;
  const one = ["Iuda", "Flm", "2In", "3In"].includes(m[1]);   // cărți cu un singur capitol: „Iuda 3-8” = capitolul 1
  return { book: YV_USFM[m[1]], ch: one ? 1 : +(m[2] || 1) };
}
function yvItemsFor(c) {
  if (!c) return [];
  const raw = isRC()
    ? readingLabels(c.lecturi).map(x => ({ label: x.label, ref: x.abbr, full: x.full }))
    : [...(c.apostol || []).slice(0, 1).map(r => ({ label: "Apostolul", ref: r })), ...(c.evanghelie || []).slice(0, 1).map(r => ({ label: "Evanghelia", ref: r }))];
  return raw.map(x => { const p = yvParse(x.ref); return p ? { label: x.label, full: x.full || fullRef(x.ref), url: `https://www.bible.com/audio-bible/${YV_VER}/${p.book}.${p.ch}.${YV_ABBR}` } : null; }).filter(Boolean);
}
// Player persistent: iframe-ul rămâne în pagină (în afara #app, care se redesenează), deci audio-ul merge mai departe
// când închizi fereastra (se micșorează într-o bară mică) și când te plimbi prin aplicație.
let _yvList = [], _yvCur = null, _yvRoot = null;
function yvTabsHtml() { return _yvList.map((x, i) => `<button type="button" class="yv-tab${_yvCur && x.url === _yvCur.url ? " on" : ""}" data-yv="tab" data-i="${i}">${esc(x.label)}</button>`).join(""); }
function yvEnsure() {
  if (_yvRoot) return;
  const r = document.createElement("div"); r.id = "yv-root"; r.className = "yv-root";
  r.innerHTML = `<div class="yv-modal" id="yv-modal" data-yv="min-bg" role="dialog" aria-label="Audio YouVersion"><div class="yv-sheet">
      <div class="yv-head"><span class="yv-brand"><span class="yv-logo" id="yv-logo">YouVersion</span><span class="yv-sub">Bible.com · NTR</span></span>
        <span class="yv-btns"><button type="button" class="yv-x" data-yv="min" aria-label="Micșorează, audio continuă">⌄</button><button type="button" class="yv-x" data-yv="stop" aria-label="Oprește și închide">✕</button></span></div>
      <div class="yv-tabs" id="yv-tabs"></div><div class="yv-ref" id="yv-ref"></div>
      <iframe class="yv-frame" id="yv-frame" title="Audio YouVersion" allow="autoplay; encrypted-media" referrerpolicy="no-referrer"></iframe>
      <a class="yv-link" id="yv-link" target="_blank" rel="noopener">Dacă nu pornește aici, ascultă pe Bible.com ↗</a>
      <p class="yv-note">Dacă apare mesajul cu cookie-uri, apasă OK, apoi Play. Poți micșora fereastra (⌄) și audio continuă cât timp navighezi în aplicație.</p></div></div>
    <div class="yv-mini" id="yv-mini"><button type="button" class="yv-mini-main" data-yv="max"><span class="yv-mini-t" id="yv-mini-t"></span><span class="yv-mini-s">YouVersion · atinge pentru player</span></button><button type="button" class="yv-x" data-yv="stop" aria-label="Oprește și închide">✕</button></div>`;
  document.body.appendChild(r); _yvRoot = r;
  const im = new Image(); im.onload = () => { const l = document.getElementById("yv-logo"); if (l) { l.textContent = ""; im.alt = "YouVersion"; im.className = "yv-img"; l.appendChild(im); } }; im.src = "icons/youversion.png";
}
function yvSelect(it) {
  yvEnsure();
  const f = document.getElementById("yv-frame");
  if (!_yvCur || _yvCur.url !== it.url) { _yvCur = it; if (f) f.src = it.url; }   // alt capitol = încărcare nouă; același = nu se oprește audio
  document.getElementById("yv-tabs").innerHTML = yvTabsHtml();
  document.getElementById("yv-ref").textContent = it.full;
  document.getElementById("yv-link").href = it.url;
  document.getElementById("yv-mini-t").textContent = it.label + " · " + it.full;
}
function yvShow(on) { if (!_yvRoot) return; _yvRoot.classList.toggle("yv-min", !on); document.body.classList.toggle("yv-on", on); }
function yvStop() { if (!_yvRoot) return; _yvRoot.remove(); _yvRoot = null; _yvCur = null; document.body.classList.remove("yv-on"); }
document.addEventListener("click", e => {
  const t = e.target.closest && e.target.closest("[data-yv]"); if (!t) return;
  const k = t.dataset.yv;
  if (k === "min-bg") { if (e.target === t) yvShow(false); return; }
  if (k === "open") { _yvList = _yvItems.slice(); const it = (_yvCur && _yvList.find(x => x.url === _yvCur.url)) || _yvList[0]; if (it) { yvSelect(it); yvShow(true); } }
  else if (k === "tab") { const it = _yvList[+t.dataset.i || 0]; if (it) yvSelect(it); }
  else if (k === "min") yvShow(false);
  else if (k === "max") yvShow(true);
  else if (k === "stop") yvStop();
});
function todayCards() {
  const c = S.calLoaded && !S.calErr ? curCal()[dayKey(new Date())] : null;
  let gospel = "";
  if (c) { if (isRC()) { const g = readingLabels(c.lecturi).find(x => x.label === "Evanghelia"); gospel = g ? g.full : ""; } else gospel = (c.evanghelie || [])[0] ? fullRef(c.evanghelie[0]) : ""; }
  const sf = c ? saintItems(c).filter(s => !s.latin)[0] || saintItems(c)[0] : null;
  const open = S.homeOpen;
  const card = (k, ic, lab, title, sub, extra, act) => `<button class="card hcard tcard${open === k ? " on" : ""}" data-act="${act || "home-open"}" data-k="${k}" aria-expanded="${open === k}">
      <span class="tc-main"><span class="hc-lab">${hIcon(ic)}${lab}</span><span class="hc-title">${esc(title)}</span>${sub ? `<span class="hc-sub">${esc(sub)}</span>` : ""}</span>${extra || ""}</button>`;
  // Apăsarea deschide direct textul Evangheliei de azi (Agenda liturgică), fără pas intermediar.
  const gsub = gospel ? gospel + " · citește în 2 minute" : "Citește în 2 minute, cu linkul către text.";
  let h = `<a class="card hcard tcard" href="${esc(agendaUrl(new Date()))}" target="_blank" rel="noopener" style="text-decoration:none;color:inherit;cursor:pointer" aria-label="Evanghelia de azi, se deschide textul"><span class="tc-main"><span class="hc-lab">${hIcon("book")}Lectura zilei</span><span class="hc-title">Evanghelia de azi</span><span class="hc-sub">${esc(gsub)}</span></span></a>`;
  _yvItems = yvItemsFor(c);
  if (_yvItems.length) h += `<button type="button" class="card hcard tcard yv-open" data-yv="open"><span class="tc-main"><span class="hc-lab">${hIcon("book")}Audio</span><span class="hc-title">Ascultă Apostolul și Evanghelia</span><span class="hc-sub">Se redă aici · Noua Traducere Românească · YouVersion</span></span></button>`;
  h += card("saints", "sun", "Sfântul zilei", sf ? sf.nume : "Viața sfântului de azi", "Pe scurt, cu un gând pentru ziua de azi.");
  if (open === "saints") h += `<div class="hopen">${c && S.slujbeView && !S.editDay ? slujbeView(true) : c ? saints(true) : readings()}</div>`;
  const st = quizStreak();
  h += `<div class="card hcard tcard qz"><span class="tc-main"><span class="hc-lab">${hIcon("quiz")}Întrebarea zilei</span><span class="hc-title">O întrebare din joc</span><span class="hc-sub">${st ? `Seria ta: ${st} ${st === 1 ? "zi" : "zile la rând"}` : "Joacă azi și începe o serie"}</span></span><button class="btn tc-play" data-act="quiz-play">Joacă</button></div>`;
  const pr = prayedForMe();
  if (pr) {
    const t = !pr.has ? "Ai o intenție de rugăciune?" : pr.n === 0 ? "Cererea ta așteaptă rugăciunea comunității" : pr.n === 1 ? "O persoană s-a rugat pentru cererea ta" : `${pr.n} persoane s-au rugat pentru cererea ta`;
    h += card("prayers", "heart", "Rugăciune", t, pr.has ? "" : "Scrie-o în Comunitate și ceilalți se vor ruga pentru tine.", "", "home-pray");
  }
  return `<div class="tcards">${h}</div>`;
}
// Cât se încarcă programul, arătăm un schelet de aceeași înălțime (fără text care apare și dispare), maximum 4 secunde.
function homeSkeleton() {
  if (!S._skT) S._skT = setTimeout(() => { S._skT = null; render(); }, Math.max(60, 4000 - performance.now()));
  return `<div class="sk" style="height:64px"></div><div class="sk" style="height:320px"></div><div class="sk" style="height:96px"></div>`;
}
// Textul slujbei (Utrenia / Vecernia) pentru story-uri: mai intai textul salvat in aplicatie pentru ziua respectiva, altfel Mineiul (prin /minei-text). Vecernia din ziua X = Mineiul zilei X+1.
const _slTxt = {};
function slujbaTextFor(tip, day) {
  tip = tip === "vecernie" ? "vecernie" : "utrenie";
  try {
    const c = curCal()[dayKey(day)];
    if (c) {
      const re = tip === "vecernie" ? /vecerni/i : /utreni/i;
      const items = splitVieti(c).slj.filter(v => re.test(String(v.nume || "") + " " + String(v.text || "").slice(0, 40)));
      const t = items.map(v => String(v.text || "").trim()).filter(Boolean).join("\n\n");
      if (t) return Promise.resolve(t);
    }
  } catch (e) { }
  const td = tip === "vecernie" ? addDays(day, 1) : day, key = tip + dayKey(td);
  if (_slTxt[key]) return _slTxt[key];
  const get = q => fetch("/minei-text?" + q, { credentials: "omit" }).then(r => r.ok ? r.json() : Promise.reject()).then(j => (j && j.text) ? String(j.text) : "");
  const lnk = slujbaLink(tip, day);
  const p = (lnk ? get(lnk.slice(lnk.indexOf("?") + 1)).catch(() => "") : Promise.resolve(""))
    .then(t => t || get("t=" + tip + "&m=" + (td.getMonth() + 1) + "&d=" + td.getDate()))
    .catch(() => "")
    .then(t => { if (!t) delete _slTxt[key]; return t; });
  _slTxt[key] = p; return p;
}
// Punte pentru povesti-nika.js (Poveștile zilei): modulul nu vede funcțiile din acest fișier decât prin ea.
window.NikaCtx = { slujbaTextFor, S, curCal, isRC, readingLabels, fullRef, saintItems, siteLink, toast, sb, approved, isAdmin, nameOf, avatar };
function storiesRow() { try { return window.NikaStories ? window.NikaStories.row() : ""; } catch (e) { return ""; } }
function home() {
  if ((!S.litLoaded || (!S.progLoaded && !S.progMissing)) && performance.now() < 4000) return homeSkeleton();
  if (guest()) return storiesRow() + programCard() + importanteHome() + readingsAndSaints() + nearbyChurches() + guestHome();
  if (!approved()) { try { localStorage.setItem("nika-pend-" + S.uid, "1"); } catch (e) { } }
  if (S.tab === "readings" && !S.homeOpen) S.homeOpen = "readings";
  if (S.tab === "saints" && !S.homeOpen) S.homeOpen = "saints";
  return (approved() ? composer(["post", "event"]) : "") + storiesRow() + programCard() + todayCards() + importanteHome() + (approved() ? "" : statusCard()) + nearbyChurches() + (approved() ? fromCommunity() : "");
}
function membersOnly(what) {
  if (guest()) return `<section class="card stack"><h2>${what} sunt doar pentru membri</h2><p class="muted" style="margin:0">Se văd cu cont. Programul liturgic, lecturile și sfinții zilei rămân deschise pentru oricine.</p><div class="row"><button class="btn primary grow" data-act="go-auth" data-k="signup">Cont nou</button><button class="btn grow" data-act="go-auth" data-k="login">Intră în cont</button></div></section>`;
  return statusCard() || `<div class="note">${what} sunt disponibile după ce contul tău e aprobat de administrator.</div>`;
}
// Zidul cu postările oamenilor: pe Acasă, după program și anunțurile importante. Rugăciunile sunt în Comunitate.
function wall() {
  if (S.filter !== "event" && S.filter !== "suggestion") S.filter = "all";
  let h = (S.filter === "all" ? prayerTiles() : "") + `<section class="stack wall-compact"><h3 style="margin:0">Din comunitate</h3><div class="chips">${[["all", "Toate"], ["event", "Evenimente"], ["suggestion", "Sugestii"]].map(([k, l]) => `<button class="chip-btn" data-act="filter" data-k="${k}" aria-pressed="${S.filter === k}">${l}</button>`).join("")}</div>`;
  if (S.filter === "event") h += `<p class="muted small" style="margin:0">Liturghii la sărbători, Vecernie, Acatist, pelerinaje, cateheze sau întâlniri de tineret.</p>`;
  if (S.filter === "suggestion") h += `<p class="muted small" style="margin:0">Ai o idee pentru comunitate sau pentru aplicație? Scrie-o aici. Poți posta și anonim: bifează „Postează anonim”. Nu se păstrează nicăieri cine a scris-o, nici măcar administratorul nu poate afla.</p>`;
  h += composer(S.filter === "suggestion" ? ["suggestion"] : ["post", "event"]);
  if (!S.feedLoaded) return h + `<div class="note">Se încarcă postările…</div></section>`;
  let list = S.posts.filter(p => !S.blocks.has(p.author) && p.kind !== "prayer" && (S.filter === "suggestion" ? p.kind === "suggestion" : p.kind !== "suggestion") && (p.visibility !== "friends" || p.author === S.uid || (S.friends && S.friends.has(p.author))));
  if (S.filter === "event") {
    const today = dayKey(new Date());
    list = list.filter(p => p.kind === "event");
    const k = p => p.event_at ? dayKey(new Date(p.event_at)) : "";
    list = [...list.filter(p => k(p) >= today).sort((a, b) => String(a.event_at).localeCompare(String(b.event_at))), ...list.filter(p => k(p) < today)];
  }
  if (!list.length) h += emptyState();
  h += list.map(postCard).join("");
  if (S.feedMore && S.filter === "all") h += `<button class="btn block" data-act="more">Mai multe postări</button>`;
  return h + `</section>`;
}
// Cererile de rugăciune: în Comunitate, după anunțuri.
function isNovena(p) { return !!(p && p.link && p.link.novena); }
function prayers() {
  const nov = S.prSub === "novena";
  const sub = `<div class="seg" role="group" aria-label="Rugăciuni">${[["cereri", "Cereri de rugăciune"], ["novena", "Novena"]].map(([k, l]) => `<button data-act="pr-sub" data-k="${k}" aria-pressed="${(nov ? "novena" : "cereri") === k}">${l}</button>`).join("")}</div>`;
  let h = `<section class="stack">${sub}<h3 style="margin:0">${nov ? "Novena" : "Cereri de rugăciune"}</h3><p class="muted small" style="margin:0">${nov ? "Intențiile pentru novenă se scriu aici, separat de cererile de rugăciune. Se pot scrie și anonim: bifează „Postează anonim” când scrii." : "Cererile se pot scrie și anonim: bifează „Postează anonim” când scrii. Numele tău nu ajunge la ceilalți membri."}</p>`;
  h += composer(["prayer"]);
  if (!S.feedLoaded) return h + `<div class="note">Se încarcă ${nov ? "novena" : "cererile"}…</div></section>`;
  const list = S.posts.filter(p => !S.blocks.has(p.author) && p.kind === "prayer" && isNovena(p) === nov && (p.visibility !== "friends" || p.author === S.uid || (S.friends && S.friends.has(p.author))));
  if (!list.length) h += nov ? `<div class="card empty"><h2>Nicio postare la novenă încă</h2><p class="muted">Cine se roagă novena poate scrie aici intenția, iar ceilalți apasă „Mă rog".</p></div>` : `<div class="card empty"><h2>Nicio cerere de rugăciune încă</h2><p class="muted">Când cineva are nevoie de rugăciune, o scrie aici, iar ceilalți apasă „Mă rog".</p></div>`;
  h += list.map(postCard).join("");
  if (S.feedMore) h += `<button class="btn block" data-act="more">${nov ? "Mai multe" : "Mai multe cereri"}</button>`;
  return h + `</section>`;
}
function emptyState() {
  if (S.filter === "suggestion") return `<div class="card empty"><h2>Nicio sugestie încă</h2><p class="muted">Prima poate fi a ta. Poți scrie și anonim.</p></div>`;
  if (S.filter === "event") return `<div class="card empty"><h2>Niciun eveniment programat</h2><p class="muted">Sfânta Liturghie la o sărbătoare, Vecernie, Acatist, Paraclis, pelerinaje, cateheze sau întâlniri de tineret.</p></div>`;
  return `<div class="card empty"><h2>Lăudat să fie Isus Cristos!</h2><p class="muted">Bun venit în NIKA, Online Christian Community. Scrie prima postare.</p></div>`;
}
// Textul casetei de postare: una din 3 formulări, aleasă la fiecare deschidere a aplicației (rămâne la fel cât timp e deschisă)
const SHARE_PH = ["Ce ai dori să împărtășești cu comunitatea?", "Ce îți stă pe inimă să spui comunității?", "Ce lumină vrei să dăruiești comunității azi?"][Math.floor(Math.random() * 3)];
function composer(kinds) {
  kinds = kinds || ["post", "event", "prayer"];
  const only = kinds.length === 1 && kinds[0] === "prayer";
  const onlySg = kinds.length === 1 && kinds[0] === "suggestion";
  const onlyEv = kinds.length === 1 && kinds[0] === "event";
  if (!S.composing || !kinds.includes(S.kind)) {
    const ph = only ? (S.prSub === "novena" ? "Scrie la novenă…" : "Scrie o cerere de rugăciune…") : onlySg ? "Scrie o sugestie…" : onlyEv ? "Anunță un eveniment…" : SHARE_PH;
    const quick = kinds.includes("post") && kinds.length > 1 ? `<div class="fb-quick"><button type="button" data-act="compose-photo">📷 Poză</button><button type="button" data-act="compose-video">🎬 Video</button><button type="button" data-act="compose" data-k="event">📅 Eveniment</button></div>` : "";
    return `<section class="card fb-compose"><button type="button" class="fb-open" data-act="compose" data-k="${kinds[0]}">${avatar(S.uid, false)}<span class="fb-pill">${ph}</span></button>${quick}</section>`;
  }
  const k = S.kind;
  return `<section class="card stack" aria-label="Postare nouă">
    ${kinds.length > 1 ? `<div class="seg" role="group" aria-label="Tip postare">${kinds.map(v => `<button data-act="kind" data-k="${v}" aria-pressed="${k === v}">${KINDS[v]}</button>`).join("")}</div>` : ""}
    <textarea id="c-text" data-keep maxlength="20000" placeholder="${k === "prayer" ? (S.prSub === "novena" ? "Intenția ta pentru novenă" : "Pentru ce să ne rugăm?") : k === "suggestion" ? "Ce sugestie ai pentru comunitate sau pentru aplicație?" : k === "event" ? "Ce se întâmplă? Scrie câteva detalii." : SHARE_PH}"></textarea>
    ${k === "event" ? `<div class="row"><label class="f grow">Data și ora<input type="datetime-local" id="c-when" data-keep></label><label class="f grow">Locul<input type="text" id="c-where" data-keep maxlength="120" list="parohii" placeholder="Alege parohia sau scrie locul"></label></div>` : ""}
    ${S.linkPrev && S.linkOff !== S.linkPrev.url ? `<div class="${S.linkPrev.loading ? "lp-loading" : ""}">${linkCard(S.linkPrev.data, true)}</div>` : ""}
    ${(k === "prayer" || k === "suggestion") && !S.noLinkCol ? `<label class="check anon-opt"><input type="checkbox" id="c-anon" ${S.anon ? "checked" : ""}> <span><b>Postează anonim.</b> ${k === "suggestion" ? "Nu se păstrează nicăieri cine a scris-o: nici ceilalți membri, nici administratorul nu pot afla. Nu o vei mai putea șterge tu." : "Numele tău nu apare și nu ajunge la ceilalți membri. Doar administratorul poate vedea cine a scris."}${S.photo ? " Postările anonime nu pot avea poză." : ""}</span></label>` : ""}
    ${S.photo ? `<div class="photo-prev"><img src="${esc(S.photo.url)}" alt="Poza aleasă"><button data-act="rm-photo" aria-label="Scoate poza">×</button></div>` : ""}
    ${S.formErr ? `<div class="err">${esc(S.formErr)}</div>` : ""}
    ${S.video ? `<div class="photo-prev video-prev"><video src="${esc(S.video.url)}" controls playsinline style="max-width:100%;max-height:200px;border-radius:8px;background:#000"></video><button data-act="rm-video" aria-label="Scoate videoclipul">×</button></div>` : ""}
    ${S.videoErr ? `<div class="err">${esc(S.videoErr)}</div>` : ""}
    <div class="row">${(k === "prayer" || k === "suggestion") && S.anon ? "" : `<button class="btn" data-act="pick-photo" ${S.video ? "disabled" : ""}>Adaugă poză</button><button class="btn" data-act="pick-video" ${S.photo ? "disabled" : ""}>${S.videoUploading ? "Se încarcă…" : "Adaugă video"}</button>`}<span class="grow"></span><button class="btn ghost" data-act="compose-cancel">Renunț</button><button class="btn primary" data-act="publish" ${S.busy || S.videoUploading ? "disabled" : ""}>${S.busy ? "Se publică…" : "Publică"}</button></div>
  </section>`;
}
function eventBlock(p) {
  if (!p.event_at) return "";
  const d = new Date(p.event_at); if (isNaN(d)) return "";
  const past = dayKey(d) < dayKey(new Date());
  const day = d.toLocaleDateString(LOC(), { weekday: "long" }); const t = d.toLocaleTimeString(LOC(), { hour: "2-digit", minute: "2-digit" });
  return `<div class="ev ${past ? "past" : ""}"><div class="cal"><div class="m">${MD(d.getMonth())}</div><div class="d">${d.getDate()}</div></div><div class="info"><b>${esc(day)}, ora ${esc(t)}</b>${p.place ? `<div>${esc(p.place)}</div>` : ""}${past ? `<div class="muted">A avut loc</div>` : ""}</div></div>`;
}
function postCard(p) {
  const kind = REACT[p.kind] ? p.kind : "post";
  const rs = p.reactions || [];
  const mine = S.uid ? rs.some(r => r.user_id === S.uid) : false;
  const n = rs.length;
  const nc = (p.comments && p.comments[0] && p.comments[0].count) || 0;
  const open = S.open.has(p.id);
  const realAnon = p.anonim ? (S.anonBy || {})[p.id] : null;
  const canDel = p.author === S.uid || isAdmin() || (realAnon && realAnon === S.uid);
  const pr = S.profiles[p.author];
  const anonNote = !p.anonim ? "" : p.kind === "suggestion" ? `<div class="anon-note">Sugestie anonimă. Nu se știe cine a scris-o.</div>` : realAnon === S.uid ? `<div class="anon-note">Cererea ta anonimă. Ceilalți nu văd cine a scris-o.</div>` : (realAnon && isAdmin()) ? `<div class="anon-note">Scrisă de ${esc(nameOf(realAnon))}. Doar tu, ca administrator, vezi numele.</div>` : "";
  const embUrl = (p.link && p.link.url && !p.link.r2url) ? p.link.url : (!p.link ? firstUrl(p.text) : "");
  const emb = embUrl ? socialEmbed(embUrl) : null;
  let h = `<article class="card post ${kind}${S.flashPost === p.id ? " flash" : ""}" id="post-${esc(p.id)}">
    <div class="who">${avatar(p.author)}<div><div class="nm">${esc(nameOf(p.author))}</div><div class="meta">${esc(rel(p.created_at))}${pr && pr.parohie ? " · " + esc(pr.parohie) : ""}</div>${anonNote}</div><span class="spacer"></span>${kind !== "post" ? `<span class="chip ${kind}">${kind === "prayer" ? "Rugăciune" : kind === "suggestion" ? "Sugestie" : "Eveniment"}</span>` : ""}<button class="fb-dots" data-act="post-menu" data-id="${esc(p.id)}" aria-label="Mai multe opțiuni" aria-expanded="${S.postMenu === p.id}">⋯</button></div>
    ${S.postMenu === p.id && S.confirm !== "p:" + p.id && S.reportOpen !== p.id ? `<div class="fb-menu">${canDel ? `<button class="btn small danger" data-act="del" data-id="${esc(p.id)}">Șterge postarea</button>` : `<button class="btn small" data-act="report" data-id="${esc(p.id)}">Raportează postarea</button>`}<button class="btn ghost small" data-act="post-menu" data-id="${esc(p.id)}">Închide</button></div>` : ""}
    ${eventBlock(p)}
    ${p.image_path ? (S.imgUrls[p.image_path] ? `<img class="pimg" src="${esc(S.imgUrls[p.image_path])}" alt="Poză atașată" loading="lazy">` : `<div class="pimg"></div>`) : ""}
    ${p.text ? (p.text.length > 900 ? `<details class="text-long"><summary><span class="tl-pre">${rich(p.text.slice(0, 520).replace(/\s+\S*$/, "") + "…")}</span><span class="tl-more">Citește tot ▾</span></summary><p class="text" translate="no">${rich(p.text)}</p></details>` : `<p class="text" translate="no">${rich(p.text)}</p>`) : ""}
    ${emb ? embedBlock(p.id, emb, p.link || { url: embUrl }) : ""}
    ${p.link && p.link.url && !emb && !p.image_path && !p.link.r2url ? linkCard(p.link) : ""}
    ${p.link && p.link.r2url ? `<div class="post-video"><button class="video-thumb" data-act="play-video" data-vurl="${esc(p.link.r2url)}" aria-label="Redă videoclipul"><div class="vt-icon">▶</div></button></div>` : ""}
    ${p.link && p.link.url && !emb && p.image_path && !p.link.r2url ? linkCard(p.link) : ""}
    ${n || nc ? `<div class="fb-stats"><span>${n ? `${RE_ICON[kind]} ${n} ${REACT[kind][1]}` : ""}</span>${nc ? `<button type="button" data-act="toggle-c" data-id="${esc(p.id)}">${nc} ${nc === 1 ? "comentariu" : "comentarii"}</button>` : ""}</div>` : ""}
    <div class="fb-bar">
      <button class="fb-act react" data-act="react" data-id="${esc(p.id)}" aria-pressed="${mine}">${RE_ICON[kind]} ${REACT[kind][0]}</button>
      <button class="fb-act" data-act="toggle-c" data-id="${esc(p.id)}" aria-expanded="${open}">💬 Comentează</button>
      ${kind !== "prayer" && kind !== "suggestion" ? `<button class="fb-act" data-act="share-post" data-id="${esc(p.id)}" aria-label="Distribuie în afara aplicației">↗ Distribuie</button>` : ""}
    </div>`;
  if (S.confirm === "p:" + p.id) h += `<div class="confirm">Ștergi definitiv postarea și comentariile ei?<span class="grow"></span><button class="btn danger small" data-act="del-yes" data-id="${esc(p.id)}">Da, șterge</button><button class="btn small" data-act="cancel">Nu</button></div>`;
  if (S.reportOpen === p.id) h += `<div class="reportbox">De ce raportezi?${["Nepotrivit", "Spam sau reclamă", "Jignitor", "Altceva"].map(r => `<button class="btn small" data-act="report-send" data-id="${esc(p.id)}" data-r="${esc(r)}">${r}</button>`).join("")}<button class="btn ghost small" data-act="cancel">Renunț</button></div>`;
  if (open) {
    const cms = S.comments[p.id];
    h += `<div class="comments fb-cm">${!cms ? `<div class="muted small">Se încarcă…</div>` : cms.map(c => `<div class="cm">${avatar(c.author)}<div class="body"><div class="bub"><span class="nm">${esc(nameOf(c.author))}</span><div class="t" translate="no">${rich(c.text)}</div></div>
      <div class="cmeta"><span>${esc(rel(c.created_at))}</span>${S.confirm === "c:" + c.id ? `<span>Ștergi? <button class="linkbtn" data-act="delc-yes" data-id="${esc(c.id)}" data-post="${esc(p.id)}">Da</button> · <button class="linkbtn" data-act="cancel">Nu</button></span>` : (c.author === S.uid || isAdmin() ? `<button class="linkbtn" data-act="delc" data-id="${esc(c.id)}">Șterge</button>` : "")}</div></div></div>`).join("")}
      <form class="cform fb-cform" data-form="comment" data-post="${esc(p.id)}">${avatar(S.uid, false)}<input type="text" id="cm-${esc(p.id)}" data-keep maxlength="1000" placeholder="${p.anonim && realAnon === S.uid ? "Comentariul apare cu numele tău…" : "Scrie un comentariu…"}" aria-label="Comentariu" enterkeyhint="send"><button class="fb-send" aria-label="Trimite comentariul"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11.5 21 3l-8.5 18-2.2-7.3z" fill="currentColor"/></svg></button></form>
    </div>`;
  }
  return h + `</article>`;
}

/* ---------------- CALENDAR ---------------- */
function formatLiturgic(raw) {
  if (!raw) return '';
  // Text simplu: primul rând (dacă e scurt) = titlul mare; restul = paragrafe normale,
  // în același stil (Georgia, normal, fără bold / majuscule / culori) pentru tot textul.
  var s = String(raw).replace(/\r\n?/g, '\n');
  s = s.replace(/ş/g, 'ș').replace(/Ş/g, 'Ș').replace(/ţ/g, 'ț').replace(/Ţ/g, 'Ț');
  var lines = s.split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
  if (!lines.length) return '';
  var out = '';
  if (lines[0].length <= 140) out += '<h3 class="ldoc-title">' + esc(lines.shift()) + '</h3>';
  return out + lines.map(function (l) { return '<p class="ltxt">' + esc(l) + '</p>'; }).join('');
}
function saintItems(c) {
  return (c.sfinti || []).map(s => {
    let t = s.trim(); const latin = /^\[.*\]$/.test(t); if (latin) t = t.slice(1, -1);
    let tag = ""; const m = t.match(/\s*(\*\*|\*)$/); if (m) { tag = m[1] === "**" ? "memorie obligatorie" : "memorie facultativă"; t = t.slice(0, m.index); }
    return { nume: t, latin, tag };
  });
}
function longDate(d) { return d.toLocaleDateString(LOC(), { weekday: "long", day: "numeric", month: "long", year: "numeric" }); }
function dayNav() {
  return `<div class="daynav"><button class="btn" data-act="day" data-k="-1" aria-label="Ziua precedentă">‹</button>
    <div class="dn-mid"><div class="dn-date">${esc(longDate(S.day))}</div>${isToday(S.day) ? `<div class="dn-today">Azi</div>` : `<button class="btn ghost small" data-act="day" data-k="0">Înapoi la azi</button>`}</div>
    <button class="btn" data-act="day" data-k="1" aria-label="Ziua următoare">›</button></div>`;
}
function lastCalDate() { const ks = Object.keys(curCal()).sort(); if (!ks.length) return "—"; const [y, m, d] = ks[ks.length - 1].split("-").map(Number); return new Date(y, m - 1, d).toLocaleDateString(LOC(), { day: "numeric", month: "long" }); }
function missingDay() {
  return `<div class="card empty"><h2>Nu avem încă datele pentru această zi</h2><p class="muted">Calendarul e completat deocamdată până la ${esc(lastCalDate())}.</p>${isRC() ? "" : `<div class="row" style="gap:8px;margin:8px 0">${slujbaBtn("utrenie")}${slujbaBtn("vecernie")}</div>`}${isAdmin() ? `<button class="btn primary" data-act="edit-day">Completează ziua</button>` : ""}</div>`;
}
function readings() {
  if (S.calErr) return `<div class="card empty"><h2>Nu s-a putut încărca calendarul liturgic</h2><p class="muted">Verifică conexiunea la internet și încearcă din nou.</p><button class="btn primary" data-act="reload-cal">Reîncearcă</button></div>`;
  if (!S.calLoaded) return `<div class="note">Se încarcă calendarul…</div>`;
  let h = dayNav();
  if (S.editDay) return h + dayForm();
  const c = curCal()[dayKey(S.day)];
  if (!c) return h + missingDay();
  if (isRC()) return h + readingsRC(c);
  const blockRef = (label, refs) => refs && refs.length ? `<div class="lect"><div class="lab">${label}</div>${refs.map(r => `<div class="ref"><span class="full">${esc(fullRef(r))}</span><span class="abbr">${esc(r)}</span></div>`).join("")}</div>` : "";
  const blockWithText = (label, refs) => {
    if (!refs || !refs.length) return "";
    return refs.map(r => {
      const refId = "lect-" + r.replace(/[^a-zA-Z0-9]/g, "_");
      setTimeout(() => {
        const el = document.getElementById(refId);
        if (!el) return;
        fetch("/lectura-text?ref=" + encodeURIComponent(r))
          .then(res => res.ok ? res.json() : null)
          .then(data => {
            if (!el) return;
            if (data && data.text) {
              el.innerHTML = `<p class="lect-passage">„${esc(data.text)}”</p><p class="lect-versiune muted small" style="margin:0">${esc(verName(data.versiune))}</p>`;
            } else {
              el.innerHTML = `<p class="muted small" style="margin:0">Textul nu a putut fi încărcat.</p>`;
            }
          })
          .catch(() => { if (el) el.innerHTML = `<p class="muted small" style="margin:0">Textul nu a putut fi încărcat.</p>`; });
      }, 0);
      return `<div class="lect"><div class="lab">${label}: <span class="full">${esc(fullRef(r))}</span></div><div id="${esc(refId)}" class="lect-text-loading"><p class="muted small" style="margin:0">Se încarcă…</p></div></div>`;
    }).join("");
  };
  return h + `<section class="card stack">
    ${c.titlu ? `<h2 class="feast">${esc(c.titlu)}</h2>` : `<h2>Lecturile zilei</h2>`}
    ${c.glas ? `<div class="muted small">Glasul ${esc(c.glas)}</div>` : ""}
    <div class="lects">${blockWithText("Apostolul", c.apostol)}${blockWithText("Evanghelia", c.evanghelie)}</div>
    ${(c.apostol || []).length > 1 || (c.evanghelie || []).length > 1 ? `<p class="muted small" style="margin:0">Când sunt două lecturi, prima e a zilei, a doua a sărbătorii.</p>` : ""}
    <a class="btn primary block" href="${esc(agendaUrl(S.day))}" target="_blank" rel="noopener">Citește Apostolul și Evanghelia</a>
    <p class="muted small" style="margin:0">Textul se deschide în Agenda liturgică greco-catolică (Editura Viața Creștină), la ziua aleasă.</p>
    <p class="src">Sursa: ${esc(c.sursa || "nespecificată")}</p>
    ${isAdmin() ? `<div><button class="btn ghost small" data-act="edit-day" style="padding-left:0">Corectează ziua</button></div>` : ""}
  </section>`;
}
function readingLabels(list) {
  const L = list || []; const lastIdx = L.length - 1; let n = 0;
  return L.map((r, i) => {
    const ps = /^Ps\b/.test(r);
    const gospel = i === lastIdx && /^(Mt|Mc|Lc|In)\b/.test(r);
    const label = ps ? "Psalmul responsorial" : gospel ? "Evanghelia" : (++n === 1 ? "Lectura I" : "Lectura a II-a");
    const inner = ps ? r.replace(/^Ps\s+(?=[A-Za-zĂÎÂȘȚăîâșț])/, "") : r;
    const full = ps && inner !== r ? "Cântarea din " + fullRef(inner) : fullRef(r);
    return { label, full, abbr: r };
  });
}
function readingsRC(c) {
  const rcLabels = readingLabels(c.lecturi);
  const rcLectsHtml = rcLabels.map(x => {
    if (/^Ps\b/.test(x.abbr)) {
      // Psalmul responsorial: doar referința, fără fetch
      return `<div class="lect"><div class="lab">${esc(x.label)}</div><div class="ref"><span class="full">${esc(x.full)}</span></div></div>`;
    }
    const refId = "lect-" + x.abbr.replace(/[^a-zA-Z0-9]/g, "_");
    setTimeout(() => {
      const el = document.getElementById(refId);
      if (!el) return;
      fetch("/lectura-text?ref=" + encodeURIComponent(x.abbr))
        .then(res => res.ok ? res.json() : null)
        .then(data => {
          if (!el) return;
          if (data && data.text) {
            el.innerHTML = `<p class="lect-passage">„${esc(data.text)}”</p><p class="lect-versiune muted small" style="margin:0">${esc(verName(data.versiune))}</p>`;
          } else {
            el.innerHTML = `<p class="muted small" style="margin:0">Textul nu a putut fi încărcat.</p>`;
          }
        })
        .catch(() => { if (el) el.innerHTML = `<p class="muted small" style="margin:0">Textul nu a putut fi încărcat.</p>`; });
    }, 0);
    return `<div class="lect"><div class="lab">${esc(x.label)}: <span class="full">${esc(x.full)}</span></div><div id="${esc(refId)}" class="lect-text-loading"><p class="muted small" style="margin:0">Se încarcă…</p></div></div>`;
  }).join("");
  return `<section class="card stack">
    ${c.titlu ? `<h2 class="feast">${esc(c.titlu)}</h2>` : `<h2>Lecturile zilei</h2>`}
    <div class="lects">${rcLectsHtml}</div>
    <a class="btn primary block" href="${esc(agendaUrl(S.day))}" target="_blank" rel="noopener">Citește lecturile zilei</a>
    <p class="muted small" style="margin:0">Textul lecturilor se deschide în Agenda liturgică romano-catolică (Ed. Presa Bună), la ziua aleasă.</p>
    <div class="row" style="gap:8px;margin-top:4px"><a class="btn block grow" href="https://www.ibreviary.com/m2/breviario.php?s=lodi" target="_blank" rel="noopener" style="justify-content:center;text-align:center;text-decoration:none">Laudele</a><a class="btn block grow" href="https://www.ibreviary.com/m2/breviario.php?s=vespri" target="_blank" rel="noopener" style="justify-content:center;text-align:center;text-decoration:none">Vesperele</a></div>
    <p class="muted small" style="margin:0">Laudele (dimineața) și Vesperele (seara) se deschid pe iBreviary, la ziua curentă.</p>
    <p class="src">Sursa: ${esc(c.sursa || "nespecificată")}</p>
    ${isAdmin() ? `<div><button class="btn ghost small" data-act="edit-day" style="padding-left:0">Corectează ziua</button></div>` : ""}
  </section>`;
}
function shareSection(title, text, url) {
  if (!url) url = location.origin + location.pathname;
  if (navigator.share) {
    navigator.share({ title, text, url }).catch(() => {});
  } else {
    try { navigator.clipboard.writeText(text); } catch(e) {}
    toast("Text copiat în clipboard!");
  }
}
function readingsAndSaints() {
  if (S.slujbeView && S.calLoaded && !S.calErr && !S.editDay) return slujbeView();
  const r = readings();
  if (S.calErr || !S.calLoaded || S.editDay || !curCal()[dayKey(S.day)]) return r;
  return r + `<h3 class="sec-h">Sfinții zilei</h3>` + saints(true);
}
// Mineiul (textele Vecerniei si Utreniei) pe slujbe.teologie.net - linkul duce direct la ziua respectiva (ca iBreviary la romano-catolici).
// Cheia: "LL-ZZ" (Mineiul e acelasi in fiecare an). Utrenia din ziua X deschide Mineiul zilei X; Vecernia din ziua X, Mineiul zilei X+1.
// Pentru o zi noua: adauga o linie aici (fisierul paginii + #ancoraoZZ + :~:text= primele cuvinte unice din titlul zilei).
const MINEI_BASE = "https://slujbe.teologie.net/Mineiele-Bisericii-Ortodoxe/";
const MINEI = {
  "10-16": "Mineiul-pe-octombrie/Mineiul-16-31-Octombrie.html#ancorao16:~:text=Mucenic%20Longhin",
  "10-17": "Mineiul-pe-octombrie/Mineiul-16-31-Octombrie.html#ancorao17:~:text=Prooroc%20Osie",
  "10-18": "Mineiul-pe-octombrie/Mineiul-16-31-Octombrie.html#ancorao18:~:text=ZIUA%20A%20OPTSPREZECEA",
  "10-19": "Mineiul-pe-octombrie/Mineiul-16-31-Octombrie.html#ancorao19",
  "10-20": "Mineiul-pe-octombrie/Mineiul-16-31-Octombrie.html#ancorao20",
  "10-21": "Mineiul-pe-octombrie/Mineiul-16-31-Octombrie.html#ancorao21",
  "10-22": "Mineiul-pe-octombrie/Mineiul-16-31-Octombrie.html#ancorao22",
  "10-23": "Mineiul-pe-octombrie/Mineiul-16-31-Octombrie.html#ancorao23",
  "10-24": "Mineiul-pe-octombrie/Mineiul-16-31-Octombrie.html#ancorao24",
  "10-25": "Mineiul-pe-octombrie/Mineiul-16-31-Octombrie.html#ancorao25",
  "10-26": "Mineiul-pe-octombrie/Mineiul-16-31-Octombrie.html#ancorao26",
  "10-27": "Mineiul-pe-octombrie/Mineiul-16-31-Octombrie.html#ancorao27",
  "10-28": "Mineiul-pe-octombrie/Mineiul-16-31-Octombrie.html#ancorao28",
  "10-29": "Mineiul-pe-octombrie/Mineiul-16-31-Octombrie.html#ancorao29",
  "10-30": "Mineiul-pe-octombrie/Mineiul-16-31-Octombrie.html#ancorao30",
  "10-31": "Mineiul-pe-octombrie/Mineiul-16-31-Octombrie.html#ancorao31",
  "11-01": "Mineiul-pe-noiembrie.html#ancora1n",
  "11-02": "Mineiul-pe-noiembrie.html#ancora2n",
  "11-03": "Mineiul-pe-noiembrie.html#ancora3n",
  "11-04": "Mineiul-pe-noiembrie.html#ancora4n",
  "11-05": "Mineiul-pe-noiembrie.html#ancora5n",
  "11-06": "Mineiul-pe-noiembrie.html#ancora6n",
  "11-07": "Mineiul-pe-noiembrie.html#ancora7n",
  "11-08": "Mineiul-pe-noiembrie.html#ancora8n",
  "11-09": "Mineiul-pe-noiembrie.html#ancora9n",
  "11-10": "Mineiul-pe-noiembrie.html#ancora10n",
  "11-11": "Mineiul-pe-noiembrie.html#ancora11n",
  "11-12": "Mineiul-pe-noiembrie.html#ancora12n",
  "11-13": "Mineiul-pe-noiembrie.html#ancora13n",
  "11-14": "Mineiul-pe-noiembrie.html#ancora14n",
  "11-15": "Mineiul-pe-noiembrie.html#ancora15n",
  "11-16": "Mineiul-pe-noiembrie/Mineiul-16-30-Noiembrie.html#ancora16n",
  "11-17": "Mineiul-pe-noiembrie/Mineiul-16-30-Noiembrie.html#ancora17n",
  "11-18": "Mineiul-pe-noiembrie/Mineiul-16-30-Noiembrie.html#ancora18n",
  "11-19": "Mineiul-pe-noiembrie/Mineiul-16-30-Noiembrie.html#ancora19n",
  "11-20": "Mineiul-pe-noiembrie/Mineiul-16-30-Noiembrie.html#ancora20n",
  "11-21": "Mineiul-pe-noiembrie/Mineiul-16-30-Noiembrie.html#ancora21n",
  "11-22": "Mineiul-pe-noiembrie/Mineiul-16-30-Noiembrie.html#ancora22n",
  "11-23": "Mineiul-pe-noiembrie/Mineiul-16-30-Noiembrie.html#ancora23n",
  "11-24": "Mineiul-pe-noiembrie/Mineiul-16-30-Noiembrie.html#ancora24n",
  "11-25": "Mineiul-pe-noiembrie/Mineiul-16-30-Noiembrie.html#ancora25n",
  "11-26": "Mineiul-pe-noiembrie/Mineiul-16-30-Noiembrie.html#ancora26n",
  "11-27": "Mineiul-pe-noiembrie/Mineiul-16-30-Noiembrie.html#ancora27n",
  "11-28": "Mineiul-pe-noiembrie/Mineiul-16-30-Noiembrie.html#ancora28n",
  "11-29": "Mineiul-pe-noiembrie/Mineiul-16-30-Noiembrie.html#ancora29n",
  "11-30": "Mineiul-pe-noiembrie/Mineiul-16-30-Noiembrie.html#ancora30n",
  "12-01": "Mineiul-pe-decembrie.html#ancora1d",
  "12-02": "Mineiul-pe-decembrie.html#ancora2d",
  "12-03": "Mineiul-pe-decembrie.html#ancora3d",
  "12-04": "Mineiul-pe-decembrie.html#ancora4d",
  "12-05": "Mineiul-pe-decembrie.html#ancora5d",
  "12-06": "Mineiul-pe-decembrie.html#ancora6d",
  "12-07": "Mineiul-pe-decembrie.html#ancora7d",
  "12-08": "Mineiul-pe-decembrie.html#ancora8d",
  "12-09": "Mineiul-pe-decembrie.html#ancora9d",
  "12-10": "Mineiul-pe-decembrie.html#ancora10d",
  "12-11": "Mineiul-pe-decembrie/Mineiul-11-20-Decembrie.html#ancora11d",
  "12-12": "Mineiul-pe-decembrie/Mineiul-11-20-Decembrie.html#ancora12d",
  "12-13": "Mineiul-pe-decembrie/Mineiul-11-20-Decembrie.html#ancora13d",
  "12-14": "Mineiul-pe-decembrie/Mineiul-11-20-Decembrie.html#ancora14d",
  "12-15": "Mineiul-pe-decembrie/Mineiul-11-20-Decembrie.html#ancora15d",
  "12-16": "Mineiul-pe-decembrie/Mineiul-11-20-Decembrie.html#ancora16d",
  "12-17": "Mineiul-pe-decembrie/Mineiul-11-20-Decembrie.html#ancora17d",
  "12-18": "Mineiul-pe-decembrie/Mineiul-11-20-Decembrie.html#ancora18d",
  "12-19": "Mineiul-pe-decembrie/Mineiul-11-20-Decembrie.html#ancora19d",
  "12-20": "Mineiul-pe-decembrie/Mineiul-11-20-Decembrie.html#ancora20d",
  "12-21": "Mineiul-pe-decembrie/Mineiul-21-31-Decembrie.html#ancora21d",
  "12-22": "Mineiul-pe-decembrie/Mineiul-21-31-Decembrie.html#ancora22d",
  "12-23": "Mineiul-pe-decembrie/Mineiul-21-31-Decembrie.html#ancora23d",
  "12-24": "Mineiul-pe-decembrie/Mineiul-21-31-Decembrie.html#ancora24d",
  "12-25": "Mineiul-pe-decembrie/Mineiul-21-31-Decembrie.html#ancora25d",
  "12-26": "Mineiul-pe-decembrie/Mineiul-21-31-Decembrie.html#ancora26d",
  "12-27": "Mineiul-pe-decembrie/Mineiul-21-31-Decembrie.html#ancora27d",
  "12-28": "Mineiul-pe-decembrie/Mineiul-21-31-Decembrie.html#ancora28d",
  "12-29": "Mineiul-pe-decembrie/Mineiul-21-31-Decembrie.html#ancora29d",
  "12-30": "Mineiul-pe-decembrie/Mineiul-21-31-Decembrie.html#ancora30d",
  "12-31": "Mineiul-pe-decembrie/Mineiul-21-31-Decembrie.html#ancora31d"
};
function mineiLink(d) { const k = String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); return MINEI[k] ? MINEI_BASE + MINEI[k] : ""; }
// Linkul pentru butonul de slujba: Utrenia -> ziua vizualizata, Vecernia -> ziua urmatoare.
// Utrenia se deschide prin /minei (worker): pagina Mineiului, derulata exact la "LA UTRENIE" din ziua respectiva.
function mineiProxy(d, t) {
  const k = String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); const v = MINEI[k]; if (!v) return "";
  const [path, frag = ""] = v.split("#"); const a = frag.split(":~:")[0];
  return "/minei?t=" + t + "&p=" + encodeURIComponent(path) + "&a=" + encodeURIComponent(a);
}
function slujbaLink(tip, day) { return tip === "vecernie" ? mineiProxy(addDays(day, 1), "vecernie") : mineiProxy(day, "utrenie"); }
// Are ziua text salvat in aplicatie pentru slujba respectiva?
function hasSlujbaText(day, tip) {
  const c = curCal()[dayKey(day)]; if (!c) return false;
  const re = tip === "vecernie" ? /vecerni/i : /utreni/i;
  return splitVieti(c).slj.some(v => re.test(String(v.nume || "") + " " + String(v.text || "").slice(0, 40)));
}
const SLJ_BTN_STYLE = "justify-content:center;text-align:center;padding-top:14px;padding-bottom:14px;font-size:17px;border-color:var(--accent);color:var(--accent)";
// Buton Utrenia/Vecernia: daca ziua nu are text salvat si exista link in Minei, deschide direct Mineiul; altfel deschide textul din aplicatie.
function slujbaBtn(tip) {
  const label = tip === "vecernie" ? "Vecernia" : "Utrenia";
  const link = slujbaLink(tip, S.day);
  return `<button class="btn block grow" data-act="open-${tip}" style="${SLJ_BTN_STYLE}">${label}</button>`;
}
const SLJ_RE = /(utreni|vecerni)/i;
const SLJ_HEAD = /^[^.;:]{0,58}(utreni|vecerni)\w*[^.;:]{0,20}$/i;
function isSlujba(v) { if (!v) return false; if (v.tip === "slujba") return true; const n = String(v.nume || "").trim(); const f = String(v.text || "").trim().split("\n")[0].trim(); return (n.length <= 80 && SLJ_RE.test(n)) || (f.length <= 80 && SLJ_RE.test(f)); }
// Împarte viețile în: sfinți (rămân sub sfinți) și Utrenie/Vecernie (merg în rubrica nouă), inclusiv din trecut.
function splitVieti(c) {
  const lives = [], slj = [];
  (c.vieti || []).forEach((v, idx) => {
    if (isSlujba(v)) { slj.push(v); return; }
    const lines = String(v.text || "").split("\n"); let cut = -1;
    for (let i = 1; i < lines.length; i++) { const t = lines[i].trim(); if (t && t.length <= 60 && SLJ_HEAD.test(t)) { cut = i; break; } }
    if (cut < 0) { lives.push({ v, idx }); return; }
    const head = lines.slice(0, cut).join("\n").trim(), rest = lines.slice(cut).join("\n").trim();
    if (head) lives.push({ v: Object.assign({}, v, { text: head, surse: [] }), idx });
    slj.push(Object.assign({}, v, { text: rest }));
  });
  const rk = v => /vecerni/i.test(String(v.nume || "") + " " + String(v.text || "").slice(0, 40)) ? 0 : 1;
  slj.sort((x, y) => rk(x) - rk(y));
  return { lives, slj };
}
// Vecernia e întotdeauna din ziua curentă vizualizată
function vecerniDay() {
  return S.day;
}
// Pe pagina Azi textele se deschid în cardul „Sfântul zilei”: derulăm acolo, nu sus de tot.
function slujbeScroll() { const el = S.tab === "home" ? document.querySelector(".hopen") : null; if (el) el.scrollIntoView({ block: "start" }); else window.scrollTo({ top: 0 }); }
function slujbeView(noNav) {
  const mode = S.slujbeMode || "both"; // "utrenie" | "vecernie" | "both"
  let h = noNav ? "" : dayNav();
  h += `<div><button class="btn ghost small" data-act="close-slujbe" style="padding-left:0">‹ Înapoi la sfinții zilei</button></div>`;
  if (mode === "utrenie") {
    const c = curCal()[dayKey(S.day)];
    return h + slujbeBlockSingle(c || {}, "utrenie", S.day);
  }
  if (mode === "vecernie") {
    const vd = vecerniDay();
    const c = curCal()[dayKey(vd)];
    return h + slujbeBlockSingle(c || {}, "vecernie", vd);
  }
  // both
  const c = curCal()[dayKey(S.day)];
  return h + (c ? slujbeBlock(c) : missingDay());
}
// Textul din Minei, adus automat (prin /minei-text) cand ziua nu are text salvat in aplicatie. Se tine in memorie.
const _mineiTxt = {};
function mineiLive(tip, forDay) {
  const td = tip === "vecernie" ? addDays(forDay, 1) : forDay;   // Vecernia din ziua X = Mineiul zilei X+1
  const key = tip + dayKey(td);
  if (_mineiTxt[key] && !(_mineiTxt[key].s === "err" && Date.now() - _mineiTxt[key].at > 20000)) return _mineiTxt[key];
  const st = _mineiTxt[key] = { s: "load", text: "" };
  const lnk = slujbaLink(tip, forDay);
  const get = q => fetch("/minei-text?" + q, { credentials: "omit" }).then(r => r.ok ? r.json() : Promise.reject()).then(j => (j && j.text) ? String(j.text) : "");
  const byDate = "t=" + tip + "&m=" + (td.getMonth() + 1) + "&d=" + td.getDate();
  (lnk ? get(lnk.slice(lnk.indexOf("?") + 1)).catch(() => "") : Promise.resolve(""))
    .then(t => t || get(byDate))
    .then(t => { if (t) { st.s = "ok"; st.text = t; } else { st.s = "err"; st.at = Date.now(); } })
    .catch(() => { st.s = "err"; st.at = Date.now(); })
    .then(() => { if (S.slujbeView) render(); });
  return st;
}
function slujbeBlockSingle(c, tip, forDay) {
  const { slj } = splitVieti(c);
  const items = tip === "vecernie"
    ? slj.filter(v => /vecerni/i.test(String(v.nume || "") + " " + String(v.text || "").slice(0, 40)))
    : slj.filter(v => /utreni/i.test(String(v.nume || "") + " " + String(v.text || "").slice(0, 40)));
  const titlu = tip === "vecernie" ? "Vecernia" : "Utrenia";
  const dayLabel = dayKey(forDay) !== dayKey(S.day) ? ` <span class="tag" style="font-size:13px">${forDay.toLocaleDateString(LOC(), { day: "numeric", month: "long" })}</span>` : "";
  const notaVecernie = tip === "vecernie" ? (() => {
    const ziuaSeara = forDay;
    const ziuaUrm = addDays(forDay, 1);
    const optRO = { weekday: "long", day: "numeric", month: "long" };
    const seara = ziuaSeara.toLocaleDateString(LOC(), optRO);
    const urm = ziuaUrm.toLocaleDateString(LOC(), optRO);
    return `<p class="slujbe-nota"><em>În ritul bizantin, ziua liturgică începe la apusul soarelui. De aceea, Vecernia afișată în această zi se slujește în seara de astăzi, dar aparține deja, din punct de vedere liturgic, zilei de mâine.</em><br><span class="muted" style="font-size:13px">Vecernia de ${seara} – slujba de ${urm}.</span></p>` ;
  })() : "";
  const lnk = slujbaLink(tip, forDay);
  const mineiBtn = lnk ? `<div style="padding:0 18px 12px"><a class="btn small" data-minei="1" href="${esc(lnk)}" style="text-decoration:none">Textele din Minei (slujbe.teologie.net)</a></div>` : "";
  if (!items.length) {
    const lv = mineiLive(tip, forDay);
    if (lv && lv.s === "load") return `<section class="slujbe"><h3 class="slujbe-h">${titlu}${dayLabel}</h3>${notaVecernie}<p class="slujbe-empty">Se încarcă textul din Minei…</p></section>`;
    if (lv && lv.s === "ok") return `<section class="slujbe"><h3 class="slujbe-h">${titlu}${dayLabel}</h3>${notaVecernie}<article class="life"><div class="life-body">${formatLiturgic(lv.text)}</div><div class="life-src">Sursa: <a href="${esc(MINEI_BASE)}" target="_blank" rel="noopener">Mineiul, slujbe.teologie.net</a></div></article></section>`;
  }
  if (!items.length) return `<section class="slujbe"><h3 class="slujbe-h">${titlu}${dayLabel}</h3>${notaVecernie}${mineiBtn}<p class="slujbe-empty">${isAdmin() ? `Nu ai adăugat încă textul pentru ${titlu}.` : `Textul pentru ${titlu} va fi adăugat în curând.`}</p>${isAdmin() ? `<div style="padding:0 18px 16px"><button class="btn small" data-act="edit-day" data-k="slujbe">+ Adaugă</button></div>` : ""}</section>`;
  return `<section class="slujbe"><h3 class="slujbe-h">${titlu}${dayLabel}</h3>${notaVecernie}${mineiBtn}${items.map(v => `<article class="life"><div class="life-body">${formatLiturgic(v.text)}</div>${(v.surse || []).length ? `<div class="life-src">Surse: ${v.surse.map(x => safeUrl(x.url) ? `<a href="${esc(safeUrl(x.url))}" target="_blank" rel="noopener">${esc(x.titlu || x.url)}</a>` : esc(x.titlu)).join(" · ")}</div>` : ""}</article>`).join("")}</section>`;
}
function slujbeBlock(c) {
  const { slj } = splitVieti(c);
  const utrenie = slj.filter(v => /utreni/i.test(String(v.nume || "") + " " + String(v.text || "").slice(0, 40)));
  const vecernie = slj.filter(v => /vecerni/i.test(String(v.nume || "") + " " + String(v.text || "").slice(0, 40)));
  const altele = slj.filter(v => !utrenie.includes(v) && !vecernie.includes(v));
  const renderItems = items => items.map(v => `<article class="life"><div class="life-body">${formatLiturgic(v.text)}</div>${(v.surse || []).length ? `<div class="life-src">Surse: ${v.surse.map(x => safeUrl(x.url) ? `<a href="${esc(safeUrl(x.url))}" target="_blank" rel="noopener">${esc(x.titlu || x.url)}</a>` : esc(x.titlu)).join(" · ")}</div>` : ""}</article>`).join("");
  if (!slj.length) return `<section class="slujbe"><h3 class="slujbe-h">Vecernia și Utrenia</h3><p class="slujbe-empty">${isAdmin() ? "Nu ai adăugat încă texte pentru această zi." : "Textele pentru această zi vor fi adăugate în curând."}</p>${isAdmin() ? `<div style="padding:0 18px 16px"><button class="btn small" data-act="edit-day" data-k="slujbe">+ Adaugă Vecernia / Utrenia</button></div>` : ""}</section>`;
  let h = "";
  if (utrenie.length) h += `<section class="slujbe"><h3 class="slujbe-h">Utrenia</h3>${renderItems(utrenie)}</section>`;
  if (vecernie.length) h += `<section class="slujbe"><h3 class="slujbe-h">Vecernia</h3>${renderItems(vecernie)}</section>`;
  if (altele.length) h += `<section class="slujbe"><h3 class="slujbe-h">Vecernia și Utrenia</h3>${renderItems(altele)}</section>`;
  return h;
}
function saints(noNav) {
  if (S.calErr) return `<div class="card empty"><h2>Nu s-a putut încărca calendarul liturgic</h2><p class="muted">Verifică conexiunea la internet și încearcă din nou.</p><button class="btn primary" data-act="reload-cal">Reîncearcă</button></div>`;
  if (!S.calLoaded) return `<div class="note">Se încarcă calendarul…</div>`;
  let h = noNav ? "" : dayNav();
  if (S.editDay) return h + dayForm();
  const c = curCal()[dayKey(S.day)];
  if (!c) h += missingDay();
  else {
    const sfList = saintItems(c).filter(s => !s.latin).map(s => s.nume).join(", ");
    h += `<section class="card stack">
      ${c.titlu ? `<div class="feast-sm">${esc(c.titlu)}</div>` : ""}
      <ul class="saints">${saintItems(c).map(s => `<li class="${s.latin ? "latin" : ""}">${esc(s.nume)}${s.latin ? ` <span class="tag">calendar latin</span>` : ""}${s.tag ? ` <span class="tag">${esc(s.tag)}</span>` : ""}</li>`).join("")}</ul>
      <p class="src">Sursa calendarului: ${esc(c.sursa || "nespecificată")}</p>
      <div style="margin-top:4px">
        ${isRC() ? `<div class="row" style="gap:8px"><a class="btn block grow" href="https://www.ibreviary.com/m2/breviario.php?s=lodi" target="_blank" rel="noopener" style="justify-content:center;text-align:center;padding-top:14px;padding-bottom:14px;font-size:17px;border-color:var(--accent);color:var(--accent);text-decoration:none">Laudele</a><a class="btn block grow" href="https://www.ibreviary.com/m2/breviario.php?s=vespri" target="_blank" rel="noopener" style="justify-content:center;text-align:center;padding-top:14px;padding-bottom:14px;font-size:17px;border-color:var(--accent);color:var(--accent);text-decoration:none">Vesperele</a></div>` : `<div class="row" style="gap:8px">${slujbaBtn("utrenie")}${slujbaBtn("vecernie")}</div>${slujbaLink("utrenie", S.day) || slujbaLink("vecernie", S.day) ? `<p class="muted small" style="margin:6px 0 0">Textele se deschid din Mineiul de pe slujbe.teologie.net, la ziua respectivă.</p>` : ""}`}
      </div>
      ${isAdmin() ? `<div><button class="btn ghost small" data-act="edit-day" style="padding-left:0">Editează sfinții zilei</button></div>` : ""}
    </section>
    ${splitVieti(c).lives.map(({ v, idx }) => `<article class="life" id="life-${idx}"><div class="life-body">${formatLiturgic(v.text)}</div>${(v.surse || []).length ? `<div class="life-src">Surse: ${v.surse.map(x => safeUrl(x.url) ? `<a href="${esc(safeUrl(x.url))}" target="_blank" rel="noopener">${esc(x.titlu || x.url)}</a>` : esc(x.titlu)).join(" · ")}</div>` : ""}<div class="life-share"><button class="btn ghost small" data-act="share-life" data-k="${idx}"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg> Distribuie</button></div></article>`).join("")}
    ${isAdmin() ? `<div class="card admin-hint"><span class="grow">${splitVieti(c).lives.length ? "Poți corecta viețile de mai sus sau adăuga altele." : "Ziua nu are încă viețile sfinților."}</span><button class="btn small" data-act="edit-day" data-k="lives">${splitVieti(c).lives.length ? "Editează viețile" : "Adaugă viețile"}</button></div><div class="card admin-hint"><span class="grow">${splitVieti(c).slj.length ? "Poți corecta textele pentru Vecernia și Utrenia sau adăuga altele." : "Ziua nu are încă texte pentru Vecernia și Utrenia."}</span><button class="btn small" data-act="edit-day" data-k="slujbe">${splitVieti(c).slj.length ? "Editează Vecernia și Utrenia" : "Adaugă Vecernia și Utrenia"}</button></div>` : ""}`;
  }
  const next = [1, 2, 3, 4, 5, 6].map(n => addDays(S.day, n)).filter(d => curCal()[dayKey(d)]);
  if (next.length) h += `<section class="stack"><h3>Zilele următoare</h3><div class="card nextdays" style="padding:4px 0">${next.map(d => { const x = curCal()[dayKey(d)]; return `<button class="nd" data-act="goto-day" data-k="${dayKey(d)}"><span class="nd-d">${esc(d.toLocaleDateString(LOC(), { weekday: "short", day: "numeric", month: "short" }))}</span><span class="nd-s">${esc((x.titlu && !/săptămâna/i.test(x.titlu) ? x.titlu : "") || saintItems(x).filter(s => !s.latin).map(s => s.nume).join("; ") || x.titlu || "")}</span></button>`; }).join("")}</div></section>`;
  return h;
}
const DEF_SRC = "Agenda liturgică greco-catolică 2026 (Editura Viața Creștină)";
const DEF_SRC_RC = "Agenda liturgică romano-catolică 2026 (Ed. Presa Bună)";
function openDayForm(k) {
  const c = curCal()[dayKey(S.day)] || {};
  S.dayDraft = {
    rit: S.rit, titlu: c.titlu || "", glas: c.glas || "", sfinti: (c.sfinti || []).join("\n"),
    apostol: (c.apostol || []).join("\n"), evanghelie: (c.evanghelie || []).join("\n"), lecturi: (c.lecturi || []).join("\n"), sursa: c.sursa || (isRC() ? DEF_SRC_RC : DEF_SRC),
    vieti: (c.vieti || []).filter(v => !isSlujba(v)).map(v => ({ nume: v.nume || "", text: v.text || "", surse: (v.surse || []).map(x => x.url ? `${x.titlu || ""} | ${x.url}` : (x.titlu || "")).join("\n") })),
    slujbe: (c.vieti || []).filter(v => isSlujba(v)).map(v => ({ nume: v.nume || "", text: v.text || "", surse: (v.surse || []).map(x => x.url ? `${x.titlu || ""} | ${x.url}` : (x.titlu || "")).join("\n") }))
  };
  if (k === "lives" && !S.dayDraft.vieti.length) S.dayDraft.vieti.push({ nume: "", text: "", surse: "" });
  if (k === "slujbe" && !S.dayDraft.slujbe.length) S.dayDraft.slujbe.push({ nume: "Vecernia și Utrenia", text: "", surse: "" });
  S.editDay = true; S.formErr = ""; S.freshForm = true; render();
  const target = k === "lives" ? document.getElementById("cd-vn-0") : k === "slujbe" ? document.getElementById("cd-sn-0") : document.querySelector(".day-form");
  if (target) target.scrollIntoView({ block: "center" });
}
const DAY_FIELDS = [["titlu", "cd-titlu"], ["glas", "cd-glas"], ["sfinti", "cd-sfinti"], ["apostol", "cd-ap"], ["evanghelie", "cd-ev"], ["lecturi", "cd-lect"], ["sursa", "cd-src"]];
function syncDayDraft() {
  const D = S.dayDraft; if (!D) return;
  const v = id => { const el = document.getElementById(id); return el ? el.value : undefined; };
  DAY_FIELDS.forEach(([k, id]) => { const x = v(id); if (x !== undefined) D[k] = x; });
  (D.slujbe || []).forEach((l, i) => { const n = v("cd-sn-" + i), t = v("cd-st-" + i), u = v("cd-ss-" + i); if (n !== undefined) l.nume = n; if (t !== undefined) l.text = t; if (u !== undefined) l.surse = u; });
  D.vieti.forEach((l, i) => { const n = v("cd-vn-" + i), t = v("cd-vt-" + i), u = v("cd-vs-" + i); if (n !== undefined) l.nume = n; if (t !== undefined) l.text = t; if (u !== undefined) l.surse = u; });
}
function dayForm() {
  const D = S.dayDraft || { vieti: [], slujbe: [] };
  const lives = D.vieti.map((l, i) => `<div class="life-edit stack">
      <div class="row"><b>Viața ${i + 1}</b><span class="grow"></span>${i > 0 ? `<button class="btn ghost small" data-act="life-up" data-k="${i}" aria-label="Mută mai sus">↑</button>` : ""}<button class="btn ghost small" data-act="life-rm" data-k="${i}">Scoate</button></div>
      <label class="f">Numele sfântului<input type="text" id="cd-vn-${i}" data-keep value="${esc(l.nume)}" placeholder="ex. Sf. m. Calistrat"></label>
      <label class="f">Viața, pe scurt<textarea id="cd-vt-${i}" class="page-edit" data-keep>${esc(l.text)}</textarea></label>
      <label class="f">Surse, câte una pe rând: Titlu | adresa (opțional)<textarea id="cd-vs-${i}" data-keep style="min-height:56px" placeholder="Doxologia | https://doxologia.ro/…">${esc(l.surse)}</textarea></label>
    </div>`).join("");
  const slj = (D.slujbe || []).map((l, i) => `<div class="life-edit stack">
      <div class="row"><b>Text ${i + 1}</b><span class="grow"></span>${i > 0 ? `<button class="btn ghost small" data-act="slj-up" data-k="${i}" aria-label="Mută mai sus">↑</button>` : ""}<button class="btn ghost small" data-act="slj-rm" data-k="${i}">Scoate</button></div>
      <label class="f">Titlu (ex. Vecernia, Utrenia)<input type="text" id="cd-sn-${i}" data-keep value="${esc(l.nume)}" placeholder="ex. Vecernia"></label>
      <label class="f">Textul<textarea id="cd-st-${i}" class="page-edit" data-keep>${esc(l.text)}</textarea></label>
      <label class="f">Surse, câte una pe rând: Titlu | adresa (opțional)<textarea id="cd-ss-${i}" data-keep style="min-height:56px" placeholder="Doxologia | https://doxologia.ro/…">${esc(l.surse)}</textarea></label>
    </div>`).join("");
  const rc = D.rit === "rc";
  return `<section class="card stack day-form"><h2>${curCal()[dayKey(S.day)] ? "Editează ziua" : "Completează ziua"}${rc ? " (calendar romano-catolic)" : " (calendar greco-catolic)"}</h2>
    <label class="f">Titlul zilei (duminică sau sărbătoare, opțional)<input type="text" id="cd-titlu" data-keep value="${esc(D.titlu)}"></label>
    ${rc ? "" : `<label class="f">Glasul (opțional)<input type="text" id="cd-glas" data-keep value="${esc(D.glas)}"></label>`}
    <label class="f">Sfinții zilei, câte unul pe rând ${rc ? "(la final ** = memorie obligatorie, * = memorie facultativă)" : "(cei din calendarul latin între paranteze drepte)"}<textarea id="cd-sfinti" data-keep>${esc(D.sfinti)}</textarea></label>
    ${rc ? `<label class="f">Lecturi, câte una pe rând, în ordine (ex. Iob 1,6-22 · Ps 16 · Lc 9,46-50)<textarea id="cd-lect" data-keep style="min-height:90px">${esc(D.lecturi)}</textarea></label>`
    : `<label class="f">Apostol (ex. Fil 1,1-7)<textarea id="cd-ap" data-keep style="min-height:56px">${esc(D.apostol)}</textarea></label>
    <label class="f">Evanghelie (ex. Lc 4,38-44)<textarea id="cd-ev" data-keep style="min-height:56px">${esc(D.evanghelie)}</textarea></label>`}
    <label class="f">Sursa<input type="text" id="cd-src" data-keep value="${esc(D.sursa)}"></label>
    <h3 style="margin:8px 0 0">Viețile sfinților</h3>
    ${lives || `<p class="muted small" style="margin:0">Ziua nu are încă nicio viață de sfânt.</p>`}
    <button class="btn" data-act="life-add">+ Adaugă viața unui sfânt</button>
    <h3 style="margin:8px 0 0">Vecernia și Utrenia</h3>
    ${slj || `<p class="muted small" style="margin:0">Ziua nu are încă texte pentru Vecernia și Utrenia.</p>`}
    <button class="btn" data-act="slj-add">+ Adaugă text pentru Vecernia / Utrenia</button>
    ${S.formErr ? `<div class="err">${esc(S.formErr)}</div>` : ""}
    <div class="row"><span class="grow"></span><button class="btn" data-act="cancel-day">Renunț</button><button class="btn primary" data-act="save-day" ${S.busy ? "disabled" : ""}>Salvează</button></div></section>`;
}
function lifeAction(act, i) {
  syncDayDraft(); const sl = act.startsWith("slj-"); if (sl && !S.dayDraft.slujbe) S.dayDraft.slujbe = [];
  const L = sl ? S.dayDraft.slujbe : S.dayDraft.vieti; const a = act.slice(sl ? 4 : 5);
  if (a === "add") L.push({ nume: sl ? "Vecernia și Utrenia" : "", text: "", surse: "" });
  else if (a === "rm") L.splice(i, 1);
  else if (a === "up" && i > 0) [L[i - 1], L[i]] = [L[i], L[i - 1]];
  S.freshForm = true; render();
  if (a === "add") { const el = document.getElementById((sl ? "cd-sn-" : "cd-vn-") + (L.length - 1)); if (el) { el.scrollIntoView({ block: "center" }); el.focus({ preventScroll: true }); } }
}
function parseSources(txt) {
  return String(txt || "").split("\n").map(x => x.trim()).filter(Boolean).map(line => {
    const k = line.lastIndexOf("|");
    if (k >= 0) return { titlu: line.slice(0, k).trim(), url: safeUrl(line.slice(k + 1)) };
    if (safeUrl(line)) { let h = line; try { h = new URL(line).hostname.replace(/^www\./, ""); } catch (e) { } return { titlu: h, url: line }; }
    return { titlu: line, url: "" };
  }).map(x => ({ titlu: x.titlu || x.url, url: x.url }));
}

function todayStrip() {
  const now = new Date(); const c = curCal()[dayKey(now)];
  const masses = [];
  S.lit.filter(p => ritOf(p) === (S.rit || "gc")).forEach(p => (p.program || []).forEach(r => { if (daysOf(r, now) && /liturghi/i.test(r.slujba || "")) masses.push({ ora: r.ora, p }); }));
  masses.sort((a, b) => a.ora.localeCompare(b.ora));
  if (!c && !masses.length) return "";
  const main = c ? saintItems(c).filter(s => !s.latin).map(s => s.nume).slice(0, 2).join("; ") : "";
  return `<section class="card today-strip"><div class="ts-lab">Azi, ${esc(new Date().toLocaleDateString(LOC(), { weekday: "long", day: "numeric", month: "long" }))}</div>
    ${c && c.titlu ? `<button class="ts-row" data-act="tab" data-k="readings" data-today="1"><span class="ts-k">Ziua</span><span>${esc(c.titlu)}</span></button>` : ""}
    ${main ? `<button class="ts-row" data-act="tab" data-k="saints" data-today="1"><span class="ts-k">Sfinți</span><span>${esc(main)}</span></button>` : ""}
    ${c && isRC() && (c.lecturi || []).length ? `<button class="ts-row" data-act="tab" data-k="readings" data-today="1"><span class="ts-k">Lecturi</span><span>${esc([c.lecturi[0], c.lecturi.length > 1 ? c.lecturi[c.lecturi.length - 1] : ""].filter(Boolean).join(" · "))}</span></button>` : ""}
    ${c && !isRC() && ((c.apostol || []).length || (c.evanghelie || []).length) ? `<button class="ts-row" data-act="tab" data-k="readings" data-today="1"><span class="ts-k">Lecturi</span><span>${esc([...(c.apostol || []).slice(0, 1), ...(c.evanghelie || []).slice(0, 1)].join(" · "))}</span></button>` : ""}
    ${masses.length ? `<button class="ts-row" data-act="tab" data-k="liturgy"><span class="ts-k">Liturghii</span><span>${esc(masses.slice(0, 4).map(m => m.ora + " " + m.p.nume.replace("Timișoara ", "Tm ")).join(" · "))}${masses.length > 4 ? " …" : ""}</span></button>` : ""}
  </section>`;
}
// Liturghiile care urmează: de la ora de acum (azi), iar dacă azi nu mai sunt, cele de mâine.
// Dacă se știe locația, cea mai potrivită apare prima: cea mai apropiată la care mai poți ajunge la timp.
// Cea mai potrivită = cea mai apropiată dintre primele Liturghii la care mai poți ajunge (cele începând în maximum 20 de minute după prima).
// Estimare: pe jos sub 0,8 km, altfel cu mașina (~25 km/h prin oraș), plus 5 minute de rezervă. Distanța e în linie dreaptă.
function startMinutes(r) {
  const take = t => (String(t || "").match(/\b(?:[01]?\d|2[0-3])[:.][0-5]\d\b/g) || []).map(x => { const [h, m] = x.split(/[:.]/); return +h * 60 + +m; });
  const a = take(r.ora); return a.length ? a : take(r.zile).slice(0, 1);
}
const hhmm = m => String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
const travelMin = d => d < 0.8 ? { m: Math.max(1, Math.round(d * 14.4)), how: "pe jos" } : { m: Math.max(3, Math.round(d * 3.1)), how: "cu mașina" };
function massesOn(date, mine, after) {
  const out = [], seen = new Set();
  S.lit.filter(p => !mine || ritOf(p) === mine).forEach(p => (p.program || []).forEach(r => {
    if (!/liturghi/i.test(r.slujba || "") || !daysOf(r, date)) return;
    startMinutes(r).forEach(m => { const k = p.id + "|" + m; if (m >= after && !seen.has(k)) { seen.add(k); out.push({ min: m, p, slujba: r.slujba }); } });
  }));
  return out.sort((a, b) => a.min - b.min || a.p.nume.localeCompare(b.p.nume, "ro"));
}
function nextSection(now, mine) {
  const nowMin = now.getHours() * 60 + now.getMinutes();
  // Dacă utilizatorul e departe de Timișoara, arată secțiunea globală în loc de lista locală
  if (isFar()) {
    const worldItems = S.world && S.world.status === "done" ? S.world.items : null;
    if (S.world && S.world.status === "loading") {
      return `<section class="card stack" id="next-masses"><h2>Caut biserici catolice lângă tine…</h2><p class="muted small" style="margin:0">Localizare în OpenStreetMap…</p></section>`;
    }
    if (worldItems && worldItems.length) {
      const nearby = worldItems.slice(0, 5);
      return `<section class="card stack" id="next-masses"><h2>Biserici catolice lângă tine</h2>
        <p class="muted small" style="margin:0">Date din OpenStreetMap — confirmă programul la parohie.</p>
        <div class="tl">${nearby.map(x => `<a class="tl-row place-link" href="${esc(placeUrl(x))}" target="_blank" rel="noopener"><span class="tl-t">${esc(fmtKm(x.d))}</span><span><b>${esc(x.name)}</b> ${PIN_HINT}${x.addr ? `<br><span class="muted small">${esc(x.addr)}</span>` : ""}${x.times ? `<br><span class="small">${esc(x.times)}</span>` : ""}</span></a>`).join("")}</div>
        <button class="btn block" data-act="tab" data-k="liturgy">Vezi toate pe hartă →</button></section>`;
    }
    return `<section class="card stack" id="next-masses"><h2>Găsește o biserică lângă tine</h2>
      <p class="muted small" style="margin:0">Ești în afara zonei noastre principale. Căutăm automat bisericile catolice din jurul tău prin OpenStreetMap — valabil oriunde în lume.</p>
      <div class="row"><button class="btn primary grow" data-act="near-go">${S.locBusy ? "Localizez…" : "Găsește lângă mine"}</button><button class="btn grow" data-act="tab" data-k="liturgy">Caută după oraș</button></div></section>`;
  }
  let items = massesOn(now, mine, nowMin - START_GRACE_MIN), date = now, today = true;
  if (!items.length) { date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1); items = massesOn(date, mine, 0); today = false; }
  if (!items.length) return `<section class="card stack" id="next-masses"><h2>Liturghiile care urmează</h2><p class="muted" style="margin:0">Nu avem Liturghii în program pentru azi și mâine.</p></section>`;
  items.forEach(t => {
    t.d = S.here && typeof t.p.lat === "number" && typeof t.p.lng === "number" ? km(S.here, { lat: t.p.lat, lng: t.p.lng }) : null;
    t.until = today ? t.min - nowMin : null;
    if (t.d != null) { t.tr = travelMin(t.d); t.ok = !today || t.until >= t.tr.m + 5; }
  });
  let rec = null;
  if (today && S.here) {
    const ok = items.filter(t => t.d != null && t.ok);
    if (ok.length) rec = ok.filter(t => t.min <= ok[0].min + 20).sort((a, b) => a.d - b.d)[0];
  }
  const ordered = rec ? [rec, ...items.filter(t => t !== rec)] : items;
  const inTxt = u => u < 0 ? "în desfășurare" : u === 0 ? "începe acum" : u < 60 ? `începe în ${u} min` : `începe în ${Math.floor(u / 60)} h${u % 60 ? " " + (u % 60) + " min" : ""}`;
  const row = t => `<a class="tl-row place-link${t === rec ? " rec" : ""}" href="${esc(placeUrl(t.p))}" target="_blank" rel="noopener" aria-label="${esc(hhmm(t.min) + ", " + t.p.nume + " " + t.p.hram + ", deschide pe hartă")}"><span class="tl-t">${hhmm(t.min)}</span><span>${t === rec ? `<span class="rec-lab">Cea mai potrivită pentru tine acum</span><br>` : ""}<b>${esc(t.p.nume)}</b> · ${esc(t.p.hram)} ${PIN_HINT}<br><span class="muted small">${esc(t.slujba)}${t.d != null ? " · " + esc(fmtKm(t.d)) : ""}${t.until != null ? " · " + inTxt(t.until) : ""}${t === rec ? ` · ~${t.tr.m} min ${t.tr.how}` : ""}</span>${t.d != null && !t.ok ? (t.until < 0 ? `<br><span class="small late">A început la ${hhmm(t.min)}. Mergi totuși, mai prinzi din slujbă</span>` : `<br><span class="small late">Nu mai ajungi la timp de la distanța ta</span>`) : ""}</span></a>`;
  const sub = today ? `Liturghiile în desfășurare (începute în ultimele 30 de minute) și cele care urmează.${S.here ? "" : " Pornește locația mai sus ca să vezi la care poți ajunge la timp."}` : "Azi nu mai sunt Liturghii în program. Iată cele de mâine.";
  return `<section class="card stack" id="next-masses"><h2>Urmează ${today ? "azi" : "mâine"}, ${esc(ZD(date.getDay()).toLowerCase())}</h2>
    <p class="muted small" style="margin:0">${esc(sub)}</p>
    <div class="tl">${ordered.map(row).join("")}</div>
    <p class="muted small" style="margin:0">La sărbători programul poate fi diferit. Verifică anunțurile parohiei.</p></section>`;
}
// Pornește locația singură doar dacă ai permis-o deja; altfel rămâne butonul de mai sus.
function autoLocate() {
  if (S.here || S.locBusy || S.autoLoc) return; S.autoLoc = true;
  if (navigator.permissions && navigator.permissions.query) navigator.permissions.query({ name: "geolocation" }).then(r => {
    if (r.state === "granted") getPosition().then(p => { S.here = p; render(); }).catch(() => { });
  }).catch(() => { });
}
// Lista se reîmprospătează singură la fiecare minut, fără să atingă restul paginii.
function _hn7Signature() { if (!S.litLoaded) return ""; const it = homeNextItems(new Date()); return it.length + "|" + it.slice(0, 3).map(x => x.t + "|" + (x.p ? x.p.id : "e") + "|" + (x.live ? 1 : 0)).join(";"); }
setInterval(() => {
  // Lista de pe Acasa: o slujba iese la 30 de minute dupa ora de inceput, iar cele in desfasurare capata eticheta.
  const w = document.querySelector(".hn7-wrap");
  if (w && document.visibilityState === "visible" && S.litLoaded) { const sg = _hn7Signature(); if (_hn7Sig && sg !== _hn7Sig) w.outerHTML = homeNext7(); _hn7Sig = sg; }
  const el = document.getElementById("next-masses");
  if (el && document.visibilityState === "visible" && S.tab === "liturgy" && S.litLoaded) el.outerHTML = nextSection(new Date(), scopeRit());
}, 60000);
/* ---------------- REÎMPROSPĂTARE ZILNICĂ A PROGRAMELOR ---------------- */
// Programul bisericilor, calendarul și anunțurile se reîncarcă din Supabase: (1) când se schimbă data (la miezul nopții, chiar dacă aplicația a rămas deschisă),
// (2) cel puțin o dată la 6 ore cât aplicația e deschisă, (3) la revenirea în aplicație (deja existent). Funcționează și fără cont, unde nu există actualizare live.
let dayTickKey = dayKey(new Date());
function dayTick() {
  if (S.screen !== "app") return;
  const now = new Date(), k = dayKey(now), newDay = k !== dayTickKey, stale = Date.now() - lastLitAt > 6 * 3600 * 1000;
  if (!newDay && !stale) return;
  if (S.editLit || S.editProg || S.editDay || S.composing) return;                   // nu stricăm un formular început; reîncercăm la următorul minut
  if (newDay) { if (dayKey(S.day) === dayTickKey) S.day = now; dayTickKey = k; }     // dacă te uitai la „azi", treci pe noua zi
  lastLitAt = Date.now();
  scheduleRefresh({ lit: true, cal: true, prog: true, anun: true });
}
setInterval(dayTick, 60000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) dayTick(); });
/* ---------------- ALERTĂ LÂNGĂ BISERICĂ ---------------- */
// Două alerte: (1) la cel mult 100 m de o biserică din program: „Ești lângă …”; (2) la cel mult 500 m, dacă acolo începe o slujbă în următoarele 30 de minute: anunț cu programul.
// Locația rămâne pe telefon: se compară local cu coordonatele bisericilor, nu se trimite nicăieri.
// Browserul nu poate urmări locația cu aplicația complet închisă; alerta merge cât timp NIKA e deschisă sau activă în fundal
// (în aplicația Android/iOS Capacitor, în fundal, depinde de ce permite sistemul).
const NEAR_RADIUS_M = 100, NEAR_PROG_M = 500, NEAR_LEAD_MIN = 30, NEAR_MAX_ACC_M = 100, NEAR_KEY = "nika-near-on", NEAR_SEEN_KEY = "nika-near-seen";
try { S.nearOn = localStorage.getItem(NEAR_KEY) === "1"; } catch (e) { S.nearOn = false; }
S.nearBusy = false; S.nearMsg = ""; S.nearErr = "";
const nearMem = {};
let nearWatchId = null, nearTimer = null, nearLast = null, nearHigh = false;
const capGeo = () => window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Geolocation;
const capNotif = () => window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.LocalNotifications;
const nearSupported = () => !!(capNotif() || ("Notification" in window)) && !!(capGeo() || navigator.geolocation);

// Orele de început ale unei slujbe. La un interval („17:00-18:00”) contează doar prima oră, nu și sfârșitul.
const stripRange = t => String(t || "").replace(/(\b\d{1,2}[:.][0-5]\d)\s*[–-]\s*\d{1,2}[:.][0-5]\d/g, "$1");
const nearStarts = r => startMinutes({ ora: stripRange(r.ora), zile: stripRange(r.zile) });
// Slujbele parohiei care încep în următoarele NEAR_LEAD_MIN minute (inclusiv cele de după miezul nopții).
function nearUpcoming(p, now) {
  const nowMin = now.getHours() * 60 + now.getMinutes(), out = [], seen = new Set();
  for (let off = 0; off <= 1; off++) {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + off);
    (p.program || []).forEach(r => {
      if (!r.slujba || !daysOf(r, date)) return;
      nearStarts(r).forEach(m => {
        const until = m + off * 1440 - nowMin, k = (off ? "n" : "a") + m;
        if (until >= -START_GRACE_MIN && until <= NEAR_LEAD_MIN && !seen.has(k)) { seen.add(k); out.push({ min: m % 1440, until, slujba: r.slujba, day: dayKey(date) }); }
      });
    });
  }
  return out.sort((a, b) => a.until - b.until);
}
function nearSeenRead() {
  try { const o = JSON.parse(localStorage.getItem(NEAR_SEEN_KEY) || "{}"); return o && typeof o === "object" ? o : {}; } catch (e) { return nearMem; }
}
function nearSeenWrite(o) { try { localStorage.setItem(NEAR_SEEN_KEY, JSON.stringify(o)); } catch (e) { Object.assign(nearMem, o); } }
async function nearShow(title, body, tag) {
  const LN = capNotif();
  if (LN) {
    try { await LN.schedule({ notifications: [{ id: Math.floor(Date.now() % 2147483000), title: NikaI18n.t(title), body: NikaI18n.t(body), schedule: { at: new Date(Date.now() + 400) }, extra: { tab: "liturgy" } }] }); return true; } catch (e) { }
  }
  try {
    const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration();
    if (reg && "Notification" in window && Notification.permission === "granted") {
      await reg.showNotification(NikaI18n.t(title), { body: NikaI18n.t(body), icon: "icons/icon-192.png", badge: "icons/icon-192.png", tag, vibrate: [200, 100, 200], data: { type: "near", tab: "liturgy" } });
      return true;
    }
  } catch (e) { }
  return false;
}
// Verifică o poziție: ≤ 100 m de o biserică → „Ești lângă”; ≤ 500 m și o slujbă începe în ≤ 30 min → anunț cu programul.
function nearCheck(pos, now) {
  if (!S.nearOn || !pos || !S.litLoaded || !S.lit.length) return;
  if (pos.acc != null && pos.acc > NEAR_MAX_ACC_M) return;   // poziție prea nesigură: nu anunțăm degeaba
  now = now || new Date();
  const hits = [];
  S.lit.forEach(p => {
    if (typeof p.lat !== "number" || typeof p.lng !== "number") return;
    const dm = km(pos, { lat: p.lat, lng: p.lng }) * 1000;
    if (dm > NEAR_PROG_M) return;
    hits.push({ p, dm, up: nearUpcoming(p, now) });
  });
  hits.sort((a, b) => a.dm - b.dm);
  const inTxt = u => u < 0 ? "în desfășurare" : u === 0 ? "începe acum" : `începe în ${u} min`;
  const dist = d => d < 100 ? "la câțiva zeci de metri" : `la ~${Math.round(d / 50) * 50} m`;
  for (const h of hits) {
    const seen = nearSeenRead(), keep = {}, dayK = dayKey(now), nk = h.p.id + "|" + dayK + "|near";
    Object.keys(seen).forEach(k => { if (seen[k] >= Date.now() - 36 * 3600 * 1000) keep[k] = seen[k]; });
    const wantNear = h.dm <= NEAR_RADIUS_M && !keep[nk];                     // „ești lângă biserică”: o dată pe zi pentru fiecare biserică
    const fresh = h.up.filter(s => !keep[h.p.id + "|" + s.day + "|" + s.min]);   // programul: o dată pentru fiecare slujbă
    if (!wantNear && !fresh.length) continue;
    if (wantNear) keep[nk] = Date.now();
    fresh.forEach(s => { keep[h.p.id + "|" + s.day + "|" + s.min] = Date.now(); });
    nearSeenWrite(keep);
    const list = fresh.length ? fresh : h.up;
    const lines = list.slice(0, 3).map(s => s.until < 0 ? `Este în desfășurare ${s.slujba} la ${parishLabel(h.p)}, începută la ora ${hhmm(s.min)}.` : `${s.slujba} · ${hhmm(s.min)} (${inTxt(s.until)})`);
    const started = list.length && list[0].until < 0;
    const title = started ? "În desfășurare · " + parishLabel(h.p) : h.dm <= NEAR_RADIUS_M ? "Ești lângă " + parishLabel(h.p) : parishLabel(h.p) + " · " + dist(h.dm);
    const body = lines.length ? lines.join("\n") : "Intră să te rogi un moment.";
    nearShow(title, body, "nika-near-" + h.p.id).then(ok => { if (!ok) toast(`${title}. ${lines[0] || ""}`); });
    break;   // o notificare per verificare (cea mai apropiată biserică)
  }
}
// Precizie adaptivă: aproape de o biserică (< 800 m) cerem GPS precis, departe (> 1200 m) economisim bateria.
function nearAdapt(pos) {
  if (!S.lit.length || !pos) return;
  let dmin = Infinity;
  S.lit.forEach(p => { if (typeof p.lat === "number" && typeof p.lng === "number") dmin = Math.min(dmin, km(pos, { lat: p.lat, lng: p.lng }) * 1000); });
  const want = dmin < 800 ? true : dmin > 1200 ? false : nearHigh;
  if (want !== nearHigh) { nearHigh = want; nearStop(true); nearStart(); }
}
function nearOnPos(p) {
  nearLast = { lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy, t: Date.now() };
  nearCheck(nearLast); nearAdapt(nearLast);
}
function nearOnErr(e) {
  const c = e && e.code;
  if (c === 1 || /denied|permission/i.test(String((e && e.message) || ""))) { nearDisable("Accesul la locație a fost blocat, așa că alerta s-a oprit. O poți porni din nou după ce permiți locația în setări."); }
}
function nearStart() {
  if (!S.nearOn || nearWatchId != null) return;
  const opt = { enableHighAccuracy: nearHigh, maximumAge: nearHigh ? 5000 : 30000, timeout: 30000 };
  const Geo = capGeo();
  try {
    if (Geo && Geo.watchPosition) { nearWatchId = "pending"; Promise.resolve(Geo.watchPosition(opt, (p, err) => { if (p) nearOnPos(p); else if (err) nearOnErr(err); })).then(id => { if (nearWatchId === "pending") nearWatchId = id; else if (id != null && Geo.clearWatch) Geo.clearWatch({ id }); /* oprit între timp */ }).catch(nearOnErr); }
    else if (navigator.geolocation) nearWatchId = navigator.geolocation.watchPosition(nearOnPos, nearOnErr, opt);
  } catch (e) { nearWatchId = null; }
  // Dacă stai pe loc, poziția nu se schimbă și nu vine nimic nou: reverificăm la 30 s ca să prindem momentul „cu 30 de minute înainte”.
  if (!nearTimer) nearTimer = setInterval(() => { if (nearLast && Date.now() - nearLast.t < 15 * 60 * 1000) nearCheck(nearLast); }, 30000);
}
function nearStop(keepTimer) {
  const Geo = capGeo();
  if (nearWatchId != null && nearWatchId !== "pending") {
    try { if (Geo && Geo.watchPosition) Geo.clearWatch({ id: nearWatchId }); else navigator.geolocation.clearWatch(nearWatchId); } catch (e) { }
  }
  nearWatchId = null;   // dacă încă era „pending”, .then din nearStart vede null și oprește singur watch-ul
  if (!keepTimer && nearTimer) { clearInterval(nearTimer); nearTimer = null; }
}
async function nearPermission() {
  const LN = capNotif();
  if (LN && LN.requestPermissions) { const r = await LN.requestPermissions(); return r && (r.display === "granted" || r.receive === "granted"); }
  if (!("Notification" in window)) return false;
  return (Notification.permission === "granted" ? "granted" : await Notification.requestPermission()) === "granted";
}
async function nearEnable() {
  S.nearBusy = true; S.nearMsg = ""; S.nearErr = ""; render();
  try {
    if (!nearSupported()) throw new Error("unsupported");
    if (!S.litLoaded) await loadLiturgii();
    if (!(await nearPermission())) throw new Error("notif");
    const pos = await getPosition();   // cere permisiunea de locație chiar acum, la atingerea butonului
    S.here = pos; nearLast = { lat: pos.lat, lng: pos.lng, acc: pos.acc, t: Date.now() };
    S.nearOn = true; try { localStorage.setItem(NEAR_KEY, "1"); } catch (e) { }
    nearStart(); nearCheck(nearLast);
    S.nearMsg = "Alerta e pornită. Te anunțăm când ești la cel mult 100 m de o biserică, și de la 500 m dacă o slujbă începe în maximum 30 de minute.";
  } catch (e) {
    const m = String((e && e.message) || "");
    S.nearErr = m === "unsupported" ? "Pe acest telefon alerta nu e disponibilă. Pe iPhone: Distribuie → Adaugă pe ecranul principal, apoi deschide NIKA de pe iconiță."
      : m === "notif" ? "Notificările sunt blocate pentru NIKA. Permite-le din setările telefonului sau ale browserului, apoi încearcă din nou."
      : geoErr(e);
  }
  S.nearBusy = false; render();
}
function nearDisable(msg) {
  S.nearOn = false; try { localStorage.removeItem(NEAR_KEY); } catch (e) { }
  nearStop(); nearLast = null; nearHigh = false;
  S.nearMsg = msg ? "" : "Alerta a fost oprită."; S.nearErr = msg || ""; render();
}
// La pornirea aplicației: dacă alerta era pornită și permisiunile sunt încă acordate, reia urmărirea.
function nearInit() {
  if (!S.nearOn || nearWatchId != null) return;
  const okNotif = capNotif() || ("Notification" in window && Notification.permission === "granted");
  if (!okNotif || !nearSupported()) { S.nearOn = false; try { localStorage.removeItem(NEAR_KEY); } catch (e) { } return; }
  if (!S.litLoaded) loadLiturgii().then(() => nearStart()).catch(() => { }); else nearStart();
}
function nearCard() {
  if (!nearSupported() && !S.nearOn) return `<div class="note" style="margin:0"><b>Alertă lângă biserică</b><p class="muted small" style="margin:.25rem 0 0">Pe acest telefon alerta nu e disponibilă. Pe iPhone, instalează NIKA pe ecranul principal (Distribuie → Adaugă pe ecranul principal).</p></div>`;
  const on = S.nearOn;
  return `<div class="note" style="margin:0"><b>🔔 Alertă lângă biserică</b>
    <p class="muted small" style="margin:.25rem 0 .5rem">${on ? "Pornită. Te anunțăm când ești la cel mult 100 m de o biserică, iar de la 500 m dacă acolo o slujbă începe în maximum 30 de minute sau a început în ultimele 30 de minute. Merge cât timp NIKA e deschisă sau activă în fundal. Locația rămâne pe telefon." : "Primești o notificare când ajungi la cel mult 100 m de o biserică, și încă de la 500 m dacă acolo începe o slujbă în următoarele 30 de minute sau a început în ultimele 30. Locația rămâne pe telefon."}</p>
    <div class="row">${on ? `<button type="button" class="btn ghost small" data-act="near-off">Oprește alerta</button>` : `<button type="button" class="btn primary small" data-act="near-on" ${S.nearBusy ? "disabled" : ""}>${S.nearBusy ? "Se pornește…" : "Pornește alerta"}</button>`}</div>
    ${S.nearMsg ? `<div class="ok" style="margin-top:.5rem">${esc(S.nearMsg)}</div>` : ""}${S.nearErr ? `<div class="err" style="margin-top:.5rem">${esc(S.nearErr)}</div>` : ""}</div>`;
}
/* ---------------- LITURGHII: căutare după locație, zonă, limbă, oră ---------------- */
// Ritul după care ordonăm lista: cel ales din filtru, altfel ritul tău (null = ambele).
const scopeRit = () => S.sRit !== "all" ? S.sRit : (S.rit || null);
const cap = t => t ? t.charAt(0).toUpperCase() + t.slice(1) : t;
const isFar = () => !!(S.here && S.litLoaded && S.lit.length && NS.nearestKm(S.lit, S.here, km) > NS.HOME_RADIUS_KM);
// Toate orele Liturghiilor unei parohii într-o zi anume.
function parishSlots(p, date) {
  const out = [], seen = new Set();
  (p.program || []).forEach(r => {
    if (!/liturghi/i.test(r.slujba || "") || !daysOf(r, date)) return;
    startMinutes(r).forEach(m => { if (!seen.has(m)) { seen.add(m); out.push({ min: m, slujba: r.slujba }); } });
  });
  return out.sort((a, b) => a.min - b.min);
}
// Prima Liturghie care urmează la o parohie: azi după ora de acum, altfel în următoarele 7 zile.
function nextMassOf(p, now) {
  const nowMin = now.getHours() * 60 + now.getMinutes();
  for (let i = 0; i < 8; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    const s = parishSlots(p, d).filter(x => i > 0 || x.min >= nowMin);
    if (s.length) return { i, d, min: s[0].min, slujba: s[0].slujba };
  }
  return null;
}
const nextTxt = n => n ? (n.i === 0 ? "azi" : n.i === 1 ? "mâine" : ZD(n.d.getDay()).toLowerCase()) + ", " + hhmm(n.min) : "";

function tagOn(k, parsed) {
  if (k === "azi") return parsed.dayLabel === "azi";
  if (k === "maine") return parsed.dayLabel === "mâine";
  if (k === "duminica") return parsed.dayLabel === "duminică";
  if (k === "dimineata") return parsed.part === "morning";
  if (k === "seara") return parsed.part === "evening";
  if (k === "greco-catolic") return S.sRit === "gc";
  if (k === "romano-catolic") return S.sRit === "rc";
  return parsed.langs.includes(k) || parsed.terms.includes(k);
}
function toggleTag(k) {
  if (k === "greco-catolic" || k === "romano-catolic") { const r = k === "greco-catolic" ? "gc" : "rc"; S.sRit = S.sRit === r ? "all" : r; }
  else {
    const toks = S.q.split(/\s+/).filter(Boolean);
    const i = toks.findIndex(w => NS.norm(w.replace(/#/g, "")) === k);
    if (i >= 0) toks.splice(i, 1); else toks.push(k);
    S.q = toks.join(" ");
  }
  S.worldOpen = false; S.freshForm = true; render(); worldSoon();   // freshForm: câmpul de căutare își ia textul din stare, nu din ciorna veche
}
const hashBtn = (t, on) => `<button type="button" class="hashtag${on ? " on" : ""}" data-act="tag" data-k="${esc(t.k)}" aria-pressed="${!!on}">#${esc(t.l)}</button>`;

function searchCard(parsed) {
  const sug = NS.suggestTags(S.lit);
  const chips = [...sug.general, ...sug.areas, ...sug.langs, ...sug.rit];
  return `<section class="card stack search-card" role="search"><form class="stack" data-form="search" style="gap:10px">
      <label class="f">Caută o biserică sau o Liturghie<input type="text" id="lq" data-keep value="${esc(S.q)}" placeholder="ex. Mehala, seara, maghiară sau un alt oraș" inputmode="search" enterkeyhint="search" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="80"></label>
      <div class="seg" role="group" aria-label="Ritul">${[["all", "Toate", "Toate ritulurile"], ["gc", "Greco", "Greco-catolice"], ["rc", "Romano", "Romano-catolice"]].map(([k, l, a]) => `<button type="button" data-act="srit" data-k="${k}" aria-label="${a}" aria-pressed="${S.sRit === k}">${l}</button>`).join("")}</div>
      <div class="row"><button type="button" class="btn small primary" data-act="near-list" ${S.locBusy ? "disabled" : ""}>${S.locBusy ? "Caut locația…" : S.here ? "Actualizează locația" : "Lângă mine"}</button>${S.q || S.sRit !== "all" ? `<button type="button" class="btn small ghost" data-act="clear-q">Șterge căutarea</button>` : ""}</div>
    </form>
    <div class="chips" aria-label="Hashtag-uri pentru căutare rapidă">${chips.map(t => hashBtn(t, tagOn(t.k, parsed))).join("")}</div>
    ${parsed.filters.length ? `<p class="muted small" style="margin:0">Arăt: ${esc(parsed.filters.join(" · "))}</p>` : ""}
    ${S.locErr ? `<div class="err">${esc(S.locErr)}</div>` : ""}</section>`;
}

/* ---- în afara Timișului: OpenStreetMap ---- */
let worldCtl = null, worldTimer = null;
const worldCache = new Map();
function worldSoon() { clearTimeout(worldTimer); worldTimer = setTimeout(() => syncWorld(false), 900); }
// Decide dacă trebuie să căutăm în OpenStreetMap: locul scris nu e în Timiș, ori ești fizic departe de Timiș.
function syncWorld(now) {
  if (!S.litLoaded) return;
  const parsed = NS.parseQuery(S.q, S.lit, new Date());
  let spec = null;
  if (parsed.leftover.length) spec = { src: "q", place: parsed.leftover.join(" ") };
  else if (S.world && S.world.forced && S.q.trim() === S.world.raw) return;     // căutare cerută chiar de tine
  else if (!S.q.trim() && isFar()) spec = { src: "gps" };
  if (!spec) { if (S.world) { if (worldCtl) worldCtl.abort(); S.world = null; S.worldOpen = false; render(); } return; }
  runWorld(spec);
}
async function runWorld(spec) {
  const key = spec.src + ":" + (spec.place ? NS.norm(spec.place) : (S.here ? S.here.lat.toFixed(2) + "," + S.here.lng.toFixed(2) : "unknown"));
  if (S.world && S.world.key === key && S.world.status !== "error") return;
  if (worldCtl) worldCtl.abort();
  const ctl = worldCtl = new AbortController();
  const base = { key, src: spec.src, forced: !!spec.forced, raw: spec.raw || "", label: spec.place || "locația ta", items: [], radius: 0 };
  const cached = worldCache.get(key);
  if (cached) { S.world = Object.assign(base, cached, { status: "done" }); S.worldOpen = false; render(); return; }
  S.world = Object.assign(base, { status: "loading" }); S.worldOpen = false; render();
  const fin = patch => { if (S.world && S.world.key === key) { S.world = Object.assign(S.world, patch); render(); } };
  try {
    let pt;
    if (spec.src === "gps") { if (!S.here) return fin({ status: "error" }); pt = { lat: S.here.lat, lng: S.here.lng, name: "locația ta" }; }
    else { pt = await NS.geocode(spec.place, ctl.signal); if (!pt) return fin({ status: "notfound" }); }
    const r = await NS.nearby(pt.lat, pt.lng, km, ctl.signal);
    const done = { label: pt.name, center: pt, items: r.items, radius: r.radius };
    worldCache.set(key, done); fin(Object.assign({ status: "done" }, done));
  } catch (e) { if (e && e.name === "AbortError") return; fin({ status: "error" }); }
}
const OSM_RIT = { gc: "Greco-catolic", rc: "Romano-catolic", other: "Rit oriental" };
function worldBlock() {
  const w = S.world; if (!w) return "";
  if (w.status === "loading") return `<section class="card stack" aria-live="polite"><h2 style="margin:0">Caut bisericile din ${esc(w.label)}…</h2><p class="muted small" style="margin:0">Locul nu e în județul Timiș, așa că le căutăm în OpenStreetMap.</p></section>`;
  if (w.status === "notfound") return `<section class="card stack"><h2 style="margin:0">Nu am găsit locul „${esc(w.label)}"</h2><p class="muted small" style="margin:0">Încearcă alt nume, de exemplu cu țara: „Roma, Italia". Pentru Timișoara scrie cartierul (Mehala, Iosefin…) sau hramul.</p></section>`;
  if (w.status === "error") return `<section class="card stack"><h2 style="margin:0">Căutarea nu a mers</h2><p class="muted small" style="margin:0">Serviciul de hărți nu a răspuns sau nu ai conexiune la internet.</p><div><button class="btn small" data-act="world-retry">Încearcă din nou</button></div></section>`;
  const c = w.center || {};
  const gmaps = `https://www.google.com/maps/search/${S.sRit === "gc" ? "greek+catholic+church" : "catholic+church"}/@${c.lat},${c.lng},14z`;
  let items = w.items.filter(x => S.sRit === "all" || x.rit === S.sRit); const total = items.length;
  if (!S.worldOpen) items = items.slice(0, 8);
  const credit = `<p class="muted small osm-credit" style="margin:0">Date: <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© contribuitorii OpenStreetMap</a>. Programul Liturghiilor apare doar dacă a fost trecut acolo; confirmă la parohie.</p>`;
  const head = `<h3 class="rit-h">Biserici catolice lângă ${esc(w.label)}${total ? " · " + total : ""}</h3>`;
  if (!total) return head + `<section class="card stack"><p class="muted" style="margin:0">Nu am găsit biserici${S.sRit !== "all" ? " din ritul ales" : ""} în OpenStreetMap, în jur de ${Math.round(w.radius / 1000)} km.</p><a class="btn small" href="${esc(gmaps)}" target="_blank" rel="noopener">Caută pe Google Maps</a>${credit}</section>`;
  return head + items.map(x => `<article class="card stack world-item"><a class="place-link" href="${esc(placeUrl(x))}" target="_blank" rel="noopener"><div class="p-num">${esc(OSM_RIT[x.rit] || "Catolic")} · <span style="color:var(--accent)">${esc(fmtKm(x.d))}</span></div><h2 style="margin:0">${esc(x.name)} ${PIN}</h2>${x.addr ? `<div class="muted small">${esc(x.addr)}</div>` : ""}<span class="place-hint">Vezi pe hartă</span></a>
      ${x.times ? `<div class="small"><b>Program (OpenStreetMap):</b> ${esc(x.times)}</div>` : `<p class="muted small" style="margin:0">Programul Liturghiilor nu e trecut în OpenStreetMap. Verifică la parohie.</p>`}
      <div class="row"><a class="btn small primary" href="${esc(mapUrl(x))}" target="_blank" rel="noopener">Drumul până acolo</a>${safeUrl(x.web) ? `<a class="btn small" href="${esc(safeUrl(x.web))}" target="_blank" rel="noopener nofollow">Site</a>` : ""}${x.phone ? `<a class="btn small" href="tel:${esc(String(x.phone).replace(/[^+\d]/g, ""))}">Sună</a>` : ""}</div></article>`).join("")
    + (total > items.length ? `<button class="btn block" data-act="world-more">Arată toate cele ${total}</button>` : "")
    + `<section class="card stack">${credit}<a class="btn small" href="${esc(gmaps)}" target="_blank" rel="noopener">Caută și pe Google Maps</a></section>`;
}

/* ---- cardul unei parohii (program, următoarea Liturghie, hashtag-uri) ---- */
function parishCard(p, o) {
  if (S.editLit === p.id) return litForm(p);
  const prog = (p.program || []).filter(r => !rowPast(r.zile, o.now)), d = o.dOf[p.id], nm = nextMassOf(p, o.now);
  const tags = NS.tagsOf(p).filter(t => t.k !== "liturghie" && t.k !== "timis" && t.k !== "greco-catolic" && t.k !== "romano-catolic");
  const table = prog.length ? `<table class="prog"><tbody>${prog.map(r => `<tr class="${daysOf(r, o.now) ? "now" : ""}"><th scope="row">${esc(r.zile)}</th><td class="t">${esc(r.ora)}</td><td>${rowLink(r) ? `<a class="tlink" href="${esc(rowLink(r))}" target="_blank" rel="noopener nofollow">${esc(r.slujba)} ${isWa(rowLink(r)) ? "💬" : "↗"}</a>` : esc(r.slujba)}</td></tr>`).join("")}</tbody></table>` : `<p class="muted" style="margin:0">Programul nu e publicat încă.</p>`;
  const when = o.slots ? `<div class="slots"><b>${esc(cap(o.dayLabel))}:</b> ${o.slots.map(x => `<span class="slot">${hhmm(x.min)}</span>`).join(" ")}</div>`
    : nm ? `<div class="small">Următoarea Liturghie: <b>${esc(nextTxt(nm))}</b></div>` : "";
  return `<article class="card stack">
      <a class="place-link" href="${esc(placeUrl(p))}" target="_blank" rel="noopener"><div class="p-num">${esc(p.nume)}${d != null ? ` · <span style="color:var(--accent)">${esc(fmtKm(d))}</span>` : ""}${o.compact ? ` · ${ritOf(p) === "rc" ? "romano-catolic" : "greco-catolic"}` : ""}</div><h2 style="margin:0">${esc(p.hram)} ${PIN}</h2>${p.adresa ? `<div class="muted small">${esc(p.adresa)}</div>` : ""}<span class="place-hint">${p.locatie_aprox ? "Vezi pe hartă (locație aproximativă)" : "Vezi pe hartă"}</span></a>
      ${when}
      ${o.compact && prog.length ? `<details class="prog-d"><summary>Programul complet</summary>${table}</details>` : table}
      ${p.nota ? `<p class="small" style="margin:0">${esc(p.nota)}</p>` : ""}
      <div class="tagrow">${tags.map(t => hashBtn(t, false)).join("")}</div>
      <div class="row small"><span class="pill ${p.verificat ? "okp" : "warn"}">${p.verificat ? "Verificat" : "De confirmat"}</span><span class="muted">${esc(p.sursa || "")}${p.actualizat ? " · " + esc(p.actualizat) : ""}</span>${isAdmin() ? `<span class="grow"></span><button class="btn ghost small" data-act="edit-lit" data-id="${esc(p.id)}">Editează</button>` : ""}</div>
    </article>`;
}

// Buton „Semnalează o schimbare de program": deschide linkul din config.js (schimbareUrl), de obicei un formular Google.
function schimbareCard() {
  const u = safeUrl(CFG.schimbareUrl); if (!u) return "";
  return `<section class="card stack"><h2>Programul s-a schimbat?</h2><p class="muted small" style="margin:0">Dacă ai văzut o greșeală sau o schimbare la o parohie, spune-ne. Programul se actualizează după ce verificăm.</p><div class="row"><a class="btn primary grow" href="${esc(u)}" target="_blank" rel="noopener">Semnalează o schimbare</a></div></section>`;
}
function liturgies() {
  if (!S.litLoaded) return `<div class="note">Se încarcă programul…</div>`;
  autoLocate();
  const now = new Date(), mine = S.rit || null, scope = scopeRit();
  const distAll = byDistance(); const dOf = {}; (distAll || []).forEach(x => dOf[x.p.id] = x.d);
  const q = S.q.trim(), parsed = NS.parseQuery(q, S.lit, now);
  const outside = parsed.leftover.length > 0;               // locul scris nu e în Timiș
  const searching = !!q || S.sRit !== "all";
  const far = !q && isFar();                                // ești fizic departe de Timiș
  const res = searching && !outside ? NS.localSearch(S.lit, parsed, { here: S.here, km, slots: parishSlots, now, ritFilter: S.sRit !== "all" ? S.sRit : null }) : null;
  const distScope = distAll ? distAll.filter(x => !scope || ritOf(x.p) === scope) : null;
  let h = searchCard(parsed);

  if (outside) h += worldBlock();
  else if (res) {
    h += `<h3 class="rit-h">Rezultate · ${res.length}</h3>`;
    if (!res.length) h += `<section class="card empty"><h2>${parsed.date ? "Nicio Liturghie care se potrivește" : "Nicio biserică care se potrivește"}</h2><p class="muted">${parsed.date ? `Pentru ${esc(parsed.dayLabel || "azi")} nu mai sunt Liturghii cu aceste filtre. Încearcă „mâine" sau scoate filtrul de oră.` : "Încearcă un cartier (Mehala, Iosefin…), o limbă (maghiară, germană) sau scoate filtrele."}</p></section>`;
    else h += res.map(r => parishCard(r.p, { now, dOf, slots: r.slots, dayLabel: parsed.dayLabel || "azi", compact: true })).join("");
    if (q && !(S.world && S.world.forced && S.world.raw === q)) h += `<button class="btn block" data-act="world-q">Caută „${esc(q.length > 30 ? q.slice(0, 30) + "…" : q)}" în altă localitate</button>`;
    else if (S.world && S.world.forced && S.world.raw === q) h += worldBlock();
  } else {
    // Fără căutare: locația, Liturghiile care urmează, apoi toate bisericile pe ritul tău și pe celălalt.
    h += far ? `<section class="card stack"><h2 style="margin:0">Pari să fii departe de Timișoara</h2><p class="muted small" style="margin:0">Cea mai apropiată parohie din lista noastră e la ${esc(fmtKm(NS.nearestKm(S.lit, S.here, km)))}. Mai jos sunt bisericile catolice din jurul tău, din OpenStreetMap.</p></section>${worldBlock()}`
      : `<section class="card stack">
    ${distScope && distScope.length ? `<div><a class="place-link" href="${esc(placeUrl(distScope[0].p))}" target="_blank" rel="noopener"><h2 style="margin:0">Cea mai apropiată: ${esc(distScope[0].p.hram)} ${PIN_HINT}</h2></a><div class="muted small">${esc(distScope[0].p.nume)} · la ${esc(fmtKm(distScope[0].d))} de tine${distScope[0].p.locatie_aprox ? " (aproximativ)" : ""}</div></div>
      <div class="row"><a class="btn primary small" href="${esc(mapUrl(distScope[0].p))}" target="_blank" rel="noopener">Drumul până acolo</a></div>`
    : `<p class="muted small" style="margin:0">Apasă „Lângă mine" ca să vezi cea mai apropiată biserică.</p>`}
    <p class="muted small" style="margin:0">Locația ta rămâne pe telefon, o folosim doar pentru distanță. În afara județului Timiș, trimitem coordonatele la OpenStreetMap ca să găsim bisericile de acolo.</p></section>
  ${nextSection(now, scope)}`;
    const order = mine ? [mine, mine === "rc" ? "gc" : "rc"] : ["gc", "rc"];
    const RIT_H = { gc: "Biserici greco-catolice", rc: "Biserici romano-catolice" };
    const orderRit = r => { const L = S.lit.filter(p => ritOf(p) === r); return distAll ? [...distAll.filter(x => ritOf(x.p) === r).map(x => x.p), ...L.filter(p => dOf[p.id] == null)] : L; };
    for (const r of order) { const L = orderRit(r); if (!L.length) continue; h += `<h3 class="rit-h">${RIT_H[r]}</h3>` + L.map(p => parishCard(p, { now, dOf })).join(""); }
  }
  if (isAdmin()) h += S.editLit === "new" ? litForm({}) : `<button class="btn block" data-act="edit-lit" data-id="new">+ Adaugă o biserică</button>`;
  h += schimbareCard();
  return h;
}
function openLitForm(id) {
  const maxOrd = S.lit.reduce((m, p) => Math.max(m, p.ordine || 0), 0);
  const p = id === "new" ? { nume: "", hram: "", adresa: "", program: [], nota: "", sursa: "", verificat: false, locatie_aprox: false, ordine: maxOrd + 1 } : S.lit.find(x => x.id === id);
  if (!p) return;
  S.litDraft = {
    nume: p.nume || "", hram: p.hram || "", adresa: p.adresa || "", coord: typeof p.lat === "number" ? `${p.lat}, ${p.lng}` : "",
    aprox: !!p.locatie_aprox, program: (p.program0 || p.program || []).map(r => [r.zile, r.ora, r.slujba].concat(r.link ? [r.link] : []).join(" | ")).join("\n"),
    nota: p.nota || "", sursa: p.sursa || "", verificat: !!p.verificat, ordine: String(p.ordine ?? maxOrd + 1),
    rit: id === "new" ? (S.rit || "gc") : ritOf(p)
  };
  S.editLit = id; S.formErr = ""; S.litMsg = ""; S.confirm = null; S.freshForm = true; render();
  const f = document.querySelector(".lit-form"); if (f) f.scrollIntoView({ block: "start" });
}
function litForm(p) {
  const D = S.litDraft || {}; const isNew = S.editLit === "new";
  return `<section class="card stack lit-form"><h2>${isNew ? "Adaugă o biserică" : "Editează " + esc(p.nume)}</h2>
    <label class="f">Ritul<select id="lf-rit" data-keep><option value="gc" ${D.rit !== "rc" ? "selected" : ""}>Greco-catolic</option><option value="rc" ${D.rit === "rc" ? "selected" : ""}>Romano-catolic</option></select></label>
    <label class="f">Numele parohiei (ex. Timișoara VII)<input type="text" id="lf-nume" data-keep value="${esc(D.nume)}"></label>
    <label class="f">Hramul<input type="text" id="lf-hram" data-keep value="${esc(D.hram)}" placeholder="ex. Sfântul Nicolae"></label>
    <label class="f">Adresa<input type="text" id="lf-adr" data-keep value="${esc(D.adresa)}" placeholder="ex. Str. Exemplu 10"></label>
    <div class="stack loc-edit">
      <label class="f">Locația pe hartă<input type="text" id="lf-coord" data-keep value="${esc(D.coord)}" placeholder="ex. 45.7545, 21.2505" inputmode="decimal" autocomplete="off"></label>
      <p class="muted small" style="margin:0">În Google Maps ține apăsat pe biserică: sus apar coordonatele. Copiază-le și lipește-le aici. Merge și linkul lung din bara de adrese. Sau, dacă ești chiar la biserică, apasă „Sunt la biserică".</p>
      <div class="row"><button class="btn small" data-act="lit-here" ${S.locBusy ? "disabled" : ""}>${S.locBusy ? "Caut locația…" : "Sunt la biserică"}</button><button class="btn small" data-act="lit-map">Verifică pe hartă</button></div>
      ${S.litMsg ? `<div class="ok">${esc(S.litMsg)}</div>` : ""}
      <label class="check"><input type="checkbox" id="lf-aprox" data-keep ${D.aprox ? "checked" : ""}> <span>Locația e aproximativă</span></label>
    </div>
    <label class="f">Program, câte o slujbă pe rând: Zile | Ora | Slujba | Link (opțional, ex. grup WhatsApp la cateheză)<textarea id="lf-prog" data-keep style="min-height:150px">${esc(D.program)}</textarea></label>
    <p class="muted small" style="margin:0">Exemple: „Duminică | 10:00 | Sfânta Liturghie", „Luni–Vineri | 17:00 | Sfânta Liturghie", „Prima vineri din lună | 08:00 | Spovedanii".</p>
    <label class="f">Notă (opțional)<input type="text" id="lf-nota" data-keep value="${esc(D.nota)}"></label>
    <label class="f">Sursa<input type="text" id="lf-src" data-keep value="${esc(D.sursa)}" placeholder="ex. site-ul parohiei sau anunțul de la biserică"></label>
    <label class="f">Poziția în listă<input type="number" id="lf-ord" data-keep value="${esc(D.ordine)}" min="0" max="999" inputmode="numeric" style="max-width:120px"></label>
    <label class="check"><input type="checkbox" id="lf-ver" data-keep ${D.verificat ? "checked" : ""}> <span>Programul e confirmat de parohie</span></label>
    ${S.formErr ? `<div class="err">${esc(S.formErr)}</div>` : ""}
    <div class="row"><span class="grow"></span><button class="btn" data-act="cancel-lit">Renunț</button><button class="btn primary" data-act="save-lit" ${S.busy ? "disabled" : ""}>${isNew ? "Adaugă biserica" : "Salvează"}</button></div>
    ${isNew ? "" : (S.confirm === "l:" + p.id ? `<div class="confirm">Ștergi biserica „${esc(p.nume)}" din program? Membrii care au ales-o ca parohie nu pierd nimic.<span class="grow"></span><button class="btn danger small" data-act="lit-del-yes">Da, șterge</button><button class="btn small" data-act="cancel">Nu</button></div>` : `<div><button class="btn ghost small danger-text" data-act="lit-del" style="padding-left:0">Șterge biserica</button></div>`)}
  </section>`;
}
async function litHere() {
  S.locBusy = true; S.litMsg = ""; S.formErr = ""; render();
  try {
    const p = await getPosition(true);
    const el = document.getElementById("lf-coord");
    if (el) el.value = `${Math.round(p.lat * 1e7) / 1e7}, ${Math.round(p.lng * 1e7) / 1e7}`;
    S.litMsg = `Am pus locația ta${p.acc ? ` (precizie cam ${Math.round(p.acc)} m)` : ""}. Verifică pe hartă înainte să salvezi.`;
  } catch (e) { S.formErr = geoErr(e); }
  S.locBusy = false; render();
}
function litMap() {
  const c = parseCoord($("#lf-coord")?.value);
  if (c === false) { S.formErr = "Nu \xEEnțeleg locația. Scrie-o ca „45.7545, 21.2505”."; S.litMsg = ""; return render(); }
  const p = c ? { lat: c.lat, lng: c.lng } : { adresa: ($("#lf-adr")?.value || "").trim(), hram: ($("#lf-hram")?.value || "").trim() };
  window.open(placeUrl(p), "_blank", "noopener");
}

/* ---------------- MESAJE ---------------- */
function unreadCount() { return S.msgs.filter(m => m.recipient === S.uid && !m.read_at && !S.blocks.has(m.sender)).length; }
function conversations() {
  const map = new Map();
  for (const m of S.msgs) { // S.msgs e ordonat de la cel mai nou
    const peer = m.sender === S.uid ? m.recipient : m.sender;
    if (!map.has(peer)) map.set(peer, { peer, last: m, unread: 0 });
    if (m.recipient === S.uid && !m.read_at) map.get(peer).unread++;
  }
  return [...map.values()];
}
function inbox() {
  if (!approved()) return statusCard();
  if (S.msgNew) {
    const q = S.newQuery.trim().toLowerCase();
    const people = Object.values(S.profiles).filter(p => p.status === "approved" && p.id !== S.uid && (!q || (p.name || "").toLowerCase().includes(q) || (p.parohie || "").toLowerCase().includes(q))).sort((a, b) => (a.name || "").localeCompare(b.name || "", "ro"));
    return `<div class="row"><button class="btn ghost" data-act="new-cancel" style="padding-left:0">‹ Înapoi</button></div>
      <section class="card stack"><h2>Mesaj nou</h2><label class="f">Caută după nume sau parohie<input type="text" id="new-q" data-keep value="${esc(S.newQuery)}" autocomplete="off"></label></section>
      <div class="card members" style="padding:4px 16px">${people.length ? people.map(p => `<button class="convo" data-act="open-thread" data-id="${esc(p.id)}">${avatar(p.id, false)}<span class="cv-body"><span class="cv-top"><b>${esc(p.name || "Membru")}</b></span><span class="cv-last">${esc(p.parohie || "")}</span></span></button>`).join("") : `<p class="muted" style="padding:12px 0;margin:0">Nu am găsit pe nimeni.</p>`}</div>`;
  }
  if (!S.msgsLoaded) return `<div class="note">Se încarcă mesajele…</div>`;
  const cs = conversations().filter(c => !S.blocks.has(c.peer));
  let h = `<button class="btn primary block" data-act="new-msg">Mesaj nou</button>`;
  // Rețeaua NIKA (ucn-nika.js): un singur rând în Mesaje; antetul rămâne neschimbat
  const net = window.NikaUCN ? `<div class="card members" style="padding:4px 16px"><button class="convo" data-act="ucn-open"><span class="cv-body"><span class="cv-top"><b>🌐 Rețeaua NIKA</b></span><span class="cv-last">Canal General și canale private · fără internet: aplicația Android</span></span></button></div>` : "";
  h += net;
  if (!cs.length) return h + `<div class="card empty"><h2>Niciun mesaj încă</h2><p class="muted">Poți scrie oricărui membru al comunității. Apasă „Mesaj nou" sau „Trimite mesaj" din lista de membri.</p></div>`;
  h += `<div class="card members" style="padding:4px 16px">${cs.map(c => `<button class="convo ${c.unread ? "unread" : ""}" data-act="open-thread" data-id="${esc(c.peer)}">${avatar(c.peer, false)}<span class="cv-body"><span class="cv-top"><b>${esc(nameOf(c.peer))}</b><span class="cv-time">${esc(rel(c.last.created_at))}</span></span><span class="cv-last">${c.last.sender === S.uid ? "Tu: " : ""}${esc(dmPreview(c.last).slice(0, 90))}</span></span>${c.unread ? `<span class="cv-dot">${c.unread}</span>` : ""}</button>`).join("")}</div>`;
  return h;
}
// Lista de apeluri: toți membrii aprobați, cu butoane separate pentru apel vocal și video
function callsView() {
  const q = (S.callQuery || "").trim().toLowerCase();
  const all = Object.values(S.profiles || {}).filter(p => p.status === "approved" && p.id !== S.uid && !S.blocks.has(p.id));
  const people = all.filter(p => !q || (p.name || "").toLowerCase().includes(q) || (p.parohie || "").toLowerCase().includes(q))
    .sort((a, b) => (a.name || "").localeCompare(b.name || "", "ro"));
  const aSvg = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/></svg>`;
  const vSvg = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M23 7l-7 5 7 5V7z"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>`;
  return `<section class="card stack"><h2>Sună un membru</h2><p class="muted small" style="margin:0">Alege persoana, apoi apasă pe telefon pentru apel vocal sau pe cameră pentru apel video.</p><label class="f">Caută după nume sau parohie<input type="text" id="call-q" data-keep value="${esc(S.callQuery || "")}" autocomplete="off"></label></section>
    <div class="card members" style="padding:4px 16px">${people.length ? people.map(p => `<div class="convo" style="cursor:default">${avatar(p.id, false)}<span class="cv-body"><span class="cv-top"><b>${esc(p.name || "Membru")}</b></span><span class="cv-last">${esc(p.parohie || "")}</span></span><span style="display:flex;gap:8px;margin-left:auto"><button class="iconbtn" data-call="audio" data-peer="${esc(p.id)}" aria-label="Apel vocal cu ${esc(p.name || "membru")}" title="Apel vocal">${aSvg}</button><button class="iconbtn" data-call="video" data-peer="${esc(p.id)}" aria-label="Apel video cu ${esc(p.name || "membru")}" title="Apel video">${vSvg}</button></span></div>`).join("") : `<p class="muted" style="padding:12px 0;margin:0">${all.length ? "Nu am găsit pe nimeni." : "Încă nu sunt alți membri în comunitate."}</p>`}</div>`;
}
function dayLabel(d) {
  const k = dayKey(d);
  if (k === dayKey(new Date())) return "Azi";
  if (k === dayKey(addDays(new Date(), -1))) return "Ieri";
  return d.toLocaleDateString(LOC(), { weekday: "long", day: "numeric", month: "long" });
}
function threadView() {
  const peer = S.peer, pr = S.profiles[peer] || {};
  const list = S.msgs.filter(m => (m.sender === peer && m.recipient === S.uid) || (m.sender === S.uid && m.recipient === peer)).slice().reverse();
  const iBlocked = S.blocks.has(peer);
  const canWrite = !iBlocked && pr.status === "approved";
  let lastDay = "";
  const bubbles = list.map(m => {
    const d = new Date(m.created_at); const dk = dayKey(d); const mine = m.sender === S.uid; const pm = dmParse(m);
    let h = "";
    if (dk !== lastDay) { h += `<div class="daysep">${esc(dayLabel(d))}</div>`; lastDay = dk; }
    h += `<div class="bub-row ${mine ? "me" : "them"}"><div class="bub" role="button" tabindex="0" data-act="msg-sel" data-id="${esc(m.id)}">${pm.img ? (S.imgUrls[pm.img] ? `<img class="mimg" src="${esc(S.imgUrls[pm.img])}" alt="Poză trimisă" loading="lazy" decoding="async" data-act="img-zoom" data-path="${esc(pm.img)}">` : `<span class="mimg ph" aria-hidden="true"></span>`) : ""}${pm.text ? `<span class="bt" translate="no">${rich(pm.text)}</span>` : ""}<span class="bm">${esc(d.toLocaleTimeString(LOC(), { hour: "2-digit", minute: "2-digit" }))}${mine && m.read_at ? " · văzut" : ""}</span></div></div>`;
    if (S.msgSel === m.id) h += `<div class="bub-row ${mine ? "me" : "them"}"><div class="reportbox">${mine ? (S.confirm === "m:" + m.id ? `Ștergi mesajul pentru amândoi? <button class="btn danger small" data-act="msg-del" data-id="${esc(m.id)}">Da</button><button class="btn small" data-act="cancel">Nu</button>` : `<button class="btn small" data-act="ask-msg-del" data-id="${esc(m.id)}">Șterge mesajul</button>`) : `Raportează: ${["Jignitor", "Hărțuire", "Spam", "Altceva"].map(r => `<button class="btn small" data-act="msg-report" data-id="${esc(m.id)}" data-r="${r}">${r}</button>`).join("")}`}</div></div>`;
    return h;
  }).join("");
  return `<header class="top thread-top"><button class="iconbtn" data-act="close-thread" aria-label="Înapoi la mesaje"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
      ${avatar(peer)}<div class="ttl" style="flex:1;min-width:0"><div class="th-name">${esc(nameOf(peer))}</div>${pr.parohie ? `<div class="today" style="text-align:left">${esc(pr.parohie)}</div>` : ""}</div>
      ${canWrite && window.ApelNika ? `<button class="iconbtn" data-call="audio" data-peer="${esc(peer)}" aria-label="Apel vocal" title="Apel vocal"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/></svg></button><button class="iconbtn" data-call="video" data-peer="${esc(peer)}" aria-label="Apel video" title="Apel video"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M23 7l-7 5 7 5V7z"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg></button>` : ""}
      <button class="iconbtn" data-act="msg-menu" aria-label="Opțiuni" aria-expanded="${S.msgMenu}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="12" cy="19" r="1.4"/></svg></button></header>
    ${S.msgMenu ? `<div class="thread-menu card">${iBlocked ? `<button class="btn block" data-act="unblock">Deblochează</button>` : `<p class="muted small" style="margin:0 0 8px">Dacă blochezi pe cineva, nu vă mai puteți scrie unul altuia și conversația dispare din lista ta.</p><button class="btn danger block" data-act="block">Blochează pe ${esc(nameOf(peer))}</button>`}</div>` : ""}
    <main class="thread${S.dmPhoto ? " has-prev" : ""}">${list.length ? bubbles : `<div class="note" style="text-align:center">Începe conversația cu ${esc(nameOf(peer))}. Lăudat să fie Isus Cristos!</div>`}</main>
    ${canWrite ? `<form class="dm-bar${S.dmPhoto ? " has-prev" : ""}" data-form="dm">${S.dmPhoto ? `<div class="dm-prev"><img src="${esc(S.dmPhoto.url)}" alt="Poza de trimis"><button type="button" class="dm-prev-x" data-act="dm-photo-off" aria-label="Scoate poza">×</button></div>` : ""}<button type="button" class="iconbtn dm-attach" data-act="dm-pick" aria-label="Trimite o poză" title="Trimite o poză"${S.dmBusy ? " disabled" : ""}><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="1.8"/><path d="M21 16l-5-5-8 9"/></svg></button><input type="text" id="dm-${esc(peer)}" data-keep maxlength="1900" placeholder="${S.dmPhoto ? "Adaugă un text (opțional)…" : "Scrie un mesaj sau lipește un link…"}" aria-label="Mesaj" enterkeyhint="send" autocomplete="off"><button class="btn primary" aria-label="Trimite"${S.dmBusy ? " disabled" : ""}>${S.dmBusy ? "Se trimite…" : "Trimite"}</button></form>`
      : `<div class="dm-bar"><div class="muted small" style="flex:1;text-align:center">${iBlocked ? "Ai blocat această persoană." : "Nu poți trimite mesaje acestei persoane."}</div></div>`}`;
}
async function loadMessages() {
  if (!approved()) return;
  const { data, error } = await sb.from("messages").select("id,sender,recipient,text,created_at,read_at")
    .or(`sender.eq.${S.uid},recipient.eq.${S.uid}`).order("created_at", { ascending: false }).limit(1000);
  if (error) return;
  S.msgs = data || []; S.msgsLoaded = true;
  const ip = S.msgs.map(m => dmParse(m).img).filter(Boolean); // pozele din mesaje primesc link temporar de citire
  if (ip.length) { try { await signAvatars(ip); } catch (e) { } }
}
async function loadBlocks() {
  if (!approved()) return;
  const { data } = await sb.from("user_blocks").select("blocked").eq("blocker", S.uid);
  S.blocks = new Set((data || []).map(r => r.blocked));
}
async function markRead(peer) {
  const ids = S.msgs.filter(m => m.sender === peer && m.recipient === S.uid && !m.read_at).map(m => m.id);
  if (!ids.length) return;
  const at = new Date().toISOString();
  S.msgs.forEach(m => { if (ids.includes(m.id)) m.read_at = at; });
  await sb.from("messages").update({ read_at: at }).in("id", ids);
}
function openThread(id) {
  if (S.dmPhoto && S.peer !== id) { URL.revokeObjectURL(S.dmPhoto.url); S.dmPhoto = null; }
  S.tab = "messages"; S.peer = id; S.msgNew = false; S.msgMenu = false; S.msgSel = null; S.forceBottom = true;
  render(); markRead(id).then(render);
  setTimeout(() => document.getElementById("dm-" + id)?.focus({ preventScroll: true }), 50);
}
async function sendMessage() {
  if (S.dmBusy) return;
  const el = document.getElementById("dm-" + S.peer); const caption = (el?.value || "").trim();
  const ph = S.dmPhoto; if (!caption && !ph) return;
  let path = null, text = caption;
  if (ph) {
    S.dmBusy = true; render();
    try {
      const ext = ph.blob.type === "image/png" ? "png" : ph.blob.type === "image/webp" ? "webp" : "jpg";
      path = `${S.uid}/dm-${crypto.randomUUID ? crypto.randomUUID() : Date.now() + "-" + Math.random().toString(36).slice(2)}.${ext}`;
      const up = await sb.storage.from("photos").upload(path, ph.blob, { contentType: ph.blob.type || "image/jpeg", upsert: false });
      if (up.error) throw up.error;
    } catch (e) { S.dmBusy = false; toast(errText(e, "Poza nu s-a trimis. Încearcă din nou.")); return; }
    text = (caption || "📷 Poză") + "\n⟦img:" + path + "⟧";
  } else if (el) el.value = "";
  const { data: sentMsg, error } = await sb.from("messages").insert({ recipient: S.peer, text }).select("id").maybeSingle();
  if (!error && sentMsg && sentMsg.id) sb.functions.invoke(NOTIFY_FN, { body: { action: "message", message_id: sentMsg.id } }).catch(() => { });
  if (error) {
    if (path) sb.storage.from("photos").remove([path]);
    S.dmBusy = false;
    if (el && !ph) el.value = text;
    toast(/row-level security/i.test(error.message || "") ? "Nu poți trimite mesaje acestei persoane." : errText(error, "Mesajul nu s-a trimis.")); return;
  }
  if (ph) { URL.revokeObjectURL(ph.url); S.dmPhoto = null; S.dmBusy = false; const e2 = document.getElementById("dm-" + S.peer); if (e2) e2.value = ""; }
  await loadMessages(); S.forceBottom = true; render();
  document.getElementById("dm-" + S.peer)?.focus({ preventScroll: true });
}
async function deleteMessage(id) {
  S.confirm = null; S.msgSel = null;
  const old = S.msgs.find(m => m.id === id), oldImg = old && old.sender === S.uid ? dmParse(old).img : null;
  const { error, count } = await sb.from("messages").delete({ count: "exact" }).eq("id", id).eq("sender", S.uid);
  if (error) toast(errText(error, "Mesajul nu s-a putut șterge."));
  else if (count === 0) toast("Mesajul nu s-a putut șterge. Verifică permisiunile.");
  else if (oldImg) sb.storage.from("photos").remove([oldImg]).catch(() => { });
  await loadMessages(); render();
}
async function setBlock(peer, on) {
  S.msgMenu = false;
  const { error } = on ? await sb.from("user_blocks").insert({ blocked: peer }) : await sb.from("user_blocks").delete().eq("blocker", S.uid).eq("blocked", peer);
  if (error) { toast(errText(error)); return render(); }
  await loadBlocks();
  if (on) { S.peer = null; toast("Persoana a fost blocată."); } else toast("Persoana a fost deblocată.");
  render();
}

/* ---------------- INSTALARE SI INVITATII ---------------- */
const isNative = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
const isStandalone = () => isNative || (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); S.installEvt = e; if (S.screen === "app") render(); });
window.addEventListener("appinstalled", () => { S.installEvt = null; render(); });
// Fereastra de sus „Instalează aplicația”: apare oricui deschide NIKA în browser (nu în aplicația instalată).
// Se adaptează la ce poate face acel browser: buton direct (Chrome Android), pași pentru iPhone, ieșire din
// browserul din WhatsApp/Facebook (unde instalarea nu merge), sau pașii din meniu pentru alte browsere.
const UA = navigator.userAgent || "";
const isAndroid = /android/i.test(UA);
const inAppBrowser = /FBAN|FBAV|FB_IAB|Instagram|Messenger|MicroMessenger|Snapchat|TikTok|Twitter|LinkedInApp|Line\/|GSA\/|; wv\)/i.test(UA);
const isIosSafari = isIOS && /Safari\//.test(UA) && !/CriOS|FxiOS|EdgiOS|OPiOS|FBAN|FBAV|Instagram|GSA\//.test(UA);
const SNOOZE_KEY = "jhs-install-snooze", SNOOZE_MS = 3 * 864e5;
function installSnoozed() { if (S.installHidden) return true; try { return Date.now() - Number(localStorage.getItem(SNOOZE_KEY) || 0) < SNOOZE_MS; } catch (e) { return false; } }
function installBar() {
  if (isStandalone() || S.screen !== "app" || installSnoozed()) return "";
  let title = "Instalează aplicația NIKA", text = "", btn = "";
  if (S.installEvt) { text = "Se pune pe ecranul telefonului și se deschide ca orice aplicație."; btn = `<button class="btn primary small" data-act="install">Instalează</button>`; }
  else if (inAppBrowser) {
    text = isAndroid ? "Linkul s-a deschis în browserul din altă aplicație (WhatsApp, Facebook…), unde instalarea nu merge. Deschide-l în Chrome."
      : "Linkul s-a deschis în browserul din altă aplicație, unde instalarea nu merge. Deschide-l în Safari.";
    btn = isAndroid ? `<button class="btn primary small" data-act="open-chrome">Deschide în Chrome</button>` : `<button class="btn primary small" data-act="copy-link">Copiază linkul</button>`;
  }
  else if (isIOS) {
    text = isIosSafari ? "Apasă butonul Partajare (pătratul cu săgeată în sus), apoi „Adaugă pe ecranul principal”."
      : "Deschide linkul în Safari, apoi apasă Partajare și „Adaugă pe ecranul principal”.";
    if (!isIosSafari) btn = `<button class="btn primary small" data-act="copy-link">Copiază linkul</button>`;
  }
  else if (isAndroid) { text = "Din meniul browserului (⋮ sus, dreapta) alege „Instalează aplicația” sau „Adaugă pe ecranul principal”."; }
  else return "";
  return `<div class="install-bar" role="region" aria-label="Instalare aplicație"><div class="ib-t"><b>${title}</b><span class="ib-d">${esc(text)}</span></div>${btn}<button class="ib-x" data-act="install-hide" aria-label="Închide">×</button></div>`;
}
function installCard() { return ""; }
function siteLink() {
  if (CFG.siteUrl) return CFG.siteUrl.replace(/\/?$/, "/");
  if (!isNative && /^https?:$/.test(location.protocol) && !/^(localhost|127\.)/.test(location.hostname)) return location.origin + location.pathname.replace(/index\.html$/, "");
  return "";
}
function inviteCard() {
  const url = siteLink();
  if (!url) return `<section class="card"><h2>Invită pe cineva</h2><p class="muted small" style="margin:0">Linkul de invitație apare după ce aplicația e pusă pe site (adresa se completează în config.js).</p></section>`;
  let qr = "";
  try { const q = qrcode(0, "M"); q.addData(url); q.make(); qr = q.createSvgTag({ cellSize: 5, margin: 2, scalable: true }); } catch (e) { }
  return `<section class="card stack invite"><div><h2>Invită pe cineva</h2><p class="muted small" style="margin:0">Arată codul cuiva de lângă tine, de exemplu după Liturghie, sau trimite-i linkul. Fără cont poate vedea programul Liturghiilor, lecturile și sfinții zilei; contul gratuit se activează după confirmarea e-mailului și aprobarea administratorului.</p></div>
    ${qr ? `<div class="qr" role="img" aria-label="Cod QR cu adresa aplicației">${qr}</div>` : ""}
    <div class="invite-url">${esc(url)}</div>
    <div class="row"><button class="btn primary grow" data-act="share">Trimite linkul</button><button class="btn" data-act="copy-link">Copiază</button></div></section>`;
}
async function shareLink() {
  const url = siteLink(); const text = "Te invit în NIKA, comunitatea greco-catolicilor din Timișoara: lecturile și sfinții zilei, programul Liturghiilor, cereri de rugăciune și vești din parohii.";
  const CapShare = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Share;
  try {
    if (CapShare) return await CapShare.share({ title: "NIKA", text, url, dialogTitle: "Invită pe cineva" });
    if (navigator.share) return await navigator.share({ title: "NIKA", text, url });
  } catch (e) { if (e && e.name === "AbortError") return; }
  copyLink();
}
async function shareResursa(id) {
  const item = (S.resurseItems || []).find(x => x.id === id); if (!item) return;
  const autor = item.autor_name || "Necunoscut";
  const url = location.origin + location.pathname.replace(/index\.html$/, "") + "?resursa=" + encodeURIComponent(id);
  const tt = String(item.titlu || "").trim() || "o resursă";
  let text = `Ascultă: ${tt}`;
  if (item.data_predica) text += ` · ${item.data_predica}`;
  text += `\n${autor}`;
  text += `\n\nîn aplicația NIKA — Comunitatea greco-catolicilor din Timișoara\n${url}`;
  const CapShare = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Share;
  try {
    if (CapShare) return await CapShare.share({ title: tt, text, url, dialogTitle: "Distribuie" });
    if (navigator.share) return await navigator.share({ title: tt, text, url });
  } catch (e) { if (e && e.name === "AbortError") return; }
  try { await navigator.clipboard.writeText(text); toast("Textul a fost copiat. Lipește-l unde vrei să-l distribui."); }
  catch (e) { toast("Nu s-a putut distribui pe acest dispozitiv."); }
}
// Salvează doar ce distribui tu (titlu + conținut) într-un tabel public și întoarce linkul /s/<cod>.
// Dacă ceva nu merge (tabelul lipsește, fără semnal), întoarce null și se folosește linkul simplu.
async function makeShareLink(p, postText) {
  try {
    const base = siteLink(); if (!base || !S.uid) return null;
    const cut = (t, n) => t.length > n ? t.slice(0, n).replace(/\s+\S*$/, "") + "…" : t;
    const first = postText.split(/\n/)[0].trim();
    let title, desc = postText;
    if (p.kind === "event") {
      const d = p.event_at ? new Date(p.event_at) : null;
      const when = d && !isNaN(d) ? `${d.toLocaleDateString(LOC(), { weekday: "long", day: "numeric", month: "long" })}, ora ${d.toLocaleTimeString(LOC(), { hour: "2-digit", minute: "2-digit" })}` : "";
      title = "Eveniment: " + cut(first || "în comunitatea NIKA", 70);
      desc = [when, p.place].filter(Boolean).join(" · ") + (postText ? " — " + postText : "");
    } else title = cut(first, 90) || "Postare din comunitatea NIKA";
    // Postare cu poză: în previzualizare apare poza, iar sub ea „Postat în NIKA”.
    let image_url = null;
    if (p.image_path) {
      try { const { data: sg } = await sb.storage.from("photos").createSignedUrl(p.image_path, 60 * 60 * 24 * 365); image_url = (sg && sg.signedUrl) || null; } catch (e) { }
      if (image_url && p.kind !== "event") { title = "Postat în NIKA"; desc = postText; }
    }
    const row = { title: cut(title, 190), description: cut(desc, 380) || null };
    let res = image_url ? await sb.from("shares").insert({ ...row, image_url }).select("id").single() : null;
    if (res && res.error) console.warn("shares.image_url", res.error);   // de obicei: lipseste coloana image_url din tabelul shares (vezi SQL)
    if (!res || res.error) res = await sb.from("shares").insert(row).select("id").single();   // coloana image_url lipsește încă: previzualizare fără poză
    const { data, error } = res;
    if (error || !data || !data.id) return null;
    return base + "s/" + data.id;
  } catch (e) { return null; }
}
// Începutul postării (2–3 rânduri, max ~220 de caractere), tăiat la sfârșit de cuvânt.
function postaPreview(t) {
  const lines = String(t || "").split(/\n/).map(x => x.trim()).filter(Boolean).slice(0, 3);
  let out = lines.join("\n"); const MAX = 220;
  if (out.length > MAX) out = out.slice(0, MAX).replace(/\s+\S*$/, "") + "…";
  const cut = out.replace(/…$/, "").replace(/\s+/g, "") !== String(t || "").replace(/\s+/g, "");
  return { text: out, cut };
}
async function sharePost(id) {
  const p = S.posts.find(x => x.id === id); if (!p || p.kind === "prayer" || p.kind === "suggestion") return;
  const postText = (p.text || "").trim();
  const prev = postaPreview(postText);
  let text = "";
  if (p.kind === "event" && p.event_at) {
    const d = new Date(p.event_at);
    text += `📅 ${d.toLocaleDateString(LOC(), { weekday: "long", day: "numeric", month: "long" })}, ora ${d.toLocaleTimeString(LOC(), { hour: "2-digit", minute: "2-digit" })}${p.place ? " · " + p.place : ""}`;
  }
  if (prev.text) text += (text ? "\n\n" : "") + prev.text;
  const intro = prev.cut ? "Citește întreaga postare la:" : "Vezi postarea la:";
  // Link cu previzualizare: în WhatsApp etc. apare cardul cu titlul și conținutul postării, nu doar adresa.
  const rich = await makeShareLink(p, postText);
  const photoCard = !!(rich && p.image_path && p.kind !== "event");
  if (photoCard) text = `${rich}?p=${encodeURIComponent(p.id)}`;   // doar linkul: aplicațiile arată cardul cu poza și „Postat în NIKA”
  else if (rich) text += `${text ? "\n\n" : ""}${intro}\n${rich}?p=${encodeURIComponent(p.id)}`;
  else {
    const app = siteLink();
    text += `${text ? "\n\n" : ""}${prev.cut ? "Citește întreaga postare în aplicația NIKA" : "În aplicația NIKA"} — Comunitatea greco-catolicilor din Timișoara${app ? ":\n" + app + "?post=" + encodeURIComponent(p.id) : ""}`;
  }
  const CapShare = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Share;
  try {
    if (CapShare) return await CapShare.share({ title: "NIKA", text, dialogTitle: "Distribuie" });
    if (navigator.share) {
      const data = { title: "NIKA", text };
      const img = p.image_path && S.imgUrls[p.image_path];
      if (img && !photoCard && navigator.canShare) {
        try {
          const blob = await (await fetch(img)).blob();
          const file = new File([blob], "jhs." + ((blob.type.split("/")[1] || "jpg").replace("jpeg", "jpg")), { type: blob.type || "image/jpeg" });
          if (navigator.canShare({ files: [file] })) data.files = [file];
        } catch (e) { }
      }
      return await navigator.share(data);
    }
  } catch (e) { if (e && e.name === "AbortError") return; }
  try { await navigator.clipboard.writeText(text); toast("Textul postării a fost copiat. Lipește-l unde vrei să-l distribui."); }
  catch (e) { toast("Nu s-a putut distribui pe acest telefon."); }
}
async function copyLink() {
  const url = siteLink();
  try { await navigator.clipboard.writeText(url); toast("Linkul a fost copiat."); }
  catch (e) { toast("Copiază linkul de sub codul QR."); }
}

/* ---------------- NOTIFICARI (administrator) ---------------- */
let NOTIFY_FN = (window.IMPREUNA_CONFIG && window.IMPREUNA_CONFIG.notifyFn) || "notify";
// Cheia publica VAPID poate sta si in config.js (vapidPublicKey) - e publica. Atunci pornirea notificarilor nu mai depinde de functie.
const VAPID_PUB = (window.IMPREUNA_CONFIG && window.IMPREUNA_CONFIG.vapidPublicKey) || "";
// Explica pe intelesul tuturor de ce n-a raspuns functia (cod HTTP + mesaj), ca sa stim ce e de reparat in Supabase.
async function fnErrText(fn, error, data) {
  if (!error) return `funcția „${fn}" a răspuns, dar fără cheia publică (lipsește secretul VAPID_PUBLIC_KEY?)`;
  const st = error.context && error.context.status;
  let body = "";
  try { if (error.context && typeof error.context.text === "function") body = (await error.context.clone().text()).slice(0, 120); } catch (e) { }
  if (st === 404) return `funcția „${fn}" nu există în Supabase (a fost ștearsă sau are alt nume)`;
  if (st === 401 || st === 403) return `funcția „${fn}" refuză accesul (cod ${st}; verifică „Verify JWT" / „Enforce JWT")`;
  if (st >= 500) return `funcția „${fn}" are o eroare internă (cod ${st}${body ? ": " + body : ""}); probabil lipsesc secretele VAPID`;
  if (st) return `funcția „${fn}" a răspuns cu codul ${st}${body ? ": " + body : ""}`;
  return `funcția „${fn}" nu răspunde (${String(error.message || error.name || "fără conexiune").slice(0, 80)})`;
}
// Ia cheia publica: din config, altfel de la functia configurata, apoi de la "notify" (numele implicit), cu limita de timp.
async function pushKey() {
  if (VAPID_PUB) return { key: VAPID_PUB };
  const names = [...new Set([NOTIFY_FN, "notify"])];
  let why = "";
  for (const fn of names) {
    try {
      const r = await Promise.race([sb.functions.invoke(fn, { body: { action: "key" } }), new Promise((_, rej) => setTimeout(() => rej(new Error("nu a răspuns în 10 secunde")), 10000))]);
      if (!r.error && r.data && r.data.publicKey) { NOTIFY_FN = fn; return { key: r.data.publicKey }; }
      console.warn("notify key", fn, r.error, r.data);
      if (!why) why = await fnErrText(fn, r.error, r.data);
    } catch (e) { if (!why) why = `funcția „${fn}" ${String(e.message || e).slice(0, 80)}`; }
  }
  return { why };
}
const pushSupported = () => !isNative && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
function b64u(str) { const p = "=".repeat((4 - str.length % 4) % 4); const b = atob((str + p).replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from(b, c => c.charCodeAt(0)); }
async function pushCheck() {
  if (!pushSupported()) { S.push = "unsupported"; return; }
  if (Notification.permission === "denied") { S.push = "denied"; return; }
  try { const reg = await navigator.serviceWorker.getRegistration(); const sub = reg && await reg.pushManager.getSubscription(); S.push = sub ? "on" : "off"; } catch (e) { S.push = "off"; }
}
async function pushOn() {
  S.pushBusy = true; S.pushMsg = ""; render();
  try {
    if (await Notification.requestPermission() !== "granted") { S.push = "denied"; throw new Error("perm"); }
    const reg = await navigator.serviceWorker.ready;
    const pk = await pushKey();
    if (!pk.key) { const err = new Error("key"); err.why = pk.why; throw err; }
    const data = { publicKey: pk.key };
    let sub = await reg.pushManager.getSubscription();
    if (sub) {   // abonament facut cu o alta cheie VAPID = notificarile nu ajung niciodata; il refacem
      try {
        const cur = sub.options && sub.options.applicationServerKey && new Uint8Array(sub.options.applicationServerKey);
        const want = b64u(data.publicKey);
        if (!cur || cur.length !== want.length || cur.some((v, i) => v !== want[i])) { await sb.from("push_subscriptions").delete().eq("endpoint", sub.endpoint); await sub.unsubscribe(); sub = null; }
      } catch (e) { }
    }
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(data.publicKey) });
    const j = sub.toJSON();
    const { error: e2 } = await sb.from("push_subscriptions").insert({ endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth });
    if (e2 && !/duplicate|23505|conflict/i.test((e2.code || "") + " " + (e2.message || ""))) throw e2;
    S.push = "on"; S.pushMsg = "Notificările sunt pornite pe acest telefon.";
  } catch (e) {
    const why = String((e && (e.message || e.name)) || "").slice(0, 120);
    if (S.push !== "denied") S.pushMsg = why === "key" ? `Nu am putut porni notificările: ${(e && e.why) || `funcția „${NOTIFY_FN}" din Supabase nu răspunde`}.` : `Nu am putut porni notificările (${why || "eroare necunoscută"}).`;
  }
  S.pushBusy = false; render();
}
// Notificări automate: la fiecare deschidere a aplicației.
//  - dacă permisiunea e deja acordată: refăcem în liniște abonamentul (și îl salvăm în Supabase) dacă a dispărut sau e vechi;
//  - dacă încă nu s-a cerut permisiunea: o cerem la prima atingere a ecranului (browserul cere un gest al utilizatorului).
let pushAutoBusy = false, pushGestureArmed = false;
async function pushQuiet() {
  const reg = await navigator.serviceWorker.ready;
  const pk = await pushKey(); if (!pk.key) return false;
  const want = b64u(pk.key);
  let sub = await reg.pushManager.getSubscription();
  if (sub) {
    try {
      const cur = sub.options && sub.options.applicationServerKey && new Uint8Array(sub.options.applicationServerKey);
      if (!cur || cur.length !== want.length || cur.some((v, i) => v !== want[i])) { await sb.from("push_subscriptions").delete().eq("endpoint", sub.endpoint); await sub.unsubscribe(); sub = null; }
    } catch (e) { }
  }
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: want });
  const j = sub.toJSON();
  const { error } = await sb.from("push_subscriptions").insert({ endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth });
  if (error && !/duplicate|23505|conflict/i.test((error.code || "") + " " + (error.message || ""))) return false;
  return true;
}
async function pushAuto() {
  if (!pushSupported() || !S.uid || !approved() || pushAutoBusy) return;
  if (Notification.permission === "denied") return;
  if (Notification.permission === "granted") {
    pushAutoBusy = true;
    try { if (await pushQuiet()) { if (S.push !== "on") { S.push = "on"; render(); } } } catch (e) { console.warn("pushAuto", e); }
    pushAutoBusy = false;
    return;
  }
  if (pushGestureArmed) return;
  pushGestureArmed = true;
  const go = () => {
    document.removeEventListener("pointerdown", go, true); pushGestureArmed = false;
    if (Notification.permission === "default" && S.push !== "on") pushOn().then(() => { if (S.push === "on") toast("Notificările sunt pornite."); });
  };
  document.addEventListener("pointerdown", go, true);
}
document.addEventListener("visibilitychange", () => { if (!document.hidden && S.screen === "app") pushAuto(); });
async function pushOff() {
  S.pushBusy = true; render();
  try {
    const reg = await navigator.serviceWorker.getRegistration(); const sub = reg && await reg.pushManager.getSubscription();
    if (sub) { await sb.from("push_subscriptions").delete().eq("endpoint", sub.endpoint); await sub.unsubscribe(); }
    S.push = "off"; S.pushMsg = "Notificările sunt oprite pe acest telefon.";
  } catch (e) { S.pushMsg = "Nu am putut opri notificările."; }
  S.pushBusy = false; render();
}
async function pushTest() {
  S.pushBusy = true; S.pushMsg = ""; render();
  let why = "";
  try {
    const { data, error } = await sb.functions.invoke(NOTIFY_FN, { body: { action: "test" } });
    if (!error && data && data.sent) S.pushMsg = "Am trimis o notificare de test. Ar trebui să apară în câteva secunde.";
    else {
      if (error) why = await fnErrText(NOTIFY_FN, error, data);
      else why = data && data.error ? String(data.error).slice(0, 140) : data && data.sent === 0 ? "funcția n-a găsit niciun telefon abonat sau serverul de push a respins notificarea (cheile VAPID din Supabase nu se potrivesc cu cele din config.js)" : "funcția a răspuns neașteptat: " + JSON.stringify(data || {}).slice(0, 120);
      console.warn("push test", error, data);
      S.pushMsg = "Notificarea de test nu a plecat: " + why + ".";
    }
  } catch (e) { S.pushMsg = "Notificarea de test nu a plecat: " + String((e && e.message) || e).slice(0, 120) + "."; }
  S.pushBusy = false; render();
}
// Mesaj în aplicație pentru cei cu notificările oprite: fără ele nu pot primi apeluri cu ecranul stins.
function pushAskKey() { return "nika-pushask-" + (S.uid || ""); }
function pushAsk() {
  if (!approved() || S.pushAskHide || S.tab === "account") return "";
  if (S.push !== "off" && S.push !== "denied") return "";
  try { const t = +localStorage.getItem(pushAskKey()) || 0; if (Date.now() - t < 6 * 3600 * 1000) return ""; } catch (e) { }
  const denied = S.push === "denied";
  return `<section class="card stack" style="border:2px solid var(--accent,#6366f1)" role="alert"><h2>📞 Pornește notificările</h2>
    <p style="margin:0">${denied ? "Notificările sunt blocate pentru NIKA în setările telefonului. Ca să primești apeluri și mesaje chiar cu ecranul stins, deschide setările browserului sau ale aplicației, la Notificări, și alege „Permite\"." : "Fără notificări nu te poate suna nimeni când NIKA e închisă sau ecranul e stins, și nu vezi mesajele noi. Durează o atingere."}</p>
    <div class="row">${denied ? "" : `<button class="btn primary" data-act="push-ask-on"${S.pushBusy ? " disabled" : ""}>Pornește notificările</button>`}<button class="btn" data-act="push-ask-later">Mai târziu</button></div></section>`;
}
function pushCard() {
  if (!approved()) return "";
  const what = isAdmin() ? "când primești un mesaj privat sau un apel" : "când îți scrie sau te sună cineva";
  const st = S.push;
  let body;
  if (st === "unsupported") body = `<p class="muted small" style="margin:0">Pe acest telefon notificările merg doar dacă NIKA e instalată pe ecran (pe iPhone: Distribuie → Adaugă pe ecranul principal, apoi deschide NIKA de pe iconiță).</p>`;
  else if (st === "denied") body = `<p class="muted small" style="margin:0">Notificările sunt blocate pentru NIKA. Le poți permite din setările telefonului sau ale browserului (Setări site → Notificări), apoi revino aici.</p>`;
  else if (st === "on") body = `<p class="muted small" style="margin:0">Primești o notificare ${what}.</p><div class="row"><button class="btn small" data-act="push-test" ${S.pushBusy ? "disabled" : ""}>Trimite o notificare de test</button><button class="btn ghost small" data-act="push-off" ${S.pushBusy ? "disabled" : ""}>Oprește</button></div>`;
  else body = `<p class="muted small" style="margin:0">Primește o notificare pe telefon ${what}, chiar dacă aplicația e închisă. Textul mesajelor nu apare în notificare.</p><div class="row"><button class="btn primary small" data-act="push-on" ${S.pushBusy ? "disabled" : ""}>${S.pushBusy ? "Se pornesc…" : "Pornește notificările"}</button></div>`;
  return `<section class="card stack"><h2>Notificări</h2>${body}${S.pushMsg ? `<div class="ok">${esc(S.pushMsg)}</div>` : ""}</section>`;
}

/* ---------------- COMUNITATE ---------------- */
// Buton către Shorts NIKA (shorturi YouTube de pe canale catolice, redate în aplicație, unul după altul)
function shortsCard() {
  if (!(((window.IMPREUNA_CONFIG || {}).shortsChannels || []).length)) return "";
  return `<button type="button" data-shorts-open="1" style="all:unset;width:100%;box-sizing:border-box;cursor:pointer;display:block;margin-bottom:10px"><div class="card" style="padding:14px 16px;display:flex;align-items:center;gap:12px"><span style="width:40px;height:40px;border-radius:12px;background:rgba(139,0,0,.1);display:flex;align-items:center;justify-content:center;flex-shrink:0"><svg width="20" height="20" viewBox="0 0 24 24" fill="#8B0000"><polygon points="6 3 20 12 6 21 6 3"/></svg></span><span style="flex:1"><span style="display:block;font-size:16px;font-weight:700;color:var(--fg)">Shorturi catolice</span><span style="display:block;font-size:12px;color:#5A6576;margin-top:2px">Se continuă singure, unul după altul, chiar în NIKA</span></span><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#5A6576" stroke-width="2"><polyline points="9 6 15 12 9 18"/></svg></div></button>`;
}
// Rugăciunile zilei (în locul grilei de shorturi din Comunitate): fiecare titlu duce direct la rugăciunea din secțiunea Rugăciuni.
// Rozariul se deschide la misterele zilei: luni și sâmbătă bucurie, marți și vineri durere, miercuri și duminică mărire, joi lumină.
const ROZ_ZI = ["marire", "bucurie", "durere", "marire", "lumina", "durere", "bucurie"], ROZ_NUME = { bucurie: "bucurie", lumina: "lumină", durere: "durere", marire: "mărire" };
// v469: prima rugăciune depinde de oră; celelalte urmează în ordinea zilei.
// 05–10 dimineață, 11–13 Angelus, 13–16 Coronița; în rest, după dimineață, Rozariul rămâne primul
function prayerFirst(h) { return h >= 5 && h < 10 ? 0 : h >= 11 && h < 13 ? 1 : h >= 13 && h < 16 ? 3 : 2; }
function prayerTiles() {
  const roz = ROZ_ZI[new Date().getDay()];
  const T = [
    ["todea-dimineata", "Rugăciunea de dimineață", ""],
    ["angelus", "Angelus", ""],
    ["rozariu-" + roz, "Sfântul Rozariu", "mistere de " + ROZ_NUME[roz]],
    ["coronita-milostivirii", "Rozariul Milostivirii Divine", ""],
    ["todea-seara", "Rugăciunea de seară", ""]
  ];
  const first = prayerFirst(new Date().getHours());
  const fab = S.tab === "community" && !S.composing ? `<button type="button" class="pz-fab" data-fab="1" data-act="compose" data-k="post" aria-label="Scrie o postare">+</button>` : "";
  return `<section class="pz" aria-label="Rugăciunile zilei" data-first="${first}">${T.map((x, k) => (first + k) % T.length).map(i => { const [id, t, sub] = T[i]; return `<button type="button" class="pz-btn pz-c${i}" data-pray="${id}"><span class="pv-ring" aria-hidden="true"><i></i></span><span class="pz-t">${esc(t)}</span>${sub ? `<span class="pz-s">${esc(sub)}</span>` : ""}</button>`; }).join("")}</section>${fab}`;
}
document.addEventListener("click", e => { if (e.target.closest && e.target.closest("[data-fab]")) window.scrollTo({ top: 0, behavior: "smooth" }); });
document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-pray]"); if (b && window.NikaApp && window.NikaApp.openRug) { e.preventDefault(); window.NikaApp.openRug(b.dataset.pray); } });
// Dacă aplicația rămâne deschisă (sau revine din fundal) și s-a schimbat intervalul orar, rearanjăm rugăciunile
function prayerRefresh() {
  const el = document.querySelector(".pz");
  if (!el || document.hidden || +el.dataset.first === prayerFirst(new Date().getHours())) return;
  const t = document.createElement("div"); t.innerHTML = prayerTiles(); el.replaceWith(t.querySelector(".pz"));
}
document.addEventListener("visibilitychange", prayerRefresh);
setInterval(prayerRefresh, 60000);
// Loc rezervat pentru grila de shorturi (3 pe rând) de sub caseta de postare; o desenează shorts-nika.js
function shortsSlot() {
  if (!(((window.IMPREUNA_CONFIG || {}).shortsChannels || []).length)) return "";
  return `<div id="snf-slot" class="snf-slot" aria-label="Shorturi catolice"></div>`;
}
// Al doilea rând, chiar sub primul: shorturi despre viața de familie creștină (familyShortsChannels), desenate tot de shorts-nika.js
function familySlot() {
  if (!(((window.IMPREUNA_CONFIG || {}).familyShortsChannels || []).length)) return "";
  return `<div id="snf-slot-fam" class="snf-slot" aria-label="Shorturi despre familie"></div>`;
}
function community() {
  if (guest()) return guestCommunity();
  if (!approved()) return accountView();
  const sub = S.comSub === "prayers" ? "prayers" : S.comSub === "anunturi" ? "anunturi" : "wall";
  const seg = `<div class="seg" role="group" aria-label="Comunitate">${[["wall", "Postări"], ["prayers", "Rugăciuni"], ["anunturi", "Anunțuri"]].map(([k, l]) => `<button data-act="com-sub" data-k="${k}" aria-pressed="${sub === k}">${l}</button>`).join("")}</div>`;
  if (sub === "prayers") return seg + prayers();
  if (sub === "anunturi") return seg + anunturiTab();
  return reelsFullscreen() + seg + wall();
}
// Evenimentele comunității (postările de tip „eveniment”); cele viitoare primele. Anunțurile importante pentru Acasă le pun doar administratorul și cei aleși de el.
function eventsTab() {
  let h = `<section class="stack"><h3 style="margin:0">Evenimente</h3><p class="muted small" style="margin:0">Liturghii la sărbători, Vecernie, Acatist, pelerinaje, cateheze sau întâlniri de tineret.</p>`;
  h += composer(["event"]);
  if (!S.feedLoaded) h += `<div class="note">Se încarcă evenimentele…</div>`;
  else {
    const today = dayKey(new Date());
    const k = p => p.event_at ? dayKey(new Date(p.event_at)) : "";
    const all = S.posts.filter(p => !S.blocks.has(p.author) && p.kind === "event");
    const list = [...all.filter(p => k(p) >= today).sort((a, b) => String(a.event_at).localeCompare(String(b.event_at))), ...all.filter(p => k(p) < today)];
    if (!list.length) h += `<div class="card empty"><h2>Niciun eveniment programat</h2><p class="muted">Când cineva anunță un eveniment, îl vezi aici.</p></div>`;
    h += list.map(postCard).join("");
    if (S.feedMore) h += `<button class="btn block" data-act="more">Mai multe evenimente</button>`;
  }
  h += `</section>`;
  return h;
}
function membersView() {
  const ids = Object.values(S.profiles).filter(p => p.status === "approved").sort((a, b) => (a.name || "").trim().localeCompare((b.name || "").trim(), "ro", { sensitivity: "base" }));
  let h = "";
  h += `<section class="stack"><h3>${ids.length} ${ids.length === 1 ? "membru" : "membri"}</h3><div class="card members" style="padding:4px 16px">${ids.map(p => `<div class="member">${avatar(p.id)}<div style="min-width:0;flex:1"><div class="nm">${esc(p.name || "Membru")}${p.id === S.uid ? ` <span class="muted small">(tu)</span>` : ""}${p.role === "admin" ? ` <span class="tag">admin</span>` : ""}${S.anuntAutori.has(p.id) ? ` <span class="tag">anunțuri</span>` : ""}</div>${p.parohie ? `<div class="par">${esc(p.parohie)}</div>` : ""}${p.despre ? `<div class="bio">${esc(p.despre)}</div>` : ""}
      ${p.id !== S.uid ? `<div class="row" style="gap:4px;flex-wrap:wrap;margin-top:4px"><button class="btn ghost small" data-act="open-thread" data-id="${esc(p.id)}" style="padding-left:0">Trimite mesaj</button></div>` : ""}
      ${isAdmin() && p.id !== S.uid && p.role !== "admin" ? `<button class="btn ghost small" data-act="an-autor" data-id="${esc(p.id)}" style="padding-left:0">${S.anuntAutori.has(p.id) ? "Scoate dreptul de anunțuri importante" : "Poate pune anunțuri importante"}</button>` : ""}
      ${isAdmin() && p.id !== S.uid ? (S.confirm === "b:" + p.id ? `<div class="confirm" style="margin-top:6px">Suspenzi accesul lui ${esc(p.name || "acest membru")}? <button class="btn danger small" data-act="member" data-id="${esc(p.id)}" data-s="blocked">Da</button><button class="btn small" data-act="cancel">Nu</button></div>` : `<button class="btn ghost small" data-act="ask-block" data-id="${esc(p.id)}" style="padding-left:0">Suspendă</button>`) : ""}</div></div>`).join("")}</div></section>`;
  return h;
}
// Folderul „Informații” din Cont: explică tot ce poate face aplicația. Textele sunt în info-nika.js (window.NIKA_INFO).
function infoFolder() {
  const data = (window.NIKA_INFO || []).filter(x => !x.admin || isAdmin());
  if (!data.length) return "";
  const open = !!S.infoTop;
  let h = `<section class="card stack"><button type="button" data-act="info-toggle" data-k="_top" aria-expanded="${open}" style="all:unset;cursor:pointer;display:flex;align-items:center;gap:12px;width:100%;box-sizing:border-box">
      <span style="width:40px;height:40px;border-radius:12px;background:rgba(139,0,0,.1);display:flex;align-items:center;justify-content:center;flex-shrink:0;font-size:20px" aria-hidden="true">📁</span>
      <span style="flex:1"><span style="display:block;font-size:16px;font-weight:700;color:var(--fg)">Informații</span><span class="muted small" style="display:block">Tot ce poate face NIKA, pe scurt și pe înțeles</span></span>
      <span class="muted" aria-hidden="true">${open ? "⌃" : "⌄"}</span></button>`;
  if (open) {
    h += data.map(sec => {
      const on = S.infoSec === sec.k;
      return `<div style="border-top:1px solid rgba(0,0,0,.08);padding-top:10px"><button type="button" data-act="info-toggle" data-k="${esc(sec.k)}" aria-expanded="${on}" style="all:unset;cursor:pointer;display:flex;align-items:center;gap:10px;width:100%;box-sizing:border-box">
          <span aria-hidden="true" style="font-size:18px">${sec.ic || "📄"}</span><span style="flex:1;font-weight:700;color:var(--fg)">${esc(sec.t)}</span><span class="muted" aria-hidden="true">${on ? "⌃" : "⌄"}</span></button>
        ${on ? `<div class="stack" style="gap:10px;margin-top:10px">${sec.items.map(([a, b]) => `<div><b>${esc(a)}</b><p class="muted" style="margin:2px 0 0">${esc(b)}</p></div>`).join("")}</div>` : ""}</div>`;
    }).join("");
  }
  return h + `</section>`;
}
function accountView() {
  let h = statusCard();
  const me = S.me || {};
  if (S.editProfile) h += `<section class="card stack"><h2>Profilul tău</h2>
      <div class="av-edit">${avatar(S.uid, false)}<div class="stack" style="gap:6px"><button class="btn small" data-act="pick-avatar" ${S.avBusy ? "disabled" : ""}>${S.avBusy ? "Se încarcă…" : me.avatar_path ? "Schimbă poza" : "Alege o poză"}</button>${me.avatar_path ? `<button class="btn ghost small" data-act="rm-avatar" ${S.avBusy ? "disabled" : ""} style="padding-left:0">Scoate poza</button>` : ""}</div></div>
      <label class="f">Numele tău<input type="text" id="pf-name" data-keep maxlength="60" value="${esc(me.name || "")}"></label>
      <label class="f">Parohia (opțional)<input type="text" id="pf-par" data-keep maxlength="80" list="parohii" value="${esc(me.parohie || "")}"></label>
      ${nearBtn("pf-par")}
      <label class="f">Câteva cuvinte despre tine (opțional)<textarea id="pf-bio" data-keep maxlength="300" style="min-height:64px">${esc(me.despre || "")}</textarea></label>
      ${S.formErr ? `<div class="err">${esc(S.formErr)}</div>` : ""}
      <div class="row"><span class="grow"></span><button class="btn" data-act="cancel-profile">Renunț</button><button class="btn primary" data-act="save-profile">Salvează</button></div></section>`;
  else h += `<section class="card"><div class="member" style="padding:0">${avatar(S.uid)}<div style="min-width:0;flex:1"><div class="nm">${esc(me.name || "Fără nume")}${isAdmin() ? ` <span class="tag">administrator</span>` : ""}</div>${me.parohie ? `<div class="par">${esc(me.parohie)}</div>` : ""}${me.despre ? `<div class="bio">${esc(me.despre)}</div>` : ""}<div class="muted small">${esc(S.session?.user?.email || "")}</div></div></div>
      ${ritRow()}
      ${langPicker()}
      <div class="row" style="margin-top:10px"><button class="btn small" data-act="edit-profile">Editează profilul</button></div></section>`;
  h += infoFolder();
  if (approved()) h += membersView();
  h += pushCard();
  h += `<section class="card stack">${nearCard()}</section>`;

  if (isAdmin()) h += adminPanel();



  h += inviteCard();
  h += `<section class="card"><h2>Reguli ale comunității</h2><ol class="rules">${RULES.map(r => `<li>${esc(r)}</li>`).join("")}</ol></section>
    <section class="card"><details class="legal"><summary>Politica de confidențialitate</summary>${PRIVACY}</details></section>
    <section class="card"><div class="menu">
      ${isAdmin() ? `<button data-act="export-data">Exportă datele aplicației (admin) <span class="muted">›</span></button>` : ""}
      <button data-act="logout">Ieși din cont <span class="muted">›</span></button>
      ${S.confirm === "delete-account" ? `<div class="confirm" style="margin:8px 0">Ștergi definitiv contul, postările, comentariile și pozele tale? Nu se poate anula.<span class="grow"></span><button class="btn danger small" data-act="delete-account-yes">Da, șterge tot</button><button class="btn small" data-act="cancel">Nu</button></div>` : `<button class="danger" data-act="delete-account">Șterge contul <span>›</span></button>`}
    </div></section>
    <p class="muted small" style="text-align:center;margin:0">NIKA · Comunitatea greco-catolicilor din Timișoara · versiunea 1.0</p>
    <p class="muted small" style="text-align:center;margin:0">Build ${esc((document.querySelector('meta[name="nika-build"]') || {}).content || "?")} · ${canEditProgram() ? "poți edita orele din program" : "nu ai drept de editare a programului"}</p>`;
  return h;
}
/* ---------------- Anunțuri (publică oricine, admin șterge și fixează) ---------------- */
function anunCard(a) {
  const canDel = a.author === S.uid || isAdmin();
  let h = `<article id="an-${esc(a.id)}" class="card post ${a.pinned ? "pinned" : ""}"><div class="who">${avatar(a.author)}<div><div class="nm">${esc(a.autor_nume || nameOf(a.author))}</div><div class="meta">${esc(rel(a.created_at))}</div></div><span class="spacer"></span>${a.pinned ? `<span class="chip event">Fixat</span>` : ""}</div>
    <p class="text" translate="no">${rich(a.text)}</p>
    <div class="acts"><button class="btn ghost" data-act="an-share" data-id="${esc(a.id)}">Distribuie linkul</button></div>
    ${(canDel || isAdmin()) ? `<div class="acts"><span class="grow"></span>${isAdmin() ? `<button class="btn ghost" data-act="an-pin" data-id="${esc(a.id)}">${a.pinned ? "Nu mai fixa" : "Fixează sus"}</button>` : ""}${canDel ? `<button class="btn ghost" data-act="an-del" data-id="${esc(a.id)}">Șterge</button>` : ""}</div>` : ""}`;
  if (S.confirm === "a:" + a.id) h += `<div class="confirm">Ștergi definitiv anunțul?<span class="grow"></span><button class="btn danger small" data-act="an-del-yes" data-id="${esc(a.id)}">Da, șterge</button><button class="btn small" data-act="cancel">Nu</button></div>`;
  return h + `</article>`;
}
function anunturiTab() {
  if (!approved() && !READONLY()) return membersOnly("Anunțurile");
  let h = READONLY() ? "" : S.anunOpen
    ? `<section class="card stack" aria-label="Anunț nou">${canImportant() ? `<div class="seg" role="group" aria-label="Tipul anunțului"><button data-act="an-type" data-k="simple" aria-pressed="${S.anunType==="simple"||!S.anunType}">Anunț simplu</button><button data-act="an-type" data-k="important" aria-pressed="${S.anunType==="important"}">Important</button>${isAdmin() ? `<button data-act="an-type" data-k="broadcast" aria-pressed="${S.anunType==="broadcast"}">📢 Mesaj pentru toți</button>` : ""}</div>${S.anunType==="important" ? `<p class="muted small" style="margin:0">Apare pe pagina principală, după program.</p>` : S.anunType==="broadcast" ? `<p class="muted small" style="margin:0">Apare ca banner vizibil tuturor, deasupra celorlalte anunțuri.</p>` : ""}` : ""}<textarea id="an-text" data-keep maxlength="2000" placeholder="Scrie anunțul…"></textarea>${S.anunErr ? `<div class="err">${esc(S.anunErr)}</div>` : ""}<div class="row"><span class="grow"></span><button class="btn ghost" data-act="an-cancel">Renunț</button><button class="btn primary" data-act="an-publish" ${S.busy ? "disabled" : ""}>${S.busy ? "Se publică…" : "Publică"}</button></div></section>`
    : `<button class="card compose-open" data-act="an-open">${avatar(S.uid, false)}<span>Scrie un anunț pentru toți…</span></button>`;
  if (S.anunJust && (S.anunturi || []).some(x => x.id === S.anunJust)) h = `<section class="card stack" role="status" aria-label="Anunț publicat"><b>Anunțul a fost publicat.</b><p class="muted small" style="margin:0">Îl poți trimite și altora: linkul se deschide direct în NIKA, la anunț.</p><div class="row"><button class="btn primary" data-act="an-share" data-id="${esc(S.anunJust)}">Distribuie linkul</button><button class="btn ghost" data-act="an-just-close">Închide</button></div></section>` + h;
  if (S.wantAn && S.anunLoaded) { const wid = S.wantAn; S.wantAn = null; setTimeout(() => { const n = document.getElementById("an-" + wid); if (n && n.scrollIntoView) { n.scrollIntoView({ block: "center" }); n.classList.add("flash"); setTimeout(() => n.classList.remove("flash"), 2500); } }, 150); }
  if (S.anunMissing) return h + `<div class="note">${isAdmin() ? "Anunțurile nu merg încă: rulează o dată fișierul <b>supabase/program-anunturi.sql</b> în Supabase." : "Anunțurile vor fi disponibile în curând."}</div>`;
  if (!S.anunLoaded) return h + `<div class="note">Se încarcă anunțurile…</div>`;
  const simple = S.anunturi.filter(a => !a.important);
  if (!simple.length) return h + `<div class="card empty"><h2>Niciun anunț încă</h2><p class="muted">${READONLY() ? "Anunțurile noi vor apărea aici." : "Orice membru poate publica aici o veste pentru toată comunitatea."}</p></div>`;
  return h + simple.map(anunCard).join("");
}
async function loadAnunturi() {
  const q = cols => sb.from("anunturi").select(cols).order("created_at", { ascending: false }).limit(100);
  let r = await q("id,author,text,pinned,important,created_at");
  if (r.error && /important/i.test(r.error.message || "")) { S.noImportant = true; r = await q("id,author,text,pinned,created_at"); }
  else if (!r.error) S.noImportant = false;
  if (r.error) { S.anunMissing = true; return; }
  S.anunMissing = false; S.anunLoaded = true;
  S.anunturi = (r.data || []).slice().sort((x, y) => (y.pinned ? 1 : 0) - (x.pinned ? 1 : 0));
}
async function publishAnun() {
  if (S.busy || !approved()) return;
  const text = ($("#an-text")?.value || "").trim();
  if (!text) { S.anunErr = "Scrie anunțul."; return render(); }
  const type = S.anunType || "simple";
  const imp = canImportant() && (type === "important" || type === "broadcast");
  const broadcast = isAdmin() && type === "broadcast";
  if (imp && S.noImportant) { S.anunErr = "Pentru anunțuri importante, rulează o dată fișierul anunturi-importante.sql în Supabase."; return render(); }
  S.busy = true; S.anunErr = ""; render();
  const row = { text }; if (imp) row.important = true; if (broadcast) row.pinned = true;
  const { error } = await sb.from("anunturi").insert(row);
  S.busy = false;
  if (error) { S.anunErr = /anunturi|schema cache|does not exist/i.test(error.message || "") ? "Anunțurile vor merge după ce administratorul rulează fișierul program-anunturi.sql." : errText(error, "Anunțul nu s-a publicat. Încearcă din nou."); return render(); }
  S.anunOpen = false; S.anunImp = false; S.anunType = "simple";
  await loadAnunturi();
  { const mine = (S.anunturi || []).filter(x => x.author === S.uid && x.text === text).sort((x, y) => String(y.created_at).localeCompare(String(x.created_at)))[0]; S.anunJust = mine ? mine.id : null; if (S.anunJust && !imp) { S.comSub = "anunturi"; } } toast(broadcast ? "Mesajul a fost trimis tuturor." : imp ? "Anunțul important a fost publicat pe Program." : "Anunțul a fost publicat."); render();
}
// Distribuie linkul unui anunț: /s/anunt/<id> arată o previzualizare (Facebook, WhatsApp, Instagram), apoi deschide NIKA la anunț.
async function shareAnun(id) {
  const a = (S.anunturi || []).find(x => String(x.id) === String(id)); if (!a) return;
  const snippet = String(a.text || "").replace(/\s+/g, " ").trim().slice(0, 110);
  const base = siteLink();
  const url = base ? base + "s/anunt/" + encodeURIComponent(a.id) + "?t=" + encodeURIComponent(snippet) : "";
  const text = "Anunț în NIKA: " + snippet + (url ? "\n\n" + url : "");
  const CapShare = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Share;
  try {
    if (CapShare) return await CapShare.share({ title: "Anunț în NIKA", text, url: url || undefined, dialogTitle: "Distribuie anunțul" });
    if (navigator.share) return await navigator.share(url ? { title: "Anunț în NIKA", text: "Anunț în NIKA: " + snippet, url } : { title: "Anunț în NIKA", text });
  } catch (e) { if (e && e.name === "AbortError") return; }
  try { await navigator.clipboard.writeText(text); toast(url ? "Linkul a fost copiat. Lipește-l unde vrei." : "Textul a fost copiat."); }
  catch (e) { toast("Nu s-a putut distribui pe acest dispozitiv."); }
}
async function deleteAnun(id) {
  S.confirm = null;
  const { error } = await sb.from("anunturi").delete().eq("id", id);
  if (error) { toast(errText(error, "Anunțul nu s-a putut șterge.")); return render(); }
  await loadAnunturi(); toast("Anunțul a fost șters."); render();
}
async function toggleImportant(id) {
  const a = S.anunturi.find(x => x.id === id); if (!a || !isAdmin()) return;
  const { error } = await sb.from("anunturi").update({ important: !a.important }).eq("id", id);
  if (error) { toast(/important/i.test(error.message || "") ? "Rulează o dată fișierul anunturi-importante.sql în Supabase." : errText(error, "Nu s-a putut schimba.")); return; }
  await loadAnunturi(); toast(a.important ? "Anunțul a trecut la anunțurile simple." : "Anunțul apare acum pe Program."); render();
}
async function pinAnun(id) {
  const a = S.anunturi.find(x => x.id === id); if (!a || !isAdmin()) return;
  const { error } = await sb.from("anunturi").update({ pinned: !a.pinned }).eq("id", id);
  if (error) { toast(errText(error, "Nu s-a putut fixa.")); return; }
  await loadAnunturi(); render();
}
/* ---------------- Programul liturgic (Acasă) ---------------- */
async function loadProg() {
  const { data, error } = await sb.from("program_liturgic").select("text,updated_at").eq("id", 1).maybeSingle();
  if (error) { S.progMissing = true; return; }
  S.progMissing = false; S.progLoaded = true; S.prog = data || { text: "", updated_at: null };
}
async function saveProg() {
  if (!isAdmin() || S.busy) return;
  const text = ($("#prog-text")?.value || "").trim().slice(0, 4000);
  S.busy = true; S.progErr = ""; render();
  const { error } = await sb.from("program_liturgic").upsert({ id: 1, text, updated_at: new Date().toISOString(), updated_by: S.uid });
  S.busy = false;
  if (error) { S.progErr = /program_liturgic|schema cache|does not exist/i.test(error.message || "") ? "Lipsește tabelul: rulează o dată fișierul supabase/program-anunturi.sql în Supabase." : errText(error, "Programul nu s-a salvat."); return render(); }
  S.prog = { text, updated_at: new Date().toISOString() }; S.progMissing = false; S.editProg = false;
  toast("Programul a fost salvat."); render();
}
async function pushUpdate() {
  if (!isAdmin() || S.pushUpdBusy) return;
  S.pushUpdBusy = true; render();
  try {
    let build = "";
    try { const r = await fetch("/version.json?t=" + Date.now(), { cache: "no-store", credentials: "omit" }); build = String((await r.json()).build || ""); } catch (e) { }
    const { data, error } = await sb.functions.invoke("actualizare-push", { body: { build } });
    if (error || !data || data.error) toast("Nu s-a trimis. Verifică dacă funcția actualizare-push e instalată în Supabase.");
    else toast(data.sent ? "Actualizarea a fost trimisă la " + data.sent + (data.sent === 1 ? " telefon." : " telefoane.") : "Nu e niciun telefon cu notificările pornite.");
  } catch (e) { toast("Nu s-a trimis actualizarea."); }
  S.pushUpdBusy = false; render();
}
function adminPanel() {
  const blocked = Object.values(S.profiles).filter(p => p.status === "blocked");
  return `<section class="card stack"><h2>Administrare</h2>
    <h3>Statistici</h3>${statsBlock()}
    <h3>Actualizare aplicație</h3>
    <p class="muted small" style="margin:0">După ce urci o versiune nouă, apasă aici. Telefoanele cu versiunea recentă se actualizează singure, chiar cu aplicația închisă. Cele cu versiunea veche primesc o notificare, iar la atingere aplicația se deschide și se actualizează singură.</p>
    <div class="row"><button class="btn small" data-act="push-update"${S.pushUpdBusy ? " disabled" : ""}>${S.pushUpdBusy ? "Se trimite…" : "Trimite actualizarea acum"}</button></div>
    <h3>Cereri de înscriere · ${S.pending.length}</h3>
    ${S.pending.length ? S.pending.map(p => `<div class="rep"><div><b>${esc(p.name || "Fără nume")}</b>${p.parohie ? ` · <span class="muted">${esc(p.parohie)}</span>` : ""}</div><div class="muted small">s-a înscris ${esc(rel(p.created_at))}</div>${S.confirm === "rej:" + p.id ? `<div class="confirm" style="margin-top:6px">Respingi cererea lui ${esc(p.name || "acest membru")}? Nu va putea accesa comunitatea.<span class="grow"></span><button class="btn danger small" data-act="member" data-id="${esc(p.id)}" data-s="blocked">Da, respinge</button><button class="btn small" data-act="cancel">Nu</button></div>` : `<div class="row"><button class="btn primary small" data-act="member" data-id="${esc(p.id)}" data-s="approved">Aprobă</button><button class="btn small danger" data-act="ask-reject" data-id="${esc(p.id)}">Respinge</button></div>`}</div>`).join("") : `<p class="muted small" style="margin:0">Nicio cerere nouă.</p>`}
    <h3>Rapoarte deschise · ${S.reports.length}</h3>
    ${S.reports.length ? S.reports.map(r => { const p = r.posts; if (r.reported_user) return `<div class="rep"><div class="small"><b>${esc(r.reason)}</b> · mesaj privat raportat de ${esc(nameOf(r.reporter))} · ${esc(rel(r.created_at))}</div><div class="small muted">${esc(nameOf(r.reported_user))}: „${esc((r.message_text || "").slice(0, 300))}"</div><div class="row">${S.confirm === "b:" + r.reported_user ? `<div class="confirm">Suspenzi accesul lui ${esc(nameOf(r.reported_user))}? <button class="btn danger small" data-act="member" data-id="${esc(r.reported_user)}" data-s="blocked">Da</button><button class="btn small" data-act="cancel">Nu</button></div>` : (S.profiles[r.reported_user] && S.profiles[r.reported_user].status === "approved" ? `<button class="btn danger small" data-act="ask-block" data-id="${esc(r.reported_user)}">Suspendă contul</button>` : "")}<button class="btn small" data-act="resolve" data-id="${esc(r.id)}">Închide raportul</button></div></div>`; return `<div class="rep"><div class="small"><b>${esc(r.reason)}</b> · raportat de ${esc(nameOf(r.reporter))} · ${esc(rel(r.created_at))}</div><div class="small muted">${p ? `${esc(nameOf(p.author))}: „${esc((p.text || "").slice(0, 160))}${(p.text || "").length > 160 ? "…" : ""}"` : "Postarea a fost ștearsă."}</div><div class="row">${p ? (S.confirm === "p:" + p.id ? `<div class="confirm">Ștergi definitiv? <button class="btn danger small" data-act="del-yes" data-id="${esc(p.id)}">Da</button><button class="btn small" data-act="cancel">Nu</button></div>` : `<button class="btn danger small" data-act="del" data-id="${esc(p.id)}">Șterge postarea</button>`) : ""}<button class="btn small" data-act="resolve" data-id="${esc(r.id)}">Închide raportul</button></div></div>`; }).join("") : `<p class="muted small" style="margin:0">Niciun raport. Totul e în regulă.</p>`}
    ${blocked.length ? `<h3>Conturi suspendate · ${blocked.length}</h3>${blocked.map(p => `<div class="rep"><div><b>${esc(p.name || "Fără nume")}</b></div><div class="row"><button class="btn small" data-act="member" data-id="${esc(p.id)}" data-s="approved">Redă accesul</button></div></div>`).join("")}` : ""}
  </section>`;
}

/* ---------------- date ---------------- */
async function loadMe() {
  const base = "id,name,parohie,despre,status,role,created_at";
  let data, error;
  for (const cols of [base + ",rit,avatar_path", base + ",rit", base]) {
    ({ data, error } = await sb.from("profiles").select(cols).eq("id", S.uid).maybeSingle());
    if (!error || !/rit|avatar_path/i.test(error.message || "")) break;
  }
  if (error) throw error;
  if (data && (data.rit === "gc" || data.rit === "rc")) { if (data.rit !== S.rit) { S.rit = data.rit; try { localStorage.setItem("jhs-rit", data.rit); } catch (e) { } } }
  else if (data && S.rit && "rit" in data) { data.rit = S.rit; sb.from("profiles").update({ rit: S.rit }).eq("id", S.uid).then(() => { }); }
  S.me = data || { id: S.uid, name: "", status: "pending", role: "member" };
  if (S.me) S.profiles[S.uid] = S.me;
  if (S.me && S.me.avatar_path) signAvatars([S.me.avatar_path]).catch(() => { });
  try { const lk = "nika-lastseen"; let lt = 0; try { lt = +localStorage.getItem(lk) || 0; } catch (e) { } if (Date.now() - lt > 15 * 60 * 1000) { try { localStorage.setItem(lk, String(Date.now())); } catch (e) { } sb.from("profiles").update({ last_seen: new Date().toISOString() }).eq("id", S.uid).then(() => {}).catch(() => {}); } } catch(e) {}
}
async function loadProfiles() {
  if (!approved()) return;
  let { data, error } = await sb.from("profiles").select("id,name,parohie,despre,status,role,created_at,avatar_path");
  if (error) ({ data } = await sb.from("profiles").select("id,name,parohie,despre,status,role,created_at"));
  if (!data) return;
  const o = {}; data.forEach(p => o[p.id] = p); S.profiles = o;
  try { await signAvatars(data.map(p => p.avatar_path)); } catch (e) { }
  if (o[S.uid]) S.me = o[S.uid];
  if (isAdmin()) S.pending = data.filter(p => p.status === "pending").sort((a, b) => a.created_at.localeCompare(b.created_at));
}
async function loadVideoPosts() {
  if (!approved() || S.noLinkCol) return;
  const { data, error } = await sb.from("posts").select("id,author,text,created_at,link").not("link", "is", null).order("created_at", { ascending: false }).limit(100);
  if (!error && data) {
    S.videoPosts = data.filter(p => p.link && p.link.r2url);
  }
}
async function loadFeed() {
  if (!approved()) return;
  const q = cols => sb.from("posts").select(cols + ",reactions(user_id),comments(count)").order("created_at", { ascending: false }).limit(S.feedLimit + 1);
  const base = "id,author,kind,text,image_path,event_at,place,created_at";
  let { data, error } = await q(S.noLinkCol ? base : base + ",link,anonim");
  if (error && !S.noLinkCol && /link|anonim/i.test(error.message || "")) { S.noLinkCol = true; ({ data, error } = await q(base)); }
  if (!error && !S.noLinkCol) {
    const { data: pa } = await sb.from("post_authors").select("post_id,author");
    const m = {}; (pa || []).forEach(r => m[r.post_id] = r.author); S.anonBy = m;
  }
  if (error) { toast(errText(error, "Postările nu s-au încărcat.")); return; }
  S.feedMore = data.length > S.feedLimit;
  S.posts = data.slice(0, S.feedLimit);
  if (S.extraPost && !S.posts.some(x => x.id === S.extraPost.id)) S.posts.push(S.extraPost);
  S.feedLoaded = true;
  // Linkurile pozelor sunt valabile 7 zile și se păstrează pe telefon: astfel poza se descarcă o singură dată
  // (din cache-ul telefonului), nu la fiecare deschidere, ceea ce economisește traficul gratuit Supabase.
  let cache = {}; try { cache = JSON.parse(localStorage.getItem("jhs-img") || "{}"); } catch (e) { }
  const now = Date.now();
  S.posts.forEach(p => { const c = p.image_path && cache[p.image_path]; if (c && c.exp > now + 3600e3 && !S.imgUrls[p.image_path]) S.imgUrls[p.image_path] = c.url; });
  const need = S.posts.map(p => p.image_path).filter(p => p && !S.imgUrls[p]);
  if (need.length) {
    const { data: urls } = await sb.storage.from("photos").createSignedUrls(need, 60 * 60 * 24 * 7);
    (urls || []).forEach(u => { if (u.signedUrl) { S.imgUrls[u.path] = u.signedUrl; cache[u.path] = { url: u.signedUrl, exp: now + 7 * 864e5 }; } });
    const keep = {}; Object.entries(cache).forEach(([k, v]) => { if (v.exp > now) keep[k] = v; });
    try { localStorage.setItem("jhs-img", JSON.stringify(keep)); } catch (e) { }
  }
}
async function loadComments(pid) {
  const { data } = await sb.from("comments").select("id,post_id,author,text,created_at").eq("post_id", pid).order("created_at", { ascending: true });
  S.comments[pid] = data || [];
}
/* ---------------- Resurse (predici, cateheze, altele) ---------------- */
async function loadResurse() {
  if (!approved()) return;
  const { data, error } = await sb
    .from("resurse_items")
    .select("id,titlu,descriere,url_audio,url_link,categorie,data_predica,created_at,autor_id")
    .order("created_at", { ascending: false });
  if (error) { console.warn("resurse", error); return; }
  S.resurseItems = (data || []).map(r => ({ ...r, autor_name: (S.profiles[r.autor_id] && S.profiles[r.autor_id].name) || "Necunoscut" }));
}
async function saveResursa() {
  if (!canEditResurse()) return;
  const titlu = (document.getElementById("ra-titlu")?.value || "").trim();
  const url_audio = (document.getElementById("ra-audio")?.value || "").trim();
  const url_link = (document.getElementById("ra-link")?.value || "").trim();
  if (!titlu && !url_audio && !url_link) { S.resurseErr = "Adaugă măcar un link sau un titlu. Pe celelalte le poți completa mai târziu."; render(); return; }
  if ((url_audio && !safeUrl(url_audio)) || (url_link && !safeUrl(url_link))) { S.resurseErr = "Linkul trebuie să înceapă cu https://"; render(); return; }
  const descriere = (document.getElementById("ra-desc")?.value || "").trim();
  const data_predica = (document.getElementById("ra-data")?.value || "").trim();
  const { error } = await sb.from("resurse_items").insert({
    titlu: titlu || "", descriere: descriere || null,
    url_audio: url_audio || null,
    url_link: url_link || null,
    categorie: S.resurseAddCat,
    data_predica: data_predica || null,
    autor_id: S.uid
  });
  if (error) { S.resurseErr = "Eroare: " + (error.message || "necunoscută"); render(); return; }
  S.resurseAddCat = null; S.resurseErr = "";
  await loadResurse();
  render();
  toast("Resursa a fost adăugată!");
}
async function updateResursa(id) {
  const item = (S.resurseItems || []).find(x => x.id === id); if (!item) return;
  const v = k => (document.getElementById(k)?.value || "").trim();
  const row = { titlu: v("re-titlu"), descriere: v("re-desc") || null, url_audio: v("re-audio") || null, url_link: v("re-link") || null, data_predica: v("re-data") || null };
  if ((row.url_audio && !safeUrl(row.url_audio)) || (row.url_link && !safeUrl(row.url_link))) { S.resurseErr = "Linkul trebuie să înceapă cu https://"; return render(); }
  const { data, error } = await sb.from("resurse_items").update(row).eq("id", id).select("id");
  if (error) { S.resurseErr = "Eroare: " + (error.message || "necunoscută"); return render(); }
  if (!data || !data.length) { S.resurseErr = "Nu s-a putut salva. Administratorul trebuie să ruleze o dată fișierul resurse-editare.sql în Supabase."; return render(); }
  S.resurseEdit = null; S.resurseErr = "";
  await loadResurse(); render(); toast("Resursa a fost actualizată.");
}
async function deleteResursa(id) {
  S.confirm = null;
  const { error } = await sb.from("resurse_items").delete().eq("id", id);
  if (error) { toast("Eroare la ștergere."); return; }
  await loadResurse(); render();
  toast("Resursa a fost ștearsă.");
}

async function loadCalendar() {
  const from = dayKey(addDays(new Date(), -60)), to = dayKey(addDays(new Date(), 120));
  try {
    const [a, b] = await Promise.all([
      sb.from("calendar").select("*").gte("day", from).lte("day", to),
      sb.from("calendar_rc").select("*").gte("day", from).lte("day", to)
    ]);
    if (a.error || b.error) throw new Error(a.error?.message || b.error?.message || "Calendar load failed");
    const o = {}; (a.data || []).forEach(r => o[r.day] = r); S.cal = o;
    const p = {}; (b.data || []).forEach(r => p[r.day] = r); S.calRc = p;
    S.calLoaded = true; S.calErr = false;
  } catch (err) {
    console.error("Calendar load error:", err);
    S.calLoaded = false; S.calErr = true;
  }
}
// O biserica pusa de mai multe ori in baza de date apare o singura data: acelasi rit si acelasi nume,
// sau acelasi hram si aceeasi adresa (strada + numar) ori la mai putin de 300 m. Se pastreaza cea verificata, cu programul mai complet.
function dedupeLit(list) {
  const nk = s => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "");
  const ak = s => (nk(String(s || "").replace(/\bnr\.?/gi, "")).match(/^[a-z]*[0-9]+/) || [""])[0];
  const sc = p => [p.verificat ? 1 : 0, (p.program || []).length, -(p.ordine ?? 1e6)];
  const better = (b, a) => { const x = sc(b), y = sc(a); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return String(b.id) > String(a.id); };
  const same = (a, b) => {
    if (ritOf(a) !== ritOf(b)) return false;
    if (nk(a.nume) && nk(a.nume) === nk(b.nume)) return true;
    if (!nk(a.hram) || nk(a.hram) !== nk(b.hram)) return false;
    if (ak(a.adresa).length >= 8 && ak(a.adresa) === ak(b.adresa)) return true;
    const ok = p => typeof p.lat === "number" && typeof p.lng === "number";
    return ok(a) && ok(b) && Math.hypot((a.lat - b.lat) * 111, (a.lng - b.lng) * 77.6) < 0.3;
  };
  const keep = list.filter(a => !list.some(b => b !== a && same(a, b) && better(b, a)));
  // Duplicatele nu mai pierd slujbe: rândurile din copiile eliminate (ex. Vecernia) se adaugă la parohia păstrată.
  const rk = r => [nk(r && r.zile), nk(r && r.ora), nk(r && r.slujba)].join("|");
  return keep.map(a => {
    const extra = list.filter(b => b !== a && same(a, b) && !keep.includes(b));
    if (!extra.length) return a;
    const have = new Set((a.program || []).map(rk)), prog = (a.program || []).slice();
    extra.forEach(b => (b.program || []).forEach(r => { const k = rk(r); if (!have.has(k)) { have.add(k); prog.push(r); } }));
    return Object.assign({}, a, { program: prog });
  });
}
// Sărbătoare, doar luni 26 oct 2026: Liturghia festivă la 10:00 la parohiile greco-catolice (ora implicită).
// Programul obișnuit al zilei NU se mai șterge pe toată linia (înainte dispărea și Liturghia de seară, ex. 18:00 la Regina Păcii):
//  - dacă parohia are propriul rând „Sărbători | 10:00 și 18:00 | Sfânta Liturghie”, orele ei înlocuiesc Liturghiile obișnuite ale zilei;
//  - altfel se ascund doar Liturghiile de dimineață/prânz (înainte de 16:00), iar cele de seară rămân în program.
const HOLIDAY = { iso: "2026-10-26", zile: "Luni 26 oct", ora: "10:00", slujba: "Sfânta Liturghie (sărbătoare)" };
function applyHoliday(list) {
  const D = new Date(+HOLIDAY.iso.slice(0, 4), +HOLIDAY.iso.slice(5, 7) - 1, +HOLIDAY.iso.slice(8, 10));
  const t0 = new Date(); t0.setHours(0, 0, 0, 0);
  if (t0 > D) return list;
  const isLit = r => /liturghi/i.test((r && r.slujba) || "");
  return list.map(p => {
    if (ritOf(p) !== "gc") return p;
    const orig = p.program || [];
    if (orig.some(r => { const x = isLit(r) && exactDate(r.zile); return x && x.d === D.getDate() && x.m === D.getMonth(); })) return p; // ora e deja salvată în baza de date
    const own = orig.find(r => isLit(r) && /s[ăa]rb[ăa]tori/i.test(r.zile || "") && startMinutes(r).length);
    // Liturghiile de seară (după 16:00) rămân mereu în program; se ascund doar cele de dimineață/prânz sau cele pe care parohia le-a înlocuit prin rândul ei „Sărbători”.
    const ownM = own ? startMinutes(own) : [];
    const hide = r => isLit(r) && daysOf(r, D) && startMinutes(r).every(m => m < 16 * 60 || ownM.includes(m));
    // Date vechi deteriorate: o Liturghie de seară cu „, fără 26 oct” pusă de eroarea veche de editare nu mai dispare din program.
    const legacyEx = r => isLit(r) && startMinutes(r).length && startMinutes(r).every(m => m >= 16 * 60 && !ownM.includes(m))
      && [...String(r.zile || "").toLowerCase().matchAll(EXCL_RX)].some(m => { const x = parseDM(m[0]); return x && x.d === D.getDate() && x.m === D.getMonth(); });
    const prog = orig.map(r => legacyEx(r) ? Object.assign({}, r, { zile: String(r.zile).replace(EXCL_RX, "").trim() }) : (hide(r) ? Object.assign({}, r, { _ex: HOLIDAY.iso }) : r));
    return Object.assign({}, p, { program0: orig, program: [{ zile: HOLIDAY.zile, ora: own ? own.ora : HOLIDAY.ora, slujba: HOLIDAY.slujba, _hol: true }].concat(prog) });
  });
}
async function loadLiturgii() {
  const { data } = await sb.from("liturgii").select("*").order("ordine");
  if (data) { S.lit = applyHoliday(dedupeLit(data).map(p => Object.assign({}, p, { program: (p.program || []).map((r, i) => Object.assign({}, r, { _oi: i })) }))); S.litLoaded = true; lastLitAt = Date.now(); }
  const dl = document.getElementById("parohii");
  if (dl && S.lit.length) dl.innerHTML = S.lit.map(p => `<option value="${esc(parishLabel(p))}"></option>`).join("");
}
async function loadReports() {
  if (!isAdmin()) { S.reports = []; return; }
  const { data } = await sb.from("reports").select("id,reason,created_at,reporter,post_id,reported_user,message_text,posts(id,author,text)").eq("resolved", false).order("created_at");
  S.reports = data || [];
}

async function loadStats() {
  if (!isAdmin()) return;
  S.statsLoading = true;
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
  const startOfWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7)).toISOString();
  const [profAll, profToday, profWeek, activiAzi, activiSaptamana, postsToday, postsWeek, commToday, msgsToday] = await Promise.all([
    sb.from("profiles").select("id", { count: "exact", head: true }).eq("status", "approved"),
    sb.from("profiles").select("id", { count: "exact", head: true }).eq("status", "approved").gte("created_at", startOfToday),
    sb.from("profiles").select("id", { count: "exact", head: true }).eq("status", "approved").gte("created_at", startOfWeek),
    sb.from("profiles").select("id", { count: "exact", head: true }).eq("status", "approved").gte("last_seen", startOfToday),
    sb.from("profiles").select("id", { count: "exact", head: true }).eq("status", "approved").gte("last_seen", startOfWeek),
    sb.from("posts").select("id", { count: "exact", head: true }).gte("created_at", startOfToday),
    sb.from("posts").select("id", { count: "exact", head: true }).gte("created_at", startOfWeek),
    sb.from("comments").select("id", { count: "exact", head: true }).gte("created_at", startOfToday),
    sb.rpc("nika_mesaje_azi", { de_la: startOfToday }).then(r => ({ count: r.error ? 0 : Number(r.data) || 0 })),
  ]);
  S.stats = {
    membriTotal: profAll.count ?? 0,
    membriNoisaptamana: profWeek.count ?? 0,
    activiAzi: activiAzi.count ?? 0,
    activiSaptamana: activiSaptamana.count ?? 0,
    posturiAzi: postsToday.count ?? 0,
    posturiSaptamana: postsWeek.count ?? 0,
    comentariiAzi: commToday.count ?? 0,
    mesajeAzi: msgsToday.count ?? 0,
    updatedAt: new Date().toLocaleTimeString(LOC(), { hour: "2-digit", minute: "2-digit" }),
  };
  S.statsLoading = false;
}
function statsBlock() {
  if (S.statsLoading) return `<div class="muted small" style="padding:4px 0">Se încarcă statisticile…</div>`;
  if (!S.stats) return `<button class="btn ghost small" data-act="load-stats" style="padding-left:0">📊 Vezi statistici</button>`;
  const st = S.stats;
  return `<div class="stats-grid">
    <div class="stat-card accent"><div class="stat-val">${st.activiAzi}</div><div class="stat-lbl">au deschis aplicația azi</div></div>
    <div class="stat-card accent"><div class="stat-val">${st.activiSaptamana}</div><div class="stat-lbl">activi săptămâna asta</div></div>
    <div class="stat-card"><div class="stat-val">${st.membriTotal}</div><div class="stat-lbl">membri aprobați total</div></div>
    <div class="stat-card"><div class="stat-val">${st.posturiAzi}</div><div class="stat-lbl">postări azi</div></div>
    <div class="stat-card"><div class="stat-val">${st.posturiSaptamana}</div><div class="stat-lbl">postări săptămâna asta</div></div>
    <div class="stat-card"><div class="stat-val">${st.comentariiAzi}</div><div class="stat-lbl">comentarii azi</div></div>
    <div class="stat-card"><div class="stat-val">${st.mesajeAzi}</div><div class="stat-lbl">mesaje azi</div></div>
    ${st.membriNoisaptamana ? `<div class="stat-card"><div class="stat-val">+${st.membriNoisaptamana}</div><div class="stat-lbl">membri noi săptămâna asta</div></div>` : ""}
  </div>
  <div class="row" style="margin-top:4px"><span class="muted small">Actualizat la ${esc(st.updatedAt)}</span><button class="btn ghost small" data-act="load-stats">↻ Reîncarcă</button></div>`;
}
let channel = null, refreshTimer = null;
const SOFT_MIN = { me: 3 * 60e3, feed: 3 * 60e3, comments: 3 * 60e3, msgs: 2 * 60e3, lit: 60 * 60e3, cal: 60 * 60e3, prog: 30 * 60e3, anun: 15 * 60e3 };
const lastRefreshAt = {};
function scheduleRefresh(what) {
  if (what && what.soft) {   // revenirea în aplicație: reîncărcăm doar ce nu s-a mai încărcat de curând (economisim traficul Supabase)
    const w = {}; for (const k in what) { if (k === "soft") continue; if (!SOFT_MIN[k] || Date.now() - (lastRefreshAt[k] || 0) > SOFT_MIN[k]) w[k] = what[k]; }
    if (!Object.keys(w).length) return; what = w;
  }
  for (const k in what) lastRefreshAt[k] = Date.now();
  scheduleRefresh.w = Object.assign(scheduleRefresh.w || {}, what);
  clearTimeout(refreshTimer);
  refreshTimer = setTimeout(async () => {
    const w = scheduleRefresh.w; scheduleRefresh.w = {};
    const jobs = [];
    if (w.me) jobs.push(loadMe().then(() => { if (approved()) return Promise.all([loadProfiles(), loadFeed(), loadReports(), loadMessages(), loadBlocks()]); }));
    if (w.profiles) jobs.push(loadProfiles());
    if (w.feed) jobs.push(loadFeed());
    if (w.comments) S.open.forEach(pid => jobs.push(loadComments(pid)));
    if (w.reports) jobs.push(loadReports());
    if (w.lit) jobs.push(loadLiturgii());
    if (w.cal) jobs.push(loadCalendar());
    if (w.prog) jobs.push(loadProg());
    if (w.anun) jobs.push(loadAnunturi(), loadAnuntAutori());
    if (w.msgs) jobs.push(loadMessages().then(() => { if (S.tab === "messages" && S.peer) return markRead(S.peer); }));
    await Promise.allSettled(jobs); render();
  }, 1200);
}
function subscribe() {
  if (channel) sb.removeChannel(channel);
  channel = sb.channel("jhs")
    .on("postgres_changes", { event: "*", schema: "public", table: "posts" }, () => scheduleRefresh({ feed: true, reports: true }))
    .on("postgres_changes", { event: "*", schema: "public", table: "comments" }, () => scheduleRefresh({ feed: true, comments: true }))
    .on("postgres_changes", { event: "*", schema: "public", table: "reactions" }, () => scheduleRefresh({ feed: true }))
    .on("postgres_changes", { event: "*", schema: "public", table: "liturgii" }, () => scheduleRefresh({ lit: true }))
    .on("postgres_changes", { event: "*", schema: "public", table: "program_liturgic" }, () => scheduleRefresh({ prog: true }))
    .on("postgres_changes", { event: "*", schema: "public", table: "calendar" }, () => scheduleRefresh({ cal: true }))
    .on("postgres_changes", { event: "*", schema: "public", table: "calendar_rc" }, () => scheduleRefresh({ cal: true }))
    .on("postgres_changes", { event: "*", schema: "public", table: "anunturi" }, () => scheduleRefresh({ anun: true }))
    .on("postgres_changes", { event: "*", schema: "public", table: "anunt_autori" }, () => scheduleRefresh({ anun: true }))
    .on("postgres_changes", { event: "*", schema: "public", table: "messages" }, () => scheduleRefresh({ msgs: true }))
    .on("postgres_changes", { event: "*", schema: "public", table: "profiles" }, p => {
      const n = p.new || {}, o = S.profiles[n.id];
      if (p.eventType === "UPDATE" && o && ["name", "parohie", "despre", "status", "role", "avatar_path"].every(k => (o[k] || null) === (n[k] || null))) return;   // ex. doar last_seen: nu reîncărcăm nimic
      scheduleRefresh(n.id === S.uid ? { me: true } : { profiles: true });
    })
    // La (re)conectare reîncărcăm tot ce se putea schimba cât timp conexiunea live a fost căzută.
    .subscribe(status => { if (status === "SUBSCRIBED") { if (subscribe.once) scheduleRefresh({ feed: !!S.uid, lit: true, cal: true, prog: true, anun: true }); subscribe.once = true; } });
}

// Ține elementul în ecran cât timp pagina încă se așază (poze care se încarcă, liste care se completează),
// ca linkul să ajungă exact la postare. Se oprește imediat ce atingi sau derulezi tu.
function holdScroll(getEl, block) {
  let stop = false, n = 0;
  const off = () => { stop = true; ["touchstart", "wheel", "keydown", "mousedown"].forEach(ev => window.removeEventListener(ev, off)); };
  ["touchstart", "wheel", "keydown", "mousedown"].forEach(ev => window.addEventListener(ev, off, { passive: true }));
  const tick = () => {
    if (stop) return;
    const el = getEl();
    if (el) {
      const r = el.getBoundingClientRect();
      const want = block === "start" ? 70 : Math.max(70, (window.innerHeight - r.height) / 2);
      if (Math.abs(r.top - want) > 6) window.scrollBy({ top: r.top - want, behavior: "instant" });
    }
    if (++n < 22) setTimeout(tick, n < 6 ? 120 : 250); else off();
  };
  requestAnimationFrame(tick);
}
// Linkul unei zile (sfinți/vieți): ?zi=AAAA-LL-ZZ#sfinti — deschide exact ziua distribuită, nu „azi”.
function shareDayUrl(hash) { return location.origin + location.pathname.replace(/index\.html$/, "") + "?zi=" + dayKey(S.day) + hash; }
function scrollToSaints(target) {
  if (!guest() && S.homeOpen !== "saints") { S.homeOpen = "saints"; render(); }
  const lifeIdx = typeof target === "string" && target.startsWith("sfinti-") ? target.slice(7) : null;
  holdScroll(() => lifeIdx !== null ? document.getElementById("life-" + lifeIdx) : document.querySelector(".saints, [data-act='share-sfinti']"), "start");
}
// Link spre o resursă distribuită (?resursa=<id>): deschide folderul ei și o arată.
async function openSharedResursa() {
  const id = S.openRes; if (!id || !approved()) return;
  S.openRes = null;
  const item = (S.resurseItems || []).find(x => x.id === id);
  if (!item) { toast("Resursa nu mai există."); return; }
  S.tab = "resurse"; S.resurseOpenCat = item.categorie; S.flashPost = id; render();
  holdScroll(() => document.getElementById("res-" + id), "center");
  setTimeout(() => { S.flashPost = null; document.getElementById("res-" + id)?.classList.remove("flash"); }, 4000);
}
// Distribuit către NIKA din altă aplicație (meniul „Distribuie” al telefonului): deschide compunerea cu textul/linkul/poza primite.
async function openSharedIn() {
  const sh = S.shareIn; if (!sh) return;
  if (!approved()) { if (S.me && S.me.status === "pending") { S.shareIn = null; toast("Contul tău nu e încă aprobat de administrator."); } return; }
  S.shareIn = null;
  let photo = null;
  if (sh.photo) {
    try {
      const c = await caches.open("jhs-share"); const r = await c.match("/__shared-image");
      if (r) { const f = await r.blob(); await c.delete("/__shared-image"); const blob = await shrink(f); if (blob.size <= 5 * 1024 * 1024) photo = { blob, url: URL.createObjectURL(blob) }; }
    } catch (e) { }
  }
  if (S.photo) URL.revokeObjectURL(S.photo.url);
  Object.assign(S, { tab: "community", comSub: "wall", filter: "all", kind: "post", composing: true, anon: false, formErr: "", photo, linkPrev: null, linkOff: null });
  render(); window.scrollTo({ top: 0 });
  const el = $("#c-text"); if (el) { el.value = sh.text || ""; if (sh.text) watchLink(); }
  if (sh.photo && !photo) toast("Poza primită nu a putut fi folosită. Poți adăuga alta.");
}
// Link spre o postare distribuită (?post=<id>): deschide direct postarea, în Evenimente sau în Comunitate.
async function openSharedPost() {
  const id = S.openPost; if (!id) return;
  if (!approved()) return;
  S.openPost = null;
  let p = S.posts.find(x => x.id === id);
  if (!p) {
    try {
      const { data } = await sb.from("posts").select("id,author,kind,text,image_path,event_at,place,created_at,link,anonim,reactions(user_id),comments(count)").eq("id", id).maybeSingle();
      if (data) { p = data; S.extraPost = data; S.posts.push(data); }
    } catch (e) { }
  }
  if (!p || p.kind === "prayer" || p.kind === "suggestion") { toast("Postarea nu mai există sau nu mai e disponibilă."); render(); return; }
  S.tab = "community"; S.comSub = "wall"; S.filter = p.kind === "event" ? "event" : "all"; S.flashPost = id;
  render();
  holdScroll(() => document.getElementById("post-" + id), "center");
  setTimeout(() => { S.flashPost = null; document.getElementById("post-" + id)?.classList.remove("flash"); }, 4000);
}
async function onSession(session) {
  S.session = session;
  if (!session) {
    try { localStorage.removeItem("jhs-img"); } catch (e) { }
    // Fără cont: aplicația se deschide ca vizitator (Liturghii, lecturi, sfinți). Restul cere cont.
    if (channel) { sb.removeChannel(channel); channel = null; }
    const first = S.screen === "loading";
    Object.assign(S, { uid: null, me: null, posts: [], profiles: {}, feedLoaded: false, pending: [], reports: [], comments: {}, open: new Set(), msgs: [], msgsLoaded: false, blocks: new Set(), peer: null, embed: null, editProfile: false, composing: false, linkPrev: null, linkOff: null, avBusy: false, zoomAv: null, push: null, pushMsg: "", pushBusy: false, joinNotified: false, pendingPeer: null, world: null, worldOpen: false, resurseItems: [], anunturi: [], anuntAutori: new Set(), anunLoaded: false, anunOpen: false, anunType: "simple", editProg: false, comSub: "wall", resurseOpenCat: null, resursePlay: null, resurseAddCat: null, resurseErr: "", stats: null, statsLoading: false, filter: "all", msgNew: false, newQuery: "", rit: null, imgUrls: {}, anonBy: {}, calLoaded: false, calErr: false, cal: {}, calRc: {}, msgSel: null, msgMenu: false, photo: null, formErr: "", confirm: null, reportOpen: null, skipRit: false, friends: new Set(), friendReqs: [], friendSent: new Set(), friendsLoaded: false });
    if (!first) S.tab = "home";
    if (location.hash === "#sfinti" || /^#sfinti-\d+$/.test(location.hash)) { S.tab = "saints"; S.sharedTarget = location.hash === "#sfinti" ? true : location.hash.slice(1); history.replaceState(null, "", location.pathname + location.search); }
    // Prima pagină fără cont: „Intră în cont” / „Cont nou”. Cu „Înapoi, fără cont” se vede aplicația ca vizitator, ca înainte.
    // Nu se aplică la linkuri către conținut public (sfinți, căutare) și nici dacă omul a ales deja „fără cont” în această sesiune.
    let guestPick = false; try { guestPick = sessionStorage.getItem("nika-guest") === "1"; } catch (e) { }
    if (false && first && !guestPick && !S.wantGame && !S.wantFam && !S.sharedTarget && !S.q && !S.skipRit) { S.authMode = "login"; S.authErr = ""; S.authMsg = ""; S.skipRit = true; S.firstAuth = true; S.screen = "auth"; }
    else S.screen = "app";
    render(); pushBackSentinel(); nearInit();
    if (S.wantGame) { S.authMode = "login"; S.authErr = ""; S.authMsg = "Autentifică-te ca să poți juca."; S.skipRit = true; S.screen = "auth"; render(); }
    else if (S.shareIn) toast("Intră în cont ca să postezi în NIKA ce ai distribuit.");
    else if (S.openPost || S.openRes) toast("Se vede doar cu cont. Intră în cont ca s-o deschizi.");
    Promise.allSettled([loadCalendar(), S.litLoaded ? null : loadLiturgii(), loadProg(), loadAnunturi(), loadReels()]).then(() => { render(); if (S.q) syncWorld(true); if (S.sharedTarget) { scrollToSaints(S.sharedTarget); S.sharedTarget = null; } });
    return;
  }
  S.skipRit = false;
  if (S.uid === session.user.id && S.screen === "app") return;
  S.uid = session.user.id;
  syncLang(session);
  try {
    await loadMe();
    const hash = location.hash; let openPeer = null; let scrollSfinti = false;
    if (hash === "#comunitate") S.tab = "community";
    else if (hash === "#sfinti") { S.tab = "saints"; scrollSfinti = true; }
    else if (/^#sfinti-\d+$/.test(hash)) { S.tab = "saints"; scrollSfinti = hash.slice(1); }
    else if (/^#mesaje-[0-9a-f-]{36}$/i.test(hash)) openPeer = hash.slice(8);
    if (hash) history.replaceState(null, "", location.pathname + location.search);
    S.screen = "app"; render(); pushBackSentinel(); nearInit();
    if (S.wantGame) {
      const wg = S.wantGame; S.wantGame = false; S.gamesList = true; S.embed = null; S.embedSrc = null; render();
      const key = wg === "quiz" ? "game" : wg;
      if (typeof wg === "string" && EMBEDS[key]) { S.embed = key; S.embedSrc = null; render(); embedStart(key); }
    }
    if (approved()) { pushCheck().then(() => { render(); pushAuto(); }); }
    if (openPeer && approved()) { S.pendingPeer = openPeer; }
    if (S.me && S.me.status === "pending" && !S.joinNotified) { S.joinNotified = true; let nk = "nika-joinnotif-" + S.uid, done = false; try { done = !!localStorage.getItem(nk); } catch (e) { } if (!done) sb.functions.invoke(NOTIFY_FN, { body: { action: "new-member" } }).then(() => { try { localStorage.setItem(nk, "1"); } catch (e) { } }).catch(() => { }); }
    await Promise.allSettled([loadCalendar(), loadLiturgii(), loadProfiles(), loadProg()]);
    render();
    if (scrollSfinti) scrollToSaints(scrollSfinti);
    await Promise.allSettled([loadFeed(), loadReports(), loadMessages(), loadBlocks(), loadResurse(), loadAnunturi(), loadAnuntAutori(), loadReels(), loadVideoPosts()]);
    if (canEditProgram()) render(); // creionul de editare a orelor apare imediat, fără să mai atingi ecranul
    subscribe();
    await openSharedPost();
    await openSharedResursa();
    await openSharedIn();
    if (S.pendingPeer) { const pp = S.pendingPeer; S.pendingPeer = null; openThread(pp); }
  } catch (e) {
    S.screen = "app"; toast(errText(e, "Nu am putut încărca datele."));
  }
  render();
}

/* ---------------- actiuni ---------------- */
// Poza se redesenează mereu: așa se micșorează și se șterg datele ascunse din ea (ex. locația GPS).
async function shrink(file) {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 1280 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  const b = await new Promise(r => c.toBlob(r, "image/jpeg", 0.78));
  if (!b) throw new Error("encode");
  return b;
}
async function publish() {
  if (S.busy) return;
  const text = ($("#c-text")?.value || "").trim();
  const when = $("#c-when")?.value || ""; const where = ($("#c-where")?.value || "").trim();
  S.formErr = ""; if (!S.videoUploading) S.videoErr = ""; // eroarea veche de la video nu mai ramane dupa ce publici
  if (!text && !S.photo && !S.videoCfUid) { S.formErr = "Scrie ceva, adaugă o poză sau un video."; return render(); }
  if (S.kind === "event" && !when) { S.formErr = "Alege data și ora evenimentului."; return render(); }
  if ((S.kind === "prayer" || S.kind === "suggestion") && S.anon) {
    const sg = S.kind === "suggestion";
    if (!text) { S.formErr = sg ? "Scrie sugestia." : "Scrie cererea de rugăciune."; return render(); }
    S.busy = true; render();
    const url = firstUrl(text);
    let link = url && S.linkOff !== url ? ((S.linkPrev && S.linkPrev.url === url && !S.linkPrev.loading) ? S.linkPrev.data : { url, site: hostOf(url) }) : null;
    if (!sg && S.prSub === "novena") link = Object.assign({}, link || {}, { novena: true });
    const { error } = await sb.rpc(sg ? "post_anonymous_suggestion" : "post_anonymous_prayer", { p_text: text, p_link: link });
    S.busy = false;
    if (error) { S.formErr = /post_anonymous_(prayer|suggestion)|function/i.test(error.message || "") ? "Postările anonime vor merge după ce administratorul actualizează baza de date." : errText(error, "Nu s-a publicat. Încearcă din nou."); return render(); }
    S.photo = null; S.kind = "post"; S.composing = false; S.anon = false; S.linkPrev = null; S.linkOff = null;
    const el = document.getElementById("c-text"); if (el) el.value = "";
    await loadFeed(); toast(sg ? "Sugestia anonimă a fost publicată." : S.prSub === "novena" ? "Postarea anonimă la novenă a fost publicată." : "Cererea anonimă a fost publicată."); render(); return;
  }
  S.busy = true; render();
  let path = null;
  try {
    if (S.photo) {
      const ext = S.photo.blob.type === "image/png" ? "png" : S.photo.blob.type === "image/webp" ? "webp" : "jpg";
      path = `${S.uid}/${(crypto.randomUUID ? crypto.randomUUID() : Date.now() + "-" + Math.random().toString(36).slice(2))}.${ext}`;
      const { error } = await sb.storage.from("photos").upload(path, S.photo.blob, { contentType: S.photo.blob.type || "image/jpeg", upsert: false });
      if (error) throw error;
      S.imgUrls[path] = S.photo.url;
    }
    const row = { kind: S.kind, text, image_path: path, visibility: "community" };
    if (S.kind === "event") { row.event_at = new Date(when).toISOString(); if (where) row.place = where; }
    if (S.videoR2Url && !S.noLinkCol) { row.link = { r2url: S.videoR2Url, r2key: S.videoR2Key }; }
    else {
      const url = firstUrl(text);
      if (url && S.linkOff !== url && !S.noLinkCol) row.link = (S.linkPrev && S.linkPrev.url === url && !S.linkPrev.loading) ? S.linkPrev.data : { url, site: hostOf(url) };
    }
    const nov = S.kind === "prayer" && S.prSub === "novena";
    if (nov) { if (S.noLinkCol) throw new Error("Novena va merge după ce administratorul actualizează baza de date."); row.link = Object.assign({}, row.link || {}, { novena: true }); }
    let { error } = await sb.from("posts").insert(row);
    if (!nov && error && row.link && /link/i.test(error.message || "")) { S.noLinkCol = true; delete row.link; ({ error } = await sb.from("posts").insert(row)); }
    if (error) throw error;
    S.photo = null; if (S.video) URL.revokeObjectURL(S.video.url); S.video = null; S.videoCfUid = null; S.videoErr = "";
    S.kind = "post"; S.postVis = "community"; S.composing = false; S.linkPrev = null; S.linkOff = null;
    ["c-text", "c-when", "c-where"].forEach(id => { const el = document.getElementById(id); if (el) el.value = ""; });
    await Promise.allSettled([loadFeed(), loadVideoPosts()]); toast("Postarea a fost publicată.");
  } catch (e) {
    if (path) sb.storage.from("photos").remove([path]);
    S.formErr = errText(e, "Postarea nu s-a publicat. Încearcă din nou.");
  }
  S.busy = false; render();
}
async function toggleReact(id) {
  const p = S.posts.find(x => x.id === id); if (!p) return;
  const mine = (p.reactions || []).some(r => r.user_id === S.uid);
  p.reactions = mine ? p.reactions.filter(r => r.user_id !== S.uid) : [...(p.reactions || []), { user_id: S.uid }];
  render();
  const { error } = mine ? await sb.from("reactions").delete().eq("post_id", id).eq("user_id", S.uid) : await sb.from("reactions").insert({ post_id: id });
  if (error) { toast(errText(error)); await loadFeed(); render(); }
}
async function sendComment(pid) {
  const el = document.getElementById("cm-" + pid); const text = (el?.value || "").trim(); if (!text) return;
  el.value = "";
  const { error } = await sb.from("comments").insert({ post_id: pid, text });
  if (error) { el.value = text; toast(errText(error, "Comentariul nu s-a trimis.")); return; }
  await loadComments(pid); render();
}
async function deletePost(id) {
  S.confirm = null;
  const { data: row } = await sb.from("posts").select("image_path").eq("id", id).maybeSingle();
  const { error } = await sb.from("posts").delete().eq("id", id);
  if (error) { toast(errText(error, "Postarea nu s-a putut șterge.")); return render(); }
  if (row && row.image_path) sb.storage.from("photos").remove([row.image_path]);
  S.posts = S.posts.filter(x => x.id !== id);
  toast("Postarea a fost ștearsă."); scheduleRefresh({ feed: true, reports: true });
}
async function saveProfile() {
  const name = ($("#pf-name")?.value || "").trim();
  if (!name) { S.formErr = "Scrie-ți numele."; return render(); }
  const upd = { name, parohie: ($("#pf-par")?.value || "").trim(), despre: ($("#pf-bio")?.value || "").trim() };
  const { error } = await sb.from("profiles").update(upd).eq("id", S.uid);
  if (error) { S.formErr = errText(error, "Profilul nu s-a salvat."); return render(); }
  Object.assign(S.me, upd); S.profiles[S.uid] = S.me; S.editProfile = false; S.formErr = ""; toast("Profilul a fost salvat."); render();
}
async function saveDay() {
  if (S.busy) return;
  syncDayDraft(); const D = S.dayDraft;
  const lines = t => String(t || "").split("\n").map(x => x.trim()).filter(Boolean);
  const vieti0 = D.vieti.map(l => ({ nume: l.nume.trim(), text: l.text.trim(), surse: parseSources(l.surse) })).filter(l => l.nume || l.text);
  const slujbe = (D.slujbe || []).map(l => ({ nume: l.nume.trim(), text: l.text.trim(), surse: parseSources(l.surse), tip: "slujba" })).filter(l => l.nume || l.text);
  const vieti = vieti0.concat(slujbe);
  const rc = D.rit === "rc";
  const row = rc ? { day: dayKey(S.day), titlu: D.titlu.trim(), sfinti: lines(D.sfinti), lecturi: lines(D.lecturi), sursa: D.sursa.trim(), vieti }
    : { day: dayKey(S.day), titlu: D.titlu.trim(), glas: D.glas.trim(), sfinti: lines(D.sfinti), apostol: lines(D.apostol), evanghelie: lines(D.evanghelie), sursa: D.sursa.trim(), vieti };
  S.formErr = "";
  if (!row.sfinti.length && !row.titlu) S.formErr = "Scrie cel puțin un sfânt sau titlul zilei.";
  else if (vieti0.some(l => !l.nume)) S.formErr = "Fiecare viață trebuie să aibă numele sfântului.";
  else if (vieti0.some(l => !l.text)) S.formErr = "Scrie textul vieții pentru fiecare sfânt adăugat (sau scoate-l).";
  else if (slujbe.some(l => !l.text)) S.formErr = "Scrie textul pentru fiecare titlu de la Vecernia și Utrenia (sau scoate-l).";
  if (S.formErr) return render();
  S.busy = true; render();
  const { error } = await sb.from(rc ? "calendar_rc" : "calendar").upsert(row);
  S.busy = false;
  if (error) { S.formErr = errText(error, "Ziua nu s-a salvat."); return render(); }
  (rc ? S.calRc : S.cal)[row.day] = row; S.editDay = false; S.dayDraft = null; S.formErr = ""; toast("Ziua a fost salvată."); render();
}
async function saveLit() {
  if (S.busy) return;
  const id = S.editLit; const val = k => ($("#" + k)?.value || "").trim();
  const program = val("lf-prog").split("\n").map(l => l.split("|").map(x => x.trim())).filter(a => a[0]).map(([zile, ora = "", slujba = "", link = ""]) => ({ zile, ora, slujba: slujba || "Sfânta Liturghie", ...(/^(https?:\/\/|www\.)\S+$/i.test(link) ? { link } : {}) }));
  const coord = parseCoord(val("lf-coord"));
  const ord = parseInt(val("lf-ord"), 10);
  const upd = { rit: val("lf-rit") === "rc" ? "rc" : "gc", nume: val("lf-nume"), hram: val("lf-hram"), adresa: val("lf-adr"), program, nota: val("lf-nota"), sursa: val("lf-src"), verificat: !!$("#lf-ver")?.checked,
    lat: coord ? coord.lat : null, lng: coord ? coord.lng : null, locatie_aprox: !!(coord && $("#lf-aprox")?.checked),
    actualizat: "actualizat " + new Date().toLocaleDateString(LOC(), { day: "numeric", month: "long", year: "numeric" }) };
  if (isFinite(ord)) upd.ordine = ord;
  S.formErr = ""; S.litMsg = "";
  if (!upd.nume) S.formErr = "Scrie numele parohiei.";
  else if (coord === false) S.formErr = "Nu \xEEnțeleg locația. Scrie-o ca „45.7545, 21.2505” sau las-o goală.";
  if (S.formErr) return render();
  S.busy = true; render();
  const { error } = id === "new"
    ? await sb.from("liturgii").insert(Object.assign({ id: "p" + Date.now().toString(36) }, upd))
    : await sb.from("liturgii").update(upd).eq("id", id);
  S.busy = false;
  if (error) { S.formErr = errText(error, "Biserica nu s-a salvat."); return render(); }
  await loadLiturgii(); S.editLit = null; S.litDraft = null; S.formErr = ""; toast(id === "new" ? "Biserica a fost adăugată." : "Biserica a fost salvată."); render();
}
async function deleteLit() {
  const id = S.editLit; S.confirm = null;
  const { error } = await sb.from("liturgii").delete().eq("id", id);
  if (error) { toast(errText(error, "Biserica nu s-a putut șterge.")); return render(); }
  await loadLiturgii(); S.editLit = null; S.litDraft = null; toast("Biserica a fost ștearsă."); render();
}
async function setMember(id, status) {
  S.confirm = null;
  const { error } = await sb.rpc("admin_set_member", { target: id, new_status: status, new_role: null });
  if (error) { toast(errText(error, "Nu s-a putut salva.") + (isAdmin() && error.message ? " [" + String(error.message).slice(0, 160) + "]" : "")); return render(); }
  toast(status === "approved" ? "Membrul a fost aprobat." : "Accesul a fost suspendat.");
  await loadProfiles(); render();
}
async function deleteAccount() {
  S.confirm = null; render();
  try {
    const { data: files } = await sb.storage.from("photos").list(S.uid, { limit: 1000 });
    if (files && files.length) await sb.storage.from("photos").remove(files.map(f => S.uid + "/" + f.name));
    const { error } = await sb.rpc("delete_my_account");
    if (error) throw error;
    try { localStorage.removeItem("jhs-img"); } catch (e) { }
    await sb.auth.signOut();
    toast("Contul tău a fost șters.");
  } catch (e) { toast(errText(e, "Contul nu s-a putut șterge. Scrie administratorului.")); }
}

/* ---------------- evenimente ---------------- */
// Poza de previzualizare a unui link care nu se incarca dispare discret.
document.addEventListener("error", e => { const t = e.target; if (t && t.classList && t.classList.contains("lp-img")) t.remove(); if (t && t.classList && t.classList.contains("mimg")) { const s = document.createElement("span"); s.className = "bt muted"; s.textContent = "Poza nu se poate afișa."; t.replaceWith(s); } if (t && t.tagName === "IMG" && t.parentNode && t.parentNode.classList && t.parentNode.classList.contains("has-img")) t.remove(); }, true);
document.addEventListener("submit", e => {
  const f = e.target.closest("[data-form]"); if (!f) return;
  e.preventDefault();
  const k = f.dataset.form;
  if (k === "search") { clearTimeout(worldTimer); syncWorld(true); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); }
  else if (k === "comment") sendComment(f.dataset.post);
  else if (k === "dm") sendMessage();
  else submitAuth(k);
});
document.addEventListener("click", e => {
  const z = e.target.closest("[data-zoom]");
  if (z) { e.preventDefault(); e.stopPropagation(); S.zoomAv = z.dataset.zoom; render(); return; }
  if (e.target.closest(".bub a.tlink")) return; // link din mesaj: se deschide normal, fără să selecteze mesajul
  const b = e.target.closest("[data-act]"); if (!b) return;
  const act = b.dataset.act, id = b.dataset.id;
  switch (act) {
    case "auth-mode": S.authMode = b.dataset.k; S.authErr = ""; S.authMsg = ""; render(); break;
    case "load-stats": loadStats().then(render); render(); break;
    case "hard-reload": { b.disabled = true; b.textContent = "Se actualizează…"; hardReload(false); break; }
    case "toggle-pass": { const inp = document.getElementById(b.dataset.for); if (!inp) break; const show = inp.type === "password"; inp.type = show ? "text" : "password"; b.innerHTML = show ? EYE_OFF : EYE_ON; b.title = show ? "Ascunde parola" : "Arată parola"; break; }
    case "tab": if (window.NikaRugaciuni) window.NikaRugaciuni.reset(); if (b.dataset.k === "home") S.homeOpen = null; dvClosePlayer(); dvCloseViewer(); S.resursePlay = null; S.embed = null; S.gamesList = false; if (b.dataset.k === "messages") { S.peer = null; S.msgNew = false; } S.tab = b.dataset.k; S.composing = false; if (S.tab === "community") S.comSub = "wall"; S.editProg = false; S.anunOpen = false; S.confirm = null; S.reportOpen = null; S.editDay = false; S.slujbeView = false; S.slujbeMode = null; S.editLit = null; S.formErr = ""; S.resurseOpenCat = null; S.resurseAddCat = null; S.resurseEdit = null; if (b.dataset.today || S.tab === "home") S.day = new Date(); render(); window.scrollTo({ top: 0 }); break;
    case "ucn-open": if (window.NikaUCN) window.NikaUCN.open(); break;
    case "zoom-close": S.zoomAv = null; S.zoomImg = null; render(); break;
    case "img-zoom": S.zoomImg = b.dataset.path; render(); break;
    case "dm-pick": $("#dm-photo-input").click(); break;
    case "dm-photo-off": if (S.dmPhoto) URL.revokeObjectURL(S.dmPhoto.url); S.dmPhoto = null; render(); break;
    case "pick-avatar": document.getElementById("avatar-input").click(); break;
    case "rm-avatar": removeAvatar(); break;
    case "pr-sub": S.prSub = b.dataset.k === "novena" ? "novena" : "cereri"; S.formErr = ""; render(); break;
    case "com-sub": S.comSub = b.dataset.k === "prayers" ? "prayers" : b.dataset.k === "anunturi" ? "anunturi" : "wall"; render(); window.scrollTo({ top: 0 }); break;
    case "prog-edit": if (isAdmin()) { S.editProg = true; S.progErr = ""; render(); setTimeout(() => $("#prog-text")?.focus(), 0); } break;
    case "prog-cancel": S.editProg = false; S.progErr = ""; render(); break;
    case "prog-save": saveProg(); break;
    case "prog-link": {
      const ta = $("#prog-text"), inp = $("#prog-url"); if (!ta || !inp) break;
      let u = inp.value.trim(); if (/^www\./i.test(u)) u = "https://" + u;
      if (!safeUrl(u) || /[\s)]/.test(u)) { S.progErr = "Lipește o adresă completă, care începe cu https://"; render(); break; }
      const st = typeof ta.selectionStart === "number" ? ta.selectionStart : ta.value.length, en = typeof ta.selectionEnd === "number" ? ta.selectionEnd : st;
      const ins = `[link](${u})`;
      ta.value = ta.value.slice(0, st) + ins + ta.value.slice(en);
      inp.value = ""; S.progErr = ""; render();
      const t2 = $("#prog-text"); if (t2) { t2.focus(); try { t2.setSelectionRange(st + ins.length, st + ins.length); } catch (e) { } }
      break;
    }
    case "an-open": S.anunOpen = true; S.anunErr = ""; render(); setTimeout(() => $("#an-text")?.focus(), 0); break;
    case "an-cancel": S.anunOpen = false; S.anunImp = false; S.anunType = "simple"; S.anunErr = ""; render(); break;
    case "an-publish": publishAnun(); break;
    case "an-share": shareAnun(id); break;
    case "an-just-close": S.anunJust = null; render(); break;
    case "an-del": S.confirm = "a:" + id; render(); break;
    case "an-del-yes": deleteAnun(id); break;
    case "an-pin": pinAnun(id); break;
    case "an-imp": toggleImportant(id); break;
    case "an-autor": toggleAutor(id); break;
    case "welcome-ok": try { localStorage.setItem(welKey(), "1"); } catch (e) { } render(); break;
    case "an-type": S.anunType = b.dataset.k; S.anunImp = b.dataset.k !== "simple"; render(); break;
    case "filter": S.filter = b.dataset.k; render(); break;
    case "more": S.feedLimit += 40; loadFeed().then(render); break;
    case "compose": S.kind = b.dataset.k || "post"; if (S.kind !== "prayer" && S.kind !== "suggestion") S.anon = false; S.composing = true; render(); setTimeout(() => $("#c-text")?.focus(), 0); break;
    case "link-off": S.linkOff = S.linkPrev && S.linkPrev.url; render(); break;
    case "share-post": sharePost(id); break;
    case "share-resursa": shareResursa(id); break;
    case "open-drive": {
      const driveUrl = b.dataset.url;
      if (!driveUrl) break;
      const CapBrowser = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Browser;
      if (CapBrowser) { CapBrowser.open({ url: driveUrl }); }
      else { window.open(driveUrl, "_blank", "noopener"); }
      break;
    }
    case "share-sfinti": {
      const c2 = curCal()[dayKey(S.day)];
      if (!c2) break;
      const sf = saintItems(c2).filter(s => !s.latin).map(s => s.nume).join(", ");
      shareSection("Sfinții zilei", `Citește: Sfinții zilei\n${longDate(S.day)}\n✝ ${sf}\n\nîn aplicația NIKA — Comunitatea greco-catolicilor din Timișoara\n${shareDayUrl("#sfinti")}`, shareDayUrl("#sfinti"));
      break;
    }
    case "share-life": {
      const c3 = curCal()[dayKey(S.day)];
      if (!c3) break;
      const v = (c3.vieti || [])[Number(b.dataset.k)];
      if (!v) break;
      const numeRaw = (v.nume || "").trim();
      const parts = numeRaw.split(/\.\s+/);
      const docTitle = (parts[parts.length - 1] || numeRaw).replace(/\.$/, "").trim() || "Sfântul zilei";
      const dateStr = longDate(S.day);
      const url = shareDayUrl("#sfinti-" + Number(b.dataset.k));
      shareSection(docTitle, `Citește: ${docTitle}\n${dateStr}\n\nîn aplicația NIKA — Comunitatea greco-catolicilor din Timișoara\n${url}`, url);
      break;
    }
    case "rit": setRit(b.dataset.k); break;
    case "lang": setLang(b.dataset.k); break;
    case "near-on": nearEnable(); break;
    case "near-off": nearDisable(); break;
    case "push-on": pushOn(); break;
    case "push-ask-on": pushOn().then(() => { if (S.push === "on") toast("Notificările sunt pornite. Poți primi apeluri și cu ecranul stins."); else if (S.push === "denied") toast("Notificările au fost refuzate. Le poți permite din setările telefonului."); }); break;
    case "push-ask-later": S.pushAskHide = true; try { localStorage.setItem(pushAskKey(), String(Date.now())); } catch (e) { } render(); break;
    case "push-off": pushOff(); break;
    case "push-test": pushTest(); break;
    case "compose-cancel": S.composing = false; S.formErr = ""; S.videoErr = ""; S.linkPrev = null; S.linkOff = null; S.anon = false; if (S.photo) URL.revokeObjectURL(S.photo.url); S.photo = null; if (S.video) URL.revokeObjectURL(S.video.url); S.video = null; S.videoErr = ""; S.videoR2Url = null; S.videoR2Key = null; S.videoUploading = false; render(); break;
    case "kind": if (b.dataset.k !== "prayer" && b.dataset.k !== "suggestion") S.anon = false; S.kind = b.dataset.k; S.formErr = ""; render(); break;
    case "publish": publish(); break;
    case "pick-photo": $("#photo-input").click(); break;
    case "rm-photo": if (S.photo) URL.revokeObjectURL(S.photo.url); S.photo = null; render(); break;
    case "pick-video": $("#video-input").click(); break;
    case "rm-video": if (S.video) URL.revokeObjectURL(S.video.url); S.video = null; S.videoErr = ""; S.videoR2Url = null; S.videoR2Key = null; render(); break;
    case "play-embed": { const id = b.dataset.id; if (id) { S.embedOpen = S.embedOpen || new Set(); S.embedOpen.add(id); render(); } break; }
    case "embed-fs": { const w = b.closest(".emb"); if (w) { w.classList.add("emb-fs"); try { const r = w.requestFullscreen || w.webkitRequestFullscreen; if (r) { const p = r.call(w); if (p && p.catch) p.catch(() => { }); } } catch (e) { } } break; }
    case "embed-fs-off": { const w = b.closest(".emb"); if (w) { w.classList.remove("emb-fs"); try { if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen(); } catch (e) { } } break; }
    case "close-embed": { if (S.embedOpen) S.embedOpen.delete(b.dataset.id); render(); break; }
    case "play-video": { const vurl = b.dataset.vurl; if (vurl) { S.videoPlayer = vurl; render(); } break; }
    case "open-home-video": { S.homeVideoIdx = S.homeVideoIdx || 0; S.homeVideoOpen = true; render(); break; }
    case "close-home-video": { S.homeVideoOpen = false; render(); break; }
    case "home-video-goto": { S.homeVideoIdx = +b.dataset.ridx; render(); break; }
    case "close-video": S.videoPlayer = null; render(); break;
    case "react": toggleReact(id); break;
    case "post-menu": S.postMenu = S.postMenu === id ? null : id; render(); break;
    case "compose-photo": S.kind = "post"; S.anon = false; S.composing = true; try { $("#photo-input").click(); } catch (e) { } render(); break;
    case "compose-video": S.kind = "post"; S.anon = false; S.composing = true; try { $("#video-input").click(); } catch (e) { } render(); break;
    case "toggle-c": if (S.open.has(id)) { S.open.delete(id); render(); } else { S.open.add(id); render(); loadComments(id).then(render); } break;
    case "del": S.confirm = "p:" + id; S.reportOpen = null; render(); break;
    case "del-yes": deletePost(id); break;
    case "delc": S.confirm = "c:" + id; render(); break;
    case "delc-yes": { S.confirm = null; const postId = b.dataset.post; sb.from("comments").delete().eq("id", id).then(({ error }) => { if (error) toast(errText(error)); loadComments(postId).then(render); }); break; }
    case "cancel": S.confirm = null; S.reportOpen = null; S.postMenu = null; render(); break;
    case "ask-msg-del": S.confirm = "m:" + id; render(); break;
    case "report": S.reportOpen = id; S.confirm = null; render(); break;
    case "report-send": S.reportOpen = null; sb.from("reports").insert({ post_id: id, reason: b.dataset.r }).then(({ error }) => toast(error ? errText(error) : "Mulțumim. Administratorul va vedea raportul.")); break;
    case "resolve": sb.from("reports").update({ resolved: true }).eq("id", id).then(() => loadReports()).then(render); break;
    case "day": { const k = Number(b.dataset.k); S.day = k === 0 ? new Date() : addDays(S.day, k); S.editDay = false; render(); break; }
    case "goto-day": { const [y, m, dd] = b.dataset.k.split("-").map(Number); S.day = new Date(y, m - 1, dd); render(); window.scrollTo({ top: 0 }); break; }
    case "open-slujbe": S.slujbeView = true; S.slujbeMode = "both"; render(); window.scrollTo({ top: 0 }); break;
    case "open-utrenie": S.slujbeView = true; S.slujbeMode = "utrenie"; render(); slujbeScroll(); break;
    case "open-vecernie": S.slujbeView = true; S.slujbeMode = "vecernie"; render(); slujbeScroll(); break;
    case "close-slujbe": S.slujbeView = false; S.slujbeMode = null; render(); slujbeScroll(); break;
    case "edit-day": openDayForm(b.dataset.k); break;
    case "cancel-day": S.editDay = false; S.dayDraft = null; S.formErr = ""; render(); break;
    case "life-add": case "life-rm": case "life-up": case "slj-add": case "slj-rm": case "slj-up": lifeAction(act, Number(b.dataset.k)); break;
    case "save-day": saveDay(); break;
    case "edit-lit": openLitForm(id); break;
    case "cancel-lit": S.editLit = null; S.litDraft = null; S.formErr = ""; S.litMsg = ""; render(); break;
    case "save-lit": saveLit(); break;
    case "lit-here": litHere(); break;
    case "lit-map": litMap(); break;
    case "lit-del": S.confirm = "l:" + S.editLit; render(); break;
    case "lit-del-yes": deleteLit(); break;
    case "edit-profile": S.editProfile = true; S.formErr = ""; render(); break;
    case "cancel-profile": S.editProfile = false; S.formErr = ""; render(); break;
    case "save-profile": saveProfile(); break;
    case "member": setMember(id, b.dataset.s); break;
    case "ask-block": S.confirm = "b:" + id; render(); break;
    case "ask-reject": S.confirm = "rej:" + id; render(); break;
    case "export-data": exportData(b); break;
    case "logout": try { localStorage.removeItem("jhs-img"); } catch (e) { } sb.auth.signOut(); break;
    case "near-fill": fillNearest(b.dataset.target); break;
    case "install": if (S.installEvt) { S.installEvt.prompt(); S.installEvt.userChoice.finally(() => { S.installEvt = null; render(); }); } break;
    case "install-hide": try { localStorage.setItem(SNOOZE_KEY, String(Date.now())); } catch (e) { S.installHidden = true; } render(); break;
    case "open-chrome": { const u = location.host + location.pathname + location.search + location.hash; location.href = "intent://" + u + "#Intent;scheme=https;package=com.android.chrome;end"; setTimeout(copyLink, 1500); break; }
    case "share": shareLink(); break;
    case "copy-link": copyLink(); break;
    case "embed": if (b.dataset.k === "sfant") { try { localStorage.setItem("nika-sfant-seen", "1"); } catch (e) { } } S.embed = b.dataset.k; S.embedSrc = null; render(); window.scrollTo({ top: 0 }); embedStart(S.embed); break;
    case "quiz-play": quizMark(); S.embed = "game"; S.embedSrc = null; render(); window.scrollTo({ top: 0 }); embedStart("game"); break;
    case "home-open": S.homeOpen = S.homeOpen === b.dataset.k ? null : b.dataset.k; S.day = new Date(); S.editDay = false; render();
      // Detaliile se deschid chiar sub cartonaș și ecranul urcă la ele, ca să se vadă imediat că s-au deschis.
      if (S.homeOpen === b.dataset.k) holdScroll(() => document.querySelector(".tcard.on"), "start");
      break;
    case "home-pray": S.tab = "community"; S.comSub = "prayers"; S.embed = null; render(); window.scrollTo({ top: 0 }); break;
    case "pick-parish": S.tab = "account"; S.editProfile = true; S.formErr = ""; S.embed = null; render(); window.scrollTo({ top: 0 }); setTimeout(() => { const el = $("#pf-par"); if (el) { el.focus(); el.scrollIntoView({ block: "center" }); } }, 0); break;
    case "info-toggle": if (b.dataset.k === "_top") { S.infoTop = !S.infoTop; } else { S.infoSec = S.infoSec === b.dataset.k ? null : b.dataset.k; } render(); break;
    case "games": S.gamesList = true; render(); window.scrollTo({ top: 0 }); break;
    case "games-close": S.gamesList = false; render(); break;
    case "game-close": S.embed = null; S.embedSrc = null; render(); break;
    case "game-share": shareEmbed(S.embed); break;
    case "game-share-k": shareEmbed(b.dataset.k); break;
    case "gs-noop": break;
    case "game-share-close": S.shareGame = null; render(); break;
    case "game-share-wa": gameShareDo("wa"); break;
    case "game-share-fb": gameShareDo("fb"); break;
    case "game-share-native": gameShareDo("native"); break;
    case "game-share-copy": gameShareDo("copy"); break;
    case "open-thread": openThread(id); break;
    case "close-thread": S.peer = null; S.msgMenu = false; S.msgSel = null; render(); window.scrollTo({ top: 0 }); break;
    case "push-update": pushUpdate(); break;
    case "new-msg": S.peer = null; S.newQuery = ""; S.msgNew = true; render(); break;
    case "new-cancel": S.msgNew = false; render(); break;
    case "msg-menu": S.msgMenu = !S.msgMenu; render(); break;
    case "msg-sel": S.msgSel = S.msgSel === id ? null : id; render(); break;
    case "msg-del": deleteMessage(id); break;
    case "msg-report": S.msgSel = null; sb.rpc("report_message", { msg: id, reason: b.dataset.r }).then(({ error }) => toast(error ? errText(error, "Mesajul nu s-a putut raporta.") : "Mulțumim. Administratorul va vedea raportul.")); break;
    case "block": setBlock(S.peer, true); break;
    case "unblock": setBlock(S.peer, false); break;
    case "near-list": locate().then(render); break;
    case "near-go": S.tab = "liturgy"; S.q = ""; S.sRit = "all"; S.freshForm = true; render(); window.scrollTo({ top: 0 }); locate().then(render); break;
    case "guest-quiz": S.embed = "game"; S.embedSrc = null; render(); window.scrollTo({ top: 0 }); embedStart("game"); break;
    case "lumina-auth": S.wantGame = true; S.authMode = "login"; S.authErr = ""; S.authMsg = "Autentifică-te ca să poți juca."; S.skipRit = true; S.screen = "auth"; render(); window.scrollTo({ top: 0 }); break;
    case "go-auth": S.authMode = b.dataset.k === "signup" ? "signup" : "login"; S.authErr = ""; S.authMsg = ""; S.skipRit = true; S.screen = "auth"; render(); window.scrollTo({ top: 0 }); break;
    case "guest-back": if (S.firstAuth) { S.firstAuth = false; S.skipRit = false; } try { sessionStorage.setItem("nika-guest", "1"); } catch (e) { } S.screen = "app"; render(); window.scrollTo({ top: 0 }); break;
    case "skip-rit": S.skipRit = true; S.tab = "liturgy"; render(); window.scrollTo({ top: 0 }); break;
    case "tag": toggleTag(b.dataset.k); break;
    case "srit": S.sRit = b.dataset.k; S.worldOpen = false; render(); break;
    case "clear-q": S.q = ""; S.sRit = "all"; S.worldOpen = false; S.freshForm = true; syncWorld(true); render(); break;
    case "world-q": if (S.q.trim()) { const raw = S.q.trim(); runWorld({ src: "q", place: raw, forced: true, raw }); } break;
    case "world-retry": if (S.world) { const w = S.world; S.world = null; runWorld(w.src === "gps" ? { src: "gps" } : { src: "q", place: w.label === w.raw ? w.raw : w.label, forced: w.forced, raw: w.raw }); } break;
    case "world-more": S.worldOpen = true; render(); break;
    case "delete-account": S.confirm = "delete-account"; render(); break;
    case "delete-account-yes": deleteAccount(); break;
    case "resursa-play": {
      S.resursePlay = S.resursePlay === id ? null : id; S.podMax = 8; render();
      const it = S.resursePlay && (S.resurseItems || []).find(x => x.id === id); if (it && isPodFeed(it.url_audio)) podLoad(it.url_audio);
      break; }
    case "pod-more": S.podMax = (S.podMax || 8) + 12; render(); break;
    case "drive-open": { const k = b.dataset.k; S.dv = { root: k, stack: [{ id: dvRootId(k), name: k === "audio" ? "Audio" : "Cărți" }], items: null, loading: true, err: "" }; window.scrollTo({ top: 0 }); dvLoad(); break; }
    case "drive-folder": S.dv.stack.push({ id: b.dataset.id, name: b.dataset.n, g: b.dataset.g || "" }); window.scrollTo({ top: 0 }); dvLoad(); break;
    case "drive-back": dvClosePlayer(); dvCloseViewer(); if (S.dv && S.dv.stack.length > 1) { S.dv.stack.pop(); dvLoad(); } else { S.dv = null; render(); } window.scrollTo({ top: 0 }); break;
    case "drive-retry": dvLoad(); break;
    case "drive-play": { const files = (S.dv.items || []).filter(x => x.t === "a"); const it = S.dv.items[Number(b.dataset.i)]; const ix = files.findIndex(x => x.id === (it && it.id)); const curFld = S.dv && S.dv.stack && S.dv.stack.length ? S.dv.stack[S.dv.stack.length - 1].id : ""; if (ix >= 0) dvOpenPlayer(files, ix, curFld); break; }
    case "drive-view": { const docs = (S.dv.items || []).filter(x => x.t === "p"); const it = S.dv.items[Number(b.dataset.i)]; const ix = docs.findIndex(x => x.id === (it && it.id)); const curFld2 = S.dv && S.dv.stack && S.dv.stack.length ? S.dv.stack[S.dv.stack.length - 1].id : ""; if (ix >= 0) dvOpenViewer(docs, ix, curFld2); break; }
    case "drive-ext": window.open(`https://drive.google.com/file/d/${encodeURIComponent(b.dataset.id)}/view`, "_blank", "noopener"); break;
    case "ap-refresh": S._ap = null; S._apT = 0; render(); break;
    case "resursa-open":
      if (String(b.dataset.k || "").startsWith("drive:")) { const k = b.dataset.k.slice(6); S.dv = { root: k, stack: [{ id: dvRootId(k), name: k === "audio" ? "Audio" : "Cărți" }], items: null, loading: true, err: "" }; window.scrollTo({ top: 0 }); dvLoad(); break; }
      S.resurseFrom = S.resurseOpenCat === "teologie" ? "teologie" : null; S.resurseOpenCat = b.dataset.k; S.resurseAddCat = null; S.resurseEdit = null; S.resurseErr = ""; S.confirm = null; S.resursePlay = null; render(); window.scrollTo({ top: 0 }); break;
    case "reload-cal":
      S.calLoaded = false; S.calErr = false; render(); loadCalendar().then(() => render()); break;
    case "resursa-back":
      S.resurseOpenCat = (S.resurseFrom === "teologie" && S.resurseOpenCat !== "teologie") ? "teologie" : null; S.resurseFrom = null; S.resurseAddCat = null; S.resurseEdit = null; S.resurseErr = ""; S.confirm = null; S.resursePlay = null; render(); window.scrollTo({ top: 0 }); break;
    case "resursa-add":
      if (!canEditResurse()) break;
      S.resurseAddCat = b.dataset.k;
      S.resurseErr = "";
      render();
      setTimeout(() => document.getElementById("ra-audio")?.focus(), 50);
      break;
    case "resursa-cancel":
      S.resurseAddCat = null; S.resurseErr = ""; render(); break;
    case "resursa-save": saveResursa(); break;
    case "resursa-edit": S.resurseEdit = id; S.resurseErr = ""; S.confirm = null; render(); setTimeout(() => document.getElementById("re-titlu")?.focus(), 50); break;
    case "resursa-edit-cancel": S.resurseEdit = null; S.resurseErr = ""; render(); break;
    case "resursa-edit-save": updateResursa(id); break;
    // ---- Reeluri ----
    case "reel-prev": if (S.reelIdx > 0) { S.reelIdx--; render(); } break;
    case "reel-next":
      if (S.reelIdx < S.reels.length - 1) {
        S.reelIdx++;
        S.reelsWatched++;
        if (S.reelsWatched > 0 && S.reelsWatched % 10 === 0) { S.reelPauza = true; }
        render();
      }
      break;
    case "reel-open": { const ridx = parseInt(b.dataset.ridx || "0"); S.reelIdx = isNaN(ridx) ? 0 : ridx; S.reelOpen = true; render(); break; }
    case "reel-close": S.reelOpen = false; render(); break;
    case "reel-goto": { const ridx = parseInt(b.dataset.ridx); if (!isNaN(ridx)) { S.reelIdx = ridx; render(); } break; }
    case "reel-resume": S.reelPauza = false; render(); break;
    case "reel-add":
      if (!canEditResurse()) break;
      S.reelAddOpen = true; S.reelErr = ""; render();
      setTimeout(() => document.getElementById("reel-cfuid")?.focus(), 50);
      break;
    case "reel-add-close": S.reelAddOpen = false; S.reelErr = ""; render(); break;
    case "reel-save": saveReel(); break;
    case "reel-del":
      if (!canEditResurse()) break;
      S.confirm = "reel:" + id; render();
      break;
    case "reel-del-yes":
      if (!canEditResurse()) break;
      deleteReel(id, b.dataset.cfuid);
      break;
    case "resursa-del":
      if (!canEditResurse() && !(S.resurseItems || []).find(i => i.id === id && i.autor_id === S.uid)) break;
      S.confirm = "rd:" + id; render();
      break;
    case "resursa-del-yes":
      if (!canEditResurse() && !(S.resurseItems || []).find(i => i.id === id && i.autor_id === S.uid)) break;
      deleteResursa(id);
      break;
  }
});
document.addEventListener("change", e => {
  if (e.target.id === "c-anon") { S.anon = e.target.checked; if (S.anon && S.photo) { URL.revokeObjectURL(S.photo.url); S.photo = null; } render(); }
});
document.addEventListener("input", e => {
  if (e.target.id === "new-q") { S.newQuery = e.target.value; render(); }
  if (e.target.id === "call-q") { S.callQuery = e.target.value; render(); }
  if (e.target.id === "lq") { S.q = e.target.value; S.worldOpen = false; render(); worldSoon(); }
  if (e.target.id === "c-text") watchLink();
});
const avatarInput = $("#avatar-input"); if (avatarInput) avatarInput.addEventListener("change", e => {
  const f = e.target.files && e.target.files[0]; e.target.value = ""; if (f) setAvatar(f);
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && (S.zoomAv || S.zoomImg)) { S.zoomAv = null; S.zoomImg = null; render(); return; }
  if ((e.key === "Enter" || e.key === " ") && e.target.classList && e.target.classList.contains("bub")) { e.preventDefault(); e.target.click(); return; }
  if ((e.key === "Enter" || e.key === " ") && e.target.dataset && e.target.dataset.zoom) { e.preventDefault(); S.zoomAv = e.target.dataset.zoom; render(); }
});
const photoInput = $("#photo-input"); if (photoInput) photoInput.addEventListener("change", async e => {
  const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f) return;
  let blob;
  try { blob = await shrink(f); } catch (err) { S.formErr = "Poza aceasta nu poate fi folosită. Încearcă altă poză (JPG sau PNG)."; return render(); }
  if (blob.size > 5 * 1024 * 1024) { S.formErr = "Poza e prea mare (maximum 5 MB)."; return render(); }
  if (S.photo) URL.revokeObjectURL(S.photo.url);
  S.photo = { blob, url: URL.createObjectURL(blob) }; render();
});
const dmPhotoInput = $("#dm-photo-input"); if (dmPhotoInput) dmPhotoInput.addEventListener("change", async e => {
  const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f) return;
  let blob;
  try { blob = await shrink(f); } catch (err) { return toast("Poza aceasta nu poate fi folosită. Încearcă altă poză (JPG sau PNG)."); }
  if (blob.size > 5 * 1024 * 1024) return toast("Poza e prea mare (maximum 5 MB).");
  if (S.dmPhoto) URL.revokeObjectURL(S.dmPhoto.url);
  S.dmPhoto = { blob, url: URL.createObjectURL(blob) }; S.forceBottom = true; render();
  document.getElementById("dm-" + S.peer)?.focus({ preventScroll: true });
});
const videoInput = $("#video-input"); if (videoInput) videoInput.addEventListener("change", async e => {
  const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f) return;
  if (f.size > 200 * 1024 * 1024) { S.videoErr = "Videoclipul e prea mare (maximum 200 MB)."; return render(); }
  if (S.video) URL.revokeObjectURL(S.video.url);
  S.video = { url: URL.createObjectURL(f), file: f }; S.videoErr = ""; S.videoCfUid = null;
  S.videoUploading = true; render();
  let step = "pregătire";
  try {
    step = "citirea sesiunii";
    let { data: { session } } = await sb.auth.getSession();
    if (session && session.expires_at && session.expires_at * 1000 < Date.now() + 60000) {
      step = "reînnoirea sesiunii";
      const ref = await sb.auth.refreshSession(); session = ref.data && ref.data.session;
    }
    const token = session && session.access_token;
    if (!token) throw new Error("Trebuie să fii autentificat.");
    step = "trimiterea videoclipului";
    const resp = await fetch("/upload-video", { method: "POST", headers: { Authorization: "Bearer " + token, "Content-Type": f.type || "video/mp4" }, body: f });
    step = "citirea răspunsului (cod " + resp.status + ")";
    const txt = await resp.text();
    let j = {}; try { j = JSON.parse(txt); } catch (_) { }
    if (!resp.ok || !j.url) throw new Error(j.error || ("Eroare la încărcare (cod " + resp.status + (resp.status === 413 ? ": fișier prea mare pentru server" : "") + (txt ? ", răspuns: " + txt.slice(0, 80) : ", răspuns gol") + "). Încearcă un videoclip mai mic."));
    S.videoR2Url = j.url;
    S.videoR2Key = j.key;
    toast("Videoclipul a fost încărcat!");
  } catch (err) { S.videoErr = "La pasul „" + step + "”: " + String(err.message || err); if (S.video) URL.revokeObjectURL(S.video.url); S.video = null; S.videoCfUid = null; }
  S.videoUploading = false; render();
});

// Butonul „Înapoi" — logică comună pentru browser (PWA) și APK (Capacitor)
// Admin: descarcă într-un singur fișier JSON conținutul public al aplicației (program, calendar, anunțuri, resurse, postări), ca să poată fi mutat pe un site static.
async function exportData(btn) {
  if (!isAdmin()) return;
  const tables = ["liturgii", "calendar", "calendar_rc", "program_liturgic", "anunturi", "anunt_autori", "resurse_items", "reels", "posts", "comments"];
  const out = { exported: new Date().toISOString(), build: "474", tables: {}, errors: {} };
  const old = btn && btn.textContent; if (btn) btn.disabled = true;
  for (const t of tables) {
    if (btn) btn.textContent = "Export: " + t + "…";
    const rows = []; let from = 0;
    try {
      for (;;) {
        const { data, error } = await sb.from(t).select("*").range(from, from + 999);
        if (error) { out.errors[t] = error.message; break; }
        rows.push(...(data || [])); if (!data || data.length < 1000) break; from += 1000;
      }
    } catch (e) { out.errors[t] = String(e && e.message || e); }
    out.tables[t] = rows;
  }
  const url = URL.createObjectURL(new Blob([JSON.stringify(out)], { type: "application/json" }));
  const a = document.createElement("a"); a.href = url; a.download = "nika-export-" + dayKey(new Date()) + ".json"; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  if (btn) { btn.disabled = false; btn.textContent = old; }
  toast("Export gata: " + tables.map(t => t + " " + out.tables[t].length).join(", "));
}
function handleBack() {
  if (window.NikaMap3D && window.NikaMap3D.isOpen()) { window.NikaMap3D.close(); return true; }
  if (window.NikaStories && window.NikaStories.isOpen()) { window.NikaStories.close(); return true; }
  if (window.NikaParinti && window.NikaParinti.isOpen()) { window.NikaParinti.back(); return true; }
  if (window.NikaFamilie && window.NikaFamilie.isOpen()) { window.NikaFamilie.back(); return true; }
  if (window.NikaUCN && window.NikaUCN.isOpen()) { window.NikaUCN.back(); return true; }
  if (window.NikaRugaciuni && window.NikaRugaciuni.isOpen()) { window.NikaRugaciuni.back(); return true; }
  if (window.NikaCateheze && window.NikaCateheze.isOpen()) { window.NikaCateheze.back(); return true; }
  if (window.NikaShorts && window.NikaShorts.isOpen()) { if (window.NikaShorts.back) window.NikaShorts.back(); else window.NikaShorts.close(); return true; }
  const efs = document.querySelector(".emb.emb-fs");
  if (efs) { efs.classList.remove("emb-fs"); try { if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen(); } catch (e) { } return true; }
  if (S.reelAddOpen) { S.reelAddOpen = false; S.reelErr = ""; render(); return true; }
  if (S.reelOpen) { S.reelOpen = false; render(); return true; }
  if (S.homeVideoOpen) { S.homeVideoOpen = false; render(); return true; }
  if (S.resursePlay) { S.resursePlay = null; render(); return true; }
  if (S.videoPlayer) { S.videoPlayer = null; render(); return true; }
  if (S.zoomAv || S.zoomImg) { S.zoomAv = null; S.zoomImg = null; render(); return true; }
  if (S.confirm || S.reportOpen || S.editDay || S.editLit || S.editProfile || S.composing || S.editProg || S.anunOpen) {
    Object.assign(S, { confirm: null, reportOpen: null, editDay: false, editLit: null, editProfile: false, composing: false, editProg: false, anunOpen: false });
    render(); return true;
  }
  if (S.embed) { S.embed = null; render(); return true; }
  if (S.gamesList) { S.gamesList = false; render(); return true; }
  if (S.msgMenu || S.msgSel) { S.msgMenu = false; S.msgSel = null; render(); return true; }
  if (S.screen === "app" && S.tab === "messages" && S.peer) { S.peer = null; render(); return true; }
  if (S.screen === "app" && S.resurseOpenCat) { S.resurseOpenCat = (S.resurseFrom === "teologie" && S.resurseOpenCat !== "teologie") ? "teologie" : null; S.resurseFrom = null; render(); return true; }
  if (S.screen === "app") {
    // înapoi la meniul/ecranul anterior, exact unde rămăsese omul
    const curK = _nav.last && _nav.last.k;
    let e = null;
    while (_nav.stack.length) { const c = _nav.stack.pop(); if (c.k !== curK) { e = c; break; } }
    if (e) {
      _nav.skip = true;
      Object.assign(S, { tab: e.tab, comSub: e.comSub, homeOpen: e.homeOpen, filter: e.filter || S.filter, peer: null, embed: null, composing: false, resursePlay: null });
      render();
      const y = e.y || 0; requestAnimationFrame(() => window.scrollTo({ top: y }));
      setTimeout(() => window.scrollTo({ top: y }), 120);
      return true;
    }
    if (S.tab !== "home") { S.tab = "home"; S.homeOpen = null; render(); window.scrollTo({ top: 0 }); return true; }
  }
  return false;
}

// PWA / browser: interceptează butonul Back din browser
window.addEventListener("popstate", function() {
  if (S.screen === "app" && handleBack()) {
    try { history.pushState({ nikaApp: true }, document.title); } catch(e) {}
  }
});
// Împingem sentinel-ul abia după ce aplicația e gata (nu blocăm init-ul)
function pushBackSentinel() {
  try { history.pushState({ nikaApp: true }, document.title); } catch(e) {}
}
// Chrome poate ignora intrări de istoric create fără atingere: o adăugăm și la prima atingere, ca Back să nu închidă aplicația
document.addEventListener("pointerdown", () => { try { if (!(history.state && history.state.nikaApp)) history.pushState({ nikaApp: true }, document.title); } catch (e) { } }, { once: true, passive: true });

// Butonul „Înapoi" de pe Android (în aplicația instalată ca APK)
const CapApp = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
if (CapApp) CapApp.addListener("backButton", () => {
  if (!handleBack()) CapApp.exitApp();
});
// Reîmprospătează când revii în aplicație (după pauză, datele pot fi vechi)
document.addEventListener("visibilitychange", () => { if (!document.hidden && S.screen === "app") scheduleRefresh(S.uid ? { soft: true, me: true, feed: true, comments: true, msgs: true, lit: true, cal: true, prog: true, anun: true } : { soft: true, lit: true, cal: true, prog: true, anun: true }); });

/* ---------------- pornire ---------------- */
// Mesaje de la jocul încorporat (cont NIKA după 3 niveluri, deschidere conversație) și linkuri #mesaje-<id>.
// Ascultătorii stau în afara blocului service worker: în aplicația APK (Capacitor) și fără https blocul acela nu rulează deloc.
// Jocul (cunoasteticredinta.ro) ne cere sa deschidem conversatia cu o persoana. Primim doar un id, iar originea e verificata.
window.addEventListener("message", e => {
  try {
    const d = e.data || {};
    if (d.type === "lumea-share" && e.origin === location.origin) { shareEmbed("lumea"); return; }
    if (d.type === "lumea-exit" && e.origin === location.origin) { S.embed = null; S.embedSrc = null; render(); return; }
    if ((d.type === "ctc-signup" || d.type === "ctc-login") && S.embed === "game") {   // jocul: vizitatorul a jucat cele 3 niveluri și vrea cont
      let h0 = ""; try { h0 = new URL(e.origin).hostname; } catch (_) { }
      if (h0 !== "cunoasteticredinta.ro" && h0 !== "www.cunoasteticredinta.ro") return;
      S.embed = null; S.embedSrc = null; S.wantGame = "quiz"; S.authMode = d.type === "ctc-signup" ? "signup" : "login"; S.authErr = ""; S.authMsg = d.type === "ctc-signup" ? "Ai jucat 3 niveluri! Creează-ți contul NIKA (gratuit) ca să continui jocul." : "Autentifică-te ca să continui jocul."; S.skipRit = true; S.screen = "auth"; render(); window.scrollTo({ top: 0 }); return;
    }
    if (d.type !== "nika-open-thread" || !/^[0-9a-f-]{36}$/i.test(d.peer || "")) return;
    let host = ""; try { host = new URL(e.origin).hostname; } catch (_) { }
    if (e.origin !== location.origin && host !== "cunoasteticredinta.ro" && host !== "www.cunoasteticredinta.ro") return;
    if (S.screen !== "app" || !approved()) return;
    S.embed = null; S.embedSrc = null;
    loadMessages().then(() => openThread(d.peer));
  } catch (_) { }
});
// Link de tip #mesaje-<id> deschis cand aplicatia e deja pornita
window.addEventListener("hashchange", () => {
  const m = location.hash.match(/^#mesaje-([0-9a-f-]{36})$/i); if (!m) return;
  history.replaceState(null, "", location.pathname + location.search);
  if (S.screen === "app" && approved()) { S.embed = null; S.embedSrc = null; loadMessages().then(() => openThread(m[1])); }
});
if ("serviceWorker" in navigator && !window.Capacitor && location.protocol === "https:") {
  const hadController = !!navigator.serviceWorker.controller;
  let reloaded = false;
  let waitingWorker = null;
  const shortBusy = () => !!(window.NikaShorts && ((window.NikaShorts.isOpen && window.NikaShorts.isOpen()) || (window.NikaShorts.pending && window.NikaShorts.pending()))) || !!(window.NikaCateheze && (window.NikaCateheze.isOpen() || window.NikaCateheze.isMini())) || !!(window.NikaFamilie && window.NikaFamilie.isOpen());
  const busy = () => shortBusy() || S.composing || S.editProg || S.anunOpen || S.editDay || S.editLit || S.editProfile || S.msgNew || !!S.resurseAddCat || !!S.resurseEdit || (S.tab === "messages" && S.peer);
  const hideUpdateOverlay = () => { const o = document.getElementById("nika-update-overlay"); if (o) o.remove(); };
  // Dacă pagina s-a reîncărcat deja de curând din cauza unei actualizări, nu o mai reîncărcăm (altfel ar putea intra într-o buclă).
  const loopGuard = () => { try { const t = +sessionStorage.getItem("nika-rl") || 0; if (Date.now() - t < 30000) return true; sessionStorage.setItem("nika-rl", String(Date.now())); } catch (e) { } return false; };
  const reloadNow = () => { if (reloaded) return; if (busy()) { S.pendingReload = true; return; } if (loopGuard()) { hideUpdateOverlay(); return; } reloaded = true; location.reload(); };

  // Actualizare discretă: fără ecran de acoperire, versiunea nouă se aplică în fundal.
  const showUpdateBanner = (w) => { waitingWorker = w; if (waitingWorker) waitingWorker.postMessage({ type: "SKIP_WAITING" }); };

  navigator.serviceWorker.addEventListener("controllerchange", () => { if (hadController) reloadNow(); });
  navigator.serviceWorker.addEventListener("message", e => {
    const d = e.data || {}; if (S.screen !== "app") return;
    if (d.peer && /^[0-9a-f-]{36}$/i.test(d.peer)) { S.embed = null; loadMessages().then(() => openThread(d.peer)); return; }
    if (d.rugaciune && /^[\w-]{1,80}$/.test(d.rugaciune)) { window.NikaApp.openRug(d.rugaciune); return; }
    if (d.tab) { S.tab = d.tab; S.peer = null; S.embed = null; scheduleRefresh({ profiles: true, me: true }); render(); window.scrollTo({ top: 0 }); }
  });
  navigator.serviceWorker.register("sw.js").then(reg => {
    const takeOver = w => { if (w && w.state !== "redundant") { showUpdateBanner(w); w.postMessage({ type: "SKIP_WAITING" }); } };
    if (reg.waiting) takeOver(reg.waiting);
    reg.addEventListener("updatefound", () => {
      const w = reg.installing;
      if (!w) return;
      w.addEventListener("statechange", () => { if (w.state === "installed") takeOver(w); });
    });
    document.addEventListener("visibilitychange", () => { if (!document.hidden) reg.update().catch(() => { }); });
    setInterval(() => reg.update().catch(() => { }), 30 * 60 * 1000);
  }).catch(() => { });
  document.addEventListener("click", () => { if (S.pendingReload && !busy()) setTimeout(reloadNow, 300); });
  document.addEventListener("nika-short-closed", () => { if (S.pendingReload && !busy()) setTimeout(reloadNow, 600); });
}
// Actualizare automată: aplicația întreabă serverul ce versiune e cea mai nouă (version.json). Dacă a apărut una mai nouă,
// se reîncarcă singură (curăță fișierele vechi), imediat ce nu ești în mijlocul unei acțiuni (scris, mesaj, editare).
if (!window.Capacitor && location.protocol === "https:") {
  const mine = (document.querySelector('meta[name="nika-build"]') || {}).content || "";
  const busyNow = () => !!(window.NikaShorts && ((window.NikaShorts.isOpen && window.NikaShorts.isOpen()) || (window.NikaShorts.pending && window.NikaShorts.pending()))) || !!(window.NikaCateheze && (window.NikaCateheze.isOpen() || window.NikaCateheze.isMini())) || !!(window.NikaFamilie && window.NikaFamilie.isOpen()) || S.composing || S.editProg || S.anunOpen || S.editDay || S.editLit || S.editProfile || S.msgNew || !!S.resurseAddCat || !!S.resurseEdit || (S.tab === "messages" && S.peer);
  let checking = false;
  const checkBuild = async () => {
    if (checking || !mine || document.hidden) return;
    checking = true;
    try {
      const r = await fetch("/version.json?t=" + Date.now(), { cache: "no-store", credentials: "omit" });
      if (!r.ok) return;
      const latest = String((await r.json()).build || "");
      // Semnătura fișierelor (ETag / data modificării): dacă se schimbă pe server, aplicația se actualizează singură, chiar dacă numărul build nu a fost schimbat.
      let changed = false;
      try {
        const sig = (await Promise.all(["app.js", "styles.css", "index.html"].map(async f => { try { const h = (await fetch("/" + f + "?t=" + Date.now(), { method: "HEAD", cache: "no-store", credentials: "omit" })).headers; return h.get("etag") || h.get("last-modified") || ""; } catch (e) { return ""; } }))).join("|");
        if (sig.replace(/\|/g, "")) { if (window.__nikaSig == null) window.__nikaSig = sig; else if (window.__nikaSig !== sig) changed = true; }
      } catch (e) { }
      if (!changed && (!latest || latest === mine)) { S.pendingBuild = false; return; }
      if (busyNow()) { S.pendingBuild = true; return; }
      try { const t = +sessionStorage.getItem("nika-bld") || 0; if (Date.now() - t < 60000) return; sessionStorage.setItem("nika-bld", String(Date.now())); } catch (e) { }
      hardReload(false);
    } catch (e) { } finally { checking = false; }
  };
  setTimeout(checkBuild, 4000);
  if (navigator.serviceWorker) navigator.serviceWorker.addEventListener("message", e => { if (e.data && e.data.update) setTimeout(checkBuild, 300); });
  setInterval(checkBuild, 10 * 60 * 1000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) setTimeout(checkBuild, 800); });
  document.addEventListener("click", () => { if (S.pendingBuild && !busyNow()) setTimeout(checkBuild, 400); });
  document.addEventListener("nika-short-closed", () => { if (S.pendingBuild && !busyNow()) setTimeout(checkBuild, 600); });
}
if (!sb) { S.screen = "setup"; render(); hardReload(true); return; }
try { const ru = new URL(location.href); if (ru.searchParams.has("r")) { ru.searchParams.delete("r"); history.replaceState(null, "", ru.pathname + ru.search + ru.hash); } } catch (e) { }
try { const ru = new URL(location.href); if (ru.searchParams.has("r")) { ru.searchParams.delete("r"); history.replaceState(null, "", ru.pathname + ru.search + ru.hash); } } catch (e) { }
// Link de căutare: …/?q=mehala deschide direct căutarea de Liturghii (util pentru distribuit).
try { const qs = new URLSearchParams(location.search).get("q"); if (qs && qs.trim()) { S.q = qs.trim().slice(0, 80); S.tab = "liturgy"; S.skipRit = true; } } catch (e) { }
try {
  const sq = new URLSearchParams(location.search);
  if (sq.get("share") === "1") {
    S.shareIn = { text: (sq.get("sx") || "").slice(0, 4000), photo: sq.get("sp") === "1" };
    const u = new URL(location.href); ["share", "sx", "sp"].forEach(k => u.searchParams.delete(k)); history.replaceState(null, "", u.pathname + u.search + u.hash);
  }
} catch (e) { }
try { const pp = new URLSearchParams(location.search).get("post"); if (pp && /^[A-Za-z0-9_-]{1,64}$/.test(pp)) { S.openPost = pp; const u = new URL(location.href); u.searchParams.delete("post"); history.replaceState(null, "", u.pathname + u.search + u.hash); } } catch (e) { }
try {
  const sq2 = new URLSearchParams(location.search), ap = sq2.get("anunt");
  if (ap && /^[\w-]{1,64}$/.test(ap)) { S.tab = "community"; S.comSub = "anunturi"; S.wantAn = ap; S.skipRit = true; const u = new URL(location.href); u.searchParams.delete("anunt"); history.replaceState(null, "", u.pathname + u.search + u.hash); }
  if (/^[\w-]{2,40}$/.test(sq2.get("fam") || "") || /^[0-9a-f-]{36}$/.test(sq2.get("film") || "") || /^\d{1,8}$/.test(sq2.get("carte") || "")) S.wantFam = true;   // familie-nika.js deschide el conținutul și curăță linkul
} catch (e) { }
try { const rg = new URLSearchParams(location.search).get("rugaciune"); if (rg && /^[\w-]{1,80}$/.test(rg)) { S.tab = "rugaciuni"; S.skipRit = true; window.__nikaRug = rg; const u = new URL(location.href); u.searchParams.delete("rugaciune"); history.replaceState(null, "", u.pathname + u.search + u.hash); } } catch (e) { }
try { const jp = new URLSearchParams(location.search).get("joc"); if (jp) { S.wantGame = /^[a-z]{3,10}$/.test(jp) ? jp : true; const u = new URL(location.href); u.searchParams.delete("joc"); history.replaceState(null, "", u.pathname + u.search + u.hash); } } catch (e) { }
try {
  const sp = new URLSearchParams(location.search);
  const rr = sp.get("resursa") || sp.get("rid");
  if (rr && /^[A-Za-z0-9_-]{1,64}$/.test(rr)) { S.openRes = rr; }
  const zi = sp.get("zi"); const m = zi && zi.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) { const d = new Date(+m[1], +m[2] - 1, +m[3]); if (!isNaN(d)) S.day = d; }
  if (rr || zi) { const u = new URL(location.href); ["resursa", "rid", "tab", "zi"].forEach(k => u.searchParams.delete(k)); history.replaceState(null, "", u.pathname + u.search + u.hash); }
} catch (e) { }
// Intoarcere din Mineiu (Utrenia / Vecernia se deschid in aceeasi fereastra): salvam unde era omul si revenim exact acolo.
document.addEventListener("click", e => {
  const a = e.target.closest && e.target.closest("a[data-minei]"); if (!a) return;
  try { sessionStorage.setItem("nika-resume", JSON.stringify({ t: Date.now(), tab: S.tab, day: dayKey(S.day), sv: !!S.slujbeView, sm: S.slujbeMode || null, y: window.scrollY || 0 })); } catch (err) { }
}, true);
let _resumeY = 0;
try {
  const raw = sessionStorage.getItem("nika-resume");
  if (raw) {
    sessionStorage.removeItem("nika-resume"); const R = JSON.parse(raw);
    if (R && Date.now() - R.t < 6 * 3600 * 1000) {
      const m = String(R.day || "").match(/^(\d{4})-(\d{2})-(\d{2})$/); if (m) { const d = new Date(+m[1], +m[2] - 1, +m[3]); if (!isNaN(d)) S.day = d; }
      if (typeof R.tab === "string" && /^[a-z]{2,20}$/.test(R.tab)) S.tab = R.tab;
      if (R.sv) { S.slujbeView = true; S.slujbeMode = R.sm || "both"; if (S.tab === "home") S.homeOpen = "saints"; }
      _resumeY = +R.y || 0;
      if (_resumeY) [500, 1200, 2500].forEach(ms => setTimeout(() => { if (Math.abs(window.scrollY - _resumeY) > 4) window.scrollTo({ top: _resumeY }); }, ms));
    }
  }
} catch (e) { }
// Refacem ecranul în care erai și istoricul pentru Back (dacă aplicația n-a fost deschisă printr-un link)
try {
  const rawN = localStorage.getItem(NAV_KEY);
  if (rawN && !_NAV_DEEP && !_resumeY) {
    const N = JSON.parse(rawN);
    if (N && N.cur && Date.now() - N.t < 12 * 3600 * 1000) {
      const okTab = t => typeof t === "string" && /^[a-z]{2,20}$/.test(t) && !/^(messages|account|admin)$/.test(t);
      if (okTab(N.cur.tab)) {
        S.tab = N.cur.tab; if (N.cur.comSub) S.comSub = N.cur.comSub; S.homeOpen = N.cur.homeOpen || null; if (N.cur.filter) S.filter = N.cur.filter; if (N.cur.prSub) S.prSub = N.cur.prSub;
        if (N.cur.resurseOpenCat && typeof N.cur.resurseOpenCat === "string") S.resurseOpenCat = N.cur.resurseOpenCat;
        _nav.stack = (Array.isArray(N.stack) ? N.stack : []).filter(e => e && okTab(e.tab) || (e && e.tab === "home")).slice(-20);
        const ny = +N.cur.y || 0;
        if (ny) [500, 1200, 2500].forEach(ms => setTimeout(() => { if (Math.abs(window.scrollY - ny) > 4) window.scrollTo({ top: ny }); }, ms));
      }
    }
  }
} catch (e) { }
loadLiturgii().catch(() => { });
sb.auth.onAuthStateChange((event, session) => {
  if (event === "PASSWORD_RECOVERY") { S.screen = "recover"; S.authErr = ""; render(); return; }
  if (event === "TOKEN_REFRESHED" || event === "USER_UPDATED") { S.session = session; return; }
  setTimeout(() => onSession(session), 0);
});
// Tastatura: bara de scris urcă deasupra ei (și când aplicația nu se redimensionează singură), iar ultimul mesaj rămâne vizibil deasupra.
(function () {
  const vv = window.visualViewport; if (!vv) return;
  const root = document.documentElement, inThread = () => S.screen === "app" && S.tab === "messages" && S.peer;
  const toEnd = () => { if (inThread()) window.scrollTo(0, document.documentElement.scrollHeight); };
  const upd = () => {
    const kb = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
    const cur = parseInt(root.style.getPropertyValue("--kb"), 10) || 0;
    if (kb === cur) return;
    root.style.setProperty("--kb", kb + "px");
    setTimeout(toEnd, 40);
  };
  vv.addEventListener("resize", upd); vv.addEventListener("scroll", upd);
  document.addEventListener("focusin", e => { const t = e.target; if (t && typeof t.id === "string" && t.id.startsWith("dm-")) [120, 350, 700].forEach(ms => setTimeout(() => { upd(); toEnd(); }, ms)); });
})();
// Punte către shorts-nika.js (app.js stă într-o funcție, deci starea S nu e vizibilă de afară)
window.NikaApp = {
  screen: () => S.screen,
  // pentru comentariile de la shorturi: client Supabase + ajutoare de afișare
  api: () => ({ sb, uid: S.uid, canUse: !!S.uid && approved(), admin: isAdmin(), blocks: S.blocks, nameOf, avatar, rel, errText }),
  loggedIn: () => !!S.uid,
  // pentru bazar-nika.js
  tab: () => S.tab, rerender: () => render(), siteLink: () => siteLink(), openThread: id => openThread(id), toast: m => toast(m), rel: d => rel(d),
  // pentru apel-nika.js (apelurile): starea, clientul Supabase și ajutoarele
  call: () => ({ S, sb, toast, nameOf, notifyFn: NOTIFY_FN }),
  // alarmele zilnice (rugaciuni-alarme-nika.js): deschide direct o rugăciune
  openRug: id => { if (!/^[\w-]{1,80}$/.test(id || "")) return; window.__nikaRug = id; Object.assign(S, { tab: "rugaciuni", peer: null, embed: null }); render(); window.scrollTo({ top: 0 }); },
  goWall: () => { Object.assign(S, { tab: "community", comSub: "wall", filter: "all", homeOpen: null }); render(); window.scrollTo({ top: 0 }); }
};
})();
