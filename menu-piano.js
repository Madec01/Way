// One transport across cache preparation, studio ident, advice and home.
(() => {
  const el=id=>document.getElementById(id);
  const piano=el('menuPiano'), enabled=el('pianoEnabled'), sound=el('introSound');
  let volume=85, fade, blocked=false;
  try {
    enabled.checked=localStorage.riftPiano!=='off';
    volume=Number(localStorage.riftVolume??85);
  } catch {}
  const wanted=()=>enabled.checked && volume>0 && !document.hidden &&
    !el('home').hidden && el('stage').hidden && el('tapPad').hidden &&
    !el('cover').classList.contains('audition') &&
    !document.querySelector('#studio[open],#recorder[open],#conductor[open],#mixer[open],#panel[open]');
  function sync(){
    clearInterval(fade);
    if(!wanted()){
      sound.hidden=true;
      piano.pause();
      return;
    }
    const gain=Math.min(1,volume/100)*.73;
    if(!piano.paused){piano.volume=gain;return}
    piano.volume=0;
    piano.play().then(()=>{
      blocked=false;
      sound.hidden=true;
      clearInterval(fade);
      fade=setInterval(()=>{
        piano.volume=Math.min(gain,piano.volume+.035);
        if(piano.volume>=gain||piano.paused)clearInterval(fade);
      },25);
    }).catch(error=>{
      if(error.name==='NotAllowedError'&&wanted()){
        blocked=true;
        sound.hidden=false;
      }
    });
  }
  enabled.onchange=()=>{
    try{localStorage.riftPiano=enabled.checked?'on':'off'}catch{}
    sync();
  };
  el('volume').addEventListener('input',e=>{volume=Number(e.target.value);sync()});
  const watch=new MutationObserver(sync);
  for(const id of ['home','stage','tapPad','studio','recorder','conductor','mixer','panel','cover'])
    watch.observe(el(id),{attributeFilter:[id==='cover'?'class':'hidden','open']});
  document.addEventListener('visibilitychange',sync);
  for(const type of ['click','keydown','pointerup'])
    document.addEventListener(type,()=>{if(blocked&&wanted())sync()},true);
  sync();
})();
