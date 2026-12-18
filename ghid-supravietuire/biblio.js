/* Biblioteca de cărți și PDF-uri de supraviețuire. Două surse:
   1) Biblioteca inițială (mai jos): materiale externe, doar link-uri către https://theswissbay.ch/pdf/Books/Survival/ (se deschid online, în fila nouă).
   2) Biblioteca Supabase: fișiere importate în Supabase Storage (bucket "books") și indexate în tabelul "books"; căutarea rulează pe server (funcția SQL search_books).
   Format intrare (sursa 1): [titlu, autor/editor, an, folder (față de BASE), fișier, mărime în octeți, notă în română, steag]
   Steaguri: 'f' = are și fișe rezumate în aplicație. */
(function () {
  'use strict';
  var BASE = 'https://theswissbay.ch/pdf/Books/Survival/';
  var EP = 'Self-Reliance/Emergency_Preparedness/', WA = 'Self-Reliance/Food_and_Water/Water/', GE = 'Self-Reliance/General/',
      BC = 'Bushcraft/', BM = 'Bush Medicine/', SV = 'Survival/', MD = 'Medicine/';
  var SECTIONS = [
    { id: 'kituri', t: 'Kituri de supraviețuire și de prim ajutor', d: 'Liste de conținut, kituri personale, kituri medicale.', items: [
      ['Family Disaster Supplies Kit', 'FEMA', '', EP, 'FEMA_Family Disaster Supplies Kit.pdf', 216032, 'Kitul de familie pentru dezastre, cu liste de bifat.'],
      ['Emergency Supplies Checklist', 'FEMA', '2011', EP, 'FEMA_Emergency_Supplies_Checklist_3 (2011).pdf', 348290, 'Listă de verificare pentru provizii de urgență.'],
      ['Emergency Survival: Food and Water in an Emergency', 'FEMA', '', EP, 'FEMA_Emergency Survival Safety Preparations - Food And Water In An Emergency.pdf', 364472, 'Cât și ce păstrezi ca apă și hrană.'],
      ['CSK Survival Kit', 'articol', '', EP, '(article) CSK_Survival_Kit.pdf', 22340, 'Un kit de supraviețuire compact, în cutie mică.'],
      ['Mini Urban Survival Kit', 'articol', '', EP, '(article) Mini Urban Survival Kit.pdf', 355327, 'Kit mic pentru oraș, de purtat la tine.'],
      ['Personal Survival Kit (PSK): instrucțiuni', 'Doug Ritter', '2006', BC, 'Ritter, Doug - psk_survival_instructions_0206.pdf', 3155135, 'Cum alegi și cum folosești conținutul unui kit personal.'],
      ['Personal Survival Kit (PSK): bonus', 'Doug Ritter', '', BC, 'Ritter, Doug - psk_bonus.pdf', 737956, 'Material adițional la PSK.'],
      ['Personal Wilderness Medical Kit', 'Wilderness EMS Institute', '1999', BM, '(ebook) Wilderness EMS Institute - Personal Wilderness Medical Kit (1999).pdf', 314495, 'Trusă medicală personală pentru drumeție.'],
      ['First Aid Supply List', 'listă (text)', '', MD + 'Medical Kits, Gear/', 'First Aid Supply List.txt', 32690, 'Lista detaliată de materiale pentru trusa de prim ajutor.'],
      ['Medical Kits: Large', 'pagină web', '', MD + 'Medical Kits, Gear/', 'Medical Kits - Large.htm', 8877, 'Conținutul unei truse medicale mari.'],
      ['Becoming Self-Sufficient for Six Months', 'ghid', '', EP, 'Becoming_Self-Sufficient_for_Six_Months.pdf', 255164, 'Provizii pentru șase luni, pas cu pas.']
    ] },
    { id: 'pregatire', t: 'Pregătire pentru dezastre și protecție civilă', d: 'Planuri de familie, ghiduri guvernamentale, adăposturi.', items: [
      ['Emergency Plan', 'FEMA', '2011', EP, 'FEMA_Emergency_Plan_REV_6_0 (2011).pdf', 6349388, 'Plan de familie pentru urgențe.'],
      ['Preparing Makes Sense: Get Ready Now', 'FEMA', '2011', EP, 'FEMA__Preparing_Makes_Sense, Get Ready Now__Brochure (2011).pdf', 2139289, 'Broșură scurtă de pregătire.'],
      ['How to Prepare for Any Disaster', 'Emergency Preparedness Center', '2001', EP, '(ebook) Emergency Preparedness Center - How to Prepare for Any Disaster (2001).pdf', 1403904, 'Ghid general pentru orice tip de dezastru.'],
      ['LDS Preparedness Manual', 'ghid comunitar', '2008', EP, '(ebook) LDS Preparedness Manual (2008).pdf', 1257057, 'Manual de pregătire pentru familii, cu provizii și planificare.'],
      ['Civil Preparedness Guide (FEMA 1-10)', 'FEMA', '', SV + 'Survival/', 'Civil Preparedness Guide - FEMA 1-10.pdf', 214973, 'Ghid de protecție civilă.'],
      ['National Security Emergencies', 'FEMA', '', EP, 'FEMA_National Security Emergencies.pdf', 642334, 'Ce faci în urgențe de securitate națională.'],
      ['Home Fallout Survival Shelter Plan H-12-1', 'FEMA', '', EP, 'FEMA_Home Fallout Survival Shelter Plan H-12-1 WW Construction Guide.pdf', 646772, 'Plan de adăpost anti-fallout în casă. Completează fișele „Pericol nuclear”.'],
      ['11 Steps to Survival', 'Canada Emergency Measures Organization', '1969', EP, '11 Steps to Survival - Canada Emergency Measures Organization (1969).pdf', 951667, 'Documentul pe care se bazează fișele „Pericol nuclear”.', 'f'],
      ['Extension Agent’s Handbook for Emergency Preparation and Response', 'manual (Word)', '', SV + 'Survival/', 'Extension Agent\'s Handbook for Emergency Preparation and Response.doc', 1656548, 'Manual pentru instructori de pregătire și răspuns la urgențe.'],
      ['At Home in the Woods', 'FEMA', '2004', EP, 'FEMA_At Home in the Woods (2004).pdf', 42194087, 'Fișier mare (42 MB). Folosește Wi-Fi.'],
      ['Disinfecting After the Flood', 'articol', '', EP, '(article) Disinfecting After the Flood.pdf', 185935, 'Dezinfecția casei și a lucrurilor după inundație.']
    ] },
    { id: 'manuale', t: 'Manuale de supraviețuire (armată și scouți)', d: 'Publicații guvernamentale și manuale de instruire.', items: [
      ['Survival (MCRP 3-02F / FM 21-76)', 'US Marine Corps / US Army', '', SV + 'Survival/', 'Survival - MCRP 3-02F FM 21-76.pdf', 34917972, 'Manualul de bază de supraviețuire. Fișier mare (35 MB).', 'f'],
      ['Survival, Evasion and Recovery (MCRP 3-02H)', 'US Marine Corps', '1999', SV + 'Survival/', 'Survival Evasion and Recovery - MCRP 3-02H.pdf', 3138297, 'Supraviețuire, orientare, semnalizare.', 'f'],
      ['Survival Manual (FM 3-05.70)', 'US Army', '2002', BC, '(MM) Survival Manual - FM 3-05.70 (2002).pdf', 7372733, 'Versiunea mai nouă a manualului armatei SUA.'],
      ['Never Say Die: Canadian Survival Manual', 'manual canadian', '', BC, '(MM) Never Say Die Canadian Survival Manual.pdf', 8844294, 'Supraviețuire în climat rece.'],
      ['Combat Survival and Evasion', 'manual militar', '', SV + 'Survival/', 'Combat Survival and Evasion.pdf', 6040392, 'Supraviețuire în teren.'],
      ['Fieldcraft (B-GL-392-009-FP-001)', 'Forțele Canadiene', '', SV + 'Survival/', 'Fieldcraft - B-GL-392-009-FP-001.pdf', 2131020, 'Deplasare, camuflaj, tabără.'],
      ['MWTC Summer Survival Course Handbook', 'US Marine Corps', '', SV + 'Survival/', 'US Marine Corps MWTC Summer Survival Course Handbook - MSVX.02.01.pdf', 4885579, 'Curs de supraviețuire vara, cu capitole pe apă, foc, adăpost.'],
      ['Aids to Survival', 'W.A. Police Academy', '', SV + 'Survival/', 'Aids to Survival.pdf', 700449, 'Broșură scurtă, bună pentru recapitulare.'],
      ['Bushcraft (manual scout canadian, PO 403)', 'scouți canadieni', '', SV + 'Survival/', 'Bushcraft (Canadian Scout Manual) - PO 403.pdf', 1637491, 'Abilități de bază în natură.'],
      ['Captain Dave’s Survival Guide', 'ghid', '', SV + 'Survival/', 'Captain Dave\'s Survival Guide.pdf', 223626, 'Ghid scurt de supraviețuire.'],
      ['Wilderness Survival Techniques and Tips', 'ghid', '', SV + 'Survival/', 'Wilderness Survival Techniques And Tips.pdf', 36541, 'Sfaturi pe scurt.'],
      ['Handbook of Knots and Splices', 'Charles Gibson', '', SV + 'Survival/', 'Handbook_of_Knots_&_Splices_-_Charles_Gibson.pdf', 1281594, 'Noduri și îmbinări, cu desene.'],
      ['Pioneering Knots and Lashings', 'ghid scout', '', SV + 'Survival/', 'Pioneering Knots and Lashings.pdf', 1970846, 'Noduri și legături pentru construcții din lemn.']
    ] },
    { id: 'apa', t: 'Apă', d: 'Dezinfecție, filtre, pompe.', items: [
      ['Emergency Disinfection of Drinking Water', 'EPA', '', WA, 'Emergency_Disinfection_of_Drinking_Water.pdf', 328003, 'Aceeași sursă ca în fișele despre apă, în versiune PDF.', 'f'],
      ['Emergency Water Purification', 'ghid', '', WA, 'Emergency_Water_Purification.pdf', 55304, 'Metode de purificare, pe scurt.'],
      ['How to Purify Water', 'ghid', '', WA, 'How_to_Purify_Water.pdf', 81762, 'Pași de purificare.'],
      ['Purify Water in an Emergency', 'ghid', '', WA, 'Purify_Water_in_an_Emergency.pdf', 77025, 'Fierbere, clor, filtrare.'],
      ['Slow Sand Filters', 'ghid tehnic', '', WA, 'Slow_Sand_Filters.pdf', 176081, 'Filtru lent cu nisip, pentru volum mare.'],
      ['Water Treatment', 'manual', '', WA, 'Water_Treatment.pdf', 1908983, 'Tratarea apei, mai pe larg.'],
      ['Why Water Filters and Purifiers', 'articol', '', WA, '0-Why-water-filters-and-purifiers.pdf', 505086, 'Diferența dintre filtru și purificator.'],
      ['DIY: Build a Hand Pump', 'ghid', '', WA, 'DIY - Build_a_Hand_Pump.pdf', 204904, 'Pompă manuală improvizată.'],
      ['DIY: Home Made Berkey Water Filter', 'ghid', '', WA, 'DIY - Home_Made_Berkey_Water_Filter.pdf', 183368, 'Filtru de casă cu vase suprapuse.']
    ] },
    { id: 'hrana', t: 'Hrană', d: 'Provizii, pregătire, vânat și pescuit de urgență.', items: [
      ['Emergency Food Prep (părțile 1–8)', 'serie de texte', '', SV + 'Survival/Food and Water/', 'Emergency Food Prep (1) .txt', 20189, 'Prima parte. Părțile 2–8 sunt în același folder.'],
      ['Skinning and Dressing Rabbits', 'articol', '', BC, '(article) Skinning and Dressing Rabbits.pdf', 80537, 'Jupuit și eviscerat iepurele.'],
      ['Portable Food (pagina 1)', 'pagină web', '', SV + 'Survival/Food and Water/', 'portable food.htm', 23754, 'Hrană ușoară de purtat. Mai sunt 5 pagini în folder.']
    ] },
    { id: 'adapost', t: 'Adăpost', d: 'Construcții improvizate.', items: [
      ['Shelters, Shacks and Shanties', 'Daniel Carter Beard', '1916', BC, 'Beard, Daniel Carter - Shelters, Shacks, & Shanties_ The Classic Guide to Building Wilderness Shelters (1916).pdf', 16707918, 'Clasic în domeniu public. Fișier mare (17 MB).'],
      ['Emergency Shelter Factfile', 'pagină web', '', SV + 'Survival/Shelter/', 'Emergency Shelter Factfile.htm', 18676, 'Tipuri de adăpost de urgență.'],
      ['Debris Hut Construction', 'pagină web', '', SV + 'Survival/Shelter/', 'Debris Hut Construction.htm', 7010, 'Cum faci un adăpost din frunziș și crengi.'],
      ['Shelters', 'pagină web', '', SV + 'Survival/Shelter/', 'Shelters.htm', 8076, 'Scurtă prezentare.']
    ] },
    { id: 'medical', t: 'Prim ajutor și medicină de teren', d: 'Manuale medicale, evaluarea accidentatului, îngrijirea rănilor. Nu înlocuiesc un curs de prim ajutor.', items: [
      ['First Aid (MCRP 3-02G)', 'US Marine Corps', '2002', MD, 'Marine Corps First Aid - MCRP 3-02G.pdf', 2621944, 'Manual complet de prim ajutor.'],
      ['Field Hygiene and Sanitation (FM 21-10)', 'US Army / USMC', '2000', MD, 'Field Hygiene and Sanitation - FM 21-10 MCRP 4-11.1D.pdf', 2860517, 'Igienă, latrine, apă, deșeuri în tabără.'],
      ['Wilderness Medicine Course', 'curs militar', '2002', BM, '(MM) Wilderness Medicine Course (2002).pdf', 13921741, 'Medicină în natură. Fișier mare (14 MB).'],
      ['Edible and Medicinal Plants (FM 21-76, anexa B)', 'US Army', '', BM, '(MM) Edible & Medicinal Plants (US Army Field Survival Manual 21 - 76 Appendix B).pdf', 23934022, 'Plante comestibile și medicinale. Nu consuma nicio plantă fără identificare sigură. Fișier mare (24 MB).'],
      ['Hospital Corpsman (NAVEDTRA 14295)', 'US Navy', '', MD, 'Hospital Corpsman - NAVEDTRA 14295.pdf', 12293286, 'Manual pentru infirmieri militari. Fișier mare (12 MB).'],
      ['Coast Guard Medical Manual', 'US Coast Guard', '', MD + 'Emergency Medicine, First Aid/', 'Coast_Guard_Medical_Manual.pdf', 12582094, 'Medicină la bordul navei, fără medic.'],
      ['Preventive Medicine Services (FM 4-02-17)', 'US Army', '', MD, 'Preventive Medicine Services - FM 4-02-17.pdf', 2603693, 'Prevenție: apă, igienă, boli.'],
      ['Where There Is No Doctor', 'David Werner (Hesperian)', '2010', BM, 'Werner, David - Where There is No Doctor (2010).pdf', 8686149, 'Ghid de sănătate când nu ai medic.'],
      ['Where There Is No Dentist', 'Murray Dickson', '2010', BM, 'Dickson, Murray - Where There is No Dentist (2010).pdf', 6803327, 'Îngrijirea dinților fără stomatolog.'],
      ['Initial Burn Care', 'ghid pentru pompieri', '', MD + 'Emergency Medicine, First Aid/', 'Initial_Burn_Care_-_An_Introduction_to_the_Care_of_Burn_Victims,_for_Firefighters.pdf', 235654, 'Arsuri: primele ore. Completează fișa de prim ajutor la arsuri.'],
      ['Combat Stress (MCRP 6-11C)', 'US Marine Corps', '', MD, 'Combat Stress - MCRP 6-11C.pdf', 272523, 'Stresul în situații extreme.'],
      ['Primary Assessment Method', 'pagină web', '', MD + 'Emergency Medicine, First Aid/', 'Primary_Assessment_Method.html', 13475, 'Evaluarea primară a accidentatului.'],
      ['Casualty Assessment', 'pagină web', '', MD + 'Emergency Medicine, First Aid/', 'Casualty_Assessment.html', 12400, 'Evaluarea accidentatului.'],
      ['Patient Assessment Checklist', 'listă (text)', '', MD + 'Emergency Medicine, First Aid/', 'Patient Assessment Checklist.txt', 2188, 'Listă scurtă de verificare.'],
      ['Cleaning the Wound', 'pagină web', '', MD + 'Wound Care/', 'Cleaning_the_Wound_-_mcgyver.html', 12066, 'Spălarea și curățarea rănii.'],
      ['Chest Wound', 'pagină web', '', MD + 'Wound Care/', 'Chest_Wound_-_mcgyver_IV.html', 5090, 'Rană la piept. Sună la 112.'],
      ['Eye Problems', 'pagină web', '', MD + 'Wound Care/', 'Eye_Problems_-_mcgyver_II.html', 10250, 'Probleme la ochi în teren.']
    ] },
    { id: 'pericole', t: 'Plante și animale periculoase', d: 'Plante toxice, șerpi, animale.', items: [
      ['Injurious Plants (GTA 08-05-055)', 'US Army', '', SV + 'Survival/Dangerous Plants and Animals/', 'Injurious Plants GTA 08-05-055.pdf', 127478, 'Fișă ilustrată cu plante care rănesc sau otrăvesc.'],
      ['Precautions with Snakes', 'ghid', '', SV + 'Survival/Dangerous Plants and Animals/', 'Precautions_with_Snakes.pdf', 107069, 'Prevenție și conduită la mușcătură de șarpe.'],
      ['Dangerous Animals', 'pagină web', '', SV + 'Survival/Dangerous Plants and Animals/', 'Dangerous Animals.htm', 29043, 'Animale periculoase.'],
      ['FM 21-76, anexa F: Dangerous Animals', 'US Army', '', SV + 'Survival/Dangerous Plants and Animals/', 'FM 21-76 Appendix F.htm', 14391, 'Pericole din regnul animal, din manualul armatei.']
    ] },
    { id: 'clasice', t: 'Cărți clasice de bushcraft (domeniu public)', d: 'Cărți vechi (până în 1930), libere de drepturi de autor.', items: [
      ['Camping and Woodcraft', 'Horace Kephart', '1910', BC, 'Kephart, Horace - Camping & Woodcraft (1910).pdf', 45171565, 'Clasicul campingului în natură. Fișier mare (45 MB).'],
      ['The Outdoor Handy Book', 'Daniel Carter Beard', '1914', BC, 'Beard, Daniel Carter - The Outdoor Handy Book (1914).pdf', 11969920, 'Meșteșuguri și trucuri în aer liber.'],
      ['The American Boys’ Handy Book of Camp Lore and Woodcraft', 'Daniel Carter Beard', '1920', BC, 'Beard, Daniel Carter - The American Boys\' Handy Book of Camp Lore and Woodcraft (1920).pdf', 8918171, 'Viața în tabără.'],
      ['The American Boys’ Book of Signs, Signals and Symbols', 'Daniel Carter Beard', '1918', BC, 'Beard, Daniel Carter - The American Boys\' Book of Signs, Signals and Symbols (1918).pdf', 11297796, 'Semnale, coduri, semne de pistă.'],
      ['Book of Woodcraft and Indian Lore', 'Ernest Thompson Seton', '1921', BC, 'Seton, Ernest Thompson - Book of Woodcraft & Indian Lore (1921).pdf', 26507179, 'Fișier mare (27 MB).'],
      ['Woodcraft and Camping', 'Nessmuk (George W. Sears)', '1887', BC, 'Nessmuk (Sears, George W.) - Woodcraft & Camping (1887).pdf', 1546191, 'Echipament ușor și camping simplu.'],
      ['The Way of the Woods', 'Edward Breck', '1908', BC, 'Breck, Edward - The Way of the Woods (1908).pdf', 9283302, 'Manual de pădure.'],
      ['Handbook for Rangers and Woodsmen', 'J.L.B. Taylor', '1916', BC, 'Taylor, J.L.B. - Handbook for Rangers and Woodsmen (1916).pdf', 24495925, 'Fișier mare (24 MB).'],
      ['Trail Craft', 'Claude Powell Fordyce', '1922', BC, 'Fordyce, Claude Powell - Trail Craft (1922).pdf', 8566463, 'Deplasare pe poteci.'],
      ['Reading the Weather', 'T. Morris Longstreth', '1918', BC, 'Longstreth, T. Morris - Reading the Weather (1918).pdf', 2220031, 'Semne de vreme, citite din natură.'],
      ['Handbook for Pioneers', 'YMCA', '1919', GE, 'YMCA - Handbook for Pioneers (1919).pdf', 9054222, 'Meșteșuguri pionierești.']
    ] },
    { id: 'autosuf', t: 'Autosuficiență și tehnologii simple', d: 'Pentru pene lungi și viață fără rețea.', items: [
      ['Survival Library (colecție de pagini)', 'colecție web', '', SV + 'Survival/Survival Library/', 'survival.htm', 0, 'Pagini despre apă, hrană, sobe, energie solară, conserve. Se deschide ca site, cu legături interne.'],
      ['1881 Household Cyclopedia', 'enciclopedie', '1881', GE, '1881_Household_Cyclopedia.pdf', 14859326, 'Enciclopedie casnică din 1881, în domeniu public.'],
      ['Village Technology Handbook', 'VITA', '', GE, 'Village_Technology_Handbook.pdf', 14675675, 'Tehnologii simple pentru sate: apă, energie, construcții.'],
      ['Handtools for Trail Work', 'US Forest Service', '', GE, 'US Forest Service - Handtools For Trail Work.pdf', 3885387, 'Folosirea și întreținerea uneltelor de mână.'],
      ['Solar Water Heater', 'ghid', '', GE, 'Solar_Water_Heater.pdf', 88404, 'Boiler solar de casă.']
    ] }
    ,{ id: 'colectie', t: 'Răsfoiește toată colecția', d: 'Linkuri către folderele de pe site, ca să ai la îndemână tot ce există acolo, inclusiv ce nu e listat mai sus. Nu am listat titlu cu titlu materialele despre arme sau explozibili. Verifică singur drepturile de autor ale cărților comerciale.', items: [
      ['Colecția completă (rădăcina)', 'theswissbay.ch', '', '', '', 0, 'Toate folderele, într-un singur loc. Răsfoiești și alegi singur.'],
      ['Bush Medicine', 'folder', '', 'Bush Medicine/', '', 0, 'Medicină și plante de teren.'],
      ['Bushcraft', 'folder', '', 'Bushcraft/', '', 0, 'Cărți și ghiduri de bushcraft.'],
      ['Medicine', 'folder', '', 'Medicine/', '', 0, 'Prim ajutor, răni, truse, medicină de urgență.'],
      ['Self-Reliance', 'folder', '', 'Self-Reliance/', '', 0, 'Pregătire, apă și hrană, autosuficiență.'],
      ['Survival', 'folder', '', 'Survival/', '', 0, 'Manuale, adăposturi, hrană și apă, pericole.'],
      ['Tracking', 'folder', '', 'Tracking/', '', 0, 'Urmărirea animalelor (ghidul Curtis, 90 KB, e și în fișe).'],
      ['Farming, Animalraising, Homesteading', 'folder', '', 'Farming, Animalraising, Homesteading/', '', 0, 'Agricultură, creșterea animalelor, gospodărie.'],
      ['Workshop', 'folder', '', 'Workshop/', '', 0, 'Unelte și lucrări de atelier.'],
      ['Archery', 'folder', '', 'Archery/', '', 0, 'Tir cu arcul.'],
      ['Periodicals', 'folder', '', 'Periodicals/', '', 0, 'Reviste și publicații periodice.'],
      ['Training and Fitness', 'folder', '', 'Training and Fitness/', '', 0, 'Antrenament fizic. Programele SEAL și Marines sunt și în aplicație.'],
      ['Flora and Fauna: Plants', 'folder', '', 'Flora and Fauna/Plants/', '', 0, 'Plante.'],
      ['Flora and Fauna: Trees', 'folder', '', 'Flora and Fauna/Trees/', '', 0, 'Copaci.'],
      ['Flora and Fauna: Fungi', 'folder', '', 'Flora and Fauna/Fungi/', '', 0, 'Ciuperci. Nu consuma nimic fără identificare sigură.'],
      ['Flora and Fauna: Mammals', 'folder', '', 'Flora and Fauna/Mammals/', '', 0, 'Mamifere.'],
      ['Flora and Fauna: Birds', 'folder', '', 'Flora and Fauna/Birds/', '', 0, 'Păsări.'],
      ['Flora and Fauna: Insects', 'folder', '', 'Flora and Fauna/Insects/', '', 0, 'Insecte.'],
      ['Flora and Fauna: General', 'folder', '', 'Flora and Fauna/General/', '', 0, 'Ghiduri generale de floră și faună.']
    ] }
  ];
  function seg(s) { return String(s).split('/').filter(function (x) { return x !== ''; }).map(encodeURIComponent).join('/'); }
  function url(folder, file) {
    var parts = [];
    var full = String(folder + file);
    full.split('/').forEach(function (p) { if (p === '..') parts.pop(); else if (p) parts.push(p); });
    return BASE + parts.map(encodeURIComponent).join('/') + (/\/$/.test(full) && parts.length ? '/' : '');
  }
  var all = [];
  SECTIONS.forEach(function (s) {
    s.items = s.items.map(function (r) { return { t: r[0], a: r[1], y: r[2], u: url(r[3], r[4]), b: r[5], n: r[6], f: r[7] === 'f' }; });
    all = all.concat(s.items);
  });
  var BUCKET = 'books';
  var ownClient = null;

  // Refolosește clientul aplicației-gazdă sau cel din sync.js; altfel creează unul propriu, fără sesiune persistată
  // (citirea catalogului e publică), ca să nu apară conflicte între instanțe GoTrue.
  function client() {
    if (window.KITURI_HOST && window.KITURI_HOST.client) return window.KITURI_HOST.client;
    if (window.Sync && window.Sync.client) return window.Sync.client;
    if (ownClient) return ownClient;
    var cfg = window.APP_CONFIG || {};
    if (!cfg.SUPABASE_URL || !cfg.SUPABASE_ANON_KEY || !window.supabase || !window.supabase.createClient) return null;
    ownClient = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
    return ownClient;
  }

  function publicUrl(path) {
    var c = client();
    if (!c || !c.storage || !path) return '';
    try {
      var r = c.storage.from(BUCKET).getPublicUrl(path);
      return r && r.data ? r.data.publicUrl : '';
    } catch (e) { return ''; }
  }

  function toItem(row) {
    var cat = row.category_ro || row.category || 'Altele';
    return {
      id: row.id,
      t: row.title_ro || row.title || 'Carte fără titlu',
      a: row.author || '',
      u: publicUrl(row.storage_path),
      sourceUrl: row.source_url || '',
      b: row.file_size || 0,
      category: cat,
      n: cat,
      storagePath: row.storage_path || '',
      snippet: row.snippet || '',
      hasRo: !!row.has_text_ro
    };
  }

  function fail(msg) { return Promise.reject(new Error(msg)); }

  var BIBLIO = {
    BASE: BASE,
    SECTIONS: SECTIONS,
    externalCount: all.length,
    remoteTotal: 0,
    count: all.length,
    available: function () { return !!client(); },

    // Căutare pe server, paginată. opts: { q, cat, page (de la 0), size }
    search: function (opts) {
      opts = opts || {};
      var c = client();
      if (!c) return fail('Supabase nu este configurat (config.js).');
      var size = Math.max(1, Math.min(opts.size || 30, 100));
      var page = Math.max(0, opts.page || 0);
      return c.rpc('search_books', { q: opts.q || '', cat: opts.cat || null, lim: size, off: page * size }).then(function (r) {
        if (r.error) throw r.error;
        var rows = r.data || [];
        var total = rows.length ? Number(rows[0].total) : 0;
        if (!opts.q && !opts.cat && page === 0) { BIBLIO.remoteTotal = total; BIBLIO.count = all.length + total; }
        return { items: rows.map(toItem), total: total, page: page, size: size };
      });
    },

    categories: function () {
      var c = client();
      if (!c) return fail('Supabase nu este configurat (config.js).');
      return c.rpc('book_categories').then(function (r) {
        if (r.error) throw r.error;
        return (r.data || []).map(function (x) { return { name: x.category, n: Number(x.n) }; });
      });
    },

    // O singură carte, cu textul integral (se cere doar la deschiderea documentului).
    get: function (id) {
      var c = client();
      if (!c) return fail('Supabase nu este configurat (config.js).');
      return c.from('books')
        .select('id,title,title_ro,category,category_ro,author,source_url,storage_path,file_size,text,text_ro')
        .eq('id', id).maybeSingle().then(function (r) {
          if (r.error) throw r.error;
          if (!r.data) return null;
          var it = toItem(r.data);
          var ro = (r.data.text_ro || '').trim(), orig = (r.data.text || '').trim();
          it.textRo = ro;
          it.textOrig = orig;
          return it;
        });
    },

    // Doar metadatele unei cărți (fără textul integral): pentru cititorul PDF.
    getMeta: function (id) {
      var c = client();
      if (!c) return fail('Supabase nu este configurat (config.js).');
      return c.from('books')
        .select('id,title,title_ro,category,category_ro,author,source_url,storage_path,file_size')
        .eq('id', id).maybeSingle().then(function (r) {
          if (r.error) throw r.error;
          return r.data ? toItem(r.data) : null;
        });
    },

    // Filtrare locală a bibliotecii externe (listă statică).
    filterExternal: function (q) {
      q = String(q || '').trim().toLowerCase();
      if (!q) return SECTIONS;
      var out = [];
      SECTIONS.forEach(function (s) {
        var items = s.items.filter(function (it) { return (it.t + ' ' + it.a + ' ' + it.n + ' ' + s.t).toLowerCase().indexOf(q) !== -1; });
        if (items.length) out.push({ id: s.id, t: s.t, d: s.d, items: items });
      });
      return out;
    }
  };
  window.BIBLIO = BIBLIO;
})();
