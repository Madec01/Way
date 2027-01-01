import {names,tips,evoTarget,evoAngle} from './evo.js';
import {EvolutionSession} from './evolution-session.js';
import {drawEvolution} from './evolution-art.js';

export function exercise(evo,thumb=.87) {
  const pair=['wave','magnetic','cross','breach','impact'].includes(evo);
  const taps=['bounce','pulse'].includes(evo);
  const kind=taps||evo==='impact'?'tap':evo==='charge'?'hold':evo==='cross'?'cut':'flow';
  const times=[1.8,2.4,3.2,3.8], sides=evo==='pulse'?[1,1,1,1]:[-1,1,-1,1];
  return (pair?[-1,1]:taps?sides:[1]).map((side,i)=>{
    const time=taps?times[i]:1.8;
    const end=kind==='tap'||kind==='cut'?time:evo==='breach'?4.34:4.2;
    const n={evo,kind,time,end,side,pair,group:'lesson',thumb,turns:.5,
      direction:side<0?'up-left':'up-right',drop:4};
    if(taps)Object.assign(n,{times,sides,index:i,countHits:times.length});
    if(kind==='flow'){
      n.marks=evo==='magnetic'?[3,4.2]:[2.4,3,3.6,4.2];
      n.path=[{time},{time:end}];
    }
    return n;
  });
}

// Demonstrations run through the same contact lifecycle as a real attempt.
function demonstration(notes,w,h) {
  const events=[];
  notes.forEach((n,id)=>{
    const add=(type,t,d=0)=>{
      let {x,y}=evoTarget(w,h,n,t);
      if(d){x+=d*Math.cos(evoAngle(n));y+=d*Math.sin(evoAngle(n));}
      events.push({type,t,id,x,y});
    };
    if(n.kind==='cut'){
      const d=Math.min(w,h)*.109;
      add('down',n.time-.04);add('move',n.time,d);add('up',n.time+.07,d);
    }else{
      add('down',n.time);
      for(let i=1;n.time+i/60<n.end;i++)add('move',n.time+i/60);
      add('up',n.end+(n.kind==='tap'?.105:0));
    }
  });
  return events.sort((a,b)=>a.t-b.t);
}

const $=id=>document.getElementById(id);
export function school(buzz) {
  const d=document.createElement('dialog');
  d.id='evoSchool';
  d.setAttribute('aria-label','Evolution · Essayer les gestes');
  d.innerHTML=`<div class="schoolHead"><button aria-label="Précédent">‹</button>
    <select aria-label="Geste" id="gestureName">${Object.entries(names).map(([id,name],i)=>
      '<option value="'+id+'">'+String(i+1).padStart(2,'0')+'　'+name+'</option>').join('')}</select>
    <button aria-label="Suivant">›</button><button aria-label="Quitter">×</button></div>
    <div id="cue"></div><canvas id="exercise"></canvas><output id="reaction"></output>
    <footer><button id="slowDemo">Démo ×½</button><button id="normalDemo">Démo ×1</button>
    <button id="attempt">Essayer</button></footer>`;
  document.body.append(d);
  d.showModal();
  const pick=$('gestureName'),canvas=$('exercise'),c=canvas.getContext('2d'),status=$('reaction');
  const contacts=new Map();
  let w,h,session,origin,until,frame,speed=1,events,cursor,bursts;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches||$('motionDepth').value==='0';
  const lite=$('quality').value==='lite';
  const seconds=t=>(t-origin)*(speed||1)/1000;
  function reset(rate=speed) {
    speed=rate;
    const rect=canvas.getBoundingClientRect();
    w=rect.width;h=rect.height;
    const scale=lite?1:Math.min(devicePixelRatio,2);
    canvas.width=w*scale;canvas.height=h*scale;c.setTransform(scale,0,0,scale,0,0);
    contacts.clear();bursts=[];cursor=0;
    session=new EvolutionSession([], (note,time,value)=>{
      bursts.push({note,time,hit:value>0});
      status.textContent=note.diagnostic;
      status.style.color=value>=.6?'#73ffde':'#ffc398';
      if(!speed && value)buzz(9);
    });
    session.notes=exercise(pick.value,{short:.63,normal:.87,wide:1.04}[$('thumbSpan').value]);
    session.prepare();
    if(!speed)session.buzz=buzz;
    events=speed?demonstration(session.notes,w,h):[];
    until=session.notes.at(-1).end+1.25;
    $('cue').textContent=tips[pick.value];
    status.textContent=speed?'Démonstration · '+(session.notes[0].pair?'Deux pouces':'Un pouce'):'À toi · Sans score';
    status.style.color='';
    $('slowDemo').setAttribute('aria-pressed',speed===.5);
    $('normalDemo').setAttribute('aria-pressed',speed===1);
    $('attempt').textContent=speed?'Essayer':'Rejouer';
    origin=performance.now();
  }
  function input({type,t,id,x,y}) {
    if(type==='down')session.press(x<w/2?-1:1,t,id,x,y,.128*Math.min(w,h),{width:w,height:h},t);
    else if(type==='cancel')session.cancel(id,t);
    else {
      session.move(id,t,x,y,Math.max(14,.045*Math.min(w,h)));
      if(type==='up')session.release(id,t);
    }
    if(type==='up'||type==='cancel')contacts.delete(id);
    else contacts.set(id,{x,y});
  }
  for(const type of ['down','move','up','cancel'])canvas['onpointer'+type]=e=>{
    if(speed||type!=='down'&&!contacts.has(e.pointerId))return;
    if(type==='down'&&e.isTrusted)canvas.setPointerCapture(e.pointerId);
    const rect=canvas.getBoundingClientRect();
    input({type,id:e.pointerId,x:e.clientX-rect.left,y:e.clientY-rect.top,t:seconds(e.timeStamp)});
  };
  canvas.onlostpointercapture=canvas.onpointercancel;
  function draw(now){
    const t=seconds(now);
    if(t>until){reset();return;}
    while(cursor<events.length&&events[cursor].t<=t)input(events[cursor++]);
    session.tick(t);
    c.clearRect(0,0,w,h);
    drawEvolution(c,w,h,session.notes,t,{reduced,lite,bursts,guide:$('guidance').value,glow:+$('sacredLight').value/100});
    for(const {x,y} of contacts.values()){
      c.beginPath();c.arc(x,y,Math.max(10,Math.min(w,h)*.04),0,Math.PI*2);
      c.fillStyle='#fffb';c.fill();c.strokeStyle='#251539';c.lineWidth=2;c.stroke();
    }
  }
  function animate(now){draw(now);frame=requestAnimationFrame(animate);}
  const [prev,next,exit]=d.querySelectorAll('.schoolHead button');
  const shift=k=>{pick.selectedIndex=(pick.selectedIndex+k+12)%12;reset(1);};
  prev.onclick=()=>shift(-1);next.onclick=()=>shift(1);exit.onclick=()=>d.close();
  pick.onchange=()=>reset(1);
  $('normalDemo').onclick=()=>reset(1);$('slowDemo').onclick=()=>reset(.5);
  $('attempt').onclick=()=>reset(0);
  const resize=()=>reset();
  window.addEventListener('resize',resize);
  d.onclose=()=>{cancelAnimationFrame(frame);window.removeEventListener('resize',resize);d.remove();};
  reset();frame=requestAnimationFrame(animate);
}
