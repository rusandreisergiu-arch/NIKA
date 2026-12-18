(function () {
  'use strict';
  // Magazie locală sigură (localStorage cu rezervă în memorie). Cheile salvate în backup au prefixul sv.k. / sv.p. sau sunt în BACKUP_KEYS.
  var mem = {};
  var BACKUP_KEYS = ['sv.name', 'sv.favs', 'sv.plan', 'sv.night', 'sv.size'];
  var listeners = [];
  function raw(k) { try { var v = localStorage.getItem(k); return v === null ? (k in mem ? mem[k] : null) : v; } catch (e) { return k in mem ? mem[k] : null; } }
  function isBackupKey(k) { return BACKUP_KEYS.indexOf(k) >= 0 || /^sv\.(k|p)\./.test(k); }
  var Store = {
    get: function (k, d) { var v = raw(k); if (v === null) return d; try { return JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v, quiet) {
      var s = JSON.stringify(v);
      try { localStorage.setItem(k, s); } catch (e) { mem[k] = s; }
      if (!quiet && isBackupKey(k)) { Store.touch(); listeners.forEach(function (f) { try { f(k); } catch (e) {} }); }
    },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) {} delete mem[k]; },
    touch: function () { try { localStorage.setItem('sv.dirty', String(Date.now())); } catch (e) { mem['sv.dirty'] = String(Date.now()); } },
    dirty: function () { return Store.get('sv.dirty', 0) > Store.get('sv.lastBackup', 0); },
    onChange: function (f) { listeners.push(f); },
    keys: function () { var out = []; try { for (var i = 0; i < localStorage.length; i++) out.push(localStorage.key(i)); } catch (e) {} Object.keys(mem).forEach(function (k) { if (out.indexOf(k) < 0) out.push(k); }); return out; },
    snapshot: function () {
      var data = {}; Store.keys().filter(isBackupKey).forEach(function (k) { data[k] = Store.get(k, null); });
      return { app: 'cartea-kiturilor', v: 1, ts: Date.now(), data: data };
    },
    hasData: function () { return Store.keys().some(function (k) { return /^sv\.(k|p)\./.test(k) || k === 'sv.plan' || k === 'sv.favs'; }); },
    restore: function (snap) {
      if (!snap || snap.app !== 'cartea-kiturilor' || !snap.data || typeof snap.data !== 'object') throw new Error('Fișier de backup necunoscut.');
      Store.keys().filter(isBackupKey).forEach(function (k) { Store.del(k); });
      Object.keys(snap.data).forEach(function (k) { if (isBackupKey(k)) Store.set(k, snap.data[k], true); });
      Store.set('sv.lastBackup', Date.now(), true);
    }
  };
  window.Store = Store;
})();
