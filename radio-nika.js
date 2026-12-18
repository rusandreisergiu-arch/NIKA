/* =========================================================
   RADIO NIKA - modul pentru aplicatia NIKA
   Folosire:
     <link rel="stylesheet" href="radio-nika.css">
     <div id="radio-nika"></div>
     <script src="radio-nika.js"></script>
     <script> RadioNika.mount(document.getElementById('radio-nika'), { supabase }); </script>
   `supabase` = clientul Supabase pe care aplicatia il are deja.
   ========================================================= */
(function () {
  const RITES = { GC: 'Greco-catolic', RC: 'Romano-catolic' };
  const $ = (sel, root) => root.querySelector(sel);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (sec) => {
    sec = Math.max(0, Math.round(sec || 0));
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0');
  };
  const parseTime = (str) => {
    const p = String(str).trim().split(':').map(Number);
    if (p.some(isNaN)) return null;
    return p.reduce((a, b) => a * 60 + b, 0);
  };
  const videoIdFrom = (url) => {
    const m = String(url).match(/(?:v=|youtu\.be\/|live\/|shorts\/|embed\/)([\w-]{11})/) || String(url).match(/^([\w-]{11})$/);
    return m ? m[1] : null;
  };
  const store = {
    get(k, d) { try { const v = localStorage.getItem('radioNika.' + k); return v === null ? d : JSON.parse(v); } catch (_) { return d; } },
    set(k, v) { try { localStorage.setItem('radioNika.' + k, JSON.stringify(v)); } catch (_) {} },
  };

  // ---- sursa Drive: predici audio din folderul public de Drive (acelasi ca in Resurse > Audio)
  const DRIVE_ROOT = () => {
    try {
      const c = window.IMPREUNA_CONFIG || {};
      const m = String(c.radioDriveFolder || (typeof RES_DRIVE !== 'undefined' && RES_DRIVE.audio) || '').match(/folders\/([\w-]+)/);
      if (m) return m[1];
    } catch (_) {}
    return '1D3bLh3sccxfJYvrj7ZuuW-o6OePp0Oxn';
  };
  const YT_ON = (window.IMPREUNA_CONFIG || {}).radioYouTube !== false; // YouTube e pornit; in config.js: radioYouTube: false il opreste
  const isDrive = (s) => !!s && String(s.video_id).startsWith('drive:');
  const driveFileId = (s) => String(s.video_id).slice(6);
  const driveUrl = (s) => `/drive-file?id=${encodeURIComponent(driveFileId(s))}${s.note ? '&pid=' + encodeURIComponent(s.note) : ''}`;
  const riteOf = (path, def) => {
    const p = path.join('/').toLowerCase();
    if (/greco|\bgc\b|bizantin/.test(p)) return 'GC';
    if (/romano|\brc\b|latin/.test(p)) return 'RC';
    return def;
  };
  const cleanName = (n) => String(n || '').replace(/\.(mp3|m4a|wav|ogg|aac|flac)$/i, '').replace(/_/g, ' ').replace(/\s{2,}/g, ' ').trim();
  async function driveList(id, pid) {
    const r = await fetch('/drive-list?id=' + encodeURIComponent(id) + (pid ? '&pid=' + encodeURIComponent(pid) : ''));
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'Nu pot citi folderul din Drive.');
    return j.items || [];
  }
  async function driveScan(rootId) {
    const files = []; const types = {}; const errs = []; let complete = true, folders = 0;
    const AUD = /\.(mp3|m4a|wav|ogg|aac|flac|opus|wma)$/i;
    async function walk(id, pid, path, depth) {
      let items;
      try { items = await driveList(id, pid); folders++; }
      catch (e) { errs.push((path[path.length - 1] || 'rădăcină') + ': ' + (e.message || e)); complete = false; if (depth === 0) throw e; return; }
      for (const it of items) {
        types[it.t] = (types[it.t] || 0) + 1;
        if (files.length >= 400) { complete = false; return; }
        if (it.t === 'd') { if (depth < 5) await walk(it.id, id, path.concat(it.n), depth + 1); }
        else if (it.t === 'a' || AUD.test(it.n || '')) files.push({ id: it.id, name: it.n, pid: id, path });
      }
    }
    await walk(rootId, null, [], 0);
    return { files, complete, diag: `${folders} foldere citite; tipuri: ${JSON.stringify(types)}${errs.length ? '; erori: ' + errs.slice(0, 3).join(' | ') : ''}` };
  }
  function audioDuration(url) {
    return new Promise((resolve) => {
      const a = new Audio(); a.preload = 'metadata'; let done = false;
      const fin = (v) => { if (done) return; done = true; a.removeAttribute('src'); a.load(); resolve(v); };
      a.onloadedmetadata = () => fin(isFinite(a.duration) ? a.duration : 0);
      a.onerror = () => fin(0);
      setTimeout(() => fin(0), 60000);
      a.src = url;
    });
  }

  let ytReady = null;
  function loadYT() {
    if (ytReady) return ytReady;
    ytReady = new Promise((resolve) => {
      if (window.YT && window.YT.Player) return resolve(window.YT);
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => { prev && prev(); resolve(window.YT); };
      const s = document.createElement('script');
      s.src = 'https://www.youtube.com/iframe_api';
      document.head.appendChild(s);
    });
    return ytReady;
  }

  function mount(root, { supabase }) {
    const st = {
      all: [], station: [], filter: store.get('filter', 'ALL'), listening: false, current: null,
      playing: false, player: null, isAdmin: false, review: null, tab: 'radio',
    };

    root.classList.add('rn');
    root.innerHTML = `
      <header class="rn-head">
        <div class="rn-logo"><span class="rn-dot"></span> <b>Predici</b></div>
        <div class="rn-sub">Predici greco-catolice și romano-catolice</div>
      </header>
      <nav class="rn-tabs" hidden>
        <button data-tab="radio" class="on">Predici</button>
        <button data-tab="review">De verificat <span class="rn-count"></span></button>
        <button data-tab="channels">Canale</button>
      </nav>
      <section class="rn-now">
        <div class="rn-video"><div class="rn-yt"></div></div>
        <div class="rn-meta">
          <span class="rn-onair">● LIVE</span> <span class="rn-badge"></span>
          <h2 class="rn-title">Se încarcă…</h2>
          <div class="rn-speaker"></div>
          <div class="rn-bar"><div class="rn-fill"></div></div>
          <div class="rn-times"><span class="rn-cur">0:00</span><span class="rn-len">0:00</span></div>
          <div class="rn-ctrl">
            <button class="rn-play rn-big" title="Ascultă live" aria-label="Ascultă live">▶</button>
            <span class="rn-hint">Apasă ca să intri în emisie</span>
            <a class="rn-yt-link" target="_blank" rel="noopener" title="Deschide pe YouTube" aria-label="Deschide pe YouTube">↗</a>
          </div>
        </div>
      </section>
      <section class="rn-review" hidden></section>
      <div class="rn-pane" data-pane="radio">
        <div class="rn-filters">
          <button data-f="ALL">Toate</button><button data-f="GC">Greco-catolic</button><button data-f="RC">Romano-catolic</button>
        </div>
        <h3 class="rn-h3">Program</h3>
        <ol class="rn-list"></ol>
      </div>
      <div class="rn-pane" data-pane="review" hidden>
        <form class="rn-add">
          <input name="url" placeholder="Link YouTube (Liturghie sau predică)" required>
          <select name="rite"><option value="GC">GC</option><option value="RC">RC</option></select>
          <button>Adaugă</button>
        </form>
        <button class="rn-dsync rn-wide">Sincronizează predicile din Drive</button>
        <label class="rn-drl">Rit pentru fișierele fără rit în numele folderului <select class="rn-drite"><option value="GC">Greco-catolic</option><option value="RC">Romano-catolic</option></select></label>
        <label class="rn-drl">Durată maximă a unui fișier (minute; 600 = practic fără limită) <input class="rn-dmax" type="number" min="5" max="600" value="600" style="width:70px"></label>
        <button class="rn-sync rn-wide">Caută acum videoclipuri noi și predici</button>
        <ol class="rn-rlist"></ol>
      </div>
      <div class="rn-pane" data-pane="channels" hidden>
        <form class="rn-addch">
          <input name="name" placeholder="Nume (ex. Parohia Sf. Vasile)" required>
          <input name="url" placeholder="Link canal YouTube (ex. youtube.com/@parohia)" required>
          <select name="rite"><option value="GC">GC</option><option value="RC">RC</option></select>
          <button>Adaugă canal</button>
        </form>
        <ol class="rn-clist"></ol>
      </div>
      <p class="rn-msg" role="status"></p>
      <footer class="rn-ticker">
        <div class="rn-tk-now"><span class="rn-tk-lbl">Acum</span><span class="rn-tk-txt">–</span></div>
        <div class="rn-tk-next"><span class="rn-tk-lbl">Urmează</span><span class="rn-tk-txt">–</span></div>
      </footer>`;

    const msg = (t) => { $('.rn-msg', root).textContent = t || ''; };

    // =========================================================
    // EMISIE CONTINUA: toti ascultatorii aud acelasi lucru in acelasi moment.
    // Programul se calculeaza din ceas: (acum - EPOCA) modulo durata totala.
    // La fiecare tura completa ordinea se amesteca altfel (dar la fel pentru toti).
    // =========================================================
    const EPOCH = Date.UTC(2026, 0, 1) / 1000;
    const STATION_SEED = { ALL: 11, GC: 23, RC: 37 };
    const len = (s) => s.end_sec - s.start_sec;
    function rng(seed) { // mulberry32
      return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    }
    function orderFor(cycle) {
      const r = rng(cycle * 1000 + STATION_SEED[st.filter]);
      const a = st.station.slice();
      for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
      return a;
    }
    /** ce se difuzeaza acum + urmatoarele n */
    function schedule(n = 12, nowSec = Date.now() / 1000) {
      if (!st.station.length) return [];
      const total = st.station.reduce((a, s) => a + len(s), 0);
      const el = nowSec - EPOCH;
      let cycle = Math.floor(el / total), off = el - cycle * total;
      let order = orderFor(cycle), i = 0;
      while (off >= len(order[i])) { off -= len(order[i]); i++; }
      const out = []; let t = nowSec - off;
      while (out.length < n) {
        const s = order[i];
        out.push({ s, at: t, offset: out.length ? 0 : off });
        t += len(s); i++;
        if (i >= order.length) { cycle++; order = orderFor(cycle); i = 0; }
      }
      return out;
    }

    async function loadSermons() {
      const { data, error } = await supabase.from('radio_sermons')
        .select('id,video_id,rite,title,speaker,published_at,start_sec,end_sec,duration_sec,status,note')
        .in('status', ['auto', 'confirmed']).order('id', { ascending: true }).limit(1000);
      if (error) { msg('Nu pot încărca predicile: ' + error.message); return; }
      st.all = (data || []).filter((s) => (YT_ON || isDrive(s)) && s.start_sec != null && s.end_sec != null && s.end_sec - s.start_sec >= 60);
      buildStation();
    }
    function buildStation() {
      st.station = st.all.filter((s) => st.filter === 'ALL' || s.rite === st.filter);
      root.querySelectorAll('.rn-filters button').forEach((b) => b.classList.toggle('on', b.dataset.f === st.filter));
      if (!st.station.length) {
        $('.rn-title', root).textContent = 'Nicio predică încă';
        $('.rn-speaker', root).textContent = st.isAdmin ? 'Apasă „Sincronizează predicile din Drive” în „De verificat”.' : 'Revino curând.';
        $('.rn-list', root).innerHTML = '';
        return;
      }
      refresh(true);
    }
    const clock = (sec) => new Date(sec * 1000).toLocaleTimeString((window.NikaI18n ? NikaI18n.loc() : 'ro-RO'), { hour: '2-digit', minute: '2-digit' });
    const label = (s) => `${s.title || 'Predică'}${s.speaker ? ' — ' + s.speaker : ''}`;

    /** actualizeaza afisajul (titlu, program, banda de jos) */
    function refresh(force) {
      if (st.review) return;
      const sch = schedule(12);
      if (!sch.length) return;
      const shown = st.listening && st.current ? st.current : sch[0].s;
      if (force || !st.shownId || st.shownId !== shown.id) { showMeta(shown); st.shownId = shown.id; }
      const nextItem = st.listening && st.current ? sch.find((x) => x.s.id !== st.current.id && x.at > Date.now() / 1000 - 1) : sch[1];
      $('.rn-tk-now .rn-tk-txt', root).textContent = label(shown);
      $('.rn-tk-next .rn-tk-txt', root).textContent = nextItem ? `la ${clock(nextItem.at)} · ${label(nextItem.s)}` : '–';
      const key = sch.map((x) => x.s.id).join(',') + st.filter;
      if (force || key !== st.listKey) {
        st.listKey = key;
        $('.rn-list', root).innerHTML = sch.map((x, i) => `
          <li class="${i === 0 ? 'on' : ''}">
            <span class="rn-li-time">${i === 0 ? 'ACUM' : clock(x.at)}</span>
            <span class="rn-li-badge ${x.s.rite}">${x.s.rite}</span>
            <span class="rn-li-main"><b>${esc(x.s.title)}</b><small>${esc(x.s.speaker || '')}</small></span>
            <span class="rn-li-len">${fmt(len(x.s))}</span>
          </li>`).join('');
      }
    }
    function showMeta(s) {
      $('.rn-badge', root).textContent = RITES[s.rite] || '';
      $('.rn-badge', root).className = 'rn-badge ' + (s.rite || '');
      $('.rn-title', root).textContent = s.title || 'Predică';
      $('.rn-speaker', root).textContent = s.speaker || '';
      $('.rn-yt-link', root).href = isDrive(s) ? `https://drive.google.com/file/d/${encodeURIComponent(driveFileId(s))}/view` : `https://www.youtube.com/watch?v=${s.video_id}&t=${s.start_sec || 0}s`;
      $('.rn-yt-link', root).title = isDrive(s) ? 'Deschide în Drive' : 'Deschide pe YouTube';
      $('.rn-len', root).textContent = fmt((s.end_sec ?? s.duration_sec ?? 0) - (s.start_sec || 0));
    }

    // ---------- player
    function ensurePlayer() {
      if (!st.playerP) st.playerP = loadYT().then(createPlayer);
      return st.playerP;
    }
    function createPlayer(YT) {
      return new Promise((resolve) => {
        st.player = new YT.Player($('.rn-yt', root), {
          width: '100%', height: '100%',
          playerVars: { playsinline: 1, rel: 0, modestbranding: 1, controls: 0, disablekb: 1 },
          events: {
            onReady: () => resolve(st.player),
            onStateChange: (e) => {
              st.playing = e.data === YT.PlayerState.PLAYING;
              updateButton();
              if ('mediaSession' in navigator) navigator.mediaSession.playbackState = st.playing ? 'playing' : 'paused';
              if (e.data === YT.PlayerState.ENDED && st.listening && !st.review) goLive();
            },
            onError: () => {
              if (st.review || !st.listening) return;
              msg('Predica aceasta nu e disponibilă pe YouTube; trec la următoarea.');
              const sch = schedule(3);
              const nxt = sch.find((x) => x.s.id !== (st.current && st.current.id));
              if (nxt) playItem(nxt.s, 0);
            },
          },
        });
      });
    }
    function updateButton() {
      const on = st.listening && st.playing;
      $('.rn-play', root).textContent = on ? '■' : '▶';
      $('.rn-play', root).title = on ? 'Oprește' : 'Ascultă live';
      $('.rn-hint', root).textContent = on ? 'Asculți în direct' : st.listening ? 'Se conectează…' : 'Apasă ca să intri în emisie';
      root.classList.toggle('rn-live', on);
    }
    function setPS(v) { if ('mediaSession' in navigator) navigator.mediaSession.playbackState = v; }
    function ensureAudio() {
      if (st.audio) return st.audio;
      const a = new Audio(); a.preload = 'auto'; a.setAttribute('playsinline', '');
      a.addEventListener('playing', () => { if (!st.driveActive) return; st.playing = true; updateButton(); setPS('playing'); });
      a.addEventListener('pause', () => { if (!st.driveActive) return; st.playing = false; updateButton(); setPS('paused'); });
      a.addEventListener('ended', () => { if (st.driveActive && st.listening && !st.review) goLive(); });
      a.addEventListener('error', () => {
        if (!st.driveActive || !st.listening) return;
        msg('Fișierul audio nu se poate reda; trec la următorul.');
        const sch = schedule(3);
        const nxt = sch.find((x) => x.s.id !== (st.current && st.current.id));
        if (nxt) playItem(nxt.s, 0);
      });
      st.audio = a; return a;
    }
    async function playItem(s, offset) {
      st.current = s;
      if (isDrive(s)) {
        if (st.player && st.player.stopVideo) { try { st.player.stopVideo(); } catch (_) {} }
        const a = ensureAudio(); st.driveActive = true;
        const target = s.start_sec + offset;
        a.src = driveUrl(s);
        if (target > 1) a.addEventListener('loadedmetadata', () => { try { a.currentTime = target; } catch (_) {} }, { once: true });
        refresh(true); setMediaSession(s);
        try { await a.play(); } catch (e) { if (e && e.name !== 'AbortError') msg('Apasă ▶ ca să pornești sunetul.'); }
        return;
      }
      st.driveActive = false;
      if (st.audio) st.audio.pause();
      const p = await ensurePlayer();
      p.loadVideoById({ videoId: s.video_id, startSeconds: Math.floor(s.start_sec + offset), endSeconds: s.end_sec });
      refresh(true);
      setMediaSession(s);
    }
    /** sari in emisie exact unde e acum */
    function goLive() {
      const sch = schedule(2);
      if (!sch.length) { msg('Nu sunt încă predici aici.'); return; }
      msg('');
      playItem(sch[0].s, sch[0].offset);
    }
    function setMediaSession(s) {
      if (!('mediaSession' in navigator)) return;
      navigator.mediaSession.metadata = new MediaMetadata({
        title: s.title || 'Predică', artist: s.speaker || 'Predici', album: 'Predici',
        artwork: isDrive(s) ? [] : [{ src: `https://i.ytimg.com/vi/${s.video_id}/hqdefault.jpg`, sizes: '480x360', type: 'image/jpeg' }],
      });
      navigator.mediaSession.setActionHandler('play', () => { st.listening = true; goLive(); });
      navigator.mediaSession.setActionHandler('pause', stop);
    }
    function stop() {
      st.listening = false; st.current = null;
      if (st.audio) { st.audio.pause(); st.driveActive = false; st.playing = false; }
      st.player && st.player.stopVideo && st.player.stopVideo();
      updateButton(); refresh(true);
    }
    async function togglePlay() {
      if (st.review) { const p = await ensurePlayer(); st.playing ? p.pauseVideo() : p.playVideo(); return; }
      if (st.listening) return stop();
      st.listening = true; updateButton();
      goLive();
    }

    // la fiecare jumatate de secunda: progres, banda de jos, trecere la urmatoarea
    setInterval(() => {
      const p = st.player;
      if (st.review) {
        if (!p || !p.getCurrentTime) return;
        const t = p.getCurrentTime(), d = p.getDuration() || 1;
        $('.rn-fill', root).style.width = Math.min(100, (t / d) * 100) + '%';
        $('.rn-cur', root).textContent = fmt(t); $('.rn-len', root).textContent = fmt(d);
        const c = $('.rn-rv-now', root); if (c) c.textContent = fmt(t);
        return;
      }
      if (!st.station || !st.station.length) return;
      let s, pos;
      if (st.listening && st.current && isDrive(st.current) && st.audio) {
        s = st.current; pos = st.audio.currentTime - s.start_sec;
        if (st.playing && st.audio.currentTime >= s.end_sec + 1) goLive();
      } else if (st.listening && st.current && p && p.getCurrentTime) {
        s = st.current; pos = p.getCurrentTime() - s.start_sec;
        if (st.playing && p.getCurrentTime() >= s.end_sec + 1) goLive();
      } else {
        const now = schedule(1)[0]; s = now.s; pos = now.offset; // emisia merge si cand nu asculti
      }
      $('.rn-fill', root).style.width = Math.min(100, Math.max(0, (pos / len(s)) * 100)) + '%';
      $('.rn-cur', root).textContent = fmt(pos);
      refresh(false);
    }, 500);
    setInterval(() => { if (!st.review) loadSermons(); }, 10 * 60 * 1000); // predici noi la 10 min

    // ---------- evenimente radio
    $('.rn-play', root).onclick = togglePlay;
    root.querySelectorAll('.rn-filters button').forEach((b) => b.onclick = () => {
      st.filter = b.dataset.f; store.set('filter', st.filter); buildStation();
      if (st.listening) goLive();
    });

    // ---------- administrare
    root.querySelectorAll('.rn-tabs button').forEach((b) => b.onclick = () => {
      st.tab = b.dataset.tab;
      root.querySelectorAll('.rn-tabs button').forEach((x) => x.classList.toggle('on', x === b));
      root.querySelectorAll('.rn-pane').forEach((p) => p.hidden = p.dataset.pane !== st.tab);
      if (st.tab === 'review') loadReview();
      if (st.tab === 'channels') loadChannels();
    });

    async function loadReview() {
      const { data } = await supabase.from('radio_sermons').select('*')
        .in('status', ['needs_review', 'pending', 'auto']).order('published_at', { ascending: false }).limit(100);
      const rows = (data || []).filter((r) => YT_ON || isDrive(r));
      const label = { needs_review: 'de verificat', pending: 'în așteptare', auto: 'găsită automat' };
      $('.rn-count', root).textContent = rows.filter((r) => r.status === 'needs_review').length || '';
      $('.rn-rlist', root).innerHTML = rows.map((r) => `
        <li data-id="${r.id}">
          <span class="rn-li-badge ${r.rite}">${r.rite || '?'}</span>
          <span class="rn-li-main"><b>${esc(r.title || r.video_id)}</b>
            <small>${label[r.status]}${r.start_sec != null ? ' · ' + fmt(r.start_sec) + '–' + (r.end_sec != null ? fmt(r.end_sec) : '?') : ''} · ${esc(r.note || '')}</small></span>
          <button class="rn-open">Verifică</button>
        </li>`).join('') || '<li class="rn-empty">Nimic de verificat.</li>';
      $('.rn-rlist', root).onclick = (e) => {
        const li = e.target.closest('li[data-id]'); if (!li) return;
        openReview(rows.find((r) => r.id === +li.dataset.id));
      };
    }

    async function openReview(r) {
      st.listening = false; st.current = null; updateButton();
      st.review = { ...r };
      showMeta({ ...r, start_sec: 0, end_sec: r.duration_sec });
      const box = $('.rn-review', root);
      box.hidden = false;
      box.innerHTML = `
        <div class="rn-rv-row"><b>Acum:</b> <span class="rn-rv-now">0:00</span>
          <button data-seek="-30">−30s</button><button data-seek="-5">−5s</button><button data-seek="5">+5s</button><button data-seek="30">+30s</button></div>
        <div class="rn-rv-row">
          <label>Început <input class="rn-rv-start" value="${r.start_sec != null ? fmt(r.start_sec) : ''}" placeholder="mm:ss"></label>
          <button class="rn-rv-setstart">= acum</button><button class="rn-rv-gostart">▶ de aici</button></div>
        <div class="rn-rv-row">
          <label>Sfârșit <input class="rn-rv-end" value="${r.end_sec != null ? fmt(r.end_sec) : ''}" placeholder="mm:ss"></label>
          <button class="rn-rv-setend">= acum</button><button class="rn-rv-goend">▶ ultimele 10s</button></div>
        <div class="rn-rv-row">
          <label>Titlu <input class="rn-rv-title" value="${esc(r.title || '')}"></label></div>
        <div class="rn-rv-row">
          <select class="rn-rv-rite"><option value="GC" ${r.rite === 'GC' ? 'selected' : ''}>Greco-catolic</option><option value="RC" ${r.rite === 'RC' ? 'selected' : ''}>Romano-catolic</option></select>
          <button class="rn-rv-save rn-primary">Salvează în radio</button>
          <button class="rn-rv-reject">Nu e predică</button>
          <button class="rn-rv-close">Închide</button></div>`;
      const p = await ensurePlayer();
      p.loadVideoById({ videoId: r.video_id, startSeconds: r.start_sec || 0 });
      const now = () => p.getCurrentTime();
      box.onclick = async (e) => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.seek) p.seekTo(Math.max(0, now() + +b.dataset.seek), true);
        if (b.classList.contains('rn-rv-setstart')) $('.rn-rv-start', box).value = fmt(now());
        if (b.classList.contains('rn-rv-setend')) $('.rn-rv-end', box).value = fmt(now());
        if (b.classList.contains('rn-rv-gostart')) { p.seekTo(parseTime($('.rn-rv-start', box).value) || 0, true); p.playVideo(); }
        if (b.classList.contains('rn-rv-goend')) { p.seekTo(Math.max(0, (parseTime($('.rn-rv-end', box).value) || 0) - 10), true); p.playVideo(); }
        if (b.classList.contains('rn-rv-close')) { st.review = null; box.hidden = true; p.stopVideo(); refresh(true); }
        if (b.classList.contains('rn-rv-reject')) {
          await supabase.from('radio_sermons').update({ status: 'rejected', updated_at: new Date().toISOString() }).eq('id', r.id);
          st.review = null; box.hidden = true; p.stopVideo(); refresh(true); loadReview(); msg('Marcat: nu e predică.');
        }
        if (b.classList.contains('rn-rv-save')) {
          const a = parseTime($('.rn-rv-start', box).value), z = parseTime($('.rn-rv-end', box).value);
          if (a == null || z == null || z <= a) { msg('Pune început și sfârșit corecte (mm:ss).'); return; }
          const { error } = await supabase.from('radio_sermons').update({
            start_sec: a, end_sec: z, status: 'confirmed', method: r.method === 'manual' || r.start_sec !== a || r.end_sec !== z ? 'manual' : r.method,
            title: $('.rn-rv-title', box).value.trim() || r.title, rite: $('.rn-rv-rite', box).value, updated_at: new Date().toISOString(),
          }).eq('id', r.id);
          if (error) { msg('Eroare: ' + error.message); return; }
          st.review = null; box.hidden = true; p.stopVideo(); refresh(true); msg('Predica a intrat în radio.');
          loadReview(); loadSermons();
        }
      };
      box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    $('.rn-add', root).onsubmit = async (e) => {
      e.preventDefault();
      const f = e.target; const id = videoIdFrom(f.url.value);
      if (!id) { msg('Link YouTube invalid.'); return; }
      const { error } = await supabase.from('radio_sermons').upsert({ video_id: id, rite: f.rite.value, status: 'pending', attempts: 0 }, { onConflict: 'video_id' });
      if (error) { msg('Eroare: ' + error.message); return; }
      f.reset(); msg('Adăugat. Caut predica…'); await runSync();
    };
    async function runSync() {
      msg('Caut videoclipuri noi și predici… (poate dura 1–2 minute)');
      const { data, error } = await supabase.functions.invoke('radio-sync', { body: {} });
      msg(error ? 'Eroare la căutare: ' + error.message : 'Gata. ' + ((data && data.log) || []).slice(-3).join(' | '));
      loadReview(); loadSermons();
    }
    $('.rn-sync', root).onclick = runSync;

    // ---------- sincronizare Drive (doar administrator): citeste folderul, masoara durata, scrie in radio_sermons
    let dsyncing = false;
    async function driveSync() {
      if (dsyncing) return; dsyncing = true;
      try {
        const def = $('.rn-drite', root).value;
        const maxMin = Math.max(5, +$('.rn-dmax', root).value || 600); store.set('dmax2', maxMin);
        msg('Citesc folderul din Drive…');
        const { files, complete, diag } = await driveScan(DRIVE_ROOT());
        const { data: have } = await supabase.from('radio_sermons').select('video_id,status,duration_sec').like('video_id', 'drive:%');
        const known = new Map((have || []).map((r) => [r.video_id, r]));
        const todo = files.filter((f) => !known.has('drive:' + f.id));
        let added = 0, skipped = 0, tooLong = 0, k = 0;
        for (const f of todo) {
          msg(`Predici noi din Drive: ${++k}/${todo.length}…`);
          const dur = Math.floor(await audioDuration(`/drive-file?id=${encodeURIComponent(f.id)}&pid=${encodeURIComponent(f.pid)}`));
          if (dur < 60) { skipped++; continue; }
          if (dur > maxMin * 60) { tooLong++; continue; }
          const last = f.path[f.path.length - 1];
          const speaker = last && riteOf([last], null) === null ? last : null;
          const { error } = await supabase.from('radio_sermons').upsert({
            video_id: 'drive:' + f.id, rite: riteOf(f.path, def), title: cleanName(f.name), speaker, status: 'confirmed', method: 'manual',
            start_sec: 0, end_sec: dur, duration_sec: dur, note: f.pid, attempts: 0, updated_at: new Date().toISOString(),
          }, { onConflict: 'video_id' });
          if (error) { msg('Eroare la salvare: ' + error.message); return; }
          added++;
        }
        for (const r of known.values()) { // cele deja adaugate, dar mai lungi decat limita, ies din radio
          if (r.status !== 'rejected' && r.duration_sec > maxMin * 60) {
            await supabase.from('radio_sermons').update({ status: 'rejected', updated_at: new Date().toISOString() }).eq('video_id', r.video_id);
            tooLong++; known.delete(r.video_id);
          }
        }
        let removed = 0;
        if (complete) {
          const alive = new Set(files.map((f) => 'drive:' + f.id));
          for (const r of known.values()) {
            if (r.status !== 'rejected' && !alive.has(r.video_id)) {
              await supabase.from('radio_sermons').update({ status: 'rejected', updated_at: new Date().toISOString() }).eq('video_id', r.video_id);
              removed++;
            }
          }
        }
        msg(`Drive (${diag}): ${files.length} fișiere audio găsite, ${added} adăugate${skipped ? ', ' + skipped + ' sărite (sub 1 minut sau fără durată)' : ''}${tooLong ? ', ' + tooLong + ' sărite (mai lungi de ' + maxMin + ' min)' : ''}${removed ? ', ' + removed + ' scoase (șterse din Drive)' : ''}.`);
        loadSermons(); loadReview();
      } catch (e) { msg('Drive: ' + (e.message || e)); }
      finally { dsyncing = false; }
    }
    $('.rn-dmax', root).value = store.get('dmax2', 600);
    $('.rn-dsync', root).onclick = driveSync;

    async function loadChannels() {
      const { data } = await supabase.from('radio_channels').select('*').order('name');
      $('.rn-clist', root).innerHTML = (data || []).map((c) => `
        <li data-id="${c.id}">
          <span class="rn-li-badge ${c.rite}">${c.rite}</span>
          <span class="rn-li-main"><b>${esc(c.name)}</b><small>${esc(c.channel_url || c.channel_id || '')}${c.channel_id ? '' : ' · ID încă negăsit'}</small></span>
          <button class="rn-toggle">${c.active ? 'Activ' : 'Oprit'}</button>
        </li>`).join('') || '<li class="rn-empty">Niciun canal. Adaugă primul canal mai sus.</li>';
      $('.rn-clist', root).onclick = async (e) => {
        const li = e.target.closest('li[data-id]'); if (!li || !e.target.classList.contains('rn-toggle')) return;
        const c = data.find((x) => x.id === +li.dataset.id);
        await supabase.from('radio_channels').update({ active: !c.active }).eq('id', c.id);
        loadChannels();
      };
    }
    $('.rn-addch', root).onsubmit = async (e) => {
      e.preventDefault(); const f = e.target;
      const { error } = await supabase.from('radio_channels').insert({ name: f.name.value.trim(), channel_url: f.url.value.trim(), rite: f.rite.value });
      if (error) { msg('Eroare: ' + error.message); return; }
      f.reset(); loadChannels(); msg('Canal adăugat. Apasă „Caută acum” în „De verificat”.');
    };

    // ---------- pornire
    (async () => {
      await loadSermons();
      try {
        const { data } = await supabase.rpc('is_radio_admin');
        st.isAdmin = !!data;
      } catch (_) {}
      if (st.isAdmin) {
        $('.rn-tabs', root).hidden = false; loadReview(); driveSync();
        // cautare automata de predici noi pe YouTube cand administratorul deschide radioul (cel mult o data la 3 ore)
        if (Date.now() - store.get('lastSync', 0) > 3 * 3600 * 1000) { store.set('lastSync', Date.now()); setTimeout(() => runSync(), 4000); }
      }
    })();

    return { reload: loadSermons };
  }

  window.RadioNika = { mount };
})();
