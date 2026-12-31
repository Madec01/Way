// The media clock, UI readiness and current view are independent.
(()=>{
  const el=id=>document.getElementById(id);
  const panel=el('studioIdent'),canvas=el('identArt'),advice=el('headphones');
  const audio=window.pulseAudio, enter=el('enterRift'),skip=el('introSkip');
  let phase,skipped,frame,game=false,update=false,dismiss,previous=0;
  let missed=0,adaptive=false;
  function availability(){
    const busy=phase==='loading'||(phase==='title'&&!(game&&update));
    panel.dataset.busy=String(busy);
    enter.disabled=busy||phase!=='title';
    if(panel.open&&!enter.disabled)enter.focus({preventScroll:true});
  }
  document.addEventListener('rift-ready',()=>{update=true;availability()});
  document.addEventListener('rift-home-ready',()=>{game=true;availability()});
  function stage(next){
    phase=panel.dataset.phase=next;
    availability();
    audio.phase(next);
    if(next!=='studio')panel.dispatchEvent(new Event('tunnel'));
  }
  function draw(now){
    if(!panel.open)return;
    frame=requestAnimationFrame(draw);
    if(document.hidden)return;
    const t=audio.time(),motion=window.pulseMotion;
    const [calm,light,lite]=motion.settings();
    // On a slow renderer Chromium defers the update check until idle.
    // Hold the finished wordmark between its echoes and the disassembly.
    if(!update&&phase==='studio'&&t>8.85&&t<11.15&&adaptive){
      canvas.classList.add('rest');
      return;
    }
    if(canvas.classList.contains('rest'))canvas.classList.remove('rest');
    // Leave room for installation and decoding on software-rendered devices.
    // Once consistently below 30 Hz, simplify the remaining flight once.
    if(!adaptive&&previous&&now-previous>38&&phase!=='title'&&++missed>=12)adaptive=true;
    const limiter=lite||adaptive?30:phase==='title'&&t>21?24:0;
    if(now-previous<limiter&&Math.abs(t-7.55)>.05&&Math.abs(t-18.98)>.05)return;
    previous=now;
    // Once revealed the title stays up, even at the loop point.
    if(phase!=='title'&&t>=motion.cues.title)stage('title');
    else if(phase==='studio'&&t>=motion.cues.tunnel)stage('loading');
    window.paintPulse(canvas,t,phase,motion.sample(t),calm,light,lite||adaptive,skipped);
  }
  function open(resume){
    if(panel.open)return;
    previous=missed=0;adaptive=false;
    skipped=!!resume?.skipped;
    if(resume)audio.restore(resume.time);
    stage(resume?.phase||'studio');
    panel.showModal();
    availability();
    frame=requestAnimationFrame(draw);
  }
  panel.addEventListener('save-pulse',()=>{
    sessionStorage.riftResumeTunnel=JSON.stringify({stamp:Date.now(),time:audio.time(),skipped,phase});
  });
  skip.onclick=()=>{
    skipped=true;
    stage('title');
    audio.skip();
  };
  panel.onclick=e=>{
    if(enter.disabled||e.target===el('introSound')||e.target===skip)return;
    try{sessionStorage.riftIdent='1'}catch{}
    panel.close();
  };
  panel.addEventListener('keydown',()=>panel.classList.add('keyboard'));
  panel.addEventListener('pointerdown',()=>panel.classList.remove('keyboard'));
  panel.oncancel=e=>e.preventDefault();
  panel.onclose=()=>{
    cancelAnimationFrame(frame);
    canvas.width=canvas.height=1;
    recommend();
  };
  function recommend(){
    if(document.hidden){
      document.addEventListener('visibilitychange',recommend,{once:true});
      return;
    }
    if(advice.open||panel.open)return;
    audio.phase('headphones');
    advice.showModal();
    dismiss=setTimeout(()=>advice.close(),4500);
  }
  advice.onclick=()=>advice.close();
  advice.onclose=()=>{clearTimeout(dismiss);audio.phase('menu')};
  panel.addEventListener('replayIdent',()=>{
    if(!panel.open){audio.replay();open()}
  });
  let resume,seen;
  try{
    const raw=sessionStorage.riftResumeTunnel;
    delete sessionStorage.riftResumeTunnel;
    seen=sessionStorage.riftIdent;
    const state=JSON.parse(raw||'null');
    if(state===1)resume={phase:'loading',time:11.36};
    else if(state&&Date.now()-state.stamp<60000&&Number.isFinite(state.time)
        &&['studio','loading','title'].includes(state.phase))resume=state;
  }catch{}
  if(location.hash||(!resume&&seen)){
    audio.phase('menu');
    if(!location.hash)document.addEventListener('rift-ready',recommend,{once:true});
  }else open(resume);
})();
