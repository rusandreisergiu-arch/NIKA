/* =========================================================
   RUGĂCIUNI NIKA · fila „Rugăciuni” (înlocuiește Bazarul în bara de jos)
   - Rugăciunile din PRAYERS se citesc direct în aplicație (ecran de citire, cu mărire/micșorare a literelor).
   - Fiecare rugăciune are jos „Preluat de pe …” cu linkul sursei (câmpul src).
   - Cataloagele din SITES (ercis.ro, credinta-catolica.ro, catholica.ro, greco-catolic.ro) trimit la pagina de pe site
     până când textul lor e adăugat în PRAYERS. Ca să adaugi o rugăciune în aplicație: pune un rând nou în PRAYERS.
   - Folosește: window.NikaApp.rerender(); app.js apelează html(), isOpen(), back(), reset().
   ========================================================= */
(function () {
  "use strict";
  if (window.NikaRugaciuni) return;

  const SRC = {
    ercis: { n: "ercis.ro", u: "https://ercis.ro/rugaciuni/preces/rugaciunea-un-dialog-personal-cu-dumnezeu/rugaciuni" },
    cred: { n: "credinta-catolica.ro", u: "https://www.credinta-catolica.ro/catehismul-romano-catolic/rugaciuni-si-invataturi/" },
    cath: { n: "catholica.ro", u: "https://mobile.catholica.ro/rugbiz/cele-mai-obisnuite.html" },
    psalt: { n: "bibliaortodoxa.ro", u: "https://www.bibliaortodoxa.ro/" },
    ceas: { n: "sites.google.com/site/ortodox007", u: "https://sites.google.com/site/ortodox007/ceaslovul/rug%C4%83ciuni-din-ceaslov" },
    todea: { n: "greco-catolic.ro", u: "https://www.greco-catolic.ro/old/rugaciunia2a8.html?autor=todea&id=3" }
  };

  /* ---------- O singură listă, fără categorii și fără dubluri. Greco-catolicele sunt primele.
     Cu x (text): se citește în aplicație. Cu u (link): se deschide pe site-ul sursă, până se adaugă textul. ---------- */
  const E = "https://ercis.ro/rugaciuni/preces/", M = "https://mobile.catholica.ro/rugbiz/", C = "https://www.credinta-catolica.ro/catehismul-romano-catolic/";

  /* ---------- Psaltirea pe catisme (numerotarea Septuagintei; textul vine din psaltire-data.js) ----------
     Fiecare catismă are trei „slăvi”; un element e numărul psalmului sau [psalm, de la verset, până la verset]. */
  const KATH = [
    [[1, 2, 3], [4, 5, 6], [7, 8]],
    [[9, 10], [11, 12, 13], [14, 15, 16]],
    [[17], [18, 19, 20], [21, 22, 23]],
    [[24, 25, 26], [27, 28, 29], [30, 31]],
    [[32, 33], [34, 35], [36]],
    [[37, 38, 39], [40, 41, 42], [43, 44, 45]],
    [[46, 47, 48], [49, 50, 51], [52, 53, 54]],
    [[55, 56, 57], [58, 59, 60], [61, 62, 63]],
    [[64, 65], [66, 67, 68], [69]],
    [[70, 71], [72, 73], [74, 75, 76]],
    [[77], [78, 79, 80], [81, 82, 83, 84]],
    [[85, 86, 87], [88], [89, 90]],
    [[91, 92, 93], [94, 95, 96], [97, 98, 99, 100]],
    [[101, 102], [103], [104]],
    [[105], [106], [107, 108]],
    [[109, 110, 111], [112, 113, 114], [115, 116, 117]],
    [[[118, 1, 72]], [[118, 73, 131]], [[118, 132, 176]]],
    [[119, 120, 121, 122, 123], [124, 125, 126, 127, 128], [129, 130, 131, 132, 133]],
    [[134, 135, 136], [137, 138, 139], [140, 141, 142]],
    [[143, 144], [145, 146, 147], [148, 149, 150, 151]]
  ];
  const ROM = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX", "XX"];
  const kRange = k => { const f = KATH[k].flat().map(x => Array.isArray(x) ? x[0] : x), a = f[0], b = f[f.length - 1]; return a === b ? "Psalmul " + a : "Psalmii " + a + "–" + (b === 151 ? "150 și 151" : b); };
  const PSALT_ITEMS = [{ h: "Psaltirea pe catisme" }]
    .concat(KATH.map((_, k) => ({ id: "catisma-" + (k + 1), s: "psalt", t: (k === 0 ? "Catisma I" : "Catisma a " + ROM[k] + "-a") + " · " + kRange(k), ps: { k } })));

  /* ---------- Ceaslov (text adus de pe site; fiecare slujbă = o secțiune a paginii) ---------- */
  const CEAS_URL = "https://sites.google.com/site/ortodox007/ceaslovul/rug%C4%83ciuni-din-ceaslov";
  const CEAS_SECS = [
    ["ceaslov-dimineata", "Rugăciunile dimineții", "RUGĂCIUNILE DIMINEȚII"],
    ["ceaslov-amiaza", "Rugăciunile mesei de amiază", "RUGĂCIUNILE MESEI DE AMIAZĂ"],
    ["ceaslov-panaghia", "Rânduiala panaghiei", "RÂNDUIALA PANAGHIEI"],
    ["ceaslov-masa-seara", "Rugăciunile mesei de seară", "RUGĂCIUNILE MESEI DE SEARĂ"],
    ["ceaslov-seara", "Rugăciunile de seară", "RUGĂCIUNILE DE SEARĂ"],
    ["ceaslov-tropare", "Troparele de peste toată săptămâna", "TROPARELE DE PESTE TOATĂ SĂPTĂMÂNA"],
    ["ceaslov-condace", "Condacele de peste toată săptămâna", "CONDACELE DE PESTE TOATĂ SĂPTĂMÂNA"],
    ["ceaslov-tropare-inviere", "Troparele Învierii (cele opt glasuri)", "TROPARELE ÎNVIERII"],
    ["ceaslov-tropare-nascatoare", "Troparele Născătoarei de Dumnezeu", "TROPARELE NĂSCĂTOAREI DE DUMNEZEU"]
  ];
  // Titlurile secțiunilor paginii (o secțiune se oprește la următorul titlu) + listele de nume (pomelnic), care nu se afișează.
  const CEAS_STOP = CEAS_SECS.map(x => x[2]).concat(["TROPARE ȘI CONDACE", "TROPARELE ȘI CONDACELE PENTICOSTARULUI", "TROPARELE ȘI CONDACELE TRIODULUI", "TROPARELE DE OBȘTE", "LUMINÂNDELE", "VII :", "ADORMIȚI :"]);
  const CEAS_ITEMS = [{ h: "Ceaslov (text ortodox)" }].concat(CEAS_SECS.map(x => ({ id: x[0], u: CEAS_URL, s: "ceas", t: x[1], sec: x[2], ceas: 1, grp: "Ceaslov – alege slujba" })));
  const ITEMS = [
    ...CEAS_ITEMS,
    { id: "todea-dimineata", u: "https://www.greco-catolic.ro/old/rugaciunia2a8.html?autor=todea&id=3", s: "todea", t: "Rugăciuni de dimineață" },
    { id: "todea-liturghie", red: 1, u: "https://www.greco-catolic.ro/old/rugaciuni5a00.html?autor=todea&id=5", s: "todea", t: "Sfânta Liturghie a Sfântului Ioan Gură de Aur" },
    { id: "todea-cantari-liturghie", u: "https://www.greco-catolic.ro/old/rugaciunid2f0.html?autor=todea&id=27", s: "todea", t: "Cântări la Sfânta Liturghie" },
    { id: "sfantul-rozariu-nika", s: "cath", t: "Cum se rostește Sfântul Rozariu", grp: "Sfântul Rozariu", x: "CUM SE ROSTEȘTE SFÂNTUL ROZARIU\n1. Se face Semnul Sfintei Cruci și se rostește Crezul Apostolic.\n2. Pe primul bob se rostește Tatăl nostru.\n3. Pe următoarele trei boabe se rostesc trei Bucură-te, Marie: pentru credință, nădejde și iubire.\n4. Se rostește Mărire Tatălui.\n5. Se anunță seria de mistere corespunzătoare zilei și primul mister. Se poate citi pasajul biblic indicat și se păstrează un scurt moment de meditație.\n6. Pentru fiecare dintre cele cinci mistere se rostește un Tatăl nostru, zece Bucură-te, Marie și un Mărire Tatălui. La sfârșitul decadei se poate adăuga rugăciunea „O, Isuse al meu…”.\n7. După cele cinci decade se rostește rugăciunea de încheiere și, după tradiția urmată, Salve Regina (Bucură-te, Regina).\n\nRUGĂCIUNILE DE BAZĂ\nTatăl nostru: o dată la începutul fiecărei decade.\nBucură-te, Marie: de zece ori la fiecare mister.\nMărire Tatălui: la sfârșitul fiecărei decade.\nO, Isuse al meu: se poate rosti după fiecare decadă." },
    { id: "rozariu-bucurie", s: "cath", t: "Misterele de bucurie", grp: "Sfântul Rozariu", rz: 1, x: "1. Buna Vestire – Arhanghelul Gabriel îi vestește Fecioarei Maria că va deveni Maica Mântuitorului.\nLectura biblică: Lc 1,26-38 — https://bibliacatolica.ro/biblia/evanghelia-dupa-sf-luca/1/\n\n2. Vizita Sfintei Fecioare Maria la Elisabeta.\nLectura biblică: Lc 1,39-56 — https://bibliacatolica.ro/biblia/evanghelia-dupa-sf-luca/1/\n\n3. Nașterea Domnului nostru Isus Cristos la Betleem.\nLectura biblică: Lc 2,1-20 — https://bibliacatolica.ro/biblia/evanghelia-dupa-sf-luca/2/\n\n4. Prezentarea Pruncului Isus la Templu.\nLectura biblică: Lc 2,22-38 — https://bibliacatolica.ro/biblia/evanghelia-dupa-sf-luca/2/\n\n5. Regăsirea lui Isus în Templu, în mijlocul învățătorilor.\nLectura biblică: Lc 2,41-52 — https://bibliacatolica.ro/biblia/evanghelia-dupa-sf-luca/2/\n\nSursa textelor biblice: Biblia Romano-Catolică, traducere din limbile originale de pr. Alois Bulai și pr. Eduard Patrașcu, ediția de referință 2023. Deschideți linkul fiecărei lecturi pentru a consulta textul integral." },
    { id: "rozariu-lumina", s: "cath", t: "Misterele de lumină", grp: "Sfântul Rozariu", rz: 1, x: "1. Botezul Domnului Isus în Iordan.\nLectura biblică: Mt 3,13-17 — https://bibliacatolica.ro/biblia/evanghelia-dupa-sf-matei/3/\n\n2. Nunta din Cana Galileii și primul semn săvârșit de Isus.\nLectura biblică: In 2,1-12 — https://bibliacatolica.ro/biblia/evanghelia-dupa-sf-ioan/2/\n\n3. Vestirea Împărăției lui Dumnezeu și chemarea la convertire.\nLectura biblică: Mc 1,14-15 — https://bibliacatolica.ro/biblia/evanghelia-dupa-sf-marcu/1/\n\n4. Schimbarea la Față a Domnului Isus.\nLectura biblică: Lc 9,28-36 — https://bibliacatolica.ro/biblia/evanghelia-dupa-sf-luca/9/\n\n5. Instituirea Sfintei Euharistii.\nLectura biblică: Lc 22,14-20 — https://bibliacatolica.ro/biblia/evanghelia-dupa-sf-luca/22/\n\nSursa textelor biblice: Biblia Romano-Catolică, traducere din limbile originale de pr. Alois Bulai și pr. Eduard Patrașcu, ediția de referință 2023. Deschideți linkul fiecărei lecturi pentru a consulta textul integral." },
    { id: "rozariu-durere", s: "cath", t: "Misterele de durere", grp: "Sfântul Rozariu", rz: 1, x: "1. Agonia Domnului Isus în grădina Ghetsimani.\nLectura biblică: Mt 26,36-46 — https://bibliacatolica.ro/biblia/evanghelia-dupa-sf-matei/26/\n\n2. Biciuirea Domnului Isus.\nLectura biblică: In 19,1 — https://bibliacatolica.ro/biblia/evanghelia-dupa-sf-ioan/19/\n\n3. Încununarea Domnului Isus cu spini.\nLectura biblică: Mt 27,27-31 — https://bibliacatolica.ro/biblia/evanghelia-dupa-sf-matei/27/\n\n4. Purtarea crucii de către Domnul Isus.\nLectura biblică: In 19,16-17 — https://bibliacatolica.ro/biblia/evanghelia-dupa-sf-ioan/19/\n\n5. Răstignirea și moartea Domnului Isus pe cruce.\nLectura biblică: In 19,25-30 — https://bibliacatolica.ro/biblia/evanghelia-dupa-sf-ioan/19/\n\nSursa textelor biblice: Biblia Romano-Catolică, traducere din limbile originale de pr. Alois Bulai și pr. Eduard Patrașcu, ediția de referință 2023. Deschideți linkul fiecărei lecturi pentru a consulta textul integral." },
    { id: "rozariu-marire", s: "cath", t: "Misterele de mărire", grp: "Sfântul Rozariu", rz: 1, x: "1. Învierea Domnului nostru Isus Cristos.\nLectura biblică: Lc 24,1-12 — https://bibliacatolica.ro/biblia/evanghelia-dupa-sf-luca/24/\n\n2. Înălțarea Domnului Isus la cer.\nLectura biblică: Lc 24,50-53 — https://bibliacatolica.ro/biblia/evanghelia-dupa-sf-luca/24/\n\n3. Coborârea Duhului Sfânt asupra apostolilor.\nLectura biblică: Fap 2,1-4 — https://bibliacatolica.ro/biblia/faptele-apostolilor/2/\n\n4. Ridicarea la cer a Sfintei Fecioare Maria.\nDogmă de credință – Adormirea și Ridicarea cu trupul și cu sufletul la gloria cerească.\n\nÎNVĂȚĂTURA BISERICII\nCatehismul Bisericii Catolice, nr. 966:\n„În sfârșit, Fecioara Neprihănită, păstrată neatinsă de orice pată a păcatului strămoșesc, după ce și-a încheiat cursul vieții pământești, a fost ridicată cu trupul și cu sufletul în slava cerească și înălțată de Domnul ca Regină peste toate, pentru a fi mai pe deplin asemănătoare Fiului ei, Domnul domnilor și Biruitorul păcatului și al morții.”\n\nDefiniția dogmatică – Pius al XII-lea, Munificentissimus Deus, nr. 44:\n„[...] proclamăm, declarăm și definim ca dogmă revelată de Dumnezeu: că Neprihănita Născătoare de Dumnezeu, pururea Fecioara Maria, după ce și-a încheiat cursul vieții pământești, a fost ridicată cu trupul și cu sufletul la gloria cerească.”\nDocument: https://www.vatican.va/content/pius-xii/en/apost_constitutions/documents/hf_p-xii_apc_19501101_munificentissimus-deus.html\n\nMĂRTURIE LITURGICĂ RĂSĂRITEANĂ\nTroparul Adormirii Maicii Domnului:\n„Născându-L pe Dumnezeu, ți-ai păzit fecioria, iar adormind, nu ai părăsit lumea, Născătoare de Dumnezeu, ci te-ai unit cu Izvorul Vieții.”\nCatehismul Bisericii Catolice, nr. 966, citează această mărturie a liturgiei bizantine.\n\nMĂRTURIE PATRISTICĂ\nSfântul Ioan Damaschin, Omilia a II-a la Adormirea Maicii Domnului, 14: contemplă primirea Maicii Domnului în locașurile cerești și mutarea ei în slava Fiului. Este o mărturie patristică a credinței răsăritene în glorificarea ei.\nText: https://www.crossroadsinitiative.com/media/articles/ancient-homily-on-marys-assumption/\n\nNOTĂ BIBLICĂ\nScriptura nu relatează explicit, într-un singur pasaj, evenimentul Adormirii și Ridicării Mariei. Misterul este mărturisit de Tradiția Bisericii și definit dogmatic de Magisteriu.\n\n5. Încoronarea Sfintei Fecioare Maria ca Împărăteasă a cerului și a pământului.\nGlorificarea Mariei și înălțarea ei de către Domnul ca Regină a universului.\n\nÎNVĂȚĂTURA CONCILIULUI VATICAN II\nLumen gentium, nr. 59:\n„[...] la sfârșitul vieții sale pământești, a fost ridicată cu trupul și cu sufletul în slava cerească și înălțată de Domnul ca Regină a universului, pentru a fi mai pe deplin asemănătoare Fiului său, Domnul domnilor (cf. Ap 19,16) și Biruitorul păcatului și al morții.”\nDocument: https://www.vatican.va/archive/hist_councils/ii_vatican_council/documents/vat-ii_const_19641121_lumen-gentium_en.html\n\nMĂRTURIE DIN CATEHISM\nCatehismul Bisericii Catolice, nr. 966, afirmă că Maria a fost „înălțată de Domnul ca Regină peste toate”. Încoronarea exprimă glorificarea ei și participarea unică la slava Fiului; nu este o putere independentă de Cristos.\n\nMĂRTURIE DIN MAGISTERIU\nPius al XII-lea, Munificentissimus Deus, nr. 40, o evocă pe Maria ca Regină, așezată în strălucire la dreapta Fiului ei, Regele nemuritor al veacurilor.\nDocument: https://www.vatican.va/content/pius-xii/en/apost_constitutions/documents/hf_p-xii_apc_19501101_munificentissimus-deus.html\n\nSfântul Ioan Paul al II-lea, Audiența generală din 23 iulie 1997, „Maria, Regina”: explică dezvoltarea titlului de Regină în Tradiția Bisericii și legătura lui cu demnitatea de Născătoare de Dumnezeu și cu participarea la gloria Fiului.\nDocument: https://www.vatican.va/content/john-paul-ii/en/audiences/1997/documents/hf_jp-ii_aud_23071997.html\n\nTEMEIURI BIBLICE PENTRU MEDITAȚIE\nApocalipsul 12,1 – Femeia îmbrăcată în soare, cu luna sub picioare și cu o cunună de douăsprezece stele. Tradiția creștină citește imaginea și în cheie mariană, fără a exclude dimensiunea ei eclezială.\nPsalmul 45 (44),10 – imaginea reginei așezate la dreapta regelui.\n\nPRECIZARE TEOLOGICĂ\nÎncoronarea nu este definită separat ca dogmă printr-o formulă distinctă, precum Ridicarea la cer. Titlul și înălțarea Mariei ca Regină sunt însă afirmate explicit de Catehism și de Lumen gentium. Textele biblice indicate sunt temeiuri de meditație și interpretare tipologică, nu relatarea explicită a unei ceremonii cerești.\n\nSursa textelor biblice: Biblia Romano-Catolică, traducere din limbile originale de pr. Alois Bulai și pr. Eduard Patrașcu, ediția de referință 2023. Deschideți linkul fiecărei lecturi pentru a consulta textul integral." },
    { id: "tatal-nostru", g: "gc", s: "cath", t: "Tatăl nostru",
      x: "Tatăl nostru, Care ești în ceruri, sfințească-se numele Tău, vie Împărăția Ta, facă-se voia Ta, precum în cer așa și pe pământ.\n\nPâinea noastră cea spre ființă dă-ne-o nouă astăzi, și ne iartă nouă greșealele noastre, precum și noi iertăm greșiților noștri, și nu ne duce pe noi în ispită, ci ne izbăvește de cel rău." },
    { id: "imparate-ceresc", g: "gc", s: "cath", t: "Împărate ceresc",
      x: "Împărate ceresc, Mângâietorule, Duhul adevărului, Care pretutindenea ești și toate le plinești, Vistierul bunătăților și dătătorule de viață, vino și te sălășluiește întru noi și ne curăță pe noi de toată întinăciunea și mântuiește, Bunule, sufletele noastre." },
    { id: "sfinte-dumnezeule", g: "gc", s: "cath", t: "Sfinte Dumnezeule (Trisaghion)",
      x: "Sfinte Dumnezeule, Sfinte tare, Sfinte fără de moarte, miluiește-ne pe noi." },
    { id: "slava-tatalui", g: "gc", s: "cath", t: "Slavă Tatălui (Doxologia mică)",
      x: "Slavă Tatălui și Fiului și Sfântului Duh, și acum și pururea și în vecii vecilor. Amin." },
    { id: "rugaciunea-inimii", g: "gc", s: "cath", t: "Rugăciunea lui Isus",
      x: "Doamne Isuse Cristoase, Fiul lui Dumnezeu, miluiește-mă pe mine, păcătosul." },
    { id: "vrednic-este", g: "gc", s: "cath", t: "Vrednic este (Cuvine-se cu adevărat)",
      x: "Vrednic este cu adevărat să te fericim pe tine, Născătoare de Dumnezeu, pururea fericită și prea nevinovată și Maica Dumnezeului nostru.\n\nMai cinstită decât heruvimii și mai mărită fără de asemănare decât serafimii, care fără stricăciune pe Dumnezeu Cuvântul ai născut, pe tine, cea cu adevărat Născătoare de Dumnezeu, te mărim." },
    { id: "sub-milostivirea", g: "gc", s: "cath", t: "Sub milostivirea ta",
      x: "Sub milostivirea ta alergăm, Născătoare de Dumnezeu. Rugăciunile noastre nu le trece cu vederea în nevoi, ci ne izbăvește pe noi din primejdii, singură curată, singură binecuvântată." },
    { id: "todea-impartasanie", u: "https://www.greco-catolic.ro/old/rugaciunia033.html?autor=todea&id=6", s: "todea", t: "Rugăciuni înainte și după Sfânta Împărtășanie" },
    { id: "todea-seara", u: "https://www.greco-catolic.ro/old/rugaciuni36b7.html?autor=todea&id=8", s: "todea", t: "Rugăciunea de seară" },
    { id: "todea-paraclis", u: "https://www.greco-catolic.ro/old/rugaciuni74c0.html?autor=todea&id=11", s: "todea", t: "Paraclisul Maicii Domnului" },
    { id: "todea-cantari", u: "https://www.greco-catolic.ro/rugaciuni.asp?autor=todea&id=30", s: "todea", t: "Cântări euharistice și mariane" },
    { u: M + "la-masa.html", s: "cath", t: "Rugăciuni la masă" },
    { u: M + "acatist-md.html", s: "cath", t: "Acatistul Maicii Domnului" },
    { u: M + "canonul-domnului.html", s: "cath", t: "Canonul Domnului nostru Isus Cristos" },
    { u: M + "canonul-ingerului.html", s: "cath", t: "Canonul Îngerului Păzitor" },
    { u: M + "acatiste.html", s: "cath", t: "Acatiste" },
    
    ...PSALT_ITEMS,
    { u: M + "acte.html", s: "cath", t: "Acte de credință, nădejde, iubire și căință" },
    { u: M + "calea-crucii.html", s: "cath", t: "Calea Crucii" },
    { u: M + "spovada.html", s: "cath", t: "Rugăciuni la Spovadă" },

    { id: "semnul-crucii", g: "rc", s: "ercis", t: "Semnul Sfintei Cruci",
      x: "În numele Tatălui și al Fiului și al Sfântului Duh. Amin." },
    { id: "bucura-te-marie", g: "rc", s: "ercis", t: "Bucură-te, Marie (Salutarea îngerească)",
      x: "Bucură-te, Marie, plină de har, Domnul este cu tine. Binecuvântată ești tu între femei și binecuvântat este rodul pântecelui tău, Isus.\n\nSfântă Marie, Născătoare de Dumnezeu, roagă-te pentru noi, păcătoșii, acum și în ceasul morții noastre. Amin." },
    { id: "angelus", g: "rc", s: "ercis", t: "Îngerul Domnului a vestit Mariei (Angelus)",
      x: "V. Îngerul Domnului a vestit Mariei.\nR. Și ea a zămislit de la Duhul Sfânt.\n\nBucură-te, Marie, plină de har, Domnul este cu tine. Binecuvântată ești tu între femei și binecuvântat este rodul pântecelui tău, Isus. Sfântă Marie, Născătoare de Dumnezeu, roagă-te pentru noi, păcătoșii, acum și în ceasul morții noastre. Amin.\n\nV. Iată slujitoarea Domnului.\nR. Fie mie după cuvântul tău.\n\nBucură-te, Marie, plină de har, Domnul este cu tine. Binecuvântată ești tu între femei și binecuvântat este rodul pântecelui tău, Isus. Sfântă Marie, Născătoare de Dumnezeu, roagă-te pentru noi, păcătoșii, acum și în ceasul morții noastre. Amin.\n\nV. Și Cuvântul S-a făcut trup.\nR. Și S-a sălășluit între noi.\n\nBucură-te, Marie, plină de har, Domnul este cu tine. Binecuvântată ești tu între femei și binecuvântat este rodul pântecelui tău, Isus. Sfântă Marie, Născătoare de Dumnezeu, roagă-te pentru noi, păcătoșii, acum și în ceasul morții noastre. Amin.\n\nV. Roagă-te pentru noi, Sfântă Născătoare de Dumnezeu.\nR. Ca să ne facem vrednici de făgăduințele lui Cristos.\n\nSă ne rugăm. Îți cerem, Doamne, să verși harul tău în sufletele noastre, ca noi, care prin vestirea îngerului am cunoscut întruparea Fiului tău Isus Cristos, prin patima și crucea lui să fim duși la slava învierii. Prin același Cristos, Domnul nostru. Amin." },
    { id: "coronita-milostivirii", g: "rc", s: "ercis", t: "Coronița Milostivirii Divine (Rozariul Îndurării)",
      x: "Se rostește cu o coroniță de Rozariu, de preferat la ora 15:00, Ceasul Milostivirii.\n\nLa început: Tatăl nostru, o Bucură-te, Marie și Crezul Apostolic.\n\nDECADA 1\nPe bobul mare (o dată):\nPărinte veșnic, îți ofer Trupul și Sângele, Sufletul și Dumnezeirea prea iubitului tău Fiu, Domnul nostru Isus Cristos, ca ispășire pentru păcatele noastre și ale lumii întregi.\n\nPe fiecare dintre cele zece bobițe (de zece ori):\nPentru dureroasa lui patimă, ai milă de noi și de lumea întreagă.\n@@tk 1\n\nDECADA 2\nPe bobul mare (o dată):\nPărinte veșnic, îți ofer Trupul și Sângele, Sufletul și Dumnezeirea prea iubitului tău Fiu, Domnul nostru Isus Cristos, ca ispășire pentru păcatele noastre și ale lumii întregi.\n\nPe fiecare dintre cele zece bobițe (de zece ori):\nPentru dureroasa lui patimă, ai milă de noi și de lumea întreagă.\n@@tk 2\n\nDECADA 3\nPe bobul mare (o dată):\nPărinte veșnic, îți ofer Trupul și Sângele, Sufletul și Dumnezeirea prea iubitului tău Fiu, Domnul nostru Isus Cristos, ca ispășire pentru păcatele noastre și ale lumii întregi.\n\nPe fiecare dintre cele zece bobițe (de zece ori):\nPentru dureroasa lui patimă, ai milă de noi și de lumea întreagă.\n@@tk 3\n\nDECADA 4\nPe bobul mare (o dată):\nPărinte veșnic, îți ofer Trupul și Sângele, Sufletul și Dumnezeirea prea iubitului tău Fiu, Domnul nostru Isus Cristos, ca ispășire pentru păcatele noastre și ale lumii întregi.\n\nPe fiecare dintre cele zece bobițe (de zece ori):\nPentru dureroasa lui patimă, ai milă de noi și de lumea întreagă.\n@@tk 4\n\nDECADA 5\nPe bobul mare (o dată):\nPărinte veșnic, îți ofer Trupul și Sângele, Sufletul și Dumnezeirea prea iubitului tău Fiu, Domnul nostru Isus Cristos, ca ispășire pentru păcatele noastre și ale lumii întregi.\n\nPe fiecare dintre cele zece bobițe (de zece ori):\nPentru dureroasa lui patimă, ai milă de noi și de lumea întreagă.\n@@tk 5\n\nLa sfârșit (de trei ori):\nSfinte Dumnezeule, Sfinte tare, Sfinte fără de moarte, ai milă de noi și de lumea întreagă.\n\nÎncheiere (la alegere):\nO, Sânge și Apă, care ai țâșnit din Inima lui Isus ca izvor de milostivire pentru noi, în tine mă încred!" },
    { id: "crezul-apostolic", g: "rc", s: "cred", t: "Crezul Apostolic",
      x: "Cred în Dumnezeu Tatăl atotputernicul, creatorul cerului și al pământului.\n\nȘi în Isus Cristos, unicul său Fiu, Domnul nostru, care a fost conceput de la Duhul Sfânt, născut din Fecioara Maria, a pătimit sub Ponțiu Pilat, a fost răstignit, a murit și a fost îngropat. A coborât în iad, a treia zi a înviat din morți, s-a înălțat la cer, șade de-a dreapta lui Dumnezeu Tatăl atotputernicul, de unde va veni să judece viii și morții.\n\nCred în Duhul Sfânt, în Sfânta Biserică Catolică, în comuniunea sfinților, în iertarea păcatelor, în învierea trupului și în viața veșnică. Amin." },
    { id: "ingerul-pazitor", g: "rc", s: "cath", t: "Îngerul păzitor",
      x: "Îngerul lui Dumnezeu, care ești păzitorul meu, pe mine, pe care pietatea cerească te-a încredințat, luminează-mă, păzește-mă, condu-mă și mă îndrumă. Amin." },
    { id: "vino-duhule", g: "rc", s: "ercis", t: "Vino, Duhule Sfânt",
      x: "Vino, Duhule Sfânt, umple inimile credincioșilor tăi și aprinde în ei focul iubirii tale. Trimite Duhul tău și toate se vor crea, și vei înnoi fața pământului.\n\nSă ne rugăm. Dumnezeule, care ai învățat inimile credincioșilor prin lumina Duhului Sfânt, dă-ne ca în același Duh să gustăm ce este drept și să ne bucurăm mereu de mângâierea lui. Prin Cristos, Domnul nostru. Amin." },
    { id: "sf-mihail", g: "rc", s: "ercis", t: "Sfinte Arhanghele Mihaile",
      x: "Sfinte Arhanghele Mihaile, apără-ne în luptă, fii ajutorul nostru împotriva răutății și a capcanelor diavolului. Dumnezeu să-l pedepsească, o cerem cu umilință, iar tu, căpetenia oștirilor cerești, cu puterea lui Dumnezeu, pe Satana și pe ceilalți duhuri rele, care umblă prin lume spre pierzarea sufletelor, aruncă-i în iad. Amin." },
    { id: "instrument-pace", g: "rc", s: "ercis", t: "Doamne, fă-mă instrument al păcii tale",
      x: "Doamne, fă din mine un instrument al păcii tale: unde este ură, să pun iubire; unde este ofensă, să pun iertare; unde este discordie, să pun unire; unde este îndoială, să pun credință; unde este disperare, să pun speranță; unde sunt umbre, să pun lumină; unde este tristețe, să pun bucurie.\n\nO, Maestre, fă să nu caut atât să fiu consolat, cât să consolez; să fiu înțeles, cât să înțeleg; să fiu iubit, cât să iubesc. Căci dăruind se primește, iertând se iartă, murind se învie la viața veșnică. Amin." },
    { id: "binecuvantare-masa", g: "rc", s: "ercis", t: "Binecuvântarea mesei",
      x: "Binecuvântează, Doamne, pe noi și aceste daruri pe care le vom primi din bunătatea ta, prin Cristos, Domnul nostru. Amin." },
    { id: "multumire-masa", g: "rc", s: "ercis", t: "Mulțumire după masă",
      x: "Îți mulțumim, Doamne, pentru toate binefacerile tale, tu care trăiești și domnești în vecii vecilor. Amin." },
    { u: E + "euharistia-centrul-vietii-mele/rugaciuni-de-pregatire-la-sfanta-liturghie", s: "ercis", t: "Rugăciuni de pregătire la Sfânta Liturghie (rit latin)" },
    { u: E + "euharistia-centrul-vietii-mele/randuiala-sfintei-liturghii", s: "ercis", t: "Rânduiala Sfintei Liturghii (rit latin)" },
    { u: E + "euharistia-centrul-vietii-mele/adoratii-euharistice", s: "ercis", t: "Adorații euharistice" },
    { h: "Litanii" },
    { id: "lit-sacram-inima", u: E + "laudati-l-pe-domnul-in-psalmi-imnuri-cantari-spirituale-si-litanii/litanii", sec: "LITANIA ÎN CINSTEA INIMII PREASFINTE A LUI ISUS", s: "ercis", t: "Litania în cinstea Inimii Preasfinte a lui Isus" },
    { id: "lit-lat-inima", u: E + "laudati-l-pe-domnul-in-psalmi-imnuri-cantari-spirituale-si-litanii/litanii", sec: "LITANIAE DE SACRATISSIMO COR IESU", s: "ercis", t: "Litania Preasfintei Inimi a lui Isus (în latină)" },
    { id: "lit-sacrament", u: E + "laudati-l-pe-domnul-in-psalmi-imnuri-cantari-spirituale-si-litanii/litanii", sec: "LITANIA ÎN CINSTEA PREASFÂNTULUI SACRAMENT", s: "ercis", t: "Litania în cinstea Preasfântului Sacrament" },
    { id: "lit-sange", u: E + "laudati-l-pe-domnul-in-psalmi-imnuri-cantari-spirituale-si-litanii/litanii", sec: "LITANIA ÎN CINSTEA PREASFÂNTULUI SÂNGE", s: "ercis", t: "Litania în cinstea Preasfântului Sânge" },
    { id: "lit-nume", u: E + "laudati-l-pe-domnul-in-psalmi-imnuri-cantari-spirituale-si-litanii/litanii", sec: "LITANIA PREASFÂNTULUI NUME AL LUI ISUS", s: "ercis", t: "Litania Preasfântului Nume al lui Isus" },
    { id: "lit-lat-nume", u: E + "laudati-l-pe-domnul-in-psalmi-imnuri-cantari-spirituale-si-litanii/litanii", sec: "LITANIAE DE SACRATISSIMO NOMINE IESU", s: "ercis", t: "Litania Preasfântului Nume al lui Isus (în latină)" },
    { id: "lit-duh", u: E + "laudati-l-pe-domnul-in-psalmi-imnuri-cantari-spirituale-si-litanii/litanii", sec: "LITANIA DUHULUI SFÂNT", s: "ercis", t: "Litania Duhului Sfânt" },
    { id: "lit-lat-duh", u: E + "laudati-l-pe-domnul-in-psalmi-imnuri-cantari-spirituale-si-litanii/litanii", sec: "INVOCATIONES SANCTI SPIRITUS", s: "ercis", t: "Invocațiile Duhului Sfânt (în latină)" },
    { id: "lit-lauretana", u: E + "laudati-l-pe-domnul-in-psalmi-imnuri-cantari-spirituale-si-litanii/litanii", sec: "LITANIA LAURETANĂ", s: "ercis", t: "Litania Lauretană" },
    { id: "lit-lat-lauretana", u: E + "laudati-l-pe-domnul-in-psalmi-imnuri-cantari-spirituale-si-litanii/litanii", sec: "LITANIAE LAURETANAE", s: "ercis", t: "Litania Lauretană (în latină)" },
    { id: "lit-iosif", u: E + "laudati-l-pe-domnul-in-psalmi-imnuri-cantari-spirituale-si-litanii/litanii", sec: "LITANIA ÎN CINSTEA SFÂNTULUI IOSIF", s: "ercis", t: "Litania în cinstea Sfântului Iosif" },
    { id: "lit-lat-iosif", u: E + "laudati-l-pe-domnul-in-psalmi-imnuri-cantari-spirituale-si-litanii/litanii", sec: "LITANIAE DE SANCTI JOSEPH", s: "ercis", t: "Litania Sfântului Iosif (în latină)" },
    { id: "lit-sfinti", u: E + "laudati-l-pe-domnul-in-psalmi-imnuri-cantari-spirituale-si-litanii/litanii", sec: "LITANIA TUTUROR SFINȚILOR", s: "ercis", t: "Litania tuturor sfinților" },
    { h: "Alte rugăciuni" },
    { grp: "Novene", tk: 9, u: E + "cu-isus-in-timpul-anului-liturgic/novena-de-pregatire-pentru-solemnitatea-nasterii-domnului", s: "ercis", t: "Novena de pregătire pentru Nașterea Domnului" },
    { u: E + "maria-este-mama-noastra/rugaciuni-in-cinstea-sfintei-fecioare-maria", s: "ercis", t: "Rugăciuni în cinstea Sfintei Fecioare Maria" },
    { u: C + "rugaciuni-si-invataturi/", s: "cred", t: "Rugăciuni și învățături ale Catehismului romano-catolic" },
    { u: C + "cercetarea-constiintei/", s: "cred", t: "Cercetarea conștiinței" },
    { u: M + "copii.html", s: "cath", t: "Rugăciuni pentru copii" },
    { u: M + "soti.html", s: "cath", t: "Rugăciuni pentru soți" },
    { u: M + "biserica.html", s: "cath", t: "Rugăciuni pentru Biserică" },
    { u: M + "diverse.html", s: "cath", t: "Rugăciuni pentru diverse ocazii" }
  ];
  /* ---------- v471: Novene (folder după rugăciuni) + bife salvate pe telefon ---------- */
  // v472: doar novene publicate pe site-uri catolice; textul se citește pe site, bifele sunt în NIKA
  [["iosif-ercis", "Novena Sfântului Iosif", "ercis.ro", "https://ercis.ro/rugaciuni/preces/cu-isus-in-timpul-anului-liturgic/sfantul-iosif"],
   ["iosif-gc", "Novena Sfântului Iosif (greco-catolic.ro)", "greco-catolic.ro", "https://www.greco-catolic.ro/old/rugaciuni0a42.html?autor=calea&id=5"],
   ["anton", "Novena Sfântului Anton", "parohsfamilie.ro", "https://parohsfamilie.ro/rugaciuni/novena-sf-anton/"],
   ["tamaduitoarea", "Novenă către Maria, Tămăduitoarea Bolnavilor", "ercis.ro", "http://ercis.ro/actualitate/viata202204.asp?id=202204113"],
   ["vocatii", "Novenă de rugăciune pentru vocații", "ercis.ro", "http://ercis.ro/actualitate/viata202104.asp?id=202104038"],
   ["maica-domnului", "Novenă în cinstea Maicii Domnului", "ercis.ro", "https://ercis.ro/actualitate/viata201905.asp?id=201905104"]
  ].forEach(n => ITEMS.push({ id: "novena-" + n[0], s: "cath", t: n[1], grp: "Novene", tk: 9, site: n[2], link: n[3], x: "Textul novenei: " + n[3] }));
  // v473: catalog praymorenovenas.com (site catolic, texte în engleză): "titlu|pagina"
  ["Crăciun|christmas-novena","Crăciun, pentru copii|christmas-novena-for-children","Crăciun, de la Sf. Andrei|st-andrew-christmas-novena","Duhul Sfânt|novena-to-the-holy-spirit","Milostivirea Divină|divine-mercy-novena","Inima lui Isus|novena-to-the-sacred-heart-of-jesus","Trupul și Sângele Domnului|corpus-christi-novena","Cristos Regele|christ-king-novena","Sfânta Treime|holy-trinity-novena","Dumnezeu Tatăl|novena-to-god-the-father","Sfânta Față a lui Isus|novena-to-the-holy-face-of-jesus","Isus Înviat|novena-to-the-risen-jesus","Paște|easter-novena","Înălțarea Domnului|ascension-novena","Schimbarea la Față|transfiguration-novena","Înălțarea Sfintei Cruci|exaltation-holy-cross-novena","Sfânta Familie|holy-family-novena","Pruncul Isus din Praga|the-infant-jesus-novena","Neprihănita Zămislire|immaculate-conception-novena","Ridicarea la Cer a Mariei|assumption-novena","Nașterea Mariei|nativity-of-the-blessed-virgin-mary-novena","Buna Vestire|annunciation-novena","Vizitațiunea|visitation-novena","Maria, Născătoare de Dumnezeu|mary-mother-of-god-novena","Inima Neprihănită a Mariei|novena-immaculate-heart-mary","Maria care dezleagă nodurile|mary-undoer-knots-novena","Maica Domnului de la Fatima|novena-our-lady-fatima","Maica Domnului de la Lourdes|our-lady-of-lourdes-novena","Maica Domnului din Guadalupe|our-lady-of-guadalupe-novena","Maica Domnului de pe Carmel|our-lady-of-mount-carmel-novena","Maica Ajutorului Neîncetat|our-lady-of-perpetual-help-novena","Maica Domnului a Rozariului|our-lady-of-the-rosary-novena","Maica Îndurerată|our-lady-of-sorrows-novena","Maica Sfatului Bun|lady-good-counsel-novena","Maica Domnului de la Częstochowa|our-lady-of-czestochowa-novena","Maria, Ajutorul creștinilor|mary-help-christians-novena","Îngerul Păzitor|guardian-angel-novena","Sf. Arhanghel Mihail|st-michael-archangel-novena","Sf. Arhanghel Gabriel|st-gabriel-the-archangel-novena","Sf. Arhanghel Rafael|st-raphael-the-archangel-novena","Sf. Iosif|st-joseph-novena","Sf. Iosif Muncitorul|st-joseph-the-worker-novena","Sfinții Ioachim și Ana|saints-joachim-and-anne-novena","Sf. Ana|st-anne-novena","Sf. Ioan Botezătorul|saint-john-the-baptist-novena","Sfinții Petru și Paul|novena-to-saints-peter-and-paul","Sf. Andrei|st-andrew-novena","Sf. Ioan Apostolul|st-john-the-apostle","Sf. Maria Magdalena|st-mary-magdalene-novena","Sf. Anton de Padova|st-anthony-of-padua-novena","Sf. Rita|st-rita-novena-2","Sf. Iuda Tadeu|st-jude-novena","Sf. Benedict|st-benedict-novena","Sf. Scolastica|st-scholastica-novena","Sf. Francisc de Assisi|st-francis-assisi-novena","Sf. Clara|st-clare-novena","Sf. Dominic|st-dominic-novena","Sf. Augustin|st-augustine-novena","Sf. Monica|st-monica-novena","Sf. Ambrozie|saint-ambrose-novena","Sf. Ieronim|st-jerome-novena","Sf. Grigore cel Mare|st-gregory-the-great-novena","Sf. Vasile cel Mare|st-basil-the-great-novena","Sf. Ioan Gură de Aur|st-john-chrysostom-novena","Sf. Nicolae|st-nicholas-novena","Sf. Gheorghe|st-george-novena","Sf. Cristofor|st-christopher-novena","Sf. Ciprian|st-cyprian-novena","Sf. Lucia|st-lucy-novena","Sf. Agata|st-agatha-novena","Sf. Agnes|st-agnes-novena","Sf. Cecilia|st-cecilia-novena","Sf. Barbara|st-barbara-novena","Sf. Ecaterina de Siena|st-catherine-of-siena-novena","Sf. Tereza de Avila|st-teresa-avila-novena","Sf. Ioan al Crucii|st-john-of-the-cross-novena","Sf. Tereza a Pruncului Isus|st-therese-novena","Sf. Toma de Aquino|st-thomas-aquinas-novena","Sf. Ignațiu de Loyola|st-ignatius-of-loyola-novena","Sf. Filip Neri|st-philip-neri-novena","Sf. Vincențiu de Paul|st-vincent-de-paul-novena","Sf. Alfons de Liguori|st-alphonsus-novena","Sf. Ioan Maria Vianney|st-john-vianney-novena","Sf. Ioan Bosco|st-john-bosco-novena","Sf. Dominic Savio|st-dominic-savio-novena","Sf. Bernadeta|st-bernadette-novena","Sf. Gerard|novena-to-saint-gerard","Sf. Peregrin|st-peregrine-novena","Sf. Dimfna|st-dymphna-novena","Sf. Filomena|st-philomena-novena","Sf. Maria Goretti|novena-st-maria-goretti","Sf. Gemma Galgani|st-gemma-galgani-novena","Sf. Maximilian Kolbe|st-maximilian-kolbe-novena","Sf. Edith Stein|st-edith-stein-novena","Sf. Padre Pio|novena-to-padre-pio","Sf. Tereza de Calcutta|novena-st-mother-teresa-calcutta","Sf. Ioan al XXIII-lea|pope-st-john-xxiii-novena","Sf. Paul al VI-lea|pope-st-paul-vi-novena","Sf. Ioan Paul al II-lea|st-john-paul-ii-novena","Sf. Carlo Acutis|carlo-acutis-novena","Sf. Pier Giorgio Frassati|pier-giorgio-frassati-novena","Sf. Charbel|st-charbel-novena","Sf. Martin de Porres|st-martin-de-porres-novena","Sf. Ioana d’Arc|st-joan-of-arc-novena","Toți Sfinții|saints-day-novena","Sufletele răposaților|souls-day-novena","Sufletele din Purgator|novena-for-the-holy-souls-in-purgatory","Cei 14 sfinți ajutători|14-holy-helpers-novena","Pentru bolnavi|novena-to-heal-the-sick","Pentru bolnavii de cancer|novena-for-cancer","Pentru boli cronice|novena-for-chronic-illness","Împotriva anxietății|novena-to-help-overcome-anxiety","Împotriva depresiei|novena-for-depression","Împotriva fricii|novena-against-fear","Pentru vindecare sufletească|novena-for-emotional-healing","Pentru iertare|forgiveness-novena","Pentru speranță|novena-for-hope","Pentru curaj|novena-for-courage","Pentru discernământ|novena-for-discernment","Pentru convertire|novena-for-conversion","Pentru căsătorie|novena-for-marriage","Pentru găsirea unui soț sau a unei soții|novena-to-find-a-spouse","Pentru vindecarea familiei|novena-for-family-healing","Pentru cupluri care își doresc un copil|novena-for-couples-hoping-to-conceive","Pentru o sarcină și naștere cu bine|novena-for-safe-pregnancy-and-delivery","Pentru nepoți|novena-for-grandchildren","Pentru bunici|novena-for-grandparents","Pentru studenți|novena-for-students","Pentru examene|novena-for-exams","Pentru găsirea unui loc de muncă|novena-to-find-a-job","Pentru ajutor financiar|novena-for-financial-help","Pentru eliberare de dependențe|novena-for-addiction-recovery","Pentru preoți|novena-for-priests","Pentru Papa|novena-for-the-pope","Pentru vocații la preoție|novena-for-vocations-to-the-priesthood","Pentru parohie|novena-for-the-parish","Pentru cei răposați|novena-for-the-dead","Pentru vremuri grele|the-novena-for-difficult-times"].map(x => x.split("|")).sort((a, b) => a[0].localeCompare(b[0], "ro"))
    .forEach(n => { const u = "https://www.praymorenovenas.com/" + n[1]; ITEMS.push({ id: "novena-en-" + n[1], s: "cath", t: n[0], grp: "Novene în engleză", tk: 9, site: "praymorenovenas.com (în engleză)", link: u, x: "Textul novenei: " + u }); });
  ITEMS.forEach(p => { if (p.rz || p.id === "coronita-milostivirii") p.tk = 5; });

  const tkKey = p => "nika_tk_" + p.id;
  const today = () => new Date().toDateString();
  function ticks(p) {
    let o = null; try { o = JSON.parse(localStorage.getItem(tkKey(p)) || "null"); } catch (e) { }
    if (!o || !Array.isArray(o.v)) return [];
    if (p.tk === 5 && o.v.filter(Boolean).length === 5 && o.d !== today()) return [];   // rozariu terminat într-o altă zi: se începe curat
    return o.v;
  }
  const count = p => ticks(p).filter(Boolean).length;
  function setTick(p, i) {
    const v = ticks(p).slice(); if (i < 0) v.length = 0; else v[i] = !v[i];
    try {
      localStorage.setItem(tkKey(p), JSON.stringify({ v, d: today() }));
      if (v.some(Boolean) && v.filter(Boolean).length < p.tk) localStorage.setItem("nika_tk_last", p.id);
      else if (localStorage.getItem("nika_tk_last") === p.id) localStorage.removeItem("nika_tk_last");
    } catch (e) { try { window.NikaApp.toast("Bifa nu a putut fi salvată pe acest telefon."); } catch (x) { } }
  }
  const unit = p => p.tk === 5 ? "Decada" : "Ziua";
  const tkBtn = (p, i, label) => { const on = !!ticks(p)[i]; return `<button type="button" class="rg-tk" data-rg="tick" data-i="${i}" aria-pressed="${on}"><b aria-hidden="true">${on ? "✓" : ""}</b>${label}</button>`; };
  const tracker = p => `<div class="rg-trk"><p><span class="rg-n">${count(p)}</span> din ${p.tk} ${p.tk === 5 ? "decade" : "zile"} bifate</p><div>${Array.from({ length: p.tk }, (_, i) => tkBtn(p, i, unit(p) + " " + (i + 1))).join("")}</div><button type="button" class="rg-back" data-rg="tkreset">Ia de la capăt</button></div>`;
  // v475: la Rozariu și la Coronița Milostivirii bifa nu mai e sus, ci la sfârșitul fiecărei decade; sus/jos rămâne doar contorul și „Ia de la capăt”.
  const tkEnd = (p, i) => `<div class="rg-tkend">${tkBtn(p, i, "Am încheiat decada " + (i + 1))}</div>`;
  const trackerSum = p => `<div class="rg-trk rg-trk-sum"><p><span class="rg-n">${count(p)}</span> din ${p.tk} decade bifate</p><button type="button" class="rg-back" data-rg="tkreset">Ia de la capăt</button></div>`;
  const novBody = p =>`<p>Se începe: <b>${esc(p.nov[2])}</b>. Schema zilelor este alcătuită pentru NIKA și nu înlocuiește textul tradițional al novenei.</p>` + NZ.map((z, k) => `<h3>Ziua ${k + 1} · ${z[0]}</h3>` + novDay(p.nov, k).split("\n").map(l => `<p>${esc(l)}</p>`).join("") + tkBtn(p, k, "Am rostit ziua " + (k + 1))).join("");
  function paintTicks(p) {
    const v = ticks(p);
    document.querySelectorAll(".rg-tk").forEach(b => { const on = !!v[+b.dataset.i]; b.setAttribute("aria-pressed", on); b.firstChild.textContent = on ? "✓" : ""; });
    document.querySelectorAll(".rg-n").forEach(n => { n.textContent = count(p); });
  }

  ITEMS.forEach((p, i) => { if (p.h || p.ext) return; if (!p.id) p.id = "r-" + String(p.u || i).split(/[?#]/)[0].split("/").filter(Boolean).pop().replace(/\.html?$/, "").replace(/[^A-Za-z0-9_-]/g, "-").slice(0, 70); if (p.u) p.src = p.u; });
  const PRAYERS = ITEMS.filter(p => !p.h && !p.ext);   // toate se deschid în aplicație (cele cu link: textul e adus prin /rugaciuni-text)
  const mem = new Map(), errs = new Map(), CACHE_V = 1;

  const st = { open: null, size: 18, y: 0 };
  try { const v = parseInt(localStorage.getItem("nika_rg_size"), 10); if (v >= 14 && v <= 30) st.size = v; } catch (e) { }

  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const safe = u => /^https:\/\//i.test(u) ? u : "#";
  const paint = () => { try { window.NikaApp.rerender(); } catch (e) { } };
  const arrow = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>';
  const ext0 = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>';

  function srcOf(p) { const s = SRC[p.s] || SRC.ercis; return { n: s.n, u: p.src || s.u }; }

  // Textul Sfintei Liturghii (greco-catolic.ro) începe cu data, sfântul zilei și meniul: se pornește direct de la primul „Preotul:”.
  const cut = (p, t) => { t = String(t); if (p && p.s === "todea") { const m = t.search(/^\s*Preot(ul)?\s*:/im); if (m > 0) return t.slice(m).trim(); } return t; };
  const body = (x, mys, tkp) => { let inMys = !!mys, dec = -1; const endDec = () => { if (!tkp || dec < 0) return ""; const h = tkEnd(tkp, dec); dec = -1; return h; };
    const out = String(x).split(/\n+/).map(l => l.trim()).filter(Boolean).map(l => {
    const mk = tkp && l.match(/^@@tk\s+(\d)$/); if (mk) return tkEnd(tkp, +mk[1] - 1);
    if (tkp && mys && /^Sursa textelor biblice/i.test(l)) { const h = endDec(); return h + `<p>${esc(l)}</p>`; }
    if (tkp && mys && inMys && /^[1-5]\.\s/.test(l)) { const h = endDec(); dec = parseInt(l, 10) - 1; return h + `<p class="rg-mys">${esc(l)}</p>`; }
    const cap = l.length < 70 && l === l.toUpperCase() && /[A-ZĂÂÎȘȚ]/.test(l);
    if (cap) { if (/^MISTERELE DE\b/.test(l)) { inMys = true; return `<h3>${esc(l)}</h3>`; } return inMys ? `<h3 class="rg-exp">${esc(l)}</h3>` : `<h3>${esc(l)}</h3>`; }
    if (inMys && /^[1-5]\.\s/.test(l)) return `<p class="rg-mys">${esc(l)}</p>`;
    const bib = l.match(/^Lectura biblică:\s*(.+?)\s*[—–-]\s*https?:\/\//i);
    if (bib) return `<div class="rg-bible" data-bible-ref="${esc(bib[1].trim())}"><p class="rg-bible-loading">Se încarcă textul biblic din VBRC2020…</p></div>`;
    // Dialogul preot–strană: „Preotul:” roșu și cuvintele lui bold negru; „Noi:” devine „Strana:”, iar răspunsurile sunt cu litere normale.
    const mp = l.match(/^(Preot(?:ul)?)\s*:\s*(.*)$/i);
    if (mp) return `<p class="rg-pr"><span class="rg-lab">Preotul:</span> <b>${esc(mp[2])}</b></p>`;
    const mn = l.match(/^(?:Noi|Poporul|Strana)\s*:\s*(.*)$/i);
    if (mn) return `<p class="rg-no"><span class="rg-lab-s">Strana:</span> ${esc(mn[1])}</p>`;
    const cls = "";
    const safeLine = esc(l).replace(/(https:\/\/[^\s]+)/g, '<a href="$1" target="_blank" rel="noopener noreferrer">Deschide textul biblic</a>'); return `<p${cls}>${safeLine}</p>`;
  }); return out.join("") + endDec(); };

  // Reutilizează endpoint-ul /lectura-text folosit de Poveștile NIKA, care livrează VBRC2020.
  async function loadRosaryBible() {
    const root = document.getElementById("rg-body");
    if (!root || !root.querySelector(".rg-bible")) return;
    const blocks = Array.from(root.querySelectorAll(".rg-bible:not([data-loaded='1'])"));
    await Promise.all(blocks.map(async block => {
      const ref = block.getAttribute("data-bible-ref") || "";
      block.dataset.loaded = "1";
      try {
        const response = await fetch("/lectura-text?f=6&ref=" + encodeURIComponent(ref), { headers: { "accept": "application/json" } });
        const data = response.ok ? await response.json() : null;
        const verses = data && Array.isArray(data.verses) ? data.verses : [];
        if (!verses.length) {
          block.textContent = "Textul biblic nu a putut fi încărcat. Verifică conexiunea și reîncearcă.";
          block.dataset.loaded = "0";
          return;
        }
        const label = document.createElement("p");
        label.className = "rg-bible-version";
        label.textContent = "Text biblic · " + (data.versiune || "VBRC2020");
        block.replaceChildren(label);
        verses.forEach(v => {
          const line = document.createElement("p");
          line.className = "rg-bible-verse";
          const number = document.createElement("sup");
          number.textContent = String(v.v || "");
          const text = document.createElement("span");
          text.textContent = String(v.t || "");
          line.append(number, document.createTextNode(" "), text);
          block.appendChild(line);
        });
        const source = document.createElement("p");
        source.className = "rg-bible-source";
        source.textContent = "Sursa: Biblia Romano-Catolică 2020 (VBRC2020), Bible.com / YouVersion.";
        block.appendChild(source);
      } catch (e) {
        block.textContent = "Nu s-a putut încărca pasajul biblic. Încearcă din nou când ai conexiune.";
        block.dataset.loaded = "0";
      }
    }));
  }

  /* ---------- Psaltirea: text în aplicație ---------- */
  const SLAVE = ["Slava întâi", "Slava a doua", "Slava a treia"];
  const GLORY = ["Slavă Tatălui și Fiului și Sfântului Duh, și acum și pururea și în vecii vecilor. Amin.", "Aliluia, aliluia, aliluia, slavă Ție, Dumnezeule. (de trei ori)", "Doamne, miluiește. (de trei ori)"];
  function psSeg(x) {
    const arr = Array.isArray(x), n = arr ? x[0] : x, a = arr ? x[1] : 1, b = arr ? x[2] : 9999;
    const all = ((window.NIKA_PSALTIRE || {}).p || {})[n] || [];
    return { n, a, part: arr, vs: all.slice(a - 1, b) };
  }
  const psName = n => n === 151 ? "Psalmul 151 (în afara numărului)" : "Psalmul " + n;
  const psHead = sg => psName(sg.n) + (sg.part ? " · versetele " + sg.a + "–" + (sg.a + sg.vs.length - 1) : "");
  function psBody(p) {
    if (!window.NIKA_PSALTIRE) return `<p class="rg-load">Textul psalmilor nu s-a încărcat. Închide și redeschide aplicația.</p>`;
    const vs = sg => sg.vs.map((t, i) => `<p class="rg-ps-v"><sup>${sg.a + i}</sup> ${esc(t)}</p>`).join("");
    if (p.ps.n) return vs(psSeg(p.ps.n));
    return KATH[p.ps.k].map((st, i) => `<h3 class="rg-ps-slava">${SLAVE[i]}</h3>` + st.map(x => { const sg = psSeg(x); return `<h3 class="rg-ps-h">${esc(psHead(sg))}</h3>` + vs(sg); }).join("") + GLORY.map(g => `<p class="rg-ps-gl">${esc(g)}</p>`).join("")).join("");
  }
  function psPlain(p) {
    if (!window.NIKA_PSALTIRE) return "";
    const one = sg => psHead(sg) + "\n" + sg.vs.map((t, i) => (sg.a + i) + ". " + t).join("\n");
    if (p.ps.n) return one(psSeg(p.ps.n));
    return KATH[p.ps.k].map((st, i) => SLAVE[i].toUpperCase() + "\n\n" + st.map(x => one(psSeg(x))).join("\n\n") + "\n\n" + GLORY.join("\n")).join("\n\n");
  }

  function reader(p) {
    if (p.rz) setTimeout(loadRosaryBible, 0);
    const s = srcOf(p);
    const pre = !p.x && (window.NIKA_RUG_DATA || {})[p.id];
    const inner = p.link ? `<p><a class="rg-back" href="${esc(safe(p.link))}" target="_blank" rel="noopener noreferrer">Deschide textul pe ${esc(p.site)}</a></p><p class="rg-load">După ce rostești ziua, întoarce-te aici și bifeaz-o.</p>` : p.ps ? psBody(p) : p.x ? body(p.x, p.rz, p.tk === 5 ? p : null) : pre ? body(cut(p, pre)) : (mem.has(p.id) ? body(cut(p, mem.get(p.id))) : errs.has(p.id) ? errHtml(p) : `<p class="rg-load">Se încarcă…</p>`);
    return `<section class="rg rg-read">
      <div class="rg-bar">
        <button class="rg-back" data-rg="back" aria-label="Înapoi la rugăciuni">← Rugăciuni</button>
        <button class="rg-share" data-rg="share" aria-label="Distribuie rugăciunea"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.6" y1="13.5" x2="15.4" y2="17.5"/><line x1="15.4" y1="6.5" x2="8.6" y2="10.5"/></svg></button>
        <span class="rg-sz"><button data-rg="smaller" aria-label="Litere mai mici">A−</button><button data-rg="bigger" aria-label="Litere mai mari">A+</button></span>
      </div>
      <article class="card rg-txt" style="font-size:${st.size}px">
        ${p.g ? `<span class="rg-tag">${p.g === "gc" ? "Greco-catolic" : "Romano-catolic"}</span>` : ""}
        <h2>${esc(p.t)}</h2>${p.tk && p.tk !== 5 ? tracker(p) : ""}<div id="rg-body">${inner}</div>${p.tk === 5 ? trackerSum(p) : ""}
      </article>
      ${p.link ? "" : `<p class="rg-src">Preluat de pe <a href="${esc(safe(s.u))}" target="_blank" rel="noopener">${esc(s.n)}</a></p>`}
    </section>`;
  }

  const errHtml = p => `<p>Nu am putut încărca textul acum.</p><p class="rg-load">${esc(errs.get(p.id) || "")}</p>
    <p><button class="rg-back" data-rg="retry">Încearcă din nou</button></p>
    <p><a href="${esc(safe(p.u))}" target="_blank" rel="noopener">Deschide pagina pe site</a></p>`;

  async function get(u) {
    const ac = new AbortController(), t = setTimeout(() => ac.abort(), 25000);
    try {
      const r = await fetch("/rugaciuni-text?u=" + encodeURIComponent(u), { signal: ac.signal });
      const j = await r.json().catch(() => null);
      if (r.ok && j && j.text) return { text: j.text };
      return { err: j && j.error ? j.error + (j.detail ? " (" + j.detail + ")" : "") : "Serverul a răspuns cu eroare " + r.status + " (funcția /rugaciuni-text nu e urcată?)" };
    } catch (e) { return { err: e && e.name === "AbortError" ? "Răspunsul a durat prea mult." : "Fără conexiune la server." }; }
    finally { clearTimeout(t); }
  }


  const norm = t => String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/\s+/g, " ").trim();
  const isHead = l => { const t = l.trim(); return t.length > 6 && t.length < 90 && t === t.toUpperCase() && /^(LITANIA|LITANIAE|INVOCATIONES)\b/.test(norm(t)); };
  function section(raw, name) {
    const lines = String(raw).split(/\n/), want = norm(name); let a = -1, b = lines.length;
    for (let i = 0; i < lines.length; i++) if (isHead(lines[i]) && norm(lines[i]) === want) { a = i; break; }
    if (a < 0) return "";
    for (let i = a + 1; i < lines.length; i++) { const t = lines[i].trim(); if (isHead(t) || /^(Cuprins|←|Novena de pregătire)/.test(t)) { b = i; break; } }
    return lines.slice(a + 1, b).join("\n").trim();
  }

  function sectionC(raw, name) {
    const lines = String(raw).split(/\n/), want = norm(name), stop = new Set(CEAS_STOP.map(norm));
    let best = "";
    for (let i = 0; i < lines.length; i++) {
      if (norm(lines[i]) !== want) continue;
      let b = lines.length;
      for (let j = i + 1; j < lines.length; j++) { if (stop.has(norm(lines[j]))) { b = j; break; } }
      const t = lines.slice(i + 1, b).join("\n").trim();
      if (t.length > best.length) best = t;
    }
    return best;
  }

  async function load(p) {
    if (p.x || p.ps || mem.has(p.id)) return;
    errs.delete(p.id);
    const pre = (window.NIKA_RUG_DATA || {})[p.id];   // text pre-încărcat în pachet (tools/build-rugaciuni.mjs)
    if (pre) { mem.set(p.id, pre); const el0 = document.getElementById("rg-body"); if (st.open === p.id && el0) el0.innerHTML = body(cut(p, pre)); return; }
    let txt = "";
    try { txt = localStorage.getItem("nika_rg_" + p.id + "_" + CACHE_V) || ""; } catch (e) { }
    if (!txt) {
      let r = await get(p.u);
      if (!r.text) r = await get(p.u);   // o a doua încercare
      if (r.text) {
        txt = p.sec ? (p.ceas ? sectionC(r.text, p.sec) : section(r.text, p.sec)) : r.text;
        if (!txt) { errs.set(p.id, p.ceas ? "Nu am găsit această slujbă în pagină." : "Nu am găsit această litanie în pagină."); }
        try { if (txt.length < 400000) localStorage.setItem("nika_rg_" + p.id + "_" + CACHE_V, txt); } catch (e) { }
      } else if (!r.text) errs.set(p.id, r.err || "Eroare necunoscută");
    }
    if (txt) mem.set(p.id, txt);
    if (st.open !== p.id) return;
    const el = document.getElementById("rg-body");
    if (el) el.innerHTML = txt ? body(cut(p, txt)) : errHtml(p);
  }

  function list() {
    let alt = 0;
    const row = p => p.ext ? `<a class="rg-row${(alt++ % 2) ? " rg-lt" : ""}${p.red ? " rg-red" : ""}" href="${esc(safe(p.u))}" target="_blank" rel="noopener noreferrer"><span class="rg-t">${esc(p.t)}</span>${ext0}</a>` : `<button class="rg-row${(alt++ % 2) ? " rg-lt" : ""}${p.red ? " rg-red" : ""}" data-rg="open" data-id="${esc(p.id)}"><span class="rg-t">${esc(p.t)}</span>${p.tk && count(p) ? `<small>${count(p)}/${p.tk}</small>` : ""}${arrow}</button>`;
    const done = new Set();
    let lastId = ""; try { lastId = localStorage.getItem("nika_tk_last") || ""; } catch (e) { }
    const last = PRAYERS.find(p => p.id === lastId && count(p));
    const resume = last ? `<button class="rg-row" data-rg="open" data-id="${esc(last.id)}"><span class="rg-t">Continuă: ${esc(last.t)} · ${count(last)}/${last.tk}</span>${arrow}</button>` : "";
    const rows = ITEMS.map(p => {
      if (p.h) return `<h3 class="rg-cat">${esc(p.h)}</h3>`;
      if (!p.grp) return row(p);
      if (done.has(p.grp)) return "";
      done.add(p.grp);
      const sumLt = (alt++ % 2) ? " rg-lt" : "";
      const kids = ITEMS.filter(q => q.grp === p.grp).map(row).join("");
      return `<details class="rg-site"${st.grp === p.grp ? " open" : ""}><summary class="${sumLt.trim()}" data-rg="grp" data-grp="${esc(p.grp)}">${esc(p.grp)}</summary><div class="rg-list">${kids}</div></details>`;
    }).join("");
    const srcs = Object.values(SRC).map(s => esc(s.n)).join(", ");
    return `<section class="rg">${resume}<button class="rg-shareall" data-rg="shareall"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.6" y1="13.5" x2="15.4" y2="17.5"/><line x1="15.4" y1="6.5" x2="8.6" y2="10.5"/></svg><span>Roagă-te cu NIKA · Distribuie rugăciunile</span></button><div class="rg-list">${rows}</div><p class="rg-src">Texte preluate de pe ${srcs}. Sub fiecare rugăciune e trecută sursa ei.</p></section>`;
  }

  function html() {
    if (window.__nikaRug) { const w = PRAYERS.find(x => x.id === window.__nikaRug); window.__nikaRug = null; if (w) { st.open = w.id; st.y = 0; setTimeout(() => load(w), 0); } }
    const p = st.open && PRAYERS.find(x => x.id === st.open);
    return p ? reader(p) : list();
  }

  function link(p) {
    let base = (window.IMPREUNA_CONFIG && window.IMPREUNA_CONFIG.siteUrl) || "";
    if (!base && /^https?:$/.test(location.protocol) && !/^(localhost|127\.)/.test(location.hostname)) base = location.origin + location.pathname.replace(/index\.html$/, "");
    if (!base) base = "https://jhs.cunoasteticredinta.ro/";
    return base.replace(/\/?$/, "/") + "?rugaciune=" + encodeURIComponent(p.id);
  }

  async function share(p) {
    const txt = (p.x ? String(p.x).replace(/^@@tk\s+\d\n+/gm, "") : "") || (p.ps && psPlain(p)) || mem.get(p.id) || (window.NIKA_RUG_DATA || {})[p.id] || "";
    const say = m => { try { window.NikaApp.toast(m); } catch (e) { } };
    if (!txt) { say("Textul se încarcă încă. Încearcă peste o clipă."); return; }
    const text = p.t + "\n" + link(p) + "\n\n" + String(txt).trim() + "\n\nDin aplicația NIKA";
    const Cap = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Share;
    try {
      if (Cap) { await Cap.share({ title: p.t, text, dialogTitle: "Distribuie" }); return; }
      if (navigator.share) { await navigator.share({ title: p.t, text }); return; }
    } catch (e) { if (e && e.name === "AbortError") return; }
    try { await navigator.clipboard.writeText(text); say("Rugăciunea a fost copiată. Lipește-o unde vrei să o trimiți."); }
    catch (e) { say("Nu s-a putut distribui pe acest dispozitiv."); }
  }

  async function shareAll() {
    const say = m => { try { window.NikaApp.toast(m); } catch (e) { } };
    const text = "Roagă-te cu NIKA\n" + link({ id: "lista" }) + "\n\nRugăciuni din NIKA: rugăciuni de dimineață, Sfânta Liturghie, rugăciuni de seară, litanii, Paraclisul și multe altele, într-un singur loc.";
    const Cap = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Share;
    try {
      if (Cap) { await Cap.share({ title: "Roagă-te cu NIKA", text, dialogTitle: "Distribuie" }); return; }
      if (navigator.share) { await navigator.share({ title: "Roagă-te cu NIKA", text }); return; }
    } catch (e) { if (e && e.name === "AbortError") return; }
    try { await navigator.clipboard.writeText(text); say("Mesajul a fost copiat. Lipește-l unde vrei să-l trimiți."); }
    catch (e) { say("Nu s-a putut distribui pe acest dispozitiv."); }
  }

  function goBack() {
    const y = st.y || 0; st.open = null; paint();
    window.scrollTo({ top: y });
    requestAnimationFrame(() => window.scrollTo({ top: y }));
    [80, 250, 600].forEach(ms => setTimeout(() => { if (!st.open && Math.abs(window.scrollY - y) > 4) window.scrollTo({ top: y }); }, ms));
  }

  document.addEventListener("click", e => {
    const b = e.target.closest && e.target.closest("[data-rg]");
    if (!b) return;
    const a = b.dataset.rg;
    if (a === "grp") { e.preventDefault(); st.grp = st.grp === b.dataset.grp ? null : b.dataset.grp; paint(); }
    else if (a === "open") { if (!st.open) st.y = window.scrollY || 0; st.open = b.dataset.id; { const g = PRAYERS.find(x => x.id === st.open); if (g && g.grp) st.grp = g.grp; } paint(); window.scrollTo({ top: 0 }); const p = PRAYERS.find(x => x.id === st.open); if (p) load(p); }
    else if (a === "alarma") { if (window.NikaAlarme) window.NikaAlarme.open(); }
    else if (a === "retry") { const p = PRAYERS.find(x => x.id === st.open); if (p) { errs.delete(p.id); paint(); load(p); } }
    else if (a === "back") goBack();
    else if (a === "tick" || a === "tkreset") { const p = PRAYERS.find(x => x.id === st.open); if (p) { setTick(p, a === "tick" ? +b.dataset.i : -1); paintTicks(p); } }
    else if (a === "shareall") shareAll();
    else if (a === "share") { const p = PRAYERS.find(x => x.id === st.open); if (p) share(p); }
    else if (a === "bigger" || a === "smaller") {
      st.size = Math.max(14, Math.min(30, st.size + (a === "bigger" ? 2 : -2)));
      try { localStorage.setItem("nika_rg_size", String(st.size)); } catch (x) { }
      paint();
    }
  });

  window.NikaRugaciuni = {
    html,
    isOpen: () => !!st.open,
    back: goBack,
    reset: () => { st.open = null; },
    items: PRAYERS,
    count: PRAYERS.length
  };
})();
