/* NIKA · client „Supabase" local, fără server.
   Aplicația cere datele ca și cum ar vorbi cu Supabase; aici le primește din fișierele din /data (sau dintr-un Google Sheet publicat, vezi config.js).
   Citirea merge; orice scriere întoarce o eroare politicoasă. */
(function () {
  "use strict";
  var CFG = function () { return window.IMPREUNA_CONFIG || {}; };
  var cache = {};
  var RO = { message: "Această versiune a aplicației este doar de citit." };

  function csv(text) {
    var rows = [], row = [], cur = "", q = false, i, c;
    for (i = 0; i < text.length; i++) {
      c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
      else if (c === '"') q = true;
      else if (c === ",") { row.push(cur); cur = ""; }
      else if (c === "\n") { row.push(cur); rows.push(row); row = []; cur = ""; }
      else if (c !== "\r") cur += c;
    }
    if (cur !== "" || row.length) { row.push(cur); rows.push(row); }
    var h = (rows.shift() || []).map(function (x) { return x.trim().toLowerCase(); });
    return rows.filter(function (r) { return r.some(function (x) { return x.trim(); }); }).map(function (r) { var o = {}; h.forEach(function (k, j) { o[k] = (r[j] || "").trim(); }); return o; });
  }
  // Foaia „Liturghii": un rând pe slujbă. Coloane: ordine, rit, nume, hram, adresa, lat, lng, nota, sursa, verificat, actualizat, zile, ora, slujba
  function liturgiiFromSheet(rows) {
    var map = {}, out = [];
    rows.forEach(function (r) {
      var key = r.nume + "|" + r.hram; if (!r.nume) return;
      var p = map[key];
      if (!p) {
        p = map[key] = { id: "s" + out.length, ordine: parseInt(r.ordine, 10) || out.length + 1, nume: r.nume, hram: r.hram, adresa: r.adresa || "", program: [], nota: r.nota || "", sursa: r.sursa || "", actualizat: r.actualizat || "",
          verificat: /^(da|true|1|x)$/i.test(r.verificat || ""), lat: r.lat ? parseFloat(String(r.lat).replace(",", ".")) : null, lng: r.lng ? parseFloat(String(r.lng).replace(",", ".")) : null, locatie_aprox: false, rit: /^r/i.test(r.rit || "") ? "rc" : "gc" };
        out.push(p);
      }
      if (r.slujba || r.ora || r.zile) p.program.push({ ora: r.ora || "", zile: r.zile || "", slujba: r.slujba || "" });
    });
    return out;
  }
  // Foaia „Anunturi": un rand pe anunt. Coloane: data, text, important, fixat, autor   (data = 2026-12-18 sau 18.12.2026; important/fixat = da)
  function dataIso(s, i) {
    s = String(s || "").trim(); var m;
    if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], 8)).toISOString();
    if ((m = s.match(/^(\d{1,2})[.\/](\d{1,2})[.\/](\d{4})/))) return new Date(Date.UTC(+m[3], +m[2] - 1, +m[1], 8)).toISOString();
    return new Date(Date.UTC(2026, 0, 1, 0, 0, 0) - i * 1000).toISOString();
  }
  function anunturiFromSheet(rows) {
    var yes = function (v) { return /^(da|true|1|x)$/i.test(String(v || "").trim()); };
    return rows.filter(function (r) { return r.text; }).map(function (r, i) {
      return { id: "a" + i, author: null, autor_nume: r.autor || "", text: r.text, pinned: yes(r.fixat), important: yes(r.important), created_at: dataIso(r.data, i) };
    });
  }
  // Foaia „Program": o singura celula „text" (nota de deasupra programului de pe Acasa)
  function programFromSheet(rows) {
    var t = rows.map(function (r) { return r.text; }).filter(Boolean).join("\n");
    return [{ id: 1, text: t, updated_at: new Date().toISOString(), updated_by: null }];
  }
  var SHEETS = {
    liturgii: { key: "sheetLiturgii", parse: liturgiiFromSheet, empty: false },
    anunturi: { key: "sheetAnunturi", parse: anunturiFromSheet, empty: true },
    program_liturgic: { key: "sheetProgram", parse: programFromSheet, empty: true }
  };
  function load(table) {
    if (cache[table]) return cache[table];
    var def = SHEETS[table], sheet = def ? CFG()[def.key] : "";
    var local = fetch("data/" + table + ".json", { cache: "no-cache" }).then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; });
    var LS = "nika-sheet-" + table;
    // Un Sheet gol e raspuns valid pentru anunturi si program (ai sters tot); pentru liturghii inseamna eroare.
    cache[table] = !sheet ? local : fetch(sheet, { cache: "no-cache" }).then(function (r) { if (!r.ok) throw 0; return r.text(); })
      .then(function (t) { if (/^\s*<(!doctype|html)/i.test(t)) throw 0; var rows = def.parse(csv(t)); if (!rows.length && !def.empty) throw 0; try { localStorage.setItem(LS, t); } catch (e) { } return rows; })
      .catch(function () {   // fara internet sau Sheet indisponibil: ultima versiune primita din Sheet, apoi cea din aplicatie
        try { var t = localStorage.getItem(LS); if (t) { var rows = def.parse(csv(t)); if (rows.length || def.empty) return rows; } } catch (e) { }
        return local; });
    return cache[table];
  }
  function cmp(a, b) { return a < b ? -1 : a > b ? 1 : 0; }

  function Q(table) {
    var f = [], ord = null, lim = null, rng = null, one = false, maybe = false, write = false;
    var b = {
      select: function () { return b; },
      insert: function () { write = true; return b; }, update: function () { write = true; return b; }, upsert: function () { write = true; return b; }, delete: function () { write = true; return b; },
      eq: function (k, v) { f.push(function (r) { return r[k] == v; }); return b; },
      neq: function (k, v) { f.push(function (r) { return r[k] != v; }); return b; },
      gte: function (k, v) { f.push(function (r) { return r[k] >= v; }); return b; },
      lte: function (k, v) { f.push(function (r) { return r[k] <= v; }); return b; },
      gt: function (k, v) { f.push(function (r) { return r[k] > v; }); return b; },
      lt: function (k, v) { f.push(function (r) { return r[k] < v; }); return b; },
      in: function (k, v) { f.push(function (r) { return v.indexOf(r[k]) >= 0; }); return b; },
      is: function (k, v) { f.push(function (r) { return v === null ? r[k] == null : r[k] === v; }); return b; },
      not: function () { return b; }, or: function () { return b; }, ilike: function () { return b; }, like: function () { return b; }, match: function () { return b; }, filter: function () { return b; }, contains: function () { return b; },
      order: function (k, o) { ord = [k, !(o && o.ascending === false)]; return b; },
      limit: function (n) { lim = n; return b; },
      range: function (a, z) { rng = [a, z]; return b; },
      single: function () { one = true; return b; },
      maybeSingle: function () { one = true; maybe = true; return b; },
      then: function (ok, ko) {
        var p = write ? Promise.resolve({ data: null, error: RO }) : load(table).then(function (rows) {
          var r = (rows || []).filter(function (x) { return f.every(function (fn) { return fn(x); }); });
          if (ord) r = r.slice().sort(function (x, y) { return (ord[1] ? 1 : -1) * cmp(x[ord[0]], y[ord[0]]); });
          if (rng) r = r.slice(rng[0], rng[1] + 1); else if (lim != null) r = r.slice(0, lim);
          if (one) return { data: r[0] || null, error: (!r.length && !maybe) ? { message: "Nu s-a găsit." } : null };
          return { data: r, error: null, count: r.length };
        });
        return p.then(ok, ko);
      }
    };
    return b;
  }
  var noop = function () { return b2; }, b2 = { on: noop, subscribe: noop, unsubscribe: noop };
  var nope = function () { return Promise.resolve({ data: null, error: RO }); };
  window.supabase = {
    createClient: function () {
      return {
        from: Q,
        rpc: nope,
        auth: {
          getSession: function () { return Promise.resolve({ data: { session: null }, error: null }); },
          getUser: function () { return Promise.resolve({ data: { user: null }, error: null }); },
          onAuthStateChange: function (cb) { setTimeout(function () { cb("INITIAL_SESSION", null); }, 0); return { data: { subscription: { unsubscribe: function () { } } } }; },
          signOut: function () { return Promise.resolve({ error: null }); },
          signInWithPassword: nope, signUp: nope, resetPasswordForEmail: nope, updateUser: nope, resend: nope, refreshSession: nope, setSession: nope
        },
        channel: function () { return b2; }, removeChannel: function () { }, removeAllChannels: function () { },
        functions: { invoke: nope },
        storage: { from: function () { return { upload: nope, remove: nope, download: nope, createSignedUrl: nope, createSignedUrls: nope, getPublicUrl: function () { return { data: { publicUrl: "" } }; } }; } }
      };
    }
  };
})();
