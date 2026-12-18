
const N=7;
const CL=['#ffb300','#ff7043','#29b6f6','#ab47bc','#ec407a','#26d07c'];
const SETS=[['🪔','🍞','🐟','📜','🍇','🕊️'],['⭐','🌾','⚓','👑','🌹','🕊️'],['🔥','🐑','🌊','⛰️','❤️','🕊️'],['☀️','🍇','🌈','📖','🙏','🕊️'],['🌙','🏔️','🛡️','🏠','💎','🕊️'],['🌟','🛤️','🔑','⛺','👑','🕊️'],['🎵','🌅','🔔','🚪','🎁','🕊️'],['✝️','🌳','💧','📖','🕊️','⭐'],['🌌','🌊','🔥','🐦','🐑','❤️'],['🌷','🌈','🍎','🎶','👑','☀️']];
let T=[];function setT(){T=CL.map((c,i)=>({c,e:SETS[Math.floor(li/5)][i]}))}
const LV=[
 {t:'Creația',g:0,n:12,m:18,r:'Geneza 1:3',v:'Dumnezeu a zis: „Să fie lumină!” Și a fost lumină.'},
 {t:'Pustia',g:1,n:15,m:18,r:'Ioan 6:35',v:'Isus le-a zis: „Eu sunt Pâinea vieții; cine vine la Mine nu va flămânzi niciodată.”'},
 {t:'Marea Galileii',g:2,n:16,m:18,r:'Matei 4:19',v:'„Veniți după Mine și vă voi face pescari de oameni.”'},
 {t:'Cuvântul',g:3,n:16,m:17,r:'Psalmul 119:105',v:'Cuvântul Tău este o candelă pentru picioarele mele și o lumină pe cărarea mea.'},
 {t:'Via',g:4,n:18,m:17,r:'Ioan 15:5',v:'„Eu sunt Viţa, voi sunteți mladițele.”'},
 {t:'Lumina lumii',g:0,n:20,m:17,r:'Ioan 8:12',v:'„Eu sunt Lumina lumii; cine Mă urmează pe Mine nu va umbla în întuneric, ci va avea lumina vieții.”'},
 {t:'Aripi',g:5,n:18,m:17,r:'Isaia 40:31',v:'Dar cei ce se încred în Domnul își înnoiesc puterea, își iau zborul ca vulturii.'},
 {t:'Pâinea zilnică',g:1,n:20,m:16,r:'Matei 6:11',v:'Dă-ne astăzi pâinea noastră cea de toate zilele.'},
 {t:'Pescarul',g:2,n:22,m:16,r:'Luca 5:10',v:'Nu te teme; de acum înainte vei fi pescar de oameni.'},
 {t:'Lumina biruie',g:0,n:22,m:16,r:'Ioan 1:5',v:'Lumina strălucește în întuneric, și întunericul n-a biruit-o.'},
 {t:'Păstorul',g:1,n:20,m:17,r:'Psalmul 23:1-2',v:'Domnul este Păstorul meu: nu voi duce lipsă de nimic. El mă paște în pășuni verzi și mă duce la ape de odihnă.'},
 {t:'Marea iubire',g:4,n:20,m:17,r:'Ioan 3:16',v:'Fiindcă atât de mult a iubit Dumnezeu lumea, că a dat pe singurul Lui Fiu, pentru ca oricine crede în El să nu piară, ci să aibă viața veșnică.'},
 {t:'Marea lumină',g:0,n:22,m:17,r:'Isaia 9:2',v:'Poporul care umbla în întuneric vede o mare lumină; peste cei ce locuiau în țara umbrei morții strălucește lumina.'},
 {t:'Fără frică',g:0,n:22,m:17,r:'Psalmul 27:1',v:'Domnul este lumina și mântuirea mea: de cine să mă tem? Domnul este sprijinitorul vieții mele: de cine să-mi fie frică?'},
 {t:'Cetatea de pe munte',g:3,n:24,m:18,r:'Matei 5:14-16',v:'Voi sunteți lumina lumii. O cetate zidită pe un munte nu poate să rămână ascunsă. Tot așa să lumineze lumina voastră înaintea oamenilor, ca ei să vadă faptele voastre bune și să slăvească pe Tatăl vostru care este în ceruri.'},
 {t:'Încrederea',g:3,n:22,m:17,r:'Proverbe 3:5-6',v:'Încrede-te în Domnul din toată inima ta și nu te bizui pe înțelepciunea ta. Gândește-te la El în toate căile tale, și El îți va netezi cărările.'},
 {t:'Nu te teme',g:5,n:24,m:17,r:'Isaia 41:10',v:'Nu te teme de nimic, căci Eu sunt cu tine; nu te uita cu îngrijorare, căci Eu sunt Dumnezeul tău; Eu te întăresc, tot Eu îți vin în ajutor, tot Eu te sprijin cu dreapta Mea cea biruitoare.'},
 {t:'Credința',g:4,n:24,m:18,r:'1 Corinteni 13:4-13',v:'Dragostea este îndelung răbdătoare, dragostea este plină de bunătate; dragostea nu pizmuiește; dragostea nu se laudă, nu se umflă de mândrie. Acum rămân aceste trei: credința, nădejdea și dragostea; dar cea mai mare dintre ele este dragostea.'},
 {t:'Cuvântul făcut lumină',g:0,n:26,m:18,r:'Ioan 1:1-5',v:'La început era Cuvântul, și Cuvântul era cu Dumnezeu, și Cuvântul era Dumnezeu. Toate lucrurile au fost făcute prin El. În El era viața, și viața era lumina oamenilor. Lumina strălucește în întuneric, și întunericul n-a biruit-o.'},
 {t:'Lumina veșnică',g:0,n:28,m:19,r:'Apocalipsa 22:5',v:'Acolo nu va mai fi noapte; și nu vor mai avea trebuință nici de lumina lămpii, nici de lumina soarelui, căci Domnul Dumnezeu îi va lumina. Și vor împărăți în vecii vecilor.'},
 {t:'Ochii spre munți',g:1,n:22,m:17,r:'Psalmul 121:1-2',v:'Îmi ridic ochii spre munți... De unde îmi va veni ajutorul? Ajutorul meu vine de la Domnul, care a făcut cerurile și pământul.'},
 {t:'Fii tare',g:2,n:24,m:17,r:'Iosua 1:9',v:'Nu ți-am poruncit eu: Fii tare și îndrăznește? Nu te înspăimânta și nu te îngrozi, căci Domnul, Dumnezeul tău, este cu tine oriunde vei merge.'},
 {t:'Odihnă',g:0,n:24,m:18,r:'Matei 11:28-30',v:'Veniți la Mine, toți cei trudiți și împovărați, și Eu vă voi da odihnă. Luați asupra voastră jugul Meu și învățați de la Mine, căci Eu sunt blând și smerit cu inima; și veți găsi odihnă pentru sufletele voastre.'},
 {t:'Adăpost',g:3,n:24,m:18,r:'Psalmul 46:1,10',v:'Dumnezeu este adăpostul și ocrotirea noastră, un ajutor care nu lipsește niciodată în nevoi. Stați liniștiți și să știți că Eu sunt Dumnezeu!'},
 {t:'Spre bine',g:4,n:26,m:18,r:'Romani 8:28',v:'De altă parte, știm că toate lucrurile lucrează împreună spre binele celor ce iubesc pe Dumnezeu, și anume spre binele celor care sunt chemați după planul Său.'},
 {t:'Calea',g:1,n:26,m:18,r:'Ioan 14:6,27',v:'Eu sunt calea, adevărul și viața. Nimeni nu vine la Tatăl decât prin Mine. Vă las pacea, vă dau pacea Mea. Nu v-o dau cum o dă lumea. Să nu vi se tulbure inima și să nu se înfricoșeze.'},
 {t:'Putere',g:4,n:26,m:19,r:'2 Timotei 1:7; Filipeni 4:13',v:'Căci Dumnezeu nu ne-a dat un duh de frică, ci de putere, de dragoste și de chibzuință. Pot totul în Hristos, care mă întărește.'},
 {t:'Sub aripile Lui',g:3,n:26,m:19,r:'Psalmul 91:1-2',v:'Cine locuiește sub ocrotirea Celui Preaînalt se odihnește la umbra Celui Atotputernic. Eu zic Domnului: „Tu ești locul meu de adăpost și cetățuia mea, Dumnezeul meu, în care mă încred!”'},
 {t:'Valea umbrei',g:5,n:28,m:19,r:'Psalmul 23:4',v:'Chiar dacă ar fi să merg prin valea umbrei morții, nu mă tem de rău, căci Tu ești cu mine; toiagul și nuiaua Ta mă mângâie.'},
 {t:'Binecuvântarea',g:0,n:30,m:20,r:'Numeri 6:24-26',v:'Domnul să te binecuvânteze și să te păzească! Domnul să facă să lumineze Fața Lui peste tine și să Se îndure de tine! Domnul să-Și întoarcă Fața spre tine și să-ți dea pacea!'},
 {t:'Cântare de bucurie',g:0,n:26,m:19,r:'Psalmul 100:1-2',v:'Strigați de bucurie către Domnul, toți locuitorii pământului! Slujiți Domnului cu bucurie, veniți înaintea Lui cu cântări de veselie!'},
 {t:'Dimineața harului',g:1,n:26,m:19,r:'Plângerile 3:22-23',v:'Îndurările Domnului nu sunt încă sfârșite, bunătățile Lui nu sunt încă la capăt, ci se înnoiesc în fiecare dimineață; mare este credincioșia Ta!'},
 {t:'Vestea bună',g:2,n:28,m:19,r:'Luca 2:10-11',v:'Nu vă temeți; căci vă aduc o veste bună, care va fi o mare bucurie pentru tot norodul: azi, în cetatea lui David, vi s-a născut un Mântuitor, care este Hristos, Domnul.'},
 {t:'Bateți și vi se va deschide',g:3,n:28,m:20,r:'Matei 7:7-8',v:'Cereți, și vi se va da; căutați, și veți găsi; bateți, și vi se va deschide. Căci oricine cere, primește; cine caută, găsește; și celui ce bate, i se va deschide.'},
 {t:'Darul harului',g:4,n:28,m:20,r:'Efeseni 2:8-9',v:'Căci prin har ați fost mântuiți, prin credință. Și aceasta nu vine de la voi: este darul lui Dumnezeu. Nu prin fapte, ca să nu se laude nimeni.'},
 {t:'Învierea',g:0,n:30,m:20,r:'Ioan 11:25',v:'Isus i-a zis: „Eu sunt Învierea și Viața. Cine crede în Mine, chiar dacă ar fi murit, va trăi.”'},
 {t:'Cuvânt în inimă',g:3,n:30,m:20,r:'Psalmul 119:11',v:'Strâng cuvântul Tău în inima mea, ca să nu păcătuiesc împotriva Ta.'},
 {t:'Lacrimi șterse',g:2,n:30,m:21,r:'Apocalipsa 21:4',v:'Va șterge orice lacrimă din ochii lor. Moartea nu va mai fi. Nu va mai fi nici tânguire, nici țipăt, nici durere.'},
 {t:'Cu voi în toate zilele',g:4,n:32,m:21,r:'Matei 28:20',v:'Și iată că Eu sunt cu voi în toate zilele, până la sfârșitul veacului.'},
 {t:'Am privit slava Lui',g:5,n:34,m:22,r:'Ioan 1:14',v:'Și Cuvântul S-a făcut trup și a locuit printre noi, plin de har și de adevăr. Și noi am privit slava Lui, slavă pe care o are de la Tatăl, ca Fiu unic al Tatălui.'},
 {t:'Cerurile spun slava',g:0,n:30,m:21,r:'Psalmul 19:1',v:'Cerurile spun slava lui Dumnezeu, și întinderea lor vestește lucrarea mâinilor Lui.'},
 {t:'Prin ape și prin foc',g:1,n:30,m:21,r:'Isaia 43:2',v:'Când vei trece prin ape, Eu voi fi cu tine; când vei trece prin râuri, nu te vor îneca; când vei umbla prin foc, nu te vei arde, și flacăra nu te va aprinde.'},
 {t:'Păsările cerului',g:3,n:32,m:22,r:'Matei 6:26',v:'Priviți la păsările cerului: ele nu seamănă, nici nu secerează, nici nu strâng nimic în grânare; și Tatăl vostru cel ceresc le hrănește. Oare nu sunteți voi mai de preț decât ele?'},
 {t:'Păstorul cel bun',g:4,n:32,m:22,r:'Ioan 10:11',v:'Eu sunt Păstorul cel bun. Păstorul cel bun își dă viața pentru oi.'},
 {t:'Cea mai mare dragoste',g:5,n:32,m:22,r:'Ioan 15:12-13',v:'Aceasta este porunca Mea: Să vă iubiți unii pe alții, cum v-am iubit Eu. Nimeni n-are mai multă dragoste decât acela care își dă viața pentru prietenii săi.'},
 {t:'Desfătarea inimii',g:0,n:34,m:23,r:'Psalmul 37:4-5',v:'Domnul să-ți fie desfătarea, și El îți va da tot ce-ți dorește inima. Încredințează-ți soarta în mâna Domnului, încrede-te în El, și El va lucra.'},
 {t:'Fericiții',g:4,n:34,m:23,r:'Matei 5:3-4',v:'Fericiți cei săraci în duh, căci a lor este Împărăția cerurilor! Fericiți cei ce plâng, căci ei vor fi mângâiați!'},
 {t:'Roada Duhului',g:2,n:34,m:23,r:'Galateni 5:22-23',v:'Roada Duhului, dimpotrivă, este: dragostea, bucuria, pacea, îndelunga răbdare, bunătatea, facerea de bine, credincioșia, blândețea, înfrânarea poftelor.'},
 {t:'Nu uita binefacerile',g:3,n:36,m:24,r:'Psalmul 103:1-2',v:'Binecuvântează, suflete, pe Domnul, și tot ce este în mine să binecuvânteze Numele Lui cel sfânt! Binecuvântează, suflete, pe Domnul, și nu uita niciuna din binefacerile Lui!'},
 {t:'Lumina cetății',g:5,n:38,m:25,r:'Apocalipsa 21:23',v:'Cetatea n-are nevoie nici de soare, nici de lună, ca s-o lumineze; căci o luminează slava lui Dumnezeu, și Mielul este lumina ei.'}
];
let b=[],li=0,moves=0,col=0,sel=-1,busy=true,prayer=false,pop=new Set(),fresh=new Set(),got=[],score=0,best=0;
try{best=+localStorage.getItem('pl_best')||0}catch(e){}

