import {orchestraPose} from './orch89.js';
const sat=x=>Math.min(1,Math.max(0,x));
const phase=(t,a,b)=>sat((t-a)/(b-a));
const ease=(t,a,b)=>{const x=phase(t,a,b);return x*x*(3-2*x)};
const slide=(t,a,b,x,y)=>x+(y-x)*ease(t,a,b);
const flight=Array.from({length:6},(_,i)=>'flight'+i);
const latch=flight.map((_,i)=>'lock'+i);
const bells=Array.from({length:8},(_,i)=>'bell'+i);
const ties=bells.slice(0,5).map((_,i)=>'tie'+i);
export function spanAt(t,row,state={}){
 // The two drum strikes and the attack by four registers are independent.
 const q=t-.19*row;
 const recall=74.3697,close=74.39;
 for(let i=0;i<6;i++){
   const k=i%3,delay=.035*k;
   const blast=70.94+delay;
   const a=q<68.17?3*phase(q,66+delay,68.17):
    q<blast?3+5*phase(q,68.17,blast):
    q<recall?8+10*phase(q,blast,recall):
    q<close?18+phase(q,recall,close)*.05:
    18.05+5.95*phase(q,close,76.065+.07*k);
   state[flight[i]]=a/24;
   state[latch[i]]=ease(q,66+.16*i,68.17+.12*i)*(1-ease(q,close+1.35+delay,76.21));
 }
 return slide(q,70.94,76.07,731.8,766)+row*24;
}
export function collarAt(t,state={}){
 for(let side=0;side<2;side++){
   const phase1=t<56.17?5*phase(t,55,56.17):t<58.94?5+7*phase(t,56.17,58.94):12+12*phase(t,58.94,60.41+.082*side);
   state['shell'+side]=phase1/24;
 }
 state.clamp=ease(t,56.17,57)*(1-ease(t,59.42,60.57));
 return slide(t,58.94,60.54,595.84,619);
}
export function arche({rig,u,t,d,low}){
 if(d<442||d>862)return;
 for(const [name,x,y,z,yaw,kind] of factories){
   const depth=z-d;
   if(depth< -16||depth>112)continue;
   const side=name==='runner'||x>0?1:-1;
   const pose=orchestraPose(t,side,kind);
   if(name==='pompe'){
     const beat=orchestraPose(t-(z===726?.135:.091),-1,'heavy');
     pose.low0=Math.max(pose.low0||0,beat.dent0||0,beat.dent1||0);
   }
   rig.place(x,y,depth,1,yaw,1,1-ease(depth,89,112));
   rig.draw(u,name+(low||depth>42?'Low':''),pose,11);
 }
 const state={};
 function draw(name,z,width){
   const depth=z-d;
   if(depth<=-width||depth>99+width)return;
   rig.place(0,0,depth,1,0,1,1-ease(depth-width,80,99));
   rig.draw(u,name+(low||depth>42?'Low':''),state,11);
 }
 draw('tambours',collarAt(t,state),5);
 const tension=ease(t,68.17,70.94)*(1-ease(t,74.3697,74.76));
 const harp=orchestraPose(t,-1,'harp');
 for(let i=0;i<5;i++)state[ties[i]]=.36*tension+.56*(harp['string'+i]||0);
 for(const z of [522,548,565,633,647,669,689,736,762,812,842]){
   const depth=z-d;
   if(depth>=-11&&depth<=105)rig.place(0,0,depth,1,0,1,1-ease(depth,83,105));
 }
 rig.draw(u,'lyreLow',state,11);
 for(let i=0;i<2;i++)draw('diapason',spanAt(t,i,state),13);
 if(d<700)return;
 const brass=orchestraPose(t,1,'horn');
 for(let i=0;i<3;i++){
   const z=[799,815,851][i],at=[76.0052,79.6981,83.396][i];
   for(let j=0;j<8;j++){
     const v=ease(t,at+(j%4)*.079,at+.55+(j%4)*.079);
     state[bells[j]]=v*(.64+.35*brass.inflate)+.16*brass.flare*(1-v);
   }
   draw('soufflerie',z,9);
 }
}

const factories=[
 ['sentinel',0,0,601,0,'heavy'],
 ['porter',0,0,705.5485997935416,0,'heavy'],
 ['runner',0,0,773,0,'agile'],
 ['pompe',5,-2,607,.6,'bass'],
 ['pompe',-6,-2,726,-.57,'bass'],
 ['fanfare',-9,.45,786,-.58,'horn'],
 ['fanfare',8,1,804,.47,'horn'],
 ['fanfare',-9,.72,823,-.61,'horn']
];
