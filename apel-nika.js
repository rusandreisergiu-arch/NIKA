/* =========================================================
   APELURI NIKA · apeluri vocale și video între membri (WebRTC)
   Se încarcă DUPĂ app.js. Folosește conexiunea și datele aplicației (sb, S).
   Legătura între telefoane se stabilește prin Supabase (tabelul „apeluri”
   + canal privat „apel:<id>”); sunetul și imaginea merg direct, între telefoane.
   Necesită nika-apeluri.sql rulat în Supabase.
   ========================================================= */
(function () {
  "use strict";
  if (window.ApelNika) return;

  const RING_MS = 45000;          // cât sună înainte să fie „ratat”
  const CONNECT_MS = 20000;       // cât așteptăm să se lege audio după „Răspunde”
  const BASE_ICE = [{ urls: "stun:stun.l.google.com:19302" }, { urls: "stun:stun1.l.google.com:19302" }]
    .concat((window.IMPREUNA_CONFIG && window.IMPREUNA_CONFIG.iceServers) || []);
  let iceCache = null;
  // Serverul-releu (TURN) face ca apelurile să meargă și pe date mobile. Îl cerem funcției „apel-turn”.
  async function loadIce() {
    const now = Date.now();
    if (iceCache && now - iceCache.t < 30 * 60 * 1000) return iceCache.list;
    let extra = [];
    try {
      const r = await Promise.race([$sb().functions.invoke("apel-turn"), new Promise(res => setTimeout(() => res(null), 4500))]);
      if (r && !r.error && r.data && Array.isArray(r.data.iceServers)) extra = r.data.iceServers;
    } catch (e) { }
    const list = BASE_ICE.concat(extra);
    if (extra.length) iceCache = { t: now, list };
    return list;
  }

  let cur = null;       // apelul în curs: { id, peer, kind, role, state, pc, ch, local, remote, ... }
  let incoming = null;  // apel primit, încă nerăspuns: { row, timer }
  let subUid = null, subCh = null;
  let ui = null, ringCtx = null, ringTimer = null, tickTimer = null;

  const $C = () => (window.NikaApp && window.NikaApp.call ? window.NikaApp.call() : null);
  const $S = () => { const c = $C(); return c ? c.S : null; };
  const $sb = () => { const c = $C(); return c ? c.sb : null; };
  const myId = () => { const s = $S(); return s && s.uid; };
  const isOk = () => { const s = $S(), c = $sb(); return !!(s && c && s.uid && s.me && s.me.status === "approved"); };
  const nameOfId = id => { try { return $C().nameOf(id); } catch (e) { const s = $S(); return (s && s.profiles && s.profiles[id] && s.profiles[id].name) || "Membru"; } };
  const say = m => { try { const c = $C(); if (c && typeof c.toast === "function") return c.toast(m); } catch (e) { } try { alert(m); } catch (e) { } };

  /* ───────────── interfață ───────────── */
  function css() {
    if (document.getElementById("apel-css")) return;
    const st = document.createElement("style"); st.id = "apel-css";
    st.textContent = `
#apel-ov{position:fixed;inset:0;z-index:99990;display:none;flex-direction:column;align-items:center;justify-content:space-between;background:linear-gradient(180deg,#0f1b2e,#16253f 55%,#0b1220);color:#fff;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;padding:max(24px,env(safe-area-inset-top,0px)) 20px max(28px,env(safe-area-inset-bottom,0px));text-align:center;overflow:hidden}
#apel-ov.on{display:flex}
#apel-ov video.rv{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#000;z-index:0;display:none}
#apel-ov video.lv{position:absolute;right:14px;top:max(14px,env(safe-area-inset-top,0px));width:96px;height:128px;object-fit:cover;border-radius:12px;border:2px solid rgba(255,255,255,.7);background:#000;z-index:2;display:none;transform:scaleX(-1)}
#apel-ov.vid video.rv,#apel-ov.vid video.lv{display:block}
#apel-ov .top,#apel-ov .mid,#apel-ov .bot{position:relative;z-index:1;width:100%}
#apel-ov .mid{display:flex;flex-direction:column;align-items:center;gap:10px}
#apel-ov .av{width:112px;height:112px;border-radius:50%;display:grid;place-items:center;font-size:2.4rem;font-weight:700;color:#fff;overflow:hidden;position:relative;box-shadow:0 0 0 6px rgba(255,255,255,.1)}
#apel-ov .av img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
#apel-ov.vid.live .mid{display:none}
#apel-ov .nm{font-size:1.5rem;font-weight:700;text-shadow:0 1px 6px rgba(0,0,0,.6)}
#apel-ov .st{font-size:1rem;opacity:.85;text-shadow:0 1px 6px rgba(0,0,0,.6)}
#apel-ov.vid.live .top{text-shadow:0 1px 6px rgba(0,0,0,.8)}
#apel-ov .bot{display:flex;justify-content:center;gap:22px;flex-wrap:wrap}
#apel-ov .cb{display:flex;flex-direction:column;align-items:center;gap:6px;font-size:.78rem;opacity:.95}
#apel-ov .cb button{width:64px;height:64px;border-radius:50%;border:0;color:#fff;background:rgba(255,255,255,.16);display:grid;place-items:center;cursor:pointer;touch-action:manipulation;backdrop-filter:blur(6px)}
#apel-ov .cb button svg{width:28px;height:28px;stroke:currentColor;fill:none;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
#apel-ov .cb button.off{background:#fff;color:#16253f}
#apel-ov .cb button.red{background:#d63b32}
#apel-ov .cb button.green{background:#1f9d55}
#apel-ov .cb button.red svg{transform:rotate(135deg)}
@keyframes apelPulse{0%{box-shadow:0 0 0 0 rgba(255,255,255,.35)}100%{box-shadow:0 0 0 26px rgba(255,255,255,0)}}
#apel-ov.ring .av{animation:apelPulse 1.4s ease-out infinite}
@media (orientation:landscape) and (max-height:520px){
  #apel-ov{flex-direction:row;padding:12px 20px;gap:14px}
  #apel-ov .mid{flex:1}
  #apel-ov .av{width:72px;height:72px;font-size:1.6rem}
  #apel-ov .top{display:none}
  #apel-ov .bot{width:auto;flex-direction:row;gap:16px;flex-wrap:nowrap}
  #apel-ov .cb button{width:54px;height:54px}
  #apel-ov video.lv{width:84px;height:112px}
}`;
    document.head.appendChild(st);
  }
  const ICO = {
    phone: '<svg viewBox="0 0 24 24"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/></svg>',
    mic: '<svg viewBox="0 0 24 24"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4"/></svg>',
    micoff: '<svg viewBox="0 0 24 24"><path d="M3 3l18 18M9 9v2a3 3 0 0 0 5.1 2.1M15 9.3V5a3 3 0 0 0-5.9-.8M5 11a7 7 0 0 0 11.2 5.6M19 11a7 7 0 0 1-.6 2.8M12 18v4"/></svg>',
    cam: '<svg viewBox="0 0 24 24"><path d="M23 7l-7 5 7 5V7z"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>',
    camoff: '<svg viewBox="0 0 24 24"><path d="M3 3l18 18M16 11.5V7a2 2 0 0 0-2-2H7M1 7v10a2 2 0 0 0 2 2h11a2 2 0 0 0 1.7-.9M23 7l-7 5 7 5V7z"/></svg>'
  };
  function mkUi() {
    css();
    if (ui) return ui;
    const ov = document.createElement("div"); ov.id = "apel-ov"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-label", "Apel");
    ov.innerHTML = '<video class="rv" autoplay playsinline></video><video class="lv" autoplay playsinline muted></video><audio class="ra" autoplay playsinline></audio>'
      + '<div class="top"><div class="st kind"></div></div>'
      + '<div class="mid"><div class="av"></div><div class="nm"></div><div class="st state"></div></div>'
      + '<div class="bot"></div>';
    document.body.appendChild(ov);
    ui = { ov, rv: ov.querySelector("video.rv"), lv: ov.querySelector("video.lv"), ra: ov.querySelector("audio.ra"), kind: ov.querySelector(".kind"), av: ov.querySelector(".av"), nm: ov.querySelector(".nm"), state: ov.querySelector(".state"), bot: ov.querySelector(".bot") };
    return ui;
  }
  function paintAvatar(id) {
    const n = nameOfId(id), ini = n.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join("").toUpperCase() || "?";
    let h = 0; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) % 360;
    ui.av.textContent = ini; ui.av.style.background = "hsl(" + h + " 38% 42%)";
    try {
      const s = $S(), pr = s && s.profiles && s.profiles[id], url = pr && pr.avatar_path && s.imgUrls && s.imgUrls[pr.avatar_path];
      if (url && /^https?:/i.test(url)) { const im = document.createElement("img"); im.alt = ""; im.src = url; ui.av.appendChild(im); }
    } catch (e) { }
    ui.nm.textContent = n;
  }
  function btn(label, icon, cls, fn) {
    const w = document.createElement("div"); w.className = "cb";
    const b = document.createElement("button"); b.type = "button"; b.className = cls || ""; b.innerHTML = icon; b.setAttribute("aria-label", label);
    b.addEventListener("click", fn);
    const l = document.createElement("span"); l.textContent = label;
    w.appendChild(b); w.appendChild(l); w.btn = b; return w;
  }
  function show(mode) {  // mode: 'in' | 'out' | 'live'
    mkUi();
    const c = cur || (incoming && { peer: incoming.row.caller, kind: incoming.row.kind });
    if (!c) return;
    paintAvatar(c.peer);
    ui.kind.textContent = c.kind === "video" ? "Apel video NIKA" : "Apel vocal NIKA";
    ui.ov.classList.add("on");
    ui.ov.classList.toggle("vid", c.kind === "video");
    ui.ov.classList.toggle("ring", mode === "in" || mode === "out");
    ui.ov.classList.toggle("live", mode === "live");
    ui.bot.textContent = "";
    if (mode === "in") {
      ui.state.textContent = c.kind === "video" ? "te sună video…" : "te sună…";
      ui.bot.appendChild(btn("Respinge", ICO.phone, "red", declineIncoming));
      ui.bot.appendChild(btn("Răspunde", ICO.phone, "green", answerIncoming));
    } else if (mode === "out") {
      ui.state.textContent = "sună…";
      ui.bot.appendChild(btn("Anulează", ICO.phone, "red", () => endCall("cancel")));
    } else {
      const mute = btn("Microfon", ICO.mic, "", () => {
        if (!cur || !cur.local) return; cur.muted = !cur.muted;
        cur.local.getAudioTracks().forEach(t => t.enabled = !cur.muted);
        mute.btn.innerHTML = cur.muted ? ICO.micoff : ICO.mic; mute.btn.classList.toggle("off", cur.muted);
      });
      ui.bot.appendChild(mute);
      if (c.kind === "video") {
        const cam = btn("Cameră", ICO.cam, "", () => {
          if (!cur || !cur.local) return; cur.camOff = !cur.camOff;
          cur.local.getVideoTracks().forEach(t => t.enabled = !cur.camOff);
          cam.btn.innerHTML = cur.camOff ? ICO.camoff : ICO.cam; cam.btn.classList.toggle("off", cur.camOff);
        });
        ui.bot.appendChild(cam);
      }
      ui.bot.appendChild(btn("Închide", ICO.phone, "red", () => endCall("hangup")));
    }
  }
  function hideUi() {
    if (!ui) return;
    ui.ov.classList.remove("on", "vid", "ring", "live");
    try { ui.rv.srcObject = null; ui.lv.srcObject = null; ui.ra.srcObject = null; } catch (e) { }
  }
  function setState(t) { if (ui) ui.state.textContent = t; }

  /* ───────────── sunet de apel ───────────── */
  function ringStart(outgoing) {
    ringStop();
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      ringCtx = ringCtx || new AC(); if (ringCtx.state === "suspended") ringCtx.resume().catch(() => { });
      const burst = () => {
        if (!ringCtx) return;
        const t0 = ringCtx.currentTime, g = ringCtx.createGain(); g.connect(ringCtx.destination);
        g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(outgoing ? .06 : .16, t0 + .05);
        g.gain.setValueAtTime(outgoing ? .06 : .16, t0 + .9); g.gain.linearRampToValueAtTime(0, t0 + 1);
        [outgoing ? 425 : 440, outgoing ? 425 : 480].forEach(f => { const o = ringCtx.createOscillator(); o.type = "sine"; o.frequency.value = f; o.connect(g); o.start(t0); o.stop(t0 + 1.02); });
        if (!outgoing && navigator.vibrate) { try { navigator.vibrate([500, 250, 500]); } catch (e) { } }
      };
      burst(); ringTimer = setInterval(burst, outgoing ? 3500 : 2800);
    } catch (e) { }
  }
  function ringStop() { if (ringTimer) { clearInterval(ringTimer); ringTimer = null; } try { if (navigator.vibrate) navigator.vibrate(0); } catch (e) { } }

  /* ───────────── baza de date ───────────── */
  async function setStatus(id, status) {
    try { await $sb().from("apeluri").update({ status }).eq("id", id); } catch (e) { }
  }
  async function logMissed(peer, kind) {
    try {
      const text = "📞 Apel " + (kind === "video" ? "video " : "") + "ratat";
      const r = await $sb().from("messages").insert({ recipient: peer, text }).select("id").maybeSingle();
      if (r && !r.error && r.data && r.data.id && $C() && $C().notifyFn) $sb().functions.invoke($C().notifyFn, { body: { action: "message", message_id: r.data.id } }).catch(() => { });
    } catch (e) { }
  }

  /* ───────────── WebRTC ───────────── */
  async function media(kind) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error("nomedia");
    return navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      video: kind === "video" ? { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } } : false
    });
  }
  function sigSend(payload) { try { cur && cur.ch && cur.ch.send({ type: "broadcast", event: "sig", payload }); } catch (e) { } }
  function openChannel(call) {
    return new Promise(res => {
      const ch = $sb().channel("apel:" + call.id, { config: { private: true, broadcast: { self: false } } });
      call.ch = ch;
      ch.on("broadcast", { event: "sig" }, m => onSignal(call, m && m.payload));
      let done = false;
      ch.subscribe(st => { if (st === "SUBSCRIBED" && !done) { done = true; res(true); } else if ((st === "CHANNEL_ERROR" || st === "TIMED_OUT") && !done) { done = true; res(false); } });
      setTimeout(() => { if (!done) { done = true; res(false); } }, 8000);
    });
  }
  function makePc(call, ice) {
    const pc = new RTCPeerConnection({ iceServers: ice || BASE_ICE });
    call.pc = pc; call.pendingIce = [];
    call.local.getTracks().forEach(t => pc.addTrack(t, call.local));
    pc.onicecandidate = e => { if (e.candidate) sigSend({ t: "ice", c: e.candidate.toJSON ? e.candidate.toJSON() : e.candidate }); };
    pc.ontrack = e => {
      const stream = e.streams && e.streams[0] ? e.streams[0] : (call.remote || (call.remote = new MediaStream()));
      if (!(e.streams && e.streams[0])) stream.addTrack(e.track);
      call.remote = stream; mkUi();
      ui.ra.srcObject = stream; ui.ra.play && ui.ra.play().catch(() => { });
      if (call.kind === "video") { ui.rv.srcObject = stream; ui.rv.play && ui.rv.play().catch(() => { }); }
    };
    pc.onconnectionstatechange = () => {
      if (cur !== call) return;
      const s = pc.connectionState;
      if (s === "connected") { clearTimeout(call.connTimer); goLive(call); }
      else if (s === "failed") { say("Conexiunea nu s-a putut stabili. Încearcă din nou (pe date mobile uneori ajută Wi-Fi)."); endCall("failed"); }
      else if (s === "disconnected") {
        clearTimeout(call.discTimer);
        call.discTimer = setTimeout(() => { if (cur === call && pc.connectionState !== "connected") { say("Conexiunea a căzut."); endCall("failed"); } }, 9000);
      }
    };
    return pc;
  }
  function goLive(call) {
    if (call.live) return; call.live = true; call.t0 = Date.now();
    ringStop(); clearTimeout(call.ringTimer);
    try { if (call.kind === "video" && navigator.wakeLock) navigator.wakeLock.request("screen").then(l => { call.wl = l; }).catch(() => { }); } catch (e) { }
    show("live");
    if (call.kind === "video") { ui.lv.srcObject = call.local; ui.lv.play && ui.lv.play().catch(() => { }); }
    tickTimer = setInterval(() => {
      if (!cur || !cur.live) return; const s = Math.floor((Date.now() - cur.t0) / 1000);
      setState(String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0"));
    }, 500);
  }
  async function onSignal(call, p) {
    if (!p || cur !== call) return;
    try {
      if (p.t === "ready" && call.role === "caller" && !call.pc) {
        const ice = await (call.icePromise || loadIce());
        if (cur !== call || call.pc) return;
        const pc = makePc(call, ice);
        const offer = await pc.createOffer(); await pc.setLocalDescription(offer);
        sigSend({ t: "offer", sdp: pc.localDescription.sdp });
      } else if (p.t === "offer" && call.role === "callee") {
        if (!call.pc) { const ice = await (call.icePromise || loadIce()); if (cur !== call) return; if (!call.pc) makePc(call, ice); }
        const pc = call.pc;
        await pc.setRemoteDescription({ type: "offer", sdp: p.sdp });
        await flushIce(call);
        const ans = await pc.createAnswer(); await pc.setLocalDescription(ans);
        sigSend({ t: "answer", sdp: pc.localDescription.sdp });
      } else if (p.t === "answer" && call.role === "caller" && call.pc) {
        await call.pc.setRemoteDescription({ type: "answer", sdp: p.sdp });
        await flushIce(call);
      } else if (p.t === "ice" && p.c) {
        if (call.pc && call.pc.remoteDescription) { await call.pc.addIceCandidate(p.c).catch(() => { }); }
        else call.pendingIce.push(p.c);
      } else if (p.t === "bye") {
        say("Apel încheiat."); endCall("remote");
      }
    } catch (e) { console.warn("apel signal", e); }
  }
  async function flushIce(call) {
    const q = call.pendingIce || []; call.pendingIce = [];
    for (const c of q) { try { await call.pc.addIceCandidate(c); } catch (e) { } }
  }

  /* ───────────── pornire / răspuns / închidere ───────────── */
  async function startCall(peer, kind) {
    kind = kind === "video" ? "video" : "audio";
    if (!isOk()) return say("Apelurile sunt pentru membrii cu cont activ.");
    if (cur || incoming) return say("Ești deja într-un apel.");
    const s = $S(); const pr = s.profiles && s.profiles[peer];
    if (!pr || pr.status !== "approved") return say("Poți suna doar membri cu cont activ.");
    if (s.blocks && s.blocks.has && s.blocks.has(peer)) return say("Ai blocat această persoană.");
    let local;
    const icePre = loadIce();
    try { local = await media(kind); }
    catch (e) { return say(kind === "video" ? "Nu pot folosi camera sau microfonul. Verifică permisiunile aplicației." : "Nu pot folosi microfonul. Verifică permisiunile aplicației."); }
    const r = await $sb().from("apeluri").insert({ callee: peer, kind }).select("id").single();
    if (r.error || !r.data) {
      local.getTracks().forEach(t => t.stop());
      const m = String((r.error && r.error.message) || "");
      return say(/relation .*apeluri|does not exist|schema cache/i.test(m) ? "Apelurile nu sunt încă pornite (lipsește nika-apeluri.sql în Supabase)." : /Prea multe/i.test(m) ? "Prea multe apeluri într-un minut." : /row-level security/i.test(m) ? "Nu poți suna această persoană." : "Apelul nu a pornit.");
    }
    const call = cur = { id: r.data.id, peer, kind, role: "caller", state: "ringing", local, muted: false, camOff: false, pc: null, ch: null, icePromise: icePre };
    // sună și dacă NIKA e închisă; dacă notificarea nu pleacă, spunem de ce pe ecranul de apel
    try {
      $sb().functions.invoke("apel-push", { body: { call_id: r.data.id } }).then(res => {
        if (cur !== call || call.live) return;
        const d = res && res.data, err = res && res.error, adm = !!(($S() || {}).me && $S().me.role === "admin");
        console.warn("apel-push", err, d);
        let m = "";
        if (err) m = adm ? "apel-push nu răspunde (nu e instalată sau dă eroare)" : "nu pot trimite notificarea de apel";
        else if (d && d.sent === 0) {
          if (d.why === "no subscriptions") m = nameOfId(peer) + " nu are notificările pornite";
          else if (d.why !== "not ringing") m = adm ? "notificare: " + String(d.error || d.failed || d.why || "n-a plecat").slice(0, 90) : "nu pot trimite notificarea de apel";
        }
        if (m) setState("sună… · " + m);
      }).catch(() => { });
    } catch (e) { }
    show("out"); ringStart(true);
    call.ringTimer = setTimeout(() => { if (cur === call && !call.live) { say(nameOfId(peer) + " nu a răspuns."); endCall("missed"); } }, RING_MS);
    const ok = await openChannel(call);
    if (!ok && cur === call) { say("Nu m-am putut conecta la apel. Verifică internetul."); endCall("failed"); }
  }
  async function answerIncoming() {
    if (!incoming || cur) return;
    const row = incoming.row; clearTimeout(incoming.timer); incoming = null; ringStop(); hideNotif();
    let local;
    try { local = await media(row.kind); }
    catch (e) { say("Nu pot folosi microfonul sau camera. Verifică permisiunile aplicației."); await setStatus(row.id, "declined"); hideUi(); return; }
    const call = cur = { id: row.id, peer: row.caller, kind: row.kind, role: "callee", state: "accepted", local, muted: false, camOff: false, pc: null, ch: null, icePromise: loadIce() };
    show("conn"); setState("se conectează…");
    const ok = await openChannel(call);
    if (cur !== call) return;
    if (!ok) { say("Nu m-am putut conecta la apel."); return endCall("failed"); }
    await setStatus(row.id, "accepted");
    sigSend({ t: "ready" });
    call.connTimer = setTimeout(() => { if (cur === call && !call.live) { say("Conexiunea nu s-a stabilit."); endCall("failed"); } }, CONNECT_MS);
  }
  async function declineIncoming() {
    if (!incoming) return;
    const row = incoming.row; clearTimeout(incoming.timer); incoming = null; ringStop(); hideNotif();
    hideUi(); await setStatus(row.id, "declined");
  }
  function endCall(why) {
    const call = cur; if (!call) return;
    cur = null; ringStop(); clearInterval(tickTimer); tickTimer = null;
    clearTimeout(call.ringTimer); clearTimeout(call.connTimer); clearTimeout(call.discTimer);
    try { if (why === "hangup" || why === "cancel" || why === "missed" || why === "failed") { call.ch && call.ch.send({ type: "broadcast", event: "sig", payload: { t: "bye" } }); } } catch (e) { }
    try { call.wl && call.wl.release(); } catch (e) { }
    try { call.pc && call.pc.close(); } catch (e) { }
    try { call.local && call.local.getTracks().forEach(t => t.stop()); } catch (e) { }
    const ch = call.ch; if (ch) setTimeout(() => { try { $sb().removeChannel(ch); } catch (e) { } }, 400);
    hideUi();
    if (why === "hangup" || why === "failed") setStatus(call.id, "ended");
    else if (why === "cancel") { setStatus(call.id, "cancelled"); if (call.role === "caller") logMissed(call.peer, call.kind); }
    else if (why === "missed") { setStatus(call.id, "missed"); if (call.role === "caller") logMissed(call.peer, call.kind); }
  }

  /* ───────────── apel primit ───────────── */
  function notify(name, kind) {
    try {
      if (!("Notification" in window) || Notification.permission !== "granted" || !document.hidden) return;
      const opts = { body: (window.NikaI18n ? NikaI18n.t : x => x)(kind === "video" ? "Apel video NIKA" : "Apel vocal NIKA"), tag: "nika-apel", renotify: true, requireInteraction: true, vibrate: [400, 200, 400] };
      if (navigator.serviceWorker && navigator.serviceWorker.ready) navigator.serviceWorker.ready.then(r => r.showNotification("📞 " + name + " " + (window.NikaI18n ? NikaI18n.t : x => x)("te sună"), opts)).catch(() => { });
    } catch (e) { }
  }
  function hideNotif() {
    try { if (navigator.serviceWorker && navigator.serviceWorker.ready) navigator.serviceWorker.ready.then(r => r.getNotifications({ tag: "nika-apel" }).then(a => a.forEach(n => n.close()))).catch(() => { }); } catch (e) { }
  }
  function onIncoming(row) {
    if (!row || row.status !== "ringing" || row.callee !== myId()) return;
    if (Date.now() - new Date(row.created_at).getTime() > RING_MS - 3000) return;
    if ((incoming && incoming.row.id === row.id) || (cur && cur.id === row.id)) return;   // același apel, deja afișat
    if (cur || incoming) { setStatus(row.id, "declined"); return; }   // ocupat cu alt apel
    const s = $S(); if (s && s.blocks && s.blocks.has && s.blocks.has(row.caller)) { setStatus(row.id, "declined"); return; }
    incoming = { row, timer: setTimeout(() => { if (incoming && incoming.row.id === row.id) { incoming = null; ringStop(); hideNotif(); hideUi(); } }, RING_MS) };
    show("in"); ringStart(false); notify(nameOfId(row.caller), row.kind);
  }
  function onRowChange(p) {
    const row = p && p.new; if (!row) return;
    if (incoming && incoming.row.id === row.id && row.status !== "ringing") {   // a închis cel care suna
      clearTimeout(incoming.timer); incoming = null; ringStop(); hideNotif(); hideUi(); return;
    }
    if (cur && cur.id === row.id && cur.role === "caller") {
      if (row.status === "declined") { say(nameOfId(cur.peer) + " a respins apelul."); endCall("remote"); }
      else if (row.status === "ended" || row.status === "cancelled" || row.status === "missed") { endCall("remote"); }
    } else if (cur && cur.id === row.id && cur.role === "callee" && (row.status === "ended" || row.status === "cancelled")) {
      endCall("remote");
    }
  }

  /* ───────────── abonare la apeluri primite ───────────── */
  async function subscribeIn() {
    const uid = myId(), c = $sb();
    if (!c) return;
    if (!uid || !isOk()) { if (subCh) { try { c.removeChannel(subCh); } catch (e) { } subCh = null; subUid = null; } return; }
    if (subUid === uid && subCh) return;
    if (subCh) { try { c.removeChannel(subCh); } catch (e) { } }
    subUid = uid;
    subCh = c.channel("apeluri-" + uid)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "apeluri", filter: "callee=eq." + uid }, p => onIncoming(p.new))
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "apeluri", filter: "callee=eq." + uid }, onRowChange)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "apeluri", filter: "caller=eq." + uid }, onRowChange)
      .subscribe();
    checkRinging();
    loadIce();   // pregătește releul din timp
    if (pendingOpen) { const po = pendingOpen; pendingOpen = null; openCallById(po.id, po.act); }
  }
  // dacă tocmai ai deschis aplicația (sau ai revenit în ea) și te sună cineva chiar acum
  async function checkRinging() {
    const uid = myId(), c = $sb(); if (!uid || !c || !isOk() || cur || incoming) return;
    try {
      const since = new Date(Date.now() - (RING_MS - 5000)).toISOString();
      const r = await c.from("apeluri").select("id,caller,callee,kind,status,created_at").eq("callee", uid).eq("status", "ringing").gt("created_at", since).order("created_at", { ascending: false }).limit(1);
      if (r && !r.error && r.data && r.data[0]) onIncoming(r.data[0]);
    } catch (e) { }
  }
  // apel deschis dintr-o notificare (atingere pe „Răspunde” / pe notificare)
  let pendingOpen = null;
  async function openCallById(id, act) {
    if (!/^[0-9a-fA-F-]{36}$/.test(String(id || ""))) return;
    if (!isOk()) { pendingOpen = { id, act }; return; }
    if (cur && cur.id === id) return;
    if (incoming && incoming.row.id === id) { if (act === "answer") answerIncoming(); else if (act === "decline") declineIncoming(); return; }
    let row = null;
    try { const r = await $sb().from("apeluri").select("id,caller,callee,kind,status,created_at").eq("id", id).maybeSingle(); row = r && r.data; } catch (e) { }
    if (!row || row.callee !== myId()) return;
    if (act === "decline") { if (row.status === "ringing") setStatus(id, "declined"); return; }
    if (row.status !== "ringing" || Date.now() - Date.parse(row.created_at) > RING_MS) { say("Apelul s-a încheiat."); return; }
    onIncoming(Object.assign({}, row, { created_at: new Date().toISOString() }));
    if (act === "answer") setTimeout(() => { if (incoming && incoming.row.id === id) answerIncoming(); }, 200);
  }

  /* butoanele 📞 / 🎥 din conversație */
  document.addEventListener("click", e => {
    const b = e.target && e.target.closest && e.target.closest("[data-call]");
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    startCall(b.getAttribute("data-peer"), b.getAttribute("data-call"));
  }, true);

  try {
    const q = new URLSearchParams(location.search), ap = q.get("apel");
    if (ap) {
      pendingOpen = { id: ap, act: q.get("act") || "open" };
      q.delete("apel"); q.delete("act");
      history.replaceState(null, "", location.pathname + (q.toString() ? "?" + q.toString() : "") + location.hash);
    }
  } catch (e) { }
  try { navigator.serviceWorker && navigator.serviceWorker.addEventListener("message", e => { const d = e.data; if (d && d.apel) openCallById(d.apel, d.act); }); } catch (e) { }
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { checkRinging(); } });
  setInterval(subscribeIn, 2000);
  setTimeout(subscribeIn, 800);
  window.addEventListener("pagehide", () => { if (cur) endCall("hangup"); });

  window.ApelNika = {
    start: startCall,
    hangup: () => endCall("hangup"),
    state: () => (cur ? { id: cur.id, role: cur.role, live: !!cur.live, conn: cur.pc ? cur.pc.connectionState : "none", kind: cur.kind } : (incoming ? { ringing: true, from: incoming.row.caller } : null)),
    open: openCallById,
    answer: answerIncoming,
    decline: declineIncoming
  };
})();