/* ── Clasament (leaderboard) ── */
function getSb(){return window.sb||null}
function getUid(){try{const sb=getSb();if(sb&&sb.auth&&sb.auth.getSession){return null}for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(/^sb-.*-auth-token$/.test(k)){const v=JSON.parse(localStorage.getItem(k));return v&&(v.user&&v.user.id||v.currentSession&&v.currentSession.user&&v.currentSession.user.id)||null}}}catch(e){}return null}
async function saveScore(finalScore){try{const sb=getSb();if(!sb)return;const uid=getUid();if(!uid)return;await sb.from('game_scores').upsert({user_id:uid,score:finalScore,updated_at:new Date().toISOString()},{onConflict:'user_id',ignoreDuplicates:false})}catch(e){console.warn('saveScore:',e)}}
async function showLeaderboard(){const sb=getSb();const modal=$('modal'),card=$('card');modal.classList.add('on');card.innerHTML='<h2>🏆 Clasament</h2><p style="color:#888;font-size:15px">Se încarcă…</p>';try{if(!sb)throw new Error('no sb');const{data,error}=await sb.from('game_scores').select('score, user_id, profiles(name, avatar_path)').order('score',{ascending:false}).limit(10);if(error)throw error;const uid=getUid();let rows='';(data||[]).forEach((row,i)=>{const name=(row.profiles&&row.profiles.name)||'Membru';const isMe=row.user_id===uid;const medal=i===0?'🥇':i===1?'🥈':i===2?'🥉':`<span style="display:inline-block;width:22px;text-align:right;font-weight:700;color:#8B0000">${i+1}.</span>`;rows+=`<div style="display:flex;align-items:center;gap:10px;padding:9px 0;border-bottom:1px solid #eee${isMe?';background:#fff8f0;border-radius:10px;padding:9px 8px':''}"><span style="font-size:22px;min-width:28px;text-align:center">${medal}</span><span style="flex:1;font-size:17px;font-weight:${isMe?700:500}">${esc(name)}${isMe?' <span style="color:#8B0000;font-size:13px">(tu)</span>':''}</span><span style="font-weight:700;font-size:17px;color:#8B0000">${row.score}</span></div>`});card.innerHTML=`<h2>🏆 Clasament</h2>${rows||'<p style="color:#888">Niciun scor încă.</p>'}<button class="b" id="ok" style="margin-top:16px">Închide</button>`;$('ok').onclick=()=>modal.classList.remove('on');$('ok').focus()}catch(e){card.innerHTML=`<h2>🏆 Clasament</h2><p style="color:#888">Nu s-a putut încărca clasamentul.</p><button class="b" id="ok">Închide</button>`;$('ok').onclick=()=>modal.classList.remove('on')}}
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
const $=id=>document.getElementById(id),sleep=ms=>new Promise(r=>setTimeout(r,ms)),rnd=()=>Math.floor(Math.random()*T.length);

