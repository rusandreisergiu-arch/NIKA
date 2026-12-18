/* Încarcă bibliotecile jocului în ordine. Mai întâi din aplicație (/vendor/), iar dacă nu sunt acolo, de pe CDN.
   Ca jocul să fie complet în pachetul aplicației, pune în /vendor/ fișierele: three.min.js (r128) și peerjs.min.js (1.5.4). */
(function(){
  var V='v=258';
  function load(src){return new Promise(function(ok,no){var s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=function(){s.remove();no(new Error(src))};document.body.appendChild(s)})}
  function lib(local,cdn,ready){
    if(ready())return Promise.resolve();
    return load(local+'?'+V).then(function(){if(!ready())throw 0}).catch(function(){return load(cdn)});
  }
  lib('/vendor/three.min.js','https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',function(){return window.THREE})
  .then(function(){return lib('/vendor/peerjs.min.js','https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js',function(){return window.Peer}).catch(function(){})})
  .then(function(){return lib('/config.js','/config.js',function(){return window.IMPREUNA_CONFIG}).catch(function(){})})
  .then(function(){return lib('/vendor/supabase.js','/vendor/supabase.js',function(){return window.supabase&&window.supabase.createClient}).catch(function(){})})
  .then(function(){return load('game.js?'+V)})
  .then(function(){return load('extra.js?'+V)})
  .catch(function(e){
    var m=document.getElementById('loading-msg');if(m)m.textContent='Nu s-a putut încărca jocul. Verifică conexiunea și reîncarcă.';
  });
})();
