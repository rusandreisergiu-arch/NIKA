(function () {
  'use strict';
  var CFG = window.APP_CONFIG || {};
  var Store = window.Store;
  var handlers = {};
  function emit(ev, a) { (handlers[ev] || []).forEach(function (f) { try { f(a); } catch (e) { console.error(e); } }); }

  var S = {
    configured: !!(CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY && window.supabase && window.supabase.createClient),
    client: null, user: null, role: 'member', posts: Store.get('sv.cache.posts', []), shelters: Store.get('sv.cache.shelters', []),
    feedLoaded: false, feedError: '', flushing: false, backing: false, backupError: '',
    on: function (ev, f) { (handlers[ev] = handlers[ev] || []).push(f); },
    online: function () { return navigator.onLine !== false; }
  };

  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    var b = new Uint8Array(16); crypto.getRandomValues(b); b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    var h = Array.prototype.map.call(b, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
    return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
  }
  function isNetErr(e) { var m = String((e && (e.message || e)) || '').toLowerCase(); return !S.online() || /fetch|network|failed to|load failed|timeout|offline/.test(m) || (e && e.status === 0); }
  function errText(e) { return (e && e.message) ? e.message : 'Eroare necunoscută.'; }

  // ---------- init ----------
  // Mod integrat: dacă aplicația-gazdă (ex. NIKA) definește window.KITURI_HOST = { client, getDisplayName },
  // modulul folosește clientul și contul ei. Nu creează client propriu și nu afișează autentificare proprie.
  var HOST = window.KITURI_HOST || null;
  S.hosted = !!(HOST && HOST.client);
  if (S.hosted) S.configured = true;
  // Login în altă aplicație (ex. NIKA): fie client partajat (KITURI_HOST), fie același domeniu + EXTERNAL_LOGIN_URL.
  S.external = S.hosted || !!CFG.EXTERNAL_LOGIN_URL;
  S.profileName = '';
  S.name = function () { var n = ''; try { n = (HOST && HOST.getDisplayName && HOST.getDisplayName()) || S.profileName || ''; } catch (e) {} return String(n || Store.get('sv.name', '')).slice(0, 40); };
  S.init = function () {
    if (!S.configured) { emit('status'); return; }
    S.client = S.hosted ? HOST.client : window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } });
    S.client.auth.getSession().then(function (r) { setUser(r && r.data && r.data.session ? r.data.session.user : null); });
    S.client.auth.onAuthStateChange(function (_ev, session) { setUser(session ? session.user : null); });
    window.addEventListener('online', function () { S.loadFeed(); S.flush(); S.autoBackup(true); emit('status'); });
    window.addEventListener('offline', function () { emit('status'); });
    Store.onChange(function () { S.autoBackup(false); });
    S.loadFeed(); subscribeRealtime();
  };

  function setUser(u) {
    var changed = (S.user && S.user.id) !== (u && u.id);
    S.user = u;
    if (!u) { S.role = 'member'; S.profileName = ''; emit('auth'); return; }
    if (changed) {
      emit('auth');
      if (S.online() && CFG.PROFILE_TABLE) {
        var cols = CFG.PROFILE_NAME_COL || 'name';
        S.client.from(CFG.PROFILE_TABLE).select(cols).eq('id', u.id).maybeSingle().then(function (r) { if (r.data && r.data[cols]) { S.profileName = r.data[cols]; emit('auth'); } }, function () {});
      }
      if (S.online()) {
        S.client.from('sv_profiles').select('role').eq('id', u.id).maybeSingle().then(function (r) { if (r.data && r.data.role) { S.role = r.data.role; emit('auth'); } });
        S.flush(); S.autoBackup(true);
      }
    }
  }

  // ---------- auth (cod OTP pe email, merge și în aplicația instalată) ----------
  S.sendCode = function (email) { return S.client.auth.signInWithOtp({ email: email, options: { shouldCreateUser: true } }).then(function (r) { if (r.error) throw r.error; }); };
  S.verifyCode = function (email, code) { return S.client.auth.verifyOtp({ email: email, token: code, type: 'email' }).then(function (r) { if (r.error) throw r.error; }); };
  S.signOut = function () { return S.client.auth.signOut().then(function () { setUser(null); }); };

  // ---------- feed ----------
  function cacheFeed() {
    try { Store.set('sv.cache.posts', S.posts.slice(0, 200), true); Store.set('sv.cache.shelters', S.shelters.slice(0, 100), true); } catch (e) {}
  }
  S.loadFeed = function () {
    if (!S.client || !S.online()) { emit('data'); return Promise.resolve(); }
    return Promise.all([
      S.client.from('sv_posts').select('id,author_id,author_name,category,body,parent_id,created_at').order('created_at', { ascending: false }).limit(300),
      S.client.from('sv_shelters').select('id,author_id,author_name,name,kind,address,note,created_at').order('created_at', { ascending: false }).limit(150)
    ]).then(function (r) {
      if (r[0].error || r[1].error) { S.feedError = errText(r[0].error || r[1].error); }
      else { S.posts = r[0].data || []; S.shelters = r[1].data || []; S.feedError = ''; S.feedLoaded = true; cacheFeed(); }
      emit('data');
    }, function (e) { S.feedError = errText(e); emit('data'); });
  };
  function subscribeRealtime() {
    try {
      S.client.channel('sv-feed')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'sv_posts' }, function (p) { applyChange('posts', p); })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'sv_shelters' }, function (p) { applyChange('shelters', p); })
        .subscribe();
    } catch (e) {}
  }
  function applyChange(list, p) {
    var arr = S[list];
    if (p.eventType === 'INSERT' && p.new) { if (!arr.some(function (x) { return x.id === p.new.id; })) arr.unshift(p.new); }
    else if (p.eventType === 'DELETE' && p.old) { S[list] = arr.filter(function (x) { return x.id !== p.old.id; }); }
    cacheFeed(); emit('data');
  }

  // ---------- outbox (scrii offline, se trimite când revine internetul) ----------
  function outbox() { return Store.get('sv.outbox', []); }
  function saveOutbox(o) { Store.set('sv.outbox', o, true); emit('outbox'); }
  S.pending = function () { return outbox(); };
  S.submit = function (kind, row) {
    row.id = uuid(); row.created_at = new Date().toISOString();
    var o = outbox(); o.push({ kind: kind, row: row, tries: 0 }); saveOutbox(o);
    emit('data'); return S.flush();
  };
  var DELAY = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  S.flush = function () {
    if (S.flushing || !S.client || !S.user || !S.online()) return Promise.resolve();
    S.flushing = true;
    function step() {
      var o = outbox(); if (!o.length) return Promise.resolve();
      var it = o[0], table = it.kind === 'post' ? 'sv_posts' : 'sv_shelters';
      var payload = {}; Object.keys(it.row).forEach(function (k) { if (k !== 'created_at') payload[k] = it.row[k]; });
      return S.client.from(table).upsert(payload, { onConflict: 'id', ignoreDuplicates: true }).then(function (r) {
        if (!r.error) { o.shift(); saveOutbox(o); S.loadFeed(); return step(); }
        var e = r.error;
        if (e.code === 'P0001' && it.tries < 3) { it.tries++; saveOutbox(o); return DELAY(5500).then(step); }
        if (isNetErr(e)) return null;
        if (e.code === '23514' || e.code === '22001' || e.code === '23503') { o.shift(); saveOutbox(o); S.lastError = 'Un mesaj a fost respins: ' + errText(e); emit('error'); return step(); }
        S.lastError = errText(e); emit('error'); return null;
      }, function () { return null; });
    }
    return step().then(function () { S.flushing = false; emit('data'); }, function () { S.flushing = false; });
  };
  S.removePending = function (id) { saveOutbox(outbox().filter(function (x) { return x.row.id !== id; })); emit('data'); };

  S.del = function (kind, id) {
    var table = kind === 'post' ? 'sv_posts' : 'sv_shelters';
    return S.client.from(table).delete().eq('id', id).then(function (r) { if (r.error) throw r.error; S.loadFeed(); });
  };
  S.report = function (kind, id, reason) {
    var row = { reason: (reason || '').slice(0, 300) }; row[kind === 'post' ? 'post_id' : 'shelter_id'] = id;
    return S.client.from('sv_reports').insert(row).then(function (r) { if (r.error) throw r.error; });
  };

  // ---------- backup în cloud ----------
  var bTimer = null;
  S.autoBackup = function (now) {
    if (!S.client || !S.user) return;
    clearTimeout(bTimer);
    bTimer = setTimeout(function () { if (S.online() && Store.dirty()) S.backupNow().catch(function () {}); }, now ? 1500 : 20000);
  };
  S.backupNow = function () {
    if (!S.client || !S.user) return Promise.reject(new Error('Intră în cont ca să salvezi în cloud.'));
    if (!S.online()) return Promise.reject(new Error('Fără internet. Backup-ul se face când revine conexiunea.'));
    S.backing = true; S.backupError = ''; emit('backup');
    var snap = Store.snapshot();
    return S.client.from('sv_backups').upsert({ user_id: S.user.id, data: snap, updated_at: new Date().toISOString() }, { onConflict: 'user_id' }).then(function (r) {
      S.backing = false;
      if (r.error) { S.backupError = errText(r.error); emit('backup'); throw r.error; }
      Store.set('sv.lastBackup', Date.now(), true); emit('backup');
    }, function (e) { S.backing = false; S.backupError = errText(e); emit('backup'); throw e; });
  };
  S.cloudBackupInfo = function () {
    if (!S.client || !S.user || !S.online()) return Promise.resolve(null);
    return S.client.from('sv_backups').select('updated_at').eq('user_id', S.user.id).maybeSingle().then(function (r) { return r.data || null; });
  };
  S.restoreCloud = function () {
    if (!S.client || !S.user) return Promise.reject(new Error('Intră în cont.'));
    if (!S.online()) return Promise.reject(new Error('Fără internet.'));
    return S.client.from('sv_backups').select('data').eq('user_id', S.user.id).maybeSingle().then(function (r) {
      if (r.error) throw r.error;
      if (!r.data) throw new Error('Nu există backup în cloud pentru contul acesta.');
      Store.restore(r.data.data);
    });
  };

  window.Sync = S;
})();