function matches(){const s=new Set();
 for(let r=0;r<N;r++){for(let c=0;c<N;){const t=b[r*N+c];let k=c;while(k<N&&b[r*N+k]===t)k++;
  if(t>=0&&k-c>=3){for(let i=c;i<k;i++)s.add(r*N+i);if(k-c>=4)for(let i=0;i<N;i++)s.add(r*N+i)}c=k}}
 for(let c=0;c<N;c++){for(let r=0;r<N;){const t=b[r*N+c];let k=r;while(k<N&&b[k*N+c]===t)k++;
  if(t>=0&&k-r>=3){for(let i=r;i<k;i++)s.add(i*N+c);if(k-r>=4)for(let i=0;i<N;i++)s.add(i*N+c)}r=k}}
 return s}
function swap(a,c){[b[a],b[c]]=[b[c],b[a]]}
function hasMove(){for(let i=0;i<N*N;i++){for(const j of [i+1,i+N]){
 if(j>=N*N||(j===i+1&&j%N===0))continue;swap(i,j);const ok=matches().size>0;swap(i,j);if(ok)return true}}return false}
function fill(){do{b=Array.from({length:N*N},rnd)}while(matches().size||!hasMove())}

function render(shake=-1){const g=$('grid');g.innerHTML='';
 b.forEach((v,i)=>{const d=document.createElement('div');d.className='t'+(i===sel?' sel':'')+(pop.has(i)?' pop':'')+(fresh.has(i)?' fresh':'')+(i===shake?' shake':'')+(hints.has(i)?' hintd':'');
  if(T[v])d.style.setProperty('--c',T[v].c);else d.style.visibility='hidden';d.textContent=T[v]?T[v].e:'';d.dataset.i=i;d.setAttribute('role','gridcell');g.appendChild(d)});
 const L=LV[li];$('lvl').textContent='Nivelul '+(li+1)+': '+L.t;
 $('goal').textContent='Adună '+T[L.g].e+' '+Math.min(col,L.n)+'/'+L.n;
 $('moves').textContent='Mutări: '+moves;$('fill').style.width=Math.min(100,col/L.n*100)+'%';$('path').innerHTML=LV.map((_,k)=>'<i class="'+(k<li?'d':k===li?'c':'')+'"></i>').join('');$('score').innerHTML='<span>Punctaj: '+score+'</span><span>Record: '+best+'</span>'}

