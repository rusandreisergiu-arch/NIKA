/* =========================================================
   RADIO NIKA - integrarea in aplicatia NIKA (fara modificari in app.js)
   Se incarca DUPA config.js, vendor/supabase.js si radio-nika.js:
     <link rel="stylesheet" href="radio-nika.css">
     <script src="radio-nika.js"></script>
     <script src="radio-nika-app.js"></script>
   Se deschide din Resurse > Predici (buton cu data-radio-open), peste aplicatie.
   Radioul continua sa cante cand mergi pe alte taburi (ramane un mini-player in colt).
   ========================================================= */
(function () {
  const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="8" width="18" height="12" rx="2"></rect><path d="M7 8l9-5"></path><circle cx="15.5" cy="14" r="2.5"></circle><path d="M6.5 12.5h4M6.5 15.5h4"></path></svg>';
  let overlay, mounted = false, open = false;

  function client() {
    const cfg = window.IMPREUNA_CONFIG || {};
    // acelasi proiect si aceeasi sesiune ca aplicatia (citeste sesiunea salvata)
    return window.supabase.createClient(cfg.url, cfg.key, {
      auth: { autoRefreshToken: false, persistSession: true, detectSessionInUrl: false },
    });
  }
  const navEl = () => document.querySelector('nav.nav');
  const navH = () => (navEl() ? navEl().offsetHeight : 0);

  function ensureOverlay() {
    if (overlay) return;
    overlay = document.createElement('div');
    overlay.id = 'rn-overlay';
    overlay.hidden = true;
    overlay.innerHTML = '<button class="rn-close" type="button" aria-label="Închide">← Înapoi</button><div id="radio-nika"></div><div class="rn-mini-bar">'
      + '<span class="rn-pill-dot"></span><button class="rn-pill-txt" type="button" aria-label="Deschide predicile"></button>'
      + '<button class="rn-pill-stop" type="button" aria-label="Oprește" title="Oprește">■</button></div>';
    overlay.querySelector('.rn-pill-txt').onclick = show;
    overlay.querySelector('.rn-pill-stop').onclick = () => {
      const p = overlay.querySelector('.rn-play');
      if (isListening() && p) p.click();            // opreste emisia
      overlay.classList.remove('rn-mini'); overlay.hidden = true;
    };
    overlay.querySelector('.rn-close').onclick = hide;
    document.body.appendChild(overlay);
    setInterval(() => {
      const mini = overlay.classList.contains('rn-mini');
      overlay.style.bottom = (mini ? navH() + 10 : navH()) + 'px';
      if (mini) {
        if (!isListening() && !playingSoon()) { overlay.classList.remove('rn-mini'); overlay.hidden = true; } // oprit -> dispare
        overlay.querySelector('.rn-pill-txt').textContent = (overlay.querySelector('.rn-tk-now .rn-tk-txt') || {}).textContent || 'Predici';
      }
    }, 1000);
  }
  let hiddenAt = 0;
  const playingSoon = () => Date.now() - hiddenAt < 4000; // lasa timp sa porneasca
  const isListening = () => { const r = overlay && overlay.querySelector('.rn'); return !!(r && (r.classList.contains('rn-live') || /Se conectează/.test((r.querySelector('.rn-hint') || {}).textContent || ''))); };

  function show() {
    ensureOverlay();
    if (!mounted) { window.RadioNika.mount(document.getElementById('radio-nika'), { supabase: client() }); mounted = true; }
    open = true;
    overlay.classList.remove('rn-mini');
    overlay.hidden = false;
    overlay.style.bottom = navH() + 'px';
    markNav();
    if (location.hash !== '#radio') history.replaceState(null, '', '#radio');
  }
  function hide() {
    if (!open) return;
    open = false;
    if (overlay) {
      if (isListening()) { overlay.classList.add('rn-mini'); hiddenAt = Date.now(); overlay.style.bottom = navH() + 10 + 'px'; }
      else overlay.hidden = true;
    }
    markNav();
    if (location.hash === '#radio') history.replaceState(null, '', location.pathname + location.search);
  }

  function markNav() {
  }

  // deschiderea se face din Resurse > Predici (buton cu data-radio-open)
  document.addEventListener('click', (e) => {
    const o = e.target.closest && e.target.closest('[data-radio-open]');
    if (o) { e.preventDefault(); open ? hide() : show(); }
  });

  // orice alt buton din bara de jos sau de sus inchide radioul (muzica merge mai departe in mini-player)
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('nav.nav button, .top-actions .hbtn');
    if (b && b.dataset.k !== 'radio-nika') hide();
  }, true);

  function start() {
    if (location.hash === '#radio') show();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  window.RadioNikaApp = { show, hide };
})();
