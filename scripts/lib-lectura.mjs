// Generat din worker-ul vechi: aceleasi reguli de citire a textelor biblice si a agendei liturgice, acum rulate in GitHub Actions.
// LEC-BEGIN
const LEC_USFM = {
  // Noul Testament
  Mt: "MAT", Mc: "MRK", Lc: "LUK", In: "JHN",
  FA: "ACT", Fp: "ACT", Fap: "ACT",   // Faptele Apostolilor - mai multe abrevieri
  Rom: "ROM", "1Cor": "1CO", "2Cor": "2CO", Gal: "GAL", Ef: "EPH", Fil: "PHP",
  Col: "COL", "1Tes": "1TH", "2Tes": "2TH", "1Tim": "1TI", "2Tim": "2TI",
  Tit: "TIT", Flm: "PHM", Evr: "HEB", Iac: "JAS",
  "1Pt": "1PE", "2Pt": "2PE", "1In": "1JN", "2In": "2JN", "3In": "3JN",
  Iuda: "JUD", Ap: "REV", Apoc: "REV",
  // Vechiul Testament - Pentateuh
  Gen: "GEN", Fac: "GEN",             // Geneza / Facerea
  Ex: "EXO", Ieș: "EXO", Ies: "EXO", // Exodul / Ieșirea
  Lev: "LEV", Num: "NUM",
  Dt: "DEU", Deut: "DEU",             // Deuteronomul
  // Cărți istorice
  Ios: "JOS", Jos: "JOS",             // Iosua / Iosue
  Jud: "JDG", Jd: "JDG",             // Judecători
  Rut: "RUT",
  "1Sam": "1SA", "2Sam": "2SA",
  "1Rg": "1KI", "2Rg": "2KI",         // Regi (în BRC = 1-2 Regi = 1-2 Împărați)
  "1Par": "1CH", "2Par": "2CH",        // Paralipomene (Cronici) - apar în RC
  Ezr: "EZR",                          // Ezra - apare ocazional în RC
  Neh: "NEH",                          // Neemia - apare în RC săpt. de rând
  Tob: "TOB", Iudit: "JDT",           // Tobit, Iudit - RC
  Est: "EST",
  "1Mac": "1MA", "2Mac": "2MA",
  // Cărți poetice și sapienţiale
  Iob: "JOB",
  Ps: "PSA",                           // Psalmi - RC psalmul responsorial (nu face fetch de text)
  Prov: "PRO", Ecl: "ECC", Ct: "SNG",
  "Înț": "WIS", Sir: "SIR",
  // Profeți mari
  Is: "ISA", Ier: "JER", "Plâng": "LAM", Bar: "BAR", Ez: "EZK", Dan: "DAN",
  // Profeți mici
  Os: "HOS", Il: "JOL", Am: "AMO", Abd: "OBA", Iona: "JON",
  Mih: "MIC", Na: "NAM", Hab: "HAB", Sof: "ZEP", Ag: "HAG", Zah: "ZEC", Mal: "MAL"
};
const LEC_ONE = ["Iuda", "Flm", "2In", "3In", "Abd"];   // cărți cu un singur capitol
const LEC_VERS = [["VBRC2020", 1467], ["NTR", 126]];    // Biblia Romano-Catolică 2020, apoi Noua Traducere Românească
// „Fil 1,1-7”, „Mt 5,43-6,4”, „Lc 6,17.20-26”, „Mc 3,6b-12” -> { book, ranges: [{c1,v1,c2,v2}] }
// Scoate trimiterile încrucișate (Dan 2,28 Is 19,2 …) lipite la sfârșitul versetului de sursa textului
function stripXref(t) {
  t = String(t || "").replace(/[   ​⁠﻿]/g, " ");
  var B = "(?:[1-3]\\s?)?[A-ZĂÎÂȘȚ][a-zăîâșț]{1,4}\\.?\\s?\\d{1,3}\\s?,\\s?\\d{1,3}(?:\\s?[.\\-–;,]\\s?-?\\d{1,3})*",
    N = "[-–.;,]\\s?\\d{1,3}(?:[.\\-–]\\d{1,3})*",
    RUN = "(?:" + B + ")(?:\\s*(?:" + B + "|" + N + "))+";
    t = t.replace(new RegExp("\\s*#\\s?(?:[1-3]?[A-Za-zĂÎÂȘȚăîâșț]{0,5}\\.?\\s?)?\\d{1,3}\\s?,\\s?\\d{1,3}(?:\\s?[.\\-–;,]\\s?\\d{1,3})*(?:\\s*(?:" + B + "|" + N + "))*", "g"), " ").replace(/#/g, "");   // marcajele „#Dan 2,28 #Is 19,2 …” ale sursei: se șterge DOAR marcajul și trimiterile lipite de el, nu restul versetului
  var s = t.replace(new RegExp("(?<=[.!?\"”»)]|^)\\s*" + RUN + "(?=\\s|$)", "g"), " ");                 // șiruri de cel puțin două trimiteri, oriunde după o propoziție
  s = s.replace(new RegExp("(?<=[.!?\"”»)])\\s+(?:" + B + ")(?:\\s*(?:" + N + "))*\\s*$"), "");        // o singură trimitere la sfârșit
  s = s.replace(/\s{2,}/g, " ").trim();
  return s.length >= 3 ? s : t.trim();
}
function lecParse(ref) {
  const m = String(ref || "").replace(/\(\d+\)/g, "").replace(/\s*\([\s\S]*$/, "").trim().match(/^(\d?[A-Za-zĂÎÂȘȚăîâșț]+)\s*(.*)$/);
  if (!m || !LEC_USFM[m[1]]) return null;
  const book = m[1]; let cur = LEC_ONE.includes(book) ? 1 : 0; const ranges = [];
  const body = m[2].replace(/\s+\.?\s*[A-Za-zĂÎÂȘȚăîâșț]{2,}[\s\S]*$/, "").replace(/(\d)[a-z]+\b/gi, "$1").replace(/\s+/g, "").replace(/–|—/g, "-");
  for (const part of body.split(";")) {
    let rest = part; const h = part.match(/^(\d+),(.*)$/);
    if (h && !/^\d+-\d+,\d+$/.test(part)) { cur = +h[1]; rest = h[2]; }
    for (const seg of rest.split(".")) {
      if (!seg) continue;
      let x;
      if ((x = seg.match(/^(\d+),(\d+)(?:-(\d+))?$/))) { cur = +x[1]; ranges.push({ c1: cur, v1: +x[2], c2: cur, v2: +(x[3] || x[2]) }); }
      else if ((x = seg.match(/^(\d+)-(\d+),(\d+)$/))) { if (!cur) return null; ranges.push({ c1: cur, v1: +x[1], c2: +x[2], v2: +x[3] }); cur = +x[2]; }
      else if ((x = seg.match(/^(\d+)-(\d+)$/))) { if (!cur) return null; ranges.push({ c1: cur, v1: +x[1], c2: cur, v2: +x[2] }); }
      else if ((x = seg.match(/^(\d+)$/))) { if (!cur) return null; ranges.push({ c1: cur, v1: +x[1], c2: cur, v2: +x[1] }); }
      else if (!/\d/.test(seg)) continue;   // segment doar din litere (părți de verset, ex. „p-r”): se ignoră, nu strică restul lecturii
      else return null;
    }
  }
  return ranges.length ? { book, ranges } : null;
}
// Din HTML-ul capitolului de pe Bible.com (JSON-ul din __NEXT_DATA__) scoate versetele: { "1": "text", ... }
function lecChapterVerses(html) {
  let content = "";
  const nd = html.match(/<script[^>]+id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if (nd) {
    try {
      const walk = o => { if (content || o == null) return; if (typeof o === "string") { if (o.includes("data-usfm") && o.length > content.length) content = o; return; } if (typeof o === "object") for (const k in o) walk(o[k]); };
      const j = JSON.parse(nd[1]); const ci = j && j.props && j.props.pageProps && j.props.pageProps.chapterInfo;
      if (ci && typeof ci.content === "string") content = ci.content; else walk(j);
    } catch (e) { }
  }
  if (!content && html.includes("data-usfm")) content = html;
  if (!content) return {};
  const SKIP_N = /^(?:note|label|heading|s\d?|r|d|ms\d?|mr|sr|sp|x|fr|ft|fq|footnote)$/;
  const isSkip = cls => cls.split(/\s+/).some(t => t && SKIP_N.test(t.replace(/^ChapterContent_/, "").replace(/__[\w-]+$/, "")));
  const VOID = /^(?:br|img|hr|input|meta|link)$/i;
  const out = {}, stack = [];
  for (const tok of content.split(/(<[^>]+>)/)) {
    if (!tok) continue;
    if (tok[0] === "<") {
      const cl = tok.match(/^<\/\s*([a-zA-Z0-9]+)/);
      if (cl) { stack.pop(); continue; }
      const op = tok.match(/^<\s*([a-zA-Z0-9]+)([^>]*)>/); if (!op || VOID.test(op[1]) || /\/\s*>$/.test(tok)) continue;
      const cls = (op[2].match(/class="([^"]*)"/) || [])[1] || "", us = (op[2].match(/data-usfm="([^"]*)"/) || [])[1] || "";
      const ids = us && /^[A-Z0-9]{3}\.\d+\.\d+/.test(us) ? us.split("+").map(v => v.split(".")[2]).filter(Boolean) : null;
      stack.push({ skip: isSkip(cls), v: ids });
      if (ids) for (const id of ids) if (out[id] && !/\s$/.test(out[id])) out[id] += " ";
      continue;
    }
    if (stack.some(e => e.skip)) continue;
    let ids = null; for (let i = stack.length - 1; i >= 0; i--) if (stack[i].v) { ids = stack[i].v; break; }
    if (!ids) continue;
    const t = mineiDecodeEnt(tok).replace(/[\s ]+/g, " ");
    for (const id of ids) out[id] = (out[id] || "") + t;
  }
  for (const k in out) { out[k] = out[k].replace(/\s+/g, " ").trim(); if (!out[k]) delete out[k]; }
  return out;
}
// Mapare carte -> număr cartă getbible.net (folosit ca fallback)
// Slug-uri pentru bibliacatolica.ro: carte -> slug URL
const LEC_BC_SLUG = {
  MAT: "evanghelia-dupa-matei", MRK: "evanghelia-dupa-marcu", LUK: "evanghelia-dupa-luca", JHN: "evanghelia-dupa-ioan",
  ACT: "faptele-apostolilor", ROM: "romani", "1CO": "1-corinteni", "2CO": "2-corinteni", GAL: "galateni",
  EPH: "efeseni", PHP: "filipeni", COL: "coloseni", "1TH": "1-tesaloniceni", "2TH": "2-tesaloniceni",
  "1TI": "1-timotei", "2TI": "2-timotei", TIT: "tit", PHM: "filimon", HEB: "evrei",
  JAS: "iacov", "1PE": "1-petru", "2PE": "2-petru", "1JN": "1-ioan", "2JN": "2-ioan", "3JN": "3-ioan",
  JUD: "iuda", REV: "apocalipsa",
  GEN: "facerea", EXO: "iesirea", LEV: "leviticul", NUM: "numerii", DEU: "deuteronomul",
  JOS: "iosua", JDG: "judecatori", RUT: "rut", "1SA": "1-samuel", "2SA": "2-samuel",
  "1KI": "1-regi", "2KI": "2-regi",
  "1CH": "1-paralipomene", "2CH": "2-paralipomene",   // Paralipomene (Cronici) - RC
  EZR: "ezra", NEH: "neemia",                           // Ezra, Neemia - RC
  TOB: "tobit", JDT: "iudit", EST: "estera",            // cărți deuterocanonice
  "1MA": "1-macabei", "2MA": "2-macabei", JOB: "iov", PRO: "proverbe", ECC: "eclesiastul",
  SNG: "cantarea-cantarilor", WIS: "intelepciunea-lui-solomon", SIR: "sirach",
  ISA: "isaia", JER: "ieremia", LAM: "plangerile-lui-ieremia", BAR: "baruh",
  EZK: "ezechiel", DAN: "daniel", HOS: "osea", JOL: "ioel", AMO: "amos",
  OBA: "obadia", JON: "iona", MIC: "mica", NAM: "naum", HAB: "habacuc",
  ZEP: "sofonie", HAG: "hagai", ZEC: "zaharia", MAL: "maleahi"
};

// Parsează HTML-ul unui capitol de pe bibliacatolica.ro și întoarce { "1": "text verset", ... }
function lecBcChapterVerses(html) {
  const out = {};
  const noScript = html.replace(/<script[\s\S]*?<\/script>/gi, "").replace(/<style[\s\S]*?<\/style>/gi, "");

  // Pattern A: <span id="v-N" ...> sau <a name="vN"> urmate de text
  // bibliacatolica.ro folosește id="v1", "v2" etc. pe elementele de verset
  const pA = /<[^>]+\bid="v(\d+)"[^>]*>([\s\S]*?)(?=<[^>]+\bid="v\d+"|<\/(?:article|section|div class="entry))/gi;
  let m;
  while ((m = pA.exec(noScript)) !== null) {
    const v = m[1], t = m[2].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    if (t.length > 2) out[v] = t;
  }
  if (Object.keys(out).length > 1) return out;

  // Pattern B: <sup class="versenum">N</sup> text (WordPress Bible plugin standard)
  const pB = /<sup[^>]*class="[^"]*versenum[^"]*"[^>]*>\s*(\d+)\s*<\/sup>([\s\S]*?)(?=<sup[^>]*class="[^"]*versenum|<\/(?:p|div|span)[^>]*>[\s\r\n]*<(?:p|div|h[1-6]))/gi;
  while ((m = pB.exec(noScript)) !== null) {
    const v = m[1], t = m[2].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    if (t.length > 2 && !out[v]) out[v] = t;
  }
  if (Object.keys(out).length > 1) return out;

  // Pattern C: text simplu cu numerele versetelor (fallback universal)
  // Extrage tot textul din <article> sau <div class="entry-content">
  const bodyM = noScript.match(/<(?:article|div[^>]+class="[^"]*(?:entry-content|post-content|chapter-content)[^"]*")[^>]*>([\s\S]*?)<\/(?:article|div)>/i);
  const clean = (bodyM ? bodyM[1] : noScript).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  // Versetele: număr la început de propoziție urmat de literă mare și text
  const pC = /(?:^|\s)(\d{1,3})\s+([AĂÂBCDEFGHIÎJKLMNOPQRSȘTȚUVWXYZ][^\d]{8,300}?)(?=\s+\d{1,3}\s+[AĂÂBCDEFGHIÎJKLMNOPQRSȘTȚUVWXYZ]|$)/g;
  while ((m = pC.exec(clean)) !== null) {
    const v = m[1], t = m[2].trim().replace(/\s+/g, " ");
    if (!out[v] && t.length > 8) out[v] = t;
  }
  return out;
}

async function lecFetchBc(pr, usfm) {
  // Fallback 1: bibliacatolica.ro (Biblia Romano-Catolică în română)
  const slug = LEC_BC_SLUG[usfm]; if (!slug) return null;
  const UA = "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Mobile Safari/537.36";
  const chapters = {}; let ok = true;
  for (const c of [...new Set(pr.ranges.flatMap(r => { const a = []; for (let k = r.c1; k <= r.c2 && a.length < 4; k++) a.push(k); return a; }))]) {
    try {
      const up = await fetch(`https://www.bibliacatolica.ro/biblia-romano-catolica/${slug}/${c}/`, { headers: { "user-agent": UA, "accept-language": "ro,en;q=0.8" }, cf: { cacheTtl: 86400, cacheEverything: true } });
      chapters[c] = up.ok ? lecBcChapterVerses(await up.text()) : {};
    } catch (e) { chapters[c] = {}; }
  }
  const verses = [];
  for (const r of pr.ranges) {
    const seg = [];
    for (let c = r.c1; c <= r.c2; c++) {
      const vs = chapters[c] || {}; const a = c === r.c1 ? r.v1 : 1, b = c === r.c2 ? r.v2 : 200;
      for (let v = a; v <= b; v++) if (vs[v] || vs[String(v)]) seg.push({ c, v, t: vs[v] || vs[String(v)] });
    }
    if (!seg.length) { ok = false; break; }
    verses.push(...seg);
  }
  if (ok && verses.length) return { text: verses.map(x => x.t).join(" ").slice(0, 40000), verses: verses.slice(0, 250), versiune: "VBRC2020" };
  return null;
}

async function lecFetch(ref) {
  const pr = lecParse(ref); if (!pr) return null;
  const usfm = LEC_USFM[pr.book];
  for (const [abbr, id] of LEC_VERS) {
    const chapters = {}; let ok = true;
    for (const c of [...new Set(pr.ranges.flatMap(r => { const a = []; for (let k = r.c1; k <= r.c2 && a.length < 4; k++) a.push(k); return a; }))]) {
      try {
        const up = await fetch(`https://www.bible.com/bible/${id}/${usfm}.${c}.${abbr}`, { headers: { "user-agent": "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Mobile Safari/537.36", "accept-language": "ro,en;q=0.8" }, cf: { cacheTtl: 604800, cacheEverything: true } });
        chapters[c] = up.ok ? lecChapterVerses(await up.text()) : {};
      } catch (e) { chapters[c] = {}; }
    }
    const verses = [];
    for (const r of pr.ranges) {
      const seg = [];
      for (let c = r.c1; c <= r.c2; c++) {
        const vs = chapters[c] || {}; const a = c === r.c1 ? r.v1 : 1, b = c === r.c2 ? r.v2 : 200;
        for (let v = a; v <= b; v++) if (vs[v]) seg.push({ c, v, t: vs[v] });
      }
      if (!seg.length) { ok = false; break; }
      verses.push(...seg);
    }
    if (ok && verses.length) return { text: verses.map(x => x.t).join(" ").slice(0, 40000), verses: verses.slice(0, 250), versiune: abbr };
  }
  // Fallback 1: bibliacatolica.ro când bible.com nu răspunde
  try { const fb = await lecFetchBc(pr, usfm); if (fb) return fb; } catch (e) { }
  return null;
}

export { lecParse, lecFetch };

export async function agendaRefs(rit, y, mo, dd) {
      const pad2 = n => String(n).padStart(2, "0");
      const agUrl = `https://mobile.catholica.ro/${rit === "rc" ? "arc" : "agc"}${y}/zile/lectura${pad2(mo)}${pad2(dd)}.html`;
      let result = null;
      try {
        const up = await fetch(agUrl, { headers: { "user-agent": "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Mobile Safari/537.36", "accept-language": "ro,en;q=0.8" }, cf: { cacheTtl: 3600, cacheEverything: true } });
        if (up.ok) {
          const html = await up.text();
          // Pattern pentru referinte biblice romanesti: "Fil 1,1-7", "Mt 5,43-6,4", "1Cor 13,4-13", etc.
          const REF_PAT = /\b(\d?(?:Mt|Mc|Lc|In|FA|Fap|Rom|1Cor|2Cor|Gal|Ef|Fil|Col|1Tes|2Tes|1Tim|2Tim|Tit|Flm|Evr|Iac|1Pt|2Pt|1In|2In|3In|Iuda|Ap|Apoc|Gen|Ex|Lev|Num|Dt|Ios|Jud|Rut|1Sam|2Sam|1Rg|2Rg|1Par|2Par|Ezr|Neh|Tob|Iudit|Est|1Mac|2Mac|Iob|Prov|Ecl|Ct|Sir|Is|Ier|Bar|Ez|Dan|Os|Am|Abd|Iona|Mih|Na|Hab|Sof|Ag|Zah|Mal|Ps|Fac|Ie[sș]|Deut|Jos|Jd|Înț|In[tț]|Plâng|Plang)\s+\d+[,\s][\d,;\-–.\sa-z()]+(?=\s|<|$))/g;
          // Strategia: cauta sectiunile marcate cu "Apostolul" / "Evanghelia" (GC) sau "Lectura" (RC)
          const stripped = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
          if (rit === "gc") {
            // Greco-catolic: cauta "Apostolul" si "Evanghelia" in text
            const apM = stripped.match(/Apostolul[^.]*?:\s*([A-Z1-9][^\n<]{3,50})/i)
              || stripped.match(/Apostolul\s+((?:\d?[A-Z][a-zăîâșț]+)\s+\d+[,\d\s\-–;.]+)/i);
            const evM = stripped.match(/Evanghelia[^.]*?:\s*([A-Z1-9][^\n<]{3,50})/i)
              || stripped.match(/Evanghelia\s+((?:Mt|Mc|Lc|In)\s+\d+[,\d\s\-–;.]+)/i);
            // Fallback: toate referintele din pagina - prima e Apostolul, ultima e Evanghelia
            const allRefs = [...stripped.matchAll(/\b((?:\d?(?:Mt|Mc|Lc|In|FA|Fap|Rom|1Cor|2Cor|Gal|Ef|Fil|Col|1Tes|2Tes|1Tim|2Tim|Tit|Flm|Evr|Iac|1Pt|2Pt|1In|2In|3In|Iuda|Ap|Apoc|Gen|Ex|Lev|Dt|Ios|Jud|Rut|1Sam|2Sam|1Rg|2Rg|1Par|2Par|Ezr|Neh|Tob|Iudit|Est|Iob|Prov|Ecl|Ct|Sir|Is|Ier|Bar|Ez|Dan|Os|Am|Abd|Iona|Mih|Na|Hab|Sof|Ag|Zah|Mal|Ps))\s+\d+[,\d\s\-–;.a-z()]{2,30})/g)].map(x => x[1].trim().replace(/\s+$/, "").replace(/[,.]$/, ""));
            const gospelBooks = new Set(["Mt","Mc","Lc","In"]);
            const gospelRefs = allRefs.filter(r => gospelBooks.has(r.split(/\s/)[0]));
            const apostolRefs = allRefs.filter(r => !gospelBooks.has(r.split(/\s/)[0]) && r.split(/\s/)[0] !== "Ps");
            if (apostolRefs.length || gospelRefs.length) {
              result = {
                apostol: apostolRefs.length ? apostolRefs[0] : (apM ? apM[1].trim() : null),
                evanghelie: gospelRefs.length ? gospelRefs[gospelRefs.length-1] : (evM ? evM[1].trim() : null)
              };
            }
          } else {
            // Romano-catolic: cauta "Lectura I", "Lectura a II-a", "Evanghelia", "Ps"
            const allRefs = [...stripped.matchAll(/\b((?:\d?(?:Mt|Mc|Lc|In|FA|Fap|Rom|1Cor|2Cor|Gal|Ef|Fil|Col|1Tes|2Tes|1Tim|2Tim|Tit|Flm|Evr|Iac|1Pt|2Pt|1In|2In|3In|Iuda|Ap|Apoc|Gen|Ex|Lev|Dt|Ios|Jud|Rut|1Sam|2Sam|1Rg|2Rg|1Par|2Par|Ezr|Neh|Tob|Iudit|Est|Iob|Prov|Ecl|Ct|Sir|Is|Ier|Bar|Ez|Dan|Os|Am|Abd|Iona|Mih|Na|Hab|Sof|Ag|Zah|Mal|Ps))\s+\d+[,\d\s\-–;.a-z()]{2,30})/g)].map(x => x[1].trim().replace(/[,.]$/, ""));
            if (allRefs.length) result = { lecturi: allRefs };
          }
        }
      } catch (e) { }

  return result;
}
