/* NIKA · hartă 3D Google (Google Maps 3D / Map3DElement)
   1) Pornire: tot orașul Timișoara se rotește 360° în 3D, iar sigla NIKA (fără fundal negru) stă transparentă deasupra.
   2) Orice biserică din aplicație (atingi locația ei): se deschide vederea 3D și camera se rotește 360° în jurul bisericii.
   Cere cheia Google Maps în config.js: mapsKey: "AIza..."  (Maps JavaScript API activat, cheia restricționată la domeniul site-ului).
   Fără cheie sau dacă harta nu se încarcă, aplicația se comportă ca înainte (linkul se deschide în Google Maps). */
(function () {
  "use strict";
  var CFG = function () { return window.IMPREUNA_CONFIG || {}; };
  var KEY = function () { return String(CFG().mapsKey || "").trim(); };
  var CITY = { lat: 45.7537, lng: 21.2257, alt: 60 };   // centrul Timișoarei (Piața Victoriei)
  var libP = null, church = null, intro = null;

  function load() {
    if (libP) return libP;
    libP = new Promise(function (res, rej) {
      if (!KEY()) return rej(new Error("no-key"));
      var done = false, t = setTimeout(function () { if (!done) { done = true; rej(new Error("timeout")); } }, 12000);
      window.gm_authFailure = function () { if (!done) { done = true; clearTimeout(t); } libP = null; rej(new Error("auth")); window.dispatchEvent(new Event("nika-map3d-fail")); };
      window.__nikaMapsReady = function () {
        window.google.maps.importLibrary("maps3d").then(function (l) { if (done) return; done = true; clearTimeout(t); res(l); }, function (e) { if (!done) { done = true; clearTimeout(t); rej(e); } });
      };
      var s = document.createElement("script");
      s.async = true; s.onerror = function () { if (!done) { done = true; clearTimeout(t); rej(new Error("load")); } };
      s.src = "https://maps.googleapis.com/maps/api/js?key=" + encodeURIComponent(KEY()) + "&v=beta&loading=async&language=ro&region=RO&callback=__nikaMapsReady";
      document.head.appendChild(s);
    });
    libP.catch(function () { libP = null; });
    return libP;
  }

  function makeMap(host, o) {
    return load().then(function (lib) {
      var map = new lib.Map3DElement({
        center: { lat: o.lat, lng: o.lng, altitude: o.alt },
        range: o.range, tilt: o.tilt, heading: o.heading || 0
      });
      try { map.mode = "HYBRID"; } catch (e) { }
      if (o.bare) { try { map.defaultUiDisabled = true; map.defaultUIDisabled = true; } catch (e) { } }
      map.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
      host.appendChild(map);
      if (o.pin && lib.Marker3DElement) {
        try { map.append(new lib.Marker3DElement({ position: { lat: o.lat, lng: o.lng, altitude: 0 }, altitudeMode: "RELATIVE_TO_GROUND", extruded: true })); } catch (e) { }
      }
      return map;
    });
  }

  // Rotește camera 360° în jurul unui punct, la nesfârșit (până se oprește).
  function spin(map, cam, ms) {
    var alive = true;
    function go() {
      if (!alive || !map.isConnected) return;
      try { map.flyCameraAround({ camera: cam, durationMillis: ms, repeatCount: 1 }); } catch (e) { }
    }
    map.addEventListener("gmp-animationend", go);
    go();
    return function () { alive = false; map.removeEventListener("gmp-animationend", go); try { map.stopCameraAnimation(); } catch (e) { } };
  }
  function steady(map, cb, maxMs) {
    var fired = false, f = function () { if (!fired) { fired = true; cb(); } };
    map.addEventListener("gmp-steadystate", f, { once: true });
    setTimeout(f, maxMs);
  }

  /* ---------- biserică ---------- */
  function openChurch(lat, lng, title, fallbackUrl) {
    if (church) return true;
    if (!KEY()) return false;
    var el = document.createElement("div");
    el.className = "n3d"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Biserica în 3D");
    var q = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
    el.innerHTML = '<div class="n3d-host"></div><div class="n3d-load">Se încarcă harta 3D…</div>' +
      '<div class="n3d-top"><button type="button" class="n3d-x" aria-label="Închide">‹</button><div class="n3d-t">' + q(title || "Biserica") + '</div></div>' +
      '<div class="n3d-bot"><a class="n3d-go" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=' + lat + ',' + lng + '">Drumul până acolo</a>' +
      '<a class="n3d-go alt" target="_blank" rel="noopener" href="' + q(fallbackUrl || ("https://www.google.com/maps/search/?api=1&query=" + lat + "," + lng)) + '">Deschide în Google Maps</a></div>';
    document.body.appendChild(el);
    var st = { el: el, stop: null, closed: false };
    church = st;
    var fail = function () { if (st.closed) return; close(); if (fallbackUrl) window.open(fallbackUrl, "_blank", "noopener"); };
    el.querySelector(".n3d-x").addEventListener("click", close);
    makeMap(el.querySelector(".n3d-host"), { lat: lat, lng: lng, alt: 28, range: 230, tilt: 66, heading: 0, pin: true }).then(function (map) {
      if (st.closed) { try { map.remove(); } catch (e) { } return; }
      st.map = map;
      steady(map, function () { var l = el.querySelector(".n3d-load"); if (l) l.remove(); }, 6000);
      st.stop = spin(map, { center: { lat: lat, lng: lng, altitude: 28 }, tilt: 66, range: 230 }, 28000);
      map.addEventListener("gmp-click", function () { if (st.stop) { st.stop(); st.stop = null; } });   // atingi harta: se oprește rotirea, o poți mișca singur
    }).catch(fail);
    return true;
  }
  function close() {
    if (!church) return;
    var st = church; church = null; st.closed = true;
    try { if (st.stop) st.stop(); } catch (e) { }
    try { st.map && st.map.remove(); } catch (e) { }
    st.el.remove();
  }

  // Atingerea oricărei locații de biserică (linkuri „place-link”) deschide vederea 3D; fără cheie rămâne comportamentul vechi.
  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest && e.target.closest("a.place-link");
    if (!a || !KEY() || e.defaultPrevented || e.button) return;
    var m = /[?&]query=(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/.exec(a.getAttribute("href") || "");
    if (!m) return;
    var t = a.querySelector(".hc-title,.tl-church,h2,b,.p-num") || a;
    var title = (a.dataset.n3dTitle || (t.textContent || "")).replace(/\s+/g, " ").replace(/apasă ca să vezi locația/i, "").trim().slice(0, 90);
    if (openChurch(parseFloat(m[1]), parseFloat(m[2]), title, a.href)) { e.preventDefault(); e.stopPropagation(); }
  }, true);

  /* ---------- pornire: orașul se rotește, sigla e transparentă ---------- */
  function startIntro() {
    if (!KEY() || CFG().intro3d === false) return;
    try { if (sessionStorage.getItem("nika-intro3d") === "1") return; sessionStorage.setItem("nika-intro3d", "1"); } catch (e) { }
    if (document.documentElement.classList.contains("sn-fast") || /[?&](short|p|game|q)=/.test(location.search)) return;
    var el = document.createElement("div");
    el.className = "n3d-intro";
    el.innerHTML = '<div class="n3d-host"></div><img class="n3d-logo" src="icons/nika-logo-transparent.png" alt="NIKA" width="350" height="380"><div class="n3d-word">NIKA</div><button type="button" class="n3d-skip">Intră</button>';
    document.body.appendChild(el);
    var gone = false, stop = null, map = null, timer = null;
    function end() {
      if (gone) return; gone = true; clearTimeout(timer);
      el.classList.add("out");
      setTimeout(function () { try { if (stop) stop(); } catch (e) { } try { map && map.remove(); } catch (e) { } el.remove(); }, 700);
    }
    el.querySelector(".n3d-skip").addEventListener("click", end);
    el.addEventListener("click", end);
    window.addEventListener("nika-map3d-fail", end, { once: true });
    timer = setTimeout(end, 9000);
    makeMap(el.querySelector(".n3d-host"), { lat: CITY.lat, lng: CITY.lng, alt: CITY.alt, range: 3800, tilt: 58, heading: 0, bare: true }).then(function (m) {
      if (gone) { try { m.remove(); } catch (e) { } return; }
      map = m; el.classList.add("on");
      stop = spin(m, { center: { lat: CITY.lat, lng: CITY.lng, altitude: CITY.alt }, tilt: 58, range: 3800 }, 16000);
    }).catch(end);
  }

  window.NikaMap3D = { isOpen: function () { return !!church || !!document.querySelector(".n3d-intro:not(.out)"); }, close: function () { if (church) close(); else { var i = document.querySelector(".n3d-intro .n3d-skip"); if (i) i.click(); } }, open: openChurch };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", startIntro); else startIntro();
})();
