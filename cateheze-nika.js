/* =========================================================
   CATEHEZE NIKA – cateheze video non-stop de pe canale YouTube românești (greco-catolice și romano-catolice).
   Se pornește din Resurse > Cateheze (buton cu data-cat-open). Un videoclip se termină => începe următorul, singur.
   Cu „← Înapoi” playerul se micșorează într-o bară jos și continuă să meargă când te muți în alte secțiuni.
   Canalele: window.IMPREUNA_CONFIG.catehezeChannels = [{ name, handle, group }]. Listele vin prin /yt-shorts?k=lf (worker).
   ========================================================= */
(function () {
  const POOL = 4, TO = 9000; let PER_CH = 12, custom = null, curKey = "", startV = null, shareId = "";
  let ov, player = null, apiP = null, all = [], view = [], idx = -1, isOpen = false, mini = false, started = false;
  let filter = "all", chans = [], loadGen = 0, loading = false, errRun = 0, tick = null;
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const $ = s => ov && ov.querySelector(s);
  const cfg = () => (custom || (window.IMPREUNA_CONFIG || {}).catehezeChannels || []).filter(c => c && /^(@[\w.\-]{3,60}|c\/[\w.\-]{3,60}|UC[\w-]{22})$/.test(c.handle || ""));
  const navH = () => { const n = document.querySelector("nav.nav"); return n ? n.offsetHeight : 0; };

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

  // Încarcă câteva canale odată; videoclipurile apar pe măsură ce vin.
  async function loadAll() {
    const g = ++loadGen; loading = true; all = []; paintMsg("Se încarcă cateheze…");
    const cs = chans.slice(), per = cs.map(() => []);
    let next = 0, done = 0;
    const worker = async () => {
      while (next < cs.length && g === loadGen) {
        const k = next++, c = cs[k]; let items = [];
        for (let a = 0; a < 2 && !items.length; a++) {
          if (a) await new Promise(r => setTimeout(r, 1200));
          try {
            const ac = new AbortController(), t = setTimeout(() => ac.abort(), TO);
            const r = await fetch("/yt-shorts?k=lf&c=" + encodeURIComponent(c.handle), { credentials: "omit", signal: ac.signal }); clearTimeout(t);
            if (r.ok) { const j = await r.json(); items = (j.items || []).slice(0, PER_CH).map(v => ({ id: v.id, title: v.title || "", ch: c.name || j.name || "", group: c.group || "", at: v.published || "" })); if (!(j.items || []).length) break; }
          } catch (e) { }
        }
        per[k] = items; done++;
        if (g !== loadGen) return;
        // amestecă canalele: pe rând câte unul de la fiecare (cele mai noi întâi)
        const merged = [], max = Math.max(0, ...per.map(p => p.length));
        for (let i = 0; i < max; i++) per.forEach(p => { if (p[i]) merged.push(p[i]); });
        all = merged; applyFilter(true);
      }
    };
    await Promise.all(Array.from({ length: Math.min(POOL, cs.length) }, worker));
    if (g !== loadGen) return;
    loading = false;
    if (!all.length) paintMsg("Nu am putut încărca cateheze acum. Verifică conexiunea și încearcă din nou.", true);
  }

  function groups() { const s = []; all.forEach(v => { if (v.group && !s.includes(v.group)) s.push(v.group); }); return s; }
  function paintChips() {
    const gs = groups(); const h = gs.length > 1 ? ["all"].concat(gs) : [];
    $("#cn-chips").innerHTML = h.map(x => `<button type="button" class="cn-chip" data-chip="${esc(x)}" aria-pressed="${x === filter}">${x === "all" ? "Toate" : esc(x)}</button>`).join("");
  }
  function applyFilter(keepCurrent) {
    const curId = idx >= 0 && view[idx] ? view[idx].id : "";
    if (startV && !all.some(v => v.id === startV.id)) all = [{ id: startV.id, title: startV.title || "Episod distribuit", ch: (custom && custom[0] && custom[0].name) || "", group: "", at: "" }].concat(all);
    view = filter === "all" ? all.slice() : all.filter(v => v.group === filter);
    if (keepCurrent && curId) { const i = view.findIndex(v => v.id === curId); idx = i; }
    paintChips(); paintList();
    if (!started && view.length && isOpen) { started = true; const si = startV ? view.findIndex(v => v.id === startV.id) : -1; go(si > 0 ? si : 0); }
  }
  function setFilter(f) { filter = f; idx = -1; applyFilter(false); if (view.length) { started = true; go(0); } }

  function paintMsg(t, retry) {
    const m = $("#cn-msg"); if (!m) return; m.hidden = !t;
    m.innerHTML = t ? esc(t) + (retry ? `<br><button type="button" class="cn-btn" data-cn="retry">Reîncearcă</button>` : "") : "";
  }
  function paintList() {
    const l = $("#cn-list"); if (!l) return;
    l.innerHTML = view.map((v, i) => `<button type="button" class="cn-item${i === idx ? " on" : ""}" data-cn="play" data-i="${i}"><img src="https://i.ytimg.com/vi/${esc(v.id)}/mqdefault.jpg" alt="" loading="lazy"><span><b>${esc(v.title)}</b><small>${esc(v.ch)}${v.group ? " · " + esc(v.group) : ""}</small></span></button>`).join("");
    const on = l.querySelector(".cn-item.on"); if (on && on.scrollIntoView) { try { on.scrollIntoView({ block: "nearest" }); } catch (e) { } }
  }
  function paintInfo() {
    const v = view[idx]; if (!v) return;
    $("#cn-ch").textContent = v.ch; $("#cn-tt").textContent = v.title;
    $("#cn-yt").href = "https://www.youtube.com/watch?v=" + encodeURIComponent(v.id);
    $("#cn-mt").textContent = v.title; $("#cn-mc").textContent = v.ch;
  }

  function ensureOverlay() {
    if (ov) return;
    ov = document.createElement("div"); ov.id = "cn-overlay"; ov.hidden = true;
    ov.setAttribute("role", "dialog"); ov.setAttribute("aria-label", "Cateheze non-stop");
    ov.innerHTML = `<div class="cn-top"><button class="cn-back" type="button" data-cn="min">← Înapoi</button><div class="cn-chips" id="cn-chips"></div></div>
      <div class="cn-stage"><div class="cn-frame"><div id="cn-player"></div></div></div>
      <div class="cn-info"><div class="cn-ch" id="cn-ch"></div><div class="cn-tt" id="cn-tt"></div>
        <div class="cn-ctl"><button type="button" class="cn-btn" data-cn="prev">⏮ Anterior</button><button type="button" class="cn-btn" data-cn="next">Următorul ⏭</button><button type="button" class="cn-btn" data-cn="share" hidden>Distribuie</button><a id="cn-yt" target="_blank" rel="noopener">YouTube ↗</a></div></div>
      <div class="cn-list" id="cn-list"></div>
      <div class="cn-msg" id="cn-msg" hidden></div>
      <div class="cn-mini"><button type="button" class="cn-mtxt" data-cn="max" aria-label="Deschide catehezele"><b id="cn-mc"></b><span id="cn-mt"></span></button><button type="button" class="cn-mbtn" data-cn="next" aria-label="Următorul">⏭</button><button type="button" class="cn-mbtn" data-cn="stop" aria-label="Oprește">■</button></div>`;
    document.body.appendChild(ov);
    ov.addEventListener("click", e => {
      const c = e.target.closest("[data-chip]"); if (c) return setFilter(c.dataset.chip);
      const b = e.target.closest("[data-cn]"); if (!b) return;
      const a = b.dataset.cn;
      if (a === "min") minimize(); else if (a === "max") maximize(); else if (a === "stop") stop();
      else if (a === "next") go(idx + 1); else if (a === "prev") go(idx - 1);
      else if (a === "play") go(parseInt(b.dataset.i, 10));
      else if (a === "retry") { loadAll(); }
      else if (a === "share") { const v = view[idx]; if (v && shareId && window.NikaFamilie && window.NikaFamilie.shareLink) window.NikaFamilie.shareLink(shareId, { v: v.id, t: v.title }); }
    });
  }

  function onState(e) {
    const S = window.YT && window.YT.PlayerState; if (!S) return;
    if (e.data === S.ENDED) go(idx + 1);
    else if (e.data === S.PLAYING) errRun = 0;
  }
  function onError() { if (++errRun > 5) { paintMsg("Nu pot reda acum cateheza. Încearcă mai târziu.", true); return; } setTimeout(() => go(idx + 1), 600); }

  async function go(i) {
    if (!view.length) return;
    if (i >= view.length) i = 0; if (i < 0) i = view.length - 1;
    idx = i; const v = view[idx]; paintMsg(""); paintInfo(); paintList();
    try { await loadApi(); } catch (e) { return paintMsg("YouTube nu răspunde. Verifică conexiunea.", true); }
    if (!ov) return;
    if (player && player.loadVideoById) { try { player.loadVideoById(v.id); return; } catch (e) { } }
    player = new window.YT.Player("cn-player", {
      videoId: v.id,
      playerVars: { autoplay: 1, playsinline: 1, rel: 0, modestbranding: 1, controls: 1, fs: 1, origin: location.origin },
      events: { onReady: ev => { try { ev.target.playVideo(); } catch (e) { } }, onStateChange: onState, onError }
    });
  }

  function lock(on) { document.documentElement.classList.toggle("cn-lock", !!on); }
  // open() = Cateheze din config; open({ channels:[{name,handle,group}], title, per }) = alt set de canale (ex. emisiuni din „Viața de familie”), același player cu Următorul/Anterior.
  function resetSet() {
    loadGen++; loading = false; started = false; idx = -1; all = []; view = []; filter = "all";
    try { if (player && player.destroy) player.destroy(); } catch (e) { } player = null;
    if (ov) { const f = ov.querySelector(".cn-frame"); if (f) f.innerHTML = '<div id="cn-player"></div>'; const l = $("#cn-list"); if (l) l.innerHTML = ""; }
  }
  function open(opts) {
    ensureOverlay();
    const key = opts && Array.isArray(opts.channels) ? JSON.stringify(opts.channels) : "";
    if (key !== curKey) { resetSet(); curKey = key; custom = key ? opts.channels : null; PER_CH = key ? Math.min(15, (opts && opts.per) || 15) : 12; ov.setAttribute("aria-label", (opts && opts.title) || "Cateheze non-stop"); }
    startV = opts && opts.start && /^[\w-]{11}$/.test(opts.start.id || "") ? opts.start : null; shareId = (opts && opts.shareId) || (key ? shareId : "");
    { const sb = ov.querySelector('[data-cn="share"]'); if (sb) sb.hidden = !shareId; }
    chans = cfg();
    if (!chans.length) { ov.hidden = false; isOpen = true; mini = false; ov.classList.remove("cn-mini-on"); paintMsg("Nu e nicio sursă de cateheze setată în config.js."); return; }
    isOpen = true; mini = false; ov.classList.remove("cn-mini-on"); ov.hidden = false; ov.style.bottom = ""; lock(true);
    if (location.hash !== "#cateheze") history.replaceState(null, "", "#cateheze");
    if (!all.length && !loading) { started = false; idx = -1; loadAll(); }
    else if (!started && view.length) { started = true; const si = startV ? view.findIndex(v => v.id === startV.id) : -1; go(si > 0 ? si : 0); }
    else if (startV && view.length) { const si = view.findIndex(v => v.id === startV.id); if (si >= 0) go(si); else { all = [{ id: startV.id, title: startV.title || "Episod distribuit", ch: "", group: "", at: "" }].concat(all); applyFilter(false); go(0); } }
    paintChips(); paintList();
  }
  function minimize() {
    if (!ov || !isOpen) return;
    isOpen = false; mini = true; lock(false);
    ov.classList.add("cn-mini-on"); ov.style.bottom = (navH() + 10) + "px";
    if (location.hash === "#cateheze") history.replaceState(null, "", location.pathname + location.search);
  }
  function maximize() { if (!ov) return; isOpen = true; mini = false; ov.classList.remove("cn-mini-on"); ov.style.bottom = ""; lock(true); }
  function stop() {
    loadGen++; loading = false; started = false; idx = -1; isOpen = false; mini = false; lock(false);
    try { if (player && player.destroy) player.destroy(); } catch (e) { } player = null;
    if (ov) { ov.hidden = true; ov.classList.remove("cn-mini-on"); const f = ov.querySelector(".cn-frame"); if (f && !f.querySelector("#cn-player")) f.innerHTML = '<div id="cn-player"></div>'; }
    if (location.hash === "#cateheze") history.replaceState(null, "", location.pathname + location.search);
    try { document.dispatchEvent(new Event("nika-short-closed")); } catch (e) { }
  }

  document.addEventListener("click", e => {
    const o = e.target.closest && e.target.closest("[data-cat-open]");
    if (o) { e.preventDefault(); if (mini) maximize(); else open(); }
  });
  // un tab din bara de jos / de sus micșorează playerul; el continuă în colț
  document.addEventListener("click", e => {
    const b = e.target.closest && e.target.closest("nav.nav button, .top-actions .hbtn");
    if (b && isOpen) minimize();
  }, true);
  // dacă bara de jos își schimbă înălțimea, ține mini-playerul deasupra ei
  tick = setInterval(() => { if (mini && ov) ov.style.bottom = (navH() + 10) + "px"; }, 1500);

  window.NikaCateheze = { open, close: minimize, back: minimize, isOpen: () => isOpen, isMini: () => mini, stop };
})();
