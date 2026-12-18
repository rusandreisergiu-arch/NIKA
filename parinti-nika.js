/* =========================================================
   BIBLIOTECA TRADUSĂ NIKA – Resurse > Cărți (și Cateheze).
   1) Catena Aurea (Sf. Toma d'Aquino): comentariile Sfinților Părinți la cele patru Evanghelii (tabelul catena_aurea).
   2) Cărți din setul public woydri/catena (Hugging Face), domeniu public: Catehismul Roman, Summa Theologica (tabelele carti,
      carti_sectiuni, carti_segmente). Fiecare carte e împărțită în fragmente scurte care se traduc pe rând (M2M100, model deschis),
      deci se citește în română pe măsură ce se traduce; ce nu e încă tradus apare în engleză, estompat.
   Cititorul: mărime literă (butoane și pinch), temă (alb / sepia / noapte), font cu/fără serife, poziția se păstrează.
   ========================================================= */
(function () {
  const GOSPELS = [
    { k: "matthew", c: "mt", n: "Matei", ch: 28 }, { k: "mark", c: "mk", n: "Marcu", ch: 16 },
    { k: "luke", c: "lk", n: "Luca", ch: 24 }, { k: "john", c: "jn", n: "Ioan", ch: 21 }
  ];
  const PARTS = {
    "catehism-roman": [[/creed|apostle/i, "Partea I · Crezul (Simbolul Apostolilor)"], [/sacrament/i, "Partea a II-a · Sacramentele"], [/decalogue|commandment/i, "Partea a III-a · Decalogul (Poruncile)"], [/prayer|lord/i, "Partea a IV-a · Rugăciunea (Tatăl nostru)"]],
    summa: [[/^I$/i, "Prima parte (Prima Pars)"], [/^I-II$/i, "Prima parte a celei de-a doua (Prima Secundae)"], [/^II-II$/i, "A doua parte a celei de-a doua (Secunda Secundae)"], [/^III$/i, "A treia parte (Tertia Pars)"], [/^supp/i, "Supliment"]]
  };
  const BIBLE = [["gn","Geneza"],["ex","Exodul"],["lv","Leviticul"],["nm","Numerii"],["dt","Deuteronomul"],["jo","Iosua Navi"],["jgs","Judecătorii"],["ru","Rut"],["1sm","1 Regi (1 Samuel)"],["2sm","2 Regi (2 Samuel)"],["1kgs","3 Regi (1 Regi)"],["2kgs","4 Regi (2 Regi)"],["1chr","1 Paralipomena"],["2chr","2 Paralipomena"],["ezr","Ezdra"],["neh","Neemia"],["tb","Tobit"],["jdt","Iudita"],["est","Estera"],["1mc","1 Macabei"],["2mc","2 Macabei"],["jb","Iov"],["ps","Psalmii"],["prv","Pildele lui Solomon"],["eccl","Ecclesiastul"],["sg","Cântarea Cântărilor"],["ws","Înțelepciunea lui Solomon"],["sir","Isus Sirah"],["is","Isaia"],["jer","Ieremia"],["lam","Plângerile lui Ieremia"],["bar","Baruh"],["ez","Iezechiel"],["dn","Daniel"],["hos","Osea"],["jl","Ioil"],["am","Amos"],["ob","Avdie"],["jon","Iona"],["mi","Miheia"],["na","Naum"],["hb","Avacum"],["zep","Țefania"],["hg","Agheu"],["zec","Zaharia"],["mal","Maleahi"],["mt","Matei"],["mk","Marcu"],["lk","Luca"],["jn","Ioan"],["acts","Faptele Apostolilor"],["rom","Romani"],["1cor","1 Corinteni"],["2cor","2 Corinteni"],["gal","Galateni"],["eph","Efeseni"],["phil","Filipeni"],["col","Coloseni"],["1thes","1 Tesaloniceni"],["2thes","2 Tesaloniceni"],["1tm","1 Timotei"],["2tm","2 Timotei"],["ti","Tit"],["phlm","Filimon"],["heb","Evrei"],["jas","Iacov"],["1pt","1 Petru"],["2pt","2 Petru"],["1jn","1 Ioan"],["2jn","2 Ioan"],["3jn","3 Ioan"],["jude","Iuda"],["rv","Apocalipsa"]];
  const bname = c => { const x = BIBLE.find(b => b[0] === c); return x ? x[1] : c; };
  let ov, isOpen = false, gen = 0, busyTr = false;
  let st = { view: "home" };   // home | chapters | text | toc | read
  const cfg = () => window.IMPREUNA_CONFIG || {};
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const lang = () => { try { return String(window.NikaI18n ? NikaI18n.loc() : "ro-RO").slice(0, 2).toLowerCase() || "ro"; } catch (e) { return "ro"; } };
  const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { } } };
  const sbq = path => fetch(cfg().url + "/rest/v1/" + path, { headers: { apikey: cfg().key } }).then(r => { if (!r.ok) throw 0; return r.json(); });
  const partLabel = (book, p) => { p = String(p || ""); const m = (PARTS[book] || []).find(x => x[0].test(p)); return m ? m[1] : p; };

  // ---- setări de citire ----
  let rd = { fs: 19, th: "light", ff: "serif", lh: 1.7 };
  try { Object.assign(rd, JSON.parse(ls.get("nika-rd") || "{}")); } catch (e) { }
  const saveRd = () => ls.set("nika-rd", JSON.stringify(rd));

  function build() {
    ov = document.createElement("div"); ov.className = "pt-root"; ov.hidden = true; ov.setAttribute("role", "dialog");
    ov.innerHTML = '<div class="pt-top"><button type="button" class="pt-back" data-pt="back" aria-label="Înapoi">‹</button><b id="pt-t">Bibliotecă</b><button type="button" class="pt-x" data-pt="close" aria-label="Închide">✕</button></div><div class="pt-body" id="pt-b"></div>';
    document.body.appendChild(ov);
    ov.addEventListener("click", e => {
      const b = e.target.closest("[data-pt]"); if (!b) return; const k = b.dataset.pt, d = b.dataset;
      if (k === "close") close(); else if (k === "back") back();
      else if (k === "gospel") { st = { view: "chapters", g: GOSPELS[+d.i] }; draw(); }
      else if (k === "ch") { st.view = "text"; st.ch = +d.n; draw(); }
      else if (k === "pbook") { st = { view: "pcaps", c: d.c }; draw(); }
      else if (k === "pcap") { st.view = "pcap"; st.cap = +d.n; draw(); }
      else if (k === "tr") trOne(+d.i);
      else if (k === "trall") trAll();
      else if (k === "book") { const bk = books.find(x => x.slug === d.slug); st = { view: "toc", book: bk }; draw(); }
      else if (k === "sec") { st = { view: "read", book: st.book, ord: +d.o }; draw(); }
      else if (k === "go") { const i = secs.findIndex(x => x.ord === st.ord), n = secs[i + (+d.d)]; if (n) { st.ord = n.ord; draw(); } }
      else if (k === "toc") { st.view = "toc"; draw(); }
      else if (k === "fs") { rd.fs = Math.max(14, Math.min(36, rd.fs + (+d.d))); applyRd(); }
      else if (k === "th") { rd.th = rd.th === "light" ? "sepia" : rd.th === "sepia" ? "dark" : "light"; applyRd(); }
      else if (k === "ff") { rd.ff = rd.ff === "serif" ? "sans" : "serif"; applyRd(); }
      else if (k === "orig") { showOrig = !showOrig; paintSec(); }
    });
    // pinch-zoom pe text (două degete schimbă mărimea literei)
    let d0 = 0, fs0 = 0;
    ov.addEventListener("touchstart", e => { const r = e.target.closest(".pt-read"); if (r && e.touches.length === 2) { d0 = dist(e.touches); fs0 = rd.fs; } }, { passive: true });
    ov.addEventListener("touchmove", e => { if (d0 && e.touches.length === 2) { rd.fs = Math.max(14, Math.min(36, Math.round(fs0 * dist(e.touches) / d0))); applyRd(true); } }, { passive: true });
    ov.addEventListener("touchend", e => { if (d0 && e.touches.length < 2) { d0 = 0; saveRd(); } }, { passive: true });
  }
  const dist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  function applyRd(nosave) { const r = ov.querySelector(".pt-read"); if (r) { r.style.setProperty("--fs", rd.fs + "px"); r.style.setProperty("--lh", rd.lh); r.dataset.th = rd.th; r.dataset.ff = rd.ff; } ov.dataset.th = rd.th; if (!nosave) saveRd(); }
  const title = t => { ov.querySelector("#pt-t").textContent = t; };
  function body(h) { const b = ov.querySelector("#pt-b"); b.innerHTML = h; b.scrollTop = 0; return b; }
  const loading = t => '<div class="pt-load"><i class="pt-spin"></i><span>' + t + '</span></div>';

  let books = [];
  function draw() {
    gen++; ov.dataset.th = st.view === "read" ? rd.th : "";
    if (st.view === "home") return home();
    if (st.view === "chapters") {
      title("Evanghelia după " + st.g.n); let h = '<p class="pt-intro">Alege capitolul.</p><div class="pt-chs">';
      for (let i = 1; i <= st.g.ch; i++) h += '<button type="button" class="pt-ch" data-pt="ch" data-n="' + i + '">' + i + '</button>';
      return void body(h + "</div>");
    }
    if (st.view === "pcaps") return pCaps();
    if (st.view === "pcap") return pCap();
    if (st.view === "text") return loadChapter();
    if (st.view === "toc") return loadToc();
    if (st.view === "read") return openSec();
  }

  async function home() {
    const my = gen; title("Bibliotecă");
    body('<input type="search" class="pt-q" id="pt-q" placeholder="Caută în bibliotecă (carte, autor, carte a Bibliei)…" style="width:100%;box-sizing:border-box;padding:11px 14px;margin-bottom:10px;border-radius:12px;border:1px solid rgba(128,128,128,.4);font-size:16px;background:transparent;color:inherit"><div class="pt-wip" id="pt-wip"><b>🚧 Proiect în construcție</b><span>Biblioteca se completează încet: cărțile se adaugă și se traduc automat, în fundal. Ce nu e încă tradus apare în engleză și se traduce pe măsură ce îl citești. Revino din când în când: apar cărți noi.</span></div>' +
      '<h3 class="pt-part">Sfinții Părinți la Evanghelii</h3><div class="pt-grid">' + GOSPELS.map((b, i) => '<button type="button" class="pt-card" data-pt="gospel" data-i="' + i + '"><b>' + b.n + '</b><span>Catena Aurea · ' + b.ch + ' capitole</span></button>').join("") + '</div>' +
      '<h3 class="pt-part">Biblia cu Sfinții Părinți</h3><p class="pt-intro">Comentarii ale Sfinților Părinți la toată Scriptura (surse în domeniul public, traducere automată). Se completează treptat.</p>' + [["Vechiul Testament", BIBLE.slice(0, BIBLE.findIndex(b => b[0] === "mt"))], ["Noul Testament", BIBLE.slice(BIBLE.findIndex(b => b[0] === "mt"))]].map(g => '<details class="pt-fold" style="margin:10px 0;border:1px solid rgba(128,128,128,.3);border-radius:14px;padding:4px 12px"><summary style="cursor:pointer;font-weight:700;font-size:17px;padding:12px 0;list-style-position:inside">📁 ' + g[0] + ' <small style="font-weight:400;opacity:.7">(' + g[1].length + ' cărți)</small></summary><div class="pt-grid" style="padding-bottom:10px">' + g[1].map(b => '<button type="button" class="pt-card" data-pt="pbook" data-c="' + b[0] + '"><b>' + esc(b[1]) + '</b></button>').join("") + '</div></details>').join("") +
      '<h3 class="pt-part">Cărți</h3><div id="pt-books">' + loading("Se încarcă…") + '</div>');
    let pg = {}; try { (await sbq("carti_progres?select=book,tot,ro")).forEach(x => { pg[x.book] = x; }); } catch (e) { }
    try { books = await sbq("carti?select=slug,titlu,autor,sursa&order=sort"); } catch (e) { books = []; }
    if (my !== gen) return;
    const pc = x => x && x.tot > 0 ? Math.floor(100 * x.ro / x.tot) : null, st2 = x => { const c = pc(x); return c == null ? "" : c >= 100 ? '<span class="pt-ok">Tradusă complet</span>' : '<span class="pt-wipl">În construcție · ' + c + '% tradus</span><i class="pt-pb"><b style="width:' + Math.max(c, 2) + '%"></b></i>'; };
    { let T = 0, R = 0; Object.keys(pg).forEach(k => { T += pg[k].tot; R += pg[k].ro; }); const w = ov.querySelector("#pt-wip"); if (w && T > 0) w.insertAdjacentHTML("beforeend", '<em>Progres total: ' + Math.floor(100 * R / T) + '% din ' + T.toLocaleString("ro-RO") + ' de fragmente traduse.</em><i class="pt-pb"><b style="width:' + Math.max(Math.floor(100 * R / T), 2) + '%"></b></i>'); const ca = pc(pg["catena-aurea"]); const h = ov.querySelector("h3.pt-part"); if (h && ca != null) h.insertAdjacentHTML("afterend", '<p class="pt-intro" style="margin:-4px 0 10px">' + (ca >= 100 ? "Traducere completă." : "Traducerea în curs: " + ca + "%.") + "</p>"); }
    const el = ov.querySelector("#pt-books"); if (!el) return;
    el.innerHTML = books.length ? books.map(b => '<button type="button" class="pt-card wide" data-pt="book" data-slug="' + esc(b.slug) + '"><b>' + esc(b.titlu) + '</b><span>' + esc(b.autor || "") + (ls.get("nika-bk-" + b.slug) ? " · continuă citirea" : "") + '</span>' + st2(pg[b.slug]) + '</button>').join("") : '<p class="pt-intro">Cărțile vor apărea aici după ce sunt adăugate în aplicație.</p>';
  }

  /* ---------- Catena Aurea (comentarii la Evanghelii) ---------- */
  let rows = [];
  async function loadChapter() {
    const my = gen, B = st.g; title(B.n + " " + st.ch); body(loading("Se încarcă comentariile…"));
    try { rows = await sbq("catena_aurea?book=eq." + B.k + "&chapter=eq." + st.ch + "&select=id,verses,fathers,text_en,text_ro&limit=300"); }
    catch (e) { if (my === gen) body('<p class="pt-intro">Nu s-au putut încărca comentariile. Verifică internetul și încearcă din nou.</p>'); return; }
    if (my !== gen) return;
    rows.sort((a, b) => ((a.verses || [0])[0] || 0) - ((b.verses || [0])[0] || 0));
    if (!rows.length) { body('<p class="pt-intro">Pentru acest capitol nu avem comentarii.</p>'); return; }
    paintRows();
  }
  const vr = v => { v = v || []; return !v.length ? "" : v.length === 1 ? "Versetul " + v[0] : "Versetele " + v[0] + "–" + v[v.length - 1]; };
  function paintRows() {
    const missing = rows.filter(r => lang() === "ro" && !r.text_ro).length;
    let h = missing ? '<div class="pt-bar"><button type="button" class="pt-btn" data-pt="trall">Traduce tot capitolul în română (' + missing + ')</button></div>' : "";
    h += rows.map((r, i) => { const ro = lang() === "ro", has = !ro || !!r.text_ro;
      return '<article class="pt-item"><h3>' + esc(vr(r.verses)) + '</h3><h4>' + esc(r.fathers) + '</h4>' + (has ? "" : '<button type="button" class="pt-btn s" data-pt="tr" data-i="' + i + '">Tradu în română</button> <small class="pt-en">textul e în engleză</small>') + '<p>' + esc(ro ? (r.text_ro || r.text_en) : r.text_en) + '</p></article>'; }).join("") +
      '<small class="pt-src">Catena Aurea · Sf. Toma d\'Aquino · trad. engleză J. H. Newman (domeniu public) · traducere automată (M2M100)</small>';
    const b = ov.querySelector("#pt-b"), y = b.scrollTop; b.innerHTML = h; b.scrollTop = y;
  }
  async function trOne(i) {
    const r = rows[i]; if (!r || busyTr) return; busyTr = true;
    const btn = ov.querySelector('[data-pt="tr"][data-i="' + i + '"]'); if (btn) { btn.disabled = true; btn.textContent = "Se traduce…"; }
    try {
      const j = await (await fetch("/explicatie?b=" + st.g.c + "&c=" + st.ch + "&n=" + (r.verses || [0])[0] + "&tl=ro")).json(), it = (j.items || []).find(z => z.id === r.id);
      if (it && it.tr !== false) r.text_ro = it.text; else if (btn) btn.textContent = "Traducerea nu e disponibilă acum";
    } catch (e) { if (btn) btn.textContent = "Nu s-a putut traduce"; }
    busyTr = false; if (r.text_ro) paintRows();
  }
  async function trAll() {
    if (busyTr) return; const my = gen;
    for (let i = 0; i < rows.length && my === gen; i++) {
      if (rows[i].text_ro) continue;
      const bar = ov.querySelector(".pt-bar"); if (bar) bar.innerHTML = '<span class="pt-load"><i class="pt-spin"></i> Se traduce ' + (i + 1) + " din " + rows.length + "…</span>";
      await trOne(i); if (!rows[i].text_ro) break;
    }
    if (my === gen) paintRows();
  }

  /* ---------- Cărți: cuprins și cititor ---------- */
  let secs = [];
  async function loadToc() {
    const my = gen, B = st.book; title(B.titlu); body(loading("Se încarcă cuprinsul…"));
    try { secs = await sbq("carti_sectiuni?book=eq." + encodeURIComponent(B.slug) + "&select=ord,part,grp,heading,heading_ro,citation,sort&order=sort.asc,ord.asc&limit=6000"); }
    catch (e) { if (my === gen) body('<p class="pt-intro">Nu s-a putut încărca. Încearcă din nou.</p>'); return; }
    if (my !== gen) return;
    if (!secs.length) { body('<p class="pt-intro">Cartea nu a fost încă adăugată în aplicație.</p>'); return; }
    const saved = parseInt(ls.get("nika-bk-" + B.slug), 10), big = secs.length > 200, name = s => { const a = (String(s.citation || "").match(/\ba\.?\s*(\d+)/i) || [])[1]; return (a ? "Art. " + a + " · " : "") + esc(s.heading_ro || s.heading || ("Secțiunea " + (s.ord + 1))); };
    const btn = s => '<button type="button" class="pt-row" data-pt="sec" data-o="' + s.ord + '">' + name(s) + '</button>';
    let h = (saved >= 0 && secs.some(s => s.ord === saved) ? '<button type="button" class="pt-btn wide" data-pt="sec" data-o="' + saved + '">Continuă de unde ai rămas</button>' : "") + (B.sursa ? '<p class="pt-intro" style="margin-top:12px">' + esc(B.sursa) + ' · traducere automată</p>' : "");
    // grupare: parte -> (întrebare) -> secțiuni
    const parts = []; secs.forEach(s => { let p = parts[parts.length - 1]; if (!p || p.k !== (s.part || "")) { p = { k: s.part || "", g: [] }; parts.push(p); } let g = p.g[p.g.length - 1]; if (!g || g.k !== (s.grp || "")) { g = { k: s.grp || "", s: [] }; p.g.push(g); } g.s.push(s); });
    parts.forEach((p, pi) => {
      const lab = partLabel(B.slug, p.k) || "";
      const inner = p.g.map(g => g.k ? '<details class="pt-det"><summary>' + esc(g.k.replace(/^q\.\s*/i, "Întrebarea ")) + '</summary>' + g.s.map(btn).join("") + '</details>' : g.s.map(btn).join("")).join("");
      h += lab ? (big ? '<details class="pt-det top"><summary>' + esc(lab) + '</summary>' + inner + '</details>' : '<h3 class="pt-part">' + esc(lab) + '</h3>' + inner) : inner;
    });
    body(h);
  }

  let sec = null, segs = [], showOrig = false;
  async function openSec() {
    const my = gen, B = st.book; title(B.titlu); body(loading("Se încarcă…")); ls.set("nika-bk-" + B.slug, String(st.ord));
    try {
      const k = "book=eq." + encodeURIComponent(B.slug) + "&ord=eq." + st.ord;
      const r = await Promise.all([sbq("carti_sectiuni?" + k + "&select=ord,part,grp,heading,heading_ro,citation,n_seg&limit=1"), sbq("carti_segmente?" + k + "&select=seg,br,text_en,text_ro&order=seg&limit=1500")]);
      sec = r[0][0]; segs = r[1];
    } catch (e) { sec = null; }
    if (my !== gen) return;
    if (!sec) { body('<p class="pt-intro">Nu s-a putut încărca. Încearcă din nou.</p>'); return; }
    paintSec(); autoTr(my);
  }
  const mdc = t => String(t || "").replace(/!\[[^\]]*\]\([^)]*\)/g, "").replace(/\[\\?\[\d+\\?\]\]\(#[^)]*\)/g, "").replace(/\[([^\]]+)\]\((?:#|https?:)[^)]*\)/g, "$1").replace(/\\([\[\]()*_#>.!\-+`~|])/g, "$1");
  function paintSec() {
    const B = st.book, ro = lang() === "ro" && !showOrig, miss = segs.filter(s => !s.text_ro).length, ix = secs.findIndex(x => x.ord === sec.ord);
    let p = "", cur = "";
    const flush = () => { if (cur) { p += "<p>" + cur + "</p>"; cur = ""; } };
    segs.forEach(s => { if (s.br) flush(); const t = esc(mdc(ro ? (s.text_ro || s.text_en) : s.text_en)); cur += (cur ? " " : "") + (ro && !s.text_ro ? '<span class="pt-miss">' + t + "</span>" : t); });
    flush();
    const head = (ro && sec.heading_ro) || sec.heading || "";
    const b = ov.querySelector("#pt-b"), y = b.scrollTop;
    b.innerHTML = '<div class="pt-tools"><button type="button" data-pt="toc" aria-label="Cuprins">☰</button><button type="button" data-pt="fs" data-d="-1" aria-label="Literă mai mică">A−</button><button type="button" data-pt="fs" data-d="1" aria-label="Literă mai mare">A+</button><button type="button" data-pt="th" aria-label="Temă">Temă</button><button type="button" data-pt="ff" aria-label="Font">Aa</button>' + (lang() === "ro" ? '<button type="button" data-pt="orig" class="' + (showOrig ? "on" : "") + '">EN</button>' : "") + '</div>' +
      '<div class="pt-read" data-th="' + rd.th + '" data-ff="' + rd.ff + '" style="--fs:' + rd.fs + 'px;--lh:' + rd.lh + '">' +
      (sec.part ? '<div class="pt-kicker">' + esc(partLabel(B.slug, sec.part)) + (sec.grp ? " · " + esc(sec.grp.replace(/^q\.\s*/i, "Întrebarea ")) : "") + (sec.citation ? " · " + esc(sec.citation) : "") + '</div>' : "") +
      '<h2>' + esc(head) + '</h2>' + (lang() === "ro" && !showOrig && miss ? '<div class="pt-prog"><i class="pt-spin s"></i> Se traduce… (' + miss + ' fragmente rămase)</div>' : "") + p +
      '<div class="pt-nav"><button type="button" class="pt-btn" data-pt="go" data-d="-1"' + (ix <= 0 ? " disabled" : "") + '>‹ Înapoi</button><span>' + (ix + 1) + ' / ' + secs.length + '</span><button type="button" class="pt-btn" data-pt="go" data-d="1"' + (ix < 0 || ix >= secs.length - 1 ? " disabled" : "") + '>Înainte ›</button></div></div>';
    ov.dataset.th = rd.th; b.scrollTop = y;
  }
  // Traduce ce lipsește din secțiunea deschisă (serverul face câte 18 fragmente pe apel); textul se actualizează după fiecare apel
  async function autoTr(my) {
    if (lang() !== "ro" || !segs.some(s => !s.text_ro)) return;
    const B = st.book, ord = st.ord;
    let lim = false;
    for (let i = 0; i < 14 && my === gen; i++) {
      let j; try { j = await (await fetch("/carte-tr?book=" + encodeURIComponent(B.slug) + "&ord=" + ord)).json(); } catch (e) { break; }
      if (my !== gen) return; if (!j || !(j.done > 0)) { lim = !!(j && j.limit); break; }
      try { segs = await sbq("carti_segmente?book=eq." + encodeURIComponent(B.slug) + "&ord=eq." + ord + "&select=seg,br,text_en,text_ro&order=seg&limit=1500"); if (j.heading_ro) sec.heading_ro = j.heading_ro; } catch (e) { break; }
      if (my !== gen) return; paintSec(); if (!(j.left > 0)) return;
    }
    if (my === gen && segs.some(s => !s.text_ro)) { const pg = ov.querySelector(".pt-prog"); if (pg) pg.textContent = "Traducerea automată este oprită; părțile netraduse rămân în limba originală."; }
  }

  /* ---------- Biblia cu Sfinții Părinți ---------- */
  async function pCaps() {
    const my = gen, c = st.c; title(bname(c)); body(loading("Se încarcă…"));
    let r; try { r = await sbq("parinti?carte=eq." + encodeURIComponent(c) + "&select=cap,cap2&limit=5000"); } catch (e) { if (my === gen) body('<p class="pt-intro">Nu s-au putut încărca capitolele. Verifică internetul.</p>'); return; }
    if (my !== gen) return;
    const cnt = {}; r.forEach(x => { for (let k = x.cap; k <= Math.min(x.cap2 || x.cap, x.cap + 3); k++) cnt[k] = (cnt[k] || 0) + 1; });
    const ks = Object.keys(cnt).map(Number).sort((a, b) => a - b);
    if (!ks.length) { body('<p class="pt-intro">🚧 Pentru această carte încă nu avem comentarii importate. Importul rulează în fundal; revino mai târziu.</p>'); return; }
    body('<p class="pt-intro">Alege capitolul. Sunt ' + r.length + ' comentarii în această carte (importul continuă).</p><div class="pt-chs">' + ks.map(k => '<button type="button" class="pt-ch" data-pt="pcap" data-n="' + k + '" title="' + cnt[k] + ' comentarii">' + k + '</button>').join("") + '</div>');
  }
  async function pCap() {
    const my = gen, c = st.c, n = st.cap; title(bname(c) + " " + n); body(loading("Se încarcă comentariile…"));
    let items = [], left = 0, tries = 0, any = false;
    const paint = () => {
      const g = {}; items.forEach(x => { const k = x.v1 || 0; (g[k] = g[k] || []).push(x); });
      let h = '', ks = Object.keys(g).map(Number).sort((a, b) => a - b);
      ks.forEach(k => { h += '<h3 class="pt-part">' + (k ? "Versetul " + k : "Capitolul") + '</h3>' + g[k].map(x => '<article class="pt-item"><h4>' + esc(x.f || "") + (x.an && x.an < 3000 ? ' <small>(' + (x.an < 0 ? -x.an + " î.Hr." : "sec. " + (Math.floor((x.an - 1) / 100) + 1)) + ')</small>' : "") + '</h4>' + (x.tr === false ? '<small class="pt-en">Se traduce…</small>' : "") + '<p>' + esc(x.t).replace(/\n+/g, "</p><p>") + '</p>' + (x.s ? '<small class="pt-src">' + esc(x.s) + '</small>' : "") + '</article>').join(""); });
      if (left > 0) h += '<div class="pt-load"><i class="pt-spin"></i><span>Se traduc ' + left + ' comentarii…</span></div>';
      h += '<small class="pt-src">Sfinții Părinți · HistoricalChristianFaith (Commentaries-Database) · domeniu public · traducere automată</small>';
      const b = ov.querySelector("#pt-b"), y = b.scrollTop; b.innerHTML = h; b.scrollTop = y;
    };
    (async function go() {
      let j; try { const r = await fetch("/parinti-vers?b=" + encodeURIComponent(c) + "&c=" + n + "&n=0&tl=" + lang()); j = r.ok ? await r.json() : {}; } catch (e) { j = {}; }
      if (my !== gen) return;
      if (!(j.items && j.items.length)) { if (!any) body('<p class="pt-intro">Pentru acest capitol nu avem încă comentarii.</p>'); return; }
      any = true; items = j.items; left = j.left || 0; paint();
      if (left > 0 && ++tries < 30) go();
    })();
  }
  document.addEventListener("input", e => {
    const q = e.target && e.target.id === "pt-q" ? e.target.value.trim().toLowerCase() : null; if (q == null || !ov) return;
    ov.querySelectorAll(".pt-card").forEach(c => { c.style.display = !q || c.textContent.toLowerCase().indexOf(q) >= 0 ? "" : "none"; });
    ov.querySelectorAll(".pt-fold").forEach(f => { if (q) f.open = [].some.call(f.querySelectorAll(".pt-card"), c => c.style.display !== "none"); });
  });
  function open() { if (!ov) build(); st = { view: "home" }; ov.hidden = false; isOpen = true; document.body.classList.add("pv-on"); try { window.NikaTrack && NikaTrack("Bibliotecă"); } catch (e) { } draw(); }
  function close() { gen++; if (ov) ov.hidden = true; isOpen = false; document.body.classList.remove("pv-on"); }
  function back() {
    if (st.view === "read") { st.view = "toc"; draw(); }
    else if (st.view === "toc") { st = { view: "home" }; draw(); }
    else if (st.view === "pcap") { st.view = "pcaps"; draw(); }
    else if (st.view === "pcaps") { st = { view: "home" }; draw(); }
    else if (st.view === "text") { st.view = "chapters"; draw(); }
    else if (st.view === "chapters") { st = { view: "home" }; draw(); }
    else close();
  }
  document.addEventListener("click", e => { if (e.target.closest && e.target.closest("[data-pat-open]")) { e.preventDefault(); open(); } });
  document.addEventListener("keydown", e => { if (isOpen && e.key === "Escape") back(); });
  window.NikaParinti = { open, close, back, isOpen: () => isOpen };
})();
