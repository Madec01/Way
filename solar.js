// Final Battle Drop • fixed choir stalls measured from the first solar gate.
// Camera-space depth is positive, statue fronts point along local +Z.
import {flight,worlds} from './worlds.js';
const start=183.658;
const bottom={bust:2.4,guard:2.4,wing:2.4,relic:1.7,relief:1.7,sibyl:1.7,bearer:3.7,colossus:8,chorus:1.7};
const clamp=x=>Math.max(0,Math.min(1,x));
function ease(x,a,b){const u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
const plans=new WeakMap();
const steps=[10.2,9.4,6.65,5.25];
const farLimits=[34,52,75,92];
const names=[
  ['bust','guard','relic','relief','bust','sibyl','guard','pendulum'],
  ['bearer','wing','bearer','colossus','wing','bearer','guard','wing'],
  ['chorus','chorus','chorus','chorus'],
  ['chorus']
];
const first=['relief','bust','guard','relic','pendulum','sibyl'];
const grand=['bust','guard','bust','sibyl','bust','guard','relief','guard'];
const families=['cantor','portico','balcony','frieze'];

// Compile once per route, independent of the frame on which a player enters.
// Euphoria integrates up to 7*(master + 7/(2π)) metres over disjoint intervals.
export function stalls(fx,steady){
  let pair=plans.get(fx);
  if(!pair)plans.set(fx,pair=[]);
  const slot=+!!steady;
  if(pair[slot])return pair[slot];
  const d=t=>steady?5.4*t:flight(t,[],fx,worlds.finalbattle).distance;
  const from=d(start),end=d(247.76)+(steady?0:1744)+132;
  const line=[];
  for(const side of [-1,1])for(let row=0;row<4;row++){
    const step=steps[row];
    for(let i=0;i*step<end-from;i++){
      const n=i+(side>0?3:0);
      const arc=n%6-2.5;
      const z=from+step*(i+.73+(side>0?.36:0)+row*.32)+.41*Math.cos(n*1.6);
      const b=z<d(194.248)+12?0:z<d(223.808)+14?1:2;
      const order=row===0?(b===0?first:b===2?grand:names[0]):names[row];
      const name=order[n%order.length];
      // Alternating conches, pierced at the top to leave the ibis in silhouette.
      if(row===3 && n%11===7)continue;
      const x=side*([8.02,14.57,21.64,28.8][row]+[.18,.34,.45,.62][row]*arc*arc);
      const scale=[1.87,1.81,1.76,1.5][row]+.14*Math.sin(n*2.7+row);
      const y=[.24,3.54,9.68,16.9][row]+.4*Math.cos(n*1.65)+.1*arc*arc;
      const yaw=[.88,.75,.65,.59][row]+.076*arc;
      const source=row>0?'chorus':(side<0)!==(i%5===3)?'lead':'chorus';
      const role=families[row];
      line.push({name,x,y,z,scale,yaw,mirror:side,source,row,role,section:b,
        stance:row<1?0:row===1?1:2,gaze:row,foot:bottom[name]});
    }
  }
  line.sort((a,b)=>a.z-b.z);
  for(const m of line){
    m.low=m.name+'Low';
    m.portrait={...m,x:m.x*.87,y:m.y+[.14,.36,1.15,1.5][m.row],yaw:m.yaw-.09};
  }
  return pair[slot]=line;
}

// Linked porters on the moving dais use the exact same transform as the
// throne. Keep a separate world-fixed layer below them to retain parallax.
function supports(t,aspect){
  const z=56-14*ease(t,223,246),r=z*Math.min(.144,.055+.066*aspect);
  const span=clamp(.54+.36*aspect);
  const x=r*3.86/Math.max(.69,span);
  const out=[];
  for(const side of [-1,1])for(let j=0;j<2;j++){
    const name=j?'wing':'colossus';
    out.push({name,x:side*(x+j*r*1.46),y:z*.105+r*(j?1.56:.14),
      z:z+1+j*r*.65,scale:r*(j?.47:.74),yaw:.45+j*.28,mirror:side,
      source:j?'chorus':side<0?'lead':'chorus',row:1,role:'dais',section:2,
      stance:1,gaze:1,foot:bottom[name]});
  }
  return out;
}

export function overview(){
  const fx=[63.658,104.904,183.658,194.248,223.808].map(time=>({type:'drop',time}));
  const plans=stalls(fx,false);
  const result=[];
  for(const [section,t] of [184,205,232].entries()){
    const origin=flight(t,[],fx,worlds.finalbattle).distance;
    function put(m,z){
      const {portrait,...o}={...m,z:z+section*144,section};
      result.push(o);
      if(m.foot)result.push({...o,name:'tier',y:m.y-m.foot*m.scale,yaw:0});
    }
    for(const m of plans)if(m.z>origin && m.z<origin+96)put(m,m.z-origin);
    if(section===2)for(const m of supports(t,1.78))put(m,m.z);
  }
  return result;
}

// A single signed impulse. The rebound finishes before the next preparation.
// Constrain the wind-up and tail on very close subdivisions, not the timestamp.
export function stroke(kicks,t,stance=0,gain=1){
  let lo=0,hi=kicks.length;
  while(lo<hi){const j=(lo+hi)>>1;if(kicks[j][0]*.01<t)lo=j+1;else hi=j}
  let pulse=0;
  for(let i=Math.max(0,lo-1);i<=Math.min(lo,kicks.length-1);i++){
    const [time,level]=kicks[i],dt=t-time/100;
    const before=Math.min(.126,(time-(kicks[i-1]?.[0]??-100))*.0038);
    const after=Math.min(.26+stance*.023,((kicks[i+1]?.[0]??30000)-time)*.0062);
    if(dt< -before||dt>after)continue;
    const d=dt/(dt<0?before:after);
    const amount=d<-.61?-.18*ease(d,-1,-.61):d<0?-.18+ease(d,-.61,0):
      d<.72?.82-.89*ease(d,0,.72):-.07*ease(d,1,.72);
    pulse=amount*(.36+.64*level/255);
  }
  return clamp(.18+pulse*gain);
}
export function cantorPose(s,t,source,row){
  const voice=s[source],stance=Math.min(2,row);
  const silence=ease(t,241,247.76)*(1-ease(voice,.014,.12));
  const respond=row>=2?.46+.54*ease(t,194.28,195.55):1;
  const gain=(s.kickGain??1)*respond;
  const kick=stroke(s.kicks,t,stance,gain);
  const lag=stroke(s.kicks,t-.052-.009*stance,stance,gain);
  const look=ease(t,214+row*.43,220.48)*(1-ease(t,227.6+row*.6,235.9));
  const sing=ease(voice,.026,.87)**.58;
  return {kick,lag,sing,turn:clamp(.06+.7*look+.21*s.arms+.15*s.coda),
    eyes:clamp(.25+.49*sing+.22*ease(t,193.82,194.28)+.18*look-.33*silence),
    brass:s.brass,strings:s.strings,bass:s.bass,gear:s.gear};
}
export function eachSinger(s,t,distance,aspect,visit){
  if(t<start)return;
  const list=stalls(s.fx,s.steady);
  let lo=0,hi=list.length;
  while(lo<hi){const mid=(lo+hi)>>1;if(list[mid].z<distance-14)lo=mid+1;else hi=mid}
  const entrances=[.31+.69*ease(t,start,start+.56),ease(t,start,start+1.6),ease(t,start+.8,192),ease(t,186.8,193.82)];
  for(let i=lo;i<list.length;i++){
    const m=list[i],z=m.z-distance;
    if(z>108)break;
    // Keep an extra margin for wings, crown and inclined reliefs.
    if(z< -m.scale*5 || Math.abs(m.x)-4*m.scale>Math.hypot(1,aspect)*1.12*(z+m.scale*4))continue;
    const far=farLimits[m.row];
    const fade=entrances[m.row]*ease(z,far+12,far);
    if(fade>.008)visit(aspect<.92?m.portrait:m,z,fade);
  }
  if(t>=223.808)for(const m of supports(t,aspect))visit(m,m.z,Math.min(1,s.reveal*5.2));
}

const pools=new WeakMap();
export function solarRender(rig,u,s,t,distance,compact,aspect){
  if(t<start)return;
  let cache=pools.get(rig);
  if(!cache)pools.set(rig,cache={groups:new Map(),active:[],poses:[]});
  const {groups,active,poses}=cache;
  poses.length=0;
  active.length=0;
  function enqueue(name,m,z,opacity,style,y,angle,index){
    const key=name+':'+index;
    let batch=groups.get(key);
    if(!batch)groups.set(key,batch={name,style,index,items:[],n:0});
    if(!batch.n)active.push(batch);
    let at=batch.items[batch.n++];
    if(!at)batch.items.push(at={});
    at.m=m;at.z=z;at.opacity=opacity;at.y=y;at.angle=angle;
  }
  eachSinger(s,t,distance,aspect,(m,z,opacity)=>{
    const low=compact||z>28||m.row>=2;
    const id=2*m.row+Number(m.source==='chorus');
    poses[id]??=cantorPose(s,t,m.source,m.row);
    enqueue(low?(m.low??m.name+'Low'):m.name,m,z,opacity,15+m.row,m.y,m.yaw,id);
    if(m.foot)enqueue('tierLow',m,z,opacity,19,m.y-m.foot*m.scale,0,8);
  });
  for(const g of active){
    for(let i=0;i<g.n;i++){
      const {m,y,z,angle,opacity}=g.items[i];
      rig.place(m.x,y,z,m.scale,angle,m.mirror,opacity);
      if(i%14===13||i+1===g.n)rig.draw(u,g.name,poses[g.index]??s,g.style);
    }
    g.n=0;
  }
}
