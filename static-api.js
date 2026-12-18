/* NIKA · răspunsuri locale în locul worker-ului. Ce ar fi cerut serverului se citește din fișierele din /data (generate zilnic de GitHub),
   iar ce nu există primește un răspuns gol, ca aplicația să treacă la varianta ei de rezervă. */
(function () {
  "use strict";
  var real = window.fetch.bind(window);
  var EMPTY = ["/ping", "/minei-text", "/rugaciuni-text", "/poza-zilei", "/podcast", "/explicatie", "/explicatie-audio", "/yt-shorts", "/yt-films", "/yt-playlist", "/yt-search", "/parinti-vers", "/carte-tr",
    "/drive-list", "/drive-file", "/status-traduceri", "/status-vizitatori", "/upload-video", "/delete-video", "/lv-books", "/lv-book", "/reader", "/fam-search", "/backup", "/catena-traduce", "/link-ok", "/frame-ok"];
  var slug = function (s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, ""); };
  var json = function (o, st) { return new Response(JSON.stringify(o), { status: st || 200, headers: { "content-type": "application/json" } }); };
  function local(path, q) {
    var u = new URL(path, location.href);
    if (u.pathname === "/lectura-text") return real("data/lectura/" + slug(u.searchParams.get("ref")) + ".json").then(function (r) { return r.ok ? r : json({ text: "" }); }).catch(function () { return json({ text: "" }); });
    if (u.pathname === "/lecturi-zi") { var p = u.searchParams; return real("data/lecturi-zi/" + p.get("rit") + "-" + p.get("y") + "-" + p.get("m") + "-" + p.get("d") + ".json").then(function (r) { return r.ok ? r : json({}); }).catch(function () { return json({}); }); }
    if (u.pathname === "/ping") return Promise.resolve(new Response(null, { status: 204 }));
    if (EMPTY.indexOf(u.pathname) >= 0) return Promise.resolve(json({}, 404));
    return null;
  }
  window.fetch = function (input, init) {
    try {
      var url = typeof input === "string" ? input : input && input.url;
      if (url && /^\//.test(url) && !/^\/\//.test(url)) { var r = local(url); if (r) return r; }
      else if (url && url.indexOf(location.origin + "/") === 0) { var r2 = local(url.slice(location.origin.length)); if (r2) return r2; }
    } catch (e) { }
    return real(input, init);
  };
})();
