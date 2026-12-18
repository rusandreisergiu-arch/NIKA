/* NIKA · apeluri către server din aplicația nativă (Android / iPhone)
   În aplicația Capacitor pagina rulează pe https://localhost (fișierele din aplicație), nu pe site: un apel relativ
   precum fetch("/lectura-text?...") ar ajunge în folderul local al aplicației, nu la server. Aici adresele serverului
   (endpoint-urile worker-ului) se duc la site-ul real. În browser nu face nimic.
   Serverul trebuie să accepte originea aplicației (CORS): vezi _worker.js (NATIVE_ORIGINS). */
(function () {
  "use strict";
  var C = window.Capacitor;
  if (!(C && C.isNativePlatform && C.isNativePlatform()) || window.__nikaNativeApi) return;
  window.__nikaNativeApi = true;
  var SITE = "https://jhs.cunoasteticredinta.ro";
  try { var cfg = window.IMPREUNA_CONFIG || {}; if (cfg.siteUrl) SITE = String(cfg.siteUrl).replace(/\/+$/, ""); } catch (e) { }
  // aceeași listă ca în _routes.json (endpoint-urile care rulează în worker); fișierele din aplicație rămân locale
  var EXACT = [
    "minei", "minei-text", "share-target", "upload-video", "delete-video", "drive-list", "drive-file", "yt-shorts", "yt-films",
    "yt-playlist", "yt-search", "lectura-text", "explicatie", "catena-traduce", "carti-import", "carte-tr", "drive-convert",
    "parinti-import", "parinti-vers", "status-traduceri", "catena-import", "lecturi-zi", "poza-zilei", "backup",
    "podcast", "ping", "frame-ok", "link-ok", "lv-books", "lv-book", "status-vizitatori", "reader", "fam-search", "rugaciuni-text"];
  var PREFIX = ["s/", "video/", "film-img/", "bazar-img/", "lv-cover/"];
  function remote(url) {
    if (typeof url !== "string" || url.charAt(0) !== "/" || url.charAt(1) === "/") return false;
    var p = url.slice(1).split(/[?#]/)[0];
    if (EXACT.indexOf(p) >= 0) return true;
    for (var i = 0; i < PREFIX.length; i++) if (p.indexOf(PREFIX[i]) === 0) return true;
    return false;
  }
  var f = window.fetch;
  if (typeof f === "function") window.fetch = function (input, init) { return f.call(this, remote(input) ? SITE + input : input, init); };
  window.NikaNativeUrl = function (u) { return remote(u) ? SITE + u : u; };   // pentru <img>/<video>, dacă e nevoie
})();
