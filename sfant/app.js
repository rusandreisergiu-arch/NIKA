
const $=s=>document.querySelector(s);
const NS='sfant:';
const ld=(k,d)=>{try{return JSON.parse(localStorage.getItem(NS+k))??d}catch(e){return d}};
const sv=(k,v)=>{try{localStorage.setItem(NS+k,JSON.stringify(v))}catch(e){}};
let P=ld('profil',null), tab='azi';
const today=()=>new Date().toISOString().slice(0,10);
const doy=()=>Math.floor((new Date()-new Date(new Date().getFullYear(),0,0))/864e5);

/* ---------- CONȚINUT ---------- */
const TEME=['Duminică – Ziua Domnului: Liturghia și odihna în Dumnezeu','Luni – Rugăciunea','Marți – Smerenia','Miercuri – Răbdarea și stăpânirea de sine','Joi – Iubirea aproapelui','Vineri – Postul și jertfa','Sâmbătă – Recunoștința și pregătirea pentru duminică'];
const COMUN=[
 'Începe ziua cu Semnul Crucii și o rugăciune scurtă de dimineață (Tatăl nostru, Bucură-te Marie).',
 'Citește 10 minute din Sfânta Scriptură (un capitol din Evanghelie).',
 'Alege o faptă bună ascunsă pe care nu o spui nimănui.',
 'Rostește în gând rugăciunea Numelui lui Iisus de câteva ori în timpul zilei: „Doamne Iisuse Hristoase, miluiește-mă".',
 'Nu vorbi de rău pe nimeni astăzi; când ești tentat, taci sau spune ceva bun.',
 'Răspunde la o supărare cu blândețe, nu cu replică.',
 'Dă ceva săracului sau unui om în nevoie (timp, bani, un cuvânt).',
 'Oprește-te la prânz 2 minute pentru rugăciune și mulțumire.'];
const STARE={
 casatorit:[
 'Roagă-te împreună cu soțul/soția, măcar o rugăciune scurtă — Părinții numesc familia „biserică mică".',
 'Spune astăzi soțului/soției un cuvânt de mulțumire sau de iertare, fără să aștepți să înceapă celălalt.',
 'Fă ceva concret pentru copii: stai cu ei, ascultă-i, învață-i o rugăciune.',
 'Ascultă fără să întrerupi, apoi vorbește calm; renunță la ultimul cuvânt într-o discuție.',
 'Poartă o povară de-a casei care nu e a ta de obicei.',
 'Binecuvântează masa în familie și mulțumește pentru pâinea de toate zilele.'],
 necasatorit:[
 'Păstrează puritatea privirii și a gândurilor; evită ce te rănește sufletește (conținut, discuții, zăbavă).',
 'Folosește libertatea ta pentru slujire: vizitează un bătrân, un bolnav sau ajută în parohie.',
 'Dă rugăciunii un timp fix în zi — fără grijile unei familii, poți dărui mai mult timp lui Dumnezeu.',
 'Cultivă prietenii curate, în care vă ajutați reciproc spre bine.',
 'Încredințează-i lui Dumnezeu viitorul (căsătorie sau consacrare) cu o rugăciune de încredere.',
 'Fă ordine în program: muncă, odihnă, rugăciune, fără risipă de timp.']};
const VARSTA={
 t:'Tânăr: învață disciplina rugăciunii acum; Părinții spun că obiceiurile bune se zidesc devreme. Alege un duhovnic stabil.',
 a:'Adult: între muncă și grijile casei, păzește un „colț" sigur de rugăciune. Mai bine puțin și zilnic, decât mult și rar.',
 m:'Matur: lasă experiența să se transforme în blândețe și îndrumare pentru cei tineri; fii exemplu, nu doar sfătuitor.',
 s:'Vârstnic: rugăciunea ta este o slujire mare pentru familie și Biserică; oferă-ți durerile și singurătatea ca jertfă și binecuvântare.'};
const PARINTI=[
 ['Sf. Ioan Gură de Aur','Familia este o biserică mică; casa se sfințește prin rugăciune și blândețe între cei dinăuntru.'],
 ['Sf. Francisc de Sales','Sfințenia nu e doar pentru călugări: fiecare își trăiește evlavia după starea lui — în familie, la muncă, în lume.'],
 ['Sf. Ioan Scărarul','Smerenia se deprinde prin lucruri mici: să primești o corectare fără să te aperi.'],
 ['Sf. Vasile cel Mare','Rugăciunea și munca merg împreună; nu lăsa grijile să înăbușe rugăciunea, nici rugăciunea să scuze lenea.'],
 ['Sf. Teofan Zăvorâtul','Începe fiecare zi cu gândul la Dumnezeu și încheie-o cu mulțumire și cercetarea cugetului.'],
 ['Sf. Ignatie de Loyola','Seara, cercetează-ți ziua: ce a fost de la Dumnezeu, unde te-ai îndepărtat, și cere iertare.'],
 ['Sf. Teresa de Lisieux','Calea cea mică: lucruri mărunte făcute cu multă dragoste devin mari înaintea lui Dumnezeu.'],
 ['Sf. Isaac Sirul','Fii milostiv cu toți; inima milostivă arde pentru întreaga creație.'],
 ['Sf. Augustin','Neliniștită este inima noastră până se odihnește în Tine.'],
 ['Sf. Serafim de Sarov','Dobândește duhul păcii și mii de oameni din jurul tău se vor mântui.']];
