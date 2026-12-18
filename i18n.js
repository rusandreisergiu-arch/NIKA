/* NIKA: limbi (ro, en, de, it, hu).
   Textele din aplicatie sunt scrise in romana (sursa). Acest fisier le traduce la afisare, pe baza dictionarelor din i18n/<limba>.js.
   Ce nu are traducere ramane in romana. Continutul scris de membri sau venit din baza de date nu se traduce
   daca elementul are translate="no" (sau data-nt). */
(function () {
"use strict";
var LANGS = [
  { c: "ro", n: "Română" }, { c: "en", n: "English" }, { c: "de", n: "Deutsch" }, { c: "it", n: "Italiano" }, { c: "hu", n: "Magyar" }
];
var LOCALES = { ro: "ro-RO", en: "en-GB", de: "de-DE", it: "it-IT", hu: "hu-HU" };
var KEY = "nika-lang", VER = "1";
var ATTRS = ["placeholder", "title", "aria-label", "alt", "label"];
var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, CODE: 1, PRE: 1, NOSCRIPT: 1, SVG: 1, svg: 1 };

function valid(c) { for (var i = 0; i < LANGS.length; i++) if (LANGS[i].c === c) return true; return false; }
var lang = "ro";
try { var s0 = localStorage.getItem(KEY); if (valid(s0)) lang = s0; } catch (e) { }
var dicts = {}, cur = null, cache = new Map(), listeners = [], mo = null, picked = false;

function norm(s) { return String(s).replace(/\s+/g, " ").trim(); }
function escRx(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }

function register(code, map) {
  var d = { exact: Object.create(null), pats: [], gl: Object.create(null) };
  for (var k in map) {
    if (!Object.prototype.hasOwnProperty.call(map, k)) continue;
    if (k.slice(0, 3) === "@w:") { d.gl[k.slice(3).toLowerCase()] = map[k]; continue; }
    if (/\{\d+\}/.test(k)) {
      var parts = k.split(/\{(\d+)\}/), rx = "^", nums = [], lit = 0;
      for (var i = 0; i < parts.length; i++) {
        if (i % 2 === 0) { rx += escRx(parts[i]); lit += parts[i].length; } else { nums.push(parts[i]); rx += "(.*?)"; }
      }
      d.pats.push({ rx: new RegExp(rx + "$", "s"), nums: nums, val: map[k], lit: lit });
    } else d.exact[k] = map[k];
  }
  d.pats.sort(function (a, b) { return b.lit - a.lit; });
  dicts[code] = d;
  if (code === lang) { cur = d; cache.clear(); }
}

function tr(s, depth) {
  if (!cur) return null;
  var n = norm(s);
  if (n.length < 2 || !/[A-Za-zĂÂÎȘȚăâîșțşţ]/.test(n)) return null;
  var v = cur.exact[n];
  if (v !== undefined) return v;
  var hit = depth ? undefined : cache.get(n);
  if (hit !== undefined) return hit;
  var res = null;
  for (var i = 0; i < cur.pats.length; i++) {
    var p = cur.pats[i], m = p.rx.exec(n);
    if (!m) continue;
    var g = {};
    for (var j = 0; j < p.nums.length; j++) {
      var raw = m[j + 1], t = (depth || 0) < 2 ? tr(raw, (depth || 0) + 1) : null;
      g[p.nums[j]] = t === null ? raw : t;
    }
    res = p.val.replace(/\{(\d+)\}/g, function (x, num) { return g[num] !== undefined ? g[num] : x; });
    break;
  }
  if (res === null) res = glossary(n);
  if (res === null && n.indexOf(" · ") > 0 && (depth || 0) < 2) {
    // „acum · Parohia X”: se traduce fiecare bucata separata prin " · "
    var segs = n.split(" · "), any = false;
    var out = segs.map(function (x) { var r = tr(x, (depth || 0) + 1); if (r !== null) any = true; return r === null ? x : r; });
    if (any) res = out.join(" · ");
  }
  if (!depth) { if (cache.size > 6000) cache.clear(); cache.set(n, res); }
  return res;
}
// Texte din programul parohiilor (zile, luni, limbi): se traduc cuvant cu cuvant, doar daca TOATE cuvintele sunt cunoscute.
function glossary(n) {
  var g = cur.gl; if (!g) return null;
  var parts = n.split(/([^A-Za-zĂÂÎȘȚăâîșțşţ]+)/), any = false;
  for (var i = 0; i < parts.length; i += 2) {
    var w = parts[i]; if (!w) continue;
    var v = g[w.toLowerCase()];
    if (v === undefined) return null;
    any = true;
    var up = w.charAt(0) !== w.charAt(0).toLowerCase();
    if (up) v = v.charAt(0).toUpperCase() + v.slice(1);
    else if (lang !== "de") v = v.charAt(0).toLowerCase() + v.slice(1);
    parts[i] = v;
  }
  return any ? parts.join("") : null;
}
// Traduce un text pastrand spatiile de la capete.
function trKeep(s) {
  var t = tr(s);
  if (t === null) return null;
  return (s.match(/^\s*/)[0]) + t + (s.match(/\s*$/)[0]);
}
function t(s) { if (lang === "ro" || s == null) return s; var r = trKeep(String(s)); return r === null ? s : r; }

/* ---------- DOM ---------- */
function skipEl(el) {
  for (; el && el.nodeType === 1; el = el.parentNode) {
    if (SKIP[el.tagName]) return true;
    if (el.getAttribute("translate") === "no" || el.hasAttribute("data-nt")) return true;
    if (el.isContentEditable && el.tagName !== "BODY") return true;
  }
  return false;
}
function doText(node) {
  var has = node.__ro !== undefined && node.data === node.__rt;
  var orig = has ? node.__ro : node.data;
  var res = lang === "ro" ? null : trKeep(orig);
  if (res !== null) {
    if (node.data !== res) node.data = res;
    node.__ro = orig; node.__rt = res;
  } else if (has) {
    node.data = orig; node.__ro = undefined; node.__rt = undefined;
  }
}
function doAttrs(el) {
  for (var i = 0; i < ATTRS.length; i++) {
    var a = ATTRS[i], v = el.getAttribute(a);
    if (v === null) continue;
    var store = el.__roa || (el.__roa = {}), st = store[a];
    var has = st && st.t === v, orig = has ? st.o : v;
    var res = lang === "ro" ? null : trKeep(orig);
    if (res !== null) { if (v !== res) el.setAttribute(a, res); store[a] = { o: orig, t: res }; }
    else if (has) { el.setAttribute(a, orig); delete store[a]; }
  }
  if (el.tagName === "INPUT" && (el.type === "submit" || el.type === "button")) { /* value: nu se atinge */ }
}
function apply(root) {
  if (!root) return;
  if (root.nodeType === 3) { if (!skipEl(root.parentNode)) doText(root); return; }
  if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
  if (root.nodeType === 1 && skipEl(root)) return;
  if (root.nodeType === 1) doAttrs(root);
  var w = document.createTreeWalker(root, 1 | 4, {
    acceptNode: function (n) {
      if (n.nodeType === 3) return NodeFilter.FILTER_ACCEPT;
      if (SKIP[n.tagName] || n.getAttribute("translate") === "no" || n.hasAttribute("data-nt")) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    }
  });
  var n;
  while ((n = w.nextNode())) { if (n.nodeType === 3) doText(n); else doAttrs(n); }
}
function observe() {
  if (mo || !window.MutationObserver || lang === "ro") return;
  mo = new MutationObserver(function (list) {
    for (var i = 0; i < list.length; i++) {
      var m = list[i];
      if (m.type === "childList") { for (var j = 0; j < m.addedNodes.length; j++) apply(m.addedNodes[j]); }
      else if (m.type === "characterData") { if (!skipEl(m.target.parentNode)) doText(m.target); }
      else if (m.type === "attributes") { if (!skipEl(m.target)) doAttrs(m.target); }
    }
  });
  mo.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
}
function start() {
  if (lang !== "ro") { apply(document.body); observe(); }
}

/* ---------- limba ---------- */
function load(c) {
  if (c === "ro" || dicts[c]) return Promise.resolve();
  return new Promise(function (res) {
    var s = document.createElement("script");
    s.src = "i18n/" + c + ".js?v=" + VER; s.onload = res; s.onerror = res;
    document.head.appendChild(s);
  });
}
function set(c, opts) {
  if (!valid(c)) return Promise.resolve(false);
  if (!(opts && opts.silent)) picked = true;
  return load(c).then(function () {
    lang = c; cur = c === "ro" ? null : (dicts[c] || null); cache.clear();
    try { localStorage.setItem(KEY, c); } catch (e) { }
    document.documentElement.lang = c;
    if (mo) { mo.disconnect(); mo = null; }
    if (document.body) { apply(document.body); }
    observe();
    for (var i = 0; i < listeners.length; i++) { try { listeners[i](c); } catch (e) { } }
    return true;
  });
}

// confirm / alert / prompt in limba aleasa
["alert", "confirm", "prompt"].forEach(function (f) {
  var o = window[f]; if (typeof o !== "function") return;
  window[f] = function (m, d) { return o.call(window, t(m), d); };
});

window.NikaI18n = {
  langs: LANGS,
  get lang() { return lang; },
  get picked() { return picked; },
  valid: valid,
  loc: function () { return LOCALES[lang] || "ro-RO"; },
  name: function (c) { for (var i = 0; i < LANGS.length; i++) if (LANGS[i].c === c) return LANGS[i].n; return c; },
  register: register, set: set, t: t,
  onChange: function (fn) { listeners.push(fn); }
};

document.documentElement.lang = lang;
if (lang !== "ro" && document.readyState === "loading") {
  // dictionarul se incarca sincron, inainte de prima afisare (scriptul e de pe acelasi site, permis de CSP)
  document.write('<script src="i18n/' + lang + '.js?v=' + VER + '"><\/script>');
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
