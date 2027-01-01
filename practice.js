// One phrase per eight real beats. Each contact owns exactly one ribbon.
import {geometry,incoming} from './orbs.js';
export const drills={
  violet:['Flow violet','Monte doucement en gardant le contact'],
  green:['Slide vert','Glisse vers le centre'],
  orange:['Libre orange','Dessine librement pour diriger le tunnel'],
  relay:['Relais','Glisse vers le centre et tape la bleue de l’autre pouce'],
  echo:['Écho','Trois frappes du même côté'],
  bounce:['Bounce','Alterne les pouces à chaque rebond'],
  slice:['Slice Bounce','Coupe vers le haut en alternant les pouces'],
  chain:['Chaîne mixte','Bleu • tape    Rouge • coupe vers le haut'],
  hold:['Hold + frappes','Tiens l’anneau doré et tape de l’autre côté']
};
export const mirrorable=['violet','green','orange'];
const tour=['violet','green','orange','relay','echo','bounce','slice','chain','hold','violet','green','orange'];
export const clamp=x=>Math.max(0,Math.min(1,x));
export function lesson(beats,mode,mirror=false){
  const phrases=[],notes=[];
  const sequence=mode==='all'?tour:Array(4).fill(mode);
  const start=beats[32],time=i=>beats[i+32]-start;
  sequence.forEach((key,i)=>{
    const b=6+i*8,side=i%2?1:-1;
    const pair=mirrorable.includes(key)&&(mode==='all'?i>=9:mirror);
    phrases.push({key,pair,at:time(b)-1.9});
    function add(kind,s,beat,length=0){
      const n={kind,side:s,time:time(beat),end:time(beat+length),approach:1.75,pair,key};
      notes.push(n);
      return n;
    }
    if(['bounce','slice','chain','echo'].includes(key)){
      let prev;
      const echo=key==='echo',count=echo?3:5;
      for(let j=0;j<count;j++){
        const cut=key==='slice'||key==='chain'&&j%2;
        const n=add(cut?'cut':'tap',echo||!(j%2)?side:-side,b+j);
        if(echo)n.echo=count-j;
        else {n.prev=prev;n.chain=count-j;prev=n}
      }
    }else{
      const length=key==='orange'?5:4;
      add(key==='relay'?'green':key,side,b,length);
      if(pair)add(key,-side,b,length);
      if(key==='relay')add('tap',-side,b+length).relay=true;
      if(key==='hold')for(let j=1;j<=3;j++)add('tap',-side,b+j);
    }
  });
  return {notes,phrases,start,duration:time(6+sequence.length*8)};
}
export function path(n,w,h,u){
  const g=geometry(w,h,n.side),v=Math.min(w,h);
  const dx=n.kind==='green'?-n.side*Math.min(w*.24,v*.42)*u:0;
  const dy=n.kind==='violet'?-v*.31*u:0;
  return {...g,x:g.x+dx,y:g.y+dy};
}
export function pose(n,w,h,t){
  if(n.prev){
    const u=clamp((t-n.prev.time)/(n.time-n.prev.time)),a=geometry(w,h,-n.side),b=geometry(w,h,n.side);
    return {x:a.x+(b.x-a.x)*u,y:a.y-Math.sin(Math.PI*u)*Math.min(w,h)*.32,r:b.r*(1-.32*Math.sin(Math.PI*u)),p:u};
  }
  return incoming(w,h,n,t);
}
export class Practice{
  constructor(notes,notify){
    this.notes=notes;this.notify=notify;this.active=new Map();
  }
  finish(n,t,ok){
    if(n.done)return;
    n.done=true;n.hit=ok;n.at=t;
    if(n.id!=null)this.active.delete(n.id);
    this.notify(n,ok?(Math.abs(n.offset)<.10?'Parfait':'Bien'):'Encore');
  }
  down(id,x,y,t,w,h){
    if(this.active.has(id))return;
    const n=this.notes.filter(a=>!a.done&&a.id==null&&a.side===(x<w/2?-1:1)&&Math.abs(a.time-t)<=.22)
      .sort((a,b)=>Math.abs(a.time-t)-Math.abs(b.time-t))[0];
    if(!n)return;
    Object.assign(n,{id,x,y,x0:x,y0:y,w,h,offset:t-n.time,samples:0,inside:0,next:n.time,trail:[]});
    if(n.kind==='tap')return this.finish(n,t,true);
    this.active.set(id,n);
    this.move(id,x,y,t);
  }
  move(id,x,y,t){
    const n=this.active.get(id);
    if(!n)return;
    if(n.kind==='orange'){
      const a=n.x-n.x0,b=n.y-n.y0,c=x-n.x0,d=y-n.y0;
      const threshold=Math.min(n.w,n.h)*.04;
      if(Math.min(Math.hypot(a,b),Math.hypot(c,d))>threshold)
        n.spin=(n.spin??0)+Math.atan2(a*d-b*c,a*c+b*d);
    }
    n.x=x;n.y=y;
    n.trail.push({x,y,t});
    if(n.trail.length>48)n.trail.shift();
    if(n.kind==='cut'&&n.y0-y>Math.min(n.w,n.h)*.055&&Math.abs(x-n.x0)<(n.y0-y)*1.6){
      n.offset=t-n.time;
      this.finish(n,t,Math.abs(n.offset)<=.26);
    }
  }
  sample(n,t){
    if(n.kind==='cut')return;
    const v=Math.min(n.w,n.h);
    const a=path(n,n.w,n.h,0);
    for(;n.next<=Math.min(t,n.end);n.next+=1/60){
      const b=path(n,n.w,n.h,(n.next-n.time)/(n.end-n.time));
      if(n.kind==='orange'||Math.hypot(n.x-n.x0-b.x+a.x,n.y-n.y0-b.y+a.y)<v*.139)n.inside++;
      n.samples++;
    }
  }
  up(id,t,cancel=false){
    const n=this.active.get(id);
    if(!n)return;
    this.sample(n,t);
    this.finish(n,t,!cancel&&n.kind!=='cut'&&t>=n.end-.24&&n.inside>=n.samples*.62);
  }
  tick(t){
    for(const n of this.notes){
      if(n.done)continue;
      if(n.id==null||n.kind==='cut'){
        if(t>n.time+.26)this.finish(n,t,false);
      }else{
        this.sample(n,t);
        if(t>=n.end)this.up(n.id,n.end);
      }
    }
  }
}