const SEARA=[
 'Cu ce gând m-am trezit și cât m-am rugat astăzi?',
 'Unde am lipsit de la iubire: cuvinte, gesturi, mânie?',
 'Ce bine am făcut astăzi, chiar mic?',
 'Pe cine trebuie să iert sau cui trebuie să-i cer iertare?',
 'Pentru ce vreau să-I mulțumesc lui Dumnezeu azi?',
 'Ce lucru vreau să îndrept mâine?',
 'Ce m-a ținut departe de rugăciune și ce pot schimba?'];
const TAINE={
 gr:{nume:'Greco-catolic (Biserica Română Unită cu Roma)',lista:[
 ['Botezul','Naștere din nou; se dă împreună cu Mirungerea și Sfânta Euharistie (pruncului).'],
 ['Mirungerea (Sfântul Mir)','Pecetea Duhului Sfânt, primită imediat după Botez.'],
 ['Sfânta Euharistie (Împărtășania)','Trupul și Sângele Domnului; pregătește-te cu post euharistic, rugăciune și, după caz, spovadă.'],
 ['Pocăința (Spovada)','Iertarea păcatelor prin preot; recomandat cu regularitate și în posturi.'],
 ['Sfântul Maslu (Ungerea cu untdelemn)','Pentru vindecare sufletească și trupească, mai ales la boală.'],
 ['Preoția','Taina slujirii în Biserică.'],
 ['Cununia (Nunta)','Taina iubirii, binecuvântarea căsătoriei.']]},
 ro:{nume:'Romano-catolic',lista:[
 ['Botezul','Intrarea în Biserică și iertarea păcatului originar.'],
 ['Mirungerea (Confirmarea)','Întărirea prin Duhul Sfânt.'],
 ['Sfânta Euharistie (Împărtășania)','Sfânta Liturghie și Împărtășania; post euharistic de o oră înainte.'],
 ['Spovada (Sacramentul Reconcilierii)','Mărturisirea păcatelor și dezlegarea; obligatorie măcar o dată pe an, recomandată lunar.'],
 ['Ungerea bolnavilor','Pentru cei bolnavi grav sau în vârstă.'],
 ['Hirotonirea (Ordinul)','Slujirea diaconală, preoțească, episcopală.'],
 ['Căsătoria','Taina iubirii conjugale.']]}};

const IMITATIO=[
 ['Cartea I – Sfaturi pentru viața duhovnicească','Învață să cunoști mai bine ce ești tu decât să știi multe: smerenia sinceră valorează mai mult decât știința.'],
 ['Cartea I','Nu te încrede în cuvinte și în aparențe; caută adevărul în tăcere și în inimă.'],
 ['Cartea II – Îndemnuri la viața lăuntrică','Păstrează pacea inimii: nu te tulbura pentru ce spun alții, ci vezi ce gândește Dumnezeu.'],
 ['Cartea II','Poartă-ți crucea zilnică cu răbdare; Hristos merge înaintea ta pe aceeași cale.'],
 ['Cartea III – Despre mângâierea lăuntrică','Ascultă ce vorbește Domnul în sufletul tău, nu doar ce zic oamenii; cere har, nu doar rezultate.'],
 ['Cartea III','Mulțumește și în vremuri de uscăciune; credincioșia în încercare are mare preț.'],
 ['Cartea IV – Despre Sfântul Sacrament','Apropie-te de Euharistie cu respect și dor; pregătește-ți inima prin căință și iubire.'],
 ['Imitatio Christi','Fiecare zi este o ocazie de a-L imita pe Hristos: în blândețe, ascultare și iubire față de aproapele.']];
const CITATE=[
 {a:'Thomas à Kempis',c:'Imitatio Christi, I, 1',l:'EN',o:'He that followeth me shall not walk in darkness',ro:'Cel ce Mă urmează pe Mine nu va umbla în întuneric.',t:'h',u:'https://standardebooks.org/ebooks/thomas-a-kempis/the-imitation-of-christ/william-benham/text/chapter-1-1'},
 {a:'Thomas à Kempis',c:'Imitatio Christi, I, 2',l:'IT',o:'Tutti siamo fragili; ma tu non devi ritenere nessuno più fragile di te.',ro:'Toți suntem fragili; dar tu să nu socotești pe nimeni mai fragil decât tine.',t:'p',u:'https://www.ousia.it/content/Sezioni/Testi/TommasoKempisImitazioneCristo.pdf'},
 {a:'Thomas à Kempis',c:'Imitatio Christi, II, 3',l:'IT',o:"l'uomo di pace è più utile dell'uomo di molta dottrina",ro:'Omul de pace este mai de folos decât omul de multă învățătură.',t:'p',u:'https://www.ora-et-labora.net/IMITAZIONE%20DI%20CRISTO%20LIBRO%202.pdf'},
 {a:'Thomas à Kempis',c:'Imitatio Christi, III, 1',l:'IT',o:'Darò ascolto a quello che stia per dire dentro di me il Signore',ro:'Voi asculta ce va spune Domnul înlăuntrul meu.',t:'p',u:'https://www.ora-et-labora.net/IMITAZIONE%20DI%20CRISTO%20LIBRO%203_1.pdf'},
 {a:'Sf. Petru Crisologul (citat de Benedict al XVI-lea)',c:'Mesaj pentru Postul Mare 2009',l:'RO',o:'Postul este sufletul rugăciunii iar milostenia viaţa postului',ro:'',t:'p',u:'https://www.vatican.va/content/benedict-xvi/ro/messages/lent/documents/hf_ben-xvi_mes_20081211_lent-2009.pdf'}];
