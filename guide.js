(() => {
  const el=id=>document.getElementById(id);
  const panel=el('welcome'), art=el('guideArt'), choices=el('guideChoices');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const steps=['Au cœur du son','Quatre gestes','Les expériences','Le monde bouge trop ?'];
  const gestures=[
    ['Tap','Touche la zone quand la bille bleue rejoint le cercle.'],
    ['Slice','Balaie la bille rouge dans le sens de la flèche.'],
    ['Hold','Maintiens la note dorée. Relâche à la fin de la jauge.'],
    ['Flow','Pose le pouce sur la bille violette et suis la traîne sans lever le doigt.']
  ];
  const experiences=[
    ['Classique','Joue les notes en rythme. Au-dessus de Jouer, choisis tes zones et ta difficulté ou découvre Voyage.','classic'],
    ['Chronofall','Cours en rythme sur Boss 1. Surmonte les obstacles en suivant les accents.','chrono'],
    ['Zen','Suis les gestes à ton rythme, sans pression du score.','zen'],
    ['Live','Glisse tes doigts pour transformer le son et le décor, sans partition.','live']
  ];
  const cameras=[
    ['Doux','Une légère inclinaison accompagne les gestes.','soft'],
    ['Stable','Le décor avance et l’horizon reste droit.','stable'],
    ['Fixe','Le paysage reste immobile derrière les notes.','off'],
    ['360°','Le monde tourne avec la musique et tes gestes.','immersive']
  ];
  const phones=`<svg viewBox="0 0 320 180" fill="none" stroke="currentColor" stroke-width="6">
    <g class="waves" stroke-width="2"><circle cx="160" cy="90" r="76"/><circle cx="160" cy="90" r="66"/></g>
    <path d="M110 101V79a50 50 0 0 1 100 0v22" stroke-linecap="round"/>
    <rect x="106" y="86" width="23" height="48" rx="11" transform="rotate(-12 118 110)"/>
    <rect x="191" y="86" width="23" height="48" rx="11" transform="rotate(12 202 110)"/>
    <path stroke="#e2bbff" stroke-width="4" stroke-linecap="round" d="M143 95v10m8-18v26m9-34v42m9-35v28m8-19v10"/></svg>`;
  let page,timer;
  function clean(){
    clearTimeout(timer);
    art.querySelector('video')?.pause();
    art.replaceChildren();
  }
  function show(i){
    page=i;
    clean();
    choices.replaceChildren();
    el('guideTitle').textContent=steps[i];
    el('guideStep').textContent='RIFT　 /　0'+(i+1)+'　·　04';
    el('guideBack').hidden=!i;
    el('guideNext').textContent=['Découvrir RIFT','Voir les modes','Régler la caméra','Terminer'][i];
    if(!i){
      art.innerHTML=phones;
      el('guideCopy').textContent='Avec un casque, tu distingueras mieux les basses, les mélodies et les mouvements stéréo. Commence à volume modéré.';
      return;
    }
    const items=[null,gestures,experiences,cameras][i];
    function select(n,manual=false){
      clean();
      Array.from(choices.children).forEach((b,j)=>b.setAttribute('aria-pressed',j===n));
      const [,copy,key]=items[n];
      el('guideCopy').textContent=copy;
      if(i===1){
        art.innerHTML=`<svg viewBox="0 0 320 180" class="demo g${n}" fill="none" stroke="currentColor">
          <circle cx="160" cy="99" r="36" opacity=".55" stroke-width="2"/>
          ${n===3?'<path class="trace" d="M160 99 C180 90 186 45 227 52 Q252 58 271 34" stroke-width="16" stroke-linecap="round"/>':''}
          <g class="orb"><circle cx="160" cy="99" r="25" fill="currentColor"/><circle cx="154" cy="91" r="8" fill="white" opacity=".6"/></g>
          ${n===1?'<path d="M143 116l35-35h-26m26 0v26" stroke="white" stroke-width="6"/>':''}
          ${n===2?'<circle class="gauge" cx="160" cy="99" r="37" pathLength="100" stroke-width="6"/>':''}
          <circle class="finger" cx="160" cy="99" r="14" fill="#12152b88" stroke="white" stroke-width="3"/></svg>`;
      }else if(i===2){
        const video=document.createElement('video');
        video.poster='cards/'+key+'.webp';
        video.muted=video.loop=video.playsInline=true;
        art.append(video);
        if(!reduced.matches){
          video.src='cards/'+key+'.webm';
          video.play().catch(()=>{});
        }
      }else{
        art.innerHTML=`<div class="scope ${key}">${'<i></i>'.repeat(6)}</div>`;
        el('guideCopy').textContent=copy+' Modifiable dans Réglages ou Pause → Caméra.';
        if(manual){
          const camera=el('autoMotion');
          camera.value=key;
          camera.dispatchEvent(new Event('change'));
          if(!camera.onchange)try{localStorage.riftCamera26=key}catch{}
        }
      }
      if(!manual&&i!==3&&!reduced.matches&&n<items.length-1)
        timer=setTimeout(()=>select(n+1),i===1?2650:3600);
    }
    items.forEach(([label],n)=>{
      const b=document.createElement('button');
      b.textContent=label;b.onclick=()=>select(n,true);choices.append(b);
    });
    select(i===3?Math.max(0,cameras.findIndex(a=>a[2]===el('autoMotion').value)):0);
  }
  function start(){
    if(panel.open)return;
    panel.showModal();show(0);el('guideNext').focus();
  }
  panel.onclose=()=>{clean();try{localStorage.riftWelcome84='1'}catch{}};
  el('leaveGuide').onclick=()=>panel.close();
  el('guideBack').onclick=()=>show(page-1);
  el('guideNext').onclick=()=>page===3?panel.close():show(page+1);
  el('replayGuide').onclick=start;
  const ident=el('studioIdent');
  function afterIntro(){
    if(ident.open)ident.addEventListener('close',start,{once:true});
    else start();
  }
  el('resetWelcome').onclick=()=>{
    el('settings').close();
    try{localStorage.removeItem('riftWelcome84')}catch{}
    ident.dispatchEvent(new Event('replayIdent'));
    afterIntro();
  };
  if(location.hash)return;
  try{if(localStorage.riftWelcome84)return}catch{}
  afterIntro();
})();
