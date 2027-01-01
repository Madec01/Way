import {outputTime} from './sync.js';
import {keepScreenAwake} from './screen-awake.js';
import {lesson,drills,mirrorable,Practice,clamp} from './practice.js';
import {painter} from './practice-art.js';

const $=id=>document.getElementById(id);
export function training(audio,clock,track,buffer,buzz){
  const d=document.createElement('dialog');
  d.id='training';d.setAttribute('aria-label','Tunnel d’entraînement');
  d.innerHTML=`<canvas></canvas><header>
    <select aria-label="Exercice" id="exerciseList"><option value="all">Parcours complet</option>${Object.entries(drills).map(([k,[name]])=>'<option value="'+k+'">'+name+'</option>').join('')}</select>
    <select aria-label="Son" id="practiceAudio"><option value="song">Musique</option><option value="click">Métronome</option><option value="mute">Silence</option></select>
    <button aria-label="Fermer">×</button></header>
    <section><strong></strong><div></div></section>
    <output></output><footer><button id="mirror" aria-pressed="false">Miroir</button>
    <button id="retry">Rejouer</button><button id="trainingPause">Pause</button></footer>`;
  document.body.append(d);
  $('home').hidden=$('apps').hidden=true;
  keepScreenAwake(true);
  d.showModal();
  const pick=$('exerciseList'),sound=$('practiceAudio'),mirror=$('mirror'),pause=$('trainingPause');
  const canvas=d.querySelector('canvas'),status=d.querySelector('output'),label=d.querySelector('strong'),tip=d.querySelector('section div');
  const {beats}=track;
  if(['song','click','mute'].includes(localStorage.practiceAudio))sound.value=localStorage.practiceAudio;
  let run,game,frame,w,h,paint,origin,source,gain,paused=false,offset=0;
  let phrase,roll=0,previous=0,count=0,until=0;
  const clicks=new Set();
  const mode=$('autoMotion').value;
  const motion=matchMedia('(prefers-reduced-motion: reduce)').matches||mode==='off'?0:+$('motionDepth').value/100;
  const tilt=mode==='stable'?0:mode==='soft'?.24:1;
  const now=stamp=>outputTime(audio,stamp)-origin;
  const inputTime=stamp=>now(stamp)-Number($('delay').value)/1000;

  function stop(){
    cancelAnimationFrame(frame);
    for(const osc of clicks)osc.stop();
    clicks.clear();
    if(source){
      gain.gain.cancelScheduledValues(audio.currentTime);
      gain.gain.setTargetAtTime(0,audio.currentTime,.008);
      source.stop(audio.currentTime+.04);source=null;
    }
  }
  function schedule(){
    stop();
    origin=audio.currentTime+.095-offset;
    previous=offset;
    gain=audio.createGain();gain.connect(clock.music);
    gain.gain.value=0;

    gain.gain.setTargetAtTime(0,origin+run.duration-.12,.03);
    source=audio.createBufferSource();source.buffer=buffer;source.connect(gain);
    source.start(origin+offset,run.start+offset,run.duration-offset);
    // Schedule against the same sample clock as the master, even at low FPS.
    const bus=audio.createGain();bus.gain.value=0;bus.connect(clock.music);
    for(let i=32;i<beats.length;i++){
      const t=beats[i]-run.start;
      if(t>=run.duration)break;
      if(t<offset)continue;
      const at=origin+t,osc=audio.createOscillator(),env=audio.createGain();
      osc.frequency.value=i%4?860:1320;
      env.gain.setValueAtTime(0,at);
      env.gain.linearRampToValueAtTime(i%4?.115:.18,at+.002);
      env.gain.exponentialRampToValueAtTime(.0001,at+.057);
      osc.connect(env);env.connect(bus);osc.start(at);osc.stop(at+.06);
      clicks.add(osc);osc.onended=()=>clicks.delete(osc);
    }
    const route=()=>{
      localStorage.practiceAudio=sound.value;
      bus.gain.setTargetAtTime(sound.value==='click'?1:0,audio.currentTime,.008);
      if(audio.currentTime<origin+run.duration-.12)gain.gain.setTargetAtTime(sound.value==='song'?1:0,audio.currentTime,.025);
    };
    sound.onchange=()=>{if(!paused)route()};
    route();
    frame=requestAnimationFrame(draw);
  }
  function reset(){
    const pair=mirrorable.includes(pick.value);
    mirror.hidden=!pair;
    run=lesson(beats,pick.value,pair&&mirror.ariaPressed==='true');
    game=new Practice(run.notes,(n,msg)=>{
      if(n.hit){count++;buzz(n.kind==='cut'?15:9)}
      status.textContent=msg+'  ·  '+count+' / '+run.notes.length;
      status.className=n.hit?'hit':'miss';
      until=n.at+.72;
    });
    offset=count=roll=until=0;phrase=null;
    status.textContent='';paused=false;pause.textContent='Pause';
    keepScreenAwake(true);audio.resume();schedule();
  }
  function resize(){
    w=canvas.clientWidth;h=canvas.clientHeight;
    const lite=$('quality').value==='lite',scale=Math.min(devicePixelRatio,lite?1:1.75,1792/Math.max(w,h));
    canvas.width=w*scale;canvas.height=h*scale;
    const c=canvas.getContext('2d');c.setTransform(scale,0,0,scale,0,0);
    paint=painter(c,w,h,lite);
    for(const n of game?.active.values()??[]){
      n.x0*=w/n.w;n.y0*=h/n.h;n.x*=w/n.w;n.y*=h/n.h;n.w=w;n.h=h;n.trail=[];
    }
  }
  function draw(){
    const master=now(),t=master-Number($('visual').value)/1000;
    if(master>=run.duration){reset();return}
    const dt=Math.max(0,Math.min(.1,t-previous));previous=t;
    game.tick(master-Number($('delay').value)/1000);
    const line=run.phrases.findLast(p=>p.at<=t)??run.phrases[0];
    if(phrase!==line){
      phrase=line;
      const [name,help]=drills[line.key];
      label.textContent=name+(line.pair?' · Miroir':'');
      tip.textContent=line.pair?({green:'Les deux pouces vers le centre',violet:'Monte les deux pouces ensemble',orange:'Dessine librement avec les deux pouces'})[line.key]:help;
    }
    const index=beats.findLastIndex(b=>b<=run.start+t);
    const pulse=Math.exp(-8*(run.start+t-beats[index]));
    let bank=0,dive=0,open=0;
    for(const n of game.active.values()){
      const x=(n.x-n.x0)/Math.min(w,h),y=(n.y-n.y0)/Math.min(w,h);
      if(n.kind==='orange'){
        bank+=(x*3+(mode==='immersive'?(n.spin??0)/Math.max(.5,motion):0));dive-=y;open+=Math.abs(x);
      }else if(n.kind==='green'){bank+=x;open+=Math.abs(x)}
      else if(n.kind==='violet')bank+=clamp((t-n.time)/(n.end-n.time))*Math.PI*(n.pair?1:-n.side*2);
    }
    // Return by the shortest arc after a roll.
    const diff=bank*tilt*motion-roll;
    roll+=Math.atan2(Math.sin(diff),Math.cos(diff))*(1-Math.exp(-dt*11));
    paint(run.notes,t,pulse,roll,motion*dive*2,motion*open,!motion);
    if(t>until || !status.textContent){
      status.className='';
      status.textContent=count+' / '+run.notes.length+'   ·   '+track.name;
    }
    frame=requestAnimationFrame(draw);
  }
  for(const type of ['down','move','up','cancel'])canvas['onpointer'+type]=e=>{
    if(paused)return;
    const id=e.pointerId,t=inputTime(e.timeStamp),r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
    if(type==='down'){
      canvas.setPointerCapture(id);game.down(id,x,y,t,w,h);
    }else if(type==='move')game.move(id,x,y,t);
    else game.up(id,t,type==='cancel');
  };
  canvas.onlostpointercapture=canvas.onpointercancel;
  canvas.oncontextmenu=e=>e.preventDefault();
  function suspend(){
    if(paused)return;
    paused=true;offset=Math.max(0,Math.min(now(),run.duration-.1));
    for(const n of game.active.values())offset=Math.max(0,Math.min(offset,n.time-1.6));
    for(const n of run.notes)if(n.time>=offset){
      if(n.hit)count--;
      delete n.spin;delete n.id;delete n.hit;delete n.done;
    }
    game.active.clear();until=0;stop();pause.textContent='Reprendre';
    status.textContent='En pause';keepScreenAwake(false);
  }
  pause.onclick=()=>{
    if(!paused)return suspend();
    paused=false;pause.textContent='Pause';keepScreenAwake(true);audio.resume();schedule();
  };
  pick.onchange=$('retry').onclick=reset;
  mirror.onclick=()=>{mirror.ariaPressed=String(mirror.ariaPressed!=='true');reset()};
  d.querySelector('header button').onclick=()=>d.close();
  const visibility=()=>{if(document.hidden)suspend()};
  document.addEventListener('visibilitychange',visibility);
  window.addEventListener('resize',resize);
  d.onclose=()=>{
    stop();keepScreenAwake(false);
    document.removeEventListener('visibilitychange',visibility);
    window.removeEventListener('resize',resize);
    $('home').hidden=$('apps').hidden=false;
    d.remove();
  };
  resize();reset();
}