function citLink(i){const c=CITATE[i];return c.t==='h'?c.u+'#:~:text='+encodeURIComponent(c.o):c.u+'#search='+encodeURIComponent(c.o)}
function citatCard(){const i=doy()%CITATE.length,c=CITATE[i];
 return `<div class="card"><h2>Citat din original (${c.l})</h2><p><em>„${esc(c.o)}"</em></p>${c.ro?`<p>${esc(c.ro)}</p>`:''}<div class="mut">${esc(c.a)} – ${esc(c.c)} ${c.ro?'· traducere proprie, orientativă':'· text în română'}</div><button class="cit-go" data-i="${i}">Deschide citatul în original (${c.l})</button>${c.t==='p'?'<div class="mut">Sursa este un PDF: pe unele telefoane se descarcă și nu evidențiază fraza; caută-o în pagina deschisă.</div>':''}</div>`}
const CATE_URL='https://cunoasteticredinta.ro';

/* ---------- TASK BIFE ---------- */
function getTasksDone(){return ld('tasks-'+today(),{})}
function setTaskDone(id,val){const t=getTasksDone();t[id]=val;sv('tasks-'+today(),t)}
function taskItem(id,text){
 const done=getTasksDone()[id]||false;
 const cls=done?'task-item done':'task-item';
 return `<li class="${cls}" data-tid="${esc(id)}" role="checkbox" aria-checked="${done}" tabindex="0" style="display:flex;align-items:flex-start;gap:10px;background:${done?'#edf8f1':'var(--bg)'};border:1px solid ${done?'#3a9d5d':'var(--br)'};border-radius:12px;padding:11px 12px;cursor:pointer;user-select:none;margin-bottom:8px;transition:background .15s,border-color .15s">
  <span style="flex-shrink:0;width:22px;height:22px;border-radius:50%;border:2px solid ${done?'#3a9d5d':'var(--br)'};background:${done?'#3a9d5d':'var(--card)'};display:flex;align-items:center;justify-content:center;margin-top:1px;transition:all .2s"><svg width="11" height="9" viewBox="0 0 11 9" fill="none" style="opacity:${done?1:0};transform:scale(${done?1:.5});transition:all .2s"><polyline points="1,4.5 4,8 10,1" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
  <span style="flex:1;font-size:.93rem;line-height:1.5;${done?'color:var(--mut);text-decoration:line-through':'color:var(--tx)'}">${esc(text)}</span>
 </li>`}
function bindTasks(){
 document.querySelectorAll('.task-item').forEach(el=>{
  const toggle=()=>{
   const id=el.dataset.tid;
   const done=!el.classList.contains('done');
   setTaskDone(id,done);
   el.classList.toggle('done',done);
   el.setAttribute('aria-checked',done);
   el.style.background=done?'#edf8f1':'var(--bg)';
   el.style.borderColor=done?'#3a9d5d':'var(--br)';
   const cb=el.querySelector('span');
   cb.style.background=done?'#3a9d5d':'var(--card)';
   cb.style.borderColor=done?'#3a9d5d':'var(--br)';
   const ic=cb.querySelector('svg');
   ic.style.opacity=done?1:0;
   ic.style.transform=`scale(${done?1:.5})`;
   const txt=el.querySelectorAll('span')[1];
   txt.style.color=done?'var(--mut)':'var(--tx)';
   txt.style.textDecoration=done?'line-through':'none';
   // actualizare bară progres
   const all=document.querySelectorAll('.task-item:not(.task-spov)').length;
   const cnt=document.querySelectorAll('.task-item:not(.task-spov).done').length;
   const bar=document.querySelector('.prog-fill');
   if(bar)bar.style.width=Math.round(cnt/all*100)+'%';
   const lbl=document.querySelector('.prog-lbl');
   if(lbl)lbl.textContent=`${cnt} din ${all} fapte bifate astăzi`;
  };
  el.onclick=toggle;
  el.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();toggle()}};
 });
}


