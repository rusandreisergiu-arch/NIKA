/* NIKA · Poveștile zilei
   Rând mic de povești pe pagina Azi, ca pe Facebook: Evanghelia zilei, Apostolul zilei, un citat din Sfinții Părinți, apoi poveștile cu poze ale membrilor și, la capăt, butonul + Adaugă poveste (24 de ore, tabelul „povesti”).
   Fiecare e o poză simplă (1080×1920) cu un singur citat: un verset din lectura zilei, sau un citat din Sfinții Părinți
   (rotit zilnic). Atingi povestea: se deschide mare și o poți distribui în alte aplicații,
   cu textul „Distribuit din NIKA". Textul lecturilor vine din /lectura-text (worker-ul Cloudflare). */
(function () {
  "use strict";
  var W = 1080, H = 1920;
  var cards = {};     // key -> { url, blob, ... }
  var viewer = null;  // { root, list, i }
  // Punte către app.js (funcțiile lui nu sunt globale): window.NikaCtx e pus acolo, înainte de home()
  function K() { return window.NikaCtx || {}; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function dayKey(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }

  /* ---------------- citate ---------------- */
  // „k" = cuvinte din numele sfântului (fără diacritice): dacă sfântul zilei are citat aici, se folosește al lui.
  // Altfel se alege câte un citat pe zi din toate (Sfinți Părinți și Magisteriu). Corectați liber formulările.
  var QUOTES = [
    { k: /\baugustin/, t: "Ne-ai făcut pentru Tine, Doamne, și neliniștită este inima noastră până se odihnește în Tine.", by: "Sf. Augustin" },
    { k: /\baugustin/, t: "Iubește și fă ce vrei.", by: "Sf. Augustin" },
    { k: /\baugustin/, t: "Nu ieși din tine, întoarce-te în tine: în omul dinăuntru locuiește adevărul.", by: "Sf. Augustin" },
    { k: /\bvasile cel mare/, t: "Pâinea pe care o ții tu este a celui flămând; haina pe care o păstrezi în dulap este a celui gol.", by: "Sf. Vasile cel Mare" },
    { k: /\batanasie/, t: "Fiul lui Dumnezeu S-a făcut om, ca noi să ne îndumnezeim.", by: "Sf. Atanasie cel Mare" },
    { k: /\birineu/, t: "Slava lui Dumnezeu este omul viu, iar viața omului este vederea lui Dumnezeu.", by: "Sf. Irineu de Lyon" },
    { k: /\bserafim/, t: "Dobândește duhul păcii și mii de oameni din jurul tău se vor mântui.", by: "Sf. Serafim de Sarov" },
    { k: /\bantonie cel mare/, t: "Viața și moartea atârnă de aproapele nostru.", by: "Sf. Antonie cel Mare" },
    { k: /\bieronim/, t: "A nu cunoaște Scripturile înseamnă a nu-L cunoaște pe Hristos.", by: "Sf. Ieronim" },
    { k: /\bciprian/, t: "Nu poate avea pe Dumnezeu de Tată cel care nu o are pe Biserică de mamă.", by: "Sf. Ciprian al Cartaginei" },
    { k: /\bdamaschin/, t: "Rugăciunea este înălțarea minții și a inimii la Dumnezeu.", by: "Sf. Ioan Damaschin" },
    { k: /\bteresa (de|din) avila/, t: "Nimic să nu te tulbure, nimic să nu te înspăimânte; toate trec, Dumnezeu nu se schimbă. Dumnezeu singur ajunge.", by: "Sf. Teresa de Avila" },
    { k: /\bisaac/, t: "Mila este o inimă care arde de iubire pentru întreaga făptură.", by: "Sf. Isaac Sirul" },
    { k: /gura de aur/, t: "Vrei să cinstești Trupul lui Hristos? Nu-l disprețui când îl vezi gol.", by: "Sf. Ioan Gură de Aur" },
    { k: /\bgrigorie.*(teolog|nazianz)/, t: "Ceea ce n-a fost asumat, n-a fost vindecat.", by: "Sf. Grigorie de Nazianz" },
    { k: /\bmaxim/, t: "Cel ce îl iubește pe Dumnezeu nu poate să nu iubească și pe fiecare om ca pe sine însuși.", by: "Sf. Maxim Mărturisitorul" },
    { k: /\bsiluan/, t: "Ține-ți mintea în iad și nu deznădăjdui.", by: "Sf. Siluan Athonitul" },
    { k: /\bignatie/, t: "Unde este Iisus Hristos, acolo este Biserica Catolică.", by: "Sf. Ignatie Teoforul" },
    // Magisteriu
    { k: /^$/, t: "Nu vă fie frică! Deschideți larg porțile lui Hristos.", by: "Sf. Ioan Paul al II-lea" },
    { k: /^$/, t: "Nu începem să fim creștini printr-o decizie etică sau printr-o mare idee, ci prin întâlnirea cu o Persoană.", by: "Papa Benedict al XVI-lea, Deus caritas est" },
    { k: /^$/, t: "Bucuria Evangheliei umple inima și întreaga viață a celor care se întâlnesc cu Isus.", by: "Papa Francisc, Evangelii gaudium" },
    { k: /^$/, t: "Bucuriile și speranțele, tristețile și neliniștile oamenilor de azi sunt și bucuriile și speranțele, tristețile și neliniștile ucenicilor lui Cristos.", by: "Conciliul Vatican II, Gaudium et spes" }
  ];
  function plain(s) { try { return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(); } catch (e) { return String(s || "").toLowerCase(); } }
  function dayOfYear(d) { return Math.floor((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(d.getFullYear(), 0, 0)) / 864e5); }
  // Citatul zilei din Sfinții Părinți (nu din Magisteriu): același pentru toți în aceeași zi, se schimbă zilnic
  function fatherQuote(d) {
    var fa = QUOTES.filter(function (q) { return q.k.source !== "^$"; });
    var q = fa[dayOfYear(d) % fa.length]; return { t: q.t, by: q.by };
  }
  function pickQuote(name, d) {
    var n = plain(name), own = QUOTES.filter(function (q) { return q.k.test(n) && n; });
    if (own.length) { var q = own[dayOfYear(d) % own.length]; return { t: q.t, by: q.by }; }
    var g = QUOTES[dayOfYear(d) % QUOTES.length]; return { t: g.t, by: g.by };
  }

  /* ---------------- datele zilei ---------------- */
  // Mereu trei povești automate, în ordinea: Evanghelia zilei, Apostolul zilei, un citat din Sfinții Părinți. Apoi poveștile membrilor, iar butonul + la capăt.
  // Lecturile vin din Agenda liturgică. Cât timp calendarul se încarcă, tichetele stau pe loc (ph); dacă ziua nu are lectura în calendar, se încearcă Agenda.
  // Calendarul adaugă uneori însemnări după trimitere („Lc 21,5-8.10-11.20-24 . semn tipico"): le tăiem, altfel textul nu se găsește
  function cleanRef(x) { return String(x || "").replace(/\s*\([\s\S]*$/, "").trim().replace(/^(\d?[A-Za-zĂÎÂȘȚăîâșț]+\s*)([\s\S]*)$/, function (m, b, r) { return b + r.replace(/\s+\.?\s*[A-Za-zĂÎÂȘȚăîâșț]{2,}[\s\S]*$/, "").replace(/[\s.;,]+$/, ""); }).trim(); }
  function okRef(x) { x = cleanRef(x); return x && !/[<>]/.test(x) && /\d/.test(x) ? x : ""; }
  function todayStories() {
    var d = new Date(), day = dayKey(d), X = K(), rc = false, ready = false, c = null, ap = null, ev = null;
    try { rc = !!(X.isRC && X.isRC()); } catch (e) { }
    var rit = rc ? "rc" : "gc", labAp = rc ? "Lectura zilei" : "Apostolul zilei", labEv = "Evanghelia zilei";
    try {
      ready = !!(X.S && X.S.calLoaded && !X.S.calErr);
      c = ready && X.curCal ? X.curCal()[day] : null;
      if (c) {
        if (rc) {
          var L = X.readingLabels(c.lecturi), p1 = L.find(function (x) { return x.label === "Lectura I"; }), g = L.find(function (x) { return x.label === "Evanghelia"; });
          var rsA = L.filter(function (x) { return (x.label === "Lectura I" || x.label === "Lectura a II-a") && okRef(x.abbr); }).map(function (x) { return cleanRef(x.abbr); });   // Lectura I ȘI Lectura a II-a
          if (rsA.length) ap = { ref: rsA[0], refs: rsA };
          if (g && okRef(g.abbr)) ev = { ref: cleanRef(g.abbr) };
        } else {
          var raG = (c.apostol || []).filter(function (x) { return okRef(x); }).map(function (x) { return cleanRef(x); });   // toate lecturile zilei (sărbătoare + zi de rând)
          var reG = (c.evanghelie || []).filter(function (x) { return okRef(x); }).map(function (x) { return cleanRef(x); });
          if (raG.length) ap = { ref: raG[0], refs: raG };
          if (reG.length) ev = { ref: reG[0], refs: reG };
        }
      }
    } catch (e) { }
    var out = [];
    out.push(ev ? { kind: "ev", key: rit + "-" + day + "-ev-" + (ev.refs || [ev.ref]).join("+"), label: labEv, ref: ev.ref, refs: ev.refs || [ev.ref], date: d }
      : { kind: "ev", key: rit + "-" + day + "-ev-" + (ready ? "none" : "wait"), label: labEv, ref: "", date: d, ph: !ready, noref: ready });
    out.push(ap ? { kind: "ap", key: rit + "-" + day + "-ap-" + (ap.refs || [ap.ref]).join("+"), label: labAp, ref: ap.ref, refs: ap.refs || [ap.ref], date: d }
      : { kind: "ap", key: rit + "-" + day + "-ap-" + (ready ? "none" : "wait"), label: labAp, ref: "", date: d, ph: !ready, noref: ready });
    // v441: în locul citatului din Sfinții Părinți: Utrenia și Vecernia (textul sfântului zilei, rit greco-catolic); apoi poveștile membrilor și + Adaugă poveste
    out.push({ kind: "ut", key: "ut-" + day, label: "Utrenia", date: d, ph: !ready });
    out.push({ kind: "ve", key: "ve-" + day, label: "Vecernia", date: d, ph: !ready });
    // (v322: „Verset ilustrat” a fost scos; în locul lui e butonul + pentru poveștile membrilor)
    exPrefetch();
    return out;
  }

  /* ---------------- versetul zilei ---------------- */
  function lsGet(k) { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }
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
  
  // Toate lecturile unei povești (ex. două Apostole într-o zi de sărbătoare), una după alta; fiecare verset își ține trimiterea (rf)
  function readingsAll(st) {
    var refs = (st.refs && st.refs.length ? st.refs : [st.ref]).filter(Boolean);
    return Promise.all(refs.map(function (r) { return readingVerses(r).then(function (vs) { return (vs || []).map(function (x) { x.rf = r; return x; }); }); })).then(function (a) {
      var any = a.some(function (x) { return x.length; }), out = [];
      a.forEach(function (vs, i) {
        if (vs.length) out = out.concat(vs);
        else if (any) out.push({ c: 0, v: "", t: "Textul pentru " + refs[i] + " nu a putut fi încărcat acum.", rf: refs[i], ver: "" });   // nu pierdem tăcut o lectură
      });
      return out;
    });
  }
  function readingVerses(ref) {
    ref = cleanRef(ref) || ref;
    var ck = "nika-pv6-" + ref, hit = lsGet(ck);
    if (hit) { try { var o = JSON.parse(hit); if (o && o.length) return Promise.resolve(o); } catch (e) { } }
    var ctl = typeof AbortController !== "undefined" ? new AbortController() : null, to = setTimeout(function () { try { ctl && ctl.abort(); } catch (e) { } }, 12000);
    return fetch("/lectura-text?f=6&ref=" + encodeURIComponent(ref), ctl ? { signal: ctl.signal } : undefined)
      .then(function (r) { return r.ok ? r.json() : {}; })
      .then(function (j) {
        clearTimeout(to);
        var v = ((j && j.verses) || []).map(function (x) { return { c: x.c, v: x.v, t: stripXref(x.t), ver: (j && j.versiune) || "" }; });
        if (!v.length && j && j.text) v = String(j.text).split(/(?<=[.!?])\s+/).map(function (t, i) { return { c: 0, v: i + 1, t: stripXref(t), ver: j.versiune || "" }; });
        if (v.length) lsSet(ck, JSON.stringify(v));
        return v;
      }).catch(function () { clearTimeout(to); return []; });
  }
  // Din lectură alegem un verset scurt și frumos: lungime potrivită + cuvinte-cheie (Dumnezeu, iubire, pace, viață…)
  var KEYW = /(Dumnezeu|Domnul|Isus|Cristos|Hristos|iubi|dragoste|pace|\bhar\b|credin|speran|viață|viața|lumin|bucur|milă|adevăr|Duhul|împărăți|rugăciun|mântui|Tatăl)/i;
  function pickVerse(vs, nth) {
    var best = null, bs = -1, sc2 = [];
    vs.forEach(function (x, i) {
      var L = x.t.length; if (L < 35 || L > 190) return;
      var sc = (KEYW.test(x.t) ? 3 : 0) + (L <= 140 ? 1 : 0) + (/[.!?]$/.test(x.t) ? 1 : 0) - i * 0.04;
      sc2.push({ x: x, sc: sc });
      if (sc > bs) { bs = sc; best = x; }
    });
    if (nth && sc2.length) { sc2.sort(function (a, b) { return b.sc - a.sc; }); best = sc2[Math.min(nth, sc2.length - 1)].x; }
    if (!best) {
      var short = vs.filter(function (x) { return x.t.length >= 20; }).sort(function (a, b) { return a.t.length - b.t.length; })[0] || vs[0];
      if (!short) return null;
      best = { c: short.c, v: short.v, t: short.t.length > 200 ? short.t.slice(0, 200).replace(/\s+\S*$/, "") + " …" : short.t };
    }
    return best;
  }
  function verseRef(st, v) {
    var X = K(), book = (String(v.rf || st.ref).match(/^(\d?[A-Za-zĂÎÂȘȚăîâșț]+)/) || [])[1] || "";
    try { return v.c ? X.fullRef(book + " " + v.c + "," + v.v) : X.fullRef(v.rf || st.ref); } catch (e) { return st.ref; }
  }

  /* ---------------- poza: simplă, doar citatul, în culorile NIKA ---------------- */
  var SERIF = '"Alegreya", Georgia, "Times New Roman", serif', SANS = '"Source Sans 3", system-ui, -apple-system, "Segoe UI", sans-serif';
  var BG = { ap: ["#4a2f9a", "#ee7f86"], ev: ["#3a2a8a", "#2a7ab0"], sf: ["#4b2a7c", "#f2a35a"], ut: ["#3b2470", "#d98a3d"], ve: ["#2a2160", "#b5527a"], pz: ["#8A6A12", "#5A4408"] };   // #8A6A12 / #5A4408 / #B8860B = culorile temei întunecate NIKA
  // Icoane pe fundalul poveștilor: Pantocrator și Maica Domnului (Theotokos), pe rând
  var ICO = ["icoane/pantocrator.jpg", "icoane/theotokos.jpg"], _icoImg = {};
  function icoLoad(n) {
    if (_icoImg[n]) return _icoImg[n];
    return _icoImg[n] = new Promise(function (res) { var im = new Image(); im.onload = function () { res(im); }; im.onerror = function () { delete _icoImg[n]; res(null); }; im.src = ICO[n]; setTimeout(function () { res(null); }, 8000); });
  }
  var ICO_OF = { ev: 0, ap: 1, sf: 0, ut: 0, ve: 1 };   // fața cardului: Evanghelia = Pantocrator, Apostolul = Theotokos, citatul alternează după zi
  function icoFor(st) { return st.kind === "sf" ? ((dayOfYear(st.date) % 2) ? 1 : 0) : (ICO_OF[st.kind] == null ? -1 : ICO_OF[st.kind]); }
  function fontsReady() {
    try {
      if (!document.fonts || !document.fonts.load) return Promise.resolve();
      var s = "ăâîșțĂÂÎȘȚ„”—abc";
      return Promise.all([document.fonts.load("500 40px Alegreya", s), document.fonts.load("600 30px 'Source Sans 3'", s)]).catch(function () { });
    } catch (e) { return Promise.resolve(); }
  }
  function wrap(ctx, text, maxW) {
    var words = String(text).split(/\s+/), lines = [], line = "";
    words.forEach(function (w) { var t = line ? line + " " + w : w; if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; });
    if (line) lines.push(line); return lines;
  }
  function fit(ctx, text, maxW, maxH, startPx, minPx, lh) {
    for (var px = startPx; px >= minPx; px -= 2) {
      ctx.font = "500 " + px + "px " + SERIF; var lines = wrap(ctx, text, maxW);
      if (lines.length * px * lh <= maxH) return { px: px, lines: lines };
    }
    ctx.font = "500 " + minPx + "px " + SERIF; var ls = wrap(ctx, text, maxW), max = Math.max(1, Math.floor(maxH / (minPx * lh)));
    if (ls.length > max) { ls = ls.slice(0, max); ls[max - 1] = ls[max - 1].replace(/[\s,;:.]+$/, "") + " …"; }
    return { px: minPx, lines: ls };
  }
  function drawCard(st, q, ico) {
    var cv = document.createElement("canvas"); cv.width = W; cv.height = H; var ctx = cv.getContext("2d"), bg = BG[st.kind];
    var g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, bg[0]); g.addColorStop(0.85, bg[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (q.photo) {   // poza zilei: acoperă tot cadrul, apoi un văl întunecat ca textul alb să se citească
      try {
        var im = q.photo, sc = Math.max(W / im.naturalWidth, H / im.naturalHeight), dw = im.naturalWidth * sc, dh = im.naturalHeight * sc;
        ctx.drawImage(im, (W - dw) / 2, (H - dh) / 2, dw, dh);
        var ov = ctx.createLinearGradient(0, 0, 0, H); ov.addColorStop(0, "rgba(0,0,0,0.45)"); ov.addColorStop(0.5, "rgba(0,0,0,0.58)"); ov.addColorStop(1, "rgba(0,0,0,0.72)");
        ctx.fillStyle = ov; ctx.fillRect(0, 0, W, H);
        if (q.photoBy) { ctx.textAlign = "center"; ctx.fillStyle = "rgba(255,255,255,0.7)"; ctx.font = "600 26px " + SANS; ctx.fillText(("Foto: " + q.photoBy + " · Wikimedia Commons").slice(0, 70), W / 2, H - 64); }
      } catch (e) { }
    }
    var icoTop = 0;
    if (!q.photo && ico) {   // icoana începe sub text (nu acoperă fețele), cu marginea de sus estompată
      try {
        icoTop = Math.round(H * 0.40); var ah = H - icoTop;
        var sc2 = Math.max(W / ico.naturalWidth, ah / ico.naturalHeight), dw2 = ico.naturalWidth * sc2, dh2 = ico.naturalHeight * sc2;
        var lay = document.createElement("canvas"); lay.width = W; lay.height = ah; var lc = lay.getContext("2d");
        lc.drawImage(ico, (W - dw2) / 2, 0, dw2, dh2);   // ancorată sus: se vede capul
        lc.globalCompositeOperation = "destination-in"; var mk = lc.createLinearGradient(0, 0, 0, ah); mk.addColorStop(0, "rgba(0,0,0,0)"); mk.addColorStop(0.1, "rgba(0,0,0,1)"); lc.fillStyle = mk; lc.fillRect(0, 0, W, ah);
        ctx.fillStyle = "#14102e"; ctx.fillRect(0, 0, W, H); ctx.drawImage(lay, 0, icoTop);
        var ov2 = ctx.createLinearGradient(0, 0, 0, H); ov2.addColorStop(0, "rgba(8,6,28,0.15)"); ov2.addColorStop(0.5, "rgba(8,6,28,0.40)"); ov2.addColorStop(1, "rgba(8,6,28,0.70)");
        ctx.fillStyle = ov2; ctx.fillRect(0, 0, W, H);
      } catch (e) { }
    }
    var M = 120, CW = W - 2 * M, text = q.text ? (q.raw ? q.text : "„" + q.text + "”") : "";
    ctx.textBaseline = "alphabetic"; ctx.textAlign = "center";
    var f = fit(ctx, text, CW, icoTop ? 560 : 900, icoTop ? 72 : 84, 40, 1.36), lh = f.px * 1.36, blockH = f.lines.length * lh + 130;
    var y = icoTop ? Math.max(110, Math.round((icoTop + 40 - blockH) / 2)) + f.px : Math.round((H - blockH) / 2) + f.px;
    ctx.fillStyle = "#FFFFFF"; ctx.font = "500 " + f.px + "px " + SERIF;
    f.lines.forEach(function (l) { ctx.fillText(l, W / 2, y); y += lh; });
    y += 22; ctx.fillStyle = "#B8860B"; ctx.fillRect(W / 2 - 40, y, 80, 5); y += 78;
    ctx.fillStyle = "#B0B3B8"; ctx.font = "600 38px " + SANS;
    wrap(ctx, q.by, CW).slice(0, 2).forEach(function (l) { ctx.fillText(l, W / 2, y); y += 50; });
    return cv;
  }
  function toBlob(cv) { return new Promise(function (res) { try { cv.toBlob(function (b) { res(b); }, "image/jpeg", 0.92); } catch (e) { res(null); } }); }

  /* ---------------- fetch automat referinte din Agenda liturgica (cand lipsesc din calendar) ---------------- */
  var _autoRefCache = {};
  function fetchAutoRef(kind, date) {
    var d = date || new Date(), y = d.getFullYear(), m = d.getMonth() + 1, dd = d.getDate();
    var X = K(), rc = false; try { rc = !!(X.isRC && X.isRC()); } catch (e) { }
    var rit = rc ? "rc" : "gc", ck = rit + "-" + y + "-" + m + "-" + dd;
    if (_autoRefCache[ck] && _autoRefCache[ck].then) return _autoRefCache[ck].then(function(r) { return r ? r[kind] || "" : ""; });
    if (_autoRefCache[ck]) return Promise.resolve(_autoRefCache[ck][kind] || "");
    var p = fetch("/lecturi-zi?rit=" + rit + "&y=" + y + "&m=" + m + "&d=" + dd)
      .then(function(r) { return r.ok ? r.json() : {}; })
      .then(function(j) { _autoRefCache[ck] = j || {}; return j; })
      .catch(function() { _autoRefCache[ck] = {}; return {}; });
    _autoRefCache[ck] = p;
    return p.then(function(r) { return r ? r[kind] || "" : ""; });
  }

  /* ---------------- poza zilei (Wikimedia Commons, prin worker /poza-zilei) ---------------- */
  var _photoCache = {};
  function dailyPhoto(d) {
    var n = dayOfYear(d), k = "p" + n; if (_photoCache[k]) return _photoCache[k];
    var p = fetch("/poza-zilei?n=" + n).then(function (r) { return r.ok ? r.json() : {}; }).then(function (j) {
      if (!j || !j.url) return null;
      return new Promise(function (res) {
        var im = new Image(), done = false; function end(v) { if (!done) { done = true; res(v); } }
        im.crossOrigin = "anonymous"; im.onload = function () { end({ img: im, by: j.by || "" }); }; im.onerror = function () { end(null); };
        setTimeout(function () { end(null); }, 20000); im.src = j.url;
      });
    }).catch(function () { return null; }).then(function (r) { if (!r) delete _photoCache[k]; return r; });
    _photoCache[k] = p; return p;
  }
  function pzQuote(st) {
    var X = K(), rc = false; try { rc = !!(X.isRC && X.isRC()); } catch (e) { }
    var refP = st.ref ? Promise.resolve(st.ref) : fetchAutoRef(rc ? "lecturi" : "evanghelie", st.date).then(function (ref) { return Array.isArray(ref) ? ref[ref.length - 1] : String(ref || ""); });
    var backup = fatherQuote(new Date(st.date.getTime() + 864e5));
    return Promise.all([refP, dailyPhoto(st.date)]).then(function (a) {
      var refStr = a[0], ph = a[1];
      var pack = function (q) { if (ph) { q.photo = ph.img; q.photoBy = ph.by; } return q; };
      if (!refStr) return pack({ text: backup.t, by: backup.by });
      return readingVerses(refStr).then(function (vs) {
        var v = vs.length ? pickVerse(vs, 1) : null;
        if (!v) return pack({ text: backup.t, by: backup.by });
        return pack({ text: v.t, by: verseRef({ ref: refStr, label: st.label }, v), cv: { ref: refStr, c: v.c, v: v.v } });
      });
    });
  }

  /* ---------------- pregătirea unei povești ---------------- */
  function quoteFor(st) {
    return quoteFor0(st).then(function (q) { if (q && q.text) q.text = vvClean(q.text, q.cv && q.cv.v); return q; });
  }
  function quoteFor0(st) {
    if (st.kind === "pz") return pzQuote(st);
    if (st.kind === "ut" || st.kind === "ve") return Promise.resolve({ text: st.label, by: dayHead(st) || "Ritul greco-catolic", raw: true });
    if (st.kind === "sf") { var q = fatherQuote(st.date); return Promise.resolve({ text: q.t, by: q.by }); }
    if (st.noref) {
      var X = K(), rc = false; try { rc = !!(X.isRC && X.isRC()); } catch (e) { }
      var refKey = rc ? "lecturi" : (st.kind === "ap" ? "apostol" : "evanghelie");
      return fetchAutoRef(refKey, st.date).then(function(ref) {
        if (!ref) return { text: "", by: "Agenda liturgică · Viața Creștină", none: true };
        var refStr = Array.isArray(ref) ? (st.kind === "ap" ? ref[0] : ref[ref.length - 1]) : String(ref);
        if (!refStr) return { text: "", by: "Agenda liturgică · Viața Creștină", none: true };
        return readingVerses(refStr).then(function(vs) {
          var v = vs.length ? pickVerse(vs) : null;
          if (!v) return { text: "", by: (st.label + " · " + refStr), none: true };
          var stFake = { ref: refStr, label: st.label };
          return { text: v.t, by: verseRef(stFake, v), cv: { ref: refStr, c: v.c, v: v.v } };
        });
      });
    }
    return readingsAll(st).then(function (vs) {
      var v = vs.length ? pickVerse(vs) : null;
      if (!v) return { text: "", by: (st.label + " · " + verseRef(st, { c: 0 })), none: true };
      return { text: v.t, by: verseRef(st, v), cv: { ref: v.rf || st.ref, c: v.c, v: v.v } };
    });
  }
  function fullText(q) { return (q.text ? "„" + q.text + "”\n— " + q.by + "\n\n" : "") + "Distribuit din NIKA"; }
  function ensure(st) {
    if (st.ph) return;
    var c = cards[st.key];
    if (c && c.busy) return;
    if (c && c.url && !c.none) return;
    if (c && c.failAt && Date.now() - c.failAt < 60000) return;
    var old = c && c.url; c = cards[st.key] = { busy: true, url: old || "", blob: c && c.blob, q: c && c.q, none: c && c.none };
    quoteFor(st).then(function (q) {
      var ii = icoFor(st); return Promise.all([fontsReady(), ii >= 0 ? icoLoad(ii) : null]).then(function (a) { return toBlob(drawCard(st, q, a[1])); }).then(function (blob) {
        if (!blob) throw new Error("blob");
        if (old) setTimeout(function () { try { URL.revokeObjectURL(old); } catch (e) { } }, 3000);
        c.blob = blob; c.url = URL.createObjectURL(blob); c.q = q; c.busy = false; c.none = !!q.none; c.failAt = c.none ? Date.now() : 0;
        paint(st.key);
        if (viewer) { var cur = viewer.list[viewer.i]; if (cur && cur.key === st.key) show(); }
      });
    }).catch(function () { c.busy = false; c.failAt = Date.now(); });
  }
  function paint(key) {
    var c = cards[key]; if (!c || !c.url) return;
    var els = document.querySelectorAll(".pv-tile[data-pv-key]");
    for (var i = 0; i < els.length; i++) { if (els[i].getAttribute("data-pv-key") !== key) continue; els[i].classList.add("ready"); var im = els[i].querySelector("img"); if (im) im.src = c.url; }
  }

  /* ---------------- poveștile membrilor (poze, 24 de ore) ---------------- */
  var us = { items: [], at: 0, busy: false, cleaned: false }, addSt = null;
  function canUse() { var x = K(); return !!(x.sb && x.approved && x.approved()); }
  function ago(iso) {
    var m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
    return m < 1 ? "acum" : m < 60 ? "acum " + m + " min" : "acum " + Math.round(m / 60) + " h";
  }
  function loadUs(force) {
    if (!canUse()) return;
    if (us.busy) { if (force) setTimeout(function () { loadUs(true); }, 700); return; }
    if (!force && Date.now() - us.at < 60000) return;
    us.busy = true;
    var x = K();
    x.sb.from("povesti").select("id,author,image_path,caption,created_at").gt("expires_at", new Date().toISOString()).order("created_at", { ascending: true }).limit(150)
      .then(function (r) {
        if (r.error) throw r.error;
        var rows = r.data || [], paths = rows.map(function (p) { return p.image_path; });
        if (!paths.length) return [];
        return x.sb.storage.from("photos").createSignedUrls(paths, 86400).then(function (sg) {
          var m = {}; ((sg && sg.data) || []).forEach(function (u) { if (u.signedUrl) m[u.path] = u.signedUrl; });
          return rows.filter(function (p) { return m[p.image_path]; }).map(function (p) {
            return { kind: "us", key: "us-" + p.id, id: p.id, author: p.author, path: p.image_path, caption: p.caption || "", created: p.created_at, url: m[p.image_path], date: new Date(p.created_at) };
          });
        });
      })
      .then(function (items) {
        us.items = items; us.at = Date.now(); us.busy = false;
        items.forEach(function (it) { cards[it.key] = { url: it.url, none: false }; });
        refreshRow(); cleanOwn();
      })
      .catch(function () { us.busy = false; us.at = Date.now(); });   // tabelul poate lipsi încă: rândul rămâne cu butonul +
  }
  // Ștergem din stocare pozele expirate ale propriului cont (o dată pe sesiune)
  function cleanOwn() {
    if (us.cleaned) return; us.cleaned = true;
    try {
      var x = K(), uid = x.S && x.S.uid; if (!uid) return;
      x.sb.from("povesti").select("id,image_path").eq("author", uid).lte("expires_at", new Date().toISOString()).limit(50).then(function (r) {
        var rows = (r && r.data) || []; if (!rows.length) return;
        x.sb.storage.from("photos").remove(rows.map(function (p) { return p.image_path; })).then(function () {
          x.sb.from("povesti").delete().in("id", rows.map(function (p) { return p.id; })).then(function () { }, function () { });
        }, function () { });
      }, function () { });
    } catch (e) { }
  }
  // Fiecare poveste e o fișă separată, în ordinea în care a fost adăugată (cele mai vechi primele, cele noi la capăt)
  function userItems() {
    return us.items.slice().sort(function (a, b) { return a.created < b.created ? -1 : a.created > b.created ? 1 : 0; });
  }
  // Mai întâi cele 3 povești automate, apoi (dacă ai voie) poveștile membrilor
  function allItems() { return todayStories().concat(canUse() ? userItems() : []); }
  function groupOf(st) { return st.kind === "us" ? "u" : "a"; }
  function firstName(id) { var n = String(K().nameOf ? K().nameOf(id) : "Membru").trim(); return n.split(/\s+/)[0] || "Membru"; }

  /* ---------------- rândul de povești (pagina Azi) ---------------- */
  function rowHtml() {
    var all = allItems(), can = canUse(), h = "", me = K().S && K().S.uid, plusDone = false;
    function plus() { return '<button type="button" class="pv-tile pv-add" data-pvadd="1" aria-label="Adaugă o poveste cu poză"><span class="pv-plus" aria-hidden="true">+</span><span class="pv-lab">Adaugă poveste</span></button>'; }
    all.forEach(function (st, i) {
      if (st.kind !== "us") {
        ensure(st);
        var c = cards[st.key], ok = !!(c && c.url && !c.none);
        h += '<button type="button" class="pv-tile pv-auto pv-' + st.kind + (ok ? " ready" : "") + '" data-pv="' + i + '" data-pv-key="' + esc(st.key) + '" aria-label="' + esc(st.label) + '">' +
          '<img alt="" draggable="false"' + (ok ? ' src="' + esc(c.url) + '"' : "") + '><span class="pv-ring" aria-hidden="true"><i></i></span>' +
          '<span class="pv-lab">' + esc(st.label) + '</span></button>';
        return;
      }
      h += '<button type="button" class="pv-tile pv-us ready" data-pv="' + i + '" aria-label="Povestea lui ' + esc(firstName(st.author)) + '">' +
        '<img alt="" draggable="false" src="' + esc(st.url) + '">' +
        '<span class="pv-av" aria-hidden="true">' + (K().avatar ? K().avatar(st.author, false) : "") + '</span>' +
        '<span class="pv-lab">' + esc(st.author === me ? "Povestea ta" : firstName(st.author)) + '</span></button>';
    });
    h += plus();   // „+ Adaugă poveste” vine la urmă, după poveștile membrilor
    return '<div class="pv-row" role="list" aria-label="Poveștile zilei">' + h + '</div>';
  }
  function refreshRow() {
    try {
      var el = document.querySelector(".pv-row"); if (!el) return;
      var html = rowHtml(); if (!html) return;
      var t = document.createElement("div"); t.innerHTML = html; var n = t.firstChild, sl = el.scrollLeft;
      el.replaceWith(n); n.scrollLeft = sl;
      if (us.toEnd) { us.toEnd = false; n.scrollLeft = n.scrollWidth; }
    } catch (e) { }
  }
  var polling = false;
  function pollCal(n) {   // calendarul vine după prima afișare: reîmprospătăm rândul când e gata
    if (polling) return; polling = true;
    (function tick(k) {
      setTimeout(function () {
        var X = K();
        if ((X.S && X.S.calLoaded) || k <= 0) { polling = false; refreshRow(); } else tick(k - 1);
      }, 1500);
    })(n);
  }
  function row() {
    try { var X = K(); if (!(X.S && X.S.calLoaded)) pollCal(20); } catch (e) { }
    setTimeout(function () { loadUs(); }, 0);
    return rowHtml();
  }

  /* ---------------- adăugare poveste ---------------- */
  async function shrinkStory(file) {
    var bmp = await createImageBitmap(file), s = Math.min(1, 1080 / bmp.width, 1920 / bmp.height);
    var c = document.createElement("canvas"); c.width = Math.max(1, Math.round(bmp.width * s)); c.height = Math.max(1, Math.round(bmp.height * s));
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    var b = await new Promise(function (res) { try { c.toBlob(function (x) { res(x); }, "image/jpeg", 0.85); } catch (e) { res(null); } });
    if (!b) throw new Error("encode"); return b;
  }
  function pickFile() {
    var inp = document.getElementById("pv-file");
    if (!inp) {
      inp = document.createElement("input"); inp.type = "file"; inp.accept = "image/*"; inp.id = "pv-file"; inp.hidden = true;
      inp.addEventListener("change", function () { var f = inp.files && inp.files[0]; inp.value = ""; if (f) startAdd(f); });
      document.body.appendChild(inp);
    }
    inp.click();
  }
  async function startAdd(file) {
    if (addSt) return;
    var blob; try { blob = await shrinkStory(file); } catch (e) { say("Poza nu a putut fi citită. Alege altă poză."); return; }
    addSt = { blob: blob, url: URL.createObjectURL(blob), busy: false };
    var r = document.createElement("div"); r.className = "pv-root pv-addroot"; r.setAttribute("role", "dialog"); r.setAttribute("aria-modal", "true"); r.setAttribute("aria-label", "Poveste nouă");
    r.innerHTML = '<div class="pv-top"><span class="pv-t">Poveste nouă · rămâne 24 de ore</span><button type="button" class="pv-x" data-pvx="addcancel" aria-label="Renunță">✕</button></div>' +
      '<div class="pv-stage"><img class="pv-img" alt="Poza aleasă" draggable="false" src="' + addSt.url + '"></div>' +
      '<div class="pv-capin"><input type="text" id="pv-cap" maxlength="140" placeholder="Scrie ceva (nu e obligatoriu)…" autocomplete="off"></div>' +
      '<div class="pv-err" id="pv-err" role="alert"></div>' +
      '<div class="pv-act"><button type="button" class="btn" data-pvx="addcancel">Renunț</button><button type="button" class="btn primary" data-pvx="addpub" id="pv-pub">Publică</button></div>';
    document.body.appendChild(r); document.body.classList.add("pv-on"); addSt.root = r;
  }
  function cancelAdd() {
    if (!addSt) return;
    try { addSt.root.remove(); URL.revokeObjectURL(addSt.url); } catch (e) { }
    addSt = null; if (!viewer) document.body.classList.remove("pv-on");
  }
  async function publishAdd() {
    if (!addSt || addSt.busy) return;
    var x = K(), btn = document.getElementById("pv-pub"), err = document.getElementById("pv-err");
    addSt.busy = true; if (btn) { btn.disabled = true; btn.textContent = "Se publică…"; } if (err) err.textContent = "";
    var cap = ((document.getElementById("pv-cap") || {}).value || "").trim().slice(0, 140);
    var path = x.S.uid + "/poveste-" + Date.now() + ".jpg";
    try {
      var up = await x.sb.storage.from("photos").upload(path, addSt.blob, { contentType: "image/jpeg", upsert: false });
      if (up.error) throw up.error;
      var ins = await x.sb.from("povesti").insert({ image_path: path, caption: cap || null });
      if (ins.error) { x.sb.storage.from("photos").remove([path]); throw ins.error; }
      cancelAdd(); say("Povestea ta a fost publicată. Rămâne 24 de ore."); us.toEnd = true; loadUs(true);
    } catch (e) {
      var m = String((e && e.message) || e || "");
      if (addSt) addSt.busy = false; if (btn) { btn.disabled = false; btn.textContent = "Publică"; }
      if (err) err.textContent = /relation|does not exist|schema cache|povesti/i.test(m) && !/Failed to fetch|network/i.test(m) ? "Lipsește tabelul „povesti” din Supabase. Rulează fișierul povesti-utilizatori.sql." : /Failed to fetch|NetworkError|network/i.test(m) ? "Nu merge internetul. Încearcă din nou." : "Povestea nu s-a publicat. " + m.slice(0, 120);
    }
  }
  function delStory() {
    if (!viewer) return; var st = viewer.list[viewer.i]; if (!st || st.kind !== "us") return;
    var x = K(); if (!confirm("Ștergi această poveste?")) return;
    x.sb.from("povesti").delete().eq("id", st.id).select("id").then(function (r) {
      if (r.error || !(r.data || []).length) { say("Povestea nu s-a putut șterge."); return; }
      x.sb.storage.from("photos").remove([st.path]).then(function () { }, function () { });
      us.items = us.items.filter(function (i) { return i.id !== st.id; }); delete cards[st.key];
      closeViewer(); refreshRow(); say("Povestea a fost ștearsă.");
    }, function () { say("Povestea nu s-a putut șterge."); });
  }

  /* ---------------- povestea mare + distribuire ---------------- */
  function build() {
    var r = document.createElement("div"); r.className = "pv-root"; r.setAttribute("role", "dialog"); r.setAttribute("aria-modal", "true"); r.setAttribute("aria-label", "Povestea zilei");
    r.innerHTML = '<div class="pv-bars" id="pv-bars"></div>' +
      '<div class="pv-top"><span class="pv-t" id="pv-t"></span><button type="button" class="pv-x" data-pvx="close" aria-label="Închide">✕</button></div>' +
      '<div class="pv-stage"><img class="pv-img" id="pv-img" alt="" draggable="false"><div class="pv-wait" id="pv-wait">Se pregătește…</div>' +
      '<div class="pv-cap" id="pv-cap-v"></div><button type="button" class="pv-nav pv-prev" data-pvx="prev" aria-label="Înapoi"></button><button type="button" class="pv-nav pv-next" data-pvx="next" aria-label="Înainte"></button></div>' +
      '<div class="pv-act"><button type="button" class="btn primary pv-share" data-pvx="share">↗ Distribuie</button><button type="button" class="btn pv-save" data-pvx="save">Salvează</button><button type="button" class="btn pv-exp" data-pvx="exp" style="display:none">Explicație</button><button type="button" class="btn pv-del" data-pvx="del" style="display:none">Șterge</button></div>';
    document.body.appendChild(r);
    var x0 = 0, y0 = 0, t0 = 0;
    r.addEventListener("touchstart", function (e) { var t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; t0 = Date.now(); }, { passive: true });
    r.addEventListener("touchend", function (e) {
      var t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; if (Date.now() - t0 > 700) return;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.4) go(dx < 0 ? 1 : -1);
      else if (dy > 90 && Math.abs(dy) > Math.abs(dx) * 1.4) closeViewer();
    }, { passive: true });
    r.addEventListener("touchend", function (e) {
      var t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; if (Date.now() - t0 > 700) return;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.4) go(dx < 0 ? 1 : -1);
      else if (dy > 90 && Math.abs(dy) > Math.abs(dx) * 1.4) closeViewer();
    }, { passive: true });
    return r;
  }
  function open(i) {
    var list = allItems(); if (!list.length) return;
    if (list.some(function (s) { return s.ph; })) { say("Se încarcă calendarul…"); return; }
    var st0 = list[Math.max(0, Math.min(list.length - 1, i | 0))];
    if (st0 && (st0.kind === "ev" || st0.kind === "ap" || st0.kind === "sf" || st0.kind === "ut" || st0.kind === "ve")) { openVerses(st0); return; }
    list.forEach(function (s) { if (s.kind !== "us") ensure(s); });
    if (!viewer) viewer = { root: build(), list: list, i: 0 };
    viewer.list = list; viewer.i = Math.max(0, Math.min(list.length - 1, i | 0));
    document.body.classList.add("pv-on"); try { window.NikaTrack && NikaTrack("Povești"); } catch (e) { } show();
  }
  function closeViewer() { if (!viewer) return; viewer.root.remove(); viewer = null; document.body.classList.remove("pv-on"); }
  function go(d) { if (!viewer) return; var n = viewer.i + d; if (n >= viewer.list.length) { closeViewer(); return; } if (n < 0) return; viewer.i = n; show(); }
  // Sus, în povestea zilei: ziua liturgică și sfântul zilei, luate automat din calendarul liturgic (câmpurile „titlu” și „sfinți”), în loc de oră/dată.
  function dayHead(st) {
    try {
      var X = K(), c = X.curCal ? X.curCal()[dayKey(st.date)] : null; if (!c) return "";
      var t = String(c.titlu || "").replace(/\s+/g, " ").trim(), sf = (c.sfinti || []).map(function (s) { return String(s || "").replace(/\s+/g, " ").trim(); }).filter(Boolean);
      if (!t) return sf.slice(0, 2).join(" · ");
      // dacă titlul nu-l conține deja pe primul sfânt, îl adăugăm după el
      if (sf.length && plain(t).indexOf(plain(sf[0]).slice(0, 14)) < 0) t += " · " + sf[0];
      return t;
    } catch (e) { return ""; }
  }
  /* ---------------- Explicație: comentariul Sfinților Părinți la verset, pe Catena Bible ---------------- */
  // Codurile cărților pe catenabible.com (verificate pe site). Cheile: abrevierea din aplicație, fără diacritice și cu litere mici.
  var CATENA = {
    // Noul Testament
    mt: "mt", mc: "mk", lc: "lk", in: "jn", fa: "acts", fap: "acts", rom: "rom", "1cor": "1cor", "2cor": "2cor", gal: "gal", ef: "eph", fil: "phil", col: "col",
    "1tes": "1thes", "2tes": "2thes", "1tim": "1tm", "2tim": "2tm", tit: "ti", flm: "phlm", evr: "heb", iac: "jas", "1pt": "1pt", "2pt": "2pt",
    "1in": "1jn", "2in": "2jn", "3in": "3jn", iuda: "jude", ap: "rv", apoc: "rv",
    // Vechiul Testament
    gen: "gn", ex: "ex", lev: "lv", num: "nm", dt: "dt", ios: "jo", jud: "jgs", rut: "ru", "1sam": "1sm", "2sam": "2sm", "1rg": "1kgs", "2rg": "2kgs",
    tob: "tb", est: "est", "1mac": "1mc", "2mac": "2mc", iob: "jb", prov: "prv", ecl: "eccl", ct: "sg", int: "ws", sir: "sir",
    is: "is", ier: "jer", plang: "lam", bar: "bar", ez: "ez", dan: "dn", os: "hos", il: "jl", am: "am", abd: "ob", iona: "jon", mih: "mi", na: "na",
    hab: "hb", sof: "zep", ag: "hg", zah: "zec", mal: "mal"
  };
  function catenaUrl(st, c) {
    var cv = (c && c.q && c.q.cv) || {}, ref = String(cv.ref || st.ref || "");
    var bk = (ref.match(/^\s*(\d?[A-Za-zĂÎÂȘȚăîâșț]+)/) || [])[1] || "", code = CATENA[plain(bk)];
    var m = ref.match(/(\d+)\s*,\s*(\d+)/); if (!code || !m) return "";
    var ch = cv.c || m[1], v = cv.c ? cv.v : m[2];
    return "https://catenabible.com/bible/nkjv/" + code + "/" + ch + "/" + v + "/patristics";
  }
  function openExplicatie() {
    if (!viewer) return; var st = viewer.list[viewer.i], u = catenaUrl(st, cards[st.key]);
    if (!u) { say("Nu am găsit versetul pentru explicație."); return; }
    var Cap = window.Capacitor && window.Capacitor.Plugins;
    try { if (Cap && Cap.Browser && Cap.Browser.open) { Cap.Browser.open({ url: u }); return; } } catch (e) { }
    window.open(u, "_blank", "noopener");
  }

  function show() {
    if (!viewer) return; var st = viewer.list[viewer.i], c = cards[st.key], r = viewer.root;
    var isUs = st.kind === "us", g = groupOf(st), grp = viewer.list.filter(function (x) { return groupOf(x) === g; }), pos = grp.indexOf(st);
    var tEl = r.querySelector("#pv-t"), dh = isUs ? "" : dayHead(st);
    tEl.textContent = isUs ? (K().nameOf ? K().nameOf(st.author) : "Membru") + " · " + ago(st.created) : (dh || st.label);
    tEl.classList.toggle("pv-day", !!dh);
    r.querySelector("#pv-bars").innerHTML = grp.map(function (_, k) { return '<i class="' + (k <= pos ? "on" : "") + '"></i>'; }).join("");
    var cp = r.querySelector("#pv-cap-v"); cp.textContent = isUs ? st.caption : ""; cp.style.display = isUs && st.caption ? "block" : "none";
    var xx = K(), canDel = isUs && xx.S && (st.author === xx.S.uid || (xx.isAdmin && xx.isAdmin()));
    r.querySelector(".pv-share").style.display = isUs ? "none" : ""; r.querySelector(".pv-save").style.display = isUs ? "none" : "";
    r.querySelector(".pv-del").style.display = canDel ? "" : "none";
    r.querySelector(".pv-exp").style.display = (!isUs && (st.kind === "ev" || st.kind === "ap" || st.kind === "pz") && catenaUrl(st, c)) ? "" : "none";
    var im = r.querySelector("#pv-img"), wait = r.querySelector("#pv-wait"), ok = !!(c && c.url);
    im.style.visibility = ok ? "visible" : "hidden"; wait.style.display = ok ? "none" : "flex"; if (ok) im.src = c.url;
    r.querySelector(".pv-share").disabled = !ok; r.querySelector(".pv-save").disabled = !ok;
    r.querySelector(".pv-prev").style.display = viewer.i > 0 ? "" : "none";
  }
  function blobToB64(b) { return new Promise(function (res, rej) { var fr = new FileReader(); fr.onload = function () { res(String(fr.result).split(",")[1] || ""); }; fr.onerror = rej; fr.readAsDataURL(b); }); }
  function say(m) { try { K().toast(m); } catch (e) { } }
  async function share() {
    if (!viewer) return; var st = viewer.list[viewer.i], c = cards[st.key]; if (!c || !c.blob) return;
    var link = (K().siteLink && K().siteLink()) || "";
    var caption = "Distribuit din NIKA" + (link ? "\n" + link : "");            // însoțește poza în cealaltă aplicație
    var plainTxt = fullText(c.q || {}) + (link ? "\n" + link : "");               // dacă nu se poate trimite poza
    var nm = "NIKA-" + st.kind + "-" + dayKey(st.date) + ".jpg", file = null;
    try { file = new File([c.blob], nm, { type: "image/jpeg" }); } catch (e) { }
    var Cap = window.Capacitor && window.Capacitor.Plugins, CapShare = Cap && Cap.Share, CapFs = Cap && Cap.Filesystem;
    try {
      if (CapShare && CapFs) {   // aplicația instalată: poza se scrie în cache și se trimite cu textul „Distribuit din NIKA"
        try {
          await CapFs.writeFile({ path: nm, data: await blobToB64(c.blob), directory: "CACHE" });
          var u = await CapFs.getUri({ path: nm, directory: "CACHE" });
          return await CapShare.share({ title: "NIKA", text: caption, files: [u.uri], dialogTitle: "Distribuie" });
        } catch (e) { if (e && /cancel|dismiss/i.test(String(e.message || e))) return; }
      }
      if (CapShare) return await CapShare.share({ title: "NIKA", text: plainTxt, dialogTitle: "Distribuie" });
      if (navigator.share && file && navigator.canShare && navigator.canShare({ files: [file] })) return await navigator.share({ files: [file], title: "NIKA", text: caption });
      if (navigator.share) return await navigator.share({ title: "NIKA", text: plainTxt });
    } catch (e) { if (e && e.name === "AbortError") return; }
    try { await navigator.clipboard.writeText(plainTxt); say("Textul a fost copiat. Poți salva și poza."); }
    catch (e) { say("Nu s-a putut distribui pe acest dispozitiv. Salvează poza."); }
  }
  function save() {
    if (!viewer) return; var st = viewer.list[viewer.i], c = cards[st.key]; if (!c || !c.url) return;
    var a = document.createElement("a"); a.href = c.url; a.download = "NIKA-" + st.kind + "-" + dayKey(st.date) + ".jpg"; document.body.appendChild(a); a.click(); a.remove();
    say("Poza a fost salvată.");
  }


  /* ---------------- Evanghelia / Apostolul zilei: versetele pe rând, ecran întreg (v319) ---------------- */
  var vv = null;   // { root, st, vs, i, tm }
  var VV_BG = [["#3a2a8a", "#2a7ab0"], ["#4a2f9a", "#ee7f86"], ["#26256f", "#6c52c0"], ["#4b2a7c", "#f2a35a"], ["#1f3a7a", "#3aa0b0"], ["#5a2a6a", "#e0705a"]];
  function capF(s) { s = String(s || ""); return s.charAt(0).toUpperCase() + s.slice(1); }
  function vvTime() { var d = new Date(); return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); }
  function vvDate() {
    var d = new Date(), w = "", m = "";
    try { w = d.toLocaleDateString((window.NikaI18n ? NikaI18n.loc() : "ro-RO"), { weekday: "long" }); m = d.toLocaleDateString((window.NikaI18n ? NikaI18n.loc() : "ro-RO"), { month: "long" }); } catch (e) { }
    return d.getDate() + " " + capF(m) + " · " + capF(w);
  }
  // Sfântul zilei (sau ziua liturgică, dacă nu e niciun sfânt) din calendarul liturgic
  function vvSaint(st) {
    try {
      var X = K(), c = X.curCal ? X.curCal()[dayKey(st.date)] : null; if (!c) return "";
      var sf = (c.sfinti || []).map(function (x) { return String(x || "").replace(/\s+/g, " ").trim(); }).filter(Boolean);
      return sf.length ? sf.slice(0, 2).join(" · ") : String(c.titlu || "").replace(/\s+/g, " ").trim();
    } catch (e) { return ""; }
  }
  function vvClean(t, vn) {
    t = String(t || "").replace(/\s*#\d+\s*,\s*\d+\s*/g, " ");                     // marcaje de tip #13,11
    if (vn != null) t = t.replace(new RegExp("^\\s*" + String(vn).replace(/[^0-9a-z]/gi, "") + "(?=\\D)"), "");   // numărul versetului lipit în față
    t = t.replace(/[\[\]{}<>]/g, "").replace(/[#*†‡§¶^_|\\]/g, "").replace(/\s{2,}/g, " ");   // paranteze drepte/acolade și alte semne care nu sunt în verset
    return t.trim();
  }
  function vvFavKey(st, v) { return st.kind + "|" + dayKey(st.date) + "|" + (v.c || 0) + "," + v.v; }
  function vvFavs() { try { return JSON.parse(lsGet("nika-vv-fav") || "{}") || {}; } catch (e) { return {}; } }
  function vvLabel(st) { return st.label; }
  function openVerses(st) {
    var isQ = st.kind === "sf", isS = st.kind === "ut" || st.kind === "ve";
    if (!isQ && !isS && !st.ref) {
      // Ziua lipseste din tabelul „calendar”: luam referinta din Agenda liturgica (ca si pentru imaginea povestii), apoi deschidem.
      if (!st.noref) { say("Lectura zilei nu e încă în calendar."); return; }
      var X0 = K(), rc0 = false; try { rc0 = !!(X0.isRC && X0.isRC()); } catch (e) { }
      fetchAutoRef(rc0 ? "lecturi" : (st.kind === "ap" ? "apostol" : "evanghelie"), st.date).then(function (ref) {
        var arr = Array.isArray(ref) ? ref.slice() : (ref ? [String(ref)] : []);
        if (rc0) arr = st.kind === "ap" ? arr.slice(0, -1).filter(function (x) { return !/^\s*Ps\b/.test(x); }) : arr.slice(-1);   // RC: lecturile dinaintea Evangheliei (fără psalm) / Evanghelia
        arr = arr.filter(function (x) { return okRef(x); }).map(function (x) { return cleanRef(x); });
        if (!arr.length) { say("Lectura zilei nu e încă în calendar."); return; }
        st.ref = arr[0]; st.refs = arr; openVerses(st);
      });
      return;
    }
    if (vv) closeVerses();
    var r = document.createElement("div"); r.className = "vv-root"; r.setAttribute("role", "dialog"); r.setAttribute("aria-modal", "true"); r.setAttribute("aria-label", st.label);
    var mount = '<svg class="vv-land" viewBox="0 0 400 120" preserveAspectRatio="none" aria-hidden="true"><polygon points="0,120 0,70 70,28 140,75 220,40 300,82 400,50 400,120" fill="rgba(40,30,100,.55)"/><polygon points="0,120 0,92 90,72 180,96 270,70 400,98 400,120" fill="rgba(20,60,110,.7)"/></svg>';
    r.innerHTML = '<div class="vv-bg"><i class="vv-bgi" data-i="0"></i><i class="vv-bgi" data-i="1"></i></div><div class="vv-top"><button type="button" class="vv-ic" data-vv="fav" aria-label="Favorit">♡</button>' +
      '<div class="vv-clock"><b id="vv-dt"></b><small id="vv-sf"></small></div><button type="button" class="vv-ic" data-vv="close" aria-label="Închide">✕</button></div>' +
      '<div class="vv-ref"><b id="vv-ref"></b><span>' + esc(vvLabel(st)) + '</span></div>' +
      '<div class="vv-ver" id="vv-ver" style="font-size:12px;opacity:.75;padding:0 2px 6px"></div>' +
      '<div class="vv-body" id="vv-body"><div class="vv-txt" id="vv-txt">Se pregătește…</div></div>' + mount +
      '<div class="vv-bar"><button type="button" class="vv-ic vv-share" data-vv="share" aria-label="Distribuie">➤</button>' +
      '<div class="vv-nav"><button type="button" class="vv-ar" data-vv="prev" aria-label="Înapoi">‹</button><button type="button" class="vv-amen" data-vv="expl">Explicație <i>↗</i></button><button type="button" class="vv-ar" data-vv="next" aria-label="Înainte">›</button></div></div>';
    document.body.appendChild(r); document.body.classList.add("pv-on");
    vv = { root: r, st: st, vs: [], i: 0, tm: 0 };
    var x0 = 0, y0 = 0, t0 = 0, atTop = true, atBot = true, sc0 = 0, bodyEl = r.querySelector("#vv-body");
    r.addEventListener("touchstart", function (e) {
      var t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; t0 = Date.now(); sc0 = bodyEl.scrollTop;
      atTop = sc0 <= 2; atBot = sc0 + bodyEl.clientHeight >= bodyEl.scrollHeight - 2;
    }, { passive: true });
    // v331: textul lung se derulează nativ (touch-action:pan-y pe .vv-body); la alt verset se trece doar la capăt de text
    r.addEventListener("touchend", function (e) {
      var t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; if (Date.now() - t0 > 1200) return;
      if (Math.abs(dy) > 50 && Math.abs(dy) > Math.abs(dx) * 1.2) { if (dy < 0 && atBot) vvGo(1); else if (dy > 0 && atTop) vvGo(-1); }   // de jos în sus = versetul următor
      else if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.4) vvGo(dx < 0 ? 1 : -1);
    }, { passive: true });
    var wt = 0;
    r.addEventListener("wheel", function (e) {
      var n = Date.now(); if (n - wt < 500 || Math.abs(e.deltaY) < 20) return;
      var atB = bodyEl.scrollTop + bodyEl.clientHeight >= bodyEl.scrollHeight - 2, atT = bodyEl.scrollTop <= 2;
      if (e.deltaY > 0 && atB) { wt = n; vvGo(1); } else if (e.deltaY < 0 && atT) { wt = n; vvGo(-1); }
    }, { passive: true });
    var dt = r.querySelector("#vv-dt"), sf = r.querySelector("#vv-sf"); dt.textContent = vvDate(); sf.textContent = vvSaint(st);
    r.querySelector("#vv-ref").textContent = (isQ || isS) ? "" : verseRef(st, { c: 0 }) + "";
    if (isS) r.classList.add("vv-slj");
    var me = vv;
    var load = isS ? (K().slujbaTextFor ? K().slujbaTextFor(st.kind === "ve" ? "vecernie" : "utrenie", st.date) : Promise.resolve("")).then(function (t) { t = String(t || "").replace(/\r/g, "").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim(); if (vv === me && t) { var ve = r.querySelector("#vv-ver"); if (ve) ve.textContent = st.kind === "ve" ? "Vecernia sfântului zilei (ritul greco-catolic) · slujba de seară aparține deja zilei liturgice următoare" : "Utrenia sfântului zilei (ritul greco-catolic)"; } return t ? [{ c: 0, v: "", t: t, raw: true }] : []; }) : isQ ? quoteFor(st).then(function (q) { if (vv === me) { me.by = q.by || ""; r.querySelector("#vv-ref").textContent = me.by; } return q.text ? [{ c: 0, v: "", t: q.text }] : []; }) : readingsAll(st).then(function(vs) {
      // Dacă textul biblic nu a putut fi încărcat, folosim fallback din Agenda liturgică
      if (vs && vs.length) { var vn = { VBRC2020: "Biblia Romano-Catolică (VBRC2020)", NTR: "Noua Traducere Românească (NTR) · nu este ediția romano-catolică" }, ve = r.querySelector("#vv-ver"); if (ve && vs[0].ver) ve.textContent = "Versiunea: " + (vn[vs[0].ver] || vs[0].ver); return vs; }
      return quoteFor(st).then(function(q) {
        if (vv !== me) return [];
        if (q && q.text) {
          if (q.by) { try { vv.root.querySelector("#vv-ref").textContent = q.by; } catch(e) {} }
          return [{ c: 0, v: "", t: q.text }];
        }
        // Ultimul fallback: mesaj cu link direct la Agenda liturgică
        var X2 = K(); var agUrl = "";
        try { agUrl = X2.siteLink ? "" : ""; var d2 = new Date();
          agUrl = "https://mobile.catholica.ro/" + (X2.isRC && X2.isRC() ? "arc" : "agc") + d2.getFullYear() + "/zile/lectura" + String(d2.getMonth()+1).padStart(2,"0") + String(d2.getDate()).padStart(2,"0") + ".html";
        } catch(e) {}
        return agUrl ? [{ c: 0, v: "", t: "Textul nu a putut fi încărcat. Deschide Agenda liturgică pentru a citi lectura zilei." }] : [];
      });
    });
    load.then(function (vs) {
      if (vv !== me) return;
      vs = (vs || []).map(function (x) { return { c: x.c, v: x.v, t: x.raw ? x.t : vvClean(x.t, x.v), rf: x.rf, ver: x.ver }; }).filter(function (x) { return x.t; });
      if (!vs.length && isS) { r.querySelector("#vv-txt").textContent = "Textul pentru " + st.label + " nu a putut fi încărcat acum. Încearcă din nou peste puțin timp."; return; }
      if (!vs.length) { r.querySelector("#vv-txt").textContent = "Lectura zilei nu a putut fi încărcată. Deschide Agenda liturgică pentru textul complet."; return; }
      me.vs = vs; me.i = 0; vvShow();
    });
  }
  function closeVerses() { exClose(); if (!vv) return; vv.root.remove(); vv = null; if (!viewer && !addSt) document.body.classList.remove("pv-on"); }
  function vvGo(d) {
    if (!vv || !vv.vs.length) return; var n = vv.i + d;
    if (n < 0) return; if (n >= vv.vs.length) { if (d > 0 && vv.st.kind !== "ut" && vv.st.kind !== "ve") { closeVerses(); } return; }   // textul slujbei se derulează; nu se închide la capăt
    vv.dir = d; vv.i = n; vvShow();
  }
  // Literele se micșorează la versetele lungi, ca textul să rămână deasupra icoanei (icoana începe la ~38% din înălțime)
  function vvFitText(r, tx) {
    try {
      if (r.classList.contains("vv-slj")) { tx.style.fontSize = ""; return; }   // slujbele: litere fixe, textul se derulează în jos
      var bodyEl = r.querySelector("#vv-body"), avail = r.clientHeight * 0.38 - bodyEl.offsetTop - 16, px = 26;
      tx.style.fontSize = px + "px";
      while (px > 14 && tx.offsetHeight > avail) { px -= 1; tx.style.fontSize = px + "px"; }
    } catch (e) { }
  }
  function vvShow() {
    if (!vv || !vv.vs.length) return; var r = vv.root, v = vv.vs[vv.i], g = VV_BG[vv.i % VV_BG.length];
    var ib = r.querySelectorAll(".vv-bgi"); for (var k = 0; k < ib.length; k++) ib[k].classList.toggle("on", k === (vv.i % 2));   // verset după verset: Pantocrator, apoi Theotokos, și tot așa
    var tx = r.querySelector("#vv-txt");
    if (r.classList.contains("vv-slj")) {   // slujbe: fiecare rând = paragraf separat; titlurile (SINAXAR, Stih, Glasul…) cu spațiu mai mare deasupra
      var HD = /^(SINAXAR|Sinaxar|Glasul|Slav[ăa]|Și acum|Si acum|Stih|Troparul|Condacul|Sedealna|Cântarea|Cantarea|Irmos|Axioanele|Prochimen|Evanghelia|Apostolul|Luminânda|Svetilna|Antifon|Ectenie|Binecuvântat|Dumnezeu este|Psalmul|Pe Dumnezeu|Imnul)/;
      tx.innerHTML = String(v.t).split(/\n+/).map(function (l) { l = l.trim(); if (!l) return ""; var up = l.length <= 40 && l === l.toUpperCase() && /[A-ZĂÂÎȘȚ]/.test(l); var hd = up || (l.length <= 60 && HD.test(l)); return '<p class="vv-p' + (hd ? " vv-h" : "") + '">' + esc(l) + '</p>'; }).join("");
    } else tx.textContent = v.t; tx.classList.remove("vv-up", "vv-dn"); void tx.offsetWidth; tx.classList.add(vv.dir < 0 ? "vv-dn" : "vv-up");
    r.querySelector("#vv-body").scrollTop = 0;
    if (vv.st.kind !== "sf" && vv.st.kind !== "ut" && vv.st.kind !== "ve" && v.c) { var rf = r.querySelector("#vv-ref"); if (rf) rf.textContent = verseRef(vv.st, v); }   // sus apare versetul curent (ex. Luca 21,29)
    vvFitText(r, tx);
    r.querySelector('[data-vv="prev"]').style.visibility = vv.i > 0 ? "visible" : "hidden";
    r.querySelector('[data-vv="next"]').style.visibility = vv.i < vv.vs.length - 1 ? "visible" : "hidden";
    r.querySelector(".vv-amen").style.visibility = (vv.st.kind === "sf" || vv.st.kind === "ut" || vv.st.kind === "ve") ? "hidden" : "visible";
    var f = r.querySelector('[data-vv="fav"]'), on = !!vvFavs()[vvFavKey(vv.st, v)]; f.textContent = on ? "♥" : "♡"; f.classList.toggle("on", on);
  }
  function vvFav() {
    if (!vv || !vv.vs.length) return; var v = vv.vs[vv.i], k = vvFavKey(vv.st, v), all = vvFavs();
    if (all[k]) delete all[k]; else all[k] = 1; lsSet("nika-vv-fav", JSON.stringify(all)); vvShow();
  }
  // „Explicație”: deschide versetul de pe ecran în Catena Bible (explicațiile Sfinților Părinți, verset cu verset)
  function vvCatenaUrl() {
    if (!vv || !vv.vs.length || vv.st.kind === "sf" || vv.st.kind === "ut" || vv.st.kind === "ve") return "";
    var v = vv.vs[vv.i], ref = String(v.rf || vv.st.ref || "");
    var bk = (ref.match(/^\s*(\d?[A-Za-zĂÎÂȘȚăîâșț]+)/) || [])[1] || "", code = CATENA[plain(bk)], m = ref.match(/(\d+)\s*,\s*(\d+)/);
    var ch = v.c || (m && m[1]);
    if (!code || !ch || !v.v) return "";
    return "https://catenabible.com/bible/nkjv/" + code + "/" + ch + "/" + v.v + "/patristics";
  }
  /* v335: explicația Sfinților Părinți (Catena Aurea) pentru Evanghelii: tradusă pe server, pregătită din ajun, afișată în aplicație */
  var EXB = { mt: 1, mk: 1, lk: 1, jn: 1 };
  function exLang() { try { return String(window.NikaI18n ? NikaI18n.loc() : "ro-RO").slice(0, 2).toLowerCase() || "ro"; } catch (e) { return "ro"; } }
  function exParse(ref) {
    ref = String(ref || ""); var bk = (ref.match(/^\s*(\d?[A-Za-zĂÎÂȘȚăîâșț]+)/) || [])[1] || "", b = CATENA[plain(bk)];
    var m = ref.match(/(\d+)\s*,\s*(\d+)(?:\s*[-–]\s*(?:(\d+)\s*,\s*)?(\d+))?/);
    if (!b || !EXB[b] || !m) return null;
    return { b: b, c: +m[1], a: +m[2], z: m[3] ? 999 : (+m[4] || +m[2]) };
  }
  // Explicațiile pentru un verset (c = capitol, n = verset): din telefon dacă le avem, altfel de la server (cu timp maxim)
  function exLoad(ref, c, n) {
    var p = exParse(ref); if (!p || !(n > 0)) return Promise.resolve(null);
    var tl = exLang(), ck = "nika-ex2-" + p.b + c + "-" + n + "-" + tl, hit = lsGet(ck);
    if (hit) { try { var o = JSON.parse(hit); if (o && o.length && o.every(function (x) { return x.audioId; })) return Promise.resolve({ p: p, items: o, ck: ck }); } catch (e) { } }
    var ctl = typeof AbortController !== "undefined" ? new AbortController() : null, to = setTimeout(function () { try { ctl && ctl.abort(); } catch (e) { } }, 25000);
    return fetch("/explicatie?b=" + p.b + "&c=" + c + "&n=" + n + "&tl=" + tl, ctl ? { signal: ctl.signal } : undefined)
      .then(function (r) { return r.ok ? r.json() : {}; })
      .then(function (j) { clearTimeout(to); var it = (j && j.items) || []; if (it.length && it.every(function (x) { return x.tr !== false; })) lsSet(ck, JSON.stringify(it)); return { p: p, items: it, ck: ck, limit: !!(j && j.limit) }; })
      .catch(function () { clearTimeout(to); return { p: p, items: [], ck: ck }; });
  }
  var _exDays = "";
  // Din ajun: pregătim (și traducem pe server) explicațiile pentru Evanghelia de azi și de mâine, verset cu verset, ca „Explicație” să se deschidă instant
  function exPrefetch() {
    try {
      var X = K(); if (!(X.S && X.S.calLoaded && !X.S.calErr) || !X.curCal) return;
      var k = dayKey(new Date()); if (_exDays === k) return; _exDays = k;
      var rc = !!(X.isRC && X.isRC()), cal = X.curCal(), refs = [];
      [0, 1].forEach(function (n) {
        var c = cal[dayKey(new Date(Date.now() + n * 864e5))], ref = "";
        if (!c) return;
        if (rc) { var g = X.readingLabels(c.lecturi).find(function (x) { return x.label === "Evanghelia"; }); ref = g ? g.abbr : ""; } else ref = (c.evanghelie || [])[0];
        if (okRef(ref)) refs.push(cleanRef(ref));
      });
      var jobs = [];
      refs.forEach(function (ref) { var p = exParse(ref); if (!p) return; var z = p.z <= p.a + 40 ? p.z : p.a + 15; for (var n = p.a; n <= z; n++) jobs.push([ref, p.c, n]); });
      var covered = {};
      (function next() {
        var j = jobs.shift(); if (!j) return;
        if (covered[j[0] + "|" + j[2]]) return next();
        exLoad(j[0], j[1], j[2]).then(function (r) {
          if (!r || !r.items.length) { return; }   // la prima eroare ne oprim (reîncercăm mâine/la următoarea deschidere)
          r.items.forEach(function (x) { (x.v || []).forEach(function (v) { covered[j[0] + "|" + v] = 1; }); });
          setTimeout(next, 500);
        });
      })();
    } catch (e) { }
  }
  var exEl = null;
  function exClose() { if (exEl) { exEl.remove(); exEl = null; } }
  function exShell(title) {
    exClose();
    var d = document.createElement("div"); d.className = "vv-ex"; d.setAttribute("role", "dialog");
    d.innerHTML = '<div class="vv-ex-h"><b>' + esc(title) + '</b><button type="button" class="vv-ic" data-vv="exclose" aria-label="Închide">✕</button></div>' +
      '<div class="vv-ex-b"><div class="vv-ex-load"><i class="vv-spin"></i><span>Se încarcă explicația Sfinților Părinți…</span></div></div>';
    document.body.appendChild(d); exEl = d; return d;
  }
  function exFill(d, items, lim) {
    d.querySelector(".vv-ex-b").innerHTML = items.map(function (x) {
      var audio = x.audioId ? '<div class="vv-ex-audio"><button type="button" class="btn vv-ex-play" data-audio-id="' + esc(x.audioId) + '">▶ Ascultă comentariul</button><span class="vv-ex-audio-status" aria-live="polite"></span><audio controls preload="none" style="display:none"></audio></div>' : '';
      return '<div class="vv-ex-i">' + (x.fathers ? '<h4>' + esc(x.fathers) + '</h4>' : "") + (x.tr === false ? '<small class="vv-ex-n">' + (lim ? "Traducerea automată nu e disponibilă acum (limita zilei): textul e în engleză. Se reia după ora 02:00." : "Încă netradus în română: textul original e în engleză. Se traduce în fundal; redeschide peste puțin timp.") + '</small>' : "") + '<p>' + esc(x.text) + '</p>' + audio + '</div>';
    }).join("") + '<small>Catena Aurea · Sf. Toma d\'Aquino · traducere automată</small>';
    Array.prototype.forEach.call(d.querySelectorAll(".vv-ex-play"), function (btn) {
      btn.addEventListener("click", async function () {
        var wrap = btn.parentNode, status = wrap.querySelector(".vv-ex-audio-status"), player = wrap.querySelector("audio"), id = btn.getAttribute("data-audio-id"), url = "/explicatie-audio?id=" + encodeURIComponent(id);
        if (player.src && player.paused) { try { await player.play(); return; } catch (e) { } }
        btn.disabled = true; status.textContent = " Se pregătește înregistrarea…";
        try {
          var ready = false;
          for (var attempt = 0; attempt < 40; attempt++) {
            var r = await fetch(url, { cache: "no-store" });
            if (r.ok) { ready = true; break; }
            if (r.status !== 202) { var err = await r.json().catch(function () { return {}; }); throw new Error(err.error || "Serviciul audio nu este configurat."); }
            await new Promise(function (resolve) { setTimeout(resolve, 3000); });
          }
          if (!ready) throw new Error("Înregistrarea durează mai mult. Încearcă din nou în câteva momente.");
          player.src = url; player.style.display = "block"; status.textContent = ""; await player.play();
        } catch (e) { status.textContent = " " + (e && e.message || "Audio indisponibil momentan."); }
        finally { btn.disabled = false; }
      });
    });
  }
  // Sfinții Părinți la orice verset din Biblie (HistoricalChristianFaith, domeniu public), traduși la cerere pe server
  function pvParse(ref) {
    ref = String(ref || ""); var bk = (ref.match(/^\s*(\d?[A-Za-zĂÎÂȘȚăîâșț]+)/) || [])[1] || "", code = CATENA[plain(bk)], m = ref.match(/(\d+)\s*,\s*(\d+)/);
    return code && m ? { b: code, c: +m[1], a: +m[2] } : null;
  }
  function parRender(d, items, left, fin, lim) {
    d.querySelector(".vv-ex-b").innerHTML = items.map(function (x) {
      return '<div class="vv-ex-i"><h4>' + esc(x.f || "") + (x.an && x.an < 3000 ? ' <small>(' + (x.an < 0 ? -x.an + " î.Hr." : "sec. " + (Math.floor((x.an - 1) / 100) + 1)) + ')</small>' : "") + '</h4>' +
        (x.tr === false ? '<small class="vv-ex-n">' + (lim ? "Traducerea automată nu e disponibilă acum (limita zilei): text în engleză" : "Încă netradus: text în engleză" + (fin ? "" : ", se traduce…")) + '</small>' : "") + '<p>' + esc(x.t).replace(/\n+/g, "</p><p>") + '</p>' + (x.s ? '<small>' + esc(x.s) + '</small>' : "") + '</div>';
    }).join("") + (left > 0 ? (fin || lim ? '<small class="vv-ex-n">' + (lim ? "Restul rămâne în engleză până se reface limita de traducere (după ora 02:00)." : "Restul se traduce în fundal; redeschide peste puțin timp.") + '</small>' : '<div class="vv-ex-load"><i class="vv-spin"></i><span>Se traduc ' + left + ' comentarii…</span></div>') : "") +
      '<small>Sfinții Părinți · surse în domeniul public (HistoricalChristianFaith) · traducere automată</small>';
  }
  // none(err): err = true când cererea a eșuat (rețea / server ocupat), false când serverul a răspuns, dar nu are nimic pentru verset
  function parFill(d, b, c, n, none) {
    var tries = 0, last = null;
    (function go() {
      var ctl = typeof AbortController !== "undefined" ? new AbortController() : null, to = setTimeout(function () { try { ctl && ctl.abort(); } catch (e) { } }, 30000);
      fetch("/parinti-vers?b=" + encodeURIComponent(b) + "&c=" + c + "&n=" + n + "&tl=" + exLang(), ctl ? { signal: ctl.signal } : undefined)
        .then(function (r) { if (!r.ok) throw new Error("http " + r.status); return r.json(); })
        .then(function (j) {
          clearTimeout(to); if (exEl !== d) return;
          var it = (j && j.items) || [];
          if (!it.length) { none(false); return; }
          var more = j.left > 0 && !j.limit && !j.oprit && ++tries < 14;
          last = { items: it, left: j.left || 0 };
          parRender(d, it, j.left || 0, !more, !!j.limit);   // se afișează imediat, cu engleză acolo unde nu e tradus încă
          if (more) setTimeout(function () { if (exEl === d) go(); }, 4000);
        }).catch(function () {
          clearTimeout(to); if (exEl !== d) return;
          if (last) parRender(d, last.items, last.left, true); else none(true);
        });
    })();
  }
  function vvExplic() {
    if (!vv || !vv.vs.length) return; var v = vv.vs[vv.i], st = vv.st, title = verseRef(st, v);
    var web = function () {
      var u = vvCatenaUrl(); if (!u) { say("Nu am găsit explicația pentru acest verset."); return; }
      var Cap = window.Capacitor && window.Capacitor.Plugins;
      try { if (Cap && Cap.Browser && Cap.Browser.open) { Cap.Browser.open({ url: u }); return; } } catch (e) { }
      window.open(u, "_blank", "noopener");
    };
    var p = exParse(v.rf || st.ref), q = pvParse(v.rf || st.ref), n = +v.v;
    var noneFn = function (d) {
      return function (err) {
        if (exEl !== d) return;
        d.querySelector(".vv-ex-b").innerHTML = '<div class="vv-ex-load"><span>' + (err ? "Nu s-a putut încărca acum explicația (conexiune slabă sau serverul e ocupat). Încearcă din nou." : "Nu am găsit încă explicația Sfinților Părinți pentru acest verset. Biblioteca se completează treptat.") + '</span></div>' +
          (err ? '<button type="button" class="btn primary vv-ex-web vv-ex-retry" style="margin-right:8px">Încearcă din nou</button>' : "") +
          (vvCatenaUrl() ? '<button type="button" class="btn' + (err ? "" : " primary") + ' vv-ex-web vv-ex-cat">Deschide pe Catena Bible</button>' : "");
        var bt = d.querySelector(".vv-ex-cat"); if (bt) bt.onclick = function () { exClose(); web(); };
        var rt = d.querySelector(".vv-ex-retry"); if (rt) rt.onclick = function () { exClose(); vvExplic(); };
      };
    };
    if (!p) {   // în afara Evangheliilor: Sfinții Părinți din baza deschisă
      if (!q || !(n > 0)) { web(); return; }
      var d0 = exShell(title); parFill(d0, q.b, v.c || q.c, n, noneFn(d0)); return;
    }
    var ch = v.c || p.c; if (!(n > 0)) { web(); return; }
    var d = exShell(title);   // se deschide imediat, cu „se încarcă”, ca să se vadă că a mers apăsarea
    exLoad(v.rf || st.ref, ch, n).then(function (r) {
      if (exEl !== d) return;   // între timp a fost închis
      if (r && r.items.length) { exFill(d, r.items, r.limit); return; }
      parFill(d, p.b, ch, n, noneFn(d));   // fără Catena Aurea pentru acest verset: încercăm Sfinții Părinți din baza deschisă
    });
  }
  async function vvShare() {
    if (!vv || !vv.vs.length) return; var v = vv.vs[vv.i], link = (K().siteLink && K().siteLink()) || "";
    var isSl = vv.st.kind === "ut" || vv.st.kind === "ve", txt = isSl ? vv.st.label + "\n\n" + v.t : "„" + v.t + "”\n— " + (vv.by || verseRef(vv.st, v)) + (link ? "\n" + link : "");
    var Cap = window.Capacitor && window.Capacitor.Plugins;
    try {
      if (Cap && Cap.Share) return await Cap.Share.share({ title: "NIKA", text: txt, dialogTitle: "Distribuie" });
      if (navigator.share) return await navigator.share({ title: "NIKA", text: txt });
    } catch (e) { if (e && e.name === "AbortError") return; }
    try { await navigator.clipboard.writeText(txt); say("Versetul a fost copiat."); } catch (e) { say("Nu s-a putut distribui pe acest dispozitiv."); }
  }

  document.addEventListener("click", function (e) {
    var vb = e.target.closest && e.target.closest("[data-vv]");
    if (vb) { var vk = vb.dataset.vv; if (vk === "close") closeVerses(); else if (vk === "prev") vvGo(-1); else if (vk === "next") vvGo(1); else if (vk === "expl") vvExplic(); else if (vk === "fav") vvFav(); else if (vk === "exclose") exClose(); else if (vk === "share") vvShare(); return; }
    var ad = e.target.closest && e.target.closest(".pv-tile[data-pvadd]"); if (ad) { e.preventDefault(); if (!canUse()) { say("Doar membrii aprobați pot adăuga povești."); return; } pickFile(); return; }
    var t = e.target.closest && e.target.closest(".pv-tile[data-pv]"); if (t) { e.preventDefault(); open(+t.dataset.pv); return; }
    var b = e.target.closest && e.target.closest("[data-pvx]"); if (!b) return;
    var k = b.dataset.pvx;
    if (k === "close") closeViewer(); else if (k === "del") delStory(); else if (k === "addcancel") cancelAdd(); else if (k === "addpub") publishAdd(); else if (k === "prev") go(-1); else if (k === "next") go(1); else if (k === "share") share(); else if (k === "save") save(); else if (k === "exp") openExplicatie();
  });
  document.addEventListener("keydown", function (e) {
    if (vv) { if (e.key === "Escape") { if (exEl) exClose(); else closeVerses(); } else if (e.key === "ArrowRight") vvGo(1); else if (e.key === "ArrowLeft") vvGo(-1); return; }
    if (!viewer) return;
    if (e.key === "Escape") closeViewer(); else if (e.key === "ArrowRight") go(1); else if (e.key === "ArrowLeft") go(-1);
  });

  function closeAny() { if (vv) closeVerses(); else if (addSt) cancelAdd(); else closeViewer(); }
  window.NikaStories = { row: row, isOpen: function () { return !!viewer || !!addSt || !!vv; }, close: closeAny, back: closeAny };
})();
