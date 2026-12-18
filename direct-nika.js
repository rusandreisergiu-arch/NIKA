/* NIKA · conectare directă între telefoane (WebRTC), fără server și fără internet.
   Merge în PWA / browser, pe Android și iPhone, între orice combinație de telefoane (Android–iPhone inclusiv),
   cât timp sunt în aceeași rețea Wi-Fi sau unul are hotspot activ (nu e nevoie de acces la internet).
   Conectarea se face o singură dată prin cod / cod QR (invitație -> răspuns). Mesajele se retransmit în mesh (TTL). */
(function () {
  "use strict";
  if (window.NikaDirect) return;
  var conns = {};                 // id -> { pc, dc, name, open }
  var listeners = [], changeCbs = [];
  var CHUNK = 15000, partial = {};
  function uid() { return (crypto.randomUUID ? crypto.randomUUID() : "c" + Date.now() + Math.random().toString(36).slice(2)); }
  function count() { var n = 0; for (var k in conns) if (conns[k].open) n++; return n; }
  function names() { var a = []; for (var k in conns) if (conns[k].open) a.push(conns[k].name || "Membru"); return a; }
  var failCbs = [];
  function failed(id) { failCbs.forEach(function (f) { try { f(id); } catch (e) { } }); }
  function list() { var a = []; for (var k in conns) if (conns[k].open) a.push({ id: k, name: conns[k].name || "Membru" }); return a; }
  function disconnect(id) { var c = conns[id]; if (!c) return; try { c.pc.close(); } catch (e) { } c.open = false; delete conns[id]; changed(); }
  function waitOpen(id, ms) {
    return new Promise(function (res) {
      var t0 = Date.now();
      (function chk() { var c = conns[id]; if (c && c.open) return res(true); if (!c || Date.now() - t0 > ms) return res(false); setTimeout(chk, 300); })();
    });
  }
  function changed() { changeCbs.forEach(function (f) { try { f(names()); } catch (e) { } }); paintStatus(); }

  /* ---------- cod compact (deflate + base64url) ---------- */
  function b64(u8) { var s = ""; for (var i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function unb64(t) { t = t.replace(/-/g, "+").replace(/_/g, "/"); while (t.length % 4) t += "="; var s = atob(t), u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
  async function pipe(u8, T) { var st = new Blob([u8]).stream().pipeThrough(new T("deflate-raw")); return new Uint8Array(await new Response(st).arrayBuffer()); }
  async function encode(desc) {
    var raw = new TextEncoder().encode(JSON.stringify({ t: desc.type, s: desc.sdp }));
    if (window.CompressionStream) { try { return "NK1:" + b64(await pipe(raw, CompressionStream)); } catch (e) { } }
    return "NK0:" + b64(raw);
  }
  async function decode(code) {
    code = String(code || "").replace(/\s+/g, "");
    var m = code.match(/NK([01]):([A-Za-z0-9_-]+)/); if (!m) throw new Error("Cod invalid");
    var u8 = unb64(m[2]);
    if (m[1] === "1") u8 = await pipe(u8, DecompressionStream);
    var o = JSON.parse(new TextDecoder().decode(u8));
    return { type: o.t, sdp: o.s };
  }

  /* ---------- conexiuni ---------- */
  function waitIce(pc) {
    return new Promise(function (res) {
      if (pc.iceGatheringState === "complete") return res();
      var t = setTimeout(done, 5000);
      function done() { clearTimeout(t); pc.removeEventListener("icegatheringstatechange", chk); res(); }
      function chk() { if (pc.iceGatheringState === "complete") done(); }
      pc.addEventListener("icegatheringstatechange", chk);
    });
  }
  function newPc() {
    var id = uid(), pc = new RTCPeerConnection({ iceServers: [] });   // fără STUN: doar rețeaua locală
    var c = conns[id] = { pc: pc, dc: null, name: "", open: false };
    pc.onconnectionstatechange = function () {
      if (/failed|closed|disconnected/.test(pc.connectionState)) { var was = c.open; c.open = false; changed(); if (pc.connectionState === "failed" && !was) failed(id); if (pc.connectionState !== "disconnected") delete conns[id]; }
    };
    return { id: id, pc: pc, c: c };
  }
  function wire(c, dc) {
    c.dc = dc;
    dc.onopen = function () { c.open = true; try { dc.send(JSON.stringify({ hello: myName() })); } catch (e) { } changed(); listeners.forEach(function (f) { if (f.open) f.open(); }); };
    dc.onclose = function () { c.open = false; changed(); };
    dc.onmessage = function (ev) {
      var d; try { d = JSON.parse(ev.data); } catch (e) { return; }
      if (d.hello) { c.name = String(d.hello).slice(0, 40); changed(); return; }
      if (d.k) {   // fragment
        var p = partial[d.k] || (partial[d.k] = { n: d.n, a: [], c: 0 });
        if (!p.a[d.i]) { p.a[d.i] = d.d; p.c++; }
        if (p.c === p.n) { delete partial[d.k]; deliver(p.a.join(""), c); }
        return;
      }
      if (d.m) deliver(d.m, c);
    };
  }
  function deliver(text, from) { var m; try { m = JSON.parse(text); } catch (e) { return; } listeners.forEach(function (f) { if (f.msg) f.msg(m, from); }); }
  function myName() { try { return (JSON.parse(localStorage.getItem("nika-offline-v1") || "{}").name) || "Membru"; } catch (e) { return "Membru"; } }

  async function createInvite() {
    var o = newPc(); wire(o.c, o.pc.createDataChannel("nika", { ordered: true }));
    await o.pc.setLocalDescription(await o.pc.createOffer()); await waitIce(o.pc);
    return { id: o.id, code: await encode(o.pc.localDescription) };
  }
  async function acceptInvite(code) {
    var offer = await decode(code), o = newPc();
    o.pc.ondatachannel = function (e) { wire(o.c, e.channel); };
    await o.pc.setRemoteDescription(offer);
    await o.pc.setLocalDescription(await o.pc.createAnswer()); await waitIce(o.pc);
    return { id: o.id, code: await encode(o.pc.localDescription) };
  }
  async function finish(id, code) { var c = conns[id]; if (!c) throw new Error("Invitația a expirat"); await c.pc.setRemoteDescription(await decode(code)); }

  /* trimite la toți vecinii conectați (except = conexiunea de la care a venit mesajul); întoarce numărul de destinatari */
  function send(msg, except) {
    var text = JSON.stringify(msg), n = 0;
    for (var k in conns) {
      var c = conns[k]; if (!c.open || c === except || !c.dc || c.dc.readyState !== "open") continue;
      try {
        if (text.length <= CHUNK) c.dc.send(JSON.stringify({ m: text }));
        else { var id = uid().slice(0, 8), parts = Math.ceil(text.length / CHUNK); for (var i = 0; i < parts; i++) c.dc.send(JSON.stringify({ k: id, i: i, n: parts, d: text.slice(i * CHUNK, (i + 1) * CHUNK) })); }
        n++;
      } catch (e) { }
    }
    return n;
  }

  /* ---------- interfață ---------- */
  var isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent || "") || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  function el(t, css, txt) { var e = document.createElement(t); if (css) e.style.cssText = css; if (txt != null) e.textContent = txt; return e; }
  var BTN = "display:block;width:100%;box-sizing:border-box;border:0;border-radius:12px;padding:12px;margin:8px 0;font-size:15px;font-weight:700;background:#263a72;color:#fff;cursor:pointer;text-align:center";
  var BTN2 = BTN.replace("#263a72", "#eef1f6").replace("#fff", "#1f2940");
  var BOX = "background:#fff;color:#1f2940;border-radius:18px;max-width:440px;width:100%;padding:18px;font:15px/1.45 system-ui,sans-serif;max-height:90vh;overflow:auto;box-sizing:border-box";
  function qrSvg(text) {
    try { if (!window.qrcode) return null; var q = window.qrcode(0, "L"); q.addData(text); q.make(); return q.createSvgTag({ cellSize: 3, margin: 2, scalable: true }); } catch (e) { return null; }
  }
  function note(text, kind) {   // mesaj de stare în fereastra deschisă
    var n = document.getElementById("nd-msg"); if (!n) return;
    n.textContent = text || ""; n.style.display = text ? "block" : "none";
    n.style.background = kind === "ok" ? "#e4f5ec" : kind === "err" ? "#fde8e6" : "#eef1f6";
    n.style.color = kind === "ok" ? "#1d6a43" : kind === "err" ? "#8f2a22" : "#1f2940";
  }
  function paintStatus() {
    var s = document.getElementById("nd-status"); if (!s) return;
    var l = list(); s.innerHTML = "";
    if (!l.length) { s.textContent = "Niciun telefon conectat direct."; s.style.color = "#69738a"; return; }
    s.style.color = "#1d6a43";
    s.appendChild(el("div", "font-weight:700", "Conectat direct (" + l.length + "):"));
    l.forEach(function (c) {
      var row = el("div", "display:flex;align-items:center;gap:8px;margin:4px 0");
      row.appendChild(el("span", "flex:1", "● " + c.name));
      var x = el("button", "border:0;background:#eef1f6;color:#1f2940;border-radius:8px;padding:5px 10px;font-size:13px", "Deconectează"); x.type = "button";
      x.onclick = function () { disconnect(c.id); }; row.appendChild(x); s.appendChild(row);
    });
  }
  failCbs.push(function () {
    note("Nu s-a putut face legătura. Verifică: același Wi-Fi (sau hotspot pornit pe unul dintre telefoane), fără VPN, ecranele pornite. " +
      "Rețelele de oaspeți / publice blochează adesea conexiunea dintre telefoane: folosește hotspotul.", "err");
  });
  function close() { var m = document.getElementById("nika-direct-modal"); if (m) { stopScan(); m.remove(); } }

  /* ---------- scanare QR: BarcodeDetector (Chrome) sau jsQR (Safari / iPhone) ---------- */
  var scanStream = null, scanTimer = null, jsqrP = null;
  function stopScan() { if (scanTimer) clearInterval(scanTimer); scanTimer = null; if (scanStream) scanStream.getTracks().forEach(function (t) { t.stop(); }); scanStream = null; }
  function loadJsQR() {
    if (window.jsQR) return Promise.resolve(window.jsQR);
    if (jsqrP) return jsqrP;
    jsqrP = new Promise(function (res, rej) {
      var sc = document.createElement("script"); sc.src = "vendor/jsqr.min.js?v=1";
      sc.onload = function () { window.jsQR ? res(window.jsQR) : rej(new Error("jsQR")); };
      sc.onerror = function () { jsqrP = null; rej(new Error("jsQR")); };
      document.head.appendChild(sc);
    });
    return jsqrP;
  }
  async function scan(onCode, host) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { note("Camera nu e disponibilă în acest browser. Folosește „Lipește codul”.", "err"); return; }
    stopScan();
    try {
      var det = null, decode = null;
      if ("BarcodeDetector" in window) { try { det = new BarcodeDetector({ formats: ["qr_code"] }); } catch (e) { det = null; } }
      if (!det) { var jq = await loadJsQR(); decode = jq; }
      scanStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      var v = el("video", "width:100%;border-radius:12px;margin:8px 0;background:#000"); v.setAttribute("playsinline", ""); v.setAttribute("webkit-playsinline", ""); v.muted = true; v.srcObject = scanStream; host.appendChild(v); await v.play();
      var cv = document.createElement("canvas"), cx = cv.getContext("2d", { willReadFrequently: true }), busy = false;
      note("Îndreaptă camera spre codul QR…", "");
      scanTimer = setInterval(async function () {
        if (busy || !v.videoWidth) return; busy = true;
        try {
          var raw = null;
          if (det) { var r = await det.detect(v); if (r && r[0]) raw = r[0].rawValue; }
          else {
            var w = Math.min(v.videoWidth, 720), h = Math.round(v.videoHeight * w / v.videoWidth); cv.width = w; cv.height = h;
            cx.drawImage(v, 0, 0, w, h); var d = cx.getImageData(0, 0, w, h); var q = decode(d.data, w, h, { inversionAttempts: "attemptBoth" }); if (q) raw = q.data;
          }
          if (raw && /NK[01]:/.test(raw)) { stopScan(); v.remove(); note("Cod citit ✓", "ok"); onCode(raw); }
        } catch (e) { } finally { busy = false; }
      }, 350);
    } catch (e) {
      stopScan();
      note(e && e.name === "NotAllowedError" ? "Accesul la cameră e refuzat. Permite camera pentru acest site (Setări) sau folosește „Lipește codul”." : "Nu pot porni camera. Folosește „Lipește codul”.", "err");
    }
  }

  function showCode(box, title, code, hint) {
    box.appendChild(el("p", "margin:10px 0 4px;font-weight:700", title));
    var svg = qrSvg(code);
    if (svg) { var q = el("div", "background:#fff;padding:6px;border-radius:10px;max-width:300px;margin:6px auto;border:1px solid #e1e6f0"); q.innerHTML = svg; box.appendChild(q); }
    var ta = el("textarea", "width:100%;box-sizing:border-box;height:64px;font:11px monospace;border:1px solid #ccd4e3;border-radius:8px;padding:6px"); ta.readOnly = true; ta.value = code; box.appendChild(ta);
    var cp = el("button", BTN2, "Copiază codul"); cp.type = "button";
    cp.onclick = function () { ta.select(); try { navigator.clipboard.writeText(code); } catch (e) { document.execCommand("copy"); } cp.textContent = "Copiat ✓"; };
    box.appendChild(cp);
    if (navigator.share) { var sh = el("button", BTN2, "Trimite codul (SMS / WhatsApp…)"); sh.type = "button"; sh.onclick = function () { navigator.share({ text: code }).catch(function () { }); }; box.appendChild(sh); }
    if (hint) box.appendChild(el("p", "margin:6px 0;font-size:12.5px;color:#69738a", hint));
  }
  function pasteBox(box, label, onGo) {
    var ta = el("textarea", "width:100%;box-sizing:border-box;height:70px;font:11px monospace;border:1px solid #ccd4e3;border-radius:8px;padding:6px"); ta.placeholder = "NK1:…"; box.appendChild(ta);
    var go = el("button", BTN, label); go.type = "button"; go.onclick = function () { onGo(ta.value); }; box.appendChild(go);
    var pb = el("button", BTN2, "Lipește din clipboard"); pb.type = "button";
    pb.onclick = function () { if (navigator.clipboard && navigator.clipboard.readText) navigator.clipboard.readText().then(function (t) { ta.value = t; }).catch(function () { note("Lipește manual în casetă (apasă lung → Lipește).", ""); }); else note("Lipește manual în casetă (apasă lung → Lipește).", ""); };
    box.appendChild(pb);
    var sc = el("button", BTN2, "Scanează cod QR"); sc.type = "button"; sc.onclick = function () { scan(function (code) { ta.value = code; onGo(code); }, box); }; box.appendChild(sc);
  }
  function title(box, t) { box.innerHTML = ""; box.appendChild(el("h2", "margin:0 0 6px;font-size:19px", t)); var n = el("div", "display:none;border-radius:10px;padding:9px 11px;margin:8px 0;font-size:14px"); n.id = "nd-msg"; box.appendChild(n); }
  function stepRow(n, t) { var r = el("div", "display:flex;gap:10px;margin:6px 0;font-size:14px"); r.appendChild(el("b", "flex:0 0 22px;height:22px;border-radius:50%;background:#263a72;color:#fff;text-align:center;line-height:22px;font-size:13px", n)); r.appendChild(el("span", "", t)); return r; }
  function help(box) {
    var d = el("details", "margin:10px 0;border:1px solid #e1e6f0;border-radius:12px;padding:8px 12px;font-size:14px");
    d.appendChild(el("summary", "font-weight:700;cursor:pointer", "Nu merge? Ce să verific"));
    var ul = el("ul", "margin:8px 0 0;padding-left:18px");
    ["Ambele telefoane în aceeași rețea Wi-Fi sau unul cu hotspot pornit (celălalt se conectează la el). Nu e nevoie de internet.",
     "Rețelele de oaspeți (cafenele, hoteluri, școli) blochează des legătura dintre telefoane: folosește hotspotul.",
     "Oprește VPN-ul și economisirea de date pe ambele telefoane; ține ecranele pornite cât se conectează.",
     isIOS ? "iPhone: dacă apare „NIKA ar dori să găsească dispozitive din rețeaua locală”, apasă Permite (Setări → Confidențialitate și securitate → Rețea locală)."
           : "Android: dacă Chrome cere acces la rețeaua locală, apasă Permite.",
     "Codul invitației e valabil doar cât timp fereastra rămâne deschisă pe telefonul care a invitat; dacă ai închis-o, ia un cod nou.",
     "Codurile sunt lungi: pentru încredere folosește QR sau „Copiază codul” + „Lipește”, nu rescrie manual."
    ].forEach(function (t) { ul.appendChild(el("li", "margin:4px 0", t)); });
    d.appendChild(ul); box.appendChild(d);
  }
  function home(box) {
    title(box, "Conectare directă (fără internet)");
    box.appendChild(el("p", "margin:0 0 8px;font-size:14px", "Trimiți mesaje, fișiere și alerte SOS direct între telefoane, fără internet. Merge între orice telefoane, inclusiv iPhone ↔ Android. Conectarea se face o singură dată, cu un cod."));
    box.appendChild(stepRow("1", "Un telefon apasă „Invit un telefon” și arată codul QR."));
    box.appendChild(stepRow("2", "Celălalt apasă „Am primit o invitație” și scanează QR-ul."));
    box.appendChild(stepRow("3", "Al doilea telefon arată codul-răspuns; primul îl scanează. Gata: sunt conectați."));
    var st = el("div", "margin:12px 0;padding:10px 12px;background:#f5f7fb;border-radius:12px;font-size:14px"); st.id = "nd-status"; box.appendChild(st); paintStatus();
    var a = el("button", BTN, "1 · Invit un telefon"); a.type = "button"; a.onclick = function () { invite(box); };
    var b = el("button", BTN, "2 · Am primit o invitație"); b.type = "button"; b.onclick = function () { join(box); };
    box.appendChild(a); box.appendChild(b); help(box);
    var c = el("button", BTN2, "Închide"); c.type = "button"; c.onclick = close; box.appendChild(c);
  }
  function back(box) { var bk = el("button", BTN2, "Înapoi"); bk.type = "button"; bk.onclick = function () { stopScan(); home(box); }; box.appendChild(bk); }
  async function invite(box) {
    title(box, "Invit un telefon"); box.appendChild(el("p", "", "Se pregătește invitația…"));
    try {
      var r = await createInvite(); title(box, "Invit un telefon");
      showCode(box, "Pasul 1 · Arată acest cod celuilalt telefon", r.code, "Ține această fereastră deschisă până se conectează.");
      box.appendChild(el("p", "margin:14px 0 4px;font-weight:700", "Pasul 3 · Introdu codul-răspuns primit"));
      pasteBox(box, "Conectează", async function (code) {
        try {
          stopScan(); await finish(r.id, code); note("Se conectează… (până la 25 de secunde)", "");
          var ok = await waitOpen(r.id, 25000);
          if (ok) { note("Conectat ✓ Poți trimite mesaje.", "ok"); paintStatus(); setTimeout(function () { if (document.getElementById("nika-direct-modal")) home(box), note("Conectat ✓", "ok"); }, 1200); }
          else note("Nu s-a conectat. Vezi „Nu merge? Ce să verific” de mai jos, apoi ia un cod nou.", "err");
        } catch (e) { note("Cod invalid sau expirat. Cere un cod-răspuns nou.", "err"); }
      });
      help(box);
    } catch (e) { note("Nu s-a putut crea invitația: " + e.message, "err"); }
    back(box);
  }
  function join(box) {
    title(box, "Am primit o invitație");
    box.appendChild(el("p", "margin:0 0 4px", "Scanează sau lipește codul invitației:"));
    pasteBox(box, "Continuă", async function (code) {
      try {
        stopScan(); var r = await acceptInvite(code); title(box, "Am primit o invitație");
        showCode(box, "Pasul 3 · Arată acest cod-răspuns telefonului care te-a invitat", r.code, "După ce îl introduce, telefoanele se conectează singure. Ține fereastra deschisă.");
        note("Aștept conectarea…", "");
        waitOpen(r.id, 90000).then(function (ok) { if (ok) { note("Conectat ✓ Poți trimite mesaje.", "ok"); paintStatus(); } });
        help(box);
        var done = el("button", BTN2, "Gata"); done.type = "button"; done.onclick = function () { home(box); }; box.appendChild(done);
      } catch (e) { note("Cod invalid. Verifică să fie codul invitației întreg (începe cu NK).", "err"); }
    });
    help(box); back(box);
  }
  function open() {
    if (!window.RTCPeerConnection) { alert("Acest browser nu suportă conectarea directă."); return; }
    close();
    var back_ = el("div", "position:fixed;inset:0;z-index:9300;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center;padding:12px");
    back_.id = "nika-direct-modal"; back_.addEventListener("click", function (e) { if (e.target === back_) close(); });
    var box = el("div", BOX);
    back_.appendChild(box); document.body.appendChild(back_); home(box);
  }
  window.NikaDirect = {
    open: open, close: close, send: send, count: count, names: names, list: list, disconnect: disconnect,
    onMessage: function (f) { listeners.push({ msg: f }); },
    onOpen: function (f) { listeners.push({ open: f }); },
    onChange: function (f) { changeCbs.push(f); }
  };
})();
