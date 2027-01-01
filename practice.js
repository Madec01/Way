// Phrase length follows the movement. Each contact owns exactly one ribbon.
import {geometry,origin,incoming,silkPoint} from './orbs.js';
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
  let b=6;
  sequence.forEach((key,i)=>{
    const side=i%2?1:-1;
    const stride=time(b+2)-time(b)<.8?3:2;
    let span=8;
    const pair=mirrorable.includes(key)&&(mode==='all'?i>=9:mirror);
    phrases.push({key,pair,at:time(b)-2.15});
    function add(kind,s,beat,length=0){
      const n={kind,side:s,time:time(beat),end:time(beat+length),approach:2.1,pair,key};
      notes.push(n);
      return n;
    }
    if(['bounce','slice','chain','echo'].includes(key)){
      let prev;
      const echo=key==='echo',count=echo?3:5;
      if(!echo)span=4*stride+8;
      for(let j=0;j<count;j++){
        const cut=key==='slice'||key==='chain'&&j%2;
        const n=add(cut?'cut':'tap',echo||!(j%2)?side:-side,b+j*(echo?1:stride));
        if(echo)n.echo=count-j;
        else {n.prev=prev;n.chain=count-j;prev=n}
      }
    }else{
      const slide=key==='green'||key==='relay';
      const length=slide?8:key==='orange'?5:4;
      if(slide)span=16;
      else if(time(b+span)-time(b+length)<2.2)span+=4;
      add(key==='relay'?'green':key,side,b,length);
      if(pair)add(key,-side,b,length);
      if(key==='relay')add('tap',-side,b+length).relay=true;
      if(key==='hold')for(let j=1;j<=3;j++)add('tap',-side,b+j);
    }
    b+=span;
  });
  return {notes,phrases,start,duration:time(b)};
}
export function path(n,w,h,u){
  return silkPoint(w,h,n.side,n.kind,n.reverse?-(n.kind==='green'?.60:Math.min(1,h*.22/Math.min(w,h)/.31))*u:u);
}
export function pose(n,w,h,t){
  if(n.prev){
    const u=clamp((t-n.prev.time)/(n.time-n.prev.time)),a=geometry(w,h,-n.side),b=geometry(w,h,n.side);
    const lift=4*u*(1-u);
    return {x:a.x+(b.x-a.x)*u,y:a.y-lift*Math.min(w,h)*.34,r:b.r*(1-.16*lift),p:u};
  }
  return incoming(w,h,n,t);
}
// The far end stays at the ball's birthplace until impact. Only the
// last bend turns onto the gesture axis. Material then drains into the hand.
export function flightWake(n,w,h,t,still=false){
  const remaining=clamp((n.end-t)/(n.end-n.time));
  if(!remaining)return [];
  const head=pose(n,w,h,t),source=origin(w,h,n);
  const held=n.id!=null,green=n.kind==='green',free=n.kind==='orange';
  const x=held?n.x:head.x,y=held?n.y:head.y;
  const dx=source.x-x,dy=source.y-y;
  const size=Math.min(Math.hypot(dx,dy),Math.min(w,h)*.82);
  const turn=head.p**2;
  const tx=green?dx*(n.reverse?-.35:.74):free?dx*.4:0;
  const ty=green?0:size*(n.reverse?.28:-.43);
  const cx=(1-turn)*dx/3+turn*tx,cy=(1-turn)*dy/3+turn*ty;
  const count=Math.max(6,Math.ceil(36*remaining)),pts=[];
  let j=held?n.trail.length:0;
  for(let i=0;i<=count;i++){
    const u=i/count,f=u*remaining,k=1-f;
    // Interpolate by audio time so sparse touch samples don't kink the curve.
    let lagX=0,lagY=0;
    if(held&&i&&n.trail.length){
      const at=t-.38*f;
      while(j&&n.trail[j-1].t>at)j--;
      const a=n.trail[Math.max(0,j-1)],b=n.trail[j]??{x,y,t};
      const mix=clamp((at-a.t)/Math.max(.00001,b.t-a.t));
      lagX=a.x+(b.x-a.x)*mix-x;
      lagY=a.y+(b.y-a.y)*mix-y;
    }
    const ripple=still?0:size*(free?.09:.037)*Math.sin(f*9-t*3)*Math.sin(Math.PI*f)*remaining;
    const bend=3*f*k*k,depth=f*f*(2-f);
    pts.push({
      x:x+cx*bend+dx*depth+lagX*k+(green?0:ripple),
      y:y+cy*bend+dy*depth+lagY*k+(green?ripple:0)
    });
  }
  return pts;
}

// A sample is material that will cross the contact at a given audio time.
// Before landing it follows the actual flight. As it nears the hand it
// unfurls onto the gesture axis, then drains through the moving contact.
export function wake(n,w,h,t){
  const v=Math.min(w,h),duration=n.end-n.time;
  const u=clamp((t-n.time)/duration),remain=1-u;
  if(!remain)return [];
  const head=pose(n,w,h,t),a=path(n,w,h,0),b=path(n,w,h,1);
  const green=n.kind==='green',free=n.kind==='orange';
  const dx=b.x-a.x,dy=green?0:n.kind==='violet'?b.y-a.y:-Math.min(v*.37,h*.38);
  const contact=n.id!=null;
  const shiftX=contact?n.x-head.x:0,shiftY=contact?n.y-head.y:0;
  const curve=clamp((t-n.time+1.25)/1.25);
  const unfold=curve*curve*(3-2*curve);
  const count=Math.ceil(36*remain);
  const pts=[];
  for(let i=0;i<=count;i++){
    const f=i/count,s=f*remain;
    const past=pose(n,w,h,t-s*Math.min(1.45,duration*.55));
    const bend=Math.sin(s*Math.PI)*v*(free?.068:.009)*Math.sin(10*s+3.4*t);
    const x=head.x+dx*s+(green?0:bend);
    const y=head.y+dy*s+(green?bend:0);
    // Displacements under the hand travel up the silk with a short lag.
    const lag=contact?n.trail.findLast(p=>p.t<=t-s*.27):null;
    const pull=(1-f)*Math.min(1,s*7);
    pts.push({
      x:past.x+(x-past.x)*unfold+shiftX+(lag?lag.x-n.x:0)*pull,
      y:past.y+(y-past.y)*unfold+shiftY+(lag?lag.y-n.y:0)*pull
    });
  }
  return pts;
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
    if(n.trail.length>96)n.trail.shift();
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
    const moved=(n.reverse?-1:1)*(n.kind==='green'?-n.side*(n.x-n.x0):n.kind==='violet'?n.y0-n.y:Infinity);
    this.finish(n,t,!cancel&&n.kind!=='cut'&&t>=n.end-.24&&n.inside>=n.samples*.62&&moved>=.07*Math.min(n.w,n.h));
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
