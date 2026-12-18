(function(){
'use strict';
/* ---------- icons (48x48 line pictograms) ---------- */
var IC={
bottle:'<path d="M19 6h10v6l3 5v25a3 3 0 0 1-3 3H19a3 3 0 0 1-3-3V17l3-5z"/><path d="M16 24h16"/>',
drop:'<path d="M24 6C16 18 12 24 12 30a12 12 0 0 0 24 0c0-6-4-12-12-24z"/>',
flame:'<path d="M24 5c2 8 10 11 10 22a10 10 0 0 1-20 0c0-6 4-8 5-13 2 2 3 4 3 7 3-3 3-10 2-16z"/>',
cross:'<rect x="8" y="12" width="32" height="26" rx="4"/><path d="M24 18v14M17 25h14"/>',
tent:'<path d="M4 40L24 8l20 32z"/><path d="M24 8v32M17 40l7-12 7 12"/>',
radio:'<rect x="6" y="16" width="36" height="24" rx="3"/><circle cx="30" cy="28" r="6"/><path d="M12 24h10M12 30h10M30 16L38 6"/>',
torch:'<path d="M18 6h12l-2 10H20z"/><path d="M20 16h8v26a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2z"/><path d="M24 22v6"/>',
map:'<path d="M6 12l12-4 12 4 12-4v28l-12 4-12-4-12 4z"/><path d="M18 8v28M30 12v28"/>',
whistle:'<circle cx="18" cy="30" r="10"/><path d="M28 26l14-10v8l-8 3"/><circle cx="18" cy="30" r="2"/>',
blanket:'<rect x="6" y="12" width="36" height="24" rx="3"/><path d="M6 20h36M6 28h36"/>',
battery:'<rect x="6" y="16" width="30" height="16" rx="2"/><path d="M36 21h4v6h-4M13 24h10"/>',
can:'<path d="M12 12h24v26a3 3 0 0 1-3 3H15a3 3 0 0 1-3-3z"/><ellipse cx="24" cy="12" rx="12" ry="3"/><path d="M12 22h24"/>',
doc:'<path d="M12 6h18l8 8v28H12z"/><path d="M30 6v8h8M18 24h14M18 31h14"/>',
knife:'<path d="M10 38L32 8l8 6-22 26z"/><path d="M10 38l-3 4 5-2"/>',
rope:'<path d="M8 14c10-8 22 8 32 0M8 24c10-8 22 8 32 0M8 34c10-8 22 8 32 0"/>',
phone:'<rect x="14" y="5" width="20" height="38" rx="4"/><path d="M21 38h6"/>',
pill:'<rect x="6" y="18" width="36" height="12" rx="6" transform="rotate(-35 24 24)"/><path d="M19 29l10-10"/>',
house:'<path d="M5 24L24 8l19 16M11 20v22h26V20"/><path d="M20 42V30h8v12"/>',
people:'<circle cx="17" cy="16" r="6"/><circle cx="33" cy="18" r="5"/><path d="M5 40c0-8 5-13 12-13s12 5 12 13M30 29c7 0 13 4 13 11"/>',
alert:'<path d="M24 6L44 40H4z"/><path d="M24 20v10M24 35v1"/>',
pin:'<path d="M24 44S10 30 10 20a14 14 0 0 1 28 0c0 10-14 24-14 24z"/><circle cx="24" cy="20" r="5"/>',
car:'<path d="M6 30l4-10h28l4 10v8H6z"/><circle cx="14" cy="38" r="3"/><circle cx="34" cy="38" r="3"/><path d="M10 20l3-8h22l3 8"/>',
pack:'<rect x="11" y="10" width="26" height="32" rx="8"/><path d="M18 10V7a6 6 0 0 1 12 0v3M17 26h14v10H17z"/>',
sun:'<circle cx="24" cy="24" r="8"/><path d="M24 4v6M24 38v6M4 24h6M38 24h6M10 10l4 4M34 34l4 4M38 10l-4 4M14 34l-4 4"/>'
};
function ico(n){return '<svg viewBox="0 0 48 48" aria-hidden="true">'+(IC[n]||'')+'</svg>'}
var NAVI={
azi:'<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
kituri:'<rect x="5" y="8" width="14" height="13" rx="4"/><path d="M9 8V6a3 3 0 0 1 6 0v2M9 14h6v4H9z"/>',
comunitate:'<circle cx="9" cy="8" r="3.5"/><circle cx="17" cy="9" r="3"/><path d="M2.5 20c0-4 3-6.5 6.5-6.5s6.5 2.5 6.5 6.5M16 14c3 0 5.5 2 5.5 6"/>',
adaposturi:'<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>'
};

/* ---------- content ---------- */
var KITS=[
{id:'rucsac',t:'Rucsacul de 72 de ore',ic:'pack',icons:['bottle','can','cross','torch','radio','blanket','doc','knife'],
 why:'Un singur rucsac, lângă ieșire, pe care îl poți lua în 30 de secunde. Gândit pentru primele 72 de ore, când ajutorul poate întârzia.',
 items:[['Apă','2 litri pe persoană pe zi este minimul recomandat de InfoCons; Ready.gov indică 1 galon (aprox. 3,8 L) pe persoană pe zi, pentru băut și igienă. Alege valoarea mai mare dacă poți duce greutatea.'],['Mâncare care nu se strică','Conserve cu deschidere ușoară, batoane, nuci. Nu cere gătit.'],['Trusă de prim ajutor','Vezi kitul separat.'],['Lanternă și baterii de rezervă','Frontală, ca să ai mâinile libere.'],['Radio cu manivelă sau baterii','Pentru anunțurile autorităților.'],['Cuvertă de supraviețuire și haine de schimb','Straturi, șosete uscate, fes.'],['Copii ale actelor și bani gheață','Într-o folie etanșă.'],['Fluier, cuțit multifuncțional, bandă adezivă','Fluierul se aude mai departe decât vocea.'],['Medicamente personale pentru câteva zile','Cele pe care le iei deja, cu doza trecută pe ambalaj.'],['Powerbank încărcat','Verifică-l la schimbarea orei, de două ori pe an.']],
 tip:'Verifică rucsacul de două ori pe an: schimbă apa, mâncarea expirată și bateriile.'},
{id:'apa',t:'Kitul pentru apă',ic:'drop',icons:['bottle','flame','drop','can'],
 why:'Fără apă sigură, restul planului nu contează. Kitul îți permite să colectezi, să limpezești și să dezinfectezi apa.',
 items:[['Recipiente curate cu capac','Bidoane sau sticle alimentare, nu cele care au ținut chimicale.'],['Filtru portabil sau pânză densă','Pânza doar limpezește: nu face apa sigură.'],['Tablete de dezinfectare sau înălbitor simplu','Citește eticheta: procentul de hipoclorit diferă de la produs la produs. Dacă nu îl găsești, fierbe apa.'],['Oală sau cană metalică','Pentru fierbere. CDC și EPA: fierbere puternică, minim 1 minut; la altitudine mare, 3 minute.'],['Sticle PET transparente pentru dezinfecție solară','Metoda SODIS cere ore de soare și apă limpede; vezi sursele din fișă.'],['Pipetă sau seringă fără ac','Pentru dozare corectă.']],
 tip:'Prima regulă: limpezește, apoi dezinfectează. Apa tulbure se tratează mai greu.'},
{id:'foc',t:'Kitul pentru foc',ic:'flame',icons:['flame','knife','rope','can'],
 why:'Căldură, apă fiartă și semnal. Trei surse de aprindere, pentru că una dintre ele va da greș exact când ai nevoie.',
 items:[['Brichetă și chibrituri în cutie etanșă','Două surse diferite.'],['Amnar sau aprinzător','Funcționează și umed.'],['Material de aprindere','Vată cu vaselină, scoarță uscată de mesteacăn, lumânare.'],['Cuțit sau topor mic','Pentru lemn mărunt.'],['Vas metalic pentru foc mic','Reduce riscul de incendiu.'],['Mănuși groase','Pentru arsuri evitate.']],
 tip:'Nu face foc în spațiu închis: monoxidul de carbon nu are miros și poate ucide în somn.'},
{id:'medical',t:'Kitul de prim ajutor',ic:'cross',icons:['cross','pill','rope','blanket'],
 why:'Primele minute decid. Trusa ține la un loc ce îți trebuie pentru sângerări, arsuri, entorse și infecții.',
 items:[['Pansamente sterile și tifon','Mărimi diferite.'],['Bandă adezivă și bandă elastică','Pentru fixări și entorse.'],['Mănuși de unică folosință','Nu atinge sânge fără ele.'],['Foarfecă și pensetă','Pentru haine și așchii.'],['Soluție antiseptică','Pentru curățarea rănilor.'],['Medicamente pentru nevoi frecvente','Doze doar după prospect sau medic; aplicația nu dă doze.'],['Cuvertă termoizolantă','Pentru șoc și hipotermie.'],['Fișă cu numerele de urgență și alergii','112 și persoana de contact.']],
 tip:'Un curs de prim ajutor valorează mai mult decât orice trusă.'},
{id:'adapost',t:'Kitul de adăpost',ic:'tent',icons:['tent','rope','blanket','knife'],
 why:'Frigul și umezeala sunt printre primele pericole reale. Adăpostul te scoate din vânt și de pe pământul rece.',
 items:[['Prelată sau folie rezistentă','Cel puțin 2×3 m.'],['Frânghie sau cordon','Aprox. 15 m.'],['Saltea subțire sau folie izolantă','Pierzi căldură mai repede în sol decât în aer.'],['Sac de dormit sau pături','Dă prioritate celor sintetice, care se usucă mai ușor.'],['Folii mari de gunoi','Ploaie, pardoseală, izolație.']],
 tip:'Adăpostul mic se încălzește mai ușor: vezi diagramele din secțiunea Adăposturi.'},
{id:'comunicare',t:'Kitul de comunicare',ic:'radio',icons:['radio','phone','whistle','battery','torch'],
 why:'Să anunți că ești în siguranță, să afli ce se întâmplă și să poți chema ajutor, chiar și fără curent.',
 items:[['Radio cu manivelă','Pentru anunțuri oficiale.'],['Powerbank și cablu','Păstrează telefonul în modul economie.'],['Fluier','Semnal de urgență.'],['Oglindă mică de semnalizare','Se vede de la distanță în zi senină.'],['Caiet, creion și carte cu numere','Numerele nu se află doar în telefon.'],['Plan de familie scris','Punct de întâlnire, persoană de contact din alt oraș.']],
 tip:'Apelul la 112 este prioritar. Nu am găsit o sursă care să confirme SMS la 112 în România: verifică înainte pe site-ul oficial.'},
{id:'masina',t:'Kitul din mașină',ic:'car',icons:['car','blanket','torch','bottle','can'],
 why:'Ierni cu zăpadă, drumuri blocate, pene. Mașina poate deveni adăpost, dar și capcană.',
 items:[['Pătură și haine groase','Pentru așteptare în frig.'],['Apă și mâncare neperisabilă','Înlocuiește-le periodic.'],['Lopată mică, lanț, cabluri','Pentru deblocare.'],['Lanternă și triunghi reflectorizant','Vizibilitate.'],['Powerbank și încărcător auto','Pentru telefon.'],['Trusă mică de prim ajutor','Mai ușoară decât cea de acasă.']],
 tip:'Dacă rămâi blocat, țeava de eșapament să fie liberă de zăpadă înainte să pornești motorul pentru încălzire.'},
{id:'acasa',t:'Kitul de acasă pentru pene lungi',ic:'house',icons:['house','can','bottle','torch','battery','blanket'],
 why:'Pentru zile fără curent, apă sau încălzire, când rămâi acasă. Ready.gov recomandă stoc pentru mai multe zile; durata de 14 zile din listă este regulă generală, nu o cifră citată.',
 items:[['Apă pentru toată familia','Vezi kitul pentru apă.'],['Hrană fără gătit și fără frigider','Conserve, paste, orez, biscuiți.'],['Lanterne și baterii','Evită lumânările: risc de incendiu.'],['Rezervă de medicamente','Discută cu medicul cât este rezonabil.'],['Sursă de căldură sigură','Doar aparate făcute pentru interior, cu ventilație.'],['Toaletă de urgență','Găleată, saci, var sau cenușă.'],['Detector de monoxid de carbon','Cu baterii.']],
 tip:'Frigiderul ținut închis păstrează mâncarea câteva ore. Nu mânca ce a stat prea mult la temperatura camerei.'},
{id:'buzunar',t:'Kitul de buzunar',ic:'knife',icons:['knife','whistle','flame','rope'],
 why:'Cel pe care îl ai oricând la tine: câteva obiecte mici care schimbă o situație proastă.',
 items:[['Brichetă','Pentru foc și semnal.'],['Fluier','Mic și ieftin.'],['Lanternă mică','Cu baterie schimbabilă.'],['Cuțit multifuncțional','Legal, de dimensiuni permise.'],['Bandă adezivă înfășurată pe un creion','Ocupă puțin loc.'],['Hârtie cu numere importante','Pentru când telefonul se oprește.']],
 tip:'Cel mai bun kit este cel pe care îl ai la tine.'}
];

var HAZ=[
{id:'cutremur',t:'Cutremur',ic:'alert',sum:'Acțiunea corectă se face în secunde.',
 before:['Fixează mobila grea de pereți.','Stabilește un loc sigur în fiecare cameră, sub o masă solidă.','Pregătește rucsacul lângă ieșire.'],
 during:['În interior: lasă-te la podea, adăpostește-te sub o masă solidă și ține-te de ea.','Stai departe de geamuri, oglinzi și mobilă care poate cădea.','Nu folosi liftul și nu fugi pe scări.','În aer liber: mergi într-un loc deschis, departe de clădiri, stâlpi și cabluri.','În mașină: oprește într-un loc deschis și rămâi înăuntru.'],
 after:['Verifică dacă ești rănit și ajută pe cei din jur.','Dacă miroși a gaz, ieși, nu aprinde nimic și anunță 112.','Așteaptă replici: nu intra în clădiri avariate.'],src:'Ready.gov; materiale IGSU/DSU (citate de presă, neverificate pe site-ul oficial)'},
{id:'inundatie',t:'Inundație',ic:'drop',sum:'Apa care curge poate fi mai periculoasă decât pare.',
 before:['Află dacă zona ta este inundabilă.','Pregătește rucsacul și actele într-o folie etanșă.','Stabilește o rută spre un loc înalt.'],
 during:['Urcă la un loc înalt, nu aștepta ordinul.','Nu merge și nu conduce prin apă curgătoare: apa puțin adâncă poate doborî un om sau duce o mașină.','Închide curentul și gazele dacă poți face asta fără risc.'],
 after:['Nu bea apa de la robinet până nu anunță autoritățile că este sigură; fierbe-o sau tratează-o.','Aruncă mâncarea care a atins apa.','Fotografiază pagubele pentru asigurare.'],src:'Ready.gov; InfoCons care citează IGSU; CDC (apă)'},
{id:'ger',t:'Ger și viscol',ic:'alert',sum:'Hipotermia poate apărea și în interior, într-o casă neîncălzită.',
 before:['Aprovizionează-te cu combustibil sigur și mâncare.','Pregătește haine în straturi.','Verifică soba și coșul.'],
 during:['Rămâi înăuntru și strânge-te într-o singură cameră ușor de încălzit.','Îmbracă-te în straturi, acoperă capul și mâinile.','Dacă folosești sobă sau generator, ventilează și nu le porni în spațiu închis.','Semne de hipotermie: frison puternic, vorbire încurcată, confuzie. Încălzește treptat persoana și cheamă ajutor.'],
 after:['Verifică vecinii vârstnici.','Degajează căile de acces înainte să iei mașina.'],src:'Ready.gov; CDC; Wilderness Medical Society (rezumat secundar)'},
{id:'canicula',t:'Caniculă',ic:'sun',sum:'Deshidratarea și insolația vin repede la copii și vârstnici.',
 before:['Pregătește apă și locuri răcoroase.','Verifică persoanele în vârstă.'],
 during:['Bea apă regulat, nu aștepta setea.','Evită efortul în orele cele mai calde (în jur de 11:00–17:00, regulă generală).','Stai la umbră sau în încăperi răcoroase.','Nu lăsa niciodată copii sau animale în mașină.'],
 after:['Dacă apar amețeli, greață sau confuzie, mută persoana la răcoare și cheamă 112.'],src:'Ready.gov; regulă generală pentru interval'},
{id:'pana',t:'Pană lungă de curent',ic:'torch',sum:'Cel mai probabil scenariu din această carte.',
 before:['Ai lanterne, baterii și powerbank încărcat.','Ai apă și mâncare fără gătit.','Notează numerele importante pe hârtie.'],
 during:['Folosește lanterne, nu lumânări.','Ține frigiderul și congelatorul închise.','Economisește bateria telefonului: luminozitate mică, mod avion când nu ai nevoie de semnal.','Nu porni generatorul în casă sau în garaj.'],
 after:['Aruncă mâncarea care a stat prea mult la temperatura camerei.','Verifică aparatele înainte să le repornești.'],src:'Ready.gov; FoodSafety.gov'},
{id:'co',t:'Monoxid de carbon',ic:'alert',sum:'Fără miros și fără culoare. Apare la sobe, generatoare și grătare.',
 before:['Instalează un detector de CO cu baterii.','Curăță coșul înainte de sezon.'],
 during:['Nu folosi grătar, generator sau aragaz pentru încălzire în interior.','Dacă ai dureri de cap, amețeală, greață sau somnolență într-o cameră cu sursă de ardere, ieși imediat la aer curat.','Sună 112.'],
 after:['Nu intra înapoi până nu verifică un specialist.'],src:'CDC; Ready.gov. Simptomele sunt marcate ca regulă generală în fișele de prim ajutor.'},
{id:'incendiu',t:'Incendiu în locuință',ic:'flame',sum:'Fumul face mai multe victime decât flăcările.',
 before:['Stabilește două căi de ieșire din fiecare cameră.','Verifică detectoarele de fum.'],
 during:['La fum, mergi aplecat sau târâș, unde aerul este mai curat.','Ieși, închide ușa în urmă și sună 112 din afară.','Nu folosi liftul.','Dacă hainele iau foc: oprește-te, lasă-te la pământ și rostogolește-te.'],
 after:['Nu reintra pentru obiecte.','Anunță pompierii dacă mai sunt oameni înăuntru.'],src:'Ready.gov (rezumat propriu)'},
{id:'furtuna',t:'Furtună și vijelie',ic:'alert',sum:'Ramuri căzute, fulgere și cabluri rupte.',
 before:['Strânge obiectele care pot zbura.','Evită parcarea sub copaci mari.'],
 during:['Intră într-o clădire sau în mașină.','Stai departe de ferestre.','Nu te adăposti sub un copac izolat.'],
 after:['Nu atinge cabluri căzute și anunță 112.','Euronews citat în fișele anterioare indică 10 m distanță față de cabluri rupte; păstrează o distanță mare.'],src:'Ready.gov; presă citând IGSU'}
];

var SH=[
{id:'lean',t:'Adăpost înclinat (lean-to)',sum:'Rapid de făcut, bun contra vântului și ploii. Se face cu spatele la vânt, cu foc în față.',
 svg:'<svg viewBox="0 0 320 170" role="img" aria-label="Adăpost înclinat din bețe și ramuri"><path d="M10 148H310" stroke="currentColor" stroke-width="3" fill="none"/><path d="M70 148V70M180 148V110" stroke="currentColor" stroke-width="5" fill="none"/><path d="M62 72L190 108" stroke="currentColor" stroke-width="5" fill="none"/><g stroke="currentColor" stroke-width="3" fill="none"><path d="M82 76L100 148M104 82L124 148M126 88L148 148M148 94L172 148"/></g><g fill="var(--acc)" opacity=".75"><path d="M62 70l12-6 118 40-8 10z"/></g><path d="M215 148c-4-14 2-22 8-30 2 10 10 14 8 30z" fill="var(--amb)"/><path d="M130 146c-10 0-22-6-30-6" stroke="currentColor" stroke-width="3" fill="none"/><text x="76" y="60" font-size="11" fill="currentColor" font-family="sans-serif">acoperiș din ramuri</text><text x="206" y="164" font-size="11" fill="currentColor" font-family="sans-serif">foc</text><text x="14" y="44" font-size="11" fill="currentColor" font-family="sans-serif">vânt →</text></svg>',
 steps:['Alege un loc ferit de vânt, departe de copaci uscați și de albii de torent.','Sprijină o bară groasă pe două furci sau pe un copac, la înălțimea șoldului.','Rezemă crengi de-a lungul barei, apoi acoperă cu frunze, ramuri sau o prelată.','Pune izolație (frunze uscate, ramuri de brad) pe pământ.','Fă focul în față, la distanță sigură.'],src:'US Army FM 21-76 (rezumat); Kephart, Camping and Woodcraft, 1917 (domeniu public)'},
{id:'debris',t:'Colibă izolată cu frunze (debris hut)',sum:'Foarte mică, izolată gros. Se încălzește cu căldura corpului. Bună pentru nopți reci.',
 svg:'<svg viewBox="0 0 320 170" role="img" aria-label="Colibă cu strat gros de frunze"><path d="M10 148H310" stroke="currentColor" stroke-width="3" fill="none"/><path d="M40 148L150 56L270 148Z" fill="var(--acc)" opacity=".4" stroke="currentColor" stroke-width="3"/><path d="M150 56L40 148" stroke="currentColor" stroke-width="5"/><ellipse cx="150" cy="140" rx="64" ry="8" fill="var(--amb)" opacity=".5"/><path d="M110 138c18-8 44-8 62 0" stroke="currentColor" stroke-width="6" stroke-linecap="round" fill="none"/><circle cx="108" cy="136" r="6" fill="currentColor"/><text x="170" y="48" font-size="11" fill="currentColor" font-family="sans-serif">strat gros de frunze</text><text x="96" y="166" font-size="11" fill="currentColor" font-family="sans-serif">saltea de frunze</text></svg>',
 steps:['Sprijină o bară lungă pe un suport, cu capătul jos pe pământ.','Pune crengi pe lateral, ca niște coaste.','Acoperă gros cu frunze și ramuri, stratul cât mai gros.','Fă dedesubt o saltea groasă de frunze uscate.','Păstrează intrarea mică și acoper-o cu frunze înăuntru.'],src:'US Army FM 21-76 (rezumat); detaliile despre dimensiuni nu au fost verificate cu cifre'},
{id:'tarp',t:'Cort-prelată în A',sum:'Cel mai simplu dacă ai o prelată și o frânghie între doi copaci.',
 svg:'<svg viewBox="0 0 320 170" role="img" aria-label="Prelată întinsă pe o frânghie între doi copaci"><path d="M10 148H310" stroke="currentColor" stroke-width="3" fill="none"/><path d="M40 148V30M280 148V30" stroke="currentColor" stroke-width="7"/><path d="M40 52L280 52" stroke="currentColor" stroke-width="3"/><path d="M40 52L90 148H230L280 52Z" fill="var(--acc)" opacity=".45" stroke="currentColor" stroke-width="3"/><path d="M90 148L150 52L230 148" fill="none" stroke="currentColor" stroke-width="2" opacity=".5"/><text x="116" y="42" font-size="11" fill="currentColor" font-family="sans-serif">frânghie între doi copaci</text></svg>',
 steps:['Leagă frânghia strâns între doi copaci, la înălțimea pieptului.','Aruncă prelata peste frânghie, cu marginile egale.','Fixează colțurile cu țăruși sau pietre, cu unghi pentru scurgerea apei.','Pune o folie izolantă pe sol.'],src:'Rezumat propriu; verifică înainte de utilizare'}
];

var CATS=['Întrebare','Ofer ajutor','Cer ajutor','Schimb resurse','Instruire'];
window.CONTENT={IC:IC,ico:ico,NAVI:NAVI,KITS:KITS,HAZ:HAZ,SH:SH,CATS:CATS};
})();
