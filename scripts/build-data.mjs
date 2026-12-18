// NIKA · pregateste zilnic lecturile si textele biblice pentru urmatoarele zile (inlocuieste worker-ul Cloudflare).
// Rulare: node scripts/build-data.mjs   (DAYS=120 implicit). Scrie in data/lecturi-zi/ si data/lectura/.
import fs from "node:fs";
import { lecFetch, agendaRefs } from "./lib-lectura.mjs";

const DAYS = parseInt(process.env.DAYS || "120", 10);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const slug = s => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "");
const read = f => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch (e) { return []; } };
fs.mkdirSync("data/lecturi-zi", { recursive: true }); fs.mkdirSync("data/lectura", { recursive: true });

const cal = { gc: Object.fromEntries(read("data/calendar.json").map(r => [r.day, r])), rc: Object.fromEntries(read("data/calendar_rc.json").map(r => [r.day, r])) };
const asArr = v => Array.isArray(v) ? v : (v ? [v] : []);
const refsOfRow = r => r ? [...asArr(r.apostol), ...asArr(r.evanghelie), ...asArr(r.lecturi)] : [];
const nonEmpty = o => o && (o.apostol || o.evanghelie || (o.lecturi || []).length);

let nFetched = 0, nFail = 0;
const now = new Date(); now.setUTCHours(12, 0, 0, 0);
for (let i = -1; i <= DAYS; i++) {
  const dt = new Date(now.getTime() + i * 864e5);
  const y = dt.getUTCFullYear(), m = dt.getUTCMonth() + 1, d = dt.getUTCDate();
  const day = `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  for (const rit of ["gc", "rc"]) {
    const f = `data/lecturi-zi/${rit}-${y}-${m}-${d}.json`;
    let ag = null;
    if (fs.existsSync(f)) ag = read(f);
    if (!nonEmpty(ag)) {
      try { ag = await agendaRefs(rit, y, m, d); } catch (e) { ag = null; }
      await sleep(400);
      if (nonEmpty(ag)) fs.writeFileSync(f, JSON.stringify(ag));
    }
    const refs = new Set([...refsOfRow(cal[rit][day]), ...(ag ? [ag.apostol, ag.evanghelie, ...(ag.lecturi || [])] : [])].filter(Boolean));
    for (const ref of refs) {
      const lf = `data/lectura/${slug(ref)}.json`;
      if (fs.existsSync(lf)) continue;
      try {
        const t = await lecFetch(ref);
        if (t && t.text) { fs.writeFileSync(lf, JSON.stringify(t)); nFetched++; } else nFail++;
      } catch (e) { nFail++; }
      await sleep(500);
    }
  }
}
console.log(`Gata: ${nFetched} texte noi, ${nFail} fara text.`);