/* ---------- JURNAL SCRIPTURĂ ---------- */
const SCR=()=>ld('scr',[]);
function scrCard(){
 const a=SCR().filter(x=>x.d===today()),tm=a.reduce((s,x)=>s+x.m,0);
 return `<div class="card"><h2>Scriptura citită</h2><div class="mut" style="margin-bottom:6px">Azi: <b>${tm}</b> minute</div>
 ${a.map(x=>`<div class="q">${x.m?x.m+' min':''}${x.m&&x.c?' · ':''}${esc(x.c||'')}</div>`).join('')}
 <label>Minute citite</label><input id="sm" type="number" min="1" inputmode="numeric" placeholder="ex. 10">
 <label>Capitole citite</label><input id="sc" placeholder="ex. Ioan 3; Luca 15">
 <button id="sb">Salvează lectura</button></div>`;
}
function scrProfil(){
 const a=SCR(),tot=a.reduce((s,x)=>s+x.m,0),zile=[...new Set(a.map(x=>x.d))];
 const ult=a.map((x,i)=>[x,i]).reverse().slice(0,10);
 return `<div class="card"><h2>Lectura mea din Scriptură</h2>
 <div class="big">${tot}</div><div class="mut" style="text-align:center">minute în total · ${zile.length} zile · serie: ${streak(zile)} zile</div>
 ${ult.length?ult.map(([x,i])=>`<div class="q">${x.d} · ${x.m?x.m+' min':''}${x.m&&x.c?' · ':''}${esc(x.c||'')} <button class="alt" data-sdel="${i}" style="width:auto;padding:2px 10px;margin-left:6px">Șterge</button></div>`).join(''):'<p class="mut">Nu ai înregistrat încă nicio lectură.</p>'}</div>`;
}
function scrInit(){
 const b=$('#sb');
 if(b)b.onclick=()=>{const m=Math.max(0,Math.round(+$('#sm').value||0)),c=$('#sc').value.trim();if(!m&&!c)return;const a=SCR();a.push({d:today(),m,c});sv('scr',a);show()};
 document.querySelectorAll('[data-sdel]').forEach(x=>x.onclick=()=>{const a=SCR();a.splice(+x.dataset.sdel,1);sv('scr',a);show()});
}

/* ---------- LOGICĂ ---------- */
function grupa(v){return v<26?'t':v<46?'a':v<65?'m':'s'}
function planulZilei(){
 const d=doy(),w=new Date().getDay(),st=P.stare;
 const lista=STARE[st];
 return {tema:TEME[w],
  fapte:[COMUN[d%COMUN.length],COMUN[(d+3)%COMUN.length],lista[d%lista.length]],
  varsta:VARSTA[grupa(P.varsta)],
  parinte:PARINTI[d%PARINTI.length]};
}
const esc=s=>String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));

let LEC=null,RD=null;
async function loadLec(){if(LEC)return LEC;try{const r=await fetch('lecturi.json');LEC=await r.json()}catch(e){LEC=[]}return LEC}
function openLec(i,hl){tab='lec';RD={i,hl:hl||''};show()}
const PR=()=>ld('prog',{cur:0,doneDay:'',done:0,days:[]});
function streak(days){const st=new Set(days);let d=new Date(today());let n=0;if(!st.has(d.toISOString().slice(0,10)))d.setDate(d.getDate()-1);while(st.has(d.toISOString().slice(0,10))){n++;d.setDate(d.getDate()-1)}return n}
function openLesson(i){tab='lec';RD={i,lesson:1,hl:''};show()}
async function lzInit(){const b=$('#lzb');if(!b)return;await loadLec();if(!LEC.length){b.textContent='Lecturile nu s-au putut încărca (verifică conexiunea la prima deschidere).';return}
 const p=PR(),n=LEC.length;const fin=p.doneDay===today();const i=(fin?(p.cur+n-1):p.cur)%n,l=LEC[i];
 const st=streak(p.days);
 b.innerHTML=`<div class="mut">Lectura ${i+1} din ${n} · ${p.done} încheiate · ${st} ${st==1?'zi':'zile'} la rând</div><div class="q">${esc(l.t)}</div><div class="mut">${esc(l.a)}${l.r?' · '+esc(l.r):''}</div>${fin?'<p>✓ Lectura de azi este încheiată. Revino mâine pentru următoarea.</p><button class="alt" id="lzo">Recitește lecția</button>':'<p>Citești, înțelegi, verifici și primești un pas practic pentru azi.</p><button id="lzo">Începe lecția de azi</button>'}`;
 $('#lzo').onclick=()=>openLesson(i)}
const TEME_DEF={
 rabdare:{re:/răbd|suferin|încerc|necaz|durer/g,t:'Încercările lumii',x:'Greutățile nu sunt semn că Dumnezeu te-a uitat. Când vine o supărare azi, oprește-te, spune în gând „Doamne, ajută-mă" și amână răspunsul cu zece respirații. Răbdarea se deprinde în lucruri mici.'},
 rugaciune:{re:/rugăc|rug[ăa]ț|rostim|psalm/g,t:'Rugăciunea',x:'Nu aștepta să ai chef. Fixează un moment (după trezire sau la prânz) și roagă-te chiar și două minute; fidelitatea contează mai mult decât durata.'},
 smerenie:{re:/smeren|umil|mândri|slavă deșartă/g,t:'Smerenia',x:'Într-o discuție de azi renunță la ultimul cuvânt sau recunoaște o greșeală mică fără să te aperi. Așa se apără sufletul de mândrie.'},
 iubire:{re:/iubir|dragoste|aproap|milostiv|milostenie/g,t:'Iubirea de aproapelui',x:'Alege o persoană concretă din jurul tău și fă-i un bine fără să ceri nimic: un mesaj, o vizită, un ajutor. Iubirea se vede în fapte mici.'},
 post:{re:/post|înfrân|pofte|trup/g,t:'Înfrânarea',x:'Renunță azi la un lucru permis (o gustare, un scroll, o glumă care rănește) și oferă renunțarea ca rugăciune. Lumea cere „ia tot", calea sfințeniei învață măsura.'},
 lupta:{re:/ispit|diavol|păcat|luptă|duhuri/g,t:'Lupta cu ispita',x:'Ispita se învinge devreme: ieși din situație, schimbă gândul, spune Numele lui Iisus. Dacă ai căzut, nu amâna: spovada și pacea se primesc, nu se merită.'},
 lume:{re:/lume|bogăți|avere|mărire|putere|banii/g,t:'Lumea și grijile ei',x:'Lumea te grăbește și te compară. Pune azi o limită: un timp fără telefon, o decizie luată fără să ceri aprobarea altora, o grijă încredințată lui Dumnezeu în rugăciune.'},
 credinta:{re:/speran|credin|încredere|Duhul Sfânt|har/g,t:'Credință și încredere',x:'Când ești neliniștit, spune: „Doamne, Tu ai grijă". Apoi fă pasul următor, doar unul, și lasă restul în mâinile Lui.'}};