function gravity(){const old=b.slice();
 for(let c=0;c<N;c++){const k=[];for(let r=N-1;r>=0;r--)if(b[r*N+c]>=0)k.push(b[r*N+c]);
  for(let r=N-1;r>=0;r--){const i=r*N+c;b[i]=k.length?k.shift():rnd()}}
 fresh=new Set();b.forEach((v,i)=>{if(v!==old[i])fresh.add(i)})}

async function resolve(){
 let cb=0;while(true){const m=matches();if(!m.size)break;cb++;if(cb>1)toast('Combo x'+cb+'!');
  m.forEach(i=>{score+=10*cb;if(b[i]===LV[li].g)col++});
  pop=m;render();await sleep(270);pop=new Set();
  m.forEach(i=>b[i]=-1);gravity();render();await sleep(230);fresh=new Set()}
 if(!hasMove()){fill();render()}}

let hints=new Set(),hl=3;
function updLamp(){$('lamp').textContent='💡 Indiciu ('+hl+')'}
function findHint(){let best=null,bs=-1;for(let i=0;i<N*N;i++)for(const j of [i+1,i+N]){if(j>=N*N||(j===i+1&&j%N===0))continue;swap(i,j);const m=matches();let sc=m.size;m.forEach(k=>{if(b[k]===LV[li].g)sc+=3});swap(i,j);if(m.size&&sc>bs){bs=sc;best=[i,j]}}return best}
function hint(){if(busy)return;if(hl<=0){toast('Fără indicii');return}const h=findHint();if(!h)return;hl--;hints=new Set(h);sel=-1;updLamp();render()}
function toast(x){const t=$('toast');t.textContent=x;t.classList.remove('on');void t.offsetWidth;t.classList.add('on')}
function confetti(){for(let k=0;k<55;k++){const e=document.createElement('b');e.className='cf';e.style.cssText='left:'+Math.random()*100+'vw;background:hsl('+Math.random()*360+',90%,60%);animation-delay:'+Math.random()*.5+'s;--dx:'+(Math.random()*140-70)+'px';document.body.appendChild(e);setTimeout(()=>e.remove(),2800)}}
function show(h,html,label,fn,ex){$('card').innerHTML='<h2>'+h+'</h2>'+html+'<button class="b" id="ok">'+label+'</button>'+(ex?' <button class="b" id="ex">'+ex.label+'</button>':'');
 $('modal').classList.add('on');$('ok').onclick=()=>{$('modal').classList.remove('on');fn()};if(ex)$('ex').onclick=()=>ex.fn($('ex'));$('ok').focus()}
