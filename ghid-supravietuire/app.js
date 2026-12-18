(function () {
  'use strict';
  var C = window.CONTENT, D = window.DATA, Store = window.Store, Sync = window.Sync;
  var ico = C.ico, KITS = C.KITS, HAZ = C.HAZ, SH = C.SH, CATS = C.CATS, NAVI = C.NAVI;
  var $ = function (s) { return document.querySelector(s); };
  var view = $('#view'), back = $('#back'), ttl = $('#ttl');
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var byKit = {}, byHaz = {}, bySh = {}, byCard = {}, domById = {};
  KITS.forEach(function (k) { byKit[k.id] = k; }); HAZ.forEach(function (k) { byHaz[k.id] = k; }); SH.forEach(function (k) { bySh[k.id] = k; });
  D.cards.forEach(function (c) { byCard[c.id] = c; }); D.domains.forEach(function (d) { domById[d.id] = d; });
  NAVI.mai = '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>';
  var TABS = [['azi', 'Azi'], ['kituri', 'Kituri'], ['comunitate', 'Comunitate'], ['adaposturi', 'Adăposturi'], ['mai', 'Mai mult']];

  // ---------- text size & night ----------
  var sizes = [15, 16, 18, 20], sizeIdx = Store.get('sv.size', 1);
  function applySize() { document.documentElement.style.fontSize = sizes[sizeIdx] + 'px'; }
  applySize();
  $('#sizeb').onclick = function () { sizeIdx = (sizeIdx + 1) % sizes.length; Store.set('sv.size', sizeIdx); applySize(); };

  // ---------- helpers ----------
  function head(t, sub, canBack) { ttl.innerHTML = '<small>' + esc(sub || 'Carte și comunitate') + '</small>' + esc(t); back.hidden = !canBack; }
  function setNav(cur) { $('#tabs').innerHTML = TABS.map(function (t) { return '<a href="#' + t[0] + '" aria-current="' + (cur === t[0]) + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + NAVI[t[0]] + '</svg>' + t[1] + '</a>'; }).join(''); }
  function ago(iso) {
    var t = typeof iso === 'number' ? iso : Date.parse(iso); if (!t) return '';
    var s = Math.max(1, Math.round((Date.now() - t) / 1000)); if (s < 60) return 'acum';
    var m = Math.round(s / 60); if (m < 60) return m + ' min'; var h = Math.round(m / 60); if (h < 24) return h + ' h'; return Math.round(h / 24) + ' z';
  }
  function when(ts) { return ts ? new Date(ts).toLocaleString('ro-RO', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'niciodată'; }
  function src(t) { return '<p class="src">Surse și limite: ' + esc(t) + '</p>'; }
  function checkedOf(id) { return Store.get('sv.k.' + id, {}); }
  function countOf(id) { var c = checkedOf(id), n = 0; Object.keys(c).forEach(function (k) { if (c[k]) n++; }); return n; }
  function me() { return Sync.user ? Sync.user.id : null; }
  function isMod() { return Sync.role === 'moderator'; }

  // ---------- auth box ----------
  var authStep = 'email', authEmail = '', authMsg = '';
  function authHTML() {
    if (!Sync.configured) return '<div class="note">Comunitatea și backup-ul în cloud nu sunt configurate încă. Completează <b>config.js</b> cu datele proiectului tău Supabase (vezi README). Restul aplicației funcționează.</div>';
    if (Sync.external) return Sync.user ? '<div class="phase"><h4>Cont</h4><div>Conectat cu contul aplicației' + (isMod() ? ' · moderator' : '') + '</div></div>' : '<div class="note">Intră în cont în aplicația principală ca să scrii mesaje și să salvezi backup. Poți citi și fără cont.' + (window.APP_CONFIG && window.APP_CONFIG.EXTERNAL_LOGIN_URL ? ' <a href="' + esc(window.APP_CONFIG.EXTERNAL_LOGIN_URL) + '">Deschide aplicația principală</a>' : '') + '</div>';
    if (Sync.user) return '<div class="phase"><h4>Cont</h4><div>' + esc(Sync.user.email || 'Conectat') + (isMod() ? ' · moderator' : '') + '</div><div class="acts"><button class="lnk" data-act="logout">Ieși din cont</button></div></div>';
    if (!Sync.online()) return '<div class="note">Ești offline. Pentru a intra în cont ai nevoie de internet; până atunci poți citi tot ce e salvat.</div>';
    var h = '<form class="compose" data-form="auth"><div class="lbl">Intră ca să scrii și să salvezi backup</div>';
    if (authStep === 'email') h += '<div><label for="ae">Email</label><input id="ae" type="email" autocomplete="email" inputmode="email" required value="' + esc(authEmail) + '"></div><button class="btn pri" type="submit">Trimite codul</button>';
    else h += '<div class="mut">Am trimis un cod la <b>' + esc(authEmail) + '</b>. Scrie-l aici.</div><div><label for="ac">Cod</label><input id="ac" inputmode="numeric" autocomplete="one-time-code" maxlength="10" required></div><div class="btns"><button class="btn pri" type="submit">Intră</button><button class="btn" type="button" data-act="auth-back">Alt email</button></div>';
    return h + '<div class="mut" id="amsg" role="status" style="font-size:.85rem">' + esc(authMsg) + '</div></form>';
  }
  function onAuthSubmit(form) {
    var msg = form.querySelector('#amsg'), btn = form.querySelector('button[type=submit]'); btn.disabled = true;
    if (authStep === 'email') {
      authEmail = form.querySelector('#ae').value.trim();
      Sync.sendCode(authEmail).then(function () { authStep = 'code'; authMsg = ''; rerenderAuth(); }, function (e) { msg.textContent = 'Nu s-a trimis: ' + (e.message || e); btn.disabled = false; });
    } else {
      Sync.verifyCode(authEmail, form.querySelector('#ac').value.trim()).then(function () { authStep = 'email'; authMsg = ''; }, function (e) { msg.textContent = 'Cod greșit sau expirat.'; btn.disabled = false; });
    }
  }
  function rerenderAuth() { var h = $('#authbox'); if (h) h.innerHTML = authHTML(); }

  // ---------- views ----------
  var pendingFocus = false;
  function azi() {
    head('Cartea kiturilor', 'Azi', false); setNav('azi');
    var d = new Date(), doy = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5), k = KITS[doy % KITS.length], m = d.getMonth();
    var seasonal = (m >= 10 || m <= 2) ? ['ger', 'pana', 'co'] : (m >= 5 && m <= 8) ? ['canicula', 'inundatie', 'furtuna'] : ['cutremur', 'inundatie', 'pana'];
    var tops = Sync.posts.filter(function (p) { return !p.parent_id; }).slice(0, 3);
    var bk = Store.get('sv.lastBackup', 0);
    view.innerHTML =
      '<div class="hero"><div class="lbl">Kitul zilei</div><h2>' + esc(k.t) + '</h2><p>' + esc(k.why) + '</p><div class="strip">' + k.icons.map(function (i) { return '<i>' + ico(i) + '</i>'; }).join('') + '</div><a class="btn pri" href="#kit-' + k.id + '" style="display:inline-block;text-decoration:none">Deschide kitul</a></div>' +
      '<h3>Pericole în sezon</h3>' + seasonal.map(function (id) { var h = byHaz[id]; return '<a class="row" href="#pericol-' + h.id + '"><span class="ico">' + ico(h.ic) + '</span><div><b>' + esc(h.t) + '</b><small>' + esc(h.sum) + '</small></div></a>'; }).join('') +
      '<h3>Din comunitate</h3>' + (tops.length ? tops.map(function (p) { return postHTML(p, [], false); }).join('') : '<div class="empty">' + (Sync.configured ? 'Încă nu a scris nimeni.' : 'Comunitatea se activează după configurarea Supabase.') + '</div>') +
      '<h3>Backup</h3><a class="row" href="#backup"><span class="ico">' + ico('doc') + '</span><div><b>' + (Store.dirty() ? 'Ai modificări nesalvate' : 'Totul este salvat') + '</b><small>Ultimul backup: ' + esc(when(bk)) + '</small></div></a>';
  }
  function kituri() {
    head('Kituri', 'Cartea kiturilor', false); setNav('kituri');
    view.innerHTML = '<p class="mut">Bifează ce ai deja. Progresul rămâne în telefon și intră în backup.</p><div class="grid">' + KITS.map(function (k) { return '<a class="card" href="#kit-' + k.id + '"><span class="ico">' + ico(k.ic) + '</span><b>' + esc(k.t) + '</b><span>' + countOf(k.id) + ' din ' + k.items.length + ' bifate</span></a>'; }).join('') + '</div>';
  }
  function kit(id) {
    var k = byKit[id]; if (!k) return kituri();
    head(k.t, 'Kit', true); setNav('kituri');
    var c = checkedOf(id);
    view.innerHTML = '<h2>' + esc(k.t) + '</h2><p>' + esc(k.why) + '</p><div class="strip">' + k.icons.map(function (i) { return '<i>' + ico(i) + '</i>'; }).join('') + '</div><div class="bar"><i id="bar"></i></div><div class="mut" id="cnt" style="font-size:.85rem"></div>' +
      k.items.map(function (it, i) { return '<label class="chk"><input type="checkbox" data-i="' + i + '"' + (c[i] ? ' checked' : '') + '><span><b>' + esc(it[0]) + '</b><small>' + esc(it[1]) + '</small></span></label>'; }).join('') +
      '<div class="note"><b>Sfat.</b> ' + esc(k.tip) + '</div>' + src('Ready.gov, CDC, EPA, InfoCons, US Army FM 21-76. Valorile fără sursă verificată sunt marcate „regulă generală”. Fără doze de medicamente.');
    function upd() { var b = view.querySelectorAll('input[type=checkbox]'), n = 0; b.forEach(function (x) { if (x.checked) n++; }); $('#bar').style.width = (100 * n / b.length) + '%'; $('#cnt').textContent = n + ' din ' + b.length + ' bifate'; }
    view.querySelectorAll('input[type=checkbox]').forEach(function (x) { x.onchange = function () { var o = checkedOf(id); o[x.getAttribute('data-i')] = x.checked; Store.set('sv.k.' + id, o); upd(); }; });
    upd(); window.scrollTo(0, 0);
  }
  function pericol(id) {
    var h = byHaz[id]; if (!h) return adaposturi();
    head(h.t, 'Pericol', true); setNav('adaposturi');
    function ph(t, a) { return '<div class="phase"><h4>' + t + '</h4><ul>' + a.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>'; }
    view.innerHTML = '<h2>' + esc(h.t) + '</h2><p>' + esc(h.sum) + '</p>' + ph('Înainte', h.before) + ph('În timpul', h.during) + ph('După', h.after) + '<div class="note red"><b>Urgență:</b> sună 112 pentru răniți, incendiu sau pericol imediat.</div>' + src(h.src); window.scrollTo(0, 0);
  }
  function adapost(id) {
    var s = bySh[id]; if (!s) return adaposturi();
    head(s.t, 'Adăpost improvizat', true); setNav('adaposturi');
    view.innerHTML = '<h2>' + esc(s.t) + '</h2><p>' + esc(s.sum) + '</p><figure class="fig" style="color:var(--fg);margin-inline:0">' + s.svg + '<figcaption>Schemă ilustrativă, nu la scară.</figcaption></figure><h3>Pași</h3><ol>' + s.steps.map(function (x) { return '<li style="margin-bottom:6px">' + esc(x) + '</li>'; }).join('') + '</ol><div class="note"><b>Regulă:</b> izolează-te de sol înainte de pereți. Pierzi căldură mai repede în pământ decât în aer.</div>' + src(s.src); window.scrollTo(0, 0);
  }

  // ---------- community ----------
  var filter = 'Toate', openReply = null;
  function canDelete(p) { return Sync.user && (p.author_id === me() || isMod()); }
  function postHTML(p, replies, full) {
    var h = '<div class="post" data-id="' + esc(p.id) + '"><div class="meta"><span class="tag">' + esc(p.category) + '</span><b>' + esc(p.author_name || 'Anonim') + '</b><span>' + esc(ago(p.created_at)) + '</span>' + (p._pending ? '<span class="pend">se trimite când ai internet</span>' : '') + '</div><p>' + esc(p.body) + '</p>';
    if (full) {
      h += '<div class="acts">';
      if (p._pending) h += '<button class="lnk red" data-act="unqueue" data-id="' + esc(p.id) + '">Anulează</button>';
      else {
        if (!p.parent_id && Sync.user) h += '<button class="lnk" data-act="reply" data-id="' + esc(p.id) + '">Răspunde</button>';
        if (Sync.user && p.author_id !== me()) h += '<button class="lnk" data-act="report" data-kind="post" data-id="' + esc(p.id) + '">Raportează</button>';
        if (canDelete(p)) h += '<button class="lnk red" data-act="del" data-kind="post" data-id="' + esc(p.id) + '">Șterge</button>';
      }
      h += '</div>';
      if (openReply === p.id) h += '<form class="reply" data-form="reply" data-id="' + esc(p.id) + '"><textarea maxlength="600" aria-label="Răspuns" placeholder="Scrie un răspuns"></textarea><div class="btns"><button class="btn pri" type="submit">Trimite</button><button class="btn" type="button" data-act="reply" data-id="' + esc(p.id) + '">Închide</button></div></form>';
      if (replies && replies.length) h += '<div class="sub">' + replies.map(function (r) { return postHTML(r, null, true); }).join('') + '</div>';
    }
    return h + '</div>';
  }
  function allPosts() {
    var pend = Sync.pending().filter(function (x) { return x.kind === 'post'; }).map(function (x) { var r = {}; Object.keys(x.row).forEach(function (k) { r[k] = x.row[k]; }); r._pending = true; r.author_id = me(); return r; });
    return pend.concat(Sync.posts);
  }
  function comunitate() {
    head('Comunitate', 'Mesaje și ajutor', false); setNav('comunitate');
    var pills = ['Toate'].concat(CATS).map(function (c) { return '<button data-pill="' + esc(c) + '" aria-pressed="' + (c === filter) + '">' + esc(c) + '</button>'; }).join('');
    view.innerHTML = '<p class="mut">Întrebări, oferte de ajutor, schimburi de resurse și instruiri. Mesajele sunt vizibile tuturor. Nu scrie date personale sensibile.</p><div id="authbox">' + authHTML() + '</div><div id="pform"></div><div class="pills" id="pills">' + pills + '</div><div id="plist"></div>';
    pForm(); plist(); window.scrollTo(0, 0);
  }
  function pForm() {
    var h = $('#pform'); if (!h) return;
    if (!Sync.configured || !Sync.user) { h.innerHTML = ''; return; }
    h.innerHTML = '<form class="compose" data-form="post"><div class="two"><div><label for="pn">Nume afișat</label><input id="pn" maxlength="40" autocomplete="nickname" value="' + esc(Sync.name()) + '"></div><div><label for="pc">Categorie</label><select id="pc">' + CATS.map(function (c) { return '<option>' + esc(c) + '</option>'; }).join('') + '</select></div></div><div><label for="pt">Mesaj</label><textarea id="pt" maxlength="600" placeholder="ex: Caut o sobă cu lemne în zona gării."></textarea></div><button class="btn pri" type="submit">Publică</button><div class="mut" id="pe" role="status" style="font-size:.85rem">' + (Sync.online() ? '' : 'Ești offline: mesajul se trimite singur când revine internetul.') + '</div></form>';
  }
  function plist() {
    var h = $('#plist'); if (!h) return;
    if (document.activeElement && document.activeElement.closest && document.activeElement.closest('#plist') && /TEXTAREA/.test(document.activeElement.tagName) && document.activeElement.value) { pendingFocus = true; return; }
    pendingFocus = false;
    var posts = allPosts(), tops = posts.filter(function (p) { return !p.parent_id && (filter === 'Toate' || p.category === filter); }), rep = {};
    posts.forEach(function (p) { if (p.parent_id) (rep[p.parent_id] = rep[p.parent_id] || []).push(p); });
    Object.keys(rep).forEach(function (k) { rep[k].sort(function (a, b) { return Date.parse(a.created_at) - Date.parse(b.created_at); }); });
    var note = '';
    if (!Sync.configured) note = '';
    else if (!Sync.feedLoaded && !tops.length) note = Sync.feedError ? '<div class="note">Nu am putut încărca mesajele: ' + esc(Sync.feedError) + '</div>' : '<div class="empty" role="status">' + (Sync.online() ? 'Se încarcă mesajele…' : 'Ești offline și nu ai mesaje salvate încă.') + '</div>';
    else if (!Sync.online()) note = '<div class="note off">Offline: vezi mesajele salvate la ultima conectare.</div>';
    h.innerHTML = note + (tops.length ? tops.map(function (p) { return postHTML(p, rep[p.id], true); }).join('') : (Sync.feedLoaded ? '<div class="empty">Nu e niciun mesaj aici încă.</div>' : ''));
  }

  function adaposturi() {
    head('Adăposturi', 'Protecție', false); setNav('adaposturi');
    view.innerHTML = '<h2>Unde te adăpostești și cum te aperi</h2><p class="mut">Pericole, adăposturi improvizate și locuri propuse de comunitate.</p>' +
      '<h3>Pericole și protecție</h3>' + HAZ.map(function (h) { return '<a class="row" href="#pericol-' + h.id + '"><span class="ico">' + ico(h.ic) + '</span><div><b>' + esc(h.t) + '</b><small>' + esc(h.sum) + '</small></div></a>'; }).join('') +
      '<h3>Adăposturi improvizate</h3>' + SH.map(function (s) { return '<a class="row" href="#adapost-' + s.id + '"><span class="ico">' + ico('tent') + '</span><div><b>' + esc(s.t) + '</b><small>' + esc(s.sum) + '</small></div></a>'; }).join('') +
      '<h3>Adăposturi de protecție civilă</h3><a class="row" href="#adaposturi-tm"><span class="ico">' + ico('tent') + '</span><div><b>Timișoara: ' + (window.ADAP_TM ? window.ADAP_TM.rows.length : 0) + ' adăposturi</b><small>Listă IGSU cu adresă, stare, capacitate și hartă. Cele mai apropiate de tine.</small></div></a>' +
      '<h3>Adăposturi ale comunității</h3><p class="mut" style="font-size:.9rem">Locuri propuse de oameni: subsoluri, săli de cămin, case cu sobă, puncte de adunare. Lista nu este oficială: verifică cu primăria sau ISU ce adăposturi oficiale există în zona ta.</p><div id="shform"></div><div id="shlist"></div>';
    shForm(); shList(); window.scrollTo(0, 0);
  }
  function shForm() {
    var h = $('#shform'); if (!h) return;
    if (!Sync.configured) { h.innerHTML = authHTML(); return; }
    if (!Sync.user) { h.innerHTML = '<div class="note">Intră în cont (din secțiunea Comunitate) ca să propui un adăpost.</div>'; return; }
    h.innerHTML = '<form class="compose" data-form="shelter"><div class="two"><div><label for="sn">Nume loc</label><input id="sn" maxlength="60" placeholder="ex: Subsol bloc A" required></div><div><label for="sk">Tip</label><select id="sk"><option>Subsol</option><option>Sală comună</option><option>Casă cu sobă</option><option>Punct de adunare</option><option>Altul</option></select></div></div><div><label for="sa">Adresă sau reper</label><input id="sa" maxlength="120"><div class="mut" style="font-size:.8rem">Nu publica adresa unei locuințe private fără acordul proprietarului. Lista este vizibilă tuturor.</div></div><div><label for="so">Observații (capacitate, cheie, contact)</label><textarea id="so" maxlength="300"></textarea></div><button class="btn pri" type="submit">Propune adăpost</button><div class="mut" id="se" role="status" style="font-size:.85rem"></div></form>';
  }
  function shList() {
    var h = $('#shlist'); if (!h) return;
    var pend = Sync.pending().filter(function (x) { return x.kind === 'shelter'; }).map(function (x) { var r = {}; Object.keys(x.row).forEach(function (k) { r[k] = x.row[k]; }); r._pending = true; return r; });
    var l = pend.concat(Sync.shelters);
    h.innerHTML = l.length ? l.map(function (s) {
      return '<div class="post"><div class="meta"><span class="tag">' + esc(s.kind) + '</span>' + (s._pending ? '<span class="pend">se trimite când ai internet</span>' : '<span>' + esc(ago(s.created_at)) + '</span>') + '</div><b>' + esc(s.name) + '</b><p class="mut" style="margin:0">' + esc(s.address) + '</p>' + (s.note ? '<p>' + esc(s.note) + '</p>' : '') +
        '<div class="acts">' + (s._pending ? '<button class="lnk red" data-act="unqueue" data-id="' + esc(s.id) + '">Anulează</button>' : (Sync.user && s.author_id !== me() ? '<button class="lnk" data-act="report" data-kind="shelter" data-id="' + esc(s.id) + '">Raportează</button>' : '') + (canDelete(s) ? '<button class="lnk red" data-act="del" data-kind="shelter" data-id="' + esc(s.id) + '">Șterge</button>' : '')) + '</div></div>';
    }).join('') : '<div class="empty"><b>Niciun adăpost propus.</b><br>Adaugă primul loc din zona ta.</div>';
  }


  // ---------- adăposturi de protecție civilă: Timișoara ----------
  var atm = { q: '', st: 'all', ty: 'all', pos: null, n: 60, geoErr: '' };
  var ATM_ST = { F: ['Funcțional', 'ok'], P: ['Parțial funcțional', 'part'], N: ['Nefuncțional', 'no'] };
  function norm(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function dist(a, b, c, d) { var R = 6371, p = Math.PI / 180, x = (c - a) * p, y = (d - b) * p, h = Math.sin(x / 2) * Math.sin(x / 2) + Math.cos(a * p) * Math.cos(c * p) * Math.sin(y / 2) * Math.sin(y / 2); return 2 * R * Math.asin(Math.sqrt(h)); }
  function atmRows() {
    var l = (window.ADAP_TM ? window.ADAP_TM.rows : []).map(function (r, i) { return { i: i, a: r[0], s: r[1], t: r[2], c: r[3], la: r[4], lo: r[5], k: norm(r[0]) }; });
    var q = norm(atm.q).trim();
    l = l.filter(function (x) { return (atm.st === 'all' || x.s === atm.st) && (atm.ty === 'all' || x.t === atm.ty) && (!q || x.k.indexOf(q) >= 0); });
    if (atm.pos) { l.forEach(function (x) { x.d = dist(atm.pos[0], atm.pos[1], x.la, x.lo); }); l.sort(function (p, r) { return p.d - r.d; }); }
    return l;
  }
  function atmList() {
    var h = $('#atmlist'); if (!h) return;
    var l = atmRows(), shown = l.slice(0, atm.n);
    h.innerHTML = '<p class="mut" style="font-size:.9rem">' + l.length + ' din ' + (window.ADAP_TM ? window.ADAP_TM.rows.length : 0) + ' adăposturi' + (atm.pos ? ', cele mai apropiate primele' : '') + '</p>' +
      (shown.length ? shown.map(function (x) {
        var st = ATM_ST[x.s], g = 'https://www.google.com/maps/search/?api=1&query=' + x.la + ',' + x.lo, o = 'https://www.openstreetmap.org/?mlat=' + x.la + '&mlon=' + x.lo + '#map=18/' + x.la + '/' + x.lo;
        return '<div class="post"><div class="meta"><span class="atm-b atm-' + st[1] + '">' + st[0] + '</span><span class="tag">' + (x.t === 'U' ? 'Public' : 'Privat') + '</span>' + (x.d != null ? '<span>' + (x.d < 1 ? Math.round(x.d * 1000) + ' m' : x.d.toFixed(1) + ' km') + '</span>' : '') + '</div><b>' + esc(x.a) + '</b><p class="mut" style="margin:2px 0 0">Capacitate: ' + x.c + ' persoane</p><div class="acts"><a class="lnk" href="' + g + '" target="_blank" rel="noopener noreferrer">Google Maps</a><a class="lnk" href="' + o + '" target="_blank" rel="noopener noreferrer">OpenStreetMap</a></div></div>';
      }).join('') : '<div class="empty">Niciun adăpost pentru filtrele alese.</div>') +
      (l.length > shown.length ? '<div class="btns"><button class="btn" data-atm="more">Arată mai multe (' + (l.length - shown.length) + ')</button></div>' : '');
  }
  function adapTm() {
    head('Adăposturi Timișoara', 'Protecție civilă', true); setNav('adaposturi');
    var pill = function (k, v, t) { return '<button data-atm="' + k + '" data-v="' + v + '" aria-pressed="' + (atm[k === 'st' ? 'st' : 'ty'] === v) + '">' + t + '</button>'; };
    view.innerHTML = '<h2>Adăposturi de protecție civilă din Timișoara</h2>' +
      '<div class="note">Lista vine din situația IGSU (iunie 2026) și poate fi depășită. Adăposturile publice se deschid doar când autoritățile cer asta; cele private pot avea acces restricționat. Dacă nu ajungi la un adăpost în câteva minute, rămâi în locul în care ești, într-un loc protejat. Pentru informații oficiale sună la 112 sau folosește aplicația DSU.</div>' +
      '<div class="pills" role="group" aria-label="Stare">' + pill('st', 'all', 'Toate') + pill('st', 'F', 'Funcțional') + pill('st', 'P', 'Parțial') + pill('st', 'N', 'Nefuncțional') + '</div>' +
      '<div class="pills" role="group" aria-label="Tip">' + pill('ty', 'all', 'Public și privat') + pill('ty', 'U', 'Public') + pill('ty', 'R', 'Privat') + '</div>' +
      '<label for="atmq" class="mut" style="font-size:.85rem">Caută după stradă sau locație</label><input id="atmq" type="search" placeholder="ex: Circumvalațiunii, Iulius, Take Ionescu" value="' + esc(atm.q) + '" autocomplete="off">' +
      '<div class="btns"><button class="btn" data-atm="geo">' + (atm.pos ? 'Actualizează locația mea' : 'Cele mai apropiate de mine') + '</button>' + (atm.pos ? '<button class="btn" data-atm="nogeo">Fără sortare după distanță</button>' : '') + '</div>' +
      (atm.geoErr ? '<div class="note red">' + esc(atm.geoErr) + '</div>' : '') + '<div id="atmlist"></div>' +
      src('IGSU, „Situația adăposturilor de protecție civilă”, iunie 2026, publicată pe 10.07.2026, preluată din reproducerea de pe preperguide.com. Starea (funcțional, parțial, nefuncțional) și capacitatea sunt cele din sursă. Locația ta se folosește doar pe telefon, pentru sortare, și nu se trimite nicăieri.');
    atmList(); window.scrollTo(0, 0);
  }
  view.addEventListener('input', function (e) { if (e.target && e.target.id === 'atmq') { atm.q = e.target.value; atm.n = 60; atmList(); } });
  view.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-atm]'); if (!b) return;
    var k = b.getAttribute('data-atm'), v = b.getAttribute('data-v');
    if (k === 'st') { atm.st = v; atm.n = 60; adapTm(); }
    else if (k === 'ty') { atm.ty = v; atm.n = 60; adapTm(); }
    else if (k === 'more') { atm.n += 60; atmList(); }
    else if (k === 'nogeo') { atm.pos = null; atm.geoErr = ''; adapTm(); }
    else if (k === 'geo') {
      if (!navigator.geolocation) { atm.geoErr = 'Telefonul nu oferă locația.'; adapTm(); return; }
      b.disabled = true; b.textContent = 'Se caută locația…';
      navigator.geolocation.getCurrentPosition(function (p) { atm.pos = [p.coords.latitude, p.coords.longitude]; atm.geoErr = ''; atm.n = 60; adapTm(); },
        function () { atm.geoErr = 'Nu am putut afla locația. Permite accesul la locație sau caută după stradă.'; adapTm(); }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 });
    }
  });

  // ---------- more / library / plan / backup ----------
  function mai() {
    head('Mai mult', 'Unelte', false); setNav('mai');
    view.innerHTML = [['fise', 'doc', 'Biblioteca de fișe', D.cards.length + ' fișe în ' + D.domains.length + ' domenii: apă, foc, prim ajutor, orientare și altele'], ['fd-conditie', 'pack', 'Antrenament fizic', 'Alergare, forță, înot, încălzire: programe SEAL și Marines, cu progres bifat'], ['carti', 'pack', 'Cărți și PDF-uri', (window.BIBLIO ? window.BIBLIO.externalCount : 0) + ' materiale externe și biblioteca din Supabase: kituri, manuale, apă, prim ajutor, bushcraft (majoritatea în engleză)'], ['plan', 'people', 'Planul meu de familie', 'Puncte de întâlnire, contacte, note. Intră în backup'], ['backup', 'doc', 'Backup și restaurare', 'În cloud sau în fișier, ca să nu pierzi nimic'], ['despre', 'alert', 'Despre și surse', 'Ce conține, ce nu conține']].map(function (r) { return '<a class="row" href="#' + r[0] + '"><span class="ico">' + ico(r[1]) + '</span><div><b>' + r[2] + '</b><small>' + r[3] + '</small></div></a>'; }).join('');
  }
  function fise() {
    head('Biblioteca de fișe', 'Mai mult', true); setNav('mai');
    var favs = Store.get('sv.favs', []).filter(function (id) { return byCard[id]; });
    view.innerHTML = '<input type="search" id="fq" placeholder="Caută: hipotermie, apă, cutremur…" autocomplete="off" aria-label="Caută în fișe"><div id="fres"></div><div id="fdom">' +
      (favs.length ? '<h3>Salvate</h3>' + favs.map(function (id) { return cardRow(byCard[id]); }).join('') : '') + '<h3>Domenii</h3><div class="grid">' +
      D.domains.map(function (d) { return '<a class="card" href="#fd-' + d.id + '"><span class="ico" style="font-size:1.4rem">' + d.icon + '</span><b>' + esc(d.title) + '</b><span>' + d.count + ' fișe</span></a>'; }).join('') + '</div></div>';
    var norm = function (s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); };
    var idx = D.cards.map(function (c) { return { c: c, t: norm(c.title), g: norm(c.tags.join(' ')), b: norm(c.summary + ' ' + c.steps.join(' ') + ' ' + c.warnings.join(' ') + (c.checklist ? c.checklist.map(function (g) { return g.group + ' ' + g.items.join(' '); }).join(' ') : '')) }; });
    $('#fq').oninput = function () {
      var w = norm(this.value).split(/\s+/).filter(Boolean), res = $('#fres');
      $('#fdom').hidden = !!w.length;
      if (!w.length) { res.innerHTML = ''; return; }
      var out = []; idx.forEach(function (x) { var s = 0, ok = true; w.forEach(function (q) { var sc = (x.t.indexOf(q) >= 0 ? 6 : 0) + (x.g.indexOf(q) >= 0 ? 3 : 0) + (x.b.indexOf(q) >= 0 ? 1 : 0); if (!sc) ok = false; s += sc; }); if (ok) out.push({ c: x.c, s: s }); });
      out.sort(function (a, b) { return b.s - a.s; });
      res.innerHTML = out.length ? out.slice(0, 40).map(function (o) { return cardRow(o.c); }).join('') : '<div class="empty">Niciun rezultat.</div>';
    };
    window.scrollTo(0, 0);
  }
  function cardRow(c) { return '<a class="row" href="#ff-' + c.id + '"><div><small class="lbl">' + esc(domById[c.domain].title) + '</small><b>' + esc(c.title) + '</b><small>' + esc(c.summary) + '</small></div></a>'; }
  function fdom(id) {
    var d = domById[id]; if (!d) return fise();
    head(d.title, 'Fișe', true); setNav('mai');
    view.innerHTML = D.cards.filter(function (c) { return c.domain === id; }).map(cardRow).join(''); window.scrollTo(0, 0);
  }
  function ficha(id) {
    var c = byCard[id]; if (!c) return fise();
    head(domById[c.domain].title, 'Fișă', true); setNav('mai');
    var key = 'sv.p.' + id, p = Store.get(key, {}), isFav = Store.get('sv.favs', []).indexOf(id) >= 0;
    var h = '<h2>' + esc(c.title) + '</h2><div class="chips">' + c.tags.map(function (t) { return '<span class="chip">' + esc(t) + '</span>'; }).join('') + '</div><p class="mut">' + esc(c.summary) + '</p><div class="btns"><button class="btn pri" id="fav">' + (isFav ? '★ Salvat' : '☆ Salvează') + '</button></div>';
    h += c.warnings.map(function (w) { return '<div class="warn">⚠ ' + esc(w) + '</div>'; }).join('');
    if (c.steps.length) h += '<h3>Pași <small class="mut" style="font-weight:400">(atinge un pas ca să-l bifezi)</small></h3><ol class="steps">' + c.steps.map(function (s, i) { return '<li data-i="' + i + '"' + (p.s && p.s[i] ? ' class="done"' : '') + '>' + esc(s) + '</li>'; }).join('') + '</ol>';
    if (c.checklist) {
      h += '<h3>Listă de verificare</h3><div class="bar"><i id="bar"></i></div><div class="mut" id="cnt" style="font-size:.85rem"></div>';
      c.checklist.forEach(function (g, gi) { h += '<div class="phase"><h4>' + esc(g.group) + '</h4>' + g.items.map(function (it, ii) { var k = gi + '-' + ii; return '<label class="chk"><input type="checkbox" data-k="' + k + '"' + (p.c && p.c[k] ? ' checked' : '') + '><span>' + esc(it) + '</span></label>'; }).join('') + '</div>'; });
      h += '<button class="btn" id="reset">Resetează lista</button>';
    }
    if (c.sources.length) h += '<h3>Surse</h3><ul class="src">' + c.sources.map(function (s) { return '<li>' + esc(s.name) + (s.url ? '<br>' + esc(s.url) : '') + '</li>'; }).join('') + '</ul><p class="src">Linkurile se deschid doar cu internet. Textul este un rezumat propriu; valorile marcate „regulă generală” nu au sursă verificată.</p>';
    view.innerHTML = h;
    $('#fav').onclick = function () { var f = Store.get('sv.favs', []), i = f.indexOf(id); if (i < 0) f.push(id); else f.splice(i, 1); Store.set('sv.favs', f); ficha(id); };
    view.querySelectorAll('ol.steps li').forEach(function (li) { li.onclick = function () { var q = Store.get(key, {}); q.s = q.s || {}; var i = li.getAttribute('data-i'); q.s[i] = !q.s[i]; Store.set(key, q); li.classList.toggle('done', !!q.s[i]); }; });
    if (c.checklist) {
      var upd = function () { var b = view.querySelectorAll('input[type=checkbox]'), n = 0; b.forEach(function (x) { if (x.checked) n++; }); $('#bar').style.width = (b.length ? 100 * n / b.length : 0) + '%'; $('#cnt').textContent = n + ' din ' + b.length + ' bifate'; };
      view.querySelectorAll('input[type=checkbox]').forEach(function (b) { b.onchange = function () { var q = Store.get(key, {}); q.c = q.c || {}; q.c[b.getAttribute('data-k')] = b.checked; Store.set(key, q); upd(); }; });
      $('#reset').onclick = function () { if (confirm('Resetezi toate bifele din această listă?')) { Store.set(key, {}); ficha(id); } };
      upd();
    }
    window.scrollTo(0, 0);
  }

  var PLAN = [['loc1', 'Punct de întâlnire 1 (aproape de casă)'], ['loc2', 'Punct de întâlnire 2 (în afara cartierului)'], ['out', 'Persoană de contact din alt oraș (nume, telefon)'], ['loc', 'Contacte locale (vecini, rude)'], ['rucsac', 'Unde ține familia rucsacul și actele'], ['note', 'Note (rute, chei, cod de poartă)']];
  function plan() {
    head('Planul meu de familie', 'Mai mult', true); setNav('mai');
    var p = Store.get('sv.plan', {});
    view.innerHTML = '<p class="mut">Se salvează în telefon și intră în backup. Nu scrie parole, numere de card sau date medicale: backup-ul în cloud nu este criptat de aplicație.</p>' +
      PLAN.map(function (f) { return '<div style="margin-bottom:10px"><label class="lbl" for="pl-' + f[0] + '">' + esc(f[1]) + '</label><textarea id="pl-' + f[0] + '" data-pl="' + f[0] + '" maxlength="500">' + esc(p[f[0]] || '') + '</textarea></div>'; }).join('');
    var t = null;
    view.querySelectorAll('textarea[data-pl]').forEach(function (x) { x.oninput = function () { clearTimeout(t); t = setTimeout(function () { var q = Store.get('sv.plan', {}); q[x.getAttribute('data-pl')] = x.value; Store.set('sv.plan', q); }, 400); }; });
    window.scrollTo(0, 0);
  }

  var bmsg = '';
  function backup() {
    head('Backup și restaurare', 'Mai mult', true); setNav('mai');
    var bk = Store.get('sv.lastBackup', 0);
    view.innerHTML = '<p class="mut">Ce se salvează: bifele din kituri și fișe, fișele salvate, planul de familie, numele și setările. Nu se salvează mesajele din comunitate (acelea stau deja pe server).</p>' +
      '<div class="phase"><h4>Stare</h4><div class="kv"><span>Ultimul backup în cloud</span><span id="bk-last">' + esc(when(bk)) + '</span><span>Modificări nesalvate</span><span id="bk-dirty">' + (Store.dirty() ? 'da' : 'nu') + '</span><span>Internet</span><span id="bk-net">' + (Sync.online() ? 'da' : 'nu') + '</span></div><div class="mut" id="bk-msg" role="status">' + esc(bmsg) + '</div></div>' +
      '<div id="authbox">' + authHTML() + '</div>' +
      '<h3>În cloud</h3><div class="btns"><button class="btn pri" data-act="bk-now"' + (Sync.user ? '' : ' disabled') + '>Salvează acum</button><button class="btn" data-act="bk-restore"' + (Sync.user ? '' : ' disabled') + '>Restaurează din cloud</button></div><p class="mut" style="font-size:.88rem">Cu cont, aplicația salvează singură la câteva secunde după fiecare modificare, de îndată ce ai internet. Restaurarea înlocuiește datele de pe acest telefon.</p>' +
      '<h3>În fișier</h3><div class="btns"><button class="btn" data-act="bk-export">Exportă fișier</button><button class="btn" data-act="bk-copy">Copiază textul</button><button class="btn" data-act="bk-import">Importă fișier</button></div><input type="file" id="bk-file" accept="application/json,.json" hidden><p class="mut" style="font-size:.88rem">Fișierul funcționează fără cont și fără internet. Păstrează-l pe un alt dispozitiv sau trimite-l pe email.</p>';
    window.scrollTo(0, 0);
  }
  function setBmsg(t) { bmsg = t; var m = $('#bk-msg'); if (m) m.textContent = t; }
  function refreshBackupStatus() {
    var a = $('#bk-last'); if (!a) return; a.textContent = when(Store.get('sv.lastBackup', 0)); $('#bk-dirty').textContent = Store.dirty() ? 'da' : 'nu'; $('#bk-net').textContent = Sync.online() ? 'da' : 'nu';
    if (Sync.backing) setBmsg('Se salvează…'); else if (Sync.backupError) setBmsg('Backup nereușit: ' + Sync.backupError);
  }
  function download(name, text) {
    var blob = new Blob([text], { type: 'application/json' }), url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1000);
  }
  function mb(b) { return b ? (b >= 1e6 ? (b / 1e6).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(b / 1e3)) + ' KB') : ''; }
  var cartiTok = 0;
  function carti() {
    head('Cărți și PDF-uri', 'Mai mult', true); setNav('mai');
    var B = window.BIBLIO; if (!B) { view.innerHTML = '<p class="mut">Biblioteca nu s-a încărcat.</p>'; return; }
    var tok = ++cartiTok, state = { q: '', cat: '', page: 0, items: [], total: 0 }, timer = null;
    var h = '<p class="mut"><b id="biblio-count">' + B.count + '</b> materiale: cele din Supabase se deschid direct în aplicație, cele externe cer internet. Majoritatea sunt în engleză.</p>' +
      '<input type="search" id="bq" placeholder="Caută după titlu, autor, categorie sau text…" autocomplete="off" aria-label="Caută în cărți">' +
      '<select id="bcat" aria-label="Categorie" style="width:100%;margin:8px 0;padding:10px;border-radius:10px;border:1px solid var(--line);background:var(--surf);color:var(--fg);font:inherit" hidden><option value="">Toate categoriile</option></select>' +
      '<div id="bsearch-status" class="mut" style="font-size:.88rem;margin:8px 0" role="status"></div>' +
      '<div class="note">Sunt publicații guvernamentale și militare, ghiduri distribuite liber și cărți vechi în domeniu public. Informațiile pot fi depășite sau potrivite altor țări (legi, medicamente, animale). Pentru prim ajutor, învață la un curs autorizat. În urgență sună 112.</div>' +
      '<div id="remote-library"></div><div id="ext-library"></div>';
    view.innerHTML = h;
    var input = $('#bq'), sel = $('#bcat'), status = $('#bsearch-status'), box = $('#remote-library');

    function renderExternal() {
      var out = '';
      B.filterExternal(state.q).forEach(function (s) {
        out += '<h3>' + esc(s.t) + '</h3><p class="mut" style="font-size:.88rem">' + esc(s.d) + '</p>';
        s.items.forEach(function (it) {
          var meta = [it.a, it.y, mb(it.b)].filter(Boolean).join(' · ');
          out += '<a class="row" href="' + esc(it.u) + '" target="_blank" rel="noopener noreferrer"><div><b>' + esc(it.t) + '</b><small>' + esc(meta) + '</small><br><small>' + esc(it.n) + (it.f ? ' Are și fișe în aplicație.' : '') + '</small></div></a>';
        });
      });
      $('#ext-library').innerHTML = (state.q && !out ? '<p class="mut">Nimic găsit în materialele externe.</p>' : out);
    }
    function renderRemote() {
      if (!B.available()) { box.innerHTML = ''; return; }
      if (!state.items.length) { box.innerHTML = '<h3>Biblioteca din Supabase</h3><div class="empty">' + (state.q || state.cat ? 'Nicio carte găsită.' : 'Nicio carte importată încă.') + '</div>'; return; }
      var out = '<h3>Biblioteca din Supabase</h3>', last = null;
      state.items.forEach(function (item) {
        if (item.category !== last) { out += '<h3 style="font-size:1rem">' + esc(item.category) + '</h3>'; last = item.category; }
        out += '<a class="row" href="#document-' + esc(item.id) + '"><div><b>' + esc(item.t) + '</b><small>' + esc([item.a, mb(item.b)].filter(Boolean).join(' · ')) + '</small>' + (item.snippet ? '<br><small>…' + esc(item.snippet) + '…</small>' : '') + '</div></a>';
      });
      if (state.items.length < state.total) out += '<button type="button" class="btn" id="bmore" style="width:100%;margin:8px 0">Arată mai multe (' + state.items.length + ' din ' + state.total + ')</button>';
      box.innerHTML = out;
      var more = $('#bmore'); if (more) more.onclick = function () { more.disabled = true; load(state.page + 1); };
    }
    function load(page) {
      var my = tok;
      status.textContent = page ? 'Se încarcă…' : (state.q ? 'Se caută…' : 'Se încarcă biblioteca Supabase…');
      return B.search({ q: state.q, cat: state.cat, page: page, size: 30 }).then(function (r) {
        if (my !== cartiTok || tok !== cartiTok) return;
        state.page = r.page; state.total = r.total;
        state.items = page ? state.items.concat(r.items) : r.items;
        status.textContent = (state.q || state.cat) ? r.total + ' rezultate în biblioteca Supabase.' : '';
        var c = $('#biblio-count'); if (c) c.textContent = B.count;
        renderRemote();
      }, function (error) {
        if (my !== cartiTok) return;
        status.textContent = 'Biblioteca Supabase nu a putut fi încărcată: ' + ((error && error.message) || error) + '. Verifică dacă schema SQL a fost rulată și dacă ești online.';
      });
    }
    input.oninput = function () {
      clearTimeout(timer);
      timer = setTimeout(function () { state.q = input.value.trim(); renderExternal(); load(0); }, 300);
    };
    sel.onchange = function () { state.cat = sel.value; load(0); };
    renderExternal();
    if (B.available()) {
      load(0);
      B.categories().then(function (cats) {
        if (tok !== cartiTok || !cats.length) return;
        sel.innerHTML = '<option value="">Toate categoriile</option>' + cats.map(function (c) { return '<option value="' + esc(c.name) + '">' + esc(c.name) + ' (' + c.n + ')</option>'; }).join('');
        sel.hidden = false;
      }, function () {});
    } else {
      status.textContent = 'Biblioteca Supabase nu este configurată; apar doar materialele externe.';
    }
    window.scrollTo(0, 0);
  }
  var TEXT_CAP = 60000;
  function documentView(id) {
    var B = window.BIBLIO; if (!B) { location.hash = '#carti'; return; }
    var tok = ++cartiTok;
    head('Document', 'Biblioteca', true); setNav('mai');
    view.innerHTML = '<p class="mut" role="status">Se încarcă documentul…</p>';
    B.get(id).then(function (item) {
      if (tok !== cartiTok) return;
      if (!item) { view.innerHTML = '<div class="empty">Documentul nu a fost găsit.</div><p><a class="btn" href="#carti">Înapoi la bibliotecă</a></p>'; return; }
      head(item.t, item.category || 'Biblioteca', true);
      var isPdf = /\.pdf$/i.test(item.storagePath);
      var h = '<p class="mut">' + esc([item.a, mb(item.b), item.category].filter(Boolean).join(' · ')) + '</p><div class="btns">';
      if (item.sourceUrl) h += '<a class="btn" href="' + esc(item.sourceUrl) + '" target="_blank" rel="noopener noreferrer">Sursa originală</a>';
      if (isPdf) h += '<a class="btn pri" data-pdf="' + esc(item.id) + '" href="#pdf-' + esc(item.id) + '">Citește PDF-ul în aplicație</a>';
      if (item.u) h += '<a class="btn' + (isPdf ? '' : ' pri') + '" href="' + esc(item.u) + '" target="_blank" rel="noopener noreferrer">' + (isPdf ? 'Fila nouă / descarcă' : 'Deschide fișierul') + '</a>';
      h += '</div>';
      var txt = item.textRo || item.textOrig, translated = !!item.textRo;
      if (txt) {
        h += '<div class="note red">Material medical sau de siguranță: ' + (translated ? 'textul în română este o traducere automată și poate conține greșeli (termeni tehnici, denumiri medicale, doze, instrucțiuni). Verifică în original înainte de a aplica.' : 'textul de mai jos este originalul, netradus.') + ' Nu înlocuiește un curs autorizat. În urgență sună 112.</div>';
        h += '<h3>' + (translated ? 'Text în română (traducere automată)' : 'Text original (netradus)') + '</h3><div class="translated-book-text" id="btext"></div>';
        h += '<p id="bmore-wrap"></p>';
      }
      if (!txt) h += isPdf ? '<div class="note">Pentru acest PDF nu avem text extras (poate fi scanat). Îl poți citi în aplicație, cu butonul de mai sus.</div>' : '<div class="note">Pentru acest format nu avem text extras. Fișierul poate fi descărcat și deschis cu aplicația potrivită.</div>';
      view.innerHTML = h;
      var rd = view.querySelector('[data-pdf]');   // replace: „înapoi” (și butonul din sistem) duce direct la listă, nu la pagina documentului
      if (rd) rd.onclick = function (e) { e.preventDefault(); location.replace('#pdf-' + rd.getAttribute('data-pdf')); };
      if (txt) {
        var bt = $('#btext'), shown = Math.min(txt.length, TEXT_CAP);
        var paint = function () {
          bt.textContent = txt.slice(0, shown);
          $('#bmore-wrap').innerHTML = shown < txt.length ? '<button type="button" class="btn" id="btextmore">Arată tot textul (' + Math.round((txt.length - shown) / 1000) + ' mii de caractere rămase)</button>' : '';
          var m = $('#btextmore'); if (m) m.onclick = function () { shown = txt.length; paint(); };
        };
        paint();
      }
      window.scrollTo(0, 0);
    }, function (error) {
      if (tok !== cartiTok) return;
      view.innerHTML = '<div class="empty">Documentul nu a putut fi încărcat: ' + esc((error && error.message) || error) + '</div><p><a class="btn" href="#carti">Înapoi la bibliotecă</a></p>';
    });
  }
  // ---------- cititor PDF în aplicație (pdf.js, găzduit local în vendor/pdfjs) ----------
  var pdfCur = null, pdfLib = null;
  function closePdf() {
    if (!pdfCur) return;
    var c = pdfCur; pdfCur = null;
    if (c.onScroll) window.removeEventListener('scroll', c.onScroll);
    if (c.onResize) window.removeEventListener('resize', c.onResize);
    try { if (c.task) c.task.destroy(); } catch (e) {}
    try { if (c.doc) c.doc.destroy(); } catch (e) {}
  }
  function loadPdfjs() {
    if (pdfLib) return Promise.resolve(pdfLib);
    return import('./vendor/pdfjs/pdf.min.mjs').then(function (m) {
      m.GlobalWorkerOptions.workerSrc = new URL('vendor/pdfjs/pdf.worker.min.mjs', document.baseURI).href;
      pdfLib = m; return m;
    });
  }
  function pdfFail(item, msg) {
    return '<div class="note red">Nu am putut deschide PDF-ul' + (msg ? ': ' + esc(msg) : '') + '.' + (item && item.u ? ' <a href="' + esc(item.u) + '" target="_blank" rel="noopener noreferrer">Deschide în fila nouă</a>.' : '') + '</div><p><a class="btn" href="#carti">Înapoi la bibliotecă</a></p>';
  }
  function pdfView(id) {
    var B = window.BIBLIO; if (!B) { location.hash = '#carti'; return; }
    var tok = ++cartiTok;
    head('PDF', 'Biblioteca', true); setNav('mai');
    view.innerHTML = '<p class="mut" role="status">Se încarcă cititorul…</p>';
    Promise.all([B.getMeta(id), loadPdfjs().catch(function (e) { return { error: e }; })]).then(function (r) {
      if (tok !== cartiTok) return;
      var item = r[0], lib = r[1];
      if (!item || !item.u) { view.innerHTML = '<div class="empty">PDF-ul nu a fost găsit.</div><p><a class="btn" href="#carti">Înapoi la bibliotecă</a></p>'; return; }
      head(item.t, 'PDF', true);
      if (lib.error) { view.innerHTML = pdfFail(item, 'cititorul nu poate rula în acest browser'); return; }
      openPdf(item, lib, tok);
    }, function (error) {
      if (tok !== cartiTok) return;
      view.innerHTML = pdfFail(null, (error && error.message) || error);
    });
  }
  function openPdf(item, lib, tok) {
    var STEPS = [0.6, 0.8, 1, 1.25, 1.5, 2, 3];
    view.innerHTML = '<div class="pdf-bar"><button type="button" class="btn" id="pzout" aria-label="Micșorează">−</button><button type="button" class="btn" id="pzin" aria-label="Mărește">+</button>' +
      '<label class="mut" style="display:flex;align-items:center;gap:6px">Pag. <input id="pgo" type="number" inputmode="numeric" min="1" aria-label="Pagina" disabled><span id="pinfo"></span></label>' +
      '<a class="btn" href="#document-' + esc(item.id) + '">Text</a><a class="btn" href="' + esc(item.u) + '" target="_blank" rel="noopener noreferrer">Fila nouă</a></div>' +
      '<div id="pstatus" class="mut" role="status" style="margin:8px 0">Se deschide PDF-ul…</div><div id="ppages" class="pdf-pages"></div>';
    var pages = $('#ppages'), stat = $('#pstatus'), pgo = $('#pgo'), pinfo = $('#pinfo');
    var cur = { }, divs = [], st = [], live = {}, n = 0, ratio = 1.414, zi = 2, gen = 0, lastW = 0;
    pdfCur = cur;
    var base = new URL('vendor/pdfjs/', document.baseURI).href;
    var task = lib.getDocument({ url: item.u, cMapUrl: base + 'cmaps/', cMapPacked: true, standardFontDataUrl: base + 'standard_fonts/', wasmUrl: base + 'wasm/', iccUrl: base + 'iccs/', disableAutoFetch: true, rangeChunkSize: 262144 });
    cur.task = task;
    task.onProgress = function (p) { if (cur === pdfCur && stat.textContent) stat.textContent = 'Se descarcă… ' + (p.total ? Math.round(100 * p.loaded / p.total) + '%' : mb(p.loaded)); };

    function fitW() { return Math.max(240, Math.min(pages.clientWidth || 360, 1100)); }
    function cssW() { return Math.round(fitW() * STEPS[zi]); }
    function layout() {
      var w = cssW(); lastW = fitW();
      divs.forEach(function (d, i) { if (!d) return; d.style.width = w + 'px'; if (!st[i].real) d.style.height = Math.round(w * ratio) + 'px'; });
    }
    function evict(i) {
      var s = st[i]; s.tk++; s.busy = false; s.done = -1; delete live[i];
      try { if (s.rt) s.rt.cancel(); } catch (e) {} s.rt = null;
      var c = divs[i].firstChild; c.width = 1; c.height = 1;
    }
    function renderPage(i) {
      var s = st[i]; if (s.busy || s.done === gen) return;
      s.busy = true; live[i] = 1; var my = ++s.tk, myGen = gen;
      cur.doc.getPage(i).then(function (page) {
        if (my !== s.tk || pdfCur !== cur) return;
        var b = page.getViewport({ scale: 1 }), w = cssW(), css = w / b.width;
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        while (b.width * css * dpr * b.height * css * dpr > 16e6 && dpr > 0.5) dpr -= 0.25;   // limită de memorie
        var vp = page.getViewport({ scale: css * dpr }), c = divs[i].firstChild;
        c.width = Math.floor(vp.width); c.height = Math.floor(vp.height);
        s.real = true; divs[i].style.height = Math.round(w * b.height / b.width) + 'px';
        s.rt = page.render({ canvasContext: c.getContext('2d'), viewport: vp });
        return s.rt.promise.then(function () { if (my === s.tk) { s.done = myGen; s.busy = false; } });
      }).catch(function (e) { if (my === s.tk) { s.busy = false; if (!e || e.name !== 'RenderingCancelledException') divs[i].classList.add('pdf-err'); } });
    }
    function invalidateAll() { gen++; for (var i = 1; i <= n; i++) { st[i].real = false; evict(i); } layout(); update(); }
    // Decide după poziția reală (nu după evenimente întârziate): randează paginile din jurul ecranului, eliberează restul.
    function update() {
      if (pdfCur !== cur || !n) return;
      var cp = currentPage(), vh = window.innerHeight, want = {}, i, r;
      for (i = cp; i <= n; i++) { r = divs[i].getBoundingClientRect(); if (r.top > vh + 800) break; want[i] = 1; }
      for (i = cp - 1; i >= 1; i--) { r = divs[i].getBoundingClientRect(); if (r.bottom < -800) break; want[i] = 1; }
      Object.keys(live).forEach(function (k) { if (!want[k]) evict(+k); });
      Object.keys(want).forEach(function (k) { renderPage(+k); });
      if (document.activeElement !== pgo) pgo.value = cp;
    }
    function currentPage() {
      var lo = 1, hi = n, ans = 1, line = 150;
      while (lo <= hi) { var m = (lo + hi) >> 1; if (divs[m].getBoundingClientRect().top <= line) { ans = m; lo = m + 1; } else hi = m - 1; }
      return ans;
    }
    function goTo(p) { p = Math.max(1, Math.min(n, p | 0)); window.scrollTo(0, divs[p].getBoundingClientRect().top + window.scrollY - 150); update(); }
    function zoomBy(d) {
      var ni = Math.max(0, Math.min(STEPS.length - 1, zi + d)); if (ni === zi) return;
      var p = currentPage(); zi = ni; invalidateAll(); goTo(p);
    }
    function build() {
      for (var i = 1; i <= n; i++) {
        var d = document.createElement('div'); d.className = 'pdf-page'; d.setAttribute('role', 'img'); d.setAttribute('aria-label', 'Pagina ' + i);
        d.appendChild(document.createElement('canvas')); pages.appendChild(d); divs[i] = d; st[i] = { busy: false, done: -1, tk: 0, real: false, rt: null };
      }
      layout();
      for (var j = 1; j <= n; j++) divs[j].setAttribute('data-n', j);
      var tick = false;
      cur.onScroll = function () { if (tick) return; tick = true; requestAnimationFrame(function () { tick = false; update(); }); };
      var rt = null;
      cur.onResize = function () { clearTimeout(rt); rt = setTimeout(function () { if (pdfCur === cur && Math.abs(fitW() - lastW) > 8) { var p = currentPage(); invalidateAll(); goTo(p); } }, 250); };
      window.addEventListener('scroll', cur.onScroll, { passive: true }); window.addEventListener('resize', cur.onResize);
      pgo.max = n; pgo.disabled = false; pgo.value = 1; pinfo.textContent = '/ ' + n;
      pgo.onchange = function () { goTo(parseInt(pgo.value, 10) || 1); };
      $('#pzout').onclick = function () { zoomBy(-1); }; $('#pzin').onclick = function () { zoomBy(1); };
      stat.textContent = '';
      update();
    }
    task.promise.then(function (doc) {
      if (tok !== cartiTok || pdfCur !== cur) { doc.destroy(); return; }
      cur.doc = doc; n = doc.numPages;
      return doc.getPage(1).then(function (p1) { var v = p1.getViewport({ scale: 1 }); ratio = v.height / v.width; build(); window.scrollTo(0, 0); });
    }).catch(function (e) {
      if (tok !== cartiTok || pdfCur !== cur) return;
      var msg = e && e.name === 'PasswordException' ? 'PDF-ul este protejat cu parolă' : (e && e.message) || String(e);
      if (/\(40[34]\)/.test(msg)) msg = 'fișierul nu este disponibil în Supabase Storage (verifică bucketul „books” și calea)';
      msg = String(msg).replace(/\.+$/, '');
      stat.innerHTML = pdfFail(item, msg);
    });
  }
  function despre() {
    head('Despre și surse', 'Mai mult', true); setNav('mai');
    view.innerHTML = '<h2>Cartea kiturilor</h2><p>Kituri de supraviețuire, protecție împotriva pericolelor, adăposturi și comunitate. ' + KITS.length + ' kituri, ' + HAZ.length + ' pericole, ' + D.cards.length + ' fișe. Funcționează fără internet după prima deschidere.</p><div class="note red">Aplicația nu înlocuiește instruirea practică (curs de prim ajutor, SMURD, protecție civilă) și nici serviciile medicale. În caz de urgență sună 112.</div><h3>Surse</h3><p class="mut">Rezumate proprii în română, pe baza CDC, EPA, FDA, Ready.gov, ERC, AHA, Wilderness Medical Society, US Army FM 21-76, programele de antrenament US Navy SEAL (Categoria I și II) și USMC Daily 16, Expedition Medicine (cap. 10), OutdoorSafe (P. Kummerfeldt), Outdoor Action Princeton (R. Curtis) Canada Emergency Measures Organization (11 Steps to Survival, 1969) și materiale IGSU/DSU citate de presă. Unele site-uri oficiale (WHO, FEMA, Crucea Roșie, IGSU) nu au putut fi consultate direct. Valorile fără sursă verificată sunt marcate „regulă generală”. Fișele de prim ajutor trebuie revizuite de un medic sau instructor autorizat înainte de utilizare publică.</p><h3>Cărți și PDF-uri</h3><p class="mut">Secțiunea „Cărți și PDF-uri” (din Mai mult) are două părți. Lista externă conține doar link-uri către site-ul sursă, nu copii; din ea au fost lăsate deoparte cărțile comerciale sub drepturi de autor și materialele despre arme sau explozibili. Biblioteca din Supabase conține fișierele importate de administratorul aplicației, cu text extras și, când există, o traducere automată în română; fiecare document trimite la sursa originală. Traducerile automate pot greși și trebuie verificate în original.</p><h3>Cărți în domeniu public pentru ilustrații viitoare</h3><p class="mut">Kephart, Camping and Woodcraft (1917); Dan Beard, Book of Camp-Lore and Woodcraft; US Army FM 21-76 (publicație guvernamentală SUA).</p>';
  }

  // ---------- router ----------
  function route() {
    closePdf();
    var h = (location.hash || '#azi').slice(1), m;
    if (h === 'azi' || h === '') azi();
    else if (h === 'kituri') kituri();
    else if ((m = h.match(/^kit-([A-Za-z0-9-]+)$/))) kit(m[1]);
    else if (h === 'comunitate') comunitate();
    else if (h === 'adaposturi') adaposturi();
    else if (h === 'adaposturi-tm') adapTm();
    else if ((m = h.match(/^pericol-([A-Za-z0-9-]+)$/))) pericol(m[1]);
    else if ((m = h.match(/^adapost-([A-Za-z0-9-]+)$/))) adapost(m[1]);
    else if (h === 'mai') mai();
    else if (h === 'fise') fise();
    else if ((m = h.match(/^fd-([A-Za-z0-9-]+)$/))) fdom(m[1]);
    else if ((m = h.match(/^ff-([A-Za-z0-9-]+)$/))) ficha(m[1]);
    else if (h === 'carti') carti();
    else if ((m = h.match(/^document-([0-9a-fA-F-]{36})$/))) documentView(m[1]);
    else if ((m = h.match(/^pdf-([0-9a-fA-F-]{36})$/))) pdfView(m[1]);
    else if (h === 'plan') plan();
    else if (h === 'backup') backup();
    else if (h === 'despre') despre();
    else azi();
  }
  window.addEventListener('hashchange', route);
  back.onclick = function () {
    var h = location.hash;
    if (/^#kit-/.test(h)) location.hash = '#kituri';
    else if (/^#(pericol|adapost)-/.test(h) || h === '#adaposturi-tm') location.hash = '#adaposturi';
    else if (/^#ff-/.test(h)) { var c = byCard[h.slice(4)]; location.hash = c ? '#fd-' + c.domain : '#fise'; }
    else if (/^#fd-/.test(h)) location.hash = '#fise';
    else if (/^#(document|pdf)-/.test(h)) location.hash = '#carti';
    else location.hash = '#mai';
  };

  // ---------- events (delegation) ----------
  view.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act],[data-pill]'); if (!b) return;
    if (b.hasAttribute('data-pill')) { filter = b.getAttribute('data-pill'); document.querySelectorAll('#pills button').forEach(function (x) { x.setAttribute('aria-pressed', x.getAttribute('data-pill') === filter); }); plist(); return; }
    var act = b.getAttribute('data-act'), id = b.getAttribute('data-id'), kind = b.getAttribute('data-kind');
    if (act === 'logout') { Sync.signOut(); }
    else if (act === 'auth-back') { authStep = 'email'; rerenderAuth(); }
    else if (act === 'reply') { openReply = openReply === id ? null : id; plist(); }
    else if (act === 'unqueue') { Sync.removePending(id); }
    else if (act === 'del') { if (confirm('Ștergi definitiv?')) Sync.del(kind, id).catch(function (er) { alert('Nu s-a putut șterge: ' + er.message); }); }
    else if (act === 'report') { b.disabled = true; Sync.report(kind, id, '').then(function () { b.textContent = 'Raportat'; }, function (er) { b.disabled = false; alert('Nu s-a putut raporta: ' + er.message); }); }
    else if (act === 'bk-now') { setBmsg('Se salvează…'); Sync.backupNow().then(function () { setBmsg('Salvat în cloud.'); }, function (er) { setBmsg('Nu s-a salvat: ' + er.message); }); }
    else if (act === 'bk-restore') { if (confirm('Datele de pe acest telefon (bife, plan, fișe salvate) vor fi înlocuite cu cele din cloud. Continui?')) Sync.restoreCloud().then(function () { setBmsg('Restaurat din cloud.'); applySize(); backup(); }, function (er) { setBmsg('Nu s-a restaurat: ' + er.message); }); }
    else if (act === 'bk-export') { download('cartea-kiturilor-backup-' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify(Store.snapshot())); Store.set('sv.lastFileBackup', Date.now(), true); setBmsg('Fișier exportat.'); }
    else if (act === 'bk-copy') { var txt = JSON.stringify(Store.snapshot()); (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function () { setBmsg('Text copiat. Lipește-l într-o notiță sau un email.'); }, function () { setBmsg('Copierea nu e permisă aici. Folosește „Exportă fișier”.'); }); }
    else if (act === 'bk-import') { $('#bk-file').click(); }
  });
  view.addEventListener('change', function (e) {
    if (e.target.id !== 'bk-file' || !e.target.files[0]) return;
    var f = e.target.files[0], r = new FileReader();
    r.onload = function () { try { var snap = JSON.parse(r.result); if (confirm('Datele de pe acest telefon vor fi înlocuite cu cele din fișier. Continui?')) { Store.restore(snap); Store.touch(); setBmsg('Importat din fișier.'); applySize(); backup(); } } catch (er) { setBmsg('Fișier invalid: ' + er.message); } };
    r.readAsText(f);
  });
  view.addEventListener('submit', function (e) {
    var f = e.target.closest('form'); if (!f) return; e.preventDefault();
    var kind = f.getAttribute('data-form');
    if (kind === 'auth') return onAuthSubmit(f);
    if (kind === 'post') {
      var body = f.querySelector('#pt').value.trim(), name = f.querySelector('#pn').value.trim().slice(0, 40), msg = f.querySelector('#pe');
      if (!body) { msg.textContent = 'Scrie un mesaj.'; return; }
      Store.set('sv.name', name);
      Sync.submit('post', { category: f.querySelector('#pc').value, body: body.slice(0, 600), author_name: name, parent_id: null });
      f.querySelector('#pt').value = ''; msg.textContent = Sync.online() ? 'Se trimite…' : 'Salvat. Se trimite când revine internetul.'; plist();
    } else if (kind === 'reply') {
      var ta = f.querySelector('textarea'), t = ta.value.trim(); if (!t) return;
      Sync.submit('post', { category: 'Răspuns', body: t.slice(0, 600), author_name: Sync.name(), parent_id: f.getAttribute('data-id') });
      openReply = null; plist();
    } else if (kind === 'shelter') {
      var n = f.querySelector('#sn').value.trim(), m2 = f.querySelector('#se'); if (!n) { m2.textContent = 'Scrie un nume.'; return; }
      Sync.submit('shelter', { name: n.slice(0, 60), kind: f.querySelector('#sk').value, address: f.querySelector('#sa').value.trim().slice(0, 120), note: f.querySelector('#so').value.trim().slice(0, 300), author_name: Sync.name() });
      f.querySelector('#sn').value = ''; f.querySelector('#sa').value = ''; f.querySelector('#so').value = ''; m2.textContent = Sync.online() ? 'Se trimite… Verifică locul înainte să te bazezi pe el.' : 'Salvat. Se trimite când revine internetul.'; shList();
    }
  });
  view.addEventListener('focusout', function () { if (pendingFocus) setTimeout(plist, 50); });

  // ---------- sync events ----------
  var cur = function () { return (location.hash || '#azi').slice(1); };
  Sync.on('auth', function () { rerenderAuth(); pForm(); shForm(); plist(); shList(); if (cur() === 'backup') backup(); });
  Sync.on('data', function () { var c = cur(); if (c === 'comunitate') plist(); else if (c === 'adaposturi') shList(); else if (c === 'azi' || c === '') azi(); });
  Sync.on('outbox', function () { var c = cur(); if (c === 'comunitate') plist(); else if (c === 'adaposturi') shList(); });
  Sync.on('backup', refreshBackupStatus);
  Sync.on('error', function () { var m = $('#pe') || $('#se'); if (m && Sync.lastError) m.textContent = Sync.lastError; });
  Sync.on('status', function () { net(); });

  // ---------- install + offline banner ----------
  var deferred = null, standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  var banner = document.createElement('div'); banner.className = 'banner'; banner.hidden = true;
  view.parentNode.insertBefore(banner, view);
  var bannerKind = '';
  function showBanner(kind, html, btn) { bannerKind = kind; banner.className = 'banner' + (kind === 'off' ? ' off' : ''); banner.innerHTML = '<span>' + html + '</span>' + (btn ? '<button class="btn pri" id="bi">' + btn + '</button>' : '') + (kind === 'inst' ? '<button class="lnk" id="bx" aria-label="Închide">✕</button>' : ''); banner.hidden = false; var bi = $('#bi'); if (bi) bi.onclick = doInstall; var bx = $('#bx'); if (bx) bx.onclick = function () { Store.set('sv.hideinst', true, true); banner.hidden = true; bannerKind = ''; }; }
  function doInstall() { if (deferred) { deferred.prompt(); deferred.userChoice.then(function () { deferred = null; if (bannerKind === 'inst') { banner.hidden = true; bannerKind = ''; } }); } }
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; if (!standalone && !Store.get('sv.hideinst', false) && bannerKind !== 'off') showBanner('inst', 'Instalează aplicația pe telefon, ca să o ai și fără internet.', 'Instalează'); });
  window.addEventListener('appinstalled', function () { banner.hidden = true; bannerKind = ''; deferred = null; });
  var isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  function net() {
    if (!navigator.onLine) showBanner('off', 'Offline: totul din kituri și fișe merge din memoria telefonului.', '');
    else if (bannerKind === 'off') { banner.hidden = true; bannerKind = ''; }
    refreshBackupStatus();
  }
  window.addEventListener('online', net); window.addEventListener('offline', net);
  if (isIOS && !standalone && !Store.get('sv.hideinst', false)) showBanner('inst', 'Instalare pe iPhone: Safari → Partajează → „Adaugă pe ecranul principal”.', '');

  // ---------- service worker ----------
  if (!Sync.hosted && 'serviceWorker' in navigator) window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});

  route(); net(); Sync.init();
})();