function temeDin(l){const t=l.p.join(' ').toLowerCase();return Object.entries(TEME_DEF).map(([k,v])=>[k,(t.match(v.re)||[]).length]).sort((a,b)=>b[1]-a[1]).filter(x=>x[1]>0).slice(0,2).map(x=>TEME_DEF[x[0]])}
function propozitii(l){return l.p.join(' ').split(/(?<=[.!?])\s+/)}
function makeQuiz(l){const ss=propozitii(l).filter(x=>{const n=x.split(/\s+/).length;return n>=10&&n<=30&&!/[()\d„""]/.test(x)});if(ss.length<3)return[];
 const pool=[...new Set(l.p.join(' ').toLowerCase().replace(/[.,;:!?„""()]/g,'').split(/\s+/).filter(w=>w.length>=7))];
 const q=[];const step=Math.floor(ss.length/3);
 for(let k=0;k<3&&q.length<3;k++){const s=ss[Math.min(ss.length-1,k*step+((doy()+k)%Math.max(1,step)))];const ws=s.split(/\s+/);let bi=-1;
  ws.forEach((w,idx)=>{const c=w.replace(/[.,;:!?]/g,'');if(idx>0&&c.length>=7&&c[0]===c[0].toLowerCase()&&(bi<0||c.length>ws[bi].replace(/[.,;:!?]/g,'').length))bi=idx});
  if(bi<0)continue;const tg=ws[bi].replace(/[.,;:!?]/g,'');const dist=pool.filter(w=>w!==tg.toLowerCase()&&Math.abs(w.length-tg.length)<=3);
  if(dist.length<2)continue;const d=[dist[(doy()+k*7)%dist.length],dist[(doy()+k*13+1)%dist.length]];if(d[0]===d[1])continue;
  const opts=[tg,...d].sort((a,b)=>((a.charCodeAt(0)*(k+3)+doy())%5)-((b.charCodeAt(0)*(k+3)+doy())%5));
  ws[bi]=ws[bi].replace(tg,'_____');q.push({s:ws.join(' '),full:s,tg,opts})}
 return q}
function sumar(l){return l.p.slice(0,5).map(p=>{const f=p.split(/(?<=[.!?])\s+/)[0];return f.length>220?f.slice(0,217)+'…':f}).filter(x=>x.length>30).slice(0,4)}
function renderLesson(){const l=LEC[RD.i];if(!l){RD=null;return show()}const n=LEC.length,p0=PR(),fin=p0.doneDay===today();
 const quiz=RD.quiz||(RD.quiz=makeQuiz(l)),temes=temeDin(l),note=ld('lectnote-'+today(),{i:'',f:''});
 $('#rd').innerHTML=`<div class="card"><button class="alt" id="rb" style="margin-top:0">← Înapoi</button><h2 style="margin-top:12px">${esc(l.t)}</h2><div class="mut">${esc(l.a)}${l.r?' · '+esc(l.r):''}</div><div class="q">1. Citește</div>${l.p.map(x=>`<p>${esc(x)}</p>`).join('')}</div>
 <div class="card"><div class="q" style="margin-top:0">2. Ce ai citit, pe scurt</div><ul>${sumar(l).map(x=>`<li>${esc(x)}</li>`).join('')}</ul><div class="mut">Sunt începuturile paragrafelor din text, în ordine.</div></div>
 ${quiz.length?`<div class="card"><div class="q" style="margin-top:0">3. Verifică-ți înțelegerea</div><div class="mut">Alege cuvântul din text care lipsește.</div>${quiz.map((x,k)=>`<div id="qq${k}" style="margin-top:12px"><div>${esc(x.s)}</div>${x.opts.map(o=>`<button class="alt" data-k="${k}" data-o="${esc(o)}">${esc(o)}</button>`).join('')}<div class="mut" id="qr${k}"></div></div>`).join('')}<div class="mut" id="qs" style="margin-top:10px"></div></div>`:''}
 <div class="card"><div class="q" style="margin-top:0">4. Calea sfințeniei pentru azi</div>${temes.length?temes.map(t=>`<p><b>${esc(t.t)}.</b> ${esc(t.x)}</p>`).join(''):'<p>Alege o faptă mică din lecția de azi și împlinește-o până seara.</p>'}<div class="mut">Aplicare practică formulată de aplicație pe baza temelor din lectură, nu citat din autor.</div>
 <label>Ce încercare din lume ai de înfruntat azi?</label><textarea id="ni" rows="2">${esc(note.i)}</textarea><label>Fapta mea de azi</label><textarea id="nf" rows="2">${esc(note.f)}</textarea></div>
 <button id="rfin">${fin?'Gata':'Am încheiat lectura de azi'}</button>`;
 $('#rb').onclick=()=>{RD=null;tab='azi';show()};
 let ok=0,ans=0;document.querySelectorAll('button[data-k]').forEach(bt=>bt.onclick=()=>{const k=+bt.dataset.k,x=quiz[k];const w=document.querySelectorAll(`#qq${k} button`);if(w[0].disabled)return;w.forEach(z=>{z.disabled=true;if(z.dataset.o===x.tg)z.style.borderColor='#3a9d5d'});const good=bt.dataset.o===x.tg;if(!good)bt.style.borderColor='#c0392b';ans++;if(good)ok++;$('#qr'+k).textContent=(good?'Corect. ':'Răspuns: '+x.tg+'. ')+x.full;$('#qs').textContent=`Corecte: ${ok} din ${ans}`});
 $('#rfin').onclick=()=>{sv('lectnote-'+today(),{i:$('#ni').value,f:$('#nf').value});if(!fin){const p=PR();p.doneDay=today();p.done++;if(!p.days.includes(today()))p.days.push(today());p.cur=(p.cur+1)%n;sv('prog',p)}RD=null;tab='azi';show()};
 window.scrollTo(0,0)}
