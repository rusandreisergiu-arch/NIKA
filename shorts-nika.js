/* =========================================================
   SHORTS NIKA – shorturi YouTube de pe canale catolice, redate chiar în NIKA.
   Se pornește din Resurse > Shorturi sau din Comunitate (buton cu data-shorts-open).
   Un short se termină => începe următorul, singur. Swipe sus/jos sau butoane pentru următorul/anteriorul.
   Canalele: window.IMPREUNA_CONFIG.shortsChannels = [{ name, handle }]. Listele vin prin /yt-shorts (worker).
   ========================================================= */
(function () {
  const CK = "nika-shorts-v9", TTL = 30 * 60 * 1000, PER_CH = 15, POOL = 6;
  let clean = false, startId = "", ov, player = null, apiP = null, all = [], view = [], idx = 0, isOpen = false, tick = null, errRun = 0, filter = "all", chans = [], gen = 0, stuckT = null, loadGen = 0, loadInfo = "";
  // Shorturi făcute cu AI: YouTube nu dă un semn sigur în feed, așa că le tăiem după titlu (AI, IA, inteligență artificială, generat, nume de generatoare video etc.)
  const AI_RE0 = /(^|[^a-z0-9])(ai|a\.i\.|ia|aigenerated|ai-generated|ai[\s-]?generat\w*|generated|generat\w*\s+(cu|de)\s+(ai|ia)|inteligen[țtţ]\w*\s+artificial\w*|inteligencia\s+artificial|intelligenza\s+artificiale|artificial\s+intelligence|chat\s?gpt|sora|veo\s?\d?|midjourney|deepfake|heygen|elevenlabs|synthesia|runway|pika|kling|luma|gemini)([^a-z0-9]|$)|#(ai|ia|aiart|aivideo|aigenerated|iagenerada)\b/i;
  // Fără conținut ortodox: se ascund titlurile care îl menționează (și, odată cu ele, orice alt filtru de mai sus rămâne valabil)
  const ORT_RE = /ortodox|orthodox|pravoslav|patriarhi|patriarch|mitropolia (moldovei|olteniei|ardealului|banatului|munteniei|clujului)|basilica\.ro|trinitas|doxologia|sf\.? munte|athos|parintele (cleopa|arsenie|paisie|porfirie|iustin)|părintele (cleopa|arsenie|paisie|porfirie|iustin)|cleopa|arsenie boca/i;
  const AI_RE = { test: t => AI_RE0.test(t) || ORT_RE.test(String(t || "")) };
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  let custom = null;   // set alternativ de canale (ex. shorturi „viață de familie”), dat la open({ channels })
  const cfg = () => (custom || (window.IMPREUNA_CONFIG || {}).shortsChannels || []).filter(c => c && (/^(@[\w.\-]{3,60}|c\/[\w.\-]{3,60}|UC[\w-]{22})$/.test(c.handle || "") || /^PL[\w-]{10,}$/.test(c.playlist || "") || /^[^<>]{3,90}$/.test(c.query || "")));
  const $ = s => ov && ov.querySelector(s);

  function loadApi() {
    if (apiP) return apiP;
    apiP = new Promise((res, rej) => {
      if (window.YT && window.YT.Player) return res();
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => { try { prev && prev(); } catch (e) { } res(); };
      const s = document.createElement("script"); s.src = "https://www.youtube.com/iframe_api"; s.onerror = () => { apiP = null; rej(new Error("api")); };
      document.head.appendChild(s);
    });
    return apiP;
  }

  const byDate = (a, b) => String(b.at).localeCompare(String(a.at));
  function readCache(cs) {
    cs = cs || chans;
    try { const raw = sessionStorage.getItem(CK); if (raw) { const x = JSON.parse(raw); if (x && Date.now() - x.t < TTL && x.sig === cs.map(c => c.handle || c.playlist || c.query || "").join(",") && x.items.length) return x.items; } } catch (e) { }
    return null;
  }
  function saveCache(items, cs) { items = items || all; cs = cs || chans; try { if (items.length) sessionStorage.setItem(CK, JSON.stringify({ t: Date.now(), sig: cs.map(c => c.handle || c.playlist || c.query || "").join(","), items })); } catch (e) { } }
  // Ultima listă bună se ține pe telefon 14 zile: dacă într-o zi YouTube sau serverul nu răspund, shorturile apar oricum
  const LASTK = c => c ? "nika-shorts-last-c" : "nika-shorts-last";
  function saveLast(items, isCustom) { try { if (items && items.length >= 4) localStorage.setItem(LASTK(isCustom), JSON.stringify({ t: Date.now(), items: items.slice(-5000) })); } catch (e) { } }
  function readLast(isCustom) { try { const x = JSON.parse(localStorage.getItem(LASTK(isCustom)) || "null"); if (x && Date.now() - x.t < 14 * 864e5 && Array.isArray(x.items) && x.items.length >= 4) return x.items; } catch (e) { } return null; }
  let lastOpts = null;
  // Canalele se încarcă câteva odată, iar shorturile apar pe măsură ce vin. Încarcă în `store`, cât timp alive() e adevărat.
  const chanId = {};
  function loadInto(cs, store, alive, onProgress) {
    cs = cs.slice().sort((a, b) => (b.group === "Greco-catolic") - (a.group === "Greco-catolic"));
    const tk = v => { const t = String(v.title || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ""); return t.length > 20 ? t : v.id; };
    const titles = new Set(store.map(tk));
    const seen = new Set(store.map(v => v.id)), total = cs.length;
    const more = [], MAX_ALL = 5000, PER_Q = 200;   // paginile următoare ale căutărilor
    let next = 0, done = 0, running = Math.min(POOL, total);
    return new Promise(res => {
      if (!running) return res();
      const worker = async () => {
        while (next < total && alive()) {
          const c = cs[next++]; let items = [];
          for (let attempt = 0; attempt < 2 && !items.length; attempt++) {
            if (attempt) await new Promise(r => setTimeout(r, 1200));   // o a doua încercare dacă prima a eșuat
            try {
              const ac = new AbortController(), to = setTimeout(() => ac.abort(), 9000);
              const isPlaylist = /^PL[\w-]{10,}$/.test(c.playlist || "");
              const isSearch = !!c.query && !c.handle && !c.playlist;
              const fetchUrl = isSearch ? "/yt-search?q=" + encodeURIComponent(c.query) + (c.long ? "&long=1" : "") : isPlaylist ? "/yt-playlist?p=" + encodeURIComponent(c.playlist) : "/yt-shorts?c=" + encodeURIComponent(c.handle);
              const r = await fetch(fetchUrl, { credentials: "omit", signal: ac.signal }); clearTimeout(to);
              if (r.ok) { const j = await r.json(); if (j.channel) chanId[c.handle || ""] = j.channel; if (isSearch && j.next) more.push({ c, url: fetchUrl, t: j.next, n: (j.items || []).length, p: 1 }); items = (j.items || []).filter(v => !AI_RE.test(v.title || "")).slice(0, isPlaylist ? 50 : isSearch ? 60 : PER_CH).map(v => ({ id: v.id, title: v.title || "", ch: c.name || j.name || "", group: c.group || "", at: v.published || "", playlist: isPlaylist })); if (!(j.items || []).length) break; }
            } catch (e) { }
          }
          // Filme (max. 60 min) de pe același canal, dacă în config are films: true
          if (c.films && alive()) {
            const cid = /^UC[\w-]{22}$/.test(c.handle) ? c.handle : (chanId[c.handle] || "");
            if (cid) {
              try {
                const ac = new AbortController(), to = setTimeout(() => ac.abort(), 12000);
                const r = await fetch("/yt-films?c=" + encodeURIComponent(cid), { credentials: "omit", signal: ac.signal }); clearTimeout(to);
                if (r.ok) { const j = await r.json(); (j.items || []).filter(v => !AI_RE.test(v.title || "")).slice(0, PER_CH).forEach(v => items.push({ id: v.id, title: v.title || "", ch: c.name || j.name || "", group: c.group || "", at: v.published || "", film: true })); }
              } catch (e) { }
            }
          }
          items.forEach(v => { if (!seen.has(v.id) && !titles.has(tk(v))) { seen.add(v.id); titles.add(tk(v)); store.push(v); } });
          done++; if (alive()) onProgress(done, total);
        }
        while (alive() && more.length && store.length < MAX_ALL) {
          const m = more.shift();
          try {
            const ac = new AbortController(), to = setTimeout(() => ac.abort(), 12000);
            const r = await fetch(m.url + "&t=" + encodeURIComponent(m.t), { credentials: "omit", signal: ac.signal }); clearTimeout(to);
            if (!r.ok) continue;
            const j = await r.json(), got = (j.items || []).slice(0, PER_Q - m.n);
            got.filter(v => !AI_RE.test(v.title || "")).forEach(x => { const v = { id: x.id, title: x.title || "", ch: m.c.name, group: m.c.group || "", at: "", film: !!m.c.long }; if (!seen.has(v.id) && !titles.has(tk(v))) { seen.add(v.id); titles.add(tk(v)); store.push(v); } });
            m.n += got.length; m.p++; m.t = j.next;
            if (j.next && got.length && m.n < PER_Q && m.p < 12) more.push(m);
            onProgress(total, total);
          } catch (e) { }
        }
        if (--running === 0) res();
      };
      for (let k = 0, n = running; k < n; k++) worker();
    });
  }

  function ensureOverlay() {
    if (ov) return;
    ov = document.createElement("div"); ov.id = "sn-overlay"; ov.hidden = true;
    ov.setAttribute("role", "dialog"); ov.setAttribute("aria-label", "Shorturi catolice");
    ov.innerHTML = `<div class="sn-top"><button class="sn-back" type="button" data-sn="close">← Înapoi</button><div class="sn-chips" id="sn-chips"></div></div>
      <div class="sn-stage"><div class="sn-frame" id="sn-frame"><div id="sn-player"></div><div class="sn-layer" id="sn-layer"></div><div class="sn-ico" id="sn-ico">▶</div><div class="sn-spin" id="sn-spin"></div></div>
      <div class="sn-side"><button type="button" data-sn="prev" aria-label="Anteriorul">⌃</button><button type="button" data-sn="next" aria-label="Următorul">⌄</button></div></div>
      <div class="sn-info"><div class="sn-ch" id="sn-ch"></div><div class="sn-tt" id="sn-tt"></div><div class="sn-row"><span class="sn-n" id="sn-n"></span><button type="button" class="sn-sharelink" data-sn="share">Distribuie ⤴</button><a id="sn-yt" target="_blank" rel="noopener">Deschide pe YouTube ↗</a></div></div>
      <div class="sn-bar" id="sn-bar" role="slider" aria-label="Derulare video" aria-valuemin="0" aria-valuemax="100"><b class="sn-trk"><i id="sn-prog"></i></b><span class="sn-tm" id="sn-tm" hidden></span></div>
      <div class="sn-msg" id="sn-msg" hidden></div>
      <div class="sn-mask sn-mt"><div class="sn-brand"><b>NIKA</b><small>Online Christian Community</small></div></div><i class="sn-mask sn-mb"></i><i class="sn-mask sn-dot"></i>
      <button class="sn-likebtn" id="sn-like" type="button" data-sn="like" aria-label="Apreciez" aria-pressed="false"><svg width="22" height="22" viewBox="0 0 24 24" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 5 6.4 5c2 0 3.5 1.1 4.3 2.4h.6C12.1 6.1 13.6 5 15.6 5 19 5 21.1 8.4 19.6 11.8 19.5 11.9 12 21 12 21z"/></svg><b id="sn-like-n"></b></button>
      <button class="sn-cmbtn" type="button" data-sn="cm" aria-label="Comentarii"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 01-11.6 7.1L4 20l1-4.6A8 8 0 1121 12z"/></svg><span>Comentarii</span><b id="sn-cm-n"></b></button>
      <div class="sn-cm" id="sn-cm" hidden><div class="sn-cm-back" data-sn="cm-close"></div>
        <div class="sn-cm-sheet" id="sn-cm-sheet"><div class="sn-cm-grab" id="sn-cm-grab"><i></i><div class="sn-cm-head"><b id="sn-cm-title">Comentarii</b><button type="button" data-sn="cm-close" aria-label="Închide">✕</button></div></div>
          <div class="sn-cm-list" id="sn-cm-list"></div>
          <form class="sn-cm-form" id="sn-cm-form" autocomplete="off"><input id="sn-cm-in" type="text" maxlength="1000" placeholder="Scrie un comentariu…" aria-label="Comentariu" enterkeyhint="send"><button type="submit">Trimite</button></form></div></div>
      <button class="sn-share" type="button" data-sn="share" aria-label="Distribuie"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12v7a1 1 0 001 1h14a1 1 0 001-1v-7"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg></button>`;
    document.body.appendChild(ov);
    ov.addEventListener("click", e => {
      const b = e.target.closest("[data-sn]"); if (!b) { const c = e.target.closest("[data-chip]"); if (c) { setFilter(c.dataset.chip); } return; }
      const a = b.dataset.sn; if (a === "close") close(); else if (a === "next") go(idx + 1); else if (a === "prev") go(idx - 1); else if (a === "share") share(); else if (a === "like") likeToggle(); else if (a === "cm") cmOpen(); else if (a === "cm-close") cmClose(); else if (a === "cm-del") cmDel(b.dataset.id, b);
    });
    ov.addEventListener("submit", e => { if (e.target.id === "sn-cm-form") { e.preventDefault(); cmSend(); } });
    cmDrag();
    seekInit();
    $("#sn-msg").addEventListener("click", () => { if ($("#sn-msg").dataset.retry) retryOpen(); });
    // gest: sus = următorul, jos = anteriorul, atingere = pauză/play
    const L = $("#sn-layer"); let y0 = null, t0 = 0;
    L.addEventListener("pointerdown", e => { y0 = e.clientY; t0 = Date.now(); });
    L.addEventListener("pointerup", e => {
      if (y0 == null) return; const dy = e.clientY - y0; y0 = null;
      if (Math.abs(dy) > 50 && Date.now() - t0 < 900) go(dy < 0 ? idx + 1 : idx - 1); else toggle();
    });
    L.addEventListener("pointercancel", () => { y0 = null; });
    document.addEventListener("keydown", e => { if (!isOpen) return; if (e.key === "ArrowDown") go(idx + 1); else if (e.key === "ArrowUp") go(idx - 1); else if (e.key === " ") { e.preventDefault(); toggle(); } else if (e.key === "Escape") { if (cm.open) cmClose(); else close(); } });
  }

  /* ---------------------------------------------------------
     APRECIERI (inimioară) pentru membrii NIKA: tabel Supabase `short_likes`, vezi supabase-short-likes.sql
     --------------------------------------------------------- */
  const lk = { id: "", n: 0, mine: false, busy: false };
  function likePaint() { const b = $("#sn-like"); if (!b) return; b.classList.toggle("on", lk.mine); b.setAttribute("aria-pressed", lk.mine ? "true" : "false"); const n = $("#sn-like-n"); if (n) n.textContent = lk.n > 0 ? String(lk.n) : ""; }
  async function likeLoad() {
    const a = capi(), id = curId(); lk.id = id; lk.n = 0; lk.mine = false; likePaint();
    if (!a || !a.sb || !a.canUse || !id) return;
    try {
      const [c, m] = await Promise.all([
        a.sb.from("short_likes").select("user_id", { count: "exact", head: true }).eq("short_id", id),
        a.sb.from("short_likes").select("user_id").eq("short_id", id).eq("user_id", a.uid).limit(1)
      ]);
      if (id !== curId() || c.error) return;
      lk.n = c.count || 0; lk.mine = !!(m.data && m.data.length); likePaint();
    } catch (e) { }
  }
  async function likeToggle() {
    const a = capi(), id = curId();
    if (!a || !a.sb) return flash("Aprecierile nu sunt disponibile acum");
    if (!a.canUse) return flash(a.uid ? "Contul tău nu e încă aprobat de administrator" : "Intră în contul NIKA ca să apreciezi");
    if (!id || lk.busy) return;
    if (lk.id !== id) await likeLoad();   // siguranță: starea nu era încărcată pentru acest short
    if (lk.id !== id) return;
    lk.busy = true;
    const was = lk.mine; lk.mine = !was; lk.n = Math.max(0, lk.n + (was ? -1 : 1)); likePaint();   // se vede imediat
    try {
      const { error } = was ? await a.sb.from("short_likes").delete().eq("short_id", id).eq("user_id", a.uid) : await a.sb.from("short_likes").insert({ short_id: id });
      if (error && !(error.code === "23505" && !was)) {   // 23505 = deja apreciat (nu e o problemă)
        if (id === lk.id) { lk.mine = was; lk.n = Math.max(0, lk.n + (was ? 1 : -1)); likePaint(); }
        flash(error.code === "42P01" || error.code === "PGRST205" ? "Aprecierile nu sunt activate încă" : "Nu s-a putut salva aprecierea");
      }
    } catch (e) { if (id === lk.id) { lk.mine = was; lk.n = Math.max(0, lk.n + (was ? 1 : -1)); likePaint(); } }
    lk.busy = false;
  }

  /* ---------------------------------------------------------
     COMENTARII (doar pentru membrii NIKA, tabel Supabase `short_comments`, vezi supabase-short-comments.sql).
     Panoul se deschide peste video (care rămâne vizibil sus) și se închide trăgându-l în jos.
     --------------------------------------------------------- */
  const cm = { open: false, items: [], busy: false, sid: "" };
  const capi = () => { try { return window.NikaApp && window.NikaApp.api ? window.NikaApp.api() : null; } catch (e) { return null; } };
  const curId = () => (view[idx] ? view[idx].id : "");
  const cmMissing = e => e && (e.code === "42P01" || e.code === "PGRST205" || /short_comments/.test(e.message || ""));
  function cmSetCount(n) { const el = $("#sn-cm-n"); if (el) el.textContent = n == null ? "" : String(n); const t = $("#sn-cm-title"); if (t) t.textContent = n ? "Comentarii (" + n + ")" : "Comentarii"; }
  async function cmCount() {
    const a = capi(), id = curId(); cmSetCount(null);
    if (!a || !a.sb || !a.canUse || !id) return;
    try {
      const { count, error } = await a.sb.from("short_comments").select("id", { count: "exact", head: true }).eq("short_id", id);
      if (!error && id === curId()) cmSetCount(count || 0);
    } catch (e) { }
  }
  function cmRender(msg) {
    const L = $("#sn-cm-list"), F = $("#sn-cm-form"), a = capi(); if (!L) return;
    F.hidden = !(a && a.canUse);
    if (msg) { L.innerHTML = `<div class="sn-cm-empty">${esc(msg)}</div>`; return; }
    const vis = cm.items.filter(c => !(a && a.blocks && a.blocks.has && a.blocks.has(c.author)));
    if (!vis.length) { L.innerHTML = `<div class="sn-cm-empty">Fii primul care scrie un comentariu.</div>`; return; }
    L.innerHTML = vis.map(c => `<div class="sn-cm-item">${a.avatar(c.author)}<div class="sn-cm-body"><div><b>${esc(a.nameOf(c.author))}</b> <span class="sn-cm-time">${esc(a.rel(c.created_at))}</span></div><div class="sn-cm-text">${esc(c.text)}</div>${(c.author === a.uid || a.admin) ? `<button type="button" class="sn-cm-del" data-sn="cm-del" data-id="${esc(c.id)}">Șterge</button>` : ""}</div></div>`).join("");
    L.scrollTop = L.scrollHeight;
  }
  async function cmLoad() {
    const a = capi(), id = curId(); cm.sid = id;
    if (!a || !a.sb) return cmRender("Comentariile nu sunt disponibile acum.");
    if (!a.canUse) return cmRender(a.uid ? "Contul tău nu e încă aprobat de administrator, ca să poți vedea și scrie comentarii." : "Intră în contul NIKA ca să vezi și să scrii comentarii.");
    $("#sn-cm-list").innerHTML = `<div class="sn-cm-empty">Se încarcă…</div>`;
    try {
      const { data, error } = await a.sb.from("short_comments").select("id,author,text,created_at").eq("short_id", id).order("created_at", { ascending: true }).limit(300);
      if (id !== cm.sid || !cm.open) return;
      if (error) return cmRender(cmMissing(error) ? "Comentariile nu sunt activate încă. Administratorul trebuie să ruleze scriptul SQL pentru comentarii." : a.errText(error, "Comentariile nu s-au putut încărca."));
      cm.items = data || []; cmSetCount(cm.items.length); cmRender();
    } catch (e) { cmRender("Comentariile nu s-au putut încărca."); }
  }
  function cmOpen() { cm.open = true; $("#sn-cm").hidden = false; const sh = $("#sn-cm-sheet"); sh.style.transform = ""; cmKb(); cmLoad(); }
  function cmClose() { if (!cm.open) return false; cm.open = false; $("#sn-cm").hidden = true; const sh = $("#sn-cm-sheet"); if (sh) { sh.style.transform = ""; sh.style.bottom = ""; } const i = $("#sn-cm-in"); if (i) i.blur(); return true; }
  async function cmSend() {
    const a = capi(), inp = $("#sn-cm-in"), text = (inp.value || "").trim(), id = curId();
    if (!a || !a.canUse || !text || !id || cm.busy) return;
    cm.busy = true; inp.value = "";
    try {
      const { error } = await a.sb.from("short_comments").insert({ short_id: id, text });
      if (error) { inp.value = text; return cmRender(cmMissing(error) ? "Comentariile nu sunt activate încă. Administratorul trebuie să ruleze scriptul SQL pentru comentarii." : a.errText(error, "Comentariul nu s-a trimis.")); }
    } catch (e) { inp.value = text; } finally { cm.busy = false; }
    cmLoad();
  }
  function cmDel(cid, btn) {
    const a = capi(); if (!a || !cid) return;
    if (!btn.dataset.sure) { btn.dataset.sure = "1"; btn.textContent = "Sigur? Apasă din nou"; setTimeout(() => { if (btn.isConnected) { btn.dataset.sure = ""; btn.textContent = "Șterge"; } }, 3000); return; }
    a.sb.from("short_comments").delete().eq("id", cid).then(({ error }) => { if (error) { btn.textContent = "Nu s-a șters"; return; } cmLoad(); });
  }
  // trage panoul în jos ca să revii la video
  function cmDrag() {
    const g = $("#sn-cm-grab"), sh = $("#sn-cm-sheet"); let y0 = null, dy = 0;
    g.addEventListener("pointerdown", e => { if (e.target.closest("button")) return; y0 = e.clientY; dy = 0; sh.style.transition = "none"; try { g.setPointerCapture(e.pointerId); } catch (x) { } });
    g.addEventListener("pointermove", e => { if (y0 == null) return; dy = Math.max(0, e.clientY - y0); sh.style.transform = "translateY(" + dy + "px)"; });
    const end = () => { if (y0 == null) return; y0 = null; sh.style.transition = ""; if (dy > 90) cmClose(); else sh.style.transform = ""; dy = 0; };
    g.addEventListener("pointerup", end); g.addEventListener("pointercancel", end);
  }
  // când apare tastatura, panoul se ridică deasupra ei
  function cmKb() {
    const vv = window.visualViewport, sh = $("#sn-cm-sheet"); if (!vv || cmKb.on) return; cmKb.on = true;
    const fit = () => { if (!cm.open) { sh.style.bottom = ""; return; } sh.style.bottom = Math.max(0, window.innerHeight - vv.height - vv.offsetTop) + "px"; };
    vv.addEventListener("resize", fit); vv.addEventListener("scroll", fit);
  }

  // Se distribuie un link NIKA (nu YouTube): previzualizarea arată NIKA, iar în aplicație se deschide direct shortul.
  async function share() {
    const v = view[idx]; if (!v) return;
    const base = String((window.IMPREUNA_CONFIG || {}).siteUrl || location.origin).replace(/\/+$/, "");
    let ttl = v.title || ""; if (!ttl) { try { ttl = (player && player.getVideoData && player.getVideoData().title) || ""; } catch (e) { } if (ttl) v.title = ttl; }   // titlul vine de la YouTube dacă lista nu-l avea (link primit)
    const label = ttl.replace(/\s+/g, " ").trim().slice(0, 110);
    const url = base + "/s/short/" + v.id + (label ? "?t=" + encodeURIComponent(label) : "");
    const text = (label ? label + "\n" : "") + "▶ Vezi video-ul în NIKA";
    try {
      const cap = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Share;
      if (cap && cap.share) { await cap.share({ title: "NIKA", text, url }); return; }
      if (navigator.share) { await navigator.share({ title: "NIKA", text, url }); return; }
    } catch (e) { if (e && e.name === "AbortError") return; }
    try { await navigator.clipboard.writeText(url); flash("Linkul NIKA a fost copiat"); } catch (e) { flash(url); }
  }
  function flash(t) { const m = $("#sn-msg"); if (!m) return; m.textContent = t; m.hidden = false; m.style.top = "auto"; m.style.bottom = "90px"; m.style.transform = "none"; clearTimeout(flash.t); flash.t = setTimeout(() => { m.hidden = true; m.style.cssText = ""; }, 1800); }
  function groups() { const g = []; chans.forEach(c => { if (c.group && !g.includes(c.group)) g.push(c.group); }); return g; }
  function chipsHtml() {
    const g = groups(); if (g.length < 2) return "";
    return `<button class="sn-chip" data-chip="all" aria-pressed="${filter === "all"}">Toate</button>` + g.map(x => `<button class="sn-chip" data-chip="${esc(x)}" aria-pressed="${filter === x}">${esc(x)}</button>`).join("");
  }
  const pool = () => (filter === "all" ? all : all.filter(v => v.group === filter)).slice().sort(byFresh);
  const WK = "nika-sn-watched", rnd = new Map();
  const watched = () => { try { return JSON.parse(localStorage.getItem(WK) || "[]"); } catch (e) { return []; } };
  const markWatched = id => { try { localStorage.setItem(WK, JSON.stringify(watched().filter(x => x !== id).concat(id).slice(-20000))); } catch (e) { } };
  const rk = id => { if (!rnd.has(id)) rnd.set(id, Math.random()); return rnd.get(id); };
  let order = new Map();
  const byFresh = (a, b) => (order.has(a.id) ? order.get(a.id) : -1) - (order.has(b.id) ? order.get(b.id) : -1) || rk(a.id) - rk(b.id);
  function setFilter(k) {
    filter = k; order = new Map(watched().map((id, i) => [id, i])); view = pool();
    $("#sn-chips").innerHTML = chipsHtml();
    if (!view.length) { showMsg(loadInfo ? "Se încarcă shorturile…" : "Niciun short în această categorie acum."); return; }
    hideMsg(); go(0, true);
  }
  // pe măsură ce sosesc canale noi, shorturile noi se pun după cel care rulează acum (cele văzute rămân în urmă)
  function refreshView() {
    const cur = view[idx], p = pool();
    if (!cur) { view = p; return; }
    const played = view.slice(0, idx + 1), ids = new Set(played.map(v => v.id));
    view = played.concat(p.filter(v => !ids.has(v.id)));
  }
  function counter() { const n = $("#sn-n"); if (n && view.length) n.textContent = (idx + 1) + " / " + view.length + (loadInfo ? " · " + loadInfo : ""); }
  function showMsg(t, retry) { const m = $("#sn-msg"); m.textContent = t; m.dataset.retry = retry ? "1" : ""; m.style.cursor = retry ? "pointer" : ""; m.hidden = false; $("#sn-spin").classList.remove("on"); }
  function retryOpen() { const o = lastOpts; try { sessionStorage.removeItem(CK); } catch (e) { } close(); setTimeout(() => open(o || {}), 80); }
  function hideMsg() { const m = $("#sn-msg"); if (m) m.hidden = true; }
  const state = () => { try { return player && player.getPlayerState ? player.getPlayerState() : -1; } catch (e) { return -1; } };
  // Cursor de derulare: atingi sau tragi bara ca să sari înapoi/înainte în video
  let seeking = false;
  const fmt = t => { t = Math.max(0, Math.round(t)); return Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0"); };
  function seekInit() {
    const bar = $("#sn-bar"); if (!bar) return;
    const at = e => { const r = bar.getBoundingClientRect(); return Math.min(1, Math.max(0, (e.clientX - r.left) / (r.width || 1))); };
    const paint = f => {
      $("#sn-prog").style.width = (f * 100) + "%"; bar.setAttribute("aria-valuenow", Math.round(f * 100));
      try { const d = player.getDuration(), tm = $("#sn-tm"); if (d > 0) { tm.textContent = fmt(f * d) + " / " + fmt(d); tm.hidden = false; } } catch (x) { }
    };
    bar.addEventListener("pointerdown", e => {
      if (!player || !player.getDuration || !(player.getDuration() > 0)) return;
      e.preventDefault(); e.stopPropagation(); seeking = true; bar.classList.add("on");
      try { bar.setPointerCapture(e.pointerId); } catch (x) { }
      paint(at(e));
    });
    bar.addEventListener("pointermove", e => { if (seeking) paint(at(e)); });
    const end = e => {
      if (!seeking) return; seeking = false; bar.classList.remove("on"); $("#sn-tm").hidden = true;
      if (e.type === "pointercancel") return;
      try { const d = player.getDuration(); if (d > 0) { player.seekTo(at(e) * d, true); if (state() !== 1) player.playVideo(); } } catch (x) { }
    };
    bar.addEventListener("pointerup", end); bar.addEventListener("pointercancel", end);
    bar.addEventListener("click", e => e.stopPropagation());
  }

  /* v445: controale pe ecranul de blocare / notificarea media (play, pauză, următorul, anteriorul) și redare în fundal, cât permite browserul.
     Un sunet gol, în buclă, ține sesiunea media activă; YouTube redă doar dacă browserul (ex. Brave) nu oprește pagina când ecranul se stinge. */
  let silentEl = null, wasPlaying = false;
  function silentUrl() {
    const n = 8000, b = new Uint8Array(44 + n), dv = new DataView(b.buffer), w = (o, t) => { for (let i = 0; i < t.length; i++) b[o + i] = t.charCodeAt(i); };
    w(0, "RIFF"); dv.setUint32(4, 36 + n, true); w(8, "WAVEfmt "); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true); dv.setUint32(24, 8000, true); dv.setUint32(28, 8000, true); dv.setUint16(32, 1, true); dv.setUint16(34, 8, true); w(36, "data"); dv.setUint32(40, n, true);
    b.fill(128, 44); return URL.createObjectURL(new Blob([b], { type: "audio/wav" }));
  }
  function msStart() {
    try {
      if (!silentEl) { silentEl = document.createElement("audio"); silentEl.loop = true; silentEl.src = silentUrl(); silentEl.setAttribute("playsinline", ""); silentEl.volume = 0.01; }
      const p = silentEl.play(); if (p && p.catch) p.catch(() => { });
      if (!("mediaSession" in navigator)) return;
      const m = navigator.mediaSession, h = (a, f) => { try { m.setActionHandler(a, f); } catch (e) { } };
      h("play", () => { try { player && player.playVideo(); } catch (e) { } });
      h("pause", () => { try { player && player.pauseVideo(); } catch (e) { } });
      h("nexttrack", () => go(idx + 1));
      h("previoustrack", () => go(idx - 1));
      h("stop", () => close());
      msUpdate();
    } catch (e) { }
  }
  function msUpdate() {
    try {
      if (!isOpen || !("mediaSession" in navigator)) return;
      const v = view[idx]; if (!v) return;
      navigator.mediaSession.metadata = new MediaMetadata({ title: v.title || "NIKA", artist: v.ch || "NIKA", album: "NIKA · Shorturi", artwork: [{ src: "https://i.ytimg.com/vi/" + v.id + "/hqdefault.jpg", sizes: "480x360", type: "image/jpeg" }] });
      navigator.mediaSession.playbackState = state() === 1 ? "playing" : "paused";
    } catch (e) { }
  }
  function msStop() {
    try {
      if (silentEl) silentEl.pause();
      if ("mediaSession" in navigator) { ["play", "pause", "nexttrack", "previoustrack", "stop"].forEach(a => { try { navigator.mediaSession.setActionHandler(a, null); } catch (e) { } }); navigator.mediaSession.metadata = null; navigator.mediaSession.playbackState = "none"; }
    } catch (e) { }
  }
  // Ecranul se stinge: dacă se reda, cerem din nou redarea (Brave o ține; alte browsere pot refuza)
  document.addEventListener("visibilitychange", () => {
    if (!isOpen || !player) return;
    if (document.hidden) { wasPlaying = state() === 1; if (wasPlaying) [400, 1500, 4000].forEach(t => setTimeout(() => { try { if (document.hidden && isOpen && state() !== 1) player.playVideo(); } catch (e) { } }, t)); }
    else { msUpdate(); }
  });
  function toggle() { if (!player) return; try { state() === 1 ? player.pauseVideo() : player.playVideo(); } catch (e) { } }

  function go(i, first) {
    if (!view.length) return;
    idx = ((i % view.length) + view.length) % view.length;
    const v = view[idx];
    markWatched(v.id);
    $("#sn-ch").textContent = v.ch; $("#sn-tt").textContent = v.title; counter();
    $("#sn-yt").href = (v.film || v.playlist ? "https://www.youtube.com/watch?v=" : "https://www.youtube.com/shorts/") + v.id; $("#sn-prog").style.width = "0%";
    $("#sn-spin").classList.add("on"); $("#sn-ico").classList.remove("on");
    cmCount(); likeLoad(); if (cm.open) cmLoad();
    clearTimeout(stuckT);
    if (player && player.loadVideoById) { try { player.loadVideoById(v.id); } catch (e) { } }
    msUpdate();
    // dacă browserul nu lasă pornirea automată, arătăm ▶ ca omul să atingă
    stuckT = setTimeout(() => { if (isOpen && state() !== 1 && state() !== 3) { $("#sn-spin").classList.remove("on"); $("#sn-ico").classList.add("on"); } }, 2500);
  }

  function makePlayer() {
    const my = ++gen;
    return loadApi().then(() => {
      if (my !== gen || !isOpen) return;
      const v = view[idx];
      msStart();
      player = new YT.Player("sn-player", {
        host: "https://www.youtube-nocookie.com", width: "100%", height: "100%", videoId: v.id,
        playerVars: { autoplay: 1, controls: 0, playsinline: 1, rel: 0, modestbranding: 1, fs: 0, iv_load_policy: 3, disablekb: 1, origin: location.origin },
        events: {
          onReady: e => { try { if (clean) { e.target.unMute(); e.target.setVolume(100); } e.target.playVideo(); } catch (x) { } },
          onStateChange: e => {
            const s = e.data, ico = $("#sn-ico"), sp = $("#sn-spin"); if (!ico) return;
            if (s === 1 && view[idx] && !view[idx].title) { try { const t = e.target.getVideoData().title; if (t) { view[idx].title = t; $("#sn-tt").textContent = t; } } catch (x) { } }
            msUpdate();
            if (s === 1) { errRun = 0; clearTimeout(stuckT); ico.classList.remove("on"); sp.classList.remove("on"); }
            else if (s === 2) { ico.classList.add("on"); }
            else if (s === 3) { sp.classList.add("on"); }
            else if (s === 0) { go(idx + 1); }   // s-a terminat => următorul, singur
          },
          onError: () => { if (++errRun > Math.min(view.length, 25)) { showMsg("Nu pot reda shorturile acum. Atinge ca să reîncerci.", true); return; } go(idx + 1); }
        }
      });
      clearInterval(tick);
      tick = setInterval(() => { try { if (!player || !player.getDuration) return; const d = player.getDuration(), c = player.getCurrentTime(); if (d > 0 && !seeking) $("#sn-prog").style.width = Math.min(100, c / d * 100) + "%"; } catch (e) { } }, 300);
    }).catch(() => showMsg("Nu s-a putut încărca playerul YouTube. Atinge ca să reîncerci.", true));
  }

  function begin() {
    if (startId && !all.some(x => x.id === startId)) all.push({ id: startId, title: "", ch: "", group: "", at: "" });
    view = pool(); idx = 0;
    if (startId) { const k = view.findIndex(x => x.id === startId); if (k > 0) idx = k; startId = ""; }
    $("#sn-chips").innerHTML = chipsHtml(); counter(); hideMsg();
    const v = view[idx]; $("#sn-ch").textContent = v.ch; $("#sn-tt").textContent = v.title; $("#sn-yt").href = (v.film || v.playlist ? "https://www.youtube.com/watch?v=" : "https://www.youtube.com/shorts/") + v.id;
    cmCount(); likeLoad();   // primul short nu trece prin go(): încărcăm aprecierile și numărul de comentarii aici
    makePlayer();
  }
  async function open(opts) {
    ensureOverlay();
    if (isOpen) return;
    lastOpts = opts || {};
    custom = opts && Array.isArray(opts.channels) && opts.channels.length ? opts.channels : null;
    clean = !!(opts && opts.clean); startId = (opts && opts.id) || "";
    ov.classList.toggle("sn-clean", clean);
    isOpen = true; ov.hidden = false; document.documentElement.classList.add("sn-lock"); setFeedPaused(true);
    errRun = 0; filter = "all"; loadInfo = ""; all = []; view = [];
    $("#sn-chips").innerHTML = ""; $("#sn-ch").textContent = ""; $("#sn-tt").textContent = ""; $("#sn-n").textContent = ""; $("#sn-prog").style.width = "0%";
    $("#sn-spin").classList.add("on"); hideMsg();
    chans = cfg();
    const seed = () => { if (startId && !all.some(x => x.id === startId)) all.push({ id: startId, title: "", ch: "", group: "", at: "" }); };
    if (!chans.length) { if (startId) { seed(); begin(); return; } showMsg("Nu sunt canale configurate. Administratorul le adaugă în config.js (shortsChannels)."); return; }
    const cached = readCache();
    if (cached) { all = cached; begin(); return; }
    let started = false;
    const last = readLast(!!custom);   // lista bună de data trecută: pornește imediat, cele noi se adaugă pe măsură ce sosesc
    let base = 0;
    if (!startId && last) { all = last.slice(); started = true; begin(); }
    base = all.length;
    if (startId) { seed(); started = true; begin(); }   // link primit: pornim shortul imediat, restul canalelor se încarcă în fundal
    if (!custom && !started && mainFeed.feedAll.length >= 4) { all = mainFeed.feedAll.slice(); started = true; begin(); }
    if (custom && !started && famFeed.feedAll.length >= 4) { all = famFeed.feedAll.slice(); started = true; begin(); }   // rândul de familie: pornim cu ce are deja   // pornim imediat cu ce are deja grila
    const my = ++loadGen;
    await loadInto(chans, all, () => my === loadGen && isOpen, (d, t) => {
      loadInfo = d < t ? "canale " + d + "/" + t : "";
      if (!started) { if (all.length >= 4) { started = true; begin(); } }
      else { refreshView(); counter(); }
    });
    if (!isOpen) return;
    loadInfo = "";
    if (all.length < 4 && last) { const ids = new Set(all.map(v => v.id)); all = all.concat(last.filter(v => !ids.has(v.id))); }   // link primit într-o zi fără răspuns de la YouTube
    const freshN = all.length - base;
    if (!started) { if (all.length) { started = true; begin(); } else { showMsg("Nu am găsit shorturi acum. Atinge ca să reîncerci.", true); return; } }
    else { refreshView(); counter(); }
    if (!custom) saveCache();
    if (freshN >= 4) saveLast(all, !!custom);   // se reînnoiește doar când YouTube a dat chiar lucruri noi
  }
  function close() {
    if (!isOpen) return; isOpen = false; gen++; clearInterval(tick); clearTimeout(stuckT); msStop();
    try { if (player && player.destroy) player.destroy(); } catch (e) { } player = null;
    const fr = $("#sn-frame"); if (fr && !$("#sn-player")) { const d = document.createElement("div"); d.id = "sn-player"; fr.insertBefore(d, fr.firstChild); }
    custom = null; clearPending(); document.documentElement.classList.remove("sn-fast"); cmClose(); ov.hidden = true; document.documentElement.classList.remove("sn-lock"); setFeedPaused(false);
    try { document.dispatchEvent(new Event("nika-short-closed")); } catch (e) { }
  }


  /* ---------------------------------------------------------
     GRILA DIN COMUNITATE: shorturi în rânduri de câte 3, sub caseta „Ce vrei să împarți…”.
     Rulează singure, fără sunet, în buclă. Atingi unul => ecran complet, doar videoul (cu sunet).
     render() din app.js reface tot #app la fiecare schimbare, iar un iframe mutat se reîncarcă.
     De aceea grila stă într-un element propriu (în afara lui #app), așezat peste „locul rezervat” #snf-slot.
     --------------------------------------------------------- */
  const FEED_N = 200, FEED_MIN = 3, MAX_LIVE = 3;   // 18 shorturi în rând, derulabil lateral; câte 3 se văd odată și doar cele vizibile rulează
  let feedPaused = false;

  // Alegere la întâmplare: câte unul de la canale diferite, fără cele arătate data trecută (ca să apară mereu altele)
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // Istoric: ce ai văzut deja în grilă (păstrat pe telefon), ca să nu se repete până nu s-au terminat toate
  function readSeen(SK) { try { return JSON.parse(localStorage.getItem(SK) || "[]"); } catch (e) { return []; } }
  function writeSeen(SK, a) { try { localStorage.setItem(SK, JSON.stringify(a.slice(-10000))); } catch (e) { } }
  function pickRandom(items, n, SK, cs) {
    let seen = readSeen(SK), avoid = new Set(seen);
    const fresh = items.filter(v => !avoid.has(v.id));
    if (!fresh.length) { seen = []; avoid = new Set(); }   // aproape tot a fost văzut: o luăm de la capăt
    const pool = seen.length ? items.filter(v => !avoid.has(v.id)) : items, by = new Map();
    pool.forEach(v => { if (!by.has(v.ch)) by.set(v.ch, []); by.get(v.ch).push(v); });
    const logoCh = new Set(cs.filter(c => c.logo && c.url).map(c => c.name));   // canalele cu logo apar o singură dată în rând (sigla e aceeași)
    const lists = shuffle([...by.entries()]).map(([k, l]) => logoCh.has(k) ? shuffle(l).slice(0, 1) : shuffle(l));
    const gr = new Set(cs.filter(c => c.group === "Greco-catolic").map(c => c.name));
    lists.sort((a, b) => gr.has(b[0] && b[0].ch) - gr.has(a[0] && a[0].ch));
    const out = [];
    for (let r = 0; out.length < n; r++) { let any = false; for (const l of lists) { if (l[r] && out.length < n) { out.push(l[r]); any = true; } } if (!any) break; }
    writeSeen(SK, seen.concat(out.map(v => v.id)));
    return out;
  }

  /* Un rând de shorturi = un „feed”. Sunt două: cel catolic (shortsChannels) și cel de familie (familyShortsChannels),
     fiecare cu locul lui rezervat în app.js (#snf-slot, #snf-slot-fam), cu cache, istoric și player propriu. */
  const feeds = [];
  function makeFeed(o) {
    const F = { o, feedDone: false, shownOnce: false, slotGone: true, feedAll: [], feed: [], feedStarted: false, host: null, hostIO: null };
    const chs = () => o.channels();
    const cfgOk = () => chs().filter(c => c && (/^(@[\w.\-]{3,60}|c\/[\w.\-]{3,60}|UC[\w-]{22})$/.test(c.handle || "") || /^PL[\w-]{10,}$/.test(c.playlist || "") || /^[^<>]{3,90}$/.test(c.query || "")));
    // Ultimele shorturi bune se păstrează pe telefon: dacă serverul sau YouTube nu răspunde, grila apare oricum
    function readStore(cs) { try { const x = JSON.parse(localStorage.getItem(o.storeKey) || "null"); if (x && Date.now() - x.t < 14 * 864e5 && Array.isArray(x.items) && x.items.length >= 1) { const have = new Set(x.items.map(v => v.ch)); if ((cs || []).every(c => have.has(c.name))) return x.items; } } catch (e) { } return null; }   // ignorat dacă s-au adăugat canale/playlisturi între timp
    function saveStore(items) { try { if (items && items.length >= 1) localStorage.setItem(o.storeKey, JSON.stringify({ t: Date.now(), items: items.slice(0, 5000) })); } catch (e) { } }
    // cache de sesiune propriu fiecărui rând (cheia CK e folosită de playerul mare)
    function readCacheF(cs) { try { const raw = sessionStorage.getItem(o.cacheKey); if (raw) { const x = JSON.parse(raw); if (x && Date.now() - x.t < TTL && x.sig === cs.map(c => c.handle || c.playlist || c.query || "").join(",") && x.items.length) return x.items; } } catch (e) { } return null; }
    function saveCacheF(items, cs) { try { if (items.length) sessionStorage.setItem(o.cacheKey, JSON.stringify({ t: Date.now(), sig: cs.map(c => c.handle || c.playlist || c.query || "").join(","), items })); } catch (e) { } }
    F.cfg = cfgOk;
    F.startFeed = function () {
      F.feedStarted = true;
      const cs = cfgOk(); if (!cs.length) return;
      const cached = o.shared ? readCache(cs) : readCacheF(cs);
      if (cached) { F.feedAll = cached; saveStore(cached); F.buildFeed(); return; }
      const stale = readStore(cs); let built = false;
      if (stale) { F.feedAll = stale.slice(); built = true; F.buildFeed(); }   // arătăm imediat ce știam de data trecută
      const fresh = [];
      loadInto(cs, fresh, () => true, (d, t) => { if (fresh.length % 100 < 20) saveStore(fresh); if (!built && d >= Math.min(POOL, t) && fresh.length >= FEED_MIN) { built = true; F.feedAll = fresh.slice(); F.buildFeed(); } })
        .then(() => {
          F.feedDone = true;
          if (fresh.length) { F.feedAll = fresh; if (o.shared) saveCache(fresh, cs); else saveCacheF(fresh, cs); saveStore(fresh); }
          if (!built || F.feed.length < Math.min(FEED_N, F.feedAll.length)) F.buildFeed();   // dacă s-au afișat mai puțin de 3, acum avem destule
        });
    };
    F.buildFeed = function () {
      const host = F.host; if (!host) return;   // grila se desenează abia când există locul ei; până atunci nu consumăm alegerile
      const cs = cfgOk();
      F.feed = pickRandom(F.feedAll, FEED_N, o.seenKey, cs); F.shownOnce = true;
      // Canalele cu logo + url în config (ex. Cugetări apologetice): în grilă apare doar sigla, iar atingerea duce direct la linkul canalului/playlistului
      const logoOf = v => { const c = cs.find(x => x.name === v.ch); return c && c.logo && /^https:\/\/(www\.)?youtube\.com\//.test(c.url || "") ? c : null; };
      host.innerHTML = F.feed.map(v => { const lg = logoOf(v); return lg
        ? `<a class="snf-tile snf-logo" href="${esc(lg.url)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(lg.name)} – YouTube"><img src="${esc(lg.logo)}" alt="" draggable="false"></a>`
        : `<div class="snf-tile" role="button" tabindex="0" data-id="${esc(v.id)}" aria-label="${esc(v.title || v.ch)}" style="background-image:url(https://i.ytimg.com/vi/${esc(v.id)}/hqdefault.jpg)"><div class="snf-hit"></div></div>`; }).join("");
      if (F.hostIO) F.hostIO.disconnect();
      F.hostIO = new IntersectionObserver(es => { es.forEach(e => { e.target._vis = e.isIntersecting; }); reconcile(); }, { rootMargin: "120px 0px" });
      host.querySelectorAll(".snf-tile").forEach(t => F.hostIO.observe(t));
      F.syncFeed();
    };
    F.buildHost = function () {
      const host = F.host = document.createElement("div"); host.className = "snf-host"; host.id = o.hostId; host.hidden = true;
      // Atingerea deschide shortul pe ecran complet, doar videoul. Rândul de familie își ia canalele din familyShortsChannels.
      const go = t => open({ id: t.dataset.id, clean: true, channels: o.openChannels ? cfgOk() : null });
      host.addEventListener("click", e => { const t = e.target.closest(".snf-tile"); if (t && !t.classList.contains("snf-logo")) { e.preventDefault(); go(t); } });
      host.addEventListener("keydown", e => { if (e.key !== "Enter" && e.key !== " ") return; const t = e.target.closest(".snf-tile"); if (t && !t.classList.contains("snf-logo")) { e.preventDefault(); go(t); } });
      document.body.appendChild(host);
      if (F.feedAll.length) F.buildFeed();
    };
    F.syncFeed = function () {
      const slot = document.getElementById(o.slotId);
      if (!slot || !cfgOk().length) { F.slotGone = true; if (F.host && !F.host.hidden) { F.host.hidden = true; reconcile(); } return; }
      const reappeared = F.slotGone && F.shownOnce; F.slotGone = false;   // wall-ul a revenit după ce a fost plecat: alegem altele
      if (!F.feedStarted) F.startFeed();
      if (!F.host) F.buildHost();
      const host = F.host; if (!host) return;
      if (reappeared && F.feedAll.length >= FEED_MIN) { F.buildFeed(); return; }
      if (!F.feed.length) {
        host.hidden = true;
        if (F.feedDone) {   // am terminat de încărcat și nu avem nimic: spunem asta, cu buton de reîncercare (și versiunea aplicației, ca să știm ce rulează)
          slot.style.height = "";
          if (slot.dataset.st !== "empty") { slot.dataset.st = "empty"; const b = (document.querySelector('meta[name="nika-build"]') || {}).content || "?"; slot.innerHTML = `<button type="button" class="snf-note" data-snf-retry="${o.id}">Shorturile nu s-au putut încărca acum. Atinge ca să reîncerci.<small>NIKA v${esc(b)}</small></button>`; }
        } else slot.style.height = "0px";
        return;
      }
      if (slot.dataset.st === "empty") { slot.dataset.st = ""; slot.innerHTML = ""; }
      const wasHidden = host.hidden; host.hidden = false;
      const r = slot.getBoundingClientRect();
      host.style.left = (r.left + window.scrollX) + "px"; host.style.top = (r.top + window.scrollY) + "px"; host.style.width = r.width + "px";
      const h = host.offsetHeight;
      if (Math.abs((parseFloat(slot.style.height) || 0) - h) > 0.5) slot.style.height = h + "px";
      if (wasHidden) reconcile();
    };
    F.retry = function () {
      F.feedStarted = false; F.feedDone = false; F.feedAll = []; F.feed = [];
      try { localStorage.removeItem(o.storeKey); sessionStorage.removeItem(o.shared ? CK : o.cacheKey); } catch (x) { }
      const sl = document.getElementById(o.slotId); if (sl) { sl.dataset.st = ""; sl.innerHTML = ""; sl.style.height = "0px"; }
    };
    feeds.push(F); return F;
  }
  const mainFeed = makeFeed({ id: "main", slotId: "snf-slot", hostId: "snf-host", channels: () => (window.IMPREUNA_CONFIG || {}).shortsChannels || [], storeKey: "nika-snf-store-nika10", seenKey: "nika-snf-seen", cacheKey: CK, shared: true });
  const famFeed = makeFeed({ id: "fam", slotId: "snf-slot-fam", hostId: "snf-host-fam", channels: () => (window.IMPREUNA_CONFIG || {}).familyShortsChannels || [], storeKey: "nika-snf-store-fam1", seenKey: "nika-snf-seen-fam", cacheKey: "nika-snf-cache-fam1", openChannels: true });
  const feedAllMain = () => mainFeed.feedAll;

  // Tile-ul arată doar miniatura până când videoul chiar rulează, ca să nu se vadă butonul și sigla YouTube dinaintea pornirii
  function live(t, on) {
    if (on && !t._pl && !t._mk) {
      t._mk = true;
      const id = t.dataset.id, d = document.createElement("div"); t.insertBefore(d, t.firstChild);
      loadApi().then(() => {
        if (!t._mk || !d.parentNode) return;
        const show = f => { try { const i = t._pl && t._pl.getIframe && t._pl.getIframe(); if (i) i.classList.toggle("on", f); } catch (e) { } };
        t._pl = new YT.Player(d, {
          host: "https://www.youtube-nocookie.com", width: "100%", height: "100%", videoId: id,
          playerVars: { autoplay: 1, mute: 1, controls: 0, loop: 1, playlist: id, playsinline: 1, modestbranding: 1, rel: 0, disablekb: 1, fs: 0, iv_load_policy: 3, origin: location.origin },
          events: {
            onReady: e => { try { e.target.mute(); e.target.playVideo(); const i = e.target.getIframe(); i.tabIndex = -1; i.setAttribute("aria-hidden", "true"); } catch (x) { } },
            onStateChange: e => { if (e.data === 1) show(true); else if (e.data === 0) { try { e.target.playVideo(); } catch (x) { } } else if (e.data !== 3) show(false); },
            onError: () => show(false)
          }
        });
      }).catch(() => { t._mk = false; });
    } else if (!on && (t._pl || t._mk)) {
      t._mk = false;
      try { if (t._pl && t._pl.destroy) t._pl.destroy(); } catch (e) { }
      t._pl = null;
      t.querySelectorAll("iframe,div:not(.snf-hit)").forEach(x => x.remove());
    }
  }
  function reconcile() {
    feeds.forEach(F => {
      const host = F.host; if (!host) return;
      const ok = !host.hidden && !feedPaused && !document.hidden; let n = 0;
      host.querySelectorAll(".snf-tile").forEach(t => { if (t.classList.contains("snf-logo")) return; const want = ok && t._vis && n < MAX_LIVE; if (want) n++; live(t, want); });
    });
  }
  function setFeedPaused(p) { feedPaused = p; reconcile(); }
  function syncFeed() { feeds.forEach(F => F.syncFeed()); }
  const queueSync = () => { if (!queueSync.raf) queueSync.raf = requestAnimationFrame(() => { queueSync.raf = 0; syncFeed(); }); };
  function initFeed() {
    const app = document.getElementById("app") || document.body;
    new MutationObserver(queueSync).observe(app, { childList: true, subtree: true });
    window.addEventListener("resize", queueSync); window.addEventListener("orientationchange", queueSync);
    document.addEventListener("visibilitychange", reconcile);
    setInterval(() => { if (feeds.some(F => F.host && !F.host.hidden)) syncFeed(); }, 500);   // plasă de siguranță: dacă se mută ceva deasupra fără să se refacă DOM-ul
    queueSync();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initFeed); else initFeed();

  document.addEventListener("click", e => {
    const r = e.target.closest && e.target.closest("[data-snf-retry]"); if (!r) return;
    e.preventDefault(); const F = feeds.find(x => x.o.id === r.dataset.snfRetry) || mainFeed; F.retry();
    queueSync();
  });
  document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-shorts-open]"); if (b) { e.preventDefault(); open(); } });
  // Link primit: …/?short=ID. Pornește IMEDIAT, pe ecran complet, fără să aștepte aplicația (sigla, pagina principală, actualizarea).
  // ID-ul rămâne reținut până închizi shortul, ca să nu se piardă dacă aplicația se reîncarcă între timp (actualizare).
  const PK = "nika-pending-short";
  function pendingShort() { try { const v = sessionStorage.getItem(PK); return v && /^[\w-]{11}$/.test(v) ? v : ""; } catch (e) { return ""; } }
  function clearPending() { try { sessionStorage.removeItem(PK); } catch (e) { } }
  try {
    const u = new URL(location.href), sid = u.searchParams.get("short");
    if (sid && /^[\w-]{11}$/.test(sid)) {
      u.searchParams.delete("short"); history.replaceState(history.state, "", u.pathname + u.search + u.hash);
      try { sessionStorage.setItem(PK, sid); } catch (e) { }
    }
  } catch (e) { }
  function afterAppReady() {   // când aplicația e gata: dacă ai cont, la închidere ajungi în Comunitate; apoi aflăm comentariile și aprecierile
    let tries = 0;
    const t = setInterval(() => {
      if (++tries > 100) return clearInterval(t);
      const A = window.NikaApp, sc = A && A.screen && A.screen();
      if (sc !== "app" && sc !== "auth") return;
      clearInterval(t);
      if (sc === "app" && A.loggedIn()) { try { A.goWall(); } catch (e) { } }
      if (isOpen) { cmCount(); likeLoad(); }
    }, 300);
  }
  const sidNow = pendingShort();
  if (sidNow) {
    try { open({ id: sidNow, clean: true }); afterAppReady(); setTimeout(clearPending, 20000); }
    catch (e) { document.documentElement.classList.remove("sn-fast"); }
  }
  window.NikaShorts = { open, close, isOpen: () => isOpen, pending: () => !!pendingShort(), back: () => { if (cmClose()) return true; close(); return true; } };
})();
