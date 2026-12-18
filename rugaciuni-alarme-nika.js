/* NIKA: alarme zilnice pentru rugăciune — ora 12:00 (Angelus) și ora 15:00 (Coronița Milostivirii Divine).
   - În aplicația Android/iOS: notificări locale care se repetă zilnic (fără server, fără chei). Atingi notificarea și se deschide direct rugăciunea.
   - În browser / pe ecranul principal: notificare cât timp NIKA e deschisă + fișier de calendar (.ics) cu alarmă zilnică, care sună și când aplicația e închisă.
   Fereastra de activare apare o singură dată; se poate redeschide din pagina rugăciunii (butonul „Alarmă zilnică”). */
(function () {
  "use strict";
  var KEY = "nika-alarme-v1", SNOOZE_KEY = "nika-alarme-later";
  var PR = [
    { id: "angelus", h: 12, m: 0, nid: 91201, name: "Angelus", t: "Angelus · ora 12:00", b: "Îngerul Domnului a vestit Mariei. Atinge ca să te rogi acum." },
    { id: "coronita-milostivirii", h: 15, m: 0, nid: 91202, name: "Coronița Milostivirii Divine", t: "Ceasul Milostivirii · ora 15:00", b: "Este ora 15:00, Ceasul Milostivirii. Atinge ca să spui Coronița." }
  ];
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }
  function LN() { return window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.LocalNotifications; }
  function isNative() { return !!LN(); }
  function app() { return window.NikaApp; }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function ymd(d) { return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()); }
  function base() { var c = window.IMPREUNA_CONFIG || {}, u = c.siteUrl || (/^https?:/.test(location.origin) ? location.origin + "/" : "https://jhs.cunoasteticredinta.ro/"); return /\/$/.test(u) ? u : u + "/"; }
  function link(id) { return base() + "?rugaciune=" + encodeURIComponent(id); }
  function state() { return lsGet(KEY) || ""; }

  /* ---------- deschiderea rugăciunii după atingerea notificării ---------- */
  function openPrayer(id) {
    var n = 0;
    (function tryOpen() {
      if (app() && app().screen && app().screen() === "app" && app().openRug) { app().openRug(id); return; }
      if (++n < 60) setTimeout(tryOpen, 500);   // aplicația pornește; așteptăm să fie gata (până la 30 s)
    })();
  }
  if (LN() && LN().addListener) {
    try {
      LN().addListener("localNotificationActionPerformed", function (ev) {
        var x = ev && ev.notification && ev.notification.extra;
        if (x && x.rugaciune) openPrayer(x.rugaciune);
      });
    } catch (e) { }
  }

  /* ---------- pornire / oprire ---------- */
  async function nativeOn() {
    var ln = LN(), p = ln.requestPermissions ? await ln.requestPermissions() : { display: "granted" };
    if (!(p && (p.display === "granted" || p.receive === "granted"))) throw new Error("perm");
    try { await ln.cancel({ notifications: PR.map(function (x) { return { id: x.nid }; }) }); } catch (e) { }
    await ln.schedule({ notifications: PR.map(function (x) {
      return { id: x.nid, title: x.t, body: x.b, schedule: { on: { hour: x.h, minute: x.m }, allowWhileIdle: true }, extra: { rugaciune: x.id } };
    }) });
  }
  async function nativeOff() {
    try { await LN().cancel({ notifications: PR.map(function (x) { return { id: x.nid }; }) }); } catch (e) { }
  }
  async function webOn() {
    if (!("Notification" in window)) throw new Error("unsupported");
    var r = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
    if (r !== "granted") throw new Error("perm");
  }
  async function enable() {
    if (isNative()) await nativeOn(); else await webOn();
    lsSet(KEY, "on");
  }
  async function disable() {
    if (isNative()) await nativeOff();
    lsSet(KEY, "off");
  }

  /* Browser: cât timp NIKA e deschisă (și în fundal), arătăm notificarea la ora fixată */
  function webTick() {
    if (isNative() || state() !== "on" || !("Notification" in window) || Notification.permission !== "granted") return;
    var now = new Date(), day = ymd(now);
    PR.forEach(function (x) {
      var k = "nika-alarme-sent-" + x.id;
      var mins = now.getHours() * 60 + now.getMinutes(), at = x.h * 60 + x.m;
      if (mins < at || mins > at + 20 || lsGet(k) === day) return;   // fereastra de 20 de minute; o dată pe zi
      lsSet(k, day);
      var opts = { body: x.b, icon: "icons/icon-192.png", badge: "icons/icon-192.png", tag: "nika-" + x.id, requireInteraction: true, data: { tab: "rugaciuni", rugaciune: x.id, url: "./?rugaciune=" + x.id } };
      if (navigator.serviceWorker && navigator.serviceWorker.getRegistration) {
        navigator.serviceWorker.getRegistration().then(function (reg) { if (reg) reg.showNotification(x.t, opts); }).catch(function () { });
      }
    });
  }
  setInterval(webTick, 30000);

  /* ---------- calendar (.ics) ---------- */
  function ics() {
    var today = ymd(new Date()), L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//NIKA//Alarme rugaciune//RO", "CALSCALE:GREGORIAN"];
    PR.forEach(function (x) {
      L.push("BEGIN:VEVENT", "UID:nika-" + x.id + "@nika", "DTSTAMP:" + today + "T000000Z",
        "DTSTART:" + today + "T" + pad(x.h) + pad(x.m) + "00", "DURATION:PT15M", "RRULE:FREQ=DAILY",
        "SUMMARY:" + x.name, "DESCRIPTION:Deschide rugăciunea în NIKA: " + link(x.id), "URL:" + link(x.id),
        "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + x.name, "TRIGGER:PT0M", "END:VALARM", "END:VEVENT");
    });
    L.push("END:VCALENDAR");
    return L.join("\r\n");
  }
  function downloadIcs() {
    var blob = new Blob([ics()], { type: "text/calendar;charset=utf-8" }), a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "NIKA-rugaciuni-zilnice.ics";
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
    lsSet(SNOOZE_KEY, String(Date.now() + 3650 * 86400000));   // calendarul e adăugat: nu mai întrebăm
  }

  /* ---------- fereastra ---------- */
  var CSS = ".nka-ov{position:fixed;inset:0;z-index:99990;display:flex;align-items:flex-end;justify-content:center;background:rgba(10,15,22,.55);padding:16px}" +
    "@media(min-width:600px){.nka-ov{align-items:center}}" +
    ".nka-box{width:100%;max-width:440px;background:var(--surface,#fff);color:var(--ink,#18212E);border:1px solid var(--line,#D6DDE6);border-radius:16px;padding:20px 18px;box-shadow:0 10px 40px rgba(0,0,0,.35);font-family:var(--body,system-ui,sans-serif)}" +
    ".nka-box h2{font-family:var(--display,Georgia,serif);font-size:21px;margin:0 0 8px}" +
    ".nka-box p{margin:0 0 10px;line-height:1.45;font-size:16px}" +
    ".nka-li{display:flex;gap:10px;align-items:flex-start;margin:0 0 6px;font-size:16px}" +
    ".nka-li b{white-space:nowrap}" +
    ".nka-btn{display:block;width:100%;box-sizing:border-box;margin-top:10px;padding:13px 14px;border-radius:12px;border:1px solid var(--gold,#9A6F17);background:transparent;color:var(--ink,#18212E);font-size:16px;font-weight:600;cursor:pointer}" +
    ".nka-btn.nka-pri{background:var(--gold,#9A6F17);color:var(--surface,#fff)}" +
    ".nka-btn.nka-txt{border-color:transparent;font-weight:500;color:var(--muted,#5A6576)}" +
    ".nka-msg{margin-top:12px;font-size:15px;color:var(--muted,#5A6576)}.nka-msg.nka-err{color:var(--danger,#A3302A)}.nka-msg.nka-ok{color:var(--ink,#18212E);font-weight:600}";
  var ov = null;
  function close() { if (ov) { ov.remove(); ov = null; } document.removeEventListener("keydown", onKey); }
  function onKey(e) { if (e.key === "Escape") close(); }
  function say(t, cls) { var m = ov && ov.querySelector(".nka-msg"); if (m) { m.className = "nka-msg " + (cls || ""); m.textContent = t; } }
  function open() {
    if (ov) return;
    if (!document.getElementById("nka-css")) { var st = document.createElement("style"); st.id = "nka-css"; st.textContent = CSS; document.head.appendChild(st); }
    var on = state() === "on", nat = isNative();
    ov = document.createElement("div"); ov.className = "nka-ov";
    ov.innerHTML = '<div class="nka-box" role="dialog" aria-modal="true" aria-labelledby="nka-t"><h2 id="nka-t">Rugăciunile zilei, la timp</h2>' +
      '<p>Te anunțăm în fiecare zi, iar când atingi notificarea se deschide direct rugăciunea:</p>' +
      '<div class="nka-li"><b>12:00</b><span>Angelus — Îngerul Domnului a vestit Mariei</span></div>' +
      '<div class="nka-li"><b>15:00</b><span>Coronița Milostivirii Divine (Ceasul Milostivirii)</span></div>' +
      (nat ? "" : '<p style="font-size:14px;color:var(--muted,#5A6576)">În browser, notificarea apare cât timp NIKA rămâne deschisă. Pentru o alarmă sigură, chiar și cu aplicația închisă, adaugă-le și în calendarul telefonului.</p>') +
      (on ? '<button class="nka-btn nka-txt" data-a="off">Oprește alarmele</button>' : '<button class="nka-btn nka-pri" data-a="on">Pornește notificările</button>') +
      (nat ? "" : '<button class="nka-btn" data-a="ics">Adaugă în calendar</button>') +
      '<button class="nka-btn nka-txt" data-a="later">' + (on ? "Închide" : "Nu acum") + '</button><div class="nka-msg" role="status"></div></div>';
    document.body.appendChild(ov);
    document.addEventListener("keydown", onKey);
    ov.addEventListener("click", async function (e) {
      if (e.target === ov) { close(); return; }
      var b = e.target.closest && e.target.closest("[data-a]"); if (!b) return;
      var a = b.dataset.a;
      if (a === "later") { if (!state()) lsSet(SNOOZE_KEY, String(Date.now() + 14 * 86400000)); close(); return; }
      if (a === "ics") { downloadIcs(); say("Calendarul a fost descărcat. Deschide fișierul ca să adaugi cele două alarme zilnice.", "nka-ok"); return; }
      if (a === "off") { await disable(); say("Alarmele au fost oprite.", "nka-ok"); b.remove(); return; }
      if (a === "on") {
        b.disabled = true;
        try {
          await enable();
          say(isNative() ? "Gata! Vei primi notificare zilnic la 12:00 și la 15:00." : "Gata! Notificările sunt pornite. Pentru alarmă sigură adaugă și calendarul.", "nka-ok");
          b.remove();
        } catch (er) {
          b.disabled = false;
          say(String(er && er.message) === "unsupported" ? "Acest browser nu permite notificări. Pe iPhone: Distribuie → Adaugă pe ecranul principal, apoi deschide NIKA de pe iconiță. Între timp poți folosi calendarul." : "Notificările sunt blocate pentru NIKA. Permite-le din setările telefonului sau ale browserului, apoi încearcă din nou.", "nka-err");
        }
      }
    });
    var f = ov.querySelector("[data-a]"); if (f) f.focus();
  }

  /* Fereastra apare singură o dată, după ce utilizatorul a intrat în aplicație; „Nu acum” o amână 14 zile */
  function autoPrompt() {
    if (state() || Number(lsGet(SNOOZE_KEY) || 0) > Date.now()) return;
    var n = 0;
    (function wait() {
      if (app() && app().screen && app().screen() === "app") { setTimeout(function () { if (!state() && !ov) open(); }, 5000); return; }
      if (++n < 120) setTimeout(wait, 1000);
    })();
  }
  // Notificările locale ale aplicației native se reprogramează la fiecare pornire, ca să rămână active
  if (state() === "on" && isNative()) { nativeOn().catch(function () { }); }
  autoPrompt();

  window.NikaAlarme = { open: open, enable: enable, disable: disable, ics: ics };
})();