function lecturi(){return RD?'<div id="rd"></div>':`<div class="card"><h2>Oficiul lecturilor</h2><div class="mut">Lecturile a doua, din volumele I–IV.</div><input id="lq" placeholder="Caută autor sau titlu (ex. Augustin)" style="margin-top:8px"><div id="ll"></div></div>`}
function lecInit(){if(tab!=='lec')return;loadLec().then(()=>{RD?(RD.lesson?renderLesson():renderReader()):renderList()})}
function renderList(){const q=$('#lq'),ll=$('#ll');if(!q)return;const draw=()=>{const f=q.value.trim().toLowerCase();const r=[];LEC.forEach((l,i)=>{if(!f||(l.a+' '+l.t).toLowerCase().includes(f))r.push(i)});ll.innerHTML=(r.length?'':'<p class="mut">Niciun rezultat.</p>')+r.slice(0,50).map(i=>`<div class="q" style="cursor:pointer" data-i="${i}">${esc(LEC[i].t)}<div class="mut" style="font-weight:normal">${esc(LEC[i].a)}</div></div>`).join('')+(r.length>50?`<p class="mut">Încă ${r.length-50} rezultate; restrânge căutarea.</p>`:'');ll.querySelectorAll('[data-i]').forEach(d=>d.onclick=()=>openLec(+d.dataset.i,''))};q.oninput=draw;draw()}
function renderReader(){const l=LEC[RD.i];if(!l){RD=null;return show()}const hl=RD.hl;let done=false;
 const ps=l.p.map(p=>{if(hl&&!done&&p.includes(hl)){done=true;const k=p.indexOf(hl);return `<p>${esc(p.slice(0,k))}<mark id="hl">${esc(hl)}</mark>${esc(p.slice(k+hl.length))}</p>`}return `<p>${esc(p)}</p>`}).join('');
 $('#rd').innerHTML=`<div class="card"><button class="alt" id="rb" style="margin-top:0">← Înapoi la listă</button><h2 style="margin-top:12px">${esc(l.t)}</h2><div class="mut">${esc(l.a)}${l.r?' · '+esc(l.r):''}</div>${ps}<div style="display:flex;gap:8px"><button class="alt" id="rp">‹ Anterioară</button><button class="alt" id="rn">Următoarea ›</button></div></div>`;
 $('#rb').onclick=()=>{RD=null;show()};$('#rp').onclick=()=>openLec((RD.i+LEC.length-1)%LEC.length,'');$('#rn').onclick=()=>openLec((RD.i+1)%LEC.length,'');
 const m=$('#hl');if(m)m.scrollIntoView({block:'center'});else window.scrollTo(0,0)}