async function share(n,el){const t='Am trecut nivelul '+n+' în jocul Privește Lumina! Punctaj: '+score+'.',u=location.origin+'/joc/';
 try{if(navigator.share){await navigator.share({text:t,url:u});return}}catch(e){if(e&&e.name==='AbortError')return}
 try{await navigator.clipboard.writeText(t+' '+u);el.textContent='Copiat!'}catch(e){prompt('Copiază mesajul:',t+' '+u)}}

function start(){setT();hl=3;hints=new Set();updLamp();if(li>0&&li%5===0)toast('Obiecte noi! ✨');col=0;prayer=false;moves=LV[li].m+3;sel=-1;fill();if(resume&&resume.b&&resume.b.length===N*N){b=resume.b.slice();col=resume.col;moves=resume.moves;prayer=!!resume.prayer;hl=resume.hl;updLamp()}resume=null;render();busy=false}

function end(){const L=LV[li];
 if(col>=L.n){got.push(L);busy=true;confetti();score+=moves*20;if(score>best){best=score;try{localStorage.setItem('pl_best',best)}catch(e){}}render();
  const last=li===LV.length-1,n=li+1;last?clearP():saveP(li+1);
  show('Nivel încheiat','<p class="verse">'+L.v+'</p><p class="ref">'+L.r+'</p><p>Bonus mutări rămase: +'+moves*20+'</p>',last?'Vezi versetele tale':'Nivelul următor',()=>{last?finish():(li++,start())},{label:'Distribuie',fn:el=>share(n,el)})}
 else if(moves<=0){busy=true;
  if(!prayer)show('Nu mai ai mutări','<p>Nu renunța! Primești încă 5 mutări, gratuit.</p>','Primește 5 mutări',()=>{prayer=true;moves=5;render();busy=false});
  else show('Aproape!','<p>Mai încearcă o dată. Nivelul se reia de la început.</p>','Încearcă din nou',start)}}

