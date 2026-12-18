/* NIKA Offline Bridge - LAN/SSE text, file and SOS support */
(function () {
  "use strict";
  if (window.NikaOffline) return;

  const KEY = "nika-offline-v1";
  let state = {
    room: "NIKA", name: "Membru", peerId: "",
    endpoint: "", connected: false, messages: [], peers: [],
    open: false, secret: ""
  };
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "{}");
    state = Object.assign(state, saved);
  } catch (_) {}
  state.peerId = state.peerId || (crypto.randomUUID ? crypto.randomUUID() : "p-" + Date.now() + "-" + Math.random().toString(36).slice(2));
  state.name = state.name || "Membru";
  state.room = state.room || "NIKA";
  let source = null;
  const seen = new Set();
  // In aplicatia Android/iPhone se foloseste pluginul nativ (Bluetooth / Wi-Fi direct, fara internet);
  // in browser ramane releul LAN.
  const Cap = window.Capacitor;
  const Native = (Cap && Cap.isNativePlatform && Cap.isNativePlatform() && Cap.registerPlugin)
    ? ((Cap.Plugins && Cap.Plugins.NikaOffline) || Cap.registerPlugin("NikaOffline")) : null;
  // LAN = releu local (port 8787); Direct = conectare directă telefon-telefon (WebRTC, funcționează în PWA, fără internet)
  // Aplicația NIKA instalată pe telefon deschide un server local (127.0.0.1:8787): PWA-ul îl detectează singur și trimite mesajele prin Bluetooth.
  const BRIDGE = "http://127.0.0.1:8787";
  let bridgeUrl = "";
  let LAN = !!(state.endpoint || location.port === "8787");
  const Direct = window.NikaDirect || null;
  const TTL = 6;               // numar maxim de salturi prin telefoanele apropiate
  const MAX_FILE = Native ? 1024 * 1024 : 4 * 1024 * 1024;
  let outbox = [];             // mesaje trimise cand nu era nimeni aproape; se retrimit la prima conexiune
  let nativeError = "";
  let nativeListening = false;
  const bc = "BroadcastChannel" in window ? new BroadcastChannel("nika-offline") : null;
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const baseUrl = () => state.endpoint.trim() || bridgeUrl || `${location.protocol === "https:" ? "https:" : "http:"}//${location.hostname}:8787`;

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify({ room: state.room, name: state.name, peerId: state.peerId, endpoint: state.endpoint, secret: state.secret })); } catch (_) {}
  }

  async function presence() {
    try {
      await fetch(baseUrl() + "/offline/presence", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ room: state.room, peerId: state.peerId, name: state.name })
      });
    } catch (_) {}
  }

  function peerUid() { return String(state.peerId).replace(/[^a-zA-Z0-9]/g, "").slice(0, 8); }

  async function startNative() {
    if (!Native) return;
    if (!nativeListening) {
      nativeListening = true;
      Native.addListener("message", event => {
        let m = null;
        try { m = JSON.parse(event.text); } catch (_) { return; }
        if (!m || typeof m !== "object" || m.room !== state.room) return;
        if (receive(m) && (m.ttl || 0) > 1) {
          // retransmitere (mesh): trimite mai departe catre ceilalti vecini; dedupe opreste buclele
          const relay = Object.assign({}, m, { ttl: m.ttl - 1 });
          delete relay.offlineOnly;
          Native.send({ text: JSON.stringify(relay) }).catch(() => {});
          if (Direct) Direct.send(relay);
        }
      });
      Native.addListener("peerChange", event => {
        state.peers = (event && event.peers) || [];
        state.connected = state.peers.length > 0;
        if (state.connected) flushOutbox();
        paint();
      });
    }
    try {
      await Native.start({ room: state.room, name: state.name, uid: peerUid() });
      nativeError = "";
    } catch (error) {
      nativeError = (error && error.message) || "Nu s-a putut porni comunicarea offline";
      state.connected = false;
    }
    paint();
  }

  async function transmit(text) {
    let ok = false;
    if (Native) { try { await Native.send({ text }); ok = true; } catch (_) {} }
    else if (LAN) { try { const r = await fetch(baseUrl() + "/offline/send", { method: "POST", headers: { "Content-Type": "application/json" }, body: text }); if (r.ok) ok = true; } catch (_) {} }
    if (Direct && Direct.send(JSON.parse(text)) > 0) ok = true;
    if (!ok) throw new Error("nimeni aproape");
  }

  async function flushOutbox() {
    const list = outbox; outbox = [];
    for (const m of list) {
      const copy = Object.assign({}, m); delete copy.offlineOnly;
      try { await transmit(JSON.stringify(copy)); delete m.offlineOnly; }
      catch (_) { outbox.push(m); }
    }
    saveMessages(); paint();
  }

  function connect() {
    if (Native) { startNative(); return; }
    if (!LAN) { paint(); return; }
    if (source) source.close();
    const url = new URL(baseUrl() + "/offline/events");
    url.searchParams.set("room", state.room);
    url.searchParams.set("peerId", state.peerId);
    url.searchParams.set("name", state.name);
    source = new EventSource(url.toString());
    source.onopen = () => { state.connected = true; paint(); presence(); };
    source.onerror = () => { state.connected = false; paint(); };
    source.onmessage = event => {
      // mesaj primit prin Bluetooth (aplicația NIKA) -> se retransmite și către telefoanele conectate direct
      try {
        const m = JSON.parse(event.data);
        if (receive(m) && Direct && (m.ttl || 0) > 1) { const relay = Object.assign({}, m, { ttl: m.ttl - 1 }); delete relay.offlineOnly; Direct.send(relay); }
      } catch (_) {}
    };
  }

  function dedupe(id) {
    if (!id || seen.has(id)) return false;
    seen.add(id);
    if (seen.size > 1500) seen.delete(seen.values().next().value);
    return true;
  }

  function receive(message) {
    if (!message || !dedupe(message.id)) return false;
    state.messages.push(message);
    if (state.messages.length > 300) state.messages.shift();
    saveMessages();
    if (bc) bc.postMessage(message);
    if (message.type === "sos") notify("ALERTA SOS - " + (message.name || "Membru"), message.text || "Este nevoie de ajutor!");
    paint();
    return true;
  }

  function saveMessages() {
    try { localStorage.setItem("nika-offline-messages", JSON.stringify(state.messages.slice(-300))); } catch (_) {}
  }

  function loadMessages() {
    try { state.messages = JSON.parse(localStorage.getItem("nika-offline-messages") || "[]"); } catch (_) { state.messages = []; }
  }

  function notify(title, body) {
    try {
      if ("Notification" in window && Notification.permission === "granted") new Notification(title, { body, tag: "nika-sos" });
      if (navigator.vibrate) navigator.vibrate([500, 200, 500, 200, 1000]);
    } catch (_) {}
  }

  async function send(message) {
    message.id = crypto.randomUUID ? crypto.randomUUID() : "m-" + Date.now() + "-" + Math.random().toString(36).slice(2);
    message.room = state.room;
    message.peerId = state.peerId;
    message.name = state.name;
    message.createdAt = new Date().toISOString();
    message.ttl = TTL;
    if (Native) {
      receive(message);
      let sent = false;
      try { await Native.send({ text: JSON.stringify(message) }); sent = true; } catch (_) {}
      if (Direct && Direct.send(message) > 0) sent = true;
      if (!sent) {
        message.offlineOnly = true;      // nimeni aproape acum; se trimite automat cand apare cineva
        outbox.push(message);
        if (outbox.length > 50) outbox.shift();
        saveMessages(); paint();
      }
      return;
    }
    if (!LAN) {   // doar conectare directă: păstrează mesajul dacă nu e nimeni conectat acum
      receive(message);
      if (!(Direct && Direct.send(message) > 0)) {
        message.offlineOnly = true; outbox.push(message);
        if (outbox.length > 50) outbox.shift();
        saveMessages(); paint();
      }
      return;
    }
    if (Direct) Direct.send(message);
    try {
      const r = await fetch(baseUrl() + "/offline/send", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(message)
      });
      receive(message);
      if (r.status === 413) { message.offlineOnly = true; saveMessages(); paint(); alert("Mesaj prea mare pentru Bluetooth (maxim ~30 KB). Fișierele se trimit prin modul Direct."); }
      else if (r.status === 503) {   // nimeni aproape acum: se retrimite automat când apare un telefon
        message.offlineOnly = true; outbox.push(message);
        if (outbox.length > 50) outbox.shift();
        saveMessages(); paint();
      }
    } catch (error) {
      // Keep the message usable across tabs and when the local relay temporarily disappears.
      receive(Object.assign({}, message, { offlineOnly: true }));
      alert("Nu s-a conectat serverul LAN. Mesajul este păstrat pe acest dispozitiv.");
    }
  }

  async function refreshPeers() {
    if (Native || !LAN) { paint(); return; }
    try {
      const response = await fetch(baseUrl() + "/offline/peers?room=" + encodeURIComponent(state.room));
      if (response.ok) state.peers = await response.json();
    } catch (_) { state.peers = []; }
    paint();
    if (state.peers.length && outbox.length) flushOutbox();
  }

  function css() {
    if (document.getElementById("offline-nika-css")) return;
    const style = document.createElement("style");
    style.id = "offline-nika-css";
    style.textContent = `
#nika-offline-fab{position:fixed;right:14px;bottom:calc(var(--nav-h,62px) + env(safe-area-inset-bottom,0px) + 78px);z-index:9000;width:44px;height:44px;border:0;border-radius:50%;background:#263a72;color:#fff;box-shadow:0 4px 14px rgba(0,0,0,.28);font-size:20px;opacity:.92;cursor:pointer}
#nika-offline-panel{position:fixed;right:12px;bottom:calc(var(--nav-h,62px) + env(safe-area-inset-bottom,0px) + 130px);z-index:9001;width:min(390px,calc(100vw - 24px));height:min(620px,calc(100vh - var(--nav-h,62px) - 200px));background:#fff;color:#1f2940;border-radius:18px;box-shadow:0 18px 48px rgba(0,0,0,.32);display:none;overflow:hidden}
#nika-offline-panel.on{display:flex;flex-direction:column}
.np-head{display:flex;align-items:center;gap:10px;padding:12px 14px;border-bottom:1px solid #dde3ef;background:#f7f9fd}
.np-head b{flex:1}.np-status{width:10px;height:10px;border-radius:50%;background:#c44}.np-status.on{background:#2e9c62}
.np-close,.np-icon{border:0;background:none;font-size:22px;cursor:pointer}
.np-settings{padding:10px 14px;border-bottom:1px solid #eef1f6}
.np-settings input{width:100%;box-sizing:border-box;margin:4px 0;padding:9px;border:1px solid #ccd4e3;border-radius:8px}
.np-messages{flex:1;overflow:auto;padding:12px;background:#edf1f7}
.np-msg{max-width:82%;margin:7px 0;padding:8px 10px;border-radius:12px;background:#fff;box-shadow:0 1px 4px rgba(0,0,0,.08);font-size:14px}
.np-msg.me{margin-left:auto;background:#dce7ff}.np-msg.sos{background:#ffe1df;border:2px solid #c94b42}.np-msg small{display:block;color:#69738a;margin-top:4px}
.np-file a{color:#263a72;font-weight:700}.np-compose{display:flex;gap:6px;padding:8px;border-top:1px solid #dde3ef}
.np-compose input[type=text]{flex:1;min-width:0;padding:10px;border:1px solid #ccd4e3;border-radius:10px}
.np-compose button{border:0;border-radius:10px;padding:8px 10px;background:#263a72;color:#fff}
.np-compose .sos{background:#c94b42}.np-actions{display:flex;gap:6px;padding:8px 14px}.np-actions button{flex:1}`;
    document.head.appendChild(style);
  }

  function ui() {
    if (document.getElementById("nika-offline-panel")) return;
    css();
    const fab = document.createElement("button");
    fab.id = "nika-offline-fab";
    fab.type = "button";
    fab.title = "Comunicare offline";
    fab.setAttribute("aria-label", "Comunicare offline");
    fab.textContent = "◉";
    document.body.appendChild(fab);

    const panel = document.createElement("section");
    panel.id = "nika-offline-panel";
    panel.innerHTML = `
      <div class="np-head"><span class="np-status" id="np-status"></span><b id="np-title">Mesaje offline LAN</b><button class="np-close" type="button" aria-label="Închide">×</button></div>
      <div class="np-settings">
        <input id="np-name" aria-label="Numele tău" placeholder="Nume"><input id="np-room" aria-label="Camera locală" placeholder="Numele camerei"><input id="np-url" aria-label="Adresa serverului LAN" placeholder="http://192.168.1.100:8787">
        <small id="np-hint" style="display:none;color:#69738a"></small>
      </div>
      <div class="np-actions"><button type="button" id="np-connect">Conectează</button><button type="button" id="np-sos" class="np-sos">SOS</button><button type="button" id="np-direct">Direct</button><button type="button" id="np-app" style="display:none">Aplicația</button></div>
      <div class="np-messages" id="np-messages"></div>
      <div class="np-compose"><button type="button" id="np-file" title="Trimite fișier">＋</button><input type="text" id="np-text" maxlength="1900" placeholder="Mesaj local…"><button type="button" id="np-send">Trimite</button></div>
      <input type="file" id="np-file-input" hidden>`;
    document.body.appendChild(panel);

    fab.addEventListener("click", () => toggle());
    // Butonul apare doar în Mesaje; în rest e ascuns (și panoul se închide).
    const syncFab = () => {
      let on = false;
      try { on = !!(window.NikaApp && window.NikaApp.tab() === "messages" && window.NikaApp.screen() === "app"); } catch (e) { }
      fab.style.display = on ? "" : "none";
      if (!on && state.open) toggle(false);
    };
    syncFab();
    setInterval(syncFab, 300);
    document.addEventListener("click", () => setTimeout(syncFab, 30), true);
    panel.querySelector(".np-close").addEventListener("click", () => toggle(false));
    panel.querySelector("#np-name").value = state.name;
    panel.querySelector("#np-room").value = state.room;
    panel.querySelector("#np-url").value = state.endpoint;
    panel.querySelector("#np-direct").addEventListener("click", () => { if (Direct) Direct.open(); });
    panel.querySelector("#np-app").addEventListener("click", () => { if (window.NikaInstall) window.NikaInstall.open(); });
    if (!Native) {
      panel.querySelector("#np-app").style.display = "";
      if (!LAN) panel.querySelector("#np-url").style.display = "none";
      const hint = panel.querySelector("#np-hint");
      hint.style.display = "block";
      hint.textContent = "Fără internet: apasă „Direct” ca să conectezi telefoane (Android sau iPhone) prin cod/QR, în aceeași rețea Wi-Fi sau prin hotspot. Pentru Bluetooth automat între telefoane, instalează aplicația NIKA („Aplicația”).";
    }
    if (Native) {
      panel.querySelector("#np-url").style.display = "none";
      const hint = panel.querySelector("#np-hint");
      hint.style.display = "block";
      hint.textContent = "Funcționează fără internet, prin Bluetooth / Wi-Fi direct, între telefoane cu NIKA, același sistem (Android–Android sau iPhone–iPhone) și același nume de cameră.";
    }
    panel.querySelector("#np-connect").addEventListener("click", () => {
      state.name = panel.querySelector("#np-name").value.trim() || "Membru";
      state.room = panel.querySelector("#np-room").value.trim() || "NIKA";
      state.endpoint = panel.querySelector("#np-url").value.trim();
      save(); connect(); refreshPeers();
      if (!Native) return;
    });
    panel.querySelector("#np-send").addEventListener("click", sendText);
    panel.querySelector("#np-text").addEventListener("keydown", e => { if (e.key === "Enter") sendText(); });
    panel.querySelector("#np-sos").addEventListener("click", () => send({ type: "sos", text: "Este nevoie de ajutor! Mă aflu în camera " + state.room + "." }));
    panel.querySelector("#np-file").addEventListener("click", () => panel.querySelector("#np-file-input").click());
    panel.querySelector("#np-file-input").addEventListener("change", sendFile);
  }

  function toggle(force) {
    ui();
    const panel = document.getElementById("nika-offline-panel");
    state.open = typeof force === "boolean" ? force : !state.open;
    panel.classList.toggle("on", state.open);
    if (state.open) paint();
  }

  function sendText() {
    const input = document.getElementById("np-text");
    const text = input.value.trim();
    if (!text) return;
    input.value = "";
    send({ type: "text", text });
  }

  function sendFile(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    if (file.size > MAX_FILE) { alert("Fișierul este prea mare. Limita este " + (MAX_FILE / 1048576) + " MB."); event.target.value = ""; return; }
    const reader = new FileReader();
    reader.onload = () => send({ type: "file", text: file.name, dataUrl: reader.result, mime: file.type });
    reader.readAsDataURL(file);
    event.target.value = "";
  }

  function paint() {
    ui();
    const status = document.getElementById("np-status");
    const dn = Direct ? Direct.count() : 0;
    if (status) status.className = "np-status" + (state.connected || dn > 0 ? " on" : "");
    const title = document.getElementById("np-title");
    if (title && Native) {
      title.textContent = nativeError ? "Offline: " + nativeError
        : "Offline · " + state.peers.length + (state.peers.length === 1 ? " dispozitiv aproape" : " dispozitive aproape");
    }
    if (title && !Native && bridgeUrl) title.textContent = "Bluetooth prin aplicația NIKA · " + state.peers.length + (state.peers.length === 1 ? " telefon aproape" : " telefoane aproape");
    else if (title && !Native && !LAN) title.textContent = "Offline direct · " + dn + (dn === 1 ? " telefon conectat" : " telefoane conectate");
    const box = document.getElementById("np-messages");
    if (!box) return;
    box.innerHTML = state.messages.map(m => {
      const mine = m.peerId === state.peerId;
      let body = esc(m.text || "");
      if (m.type === "file" && m.dataUrl) body = `<span class="np-file"><a href="${esc(m.dataUrl)}" download="${esc(m.text)}">${esc(m.text)}</a></span>`;
      return `<div class="np-msg ${mine ? "me" : ""} ${m.type === "sos" ? "sos" : ""}">${body}<small>${esc(m.name || "Membru")} · ${esc(new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }))}${m.offlineOnly ? (Native ? " · în așteptare" : " · local") : ""}</small></div>`;
    }).join("");
    box.scrollTop = box.scrollHeight;
  }

  loadMessages();
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ui);
  else ui();
  connect();
  if (Native) {
    // dupa revenirea din fundal, repornește descoperirea (sistemul poate opri Bluetooth/Wi-Fi direct)
    document.addEventListener("visibilitychange", () => { if (!document.hidden) startNative(); });
  }
  if (Direct) {
    // mesaje primite direct de la alt telefon (cuplat deliberat prin cod): se acceptă și se retransmit în mesh
    Direct.onMessage((m, from) => {
      if (!m || typeof m !== "object" || m.ucn) return;
      if (receive(m) && (m.ttl || 0) > 1) {
        const relay = Object.assign({}, m, { ttl: m.ttl - 1 }); delete relay.offlineOnly;
        Direct.send(relay, from);
        if (Native) Native.send({ text: JSON.stringify(relay) }).catch(() => {});
        else if (LAN && bridgeUrl) {   // și către telefoanele din grupul Bluetooth, prin aplicația NIKA
          fetch(bridgeUrl + "/offline/send", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(relay) }).catch(() => {});
        }
      }
    });
    Direct.onOpen(() => { if (outbox.length) flushOutbox(); });
    Direct.onChange(() => paint());
  }
  let lanStarted = false;
  function startLan() {
    if (lanStarted || Native) return;
    lanStarted = true;
    setInterval(presence, 10000);
    setInterval(refreshPeers, 15000);
    if (bc) bc.addEventListener("message", event => receive(event.data));
    window.addEventListener("beforeunload", () => {
      try { navigator.sendBeacon(baseUrl() + "/offline/leave", new Blob([JSON.stringify({ room: state.room, peerId: state.peerId })], { type: "application/json" })); } catch (_) {}
    });
  }
  async function detectBridge() {
    if (Native || LAN || document.hidden) return;
    try {
      const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 1500);
      const r = await fetch(BRIDGE + "/offline/ping", { cache: "no-store", signal: ctl.signal, targetAddressSpace: "loopback" });
      clearTimeout(t);
      const j = r.ok ? await r.json() : null;
      if (j && j.nika === "bridge") { bridgeUrl = BRIDGE; LAN = true; startLan(); connect(); refreshPeers(); }
    } catch (_) {}
  }
  if (!Native && LAN) startLan();
  if (!Native) {
    detectBridge();
    setInterval(detectBridge, 15000);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) detectBridge(); });
  }

  window.NikaOffline = {
    open: () => toggle(true),
    close: () => toggle(false),
    sendText,
    sendSos: () => send({ type: "sos", text: "Este nevoie de ajutor! Mă aflu în camera " + state.room + "." }),
    openDirect: () => { if (Direct) Direct.open(); },
    status: () => ({ connected: state.connected || (Direct ? Direct.count() > 0 : false), room: state.room, peers: state.peers.length + (Direct ? Direct.count() : 0), native: !!Native, direct: Direct ? Direct.count() : 0 })
  };
})();
