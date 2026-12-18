/* NIKA - buton de instalare / actualizare a aplicatiei Android (APK)
   - in browser pe Android: buton "Instaleaza aplicatia NIKA" -> descarca APK-ul si arata pasii
   - in aplicatia Android (Capacitor): buton "Actualizeaza NIKA" cand pe site exista un APK mai nou ->
     descarca APK-ul si deschide direct instalatorul Android (pluginul nativ NikaOffline.installApk)
   - pe iPhone: instructiuni pentru "Adauga pe ecranul principal" */
(function () {
  "use strict";
  if (window.NikaInstall) return;

  var SITE = "https://jhs.cunoasteticredinta.ro";
  var ua = navigator.userAgent || "";
  var Cap = window.Capacitor;
  var isNative = !!(Cap && Cap.isNativePlatform && Cap.isNativePlatform());
  var platform = (isNative && Cap.getPlatform) ? Cap.getPlatform()
    : /android/i.test(ua) ? "android"
    : (/iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) ? "ios"
    : "desktop";
  var standalone = !!((window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || navigator.standalone);
  var inWebView = /; wv\)/i.test(ua) || (location.protocol === "capacitor:" || location.protocol === "file:");
  var inAppBrowser = /FBAN|FBAV|Instagram|Messenger|Line\/|TikTok|Snapchat/i.test(ua);
  var info = null;
  var wrap = null;

  function plugin() {
    if (!isNative || !Cap) return null;
    return (Cap.Plugins && Cap.Plugins.NikaOffline) || (Cap.registerPlugin && Cap.registerPlugin("NikaOffline")) || null;
  }

  function localBuild() {
    var m = document.querySelector('meta[name="nika-build"]');
    return Number(m && m.content) || 0;
  }

  function fetchInfo() {
    var url = (isNative ? SITE : "") + "/apk-version.json?t=" + Date.now();
    return fetch(url, { cache: "no-store", credentials: "omit" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { return j && j.apk && j.file ? j : null; })
      .catch(function () { return null; });
  }

  function el(tag, css, text) {
    var e = document.createElement(tag);
    if (css) e.style.cssText = css;
    if (text != null) e.textContent = text;
    return e;
  }

  function toast(text) {
    var old = document.getElementById("nika-install-toast");
    if (old) old.remove();
    var t = el("div", "position:fixed;left:50%;bottom:150px;transform:translateX(-50%);z-index:9100;max-width:88vw;background:#1f2940;color:#fff;padding:12px 16px;border-radius:12px;font:14px/1.4 system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.3);text-align:center", text);
    t.id = "nika-install-toast";
    document.body.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.remove(); }, 9000);
  }

  function mb(bytes) { return bytes ? " (" + Math.round(bytes / 1048576) + " MB)" : ""; }

  /* ---------- modal cu pasi (browser) ---------- */
  function closeModal() { var m = document.getElementById("nika-install-modal"); if (m) m.remove(); }

  function openModal() {
    closeModal();
    var back = el("div", "position:fixed;inset:0;z-index:9200;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center;padding:12px");
    back.id = "nika-install-modal";
    back.addEventListener("click", function (e) { if (e.target === back) closeModal(); });
    var box = el("div", "background:#fff;color:#1f2940;border-radius:18px;max-width:440px;width:100%;padding:20px;font:15px/1.5 system-ui,sans-serif;box-shadow:0 18px 48px rgba(0,0,0,.35);max-height:90vh;overflow:auto");
    box.appendChild(el("h2", "margin:0 0 6px;font-size:19px", platform === "ios" ? "NIKA pe iPhone" : "Instalează NIKA pe telefon"));

    if (platform === "android") {
      box.appendChild(el("p", "margin:0 0 10px", "Aplicația funcționează și fără internet: mesaje prin Bluetooth între telefoane cu NIKA și alertă SOS."));
      if (inAppBrowser) {
        box.appendChild(el("p", "margin:0 0 10px;color:#a33", "Ești într-un browser din altă aplicație (Facebook, Instagram etc.). Deschide această pagină în Chrome ca să poți descărca fișierul."));
      }
      var steps = el("ol", "margin:0 0 14px;padding-left:20px");
      ["Apasă „Descarcă aplicația”.",
       "Când se termină, deschide fișierul NIKA.apk din notificare sau din Descărcări.",
       "Dacă Android cere, permite „Instalare aplicații necunoscute” pentru browserul tău, apoi apasă Instalează."
      ].forEach(function (s) { steps.appendChild(el("li", "margin:4px 0", s)); });
      box.appendChild(steps);
      var link = el("a", "display:block;text-align:center;background:#263a72;color:#fff;text-decoration:none;font-weight:700;border-radius:12px;padding:13px", "Descarcă aplicația" + mb(info && info.size));
      link.href = (info && info.file) || "/downloads/nika-offline.apk";
      link.setAttribute("download", "NIKA.apk");
      link.addEventListener("click", function () {
        link.textContent = "Se descarcă… deschide NIKA.apk când e gata";
      });
      box.appendChild(link);
      box.appendChild(el("p", "margin:12px 0 0;font-size:12.5px;color:#69738a", "Android nu permite unui site să instaleze aplicații singur: descărcarea pornește imediat, iar instalarea o confirmi cu un tap."));
    } else {
      box.appendChild(el("p", "margin:0 0 10px", "Pe iPhone nu există APK. Instalează NIKA direct din Safari:"));
      var s2 = el("ol", "margin:0 0 6px;padding-left:20px");
      ["Deschide această pagină în Safari.", "Apasă butonul Partajează (pătratul cu săgeată).", "Alege „Adaugă pe ecranul principal”."]
        .forEach(function (s) { s2.appendChild(el("li", "margin:4px 0", s)); });
      box.appendChild(s2);
    }
    var close = el("button", "margin-top:12px;width:100%;border:0;background:#eef1f6;color:#1f2940;border-radius:12px;padding:11px;font-size:15px", "Închide");
    close.type = "button";
    close.addEventListener("click", closeModal);
    box.appendChild(close);
    back.appendChild(box);
    document.body.appendChild(back);
  }

  /* ---------- actualizare in aplicatia nativa ---------- */
  var progressBound = false;
  function nativeUpdate(btn, label) {
    var P = plugin();
    if (!P || !P.installApk) { toast("Actualizarea automată nu e disponibilă în această versiune. Descarcă APK-ul nou de pe site."); return; }
    if (!progressBound && P.addListener) {
      progressBound = true;
      P.addListener("installProgress", function (e) { btn.textContent = "Se descarcă " + (e && e.percent != null ? e.percent : 0) + "%"; });
    }
    btn.disabled = true;
    btn.textContent = "Se pregătește…";
    P.installApk().then(function (r) {
      if (r && r.status === "need_permission") toast("Permite instalarea din NIKA în ecranul de setări care s-a deschis, apoi revino aici și apasă din nou.");
      else toast("Se deschide instalatorul Android. Apasă „Instalează”.");
    }).catch(function (e) {
      toast("Actualizarea nu a reușit: " + ((e && e.message) || e));
    }).then(function () { btn.disabled = false; btn.textContent = label; });
  }

  /* ---------- butonul plutitor ---------- */
  function dismissKey() { return "nika-install-dismissed:" + platform + ":" + (info ? info.apk : "ios"); }
  function dismissed() {
    try { return Date.now() - Number(localStorage.getItem(dismissKey()) || 0) < 7 * 86400000; } catch (_) { return false; }
  }

  function showButton(label, onClick) {
    if (wrap || dismissed()) return;
    wrap = el("div", "position:fixed;left:12px;bottom:calc(var(--nav-h,62px) + env(safe-area-inset-bottom,0px) + 12px);max-width:calc(100vw - 150px);z-index:8999;display:flex;align-items:center;gap:0;background:#3949ab;color:#fff;border-radius:12px;box-shadow:0 4px 14px rgba(0,0,0,.24)");
    wrap.id = "nika-native-install";
    var btn = el("button", "border:0;background:none;color:#fff;font-weight:700;padding:9px 4px 9px 12px;font-size:13px;text-align:left", label);
    btn.type = "button";
    btn.addEventListener("click", function () { onClick(btn, label); });
    var x = el("button", "border:0;background:none;color:#fff;opacity:.75;font-size:18px;padding:8px 12px 8px 6px", "×");
    x.type = "button";
    x.setAttribute("aria-label", "Ascunde");
    x.addEventListener("click", function () {
      try { localStorage.setItem(dismissKey(), String(Date.now())); } catch (_) {}
      wrap.remove(); wrap = null;
    });
    wrap.appendChild(btn);
    wrap.appendChild(x);
    document.body.appendChild(wrap);
  }

  function init() {
    if (platform === "desktop") return;
    if (platform === "ios") {
      if (isNative || standalone) return;
      showButton("NIKA pe iPhone", openModal);
      return;
    }
    // Android: in aplicatia instalata (nativa, PWA sau WebView) nu aratam niciodata "Instaleaza"
    if (!isNative && (standalone || inWebView)) return;
    fetchInfo().then(function (j) {
      info = j;
      if (!info) return;                                   // niciun APK publicat
      if (isNative) {
        if (Number(info.apk) > localBuild()) showButton("Actualizează NIKA (v" + info.apk + ")", nativeUpdate);
      } else {
        showButton("Instalează aplicația NIKA", openModal);
      }
    });
  }

  window.NikaInstall = {
    open: function () { if (platform !== "desktop" && !isNative) { if (!info && platform === "android") fetchInfo().then(function (j) { info = j; openModal(); }); else openModal(); } },
    check: init
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