/* ---------- ECRANE ---------- */
function setup(){
 $('#nav').innerHTML='';$('#sub').textContent='Bun venit';
 $('#app').innerHTML=`<div class="card"><h2>Să începem</h2>
 <label>Starea de viață</label><select id="st"><option value="necasatorit">Necăsătorit(ă)</option><option value="casatorit">Căsătorit(ă)</option></select>
 <label>Vârsta</label><input id="va" type="number" min="10" max="110" value="30">
 <label>Ritul</label><select id="ri"><option value="gr">Greco-catolic</option><option value="ro">Romano-catolic</option></select>
 <button id="go">Continuă</button></div>`;
 $('#go').onclick=()=>{P={stare:$('#st').value,varsta:+$('#va').value||30,rit:$('#ri').value};sv('profil',P);start()};
}
function azi(){
 const p=planulZilei();
 const fIds=['f0','f1','f2'];
 const done=getTasksDone();
 const cnt=fIds.filter(id=>done[id]).length;
 const pct=Math.round(cnt/fIds.length*100);
 return `<div class="card"><h2>Astăzi</h2><div class="mut" style="margin-bottom:6px">${p.tema}</div>
 <div style="height:5px;background:var(--br);border-radius:3px;margin-bottom:6px;overflow:hidden"><div class="prog-fill" style="height:100%;background:#3a9d5d;border-radius:3px;width:${pct}%;transition:width .4s"></div></div>
 <div class="prog-lbl mut" style="font-size:.82rem;margin-bottom:10px">${cnt} din ${fIds.length} fapte bifate astăzi</div>
 <ul style="list-style:none;padding:0;margin:0">
  ${fIds.map((id,i)=>taskItem(id,p.fapte[i])).join('')}
 </ul>
 <p class="mut" style="margin-top:10px">${esc(p.varsta)}</p></div>
 ${scrCard()}
 <div class="card"><h2>Din tradiția Sfinților Părinți</h2><p>${esc(p.parinte[1])}</p><div class="mut">— inspirat din învățătura ${esc(p.parinte[0])}</div></div>
 <div class="card"><h2>Cronometru de rugăciune</h2><div class="big" id="cr">05:00</div>
 <select id="mn"><option value="5">5 minute</option><option value="10">10 minute</option><option value="15">15 minute</option><option value="30">30 minute</option></select>
 <button id="cs">Începe</button></div>
<div class="card"><h2>Imitatio Christi</h2><div class="mut">Thomas à Kempis – ${esc(IMITATIO[doy()%IMITATIO.length][0])}</div><p>${esc(IMITATIO[doy()%IMITATIO.length][1])}</p><div class="mut">Reflecție parafrazată, inspirată din carte. Citește pe larg din ediția ta a cărții.</div></div>
 <div class="card"><h2>Lectura zilei · Oficiul lecturilor</h2><div id="lzb" class="mut">Se încarcă…</div></div>
 ${citatCard()}
 <div class="card"><h2>Joc de catehism</h2><p class="mut">Joacă-te câteva minute pe zi: înveți catehismul și Sfintele Taine.</p><div class="big">${ld('joc',[]).length}</div><div class="mut" style="text-align:center">zile în care ai jucat</div>
 <button id="jg">Deschide jocul Cunoaște-ți credința</button>
 <button class="alt" id="jd">${ld('joc',[]).includes(today())?'Marcat pentru azi ✓':'Am jucat azi'}</button></div>
 <p class="mut">Conținutul e un ajutor pentru viața zilnică; pentru îndrumare personală, vorbește cu duhovnicul sau preotul tău.</p>`;
}
let tm=null;
function bindLinks(){document.querySelectorAll('#jg,.cate-go').forEach(b=>b.onclick=()=>window.open(CATE_URL,'_blank','noopener'));document.querySelectorAll('.cit-go').forEach(b=>b.onclick=()=>window.open(citLink(+b.dataset.i),'_blank','noopener'))}
function jocInit(){const b=$('#jd');if(!b)return;b.onclick=()=>{const j=ld('joc',[]);if(!j.includes(today())){j.push(today());sv('joc',j)}show()}}
function cronoInit(){
 const mn=$('#mn');if(!mn)return;
 const showT=s=>{$('#cr').textContent=String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
 mn.onchange=()=>showT(mn.value*60);
 $('#cs').onclick=()=>{
  if(tm){clearInterval(tm);tm=null;$('#cs').textContent='Începe';showT(mn.value*60);return}
  let end=Date.now()+mn.value*6e4;$('#cs').textContent='Oprește';
  tm=setInterval(()=>{const s=Math.max(0,Math.round((end-Date.now())/1000));showT(s);
   if(!s){clearInterval(tm);tm=null;$('#cs').textContent='Începe';notif('Rugăciune încheiată','Mulțumește-I lui Dumnezeu. Amin.');if(navigator.vibrate)navigator.vibrate([300,150,300])}},500);
 };
}
function seara(){
 const k='seara-'+today(),r=ld(k,{});const d=doy();
 const qs=[0,1,2,3].map(i=>SEARA[(d+i)%SEARA.length]);
 const hist=Object.keys(localStorage).filter(x=>x.startsWith(NS+'seara-')).map(x=>x.slice(NS.length)).sort().reverse().slice(1,6);
 return `<div class="card"><h2>Cercetarea serii</h2><div class="mut">Răspunde cinstit în fața lui Dumnezeu. Rămâne doar pe telefonul tău.</div>
 ${qs.map((q,i)=>`<div class="q">${esc(q)}</div><textarea rows="2" data-q="${i}">${esc(r[i]||'')}</textarea>`).join('')}
 <button id="ss">Salvează</button><div id="ok" class="mut"></div></div>
 <div class="card"><h2>Rugăciune de seară</h2><p>Doamne, îți mulțumesc pentru ziua aceasta. Iartă-mi ce am greșit în gând, în cuvânt și în faptă. Păzește-mă în noapte și fă-mă mai bun mâine. Amin.</p></div>
 ${hist.length?`<div class="card"><h2>Zile anterioare</h2>${hist.map(h=>`<div class="mut">${h.slice(6)} — ${Object.keys(ld(h,{})).length} răspunsuri salvate</div>`).join('')}</div>`:''}`;
}
function seaInit(){const b=$('#ss');if(!b)return;b.onclick=()=>{const o={};document.querySelectorAll('textarea[data-q]').forEach(t=>o[t.dataset.q]=t.value);sv('seara-'+today(),o);$('#ok').textContent='Salvat.'}}
function spovada(){
 const c=ld('spov',{frecv:30,ultima:''});
 let info='Setează data ultimei spovezi.';
 if(c.ultima){const next=new Date(c.ultima);next.setDate(next.getDate()+ +c.frecv);
  const z=Math.ceil((next-new Date(today()))/864e5);
  info=z>0?`<div class="big">${z}</div><div style="text-align:center">zile până la următoarea spovadă (${next.toISOString().slice(0,10)})</div>`:`<div class="big">Este timpul</div><div style="text-align:center">Ai depășit termenul cu ${-z} zile. Caută un preot.</div>`}
 const nume=P.rit==='gr'?'Pocăința':'Spovada';
 return `<div class="card"><h2>${nume} – reamintire</h2>${info}
 <label>Data ultimei spovezi</label><input type="date" id="ul" value="${c.ultima}">
 <label>Reamintește-mi la fiecare</label><select id="fr">${[[14,'2 săptămâni'],[30,'o lună'],[60,'2 luni'],[90,'3 luni']].map(([v,t])=>`<option value="${v}" ${v==c.frecv?'selected':''}>${t}</option>`).join('')}</select>
 <button id="sp">Salvează</button><button class="alt" id="nt">Activează notificările</button>
 <p class="mut">Notificările apar când aplicația se deschide sau rulează în fundal; pe unele telefoane browserul nu trimite reamintiri cu aplicația închisă. Pune și o alarmă în telefon.</p></div>
 <div class="card"><h2>Pregătirea pentru spovadă</h2><ul><li>Rugăciune scurtă către Duhul Sfânt.</li><li>Cercetarea cugetului (vezi fila Seara).</li><li>Căința sinceră și hotărârea de îndreptare.</li><li>Mărturisirea clară a păcatelor.</li><li>Împlinirea canonului/penitenței primite.</li></ul></div>`;
}
function spoInit(){
 const b=$('#sp');if(!b)return;
 b.onclick=()=>{sv('spov',{ultima:$('#ul').value,frecv:+$('#fr').value});show()};
 $('#nt').onclick=async()=>{if('Notification'in window){const r=await Notification.requestPermission();alert(r==='granted'?'Notificările sunt active.':'Notificările nu au fost permise.')}else alert('Browserul nu suportă notificări.')};
}
function notif(t,b){if('Notification'in window&&Notification.permission==='granted'){navigator.serviceWorker?.ready.then(r=>r.showNotification(t,{body:b,icon:'icon-192.png'})).catch(()=>new Notification(t,{body:b}))}}
function taine(){
 const r=TAINE[P.rit];
 return `<div class="card"><h2>Sfintele Taine</h2><div class="mut">${r.nume}</div>
 ${r.lista.map(t=>`<div class="q">${esc(t[0])}</div><div>${esc(t[1])}</div>`).join('')}<button class="cate-go">Învață Tainele în joc</button></div>`;
}
function setari(){
 return `<div class="card"><h2>Profilul meu</h2>
 <label>Starea de viață</label><select id="st"><option value="necasatorit" ${P.stare=='necasatorit'?'selected':''}>Necăsătorit(ă)</option><option value="casatorit" ${P.stare=='casatorit'?'selected':''}>Căsătorit(ă)</option></select>
 <label>Vârsta</label><input id="va" type="number" value="${P.varsta}">
 <label>Ritul</label><select id="ri"><option value="gr" ${P.rit=='gr'?'selected':''}>Greco-catolic</option><option value="ro" ${P.rit=='ro'?'selected':''}>Romano-catolic</option></select>
 <button id="sg">Salvează</button></div>${scrProfil()}`;
}
function setInit(){const b=$('#sg');if(!b)return;b.onclick=()=>{P={stare:$('#st').value,varsta:+$('#va').value||30,rit:$('#ri').value};sv('profil',P);tab='azi';show()}}

const TABS=[['azi','☀️','Azi'],['seara','🌙','Seara'],['spov','🕊️','Spovadă'],['taine','✝️','Taine'],['lec','📖','Lecturi'],['set','⚙️','Profil']];
function show(){
 $('#sub').textContent=(P.rit==='gr'?'Greco-catolic':'Romano-catolic')+' · '+(P.stare==='casatorit'?'căsătorit':'necăsătorit');
 $('#nav').innerHTML=TABS.map(t=>`<button class="${t[0]==tab?'on':''}" data-t="${t[0]}" style="flex:1">${t[1]}<br>${t[2]}</button>`).join('');
 document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{if(b.dataset.t==='lec'&&tab==='lec')RD=null;tab=b.dataset.t;show()});
 $('#app').innerHTML={azi,seara,spov:spovada,taine,lec:lecturi,set:setari}[tab]();
 cronoInit();jocInit();lzInit();lecInit();seaInit();bindLinks();spoInit();setInit();scrInit();
 bindTasks();
}
function start(){if(!P)return setup();show();
 const c=ld('spov',null);
 if(c&&c.ultima){const n=new Date(c.ultima);n.setDate(n.getDate()+ +c.frecv);if(n<=new Date(today())&&ld('nt-'+today(),0)==0){sv('nt-'+today(),1);notif('Este timpul pentru spovadă','Ai trecut de termenul ales. Caută un preot.')}}
}
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
start();
