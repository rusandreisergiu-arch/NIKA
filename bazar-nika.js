/* =========================================================
   BAZAR NIKA: oamenii dau gratis sau schimbă lucruri, fără bani.
   - Tab în meniul de jos; lista se desenează în pagină (html()), anunțul și formularul sunt ecrane peste aplicație.
   - Pozele (maximum 3) se micșorează pe telefonul omului (JPEG, ~800 px, ~70 KB) și se pun în bucketul public „bazar”.
   - Contact: mesaj privat în NIKA. Distribuire: /s/bazar/<id> (previzualizare cu poză și titlu), apoi ?bazar=<id> deschide anunțul.
   - Anunțul expiră după 30 de zile; „Dat” îl șterge cu tot cu poze. Curățenia o face aplicația (autorul pentru ale lui, administratorul pentru toate).
   ========================================================= */
(function () {
  "use strict";
  const CATS = [["haine", "Haine"], ["copii", "Copii"], ["carti", "Cărți"], ["casa", "Casă"], ["electrice", "Electrice"], ["altele", "Altele"]];
  const CONDS = [["nou", "Nou"], ["bun", "Foarte bun"], ["folosit", "Folosit"]];
  const MAXP = 3, SIDE = 800, QUAL = 0.72, LIFE_DAYS = 30;
  const BUCKET = "bazar";
  const EXT = {};
  const extOk = (k, l) => !!EXT[k] && EXT[k].re.test(l || "") && String(l).length <= 300;
  const VINTED_DAYS = 730;
  const IMGOK = /^https:\/\/([a-z0-9-]+\.)*(vinted\.(net|com|ro)|olxcdn\.com|olx\.ro|fbcdn\.net|facebook\.com)\//i;
  const isUrl = p => /^https?:\/\//i.test(String(p || ""));
  const UUID = /^[0-9a-f-]{36}$/;
  const st = { rows: [], loaded: false, loading: false, err: "", missing: false, kind: "", cat: "", view: null, form: null, busy: false, just: null, q: "" };
  let ov = null;

  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const A = () => { try { return window.NikaApp && window.NikaApp.api ? window.NikaApp.api() : null; } catch (e) { return null; } };
  const NA = () => window.NikaApp || {};
  const catName = k => (CATS.find(c => c[0] === k) || [0, "Altele"])[1];
  const condName = k => (CONDS.find(c => c[0] === k) || [0, ""])[1];
  const hasPrice = k => k === "vand" || !!EXT[k];
  const kindName = k => k === "schimb" ? "Schimb" : k === "vand" ? "Vând" : EXT[k] ? EXT[k].label : "Gratis";
  const bcls = k => k === "schimb" ? "sw" : k === "vand" ? "vd" : EXT[k] ? EXT[k].cls : "fr";
  const money = p => { const n = Number(p); return isFinite(n) ? n.toLocaleString("ro-RO", { minimumFractionDigits: 0, maximumFractionDigits: 2 }) + " lei" : ""; };
  const kindOf = id => { const r = st.rows.find(x => x.id === id); return r ? r.kind : ""; };
  const toastMsg = t => { try { const n = NA(); if (n.toast) return n.toast(t); } catch (e) { } const d = document.createElement("div"); d.className = "bz-toast"; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 3200); };
  const relT = iso => { try { const n = NA(); if (n.rel) return n.rel(iso); } catch (e) { } return ""; };
  const pubUrl = path => { if (isUrl(path)) return path; const a = A(); try { return a.sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl; } catch (e) { return ""; } };
  const baseUrl = () => { try { const n = NA(); if (n.siteLink) { const b = n.siteLink(); if (b) return b; } } catch (e) { } return /^https?:$/.test(location.protocol) && !/^(localhost|127\.)/.test(location.hostname) ? location.origin + "/" : ""; };
  const rerender = () => { try { const n = NA(); if (n.tab && n.tab() === "bazar" && n.rerender) n.rerender(); } catch (e) { } };

  const IC = {
    share: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>',
    plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    chat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12a8 8 0 01-11.6 7.1L3 21l1.9-6.2A8 8 0 1121 12z"/></svg>',
    ext: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5"/></svg>',
    search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>'
  };

  /* ---------- date ---------- */
  async function load(force) {
    const a = A(); if (!a || !a.canUse || !a.sb) return;
    if (st.loading || (st.loaded && !force)) return;
    st.loading = true;
    try {
      const { data, error } = await a.sb.from("bazar").select("*").gt("expires_at", new Date().toISOString()).order("created_at", { ascending: false }).limit(150);
      if (error) throw error;
      st.rows = data || []; st.err = ""; st.missing = false; st.loaded = true;
    } catch (e) {
      const m = String((e && e.message) || e || "");
      st.missing = /bazar|schema cache|does not exist/i.test(m);
      st.err = st.missing ? "" : (a.errText ? a.errText(e, "Anunțurile nu s-au putut încărca.") : "Anunțurile nu s-au putut încărca.");
      st.loaded = true;
    }
    st.loading = false; rerender(); cleanup();
  }
  // Curățenie: anunțurile expirate se șterg cu tot cu poze (autorul pe ale lui, administratorul pe toate).
  let cleaned = false;
  async function cleanup() {
    if (cleaned) return; cleaned = true;
    const a = A(); if (!a || !a.sb) return;
    try {
      let q = a.sb.from("bazar").select("id,photos").lt("expires_at", new Date().toISOString()).limit(40);
      if (!a.admin) q = q.eq("author", a.uid);
      const { data } = await q; if (!data || !data.length) return;
      const paths = data.flatMap(r => r.photos || []).filter(p => !isUrl(p));
      if (paths.length) await a.sb.storage.from(BUCKET).remove(paths);
      await a.sb.from("bazar").delete().in("id", data.map(r => r.id));
    } catch (e) { }
  }

  /* ---------- lista (în pagină) ---------- */
  function card(r) {
    const mine = A() && r.author === A().uid;
    const img = r.photos && r.photos[0] ? `<img src="${esc(pubUrl(r.photos[0]))}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">` : "";
    return `<button type="button" class="bz-card" data-bz-open="${esc(r.id)}" data-bz-t="${esc((r.title + " " + (r.city || "") + " " + catName(r.category) + " " + (r.wanted || "")).toLowerCase())}" data-bz-k="${esc(r.kind)}" data-bz-c="${esc(r.category)}">
      <span class="bz-pic">${img}<span class="bz-badge ${bcls(r.kind)}">${kindName(r.kind)}</span>${mine ? '<span class="bz-mine">Al tău</span>' : ""}</span>
      <span class="bz-ct"><b>${esc(r.title)}</b>${hasPrice(r.kind) && r.price != null ? `<span class="bz-price">${esc(money(r.price))}</span>` : ""}<small>${esc(r.city || "")}${r.city ? " · " : ""}${esc(relT(r.created_at))}</small></span></button>`;
  }
  // Căutare pe aceleași cuvinte/categorii și pe celelalte site-uri (se deschid în browser; NIKA nu poate citi anunțurile lor).
  const CATTERM = { haine: "haine", copii: "jucării copii", carti: "cărți", casa: "casă", electrice: "electrocasnice", altele: "" };
  const SEARCH = [];
  const termNow = () => (st.q || "").trim() || (st.cat ? (CATTERM[st.cat] || "") : "");
  function extSearch() {
    return ""; const t = termNow(); if (!t) return "";
    return `<div class="bz-xs"><span class="muted small">Caută „${esc(t)}” și pe:</span><div class="bz-xl">${SEARCH.map(([l, f]) => `<a class="bz-shop" href="${esc(f(t))}" target="_blank" rel="noopener noreferrer">${IC.ext}<span>${esc(l)}</span></a>`).join("")}</div></div>`;
  }
  function shops() {
    return "";
    const l = Object.values(EXT).filter(e => e.shop).map(e => `<a class="bz-shop" href="${esc(e.shop)}" target="_blank" rel="noopener noreferrer">${IC.ext}<span>Pe ${esc(e.label)}</span></a>`).join("");
    const f = Object.values(EXT).filter(e => e.find).map(e => `<a class="bz-shop" href="${esc(e.find)}" target="_blank" rel="noopener noreferrer">${IC.ext}<span>${esc(e.label)} Timișoara</span></a>`).join("");
    return (l ? `<div class="bz-shops">${l}</div>` : "") + (f ? `<div class="bz-shops">${f}</div>` : "");
  }
  function html() {
    setTimeout(() => { load(); }, 0);
    const chips = [["", "Toate"], ["gratis", "Gratis"], ["schimb", "Schimb"], ["vand", "Vând"]].map(([k, l]) => `<button type="button" class="bz-chip" data-bz-kind="${k}" aria-pressed="${st.kind === k}">${l}</button>`).join("")
      + CATS.map(([k, l]) => `<button type="button" class="bz-chip" data-bz-cat="${k}" aria-pressed="${st.cat === k}">${l}</button>`).join("");
    let body;
    if (st.missing) body = `<div class="note">Bazarul nu merge încă: administratorul trebuie să ruleze o dată fișierul <b>supabase/bazar.sql</b> în Supabase.</div>`;
    else if (!st.loaded) body = `<p class="bz-empty">Se încarcă…</p>`;
    else if (st.err) body = `<div class="err">${esc(st.err)}</div>`;
    else {
      const rows = st.rows.filter(r => (!st.kind || r.kind === st.kind) && (!st.cat || r.category === st.cat));
      body = rows.length ? `<div class="bz-grid" id="bz-grid">${rows.map(card).join("")}</div><p class="bz-empty" id="bz-none" hidden>Nimic găsit. Încearcă alt cuvânt.</p>`
        : `<p class="bz-empty">Nu e niciun anunț${st.kind || st.cat ? " la filtrele alese" : " încă"}. Fii primul care dă sau schimbă ceva.</p>`;
    }
    return `<section class="bz" aria-label="Bazar">
      <div class="bz-head"><div><h2>Bazar</h2><p class="muted small">Dăm, schimbăm și vindem lucruri.</p></div>
        <button type="button" class="bz-ibtn" data-bz-shareall aria-label="Distribuie Bazarul" title="Distribuie Bazarul">${IC.share}</button></div>
      ${shops()}
      <div class="bz-search">${IC.search}<input type="search" id="bz-q" data-keep placeholder="Caută în Bazar" autocomplete="off" aria-label="Caută în Bazar"></div>
      <div class="bz-chips" role="group" aria-label="Filtre">${chips}</div>
      <div id="bz-xs-wrap">${extSearch()}</div>
      ${body}
      <button type="button" class="bz-fab" data-bz-new>${IC.plus}<span>Adaugă anunț</span></button></section>`;
  }

  /* ---------- ecranele peste aplicație ---------- */
  function ensure() {
    if (ov) return ov;
    ov = document.createElement("div"); ov.id = "bz-ov"; ov.hidden = true; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true");
    document.body.appendChild(ov); return ov;
  }
  function show(inner, label) { ensure(); ov.setAttribute("aria-label", label || "Bazar"); ov.innerHTML = inner; ov.hidden = false; document.documentElement.classList.add("bz-lock"); ov.scrollTop = 0; }
  function hide() { if (!ov) return; ov.hidden = true; ov.innerHTML = ""; st.view = null; st.form = null; document.documentElement.classList.remove("bz-lock"); }
  const isOpen = () => !!(ov && !ov.hidden);

  function detail(id) {
    const r = st.rows.find(x => x.id === id); const a = A();
    if (!r) { hide(); return; }
    st.view = id; const mine = a && r.author === a.uid;
    const ph = r.photos || [];
    const gal = ph.length ? `<div class="bz-gal" id="bz-gal" tabindex="0" aria-label="Pozele anunțului">${ph.map((p, i) => `<img src="${esc(pubUrl(p))}" alt="${esc(r.title)} (poza ${i + 1})" ${i ? 'loading="lazy"' : ""} decoding="async" referrerpolicy="no-referrer">`).join("")}</div>${ph.length > 1 ? `<span class="bz-cnt" id="bz-cnt">1 / ${ph.length}</span>` : ""}` : `<div class="bz-gal none">Fără poză</div>`;
    const seller = a && a.nameOf ? a.nameOf(r.author) : "Membru";
    const vok = extOk(r.kind, r.link);
    const lead = vok ? `<a class="btn primary bz-wide" href="${esc(r.link)}" target="_blank" rel="noopener noreferrer">${IC.ext}<span>Vezi pe ${esc(EXT[r.kind].label)}</span></a>` : (mine ? "" : `<button type="button" class="btn primary bz-wide" data-bz-contact="${esc(id)}">${IC.chat}<span>Scrie vânzătorului</span></button>`);
    const days = Math.max(0, Math.ceil((new Date(r.expires_at) - Date.now()) / 864e5));
    const just = st.just === id ? `<div class="bz-just" role="status"><b>Anunțul a fost publicat.</b> Trimite-l și altora ca să-l vadă mai mulți.<button type="button" class="btn primary" data-bz-share="${esc(id)}">Distribuie anunțul</button></div>` : "";
    show(`<div class="bz-bar"><button type="button" class="bz-ibtn" data-bz-back aria-label="Înapoi">${IC.back}</button><b>Anunț</b><span></span></div>
      <div class="bz-body">${just}<div class="bz-galw">${gal}</div>
      <div class="bz-meta"><span class="bz-badge ${bcls(r.kind)}">${kindName(r.kind)}</span><span class="muted small">${esc(r.city || "")}${r.city ? " · " : ""}${esc(relT(r.created_at))}</span></div>
      <h1 class="bz-title">${esc(r.title)}</h1>
      ${hasPrice(r.kind) && r.price != null ? `<div class="bz-priceL">${esc(money(r.price))}</div>` : ""}
      <div class="bz-facts"><span>${esc(catName(r.category))}</span>${r.cond ? `<span>Stare: ${esc(condName(r.cond))}</span>` : ""}</div>
      ${r.descr ? `<p class="bz-desc">${esc(r.descr)}</p>` : ""}
      ${r.kind === "schimb" && r.wanted ? `<div class="bz-want"><b>Caut în schimb</b><p>${esc(r.wanted)}</p></div>` : ""}
      <div class="bz-seller"><span class="bz-sav">${esc(String(seller).trim().slice(0, 1).toUpperCase())}</span><span><b>${esc(seller)}</b><small>${mine ? "Anunțul tău" : "Membru NIKA"}${EXT[r.kind] ? " · se vinde pe " + EXT[r.kind].label : ` · expiră în ${days} ${days === 1 ? "zi" : "zile"}`}</small></span></div>
      ${mine ? `<div class="bz-own"><button type="button" class="btn" data-bz-done="${esc(id)}">${hasPrice(r.kind) ? "Marchează ca vândut" : "Marchează ca dat"}</button><button type="button" class="btn ghost" data-bz-del="${esc(id)}">Șterge anunțul</button></div>` : ""}</div>
      <div class="bz-actions">${lead}<button type="button" class="btn bz-sq${lead ? "" : " bz-wide"}" data-bz-share="${esc(id)}" aria-label="Distribuie anunțul">${IC.share}${lead ? "" : "<span>Distribuie anunțul</span>"}</button></div>`, "Anunț Bazar");
    const g = document.getElementById("bz-gal");
    if (g && ph.length > 1) g.addEventListener("scroll", () => { const i = Math.round(g.scrollLeft / Math.max(1, g.clientWidth)); const c = document.getElementById("bz-cnt"); if (c) c.textContent = (i + 1) + " / " + ph.length; }, { passive: true });
  }

  /* ---------- formular ---------- */
  function newForm() {
    const a = A(); if (!a || !a.canUse) { toastMsg("Bazarul e doar pentru membri cu cont confirmat."); return; }
    st.form = { img: "", link: "", price: "", kind: "gratis", cat: "", cond: "bun", photos: [], err: "", title: "", city: "", descr: "", wanted: "" };
    drawForm();
  }
  function readForm() {
    const f = st.form; if (!f || !ov) return;
    const v = id => { const e = ov.querySelector("#" + id); return e ? e.value : ""; };
    f.title = v("bz-f-title"); f.city = v("bz-f-city"); f.descr = v("bz-f-descr"); f.wanted = v("bz-f-wanted"); f.link = v("bz-f-link"); f.img = v("bz-f-img"); f.price = v("bz-f-price");
    const c = ov.querySelector("#bz-f-cat"); if (c) f.cat = c.value;
  }
  function drawForm() {
    const f = st.form; if (!f) return;
    const slots = [...Array(MAXP)].map((_, i) => {
      const p = f.photos[i];
      if (p) return `<div class="bz-slot has"><img src="${esc(p.url)}" alt="Poza ${i + 1}"><button type="button" class="bz-x" data-bz-ph-del="${i}" aria-label="Scoate poza ${i + 1}">${IC.close}</button></div>`;
      return `<button type="button" class="bz-slot add" data-bz-ph-add aria-label="Adaugă o poză">${i === f.photos.length ? "+ Poză" : ""}</button>`;
    }).join("");
    show(`<div class="bz-bar"><button type="button" class="bz-ibtn" data-bz-back aria-label="Închide">${IC.close}</button><b>Anunț nou</b><span></span></div>
      <form class="bz-body bz-form" id="bz-form" novalidate>
        <div><div class="bz-slots">${slots}</div><p class="muted small">Cel puțin o poză, maximum ${MAXP}. Se micșorează automat pe telefonul tău.</p></div>
        <label class="bz-l">Titlu<input id="bz-f-title" maxlength="80" placeholder="${hasPrice(f.kind) ? "Numele produsului" : "Ce oferi?"}" value="${esc(f.title)}" autocomplete="off"></label>
        <div class="bz-two"><label class="bz-l">Categorie<select id="bz-f-cat"><option value="">Alege</option>${CATS.map(([k, l]) => `<option value="${k}"${f.cat === k ? " selected" : ""}>${l}</option>`).join("")}</select></label>
          <label class="bz-l">Oraș<input id="bz-f-city" maxlength="60" placeholder="Timișoara" value="${esc(f.city)}" autocomplete="off"></label></div>
        <div><span class="bz-lt">Tip anunț</span><div class="bz-seg three">${[["gratis", "Dau gratis"], ["schimb", "Schimb"], ["vand", "Vând"]].map(([k, l]) => `<button type="button" data-bz-fk="${k}" aria-pressed="${f.kind === k}">${l}</button>`).join("")}</div></div>
        <div><span class="bz-lt">Stare</span><div class="bz-seg three">${CONDS.map(([k, l]) => `<button type="button" data-bz-fc="${k}" aria-pressed="${f.cond === k}">${l}</button>`).join("")}</div></div>
        <label class="bz-l">Descriere<textarea id="bz-f-descr" maxlength="1000" rows="3" placeholder="Mărime, detalii, cum se ridică">${esc(f.descr)}</textarea></label>
        ${EXT[f.kind] ? `<label class="bz-l">Linkul produsului de pe ${esc(EXT[f.kind].label)}<input id="bz-f-link" type="url" inputmode="url" maxlength="300" placeholder="${esc(EXT[f.kind].ph)}" value="${esc(f.link)}" autocomplete="off"></label>
        <label class="bz-l">Linkul pozei (nu mai încarci poza)<input id="bz-f-img" type="url" inputmode="url" maxlength="500" placeholder="https://images.vinted.net/…" value="${esc(f.img)}" autocomplete="off"></label>
        <p class="muted small bz-fine">Deschide produsul în browser, ține apăsat pe poză și alege „Copiază adresa imaginii”, apoi lipește-o aici. Dacă site-ul șterge poza, ea dispare și din Bazar.</p>` : ""}
        ${hasPrice(f.kind) ? `<label class="bz-l">Preț (lei)<input id="bz-f-price" inputmode="decimal" maxlength="9" placeholder="25" value="${esc(f.price)}" autocomplete="off"></label>` : ""}
        ${f.kind === "schimb" ? `<label class="bz-l">Caut în schimb<input id="bz-f-wanted" maxlength="120" placeholder="Ce ți-ar folosi?" value="${esc(f.wanted)}" autocomplete="off"></label>` : ""}
        ${f.err ? `<div class="err" role="alert">${esc(f.err)}</div>` : ""}
        <button type="submit" class="btn primary bz-pub"${st.busy ? " disabled" : ""}>${st.busy ? "Se publică…" : "Publică anunțul"}</button>
        <p class="muted small bz-fine">${f.kind === "vand" ? "Anunțul se șterge singur după " + LIFE_DAYS + " de zile sau când îl marchezi „vândut”." : EXT[f.kind] ? "Produsul rămâne în Bazar până îl ștergi sau îl marchezi „vândut”. Cine apasă pe el ajunge direct pe " + EXT[f.kind].label + "." : `Anunțul se șterge singur după ${LIFE_DAYS} de zile sau când îl marchezi „Dat”.`}</p>
        <input type="file" id="bz-file" accept="image/*" multiple hidden>
      </form>`, "Anunț nou");
  }

  // Micșorează o poză: maximum SIDE px pe latura lungă, JPEG.
  async function shrink(file) {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, SIDE / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    if (bmp.close) bmp.close();
    const b = await new Promise(r => c.toBlob(r, "image/jpeg", QUAL));
    if (!b) throw new Error("encode");
    return b;
  }
  async function addFiles(files) {
    const f = st.form; if (!f) return;
    readForm(); f.err = "";
    for (const file of [...files]) {
      if (f.photos.length >= MAXP) break;
      if (!/^image\//.test(file.type || "")) continue;
      try { const blob = await shrink(file); f.photos.push({ blob, url: URL.createObjectURL(blob) }); }
      catch (e) { f.err = "O poză nu s-a putut citi. Încearcă alta."; }
    }
    drawForm();
  }
  function dropPhoto(i) { const f = st.form; if (!f) return; readForm(); const p = f.photos.splice(i, 1)[0]; if (p) URL.revokeObjectURL(p.url); drawForm(); }

  async function publish() {
    const a = A(), f = st.form; if (!a || !f || st.busy) return;
    readForm();
    const title = f.title.replace(/\s+/g, " ").trim();
    f.err = "";
    if (title.length < 3) f.err = "Scrie un titlu (cel puțin 3 litere).";
    else if (!f.cat) f.err = "Alege categoria.";
    else if (!f.photos.length && !(f.img || "").trim()) f.err = "Adaugă o poză sau linkul unei poze.";
    else if ((f.img || "").trim() && (!IMGOK.test(f.img.trim()) || f.img.trim().length > 500)) f.err = "Linkul pozei trebuie să fie de pe Vinted, OLX sau Facebook și să înceapă cu https://.";
    else if (f.kind === "schimb" && !f.wanted.trim()) f.err = "Scrie ce cauți în schimb.";
    else if (EXT[f.kind] && !extOk(f.kind, f.link.trim())) f.err = "Lipește linkul produsului de pe " + EXT[f.kind].label + " (începe cu " + EXT[f.kind].ph.replace("…", "") + ").";
    else if (hasPrice(f.kind) && !(parseFloat(String(f.price).replace(",", ".")) >= 0 && isFinite(parseFloat(String(f.price).replace(",", "."))))) f.err = "Scrie prețul, doar cifre (ex. 25).";
    if (f.err) { drawForm(); const e = ov.querySelector(".err"); if (e) e.scrollIntoView({ block: "center" }); return; }
    const imgUrl = EXT[f.kind] ? (f.img || "").trim() : "";
    const upN = imgUrl ? Math.min(f.photos.length, MAXP - 1) : f.photos.length;
    st.busy = true; drawForm();
    const done = []; let row = null;
    try {
      for (let i = 0; i < upN; i++) {
        const path = `${a.uid}/${Date.now()}-${i}.jpg`;
        const up = await a.sb.storage.from(BUCKET).upload(path, f.photos[i].blob, { contentType: "image/jpeg", upsert: false });
        if (up.error) throw up.error; done.push(path);
      }
      const ins = await a.sb.from("bazar").insert({ title, descr: f.descr.trim() || null, kind: f.kind, category: f.cat, cond: f.cond, city: f.city.trim() || null, wanted: f.kind === "schimb" ? (f.wanted.trim() || null) : null, photos: imgUrl ? [imgUrl, ...done] : done, ...(hasPrice(f.kind) ? { price: Math.round(parseFloat(String(f.price).replace(",", ".")) * 100) / 100 } : {}), ...(EXT[f.kind] ? { link: f.link.trim(), expires_at: new Date(Date.now() + VINTED_DAYS * 864e5).toISOString() } : {}) }).select("*").single();
      if (ins.error) throw ins.error; row = ins.data;
    } catch (e) {
      if (done.length) { try { a.sb.storage.from(BUCKET).remove(done); } catch (x) { } }
      const m = String((e && e.message) || e || "");
      f.err = /bucket|not found|bazar|schema cache|does not exist|column|check constraint/i.test(m) && !/network|fetch/i.test(m) ? "Bazarul nu e pregătit încă: administratorul trebuie să ruleze fișierele supabase/bazar.sql și supabase/bazar-extern.sql în Supabase." : /row-level|policy|permission/i.test(m) ? "Nu poți posta acum (maximum 10 anunțuri active sau contul nu e confirmat)." : (a.errText ? a.errText(e, "Anunțul nu s-a publicat. Încearcă din nou.") : "Anunțul nu s-a publicat. Încearcă din nou.");
      st.busy = false; drawForm(); return;
    }
    st.busy = false; f.photos.forEach(p => URL.revokeObjectURL(p.url));
    st.rows.unshift(row); st.form = null; st.just = row.id; st.kind = ""; st.cat = "";
    detail(row.id); rerender();
  }

  async function remove(id, ask) {
    const a = A(), r = st.rows.find(x => x.id === id); if (!a || !r) return;
    if (!window.confirm(ask)) return;
    try {
      const own = (r.photos || []).filter(p => !isUrl(p)); if (own.length) await a.sb.storage.from(BUCKET).remove(own);
      const { error } = await a.sb.from("bazar").delete().eq("id", id);
      if (error) throw error;
      st.rows = st.rows.filter(x => x.id !== id); hide(); rerender(); toastMsg("Anunțul a fost scos.");
    } catch (e) { toastMsg(a.errText ? a.errText(e, "Nu s-a putut șterge.") : "Nu s-a putut șterge."); }
  }

  /* ---------- distribuire și contact ---------- */
  function adLink(r) {
    const b = baseUrl(); if (!b || !UUID.test(r.id)) return "";
    const q = ["t=" + encodeURIComponent(String(r.title).replace(/\s+/g, " ").trim().slice(0, 110)), "k=" + (r.kind === "schimb" ? "schimb" : hasPrice(r.kind) ? r.kind : "gratis")];
    if (r.city) q.push("c=" + encodeURIComponent(String(r.city).slice(0, 40)));
    if (r.photos && r.photos[0] && !isUrl(r.photos[0])) q.push("p=" + encodeURIComponent(r.photos[0]));
    return b + "s/bazar/" + r.id + "?" + q.join("&");
  }
  async function nativeShare(title, line, url, dlg) {
    const Cap = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Share;
    try {
      if (Cap) return await Cap.share({ title, text: line + (url ? "\n\n" + url : ""), url: url || undefined, dialogTitle: dlg });
      if (navigator.share) return await navigator.share(url ? { title, text: line, url } : { title, text: line });
    } catch (e) { if (e && e.name === "AbortError") return; }
    try { await navigator.clipboard.writeText(line + (url ? "\n\n" + url : "")); toastMsg(url ? "Linkul a fost copiat. Lipește-l unde vrei." : "Textul a fost copiat."); } catch (e) { toastMsg("Nu s-a putut distribui pe acest dispozitiv."); }
  }
  async function shareAd(id) {
    const r = st.rows.find(x => x.id === id); if (!r) return;
    const url = adLink(r), t = String(r.title).replace(/\s+/g, " ").trim();
    const line = (r.kind === "schimb" ? "Schimb: " : hasPrice(r.kind) ? "De vânzare: " : "Dau gratis: ") + t + ". Vezi anunțul în Bazar NIKA.";
    return nativeShare(t, line, url, "Distribuie anunțul");
  }
  function shareAll() {
    const b = baseUrl(); const url = b ? b + "?bazar=1" : "";
    return nativeShare("Bazar NIKA", "Bazar NIKA: dăm și schimbăm lucruri, fără bani.", url, "Distribuie Bazarul");
  }
  function contact(id) {
    const r = st.rows.find(x => x.id === id), n = NA(); if (!r || !n.openThread) return;
    hide(); n.openThread(r.author);
    const msg = "Bună! Mă interesează anunțul tău din Bazar: „" + r.title + "”.";
    let tries = 0; const t = setInterval(() => {
      const inp = document.getElementById("dm-" + r.author);
      if (inp || ++tries > 20) { clearInterval(t); if (inp && !inp.value) { inp.value = msg; try { inp.dispatchEvent(new Event("input", { bubbles: true })); } catch (e) { } } }
    }, 120);
  }

  /* ---------- evenimente ---------- */
  document.addEventListener("click", e => {
    const t = e.target && e.target.closest ? e.target.closest("[data-bz-open],[data-bz-kind],[data-bz-cat],[data-bz-new],[data-bz-shareall],[data-bz-share],[data-bz-back],[data-bz-contact],[data-bz-done],[data-bz-del],[data-bz-ph-add],[data-bz-ph-del],[data-bz-fk],[data-bz-fc]") : null;
    if (!t) return;
    const d = t.dataset;
    if (d.bzOpen) { st.just = null; detail(d.bzOpen); }
    else if (d.bzKind !== undefined) { st.kind = d.bzKind; rerender(); }
    else if (d.bzCat !== undefined) { st.cat = st.cat === d.bzCat ? "" : d.bzCat; rerender(); }
    else if (t.hasAttribute("data-bz-new")) newForm();
    else if (t.hasAttribute("data-bz-shareall")) shareAll();
    else if (d.bzShare) shareAd(d.bzShare);
    else if (t.hasAttribute("data-bz-back")) back();
    else if (d.bzContact) contact(d.bzContact);
    else if (d.bzDone) remove(d.bzDone, kindOf(d.bzDone) === "vand" ? "Ai vândut produsul? Anunțul se șterge cu tot cu poze." : EXT[kindOf(d.bzDone)] ? "Ai vândut produsul? Se scoate din Bazar (pe " + EXT[kindOf(d.bzDone)].label + " rămâne cum e)." : "Ai dat sau ai schimbat lucrul? Anunțul se șterge cu tot cu poze.");
    else if (d.bzDel) remove(d.bzDel, "Ștergi anunțul?");
    else if (t.hasAttribute("data-bz-ph-add")) { const fi = document.getElementById("bz-file"); if (fi) fi.click(); }
    else if (d.bzPhDel !== undefined) dropPhoto(+d.bzPhDel);
    else if (d.bzFk) { readForm(); st.form.kind = d.bzFk; drawForm(); }
    else if (d.bzFc) { readForm(); st.form.cond = d.bzFc; drawForm(); }
  });
  document.addEventListener("change", e => { if (e.target && e.target.id === "bz-file") { addFiles(e.target.files || []); e.target.value = ""; } });
  document.addEventListener("submit", e => { if (e.target && e.target.id === "bz-form") { e.preventDefault(); publish(); } });
  // Căutarea filtrează cardurile direct, fără să redeseneze pagina (tastatura rămâne deschisă).
  document.addEventListener("input", e => {
    if (!e.target || e.target.id !== "bz-q") return;
    st.q = e.target.value.trim().toLowerCase();
    const cards = document.querySelectorAll("#bz-grid .bz-card"); let n = 0;
    cards.forEach(c => { const ok = !st.q || (c.dataset.bzT || "").includes(st.q); c.hidden = !ok; if (ok) n++; });
    const none = document.getElementById("bz-none"); if (none) none.hidden = n > 0;
    const xw = document.getElementById("bz-xs-wrap"); if (xw) xw.innerHTML = extSearch();
  });

  // O poză care nu se încarcă dispare, ca să nu rămână iconița de imagine stricată.
  document.addEventListener("error", e => { const i = e.target; if (i && i.tagName === "IMG" && i.closest && i.closest(".bz-pic,.bz-gal")) i.style.visibility = "hidden"; }, true);

  function back() { if (!isOpen()) return; if (st.form) { st.form.photos.forEach(p => URL.revokeObjectURL(p.url)); } hide(); }

  /* ---------- link primit: ?bazar=<id> (sau ?bazar=1 pentru tot Bazarul) ---------- */
  async function deepOpen() {
    let id = "";
    try { const u = new URL(location.href); id = u.searchParams.get("bazar") || ""; if (!id) return; u.searchParams.delete("bazar"); history.replaceState(null, "", u.pathname + u.search + u.hash); } catch (e) { return; }
    if (!UUID.test(id)) return;
    for (let i = 0; i < 80; i++) {
      const a = A();
      if (a && a.canUse) {
        await load(true);
        let r = st.rows.find(x => x.id === id);
        if (!r) { try { const q = await a.sb.from("bazar").select("*").eq("id", id).maybeSingle(); if (q.data) { r = q.data; st.rows.unshift(r); } } catch (e) { } }
        if (r) detail(id); else toastMsg("Anunțul nu mai e disponibil.");
        return;
      }
      await new Promise(r => setTimeout(r, 500));
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(deepOpen, 300)); else setTimeout(deepOpen, 300);

  window.NikaBazar = { html, isOpen, back, load };
})();
