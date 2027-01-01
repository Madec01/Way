// The tutorial and the game use one set of marks in CSS pixels. No private
// animation clock: an approach, a lock and a bounce can all be sought.
import {target,directionAngle,incoming} from './orbs.js';
import {dropAt,evoCenter,lockAt,evoMarkers,evoAngle,tips} from './evo.js';

const TAU=Math.PI*2, clamp=x=>Math.min(1,Math.max(0,x)), mix=(a,b,t)=>a+(b-a)*t;
const violet='#c394ff', gold='#ffcd62', ice='#a5fdff', red='#ff536f', dark='#110d2a';
const colors={flowPulse:violet,pulse:'#64ddff',magnetic:'#f98bf1',bounce:'#55ffd4',orbital:'#b2a1ff',breach:'#8dedff',
 free:'#91ffde',vibrato:'#fc99f1',wave:'#7cdbff',cross:red,charge:gold,impact:'#ffeab2'};
const cache=new WeakMap();
function model(n,w,h){
  let s=cache.get(n);
  if(s?.w===w && s.h===h)return s;
  const at=t=>target(w,h,n,Math.min(n.end,Math.max(n.time,t)));
  const p=at(n.time), marks=n.evo&&n.kind==='flow'&&!['breach','orbital'].includes(n.evo)?evoMarkers(n):[];
  s={w,h,p,at,marks,pins:marks.map(at),trail:[],last:-Infinity};
  if(n.kind==='flow'){
    const steps=Math.max(42,Math.ceil((n.end-n.time)*35));
    s.line=Array.from({length:steps+1},(_,i)=>at(mix(n.time,n.end,i/steps)));
  }
  cache.set(n,s);
  return s;
}
function stroke(c,color,width){
  c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function ring(c,p,r,ink,l=2,start=0,arc=TAU){
  c.beginPath();c.arc(p.x,p.y,r,start,start+arc);stroke(c,ink,l);
}
function dot(c,p,r,color){
  c.fillStyle=color;c.beginPath();c.arc(p.x,p.y,r,0,TAU);c.fill();
}
function facet(c,p,r,ink,sides=4,angle=0,stretch=1){
  c.beginPath();
  for(let i=0;i<sides;i++){
    const a=angle+i*TAU/sides;c.lineTo(p.x+r*Math.cos(a),p.y+stretch*r*Math.sin(a));
  }
  c.closePath();c.fillStyle=ink;c.fill();stroke(c,dark,1.5);
}
function arrow(c,p,a,r,ink='white'){
  c.save();c.translate(p.x,p.y);c.rotate(a);c.beginPath();
  c.moveTo(-r*.53,-r*.78);c.lineTo(.4*r,0);c.lineTo(-r*.53,r*.78);
  stroke(c,dark,r*.49+2);stroke(c,ink,r*.4);c.restore();
}
function text(c,p,msg,r,ink='white'){
  c.font='800 '+Math.max(11,Math.round(r))+'px system-ui';
  c.textAlign='center';c.textBaseline='middle';
  c.strokeStyle=dark;c.lineWidth=4;c.strokeText(msg,p.x,p.y);
  c.fillStyle=ink;c.fillText(msg,p.x,p.y);
}
// Curved glass over an opaque back, readable even in the solar finale.
function gleam(c,p,r,ink,amplitude){
  const g=c.createRadialGradient(p.x,p.y,.1*r,p.x,p.y,r);
  g.addColorStop(0,ink+'bd');g.addColorStop(.48,ink+'56');g.addColorStop(1,ink+'00');
  c.save();c.globalAlpha*=amplitude;dot(c,p,r,g);c.restore();
}
function pearl(c,p,r,ink,angle=0,speed=0){
  c.save();c.translate(p.x,p.y);c.rotate(angle);
  c.scale(1+speed*.16,1-speed*.10);
  const a={x:0,y:0};
  const g=c.createRadialGradient(-r*.23,-r*.28,0,0,0,r);
  g.addColorStop(0,'#fff');g.addColorStop(.21,ink);g.addColorStop(.62,'#312548');g.addColorStop(.84,'#130d30');g.addColorStop(1,ink);
  dot(c,a,r+2,dark);dot(c,a,r,g);
  ring(c,a,r,ink,1.6);ring(c,a,r*.83,'#fff8',1.3,1,.97);ring(c,a,r*.79,'#fff',1.8,3.55,1.23);
  c.restore();
}
function countIn(c,p,dt,r,ink){
  if(dt<=-.08)return;
  const size=r*(1+clamp(dt/.95)*.89);
  ring(c,p,size,dark,4.5);
  ring(c,p,size,dt<.09?'white':ink,2.1);
  if(dt>0)ring(c,p,size,'white',2.8,-Math.PI/2,TAU*(1-clamp(dt/1.65)));
}
function ripple(c,p,r,age,ink){
  if(age<0||age>.32)return;
  const u=age/.32;
  c.save();c.globalAlpha*=1-u;
  ring(c,p,r*(.5+1.1*u),ink,1+r*(1-u)*.13);c.restore();
}
function rounds(c,n,p,t){
  const r=p.r*.69;
  pearl(c,p,r,colors.pulse);
  for(let i=n.times.length-1;i>=n.index;i--){
    const dt=Math.max(0,n.times[i]-t);
    const radius=r*(1+.7*Math.log1p(2.5*dt)+.11*(i-n.index));
    ring(c,p,radius,dark,4);
    ring(c,p,radius,i===n.index?'#fff':colors.pulse,i===n.index?3:1.55);
  }
  text(c,p,n.times.length-n.index,r*.98);
}
function bounce(c,n,p,t,w,h,footprint=false){
  const point=i=>target(w,h,{...n,index:i,time:n.times[i],side:n.sides[i]},n.times[i]);
  const i=n.index, start=i?point(i-1):{x:w*.5,y:h*.32};
  const length=i?n.time-n.times[i-1]:1.32;
  const f=clamp(1+(t-n.time)/length);
  const next=i+1<n.times.length?point(i+1):null;
  const r=p.r, ink=colors.bounce;
  function flight(a,b,u,air){
    const y=Math.min(a.y,b.y)-r*(air?2.45:1.62), x=(a.x+b.x)/2;
    c.save();c.globalAlpha*=air?.94:.54;c.setLineDash([2,6]);
    c.beginPath();c.moveTo(a.x,a.y);c.quadraticCurveTo(x,y,b.x,b.y);stroke(c,dark,4.5);stroke(c,ink,2.4);c.restore();
    if(air)pearl(c,{x:mix(a.x,b.x,u),y:mix(mix(a.y,y,u),mix(y,b.y,u),u)},r*.38,ink);
  }
  if(next){
    flight(p,next,0,false);
    ring(c,next,r*.47,dark,5);ring(c,next,r*.47,ink+'af',2);
    arrow(c,next,Math.PI/2,r*.18,ink);
  }
  countIn(c,p,n.time-t,r*.67,ink);
  ring(c,p,r*.56,'white',3,.37,2.42);
  if(!footprint)flight(start,p,f,true);
  text(c,{x:p.x,y:p.y+r*.89},n.times.length-i,r*.42,ink);
}
function field(c,a,b,r,t,ink){
  for(let i=-1;i<=1;i++){
    c.beginPath();c.moveTo(a.x,a.y);
    c.quadraticCurveTo((a.x+b.x)*.5,(a.y+b.y)*.5+i*r*(.88+.09*Math.sin(t*5)),b.x,b.y);
    stroke(c,dark+'aa',i?3:6);stroke(c,ink+(i?'99':'dd'),i?1.6:2.4);
  }
}
function tear(c,w,h,t,n,r,quiet){
  const dt=t-dropAt(n), y=h*.64;
  const tension=clamp((t-n.time)/(dropAt(n)-n.time));
  const open=clamp(dt/.29);
  for(const side of [-1,1]){
    c.beginPath();
    for(let i=0;i<=24;i++){
      const v=i/24, k=Math.sin(v*Math.PI);
      const edge=Math.sin(i*13.4)*.13+Math.sin(i*6.04)*.09;
      const x=w*.5+side*(k*r*(open*1.35+.04+.034*Math.cos(i*17))+1)+edge*r;
      c.lineTo(x,y+(v-.55)*h*(.19+.45*tension));
    }
    stroke(c,dark+'ac',8);stroke(c,'#975aff99',5);stroke(c,ice,quiet?1.5:1.55+tension);
  }
}
function piece(c,pts,from,to,size,color){
  if(from>=to)return;
  c.beginPath();
  for(let i=from;i<=to;i++)c.lineTo(pts[i].x,pts[i].y);
  stroke(c,color,size);
}
function tangent(s,t){
  const a=s.at(t-.035),b=s.at(t+.035);
  return {a:Math.atan2(b.y-a.y,b.x-a.x),speed:clamp(Math.hypot(b.x-a.x,b.y-a.y)/(s.p.r*.39))};
}
function ribbon(c,n,s,t,ink,opt){
  const {p,at,line,marks,pins}=s, r=p.r;
  const duration=n.end-n.time, f=clamp((t-n.time)/duration), last=line.length-1;
  const active=n.demo?t>=n.time:n.id!=null, u=Math.round(f*last);
  const head=at(t), {a,speed}=tangent(s,Math.max(t,n.time));
  const q=n.evo?1:1.28;
  if(!opt.lite)gleam(c,head,r*1.72,ink,opt.glow*.81);
  const handInk=n.side<0?'#99ecff':'#ffd9fc';
  const reach=n.evo?duration:Math.min(duration,Math.max(.85,(1.25+.53*speed)*(s.w<s.h?1.08:1)*(opt.crowded?.75:1)/Math.max(.75,n.thumb||1)));
  const top=Math.min(last,u+Math.round(last*reach/duration));
  if(n.evo==='breach' && !n.secondary)tear(c,s.w,s.h,t,n,r,opt.reduced);
  if(n.evo==='orbital'){
    const hub=evoCenter(s.w,s.h,n);
    facet(c,hub,r*.25,ink,6,opt.reduced?0:t*.3);dot(c,hub,r*.12,dark);
    if(Math.abs(n.turns)>1)text(c,hub,'×'+Math.abs(n.turns),r*.32);
  }
  piece(c,line,u,top,.52*r*q,'#100d29da');
  piece(c,line,u,top,.38*r*q,handInk);
  piece(c,line,u,top,.29*r*q,'#513299');
  piece(c,line,u,top,.123*r*q,ink);
  if(active){
    for(let j=0;j<4;j++){
      const x=Math.round(last*.56/duration/4);
      piece(c,line,Math.max(0,u-x*(4-j)),Math.max(0,u-x*(3-j)),r*(.09+j*.075),handInk+['44','87','bf','f5'][j]);
    }
  }
  if(n.evo==='orbital'){
    for(let i=1;i<=Math.ceil(Math.abs(n.turns)*4);i++){
      const k=n.time+duration*(i-.44)/(Math.abs(n.turns)*4);
      if(k>n.end||k<t+.06)continue;
      arrow(c,at(k),tangent(s,k).a,r*.245);
    }
  }else if(n.evo==='breach'){
    const dt=t-dropAt(n),locked=n.locked || n.demo && t>=lockAt(n);
    const lock=at(dropAt(n));
    facet(c,lock,r*.43,locked?gold:ice,6);facet(c,lock,r*.32,dark,6);
    const out=dt>-.48, dir=n.side*(out?1:-1);
    if(t<lockAt(n)||out){
      arrow(c,{x:head.x+r*.76*dir,y:head.y},dir>0?0:Math.PI,r*.31,out?gold:ice);
      if(out)arrow(c,{x:head.x+r*1.13*dir,y:head.y},dir>0?0:Math.PI,r*.31,gold);
    }
    if(t>=lockAt(n))countIn(c,lock,-dt,r*.46,gold);
  }else{
    if(top===last)facet(c,line[last],r*.22,handInk);
    for(let i=0;i<marks.length;i++){
      const age=t-marks[i], q=pins[i], hit=n.hits?.[i]||n.demo&&age>=0;
      if(age>.33)continue;
      if(n.evo==='flowPulse'){
        facet(c,q,r*.235,hit?'white':gold,4,0,1.3);facet(c,q,r*.11,hit?gold:'#924913');
      }else if(age<0){
        ring(c,q,r*.14,dark,5);
        ring(c,q,r*.14,ink,2);
      }
      if(hit)ripple(c,q,r*.67,age,gold);
    }
    if(f<.95 && !['flowPulse','vibrato','wave'].includes(n.evo)){
      const ahead=Math.min(top,u+Math.ceil((top-u)*.74));
      arrow(c,line[ahead],tangent(s,n.time+duration*ahead/last).a,r*.26);
    }
    if(n.finishDirection && top===last)arrow(c,line[last],directionAngle(n.finishDirection),r*.44,red);
  }
  if(opt.footprint)return;
  const error=n.px==null||!active?0:clamp(Math.hypot(n.px-head.x,n.py-head.y)/r);
  const radius=r*q*(.51+.23*error);
  if(n.evo==='breach'&&n.locked&&t<dropAt(n)){
    ring(c,head,r*.67,gold,3);
  }
  if(!active&&opt.guide!=='pulse')countIn(c,p,n.time-t,r*q*.54,ink);
  else{
    ring(c,head,radius,dark,5);ring(c,head,radius,handInk,2);
    ring(c,head,radius+4,'#fff',2.7,-Math.PI*.78,1.75);
    if(error>.54){
      const theta=Math.atan2(head.y-n.py,head.x-n.px);
      arrow(c,{x:n.px+Math.cos(theta)*r*.78,y:n.py+Math.sin(theta)*r*.78},theta,r*.30,gold);
    }
  }
  pearl(c,head,r*q*.445,ink,a,opt.reduced?0:speed);
  if(f<.96&&n.evo!=='breach')arrow(c,head,a,r*q*.287);
}
function controls(c,n,p,t,ink){
  const r=p.r*.76,dt=n.time-t;
  if(n.evo==='charge'){
    const f=clamp((t-n.time)/(n.end-n.time));
    const gap=clamp((t-n.end+.065)/.15);
    pearl(c,p,r*.73,gold);
    for(let i=0;i<16;i++){
      const a=i/16*TAU-Math.PI/2;
      const x=r*(1+gap*.53);
      ring(c,p,x,dark,r*.24,a,.29);
      ring(c,p,x,i<16*f?'white':gold,r*.16,a,.29);
    }
    const a=TAU*f-Math.PI/2;
    dot(c,{x:p.x+r*Math.cos(a),y:p.y+r*Math.sin(a)},r*.135,'white');
    arrow(c,{x:p.x,y:p.y-r*.17},-TAU*.25,r*.35);
    arrow(c,{x:p.x,y:p.y+r*.17},TAU*.25,r*.35);
    if(f>.64)text(c,{x:p.x,y:p.y-r*1.67},f>.96?'RELÂCHE':'TIENS',r*.47,gold);
  }else if(n.evo==='impact'){
    facet(c,p,r*1.13,dark,8,Math.PI/8);
    facet(c,p,r,ink,8,Math.PI/8);
    facet(c,p,r*.87,dark,8,Math.PI/8);
    pearl(c,p,r*.73,ink);
    ring(c,p,r*.39,'white',2.4);
    if(n.pair){
      const theta=n.side<0?0:Math.PI;
      ring(c,p,r*1.24,ink,3,theta-.84,1.68);
    }
  }else if(n.evo==='cross'){
    const a=evoAngle(n);
    facet(c,p,r*1.11,red,4);
    facet(c,p,r*.96,'#9f1139',4);
    arrow(c,{x:p.x+Math.cos(a)*r*.19,y:p.y+Math.sin(a)*r*.19},a,r*.62);
    arrow(c,{x:p.x-Math.cos(a)*r*.26,y:p.y-Math.sin(a)*r*.26},a,r*.62);
  }
  countIn(c,p,dt,r*1.29,ink);
}
function connect(c,n,other,s,t){
  const a=s.at(t),b=other.at(t),r=a.r;
  if(n.evo==='magnetic'){
    field(c,a,b,r,t,colors.magnetic);
    return;
  }
  if(n.evo==='cross'){
    const mid={x:(a.x+b.x)*.5,y:(a.y+b.y)*.5};
    c.beginPath();
    for(const dir of [-1,1]){
      c.moveTo(a.x,a.y-dir*r*.52);c.lineTo(b.x,b.y+dir*r*.52);
    }
    stroke(c,'#19061a99',4);stroke(c,'#ff496188',2);
    facet(c,mid,r*.19,red);
  }
  if(n.evo==='impact'){
    const v=Math.min(1,Math.max(0,n.time-t));
    for(const [p,dir] of [[a,1],[b,-1]]){
      const x=(a.x+b.x)*.5-dir*r*.05;
      c.beginPath();c.moveTo(p.x,p.y);
      c.lineTo(x,(a.y+b.y)*.5+dir*r*v);
      stroke(c,dark,r*.32);stroke(c,gold,r*.2);stroke(c,'white',1.8);
      facet(c,{x,y:(a.y+b.y)*.5+dir*r*v},r*.15,'white');
    }
  }
}
function freeHand(c,n,s,t){
  const {p,pins,marks,trail}=s,r=p.r,ink=colors.free;
  const finger=n.demo?s.at(t):Number.isFinite(n.px)?{x:n.px,y:n.py}:null;
  if(t<s.last||t>s.last+.22)trail.length=0;
  if(finger&&t>=n.time&&(n.id!=null||n.demo)&&t!==s.last){
    trail.push({...finger,time:t});
    while(trail.length&&trail[0].time<t-1.1)trail.shift();
  }
  s.last=t;
  piece(c,trail,0,trail.length-1,r*.18,dark);
  piece(c,trail,0,trail.length-1,r*.115,ink);
  for(let i=-1;i<pins.length;i++){
    const q=i<0?p:pins[i],age=t-(i<0?n.time:marks[i]);
    if(age>.38)continue;
    const hit=i<0?n.id!=null:n.hits?.[i];
    if(age>=0&&(hit||n.demo))ripple(c,q,r*.65,age,ink);
    if(age>.18)continue;
    const size=r*.347;
    dot(c,q,size,dark);ring(c,q,size,ink,2);
    text(c,q,2+i,size*1.31);
    if(age>-.72)countIn(c,q,-age,size*1.13,ink);
  }
}
export function evolutionHint(n,t){
  if(n.evo==='breach'){
    const dt=t-dropAt(n);
    if(dt>=-.48)return 'DÉCHIRE';
    if(t>=lockAt(n))return 'MAINTIENS';
    return n.pair?'RAPPROCHE':'VERS LE VERROU';
  }
  if(n.evo==='charge' && t>n.time)return t>n.end-.34?'Relâche':'Maintiens';
  if(!n.pair){
    const solo={cross:'Suis la flèche',impact:'Frappe le noyau',magnetic:'Va et reviens',wave:'Suis la vague'};
    if(solo[n.evo])return solo[n.evo];
  }
  return tips[n.evo];
}
// The flight uses the Classic projection, including its timing and Quad lanes.
// Only the cue lifts above the finger. A cue is never another touch target.
export function flightCue(w,h,n,t){
  const at=target(w,h,n,n.time);
  const ball=incoming(w,h,n,t,n.id!=null);
  const head=n.kind==='flow' && t>=n.time?target(w,h,n,Math.min(t,n.end)):at;
  const r=at.r, lift=Math.max(57,1.94*r);
  const k=clamp((1.28-(n.time-t))/.93);
  const x=mix(ball.x,head.x,k*k*(3-2*k));
  const y=Math.min(head.y-lift,ball.y-ball.r-24,h*.5);
  const size=Math.max(13,Math.min(26,r*.5));
  const gap=size*1.52;
  const offset=Math.min(w/2-gap,Math.max(gap,n.side*(x-w/2)));
  return {ball,head,x:w/2+n.side*offset,y:Math.max(32,y),r:size};
}

// The leading sign describes the next stroke, even when the thumb covers
// the contact. At a reversal, announce the next leg just before the accent.
function signal(c,n,s,t,pose,ink){
  const {x,y,r}=pose, d=n.time-t;
  const marks=s.marks;
  const clock=Math.max(t,n.time);
  const i=marks.findIndex(m=>m>clock+.09);
  const dest=i<0?n.end:marks[i];
  const a=s.at(i>0 ? Math.max(clock,marks[i-1]) : clock);
  const b=s.at(Math.min(dest,Math.max(clock,i>0?marks[i-1]:n.time)+.24));
  let theta=Math.atan2(b.y-a.y,b.x-a.x);
  c.save();
  c.translate(x,y);
  c.globalAlpha*=clamp((1.48-d)*4);
  const o={x:0,y:0};
  // A short, shaded wing with an open silhouette, distinct from a pad.
  c.beginPath();c.roundRect(-1.32*r,-.76*r,2.64*r,1.52*r,.73*r);
  c.fillStyle='#08071deb';c.fill();stroke(c,ink,1.6);
  // The underline reaches the far edge on entry, then on each reversal.
  const due=d>0?n.time:n.evo==='breach'?(t<lockAt(n)?lockAt(n):dropAt(n)):
    (marks.find(m=>m>t)??n.end);
  const lead=d>0?1.12:.52;
  if(due>=t && due-t<lead){
    const fill=1-(due-t)/lead;
    c.beginPath();c.moveTo(-r*.76,r*.76);c.lineTo(r*(1.52*fill-.76),r*.76);
    stroke(c,'white',2.8);
  }
  if(n.evo==='charge'){
    const f=clamp((t-n.time)/(n.end-n.time));
    for(let j=0;j<7;j++){
      c.fillStyle=(j+1)/7<=f?gold:'#756247';
      c.fillRect((j-3.4)*r*.28,-r*.32,r*.19,r*.64);
    }
    if(t>n.end-.36){
      arrow(c,{x:-r*.64,y:0},Math.PI,r*.48);
      arrow(c,{x:r*.64,y:0},0,r*.48);
    }
  }else if(n.evo==='pulse'||n.evo==='bounce'){
    const left=n.times.length-n.index;
    if(n.evo==='pulse'){
      for(let j=0;j<left;j++)dot(c,{x:(j-(left-1)/2)*r*.54,y:0},r*.17,j?'#8fdaff':'white');
    }else{
      const flip=n.sides[n.index+1]===-1?-1:1;
      c.scale(flip,1);c.beginPath();c.moveTo(-r*.76,r*.33);c.quadraticCurveTo(0,-r*1.12,r*.76,r*.33);stroke(c,ink,2.2);
      arrow(c,{x:r*.72,y:r*.22},.82,r*.38);
    }
  }else if(n.evo==='orbital'){
    c.scale(Math.sign(n.turns),1);
    ring(c,o,r*.48,ink,2.4,.15,4.52);
    arrow(c,{x:r*.43,y:-r*.29},.74,r*.44);
  }else if(n.evo==='impact'){
    for(const dir of [-1,1])arrow(c,{x:r*dir*.68,y:0},dir>0?Math.PI:0,r*.49,ink);
    facet(c,o,r*.35,'white');
  }else if(n.evo==='breach' && t>=lockAt(n) && t<dropAt(n)-.48){
    ring(c,{x:0,y:-r*.14},r*.3,gold,2,Math.PI,Math.PI);
    c.fillStyle=gold;c.fillRect(-r*.46,-r*.13,r*.92,r*.57);
    ring(c,o,r*.62,'white',2,-Math.PI/2,TAU*clamp((t-lockAt(n))/(dropAt(n)-lockAt(n))));
  }else{
    if(n.evo==='breach')theta=(t<dropAt(n)-.48?-1:1)*n.side>0?0:Math.PI;
    if(n.evo==='cross')theta=evoAngle(n);
    if(n.evo==='free' && i>=0)theta=Math.atan2(s.pins[i].y-a.y,s.pins[i].x-a.x);
    if(n.evo==='flowPulse')facet(c,{x:-r*.72,y:0},r*.33,gold);
    if(n.evo==='free')text(c,{x:-r*.73,y:0},i<0?marks.length+1:i+2,r*.76,ink);
    if(n.evo==='vibrato'||n.evo==='wave'){
      c.beginPath();
      for(let j=0;j<=24;j++)c.lineTo(r*(j/24-1.08),r*.3*Math.sin(j/24*(n.evo==='wave'?2:4)*Math.PI));
      stroke(c,ink,2);
    }
    const double=['breach','cross','magnetic'].includes(n.evo);
    const off=double?0:r*.46;
    if(double)arrow(c,{x:-r*.34*Math.cos(theta),y:-r*.22*Math.sin(theta)},theta,r*.46,ink);
    arrow(c,{x:off+r*.34*Math.cos(theta),y:r*.22*Math.sin(theta)},theta,r*.5);
  }
  c.restore();
}

function approach(c,n,s,t,ink,opt,pose){
  const {ball}=pose,dt=n.time-t;
  // Reveal the actual footprint under the incoming orb, without a second head.
  c.save();
  c.globalAlpha*=.85*clamp((1.24-dt)*2);
  if(n.evo==='free')freeHand(c,n,s,t);
  else if(n.kind==='flow')ribbon(c,n,s,t,ink,{...opt,footprint:true});
  if(n.evo==='bounce')bounce(c,n,s.p,t,s.w,s.h,true);
  if(opt.guide!=='pulse')countIn(c,s.p,dt,s.p.r,ink);
  c.restore();
  opt.flight(n,t,ball);
  const r=ball.r;
  if(n.evo==='cross'){
    arrow(c,ball,evoAngle(n),Math.max(6,r*.67));
  }else if(n.evo==='pulse'){
    for(let i=1;i<n.times.length;i++)ring(c,ball,r*(1+.27*i),ink,1.65);
  }else if(n.evo==='charge'){
    for(let i=0;i<12;i++)ring(c,ball,r*1.18,gold,2,-1.57+i*TAU/12,.36);
  }else if(n.evo==='flowPulse'){
    for(const dir of [-1,1])facet(c,{x:ball.x+dir*r*1.08,y:ball.y},r*.29,gold);
  }else if(n.evo==='orbital'){
    ring(c,ball,r*1.26,ink,1.45);
    const angle=(opt.reduced?0:(t-n.time)*3)*Math.sign(n.turns);
    dot(c,{x:ball.x+r*1.26*Math.cos(angle),y:ball.y+r*1.26*Math.sin(angle)},r*.22,'white');
  }else if(n.evo==='breach'){
    c.beginPath();
    for(let i=0;i<6;i++)c.lineTo(ball.x+(i%2?.18:-.18)*r,ball.y+r*(i*.36-.9));
    stroke(c,dark,r*.23);stroke(c,ice,r*.09);
  }
}

const isGesture=n=>n.evo||n.evolution&&n.kind==='flow';
export function drawEvolution(c,w,h,notes,t,{reduced=false,glow=1,guide='numbers',bursts=[],lite=false,flight=null}={}){
  const v=Math.min(w,h);
  const seen=new Set(), active=[];
  let crowded=false,first=Infinity;
  for(const n of notes){
    if(n.time>t+Math.max(2,n.approach??0)||n.done||t>n.end+.42)continue;
    if(n.time>t+(n.approach??1.65))continue;
    first=Math.min(first,n.time);
    if(!isGesture(n))continue;
    if(n.times){
      // A missed catch remains playable until expiry. The next flight
      // starts at the scored instant, irrespective of a late/missed tap.
      if(n.evo==='bounce'&&n.index<n.times.length-1&&t>n.time)continue;
      if(seen.has(n.group))continue;
      seen.add(n.group);
    }
    active.push(n);
  }
  crowded=active.length>2||active.length===2&&!active[0].pair;
  c.save();
  c.lineCap=c.lineJoin='round';
  for(let i=active.length-1;i>=0;i--){
    const n=active[i],s=model(n,w,h),dt=n.time-t,ink=colors[n.evo]||violet;
    c.save();
    const waiting=first<n.time-.05 && dt>.5;
    c.globalAlpha*=clamp(((n.approach??1.65)-dt)*4)*(waiting?.46:1);
    const pose=flight && n.evo ? flightCue(w,h,n,t) : null;
    const flying=pose && dt>0 && n.id==null && !n.index;
    if(n.pair&&!n.secondary){
      const mate=active.find(b=>b!==n&&b.group===n.group);
      if(mate){
        const other=model(mate,w,h);
        if(flying)connect(c,n,{at:()=>incoming(w,h,mate,t)},{at:()=>pose.ball},t);
        else connect(c,n,other,s,t);
      }
    }
    if(flying){
      approach(c,n,s,t,ink,{reduced,crowded,lite,glow,guide,flight},pose);
    }else{
      if(!lite&&n.kind!=='flow')gleam(c,s.p,s.p.r*1.93,ink,glow*(.58+.36*clamp(1-Math.abs(dt)*2)));
      if(n.evo==='pulse')rounds(c,n,s.p,t);
      else if(n.evo==='bounce')bounce(c,n,s.p,t,w,h);
      else if(n.evo==='free')freeHand(c,n,s,t);
      else if(n.kind==='flow')ribbon(c,n,s,t,ink,{reduced,crowded,lite,glow,guide});
      else controls(c,n,s.p,t,ink);
    }
    if(pose && dt<1.48 && (!waiting||dt<1.12)){
      c.globalAlpha=clamp((1.48-dt)*4)*(waiting?.84:1);
      signal(c,n,s,t,pose,ink);
    }
    c.restore();
  }
  for(const b of bursts){
    const n=b.note,age=t-b.time;
    if(!isGesture(n)||age<0||age>.62)continue;
    const center=model(n,w,h).at(t);
    const p=n.failedSide && n.failedSide!==n.side?{...center,x:w-center.x}:center;
    c.save();c.globalAlpha*=clamp((.62-age)*5);
    if(!b.hit&&n.diagnostic)text(c,{x:Math.min(w-90,Math.max(90,p.x)),y:p.y-p.r*1.19},n.diagnostic,v*.031,'#ffc397');
    if(!reduced&&b.hit){
      c.globalAlpha*=glow;
      const power=p.r*(.5+.72*n.value);
      const ink=colors[n.evo]||violet;
      ripple(c,p,power,age,ink);
      if(!lite)gleam(c,p,power*1.9,ink,clamp(1-age*3));
      if(n.pair){
        const mate={...p,x:w-p.x};
        ripple(c,mate,power,age,ink);
        if(!lite)gleam(c,mate,power*1.9,ink,clamp(1-age*3));
      }
      if(n.evo==='breach'||n.evo==='impact'){
        const f=clamp(age/(n.evo==='breach'?.45:.27));
        c.globalAlpha*=(1-f)*.67;
        const center={x:w*.5,y:h*.39};
        const radius=v*(.14+Math.sqrt(f)*(n.evo==='breach'?.95:.53));
        ring(c,center,radius,ink,2.4);
        ring(c,center,radius*.98,ink+'66',v*.033);
      }
    }
    c.restore();
  }
  c.restore();
}

// A Breach accents an existing opening; nothing is rescheduled. The two
// short signed phases fit the same drop, including when the player misses.
export function worldResponse(notes,t,bursts,reduced=false,glow=1){
  let pull=0,open=0,accent=0,age=-1;
  for(const n of notes){
    if(n.evo!=='breach'||n.secondary||t<n.time||t>n.end+.72)continue;
    const drop=dropAt(n),x=t-drop;
    pull=clamp((t-n.time)/(drop-n.time))**1.5*clamp(1-x/.18);
    if(x>=0&&x<.99)open=Math.sin(Math.PI*clamp(x/.99))**2;
  }
  for(const b of bursts){
    if(!b.hit||t<b.time)continue;
    const kind=b.note.evo,dt=t-b.time;
    if(kind==='impact'||kind==='breach'){
      const ttl=kind==='impact'?.265:.45;
      if(dt>=ttl)continue;
      const v=Math.sin(Math.PI*dt/ttl)**2;
      if(v>accent){accent=v;age=dt;}
    }
  }
  if(!pull&&!open&&!accent)return;
  const motion=reduced?0:1;
  return {pull:pull*motion,open:open*motion,accent:accent*motion,age,light:glow*(reduced?.16:1)*(.42*pull+open+accent)};
}
