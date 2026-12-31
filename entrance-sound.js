// One persistent streaming transport. It never uses the gameplay clock or gain.
window.pulseAudio=(()=>{
  const $=id=>document.getElementById(id);
  const read=(key,fallback)=>{try{return localStorage.getItem(key)??fallback}catch{return fallback}};
  const save=(key,v)=>{try{localStorage.setItem(key,v)}catch{}};
  const ratio=n=>Math.min(1,Math.max(0,+n/100))||0;
  let enabled=read('riftPiano','on')!=='off',master=ratio(read('riftVolume',85)),personal=ratio(read('riftHomeVolume',100));
  const media=document.createElement('audio');
  media.id='firstPulse';
  media.preload='auto';
  media.loop=true;
  media.hidden=true;
  document.body.append(media);
  let graph,node;
  // iOS may ignore media.volume. Use a single private gain there only.
  media.volume=0;
  if(media.volume!==0&&window.AudioContext){
    try{
      graph=new AudioContext();
      node=graph.createGain();node.gain.value=0;
      graph.createMediaElementSource(media).connect(node).connect(graph.destination);
    }catch{graph=null;node=null}
  }
  const weights={studio:.85,loading:.8,title:.75,headphones:.35,menu:.35};
  let scene,preview=false,releasePreview,blocked=false,failed=false,loading=false;
  let pending=false,running=false,revision=0,frame,level=0,target=0,priming=false,aligned=false;
  let foreground=!document.hidden,priority=!!location.hash;
  const now=()=>performance.now()*.001;
  let anchor=0,epoch=now(),moving=false;
  // Give cold media a brief preroll before switching to silent time. Never
  // seek over the opening arpeggio just because asset headers arrived late.
  const fallback=()=>anchor+(moving?Math.max(0,now()-epoch):0);
  function time(){
    if(running&&!media.paused)return media.currentTime;
    return fallback();
  }
  function mark(t,advance){
    anchor=t;epoch=now();moving=advance;
  }
  function cinema(){return scene==='studio'||scene==='loading'||scene==='title'}
  function occupied(){
    return priority||$('home')?.hidden||$('stage')?.hidden===false||$('tapPad')?.hidden===false||
      ['panel','studio','stageCard','mixer','recorder','conductor'].some(id=>$(id)?.open);
  }
  const wanted=()=>!!scene&&enabled&&master>0&&personal>0&&foreground&&!preview&&!occupied();
  function prompt(){
    const show=wanted()&&!failed&&(blocked||(!media.src&&!navigator.userActivation?.hasBeenActive));
    if($('introSound'))$('introSound').hidden=!(show&&cinema());
    if($('homeSound'))$('homeSound').hidden=!(show&&scene==='menu');
  }
  function apply(v){
    level=v;
    if(node)node.gain.value=v;
    else media.volume=v;
  }
  function fade(v,duration){
    if(target===v&&duration>0)return;
    target=v;
    cancelAnimationFrame(frame);
    const start=now(),from=level;
    function tick(){
      const u=duration?Math.min(1,(now()-start)/duration):1;
      apply(from+(v-from)*u);
      if(u<1)frame=requestAnimationFrame(tick);
    }
    tick();
  }
  function mix(seconds){
    const settings=$('settings')?.open;
    const weight=settings ? .2 : weights[scene];
    fade(master*personal*weight,seconds??(settings ? .35 : scene==='headphones' ? 1 : .3));
  }
  function pause(){
    revision++;
    pending=false;priming=false;
    const t=time();
    running=false;
    mark(t,foreground&&cinema()&&!occupied());
    fade(0,0);
    media.pause();
    prompt();
  }
  function seek(t){
    if(media.readyState<1||!Number.isFinite(t))return;
    if(Number.isFinite(media.duration)&&media.duration>0)t%=media.duration;
    try{media.currentTime=t}catch{/* Retry on canplay if the range is not available yet. */}
  }
  function start(){
    if(pending||running||!wanted()||failed)return;
    if(!media.src){
      if(loading)return;
      loading=true;
      const path='assets/entrance/first-pulse.mp3';
      Promise.resolve(window.firstPulseAsset?.(path)??path).then(src=>{
        loading=false;
        media.src=src;
        start();
      }).catch(()=>{loading=false;failed=true;pause()});
      return;
    }
    pending=true;aligned=false;
    const ticket=++revision;
    if(!priming&&media.readyState>=1&&Math.abs(fallback()-media.currentTime)>.065){seek(fallback());aligned=true}
    if(graph)graph.resume().catch(()=>{});
    if(priming)mix(.07);
    media.play().then(()=>{
      if(ticket!==revision)return;
      pending=false;
      if(!wanted())return pause();
      if(graph&&graph.state!=='running'){blocked=true;pause()}
    }).catch(err=>{
      if(ticket!==revision)return;
      pending=false;
      blocked=err.name==='NotAllowedError'||err.name==='AbortError';
      failed=!blocked;
      pause();
    });
  }
  function sync(seconds){
    if(!wanted()){pause();return}
    if(!running){
      if(!priming)mark(fallback(),cinema());
      if(!blocked)start();
    }else mix(typeof seconds==='number'?seconds:undefined);
    prompt();
  }
  media.addEventListener('loadedmetadata',()=>{
    if(!running&&!blocked&&!priming&&wanted()&&fallback()>.08){seek(fallback());aligned=true}
  });
  media.addEventListener('playing',()=>{
    if(!wanted())return pause();
    if(running||media.paused)return;
    const drift=fallback()-media.currentTime;
    // A natural loop needn't seek back to the final note. A late unlock does
    // catch up with the silent cinematic instead of replaying the logo.
    if(!aligned&&cinema()&&drift>(priming ? 2.5 : .12)&&drift<350)seek(fallback());
    aligned=false;
    running=true;blocked=false;priming=false;
    prompt();mix(cinema() ? .085 : .72);
  });
  media.addEventListener('waiting',()=>{
    if(!running)return;
    mark(media.currentTime,cinema()&&foreground);
    running=false;
    fade(0,.1);
  });
  media.addEventListener('pause',()=>{
    if(!running||!media.paused)return;
    mark(media.currentTime,cinema()&&foreground);
    running=false;blocked=wanted();
    fade(0,0);prompt();
  });
  media.addEventListener('error',()=>{
    failed=true;
    pause();
  });
  if(graph)graph.addEventListener('statechange',()=>{
    if(graph.state==='running')return;
    if(wanted()){blocked=true;pause()}
  });
  function unlock(){
    if(!wanted())return;
    if(graph&&graph.state!=='running')graph.resume().catch(()=>{});
    if(blocked){blocked=false;start()}
  }
  for(const name of ['pointerup','click','keydown'])document.addEventListener(name,unlock,true);
  function visible(on){
    foreground=on;
    sync();
  }
  document.addEventListener('visibilitychange',()=>visible(!document.hidden));
  document.addEventListener('freeze',()=>visible(false));
  document.addEventListener('resume',()=>visible(!document.hidden));
  window.addEventListener('pagehide',()=>visible(false));
  window.addEventListener('pageshow',()=>visible(!document.hidden));
  window.addEventListener('online',()=>{
    if(!failed)return;
    failed=false;media.removeAttribute('src');sync();
  });
  document.addEventListener('rift-home-ready',()=>{priority=false;sync()},{once:true});
  document.addEventListener('DOMContentLoaded',()=>{
    const check=$('pianoEnabled'),range=$('homeVolume');
    check.checked=enabled;
    range.value=Math.round(personal*100);
    check.onchange=()=>{
      enabled=check.checked;save('riftPiano',enabled?'on':'off');sync();unlock();
    };
    range.oninput=()=>{
      personal=ratio(range.value);save('riftHomeVolume',range.value);sync(.075);unlock();
    };
    $('volume').addEventListener('input',e=>{master=ratio(e.target.value);sync(.075);unlock()});
    const observer=new MutationObserver(sync);
    for(const id of ['home','stage','tapPad','panel','studio','stageCard','mixer','recorder','conductor','settings'])
      observer.observe($(id),{attributeFilter:['hidden','open']});
    sync();
  });
  return {
    time,
    active:()=>running&&wanted()&&level>0,
    phase(name){
      if(!scene&&name==='studio'&&anchor===0&&master&&personal&&enabled&&foreground){
        priming=true;moving=true;epoch=now()+2.5;
      }
      scene=name;sync();
    },
    skip(){scene='title';sync()},
    replay(){
      scene='studio';
      pause();mark(0,foreground);seek(0);
      blocked=false;sync();
    },
    restore(t){mark(t,foreground);seek(t)},
    preview(on,begin){
      clearTimeout(releasePreview);
      if(on){
        preview=true;prompt();
        fade(0,.155);
        releasePreview=setTimeout(()=>{pause();begin()},170);
      }else if(preview){
        pause();
        releasePreview=setTimeout(()=>{preview=false;sync()},150);
      }
    },
    silence:pause,
  };
})();
