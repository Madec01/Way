// The Rotunda. Authored in station metres, Blender local +Z towards the player.
// All frame numbers refer to the 25 samples of a complete Blender clip.
import {cues} from './orch89-score.js';
const ramp=(t,a,b)=>Math.max(0,Math.min(1,(t-a)/(b-a)));
function E(t,a,b){const x=ramp(t,a,b);return x*x*(3-2*x)}
const command=Array.from({length:22},(_,n)=>cues.keyboard.filter(x=>x[2]===n));
const sectors=[0,1,2],bass=cues.bass.filter(([a])=>a>=22.47&&a<36);
const bolts=cues.agile.filter(([t])=>t>23&&t<36);
const plates=[[238,0],[259,.172]];
// Two banks alternate. The last three transport the chord towards the viaduct.
export const banks=[
 [307,1,32.33,34.19,37.88,[0,4,6,7,9,11,14,21,13]],
 [344,-1,35.383,37.2345,39.32,[0,4,6,7,9,11,14,21,13]],
 [379,1,37.2345,39.0779,41.24,[0,3,5,7,8,10,12,14,19]],
 [421,-1,41.239,42.57,44.6088,[0,2,4,6,7,9,11,13,20]],
 [460,1,43.543,44.6146,46.94,[0,4,6,7,9,11,13,16,20]],
 [497,-1,46.94,48.3076,49.12,[0,2,4,6,7,9,11,13,21]]
];
function localBass(t,j){
 let q=0;
 for(let i=j;i<bass.length;i+=3){
  const [a,b,g]=bass[i];
  if(a>t)break;
  if(t<b+.18)q=Math.max(q,g*.01*E(t,a,a+.043)*E(t,b+.18,b));
 }
 return q;
}
export function quarter(t,delay=0,state={}){
 const b=t-delay;
 state.wind=E(t,19.82,22.4426)*E(t,22.7,22.47);
 state.mallet=(18*E(t,19.82,22.4426)*E(t,22.81,22.577)+6*E(t,22.449,22.47)*E(t,22.68,22.577))/24;
 state.cross=(3*state.wind+21*ramp(t,22.49,27.34)+3*E(t,22.47,22.7))/24;
 state.skin=E(t,22.49,22.548)*E(t,22.91,22.548);
 for(const i of sectors){
   const start=22.49+i*.045;
   state['shock'+i]=ramp(b,start,start+.81);
   state['flight'+i]=(3*E(b,20.54,22.4426)+21*ramp(b,start,26.83+i*.23))/24;
   state['crown'+i]=(3*E(b,20.54,22.4426)+21*ramp(b,start+.04,27.87+i*.09))/24;
   state['catch'+i]=E(b,start-.194,start+.064)*E(b,27.3+i*.23,26.9+i*.23);
   state['bell'+i]=localBass(b,i);
   state['valve'+i]=0;
   for(let j=i;j<bolts.length;j+=3){
     const [a,g]=bolts[j];if(a>b)break;
     if(b<a+.22)state['valve'+i]=g*.01*E(b,a,a+.036)*E(b,a+.22,a+.036);
   }
 }
 return state;
}
export function keys(t,bank,state={}){
 const [,,prepare,ready,fold,levers]=bank;
 let recoil=0;
 for(const [a,g] of cues.heavy){
  if(a>t)break;
  if(t<a+.27)recoil=Math.max(recoil,g*.01*E(t,a,a+.06)*E(t,a+.27,a+.06));
 }
 state.recoil=recoil;
 for(let i=0;i<9;i++){
   const k=levers[i];
   let push=0;
   for(const [a,b] of command[k]){
    // Subsequent re-strikes travel to the next façade while this staircase returns.
    if(bank===banks[3]&&a>42.7653)break;
    if(t<a-.068)break;
    if(t<=b+.151)push=Math.max(push,E(t,a-.068,a)*E(t,b+.151,b));
   }
   state['key'+i]=push;
   const shift=i*.047;
   state['unfold'+i]=(10*E(t,prepare+shift,ready)+14*E(t,fold+shift,fold+1.36+shift))/24;
 }
 return state;
}
const state={};
export function place({rig,u,t,d,low}){
 if(d<112||d>527)return;
 function draw(name,z,side,q,r=1){
   if(z<-39||z>119)return;
   rig.place(0,0,z,r,0,side,E(z,119,98));
   rig.draw(u,name+(low||z>53?'Low':''),q,11);
 }
 if(d<302){
  if(d<238)draw('drum',231-d,1,quarter(t,0,state));
  for(const [z,lag] of plates)for(const side of [-1,1])
    draw('plate',z-d,side,quarter(t,lag+(side<0?.06:0),state));
  draw('passerelle',250-d,1,quarter(t,0,state));
  if(d<273)draw('crown',241-d,1,quarter(t,0,state));
  draw('crown',254-d,-1,quarter(t,.324,state),1.42);
 }
 for(const bank of banks){
   const z=bank[0]-d;
   if(z>=-20&&z<111)draw('rotundaKeys',z,bank[1],keys(t,bank,state));
 }
}