function pkey(){try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(/^sb-.*-auth-token$/.test(k)){const v=JSON.parse(localStorage.getItem(k));const id=v&&(v.user&&v.user.id||v.currentSession&&v.currentSession.user&&v.currentSession.user.id);if(id)return 'pl_prog_'+id}}}catch(e){}return 'pl_prog'}
let resume=null;
function saveP(n,mid){try{localStorage.setItem(pkey(),JSON.stringify({li:n,score,got:got.map(x=>LV.indexOf(x)),mid:mid||null}))}catch(e){}}
function saveMid(){if(moves<=0){saveP(li);return}saveP(li,{b:b.slice(),col,moves,prayer,hl})}
function clearP(){try{localStorage.removeItem(pkey())}catch(e){}}
function loadP(){try{const p=JSON.parse(localStorage.getItem(pkey())||'null');if(p&&p.li>=0&&p.li<LV.length&&(p.li>0||p.score>0||p.mid))return p}catch(e){}return null}
function intro(){const p=loadP();
 if(!p){show('Privește Lumina','<p>Potrivește 3 piese la fel și adună ce cere fiecare nivel. După fiecare nivel primești un verset.</p>','Începe',start);return}
 show('Bine ai revenit!','<p>Ești la nivelul '+(p.li+1)+' din '+LV.length+'.</p><p>Punctaj: '+p.score+'</p>','Continuă',()=>{li=p.li;score=p.score;got=p.got.map(i=>LV[i]).filter(Boolean);resume=p.mid;start()},{label:'Joc nou',fn:()=>{clearP();got=[];li=0;score=0;$('modal').classList.remove('on');start()}})}
