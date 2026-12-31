// The theatre clock is in master seconds. A positive depth points into the hall.
import {eyeScore} from './iris89-score.js';
import {ease,clamp} from './cosmos-motion.js';
export const accents=[40.88977,41.80862,42.72346,43.64432,97.86262,98.78147,99.70233,100.62319,101.54204,102.4629,103.38175];
export const drops=[56.076,103.864,147.968];
export const windowAt=(t,a,b,c,d)=>ease(t,a,b)*ease(t,d,c);
export const distance=t=>2.14*t+6*ease(t,55,59)+4*ease(t,76,80)+5*ease(t,104,109)+5*ease(t,148,153);
export const passage=(t,at,z)=>z+distance(at)-distance(t);
const action=(at,kind,side,z,offset=0,variant=0,hold=0,lead=.85,tail=.63)=>({
 id:kind+'-'+at,at,kind,side,z,offset,variant,hold,lead,tail,
 source:kind==='string'?'Synth':kind==='fist'?'Bass':accents.includes(at)?'Percussion':'Drums',
 target:({string:'corde',key:'touche',lock:'verrou',fist:'membrane'})[kind],
 priority:kind==='lock'?2:1,station:distance(at)+z
});
export const actions=[
 action(20.46838,'string',1,7.8),action(25.52808,'fist',2,7),
 action(30.12235,'fist',0,8),action(34.1,'string',2,8),action(37.4,'key',0,8),
 ...accents.slice(0,4).map((a,i)=>action(a,'key',[0,2,1,0][i],[11,9,7.7,6.15][i],[1.75,0,-.8,-.52][i],i)),
 action(47.7,'string',2,7),action(58.602,'key',2,7.4),action(58.82946,'key',0,7.4,.15,1),
 action(59.98103,'string',1,8.5),action(63,'key',0,7),action(66,'key',2,8,1,2),
 action(71,'string',0,8),action(74,'string',2,7.5),action(77.79031,'string',1,8),
 action(81,'key',2,8),action(85,'key',0,7),
 ...accents.slice(4).map((a,i)=>action(a,'lock',[2,0,3,1,2,0,3][i],10.7-i*.7,[1,-.8,.2,-1,-1,.7,.7][i],i)),
 action(110.06651,'fist',2,7),action(113.85226,'string',0,7),action(117,'key',1,8),
 action(121,'string',2,7),action(126,'key',0,7),action(131,'key',2,7,0,1),
 action(135,'string',1,7),action(139,'string',3,8),action(154.05104,'string',1,7),
 action(159.91324,'string',2,8),action(164.282,'string',0,7,0,0,.8372)
];
for(const e of actions){
 if(e.kind==='key'&&!accents.includes(e.at)&&!eyeScore.kicks.includes(e.at))e.source='Synth';
 if(e.source!=='Synth')continue;
 if(e.hold){e.source='Hold de référence';e.priority=3;continue}
 const [at,end,n]=eyeScore.petals.reduce((a,b)=>Math.abs(a[0]-e.at)<Math.abs(b[0]-e.at)?a:b);
 e.at=at;e.note=n;e.end=end;e.id=e.kind+'-'+at;e.station=distance(at)+e.z;
}
export function eventPhase(e,t){
 return t<e.at?(t-e.at)/e.lead:Math.max(0,t-e.at-e.hold)/e.tail;
}
export function indexAt(events,t){
 let lo=0,hi=events.length;
 while(lo<hi){const mid=(lo+hi)>>1;if(events[mid][0]<t)lo=mid+1;else hi=mid}
 return lo;
}
// The 23 observed pitches have independent hammers across paired manuals.
const pitches=[...new Set(eyeScore.petals.map(row=>row[2]))].sort((a,b)=>a-b);
export function clavier(keys,t){
 keys.fill(0);
 const notes=eyeScore.petals;
 for(let i=indexAt(notes,t-3);i<notes.length&&notes[i][0]<=t+.055;i++){
   const [a,b,n,v]=notes[i],j=pitches.indexOf(n);
   keys[j]=Math.max(keys[j],windowAt(t,a-.055,a,b,b+.14)*(.65+.35*v));
 }
 return keys;
}
export function strike(notes,t,decay){
 let v=0;
 for(let i=indexAt(notes,t-decay);i<notes.length&&notes[i][0]<=t+.04;i++){
  const [a,q]=notes[i];
  v=Math.max(v,windowAt(t,a-.04,a,a,a+decay)*Math.min(1,q));
 }
 return v;
}
// Invert the support's Y rotation before mapping into the two globe89 gimbals.
export function gaze(x,y,z,yaw,tx=0,ty=0,tz=0){
 const dx=tx-x,dy=ty-y,dz=z-tz;
 const h=Math.atan2(dx,dz)+yaw,v=Math.atan2(dy,Math.hypot(dx,dz));
 return {gazeX:clamp(.5+h/.78),gazeY:clamp(.5+v/.48)};
}
const marks=[[0,0,26],[13,0,21],[25,1.3,17],[34,-1.45,14],[43,.6,12],[51,0,18],[56.076,0,15],[58.5,0,10.8],[65,-1.38,16],[78,1.62,13],[89,0,19],[97,0,14],[104,0,12],[111,0,22],[121,-1.6,15],[132,1.5,14],[145,0,21],[149,0,13],[154,0,17],[162,0,13],[166.254,0,11]];
export function regard(s,t,k,still,span=1){
 const u=still?60:t,i=Math.min(marks.length-1,Math.max(1,indexAt(marks,u)));
 const a=marks[i-1],b=marks[i],f=ease(u,a[0],b[0]);
 const x=(a[1]+(b[1]-a[1])*f)*k,y=0,z=a[2]+(b[2]-a[2])*f;
 const yaw=-.97*x/z;
 const aim=gaze(x,y,z,yaw);
 if(!still)for(const e of actions){
  if(e.at>t+1.12||e.at<t-.56)continue;
  const w=windowAt(t,e.at-1.12,e.at-.42,e.at-.03,e.at+.56);
  const a=e.side*Math.PI/2,depth=e.station-distance(t);
  const target=gaze(x,y,z,yaw,(Math.cos(a)*2.64-Math.sin(a)*e.offset)*span+x*clamp(depth/20)**2,Math.sin(a)*2.64+Math.cos(a)*e.offset,depth);
  for(const key of ['gazeX','gazeY'])aim[key]+=w*(target[key]-aim[key])*.69;
 }
 const glance=windowAt(t,3.8,4.36,5.23,6.31);
 aim.gazeX+=.31*glance;
 const blink=windowAt(t,26.86,27.17,27.2,27.59)+windowAt(t,84,84.31,84.42,84.7)+windowAt(t,165.32,165.73,165.82,166.21);
 const lift=clamp(.27+.51*ease(t,2,22)+.19*ease(t,56.076,56.34)-.26*windowAt(t,90,98,103.864,105)-.23*windowAt(t,145,147,147.968,148.38)-blink+.027*s.air-.04*s.echo);
 const squeeze=Math.max(s.squeeze,windowAt(t,56.076,56.164,56.19,56.42));
 return {x,y,z,yaw,scale:k*(1+.024*s.wave0),pose:{...aim,squeeze,upper:lift,lower:clamp(lift*.87+.083-blink*.13),pleat:clamp(.88-lift+s.echo*.22)}};
}

// Structural calls go to separate stagehands. No thumb, contact state or
// success value from the player's chart enters this schedule.
export const rigging=[
 ['porte',4.39,2,3.22,1,'cadre'],
 ['rideau',56.076,2.1,1.22,1.16,'velours'],
 ['soutien',96.9585,6.1945,6.9055,3.136,'corniches'],
 ['retournement',103.864,.48225,1.736,3.852,'plancher'],
 ['panneaux',104.776,.912,1.464,0,'claviers'],
 ['paliers',107.532,0,1.868,0,'escaliers'],
 ['caissons',108.452,0,1.348,0,'voûte'],
 ['moulures',147.968,3,.9,1.1,'quatre rails'],
 ['rappel',148.884,.064,0,.186,'fibres']
].map(([id,at,lead,hold,tail,target])=>({id,at,lead,hold,tail,target,priority:4,
 actor:'machinerie-'+id,source:drops.includes(at)?'tides':eyeScore.kicks.includes(at)?'Drums':'mise en scène'}));
for(const e of actions)e.actor=e.kind+'-'+e.side+'-'+Math.round(e.station);
