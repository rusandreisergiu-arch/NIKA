/* =========================================================
   REȚEAUA NIKA (UCN) · canal General + canale private, mesaje în timp real
   - Se încarcă ÎNAINTE de app.js (defer, în ordine); folosește clientul Supabase al aplicației (NikaApp.api().sb),
     nu creează o a doua sesiune de autentificare.
   - Ecran peste aplicație (ca Biblioteca), deschis din butonul „Rețea” din antet.
   - Mesajele se scriu mai întâi pe telefon (IndexedDB) și se trimit când există internet, fără duplicate
     (client_message_id + unique în baza de date).
   - Necesită supabase/ucn.sql rulat în Supabase.
   ========================================================= */
(function () {
  "use strict";
  if (window.NikaUCN) return;

  const GENERAL = "00000000-0000-4000-8000-000000000001";
  const DB_NAME = "NIKA_UCN", STORE = "outbox";
  const MAXLEN = 4000, LIMIT = 100;
  const PERMANENT = ["42501", "23514", "23503", "22P02", "22001"];   // erori care nu se rezolvă prin retrimitere

  const st = {
    ov: null, open: false, sb: null, uid: null, chan: GENERAL, chans: [], sub: null, gen: 0,
    names: {}, flushing: false, subscribedOnce: false, picking: false, blocked: false
  };
  const $ = s => st.ov && st.ov.querySelector(s);
  const A = () => { try { return window.NikaApp && window.NikaApp.api ? window.NikaApp.api() : null; } catch (e) { return null; } };
  const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : "xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx".replace(/[x]/g, () => ((Math.random() * 16) | 0).toString(16)));
  const hhmm = iso => { try { return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }); } catch (e) { return ""; } };

  function nameOf(id) {
    let n = "";
    try { const a = A(); n = a && a.nameOf ? a.nameOf(id) : ""; } catch (e) { }
    if (n && n !== "Membru") return n;
    return st.names[id] || "Membru";
  }

  // ---------- Coada locală de mesaje (IndexedDB, cu rezervă în memorie) ----------
  const mem = new Map();
  let dbp = null;
  function db() {
    if (dbp) return dbp;
    dbp = new Promise((res, rej) => {
      if (!window.indexedDB) return rej(new Error("no-idb"));
      const r = indexedDB.open(DB_NAME, 1);
      r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(STORE)) r.result.createObjectStore(STORE, { keyPath: "local_id" }); };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    dbp.catch(() => { dbp = null; });
    return dbp;
  }
  function idb(mode, fn) {
    return db().then(d => new Promise((res, rej) => {
      const t = d.transaction(STORE, mode); let out;
      try { out = fn(t.objectStore(STORE)); } catch (e) { return rej(e); }
      t.oncomplete = () => res(out && "result" in out ? out.result : undefined);
      t.onerror = t.onabort = () => rej(t.error);
    }));
  }
  const obPut = m => { mem.set(m.local_id, m); return idb("readwrite", s => s.put(m)).catch(() => { }); };
  const obDel = id => { mem.delete(id); return idb("readwrite", s => s.delete(id)).catch(() => { }); };
  const obAll = () => idb("readonly", s => s.getAll()).then(r => r || [], () => Array.from(mem.values()));

  // ---------- Copie locală: canalele și ultimele mesaje se pot citi fără internet ----------
  const OFFTXT = "Fără internet · se afișează mesajele salvate; ce scrii se trimite la reconectare";
  const ck = () => "ucn-cache:" + st.uid;
  function cget() { try { return JSON.parse(localStorage.getItem(ck()) || "{}"); } catch (e) { return {}; } }
  function cput(k, v) { try { const c = cget(); c[k] = v; localStorage.setItem(ck(), JSON.stringify(c)); } catch (e) { } }
  const isNet = e => !!e && !e.code && /fetch|network|load failed|timeout/i.test(e.message || "");

  // ---------- Ecranul ----------
  function build() {
    const ov = st.ov = document.createElement("div");
    ov.className = "ucn-root"; ov.hidden = true; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-label", "Rețeaua NIKA");
    ov.innerHTML =
      '<div class="ucn-top"><button type="button" class="ucn-x" data-u="close" aria-label="Închide">✕</button>' +
      '<div class="ucn-ttl"><b>Rețeaua NIKA</b><span class="ucn-st" aria-live="polite">Se conectează…</span></div>' +
      '<button type="button" class="ucn-new" data-u="new">+ Canal</button></div>' +
      '<div class="ucn-chans" role="tablist" aria-label="Canale"></div>' +
      '<div class="ucn-off"><span class="ucn-offt"></span><button type="button" data-u="off"></button></div>' +
      '<div class="ucn-msgs" role="log" aria-live="polite"></div>' +
      '<form class="ucn-form" autocomplete="off"><input type="text" maxlength="' + MAXLEN + '" placeholder="Scrie un mesaj…" aria-label="Mesaj" enterkeyhint="send"><button type="submit">Trimite</button></form>' +
      '<div class="ucn-sheet" hidden><div class="ucn-card"><h3>Canal privat nou</h3>' +
      '<label>Numele canalului<input type="text" class="ucn-cname" maxlength="60" placeholder="ex. Grupa de tineri"></label>' +
      '<label>Membri<input type="search" class="ucn-find" placeholder="Caută după nume"></label>' +
      '<div class="ucn-people" role="group" aria-label="Membri"></div>' +
      '<p class="ucn-err" role="alert"></p>' +
      '<div class="ucn-btns"><button type="button" data-u="cancel">Anulează</button><button type="button" class="pri" data-u="create">Creează</button></div></div></div>';
    document.body.appendChild(ov);

    ov.addEventListener("click", e => {
      const b = e.target.closest("[data-u]"); if (!b) return;
      const k = b.dataset.u;
      if (k === "close") close();
      else if (k === "new") openPicker();
      else if (k === "cancel") closePicker();
      else if (k === "create") createChannel(b);
      else if (k === "chan") switchChannel(b.dataset.id);
      else if (k === "off") { close(); try { window.NikaOffline && window.NikaOffline.open(); } catch (x) { } }
    });
    ov.querySelector(".ucn-form").addEventListener("submit", e => {
      e.preventDefault();
      const inp = e.target.querySelector("input"), t = inp.value;
      if (!t.trim() || st.blocked) return;
      inp.value = ""; send(t);
    });
    ov.querySelector(".ucn-find").addEventListener("input", renderPeople);
  }

  // Anunț: comunicarea directă între telefoane (fără internet) există doar în aplicația Android
  function offBar() {
    const t = $(".ucn-offt"), b = $('[data-u="off"]'); if (!t || !b) return;
    let native = false;
    try { native = !!(window.NikaOffline && window.NikaOffline.status && window.NikaOffline.status().native); } catch (e) { }
    t.textContent = native
      ? "📡 Fără internet poți comunica direct cu telefoanele apropiate (Bluetooth / Wi-Fi direct)."
      : "📡 Comunicarea fără internet funcționează doar în aplicația Android NIKA. Pe site, Rețeaua are nevoie de internet.";
    b.textContent = native ? "Deschide" : "Aplicația Android";
  }
  function setStatus(t) { const el = $(".ucn-st"); if (el) el.textContent = t; }
  function notice(t) {
    const m = $(".ucn-msgs"); if (!m) return;
    m.innerHTML = ""; const d = document.createElement("div"); d.className = "ucn-empty"; d.textContent = t; m.appendChild(d);
  }
  function lock(on, text) {
    st.blocked = on;
    const f = $(".ucn-form"); if (!f) return;
    f.querySelector("input").disabled = on; f.querySelector("button").disabled = on;
    if (on && text) notice(text);
  }
  function friendly(e) {
    const msg = (e && e.message) || "";
    if (e && (e.code === "PGRST205" || e.code === "42P01" || /schema cache|does not exist|ucn_/i.test(msg))) return "Rețeaua nu este activată încă pe server. Administratorul trebuie să ruleze supabase/ucn.sql în Supabase.";
    try { const a = A(); if (a && a.errText) return a.errText(e, "Nu s-a putut încărca."); } catch (x) { }
    return "Nu s-a putut încărca. Verifică internetul și încearcă din nou.";
  }

  // ---------- Canale ----------
  async function loadChannels() {
    const { data, error } = await st.sb.from("ucn_channels").select("id,name,channel_type,created_at").order("created_at", { ascending: true });
    if (error) throw error;
    st.chans = data || [];
    cput("chans", st.chans);
    renderChannels();
  }
  function renderChannels() {
    const box = $(".ucn-chans"); if (!box) return;
    box.innerHTML = "";
    st.chans.forEach(c => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "ucn-chan" + (c.id === st.chan ? " on" : "");
      b.dataset.u = "chan"; b.dataset.id = c.id; b.setAttribute("role", "tab"); b.setAttribute("aria-selected", c.id === st.chan ? "true" : "false");
      b.textContent = (c.channel_type === "general" ? "🌐 " : "🔒 ") + c.name;
      box.appendChild(b);
    });
  }
  async function switchChannel(id) {
    if (!id) return;
    st.chan = id; const gen = ++st.gen;
    unsub(); renderChannels(); notice("Se încarcă…");
    try {
      await loadMessages(gen, false);
      if (gen !== st.gen) return;
      subscribe();
    } catch (e) {
      if (gen !== st.gen) return;
      if (isNet(e) || !navigator.onLine) { await showCached(id); subscribe(); } else notice(friendly(e));
    }
  }

  // ---------- Mesaje ----------
  function isBlocked(id) {
    try { const a = A(); return !!(a && a.blocks && a.blocks.has && id !== st.uid && a.blocks.has(id)); } catch (e) { return false; }
  }
  const esc = s => (window.CSS && CSS.escape) ? CSS.escape(s) : String(s).replace(/[^\w-]/g, "\\$&");

  function addMsg(m, pending) {
    const box = $(".ucn-msgs"); if (!box || !m) return;
    if (m.channel_id && m.channel_id !== st.chan) return;
    if (isBlocked(m.sender_id)) return;
    const empty = box.querySelector(".ucn-empty"); if (empty) empty.remove();
    const cid = m.client_message_id || "";
    let el = null;
    if (m.id) el = box.querySelector('[data-id="' + esc(m.id) + '"]');
    if (!el && cid) el = box.querySelector('[data-cid="' + esc(cid) + '"]');
    if (el) {   // același mesaj (ecoul din timp real al unui mesaj trimis de noi): doar îl marcăm ca trimis
      if (m.id && !pending) { el.dataset.id = m.id; el.classList.remove("pend", "fail"); const s = el.querySelector(".ucn-t"); if (s) s.textContent = hhmm(m.created_at); }
      return;
    }
    const mine = m.sender_id === st.uid;
    const near = box.scrollHeight - box.scrollTop - box.clientHeight < 140;
    el = document.createElement("div");
    el.className = "ucn-m" + (mine ? " mine" : "") + (pending ? " pend" : "");
    if (m.id) el.dataset.id = m.id; if (cid) el.dataset.cid = cid;
    const who = document.createElement("small"); who.textContent = mine ? "Tu" : nameOf(m.sender_id);
    const body = document.createElement("div"); body.className = "ucn-b"; body.textContent = m.content || "";
    const t = document.createElement("span"); t.className = "ucn-t"; t.textContent = pending ? "se trimite…" : hhmm(m.created_at);
    el.append(who, body, t); box.appendChild(el);
    if (mine || near) box.scrollTop = box.scrollHeight;
  }

  async function loadMessages(gen, merge) {
    const { data, error } = await st.sb.from("ucn_messages")
      .select("id,channel_id,sender_id,content,created_at,client_message_id")
      .eq("channel_id", st.chan).order("created_at", { ascending: false }).limit(LIMIT);   // ultimele 100, nu primele
    if (error) throw error;
    if (gen !== st.gen) return;
    const rows = (data || []).slice().reverse();
    cput("m:" + st.chan, rows);
    const box = $(".ucn-msgs");
    if (!merge) box.innerHTML = "";
    rows.forEach(r => addMsg(r, false));
    await renderPending();
  }
  async function renderPending() {
    const box = $(".ucn-msgs");
    (await obAll()).filter(m => m.sender_id === st.uid && m.channel_id === st.chan)
      .sort((a, b) => (a.created_at < b.created_at ? -1 : 1))
      .forEach(m => addMsg({ id: null, client_message_id: m.local_id, channel_id: m.channel_id, sender_id: m.sender_id, content: m.content, created_at: m.created_at }, true));
    if (!box.children.length) notice("Nu există mesaje încă. Scrie primul mesaj.");
  }
  async function showCached(id) {   // fără internet: ultimele mesaje salvate pe telefon
    const rows = cget()["m:" + id] || [], box = $(".ucn-msgs");
    box.innerHTML = ""; rows.forEach(r => addMsg(r, false));
    await renderPending(); setStatus(OFFTXT);
  }

  async function send(text) {
    const m = { local_id: uuid(), channel_id: st.chan, sender_id: st.uid, content: String(text).trim().slice(0, MAXLEN), created_at: new Date().toISOString() };
    if (!m.content) return;
    await obPut(m);   // întâi pe telefon, apoi pe rețea
    addMsg({ id: null, client_message_id: m.local_id, channel_id: m.channel_id, sender_id: m.sender_id, content: m.content, created_at: m.created_at }, true);
    flush();
  }

  function mark(cid, cls, label) {
    if (!st.ov) return;
    const el = st.ov.querySelector('[data-cid="' + esc(cid) + '"]'); if (!el) return;
    el.classList.remove("pend", "fail"); if (cls) el.classList.add(cls);
    const t = el.querySelector(".ucn-t"); if (t && label) t.textContent = label;
  }

  async function flush() {
    if (st.flushing || !st.sb || !st.uid || !navigator.onLine) return;
    st.flushing = true;
    try {
      const all = (await obAll()).filter(m => m.sender_id === st.uid).sort((a, b) => (a.created_at < b.created_at ? -1 : 1));
      for (const m of all) {
        const { error } = await st.sb.from("ucn_messages").insert({ channel_id: m.channel_id, sender_id: m.sender_id, content: m.content, message_type: "text", client_message_id: m.local_id });
        if (!error || error.code === "23505") { await obDel(m.local_id); mark(m.local_id, "", hhmm(m.created_at)); }   // 23505 = era deja trimis
        else if (PERMANENT.includes(error.code)) { await obDel(m.local_id); mark(m.local_id, "fail", "nu s-a trimis"); }
        else break;   // fără internet / eroare trecătoare: rămâne în coadă
      }
    } catch (e) { } finally { st.flushing = false; }
  }

  // ---------- Timp real ----------
  function unsub() { if (st.sub && st.sb) { try { st.sb.removeChannel(st.sub); } catch (e) { } } st.sub = null; st.subscribedOnce = false; }
  function subscribe() {
    const ch = st.chan, gen = st.gen;
    st.sub = st.sb.channel("ucn:" + ch)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "ucn_messages", filter: "channel_id=eq." + ch }, p => { if (gen === st.gen) addMsg(p.new, false); })
      .subscribe(s => {
        if (gen !== st.gen) return;
        setStatus(s === "SUBSCRIBED" ? "Conectat" : s === "CLOSED" ? "Deconectat" : "Se reconectează…");
        if (s === "SUBSCRIBED") {
          if (st.subscribedOnce) loadMessages(gen, true).catch(() => { });   // recuperăm ce s-a pierdut cât am fost deconectați
          st.subscribedOnce = true; flush();
        }
      });
  }

  // ---------- Canal privat nou ----------
  let people = [], picked = new Set();
  async function openPicker() {
    if (st.blocked) return;
    st.picking = true; picked = new Set();
    $(".ucn-sheet").hidden = false; $(".ucn-cname").value = ""; $(".ucn-find").value = ""; $(".ucn-err").textContent = "";
    $(".ucn-people").innerHTML = '<p class="ucn-empty">Se încarcă membrii…</p>';
    try {
      const { data, error } = await st.sb.from("profiles").select("id,name").eq("status", "approved").limit(1000);
      if (error) throw error;
      people = (data || []).filter(p => p.id !== st.uid && !isBlocked(p.id)).sort((a, b) => String(a.name || "").localeCompare(String(b.name || ""), "ro"));
      people.forEach(p => { st.names[p.id] = p.name || "Membru"; });
    } catch (e) { people = []; $(".ucn-err").textContent = friendly(e); }
    renderPeople();
    setTimeout(() => { const i = $(".ucn-cname"); if (i) i.focus(); }, 50);
  }
  function closePicker() { st.picking = false; const s = $(".ucn-sheet"); if (s) s.hidden = true; }
  function renderPeople() {
    const box = $(".ucn-people"); if (!box) return;
    const q = ($(".ucn-find").value || "").trim().toLowerCase();
    box.innerHTML = "";
    const list = people.filter(p => !q || String(p.name || "").toLowerCase().includes(q)).slice(0, 200);
    if (!list.length) { box.innerHTML = '<p class="ucn-empty">Niciun membru găsit.</p>'; return; }
    list.forEach(p => {
      const l = document.createElement("label"); l.className = "ucn-p";
      const c = document.createElement("input"); c.type = "checkbox"; c.checked = picked.has(p.id);
      c.addEventListener("change", () => { if (c.checked) picked.add(p.id); else picked.delete(p.id); });
      const s = document.createElement("span"); s.textContent = p.name || "Membru";
      l.append(c, s); box.appendChild(l);
    });
  }
  async function createChannel(btn) {
    const name = ($(".ucn-cname").value || "").trim(), err = $(".ucn-err");
    if (name.length < 2) { err.textContent = "Scrie un nume de cel puțin 2 litere."; return; }
    if (picked.size > 100) { err.textContent = "Cel mult 100 de membri."; return; }
    btn.disabled = true; err.textContent = "";
    try {
      const { data, error } = await st.sb.rpc("ucn_create_channel", { p_name: name, p_description: "", p_members: Array.from(picked) });
      if (error) throw error;
      closePicker();
      await loadChannels();
      await switchChannel(data);
    } catch (e) {
      const m = (e && e.message) || "";
      err.textContent = /limit/i.test(m) ? "Ai atins numărul maxim de canale private." : /approved/i.test(m) ? "Contul trebuie să fie aprobat." : "Canalul nu s-a creat. Încearcă din nou.";
    } finally { btn.disabled = false; }
  }

  // ---------- Deschidere / închidere ----------
  async function init() {
    const a = A();
    if (!a || !a.sb || !a.uid) { lock(true, "Intră în cont ca să folosești Rețeaua."); setStatus(""); return; }
    if (!a.canUse) { lock(true, "Rețeaua este disponibilă după aprobarea contului."); setStatus(""); return; }
    if (st.uid && st.uid !== a.uid) st.chan = GENERAL;   // alt cont pe același telefon
    st.sb = a.sb; st.uid = a.uid; lock(false);
    setStatus(navigator.onLine ? "Se conectează…" : "Fără internet · mesajele se trimit la reconectare");
    try {
      await loadChannels();
      if (!st.chans.length) { lock(true, "Nu ai acces la niciun canal. Dacă contul tău e aprobat, administratorul trebuie să ruleze supabase/ucn.sql."); return; }
      if (!st.chans.some(c => c.id === st.chan)) st.chan = st.chans.some(c => c.id === GENERAL) ? GENERAL : st.chans[0].id;
      await switchChannel(st.chan);
      flush();
    } catch (e) {
      const c = cget();
      if ((isNet(e) || !navigator.onLine) && c.chans && c.chans.length) {   // pornire fără internet, din copia salvată
        st.chans = c.chans;
        if (!st.chans.some(x => x.id === st.chan)) st.chan = st.chans[0].id;
        renderChannels(); await switchChannel(st.chan); setStatus(OFFTXT);
      } else { lock(true, isNet(e) || !navigator.onLine ? "Fără internet. Deschide Rețeaua o dată cu internet ca să se salveze mesajele." : friendly(e)); setStatus(""); }
    }
  }
  function open() {
    if (!st.ov) build();
    st.ov.hidden = false; st.open = true; document.body.classList.add("ucn-on");
    offBar(); init();
  }
  function close() {
    st.gen++; unsub(); closePicker();
    if (st.ov) st.ov.hidden = true;
    st.open = false; document.body.classList.remove("ucn-on");
  }
  function back() { if (st.picking) closePicker(); else close(); }

  window.addEventListener("online", () => { flush(); if (st.open && st.sb) { setStatus("Se reconectează…"); loadMessages(st.gen, true).catch(() => { }); } });
  window.addEventListener("offline", () => { if (st.open) setStatus("Fără internet · mesajele se trimit la reconectare"); });
  document.addEventListener("keydown", e => { if (st.open && e.key === "Escape") back(); });

  window.NikaUCN = { open, close, back, isOpen: () => st.open };
})();