function finish(){saveScore(score);show('Călătoria s-a încheiat','<p>Punctaj final: '+score+'</p><p>Ai adunat '+got.length+' versete:</p><p class="ref">'+got.map(x=>x.r).join('<br>')+'</p>','Joacă din nou',()=>{li=0;got=[];score=0;start()},{label:'Distribuie',fn:el=>share(LV.length,el)})}

async function trySwap(a,c){busy=true;sel=-1;hints=new Set();swap(a,c);
 if(!matches().size){render();swap(a,c);await sleep(120);render(a);await sleep(260);render();busy=false;return}
 moves--;render();await sleep(120);await resolve();busy=false;saveMid();end()}

function nb(a,c){const d=Math.abs(a-c);return(d===N)||(d===1&&Math.floor(a/N)===Math.floor(c/N))}
function tap(i){if(busy)return;
 if(sel<0){sel=i;render()}else if(sel===i){sel=-1;render()}else if(nb(sel,i))trySwap(sel,i);else{sel=i;render()}}

let down=null;
$('grid').addEventListener('pointerdown',e=>{const t=e.target.closest('.t');if(t)down={i:+t.dataset.i,x:e.clientX,y:e.clientY}});
window.addEventListener('pointerup',e=>{if(!down||busy){down=null;return}
 const dx=e.clientX-down.x,dy=e.clientY-down.y,i=down.i;down=null;
 if(Math.hypot(dx,dy)<18){tap(i);return}
 let j=Math.abs(dx)>Math.abs(dy)?i+(dx>0?1:-1):i+(dy>0?N:-N);
 if(j<0||j>=N*N||!nb(i,j))return;trySwap(i,j)});

setT();$('lamp').onclick=hint;$('bk').onclick=()=>show('Pasajele tale',got.length?got.map(x=>'<p class="verse" style="font-size:18px">'+x.v+' <span class="ref">'+x.r+'</span></p>').join(''):'<p>Trece primul nivel ca să deblochezi un verset.</p>','Închide',()=>{});if($('lb'))$('lb').onclick=()=>showLeaderboard();
render();
function loggedIn(){return true}/* versiune fara server: se joaca fara cont */
function gate(){const fr=window.top!==window;show('Autentifică-te','<p>Autentifică-te în NIKA ca să poți juca.</p>',fr?'Am înțeles':'Intră în NIKA',()=>{if(fr)gate();else location.href='/?joc=1'})}
loggedIn()?intro():gate();
/* deschis din link (nu in aplicatie): buton Inapoi + back catre peretele NIKA */
if(window.top===window){const h=$('home');if(h)h.hidden=false;
 try{history.replaceState({g:0},'',location.href);history.pushState({g:1},'',location.href)}catch(e){}
 window.addEventListener('popstate',()=>{location.replace('/')})}
if(window.top!==window)document.documentElement.classList.add('framed');
