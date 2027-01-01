import {Practice,clamp} from './practice.js';
import {Phrase,rails,timeline} from './phrases128.js';
import {railPainter} from './rails128.js';

// Seconds identify phrases on the master. Snap only the start of rails to
// a performed beat. Keep the attack and duration of each instrumental note.
export const scores={
  finalbattle:{
    title:'Final Battle Drop',
    rails:[[63.658,'mirror',16],[104.904,'dialog',12],[183.658,'parallel',16],[194.248,'independent',12],[223.808,'mirror',8]],
    voices:['synth', 'synth', 'synth', 'bass', 'synth'],
    flows:['up', 'in', 'free', 'down', 'out', 'up', 'free', 'in', 'down', 'opposed', 'free', 'up'],
    color:'#ffa45d'
  },
  myboy:{
    title:'My Boy',
    rails:[[32.71,'parallel',16],[75.85,'mirror',12],[108.21,'dialog',16],[162.14,'independent',16]],
    voices:['guitar', 'guitar', 'bass', 'guitar'],
    flows:['up', 'free', 'in', 'opposed', 'down', 'free', 'out', 'up', 'in', 'in', 'free'],
    color:'#ff7335'
  },
  boss1:{
    title:'Boss 1',
    rails:[[11.779,'mirror',8],[45.075,'parallel',12],[63.073,'dialog',16],[123.997,'independent',12]],
    voices:['brass', 'keyboard', 'bass', 'synth'],
    flows:['in', 'up', 'free', 'down', 'out', 'opposed', 'up', 'in', 'in'],
    color:'#ffb053'
  },
  attraction2:{
    title:'Attraction 2',
    rails:[[56.076,'mirror',16],[72,'parallel',8],[103.864,'dialog',12],[147.968,'independent',16]],
    voices:['synth', 'bass', 'synth', 'synth'],
    flows:['up', 'in', 'opposed', 'down', 'up', 'free', 'out'],
    color:'#b879ff'
  },
  roboticdancebattle:{
    title:'Robotic Dance Battle',
    rails:[[44.968,'mirror',12],[74.73,'parallel',8],[111.928,'dialog',8],[171.319,'independent',16]],
    voices:['synth','bass','synth','synth'],
    flows:['up','in','free','down','out','free','in','up','down','opposed','free'],
    color:'#49eaff'
  },
};
export const directEvolution=()=>Object.keys(scores).find(id=>location.hash==='#evolution-'+id);
export const evolutionKey=id=>'rift.duo134.'+id;
export function scoreFor(level){
  const {beats,track}=level, plan=scores[track];
  const sections=plan.rails.map(([anchor,key,total],index)=>{
    const i=beats.reduce((best,t,j)=>Math.abs(t-anchor)<Math.abs(beats[best]-anchor)?j:best,0);
    // Follow nearby stem/MIDI attacks without stretching a rail across a rest.
    const voice=plan.voices[index], cues=[], played=beats.slice();
    const attacks=(level.accents??level.evolutionSource).filter(a=>(a.instrument||a.source||'').toLowerCase()===voice);
    for(let j=i;j<=i+total;j++){
      const window=.19*Math.min(beats[j]-beats[j-1],beats[j+1]-beats[j]);
      let error=window;
      for(const a of attacks){
        const d=Math.abs(a.time-beats[j]);
        if(d<error){played[j]=a.time;error=d;cues[j-i]=a;}
      }
    }
    // Ease a syncopated entrance into the performed pulse over two beats.
    const shift=anchor-beats[i];
    if(Math.abs(shift)>.12){
      played[i-1]+=shift*.5;played[i+1]=beats[i+1]+shift*.5;
    }
    played[i]=anchor;
    const grid=timeline(played,false,total,i,0);
    return {key,grid,voice,cues,pulses:attacks.filter(a=>a.time>=played[i]&&a.time<=played[i+total]),preview:grid.at(-4),start:grid.at(0),end:grid.at(total)};
  });
  // The receiving half now stays under the first thumb. Swap its
  // accompaniment to the free hand without moving any attack in time.
  const halves=level.evolutionSource.filter(n=>n.duet==='receive');
  const source=level.evolutionSource.filter(n=>n.duet!=='receive').map(n=>{
    const tail=halves.find(h=>h.time===n.end&&n.duet==='pass');
    if(tail)return {...n,end:tail.end};
    return halves.some(h=>n.time>=h.time&&n.time<h.end)?{...n,side:-n.side}:n;
  });
  const starts=[...new Set(source.filter(n=>n.kind==='flow').map(n=>n.time))];
  const notes=[];
  for(const a of source){
    if(sections.some(p=>a.end>p.preview-(a.kind==='flow'?0:.25)&&a.time<p.end+.75))continue;
    const n={kind:a.kind,time:a.time,end:a.end,side:a.side,instrument:a.instrument||a.source,stemId:a.stemId,midiId:a.midiId,pitch:a.pitch,sourceId:a.sourceId,approach:1.65};
    if(n.kind==='flow'){
      const direction=plan.flows[starts.indexOf(a.time)];
      if(!direction)throw Error('Phrase sans direction '+a.time);
      n.pair=source.some(b=>b.kind==='flow'&&b.time===a.time&&b.side!==a.side);
      n.kind=direction==='free'?'orange':['in','out','left','right'].includes(direction)?'green':'violet';
      n.reverse=direction==='down'||direction==='out'||(direction==='opposed'&&n.side===1)||
        (direction==='left'&&n.side===-1)||(direction==='right'&&n.side===1);
    }
    const last=sections.findLast(p=>p.end<n.time);
    if(last)n.approach=Math.min(n.approach,n.time-last.end);
    notes.push(n);
  }
  return {sections,notes};
}
export function railClip(level,key){
  const p=scoreFor(level).sections[Number(key)];
  if(key===''||!p)return null;
  return {start:p.preview,end:p.end+.72,until:p.end+.72,rail:key,place:rails[p.key][0]};
}
const signed=x=>Math.min(1,Math.max(-1,x));
export class Evolution {
  constructor(level,w,h,notify,painter,excerpt){
    this.w=w;this.h=h;this.painter=painter;
    this.results=[];this.rollNotes=[];this.color=scores[level.track].color;
    const {sections,notes}=scoreFor(level);
    this.notes=excerpt?[]:notes;
    this.sections=excerpt?[sections[+excerpt.rail]]:sections;
    this.view={bank:0,lift:0,depth:0,light:0};
    const mark=(kind,time,value,message,side)=>{
      const result={kind,time,value,side};
      this.results.push(result);
      if(value)this.accent={kind,time,side};
      notify(result,message);
    };
    this.game=new Practice(this.notes,(n,msg)=>mark(n.end>n.time&&n.kind!=='hold'?'flow':n.kind,n.at,n.hit?(msg==='Parfait'?1:.85):0,msg,n.side));
    for(const p of this.sections){
      p.game=new Phrase(p.key,p.grid,w,h,(i,ok,reason)=>mark('flow',p.grid.at(4*(p.game.block+1)),+ok,reason,i?1:-1));
    }
  }
  tick(t){
    this.game.tick(t);
    for(const p of this.sections)if(t>=p.start&&p.game.block*4<p.grid.total)p.game.tick(t);
    this.part=this.sections.find(p=>t>=p.preview&&t<=p.end)??{key:'balls'};
  }
  input(type,id,x,y,t){
    this.tick(t);
    if(this.part.grid)return this.part.game.input(type,id,x,y,t);
    if(type==='down'){
      this.game.down(id,x,y,t,this.w,this.h);
      const n=this.game.active.get(id);
      if(n?.kind==='violet')this.rollNotes.push({kind:'flow',side:n.reverse?-1:1,down:t,time:n.time,end:n.end});
    }else if(type==='move')this.game.move(id,x,y,t);
    else this.game.up(id,t,type==='cancel');
  }
  pause(t){
    if(this.part?.grid)return this.part.game.restartPhrase(t);
    for(const n of this.game.active.values()){
      t=Math.min(t,n.time);n.id=null;n.spin=0;
    }
    this.game.active.clear();
    this.rollNotes=this.rollNotes.filter(n=>n.end<=t);
    return t;
  }
  resize(w,h){
    for(const p of this.sections)p.game.resize(w,h);
    for(const n of this.game.active.values()){
      n.x0*=w/n.w;n.x*=w/n.w;n.y0*=h/n.h;n.y*=h/n.h;n.w=w;n.h=h;n.trail=[];
    }
    this.w=w;this.h=h;
  }
  // An additive camera layer. No writes to the autonomous scene clock, bank or spin.
  camera(t){
    const v=Math.min(this.w,this.h),live=[...this.game.active.values()];
    let bank=0,lift=0,depth=0,light=0;
    for(const n of live){
      const x=(n.x-n.x0)/v,y=(n.y0-n.y)/v;
      if(n.kind==='orange'){
        bank+=signed(4*x)*1.12+(n.spin??0)*.82;
        lift+=signed(y*4);light+=Math.hypot(x,y)*2;
      }else if(n.kind==='green'){bank+=signed(x*4)*.84;depth+=x*n.side*1.6}
      else if(n.kind==='violet'){lift+=signed(y*3);depth+=Math.abs(y)}
      else if(n.kind==='hold')light+=.55*clamp((t-n.time)/(n.end-n.time));
    }
    if(live.length===2){
      const [a,b]=live;
      depth+=(Math.hypot(a.x-b.x,a.y-b.y)-Math.hypot(a.x0-b.x0,a.y0-b.y0))/v;
      bank*=.65;lift*=.6;
    }
    if(this.part?.grid)for(const [i,p] of this.part.game.hands.entries()){
      if(!p)continue;
      const x=signed((p.x/this.w-(i?.75:.25))*8);
      bank+=.32*x;depth+=x*(i?1:-1)*.26;light+=p.good?.16:0;
    }
    if(this.part?.grid)for(const a of this.part.pulses){
      const dt=t-a.time;
      if(dt>=0&&dt<.32)light=Math.max(light,.72*(1-dt/.32)**2);
    }
    if(this.accent){
      const a=this.accent,f=clamp(1-(t-a.time)/.38)**2;
      light+=f*.78;
      if(a.kind==='cut')bank+=a.side*.23*f;
      if(a.kind==='hold')depth+=f*.65;
    }
    const dt=Math.max(0,Math.min(.1,t-(this.last??t)));this.last=t;
    const k=1-Math.exp(-dt*(live.length?12:7));
    const aim={bank:Math.atan2(Math.sin(bank),Math.cos(bank)),lift:signed(lift),depth:signed(depth),light:clamp(light)};
    for(const key in aim){
      const delta=aim[key]-this.view[key];
      this.view[key]+=k*(key==='bank'?Math.atan2(Math.sin(delta),Math.cos(delta)):delta);
    }
    return this.view;
  }
  paint(ctx,w,h,t,still,lite){
    if(this.w!==w||this.h!==h)this.resize(w,h);
    if(!this.balls||this.width!==w||this.height!==h||lite!==this.lite||ctx!==this.ctx){
      this.ctx=ctx;this.width=w;this.height=h;this.lite=lite;
      this.balls=this.painter(ctx,w,h,lite);this.rail=railPainter(ctx,w,h,lite);
    }
    const p=this.sections.find(p=>t>=p.preview&&t<p.end);
    ctx.save();ctx.globalCompositeOperation='source-over';
    const f=this.view.light;
    if(f&&!still){
      const g=ctx.createLinearGradient(0,0,w,0);
      g.addColorStop(0,this.color);g.addColorStop(.24,'transparent');g.addColorStop(.76,'transparent');g.addColorStop(1,this.color);
      ctx.globalAlpha=f*.32;ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    }
    ctx.globalAlpha=1;
    this.balls(this.notes,t,0,0,0,0,still,'parade');
    let text='';
    if(p){
      const b=p.grid.beat(t);
      ctx.fillStyle='#080326';ctx.globalAlpha=.37*clamp((b+4)*.65)*clamp(p.grid.total-b);
      ctx.fillRect(0,0,w,h);ctx.globalAlpha=1;
      this.rail({kind:p.key,b,total:p.grid.total,t,hands:p.game.hands,history:p.game.history,reduced:still,orb:this.balls.orb});
      text=rails[p.key].join(' · ');
    }else{
      const n=this.notes.find(n=>!n.done&&n.time-t<1.38);
      if(n){
        if(n.kind==='green')text=n.pair?(n.reverse?'Écarte les pouces':'Rapproche les pouces'):(n.reverse? 'Glisse vers le bord':'Glisse vers le centre');
        if(n.kind==='violet')text=n.pair?(n.reverse?'Descends les deux pouces':'Monte les deux pouces'):n.reverse?'Descends':'Monte';
        if(n.kind==='orange')text='Libre · Dessine pour diriger la caméra';
        if(n.kind==='cut')text='Rouge · Coupe vers le haut';
        if(n.kind==='hold')text='Or · Maintiens';
        if(n.pair&&n.kind==='violet'&&this.notes.some(a=>a.time===n.time&&a.reverse!==n.reverse))text='Gauche ↑   Droite ↓';
      }
    }
    if(text){
      ctx.font='bold '+Math.min(18,Math.max(14,w*.04))+'px Barlow,sans-serif';
      ctx.textAlign='center';ctx.shadowColor='#08041e';ctx.shadowBlur=6;ctx.fillStyle='#fff';
      ctx.fillText(text,w/2,h*.215,w*.9);
    }
    ctx.restore();
  }
}
