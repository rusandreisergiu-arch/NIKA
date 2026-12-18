/* Vibrație ușoară la atingerea butoanelor (feedback) */
(function(){
  const SEL='#attack-btn,#place-btn,#jump-btn,#craft-btn,.mobile-mode-btn,.hb-slot,.hb-tab,#missions-btn,#inv-btn,#save-orb,#objective-tracker,.place-card';
  document.addEventListener('touchstart',function(e){
    if(e.target.closest&&e.target.closest(SEL)&&navigator.vibrate){try{navigator.vibrate(12)}catch(_){}}
  },{passive:true});
})();