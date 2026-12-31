// A twisted gallery from the wall through the ceiling to the floor, then a bank of reverse-face ivory keys.
// Each side of a row stays at one station from the gallery to the iris.
import {ease,clamp} from './cosmos-motion.js';
import {eyeScore} from './iris89-score.js';
const ranks=[...new Set(eyeScore.petals.map(r=>r[2]))].sort((a,b)=>a-b);
const order=[0,3,1,2],chord=[57,60,64,67,48,76,74,57].map(x=>ranks.indexOf(x));
const row={},state={},keyName=Array.from({length:8},(_,i)=>'key'+i),rollName=Array.from({length:8},(_,i)=>'roll'+i);
const quadrant=Math.PI/2;
const pipeName=['pipe0','pipe1','pipe2','pipe3'];
const start=147.968;
export function theatreState(t,side,rank,s,keys,out={}){
 const elapsed=t-start;
 const u=Math.min(rank,2)*.023;
 const unfold=clamp((elapsed-u-order[side]*.117)/.514);
 // The long final hold also tightens the last belt. It springs free on release.
 const sustain=ease(t,164.07,164.282)*ease(t,165.44,165.1192);
 out.pressure=unfold*Math.max(sustain,s.squeeze);
 out.unfold=unfold;
 for(let i=0;i<8;i++){
   const k=chord[(i+2*side)%8];
   out[keyName[i]]=Math.max(k<0?0:keys[k],sustain*.61);
   const delay=order[side]*.387+i*.116+.12*Math.min(rank,4);
   out[rollName[i]]=ease(t,149.8+delay,150.73+delay);
 }
 return out;
}
export function ruban({rig,u,t,d,low,s,keys,distance}){
 if(t<123)return;
 const from=distance(135),last=distance(start);
 const n=Math.max(9,Math.ceil((last-from)/2.08));
 if(d<last+3){
   // The lower corridor runs behind openings in the two opposing helices.
   let count=0;
   for(let i=0;i<n;i++){
     // The traveller crosses closer ties as the rail turns into the floor.
     const r=i/n,z=from+(last-from)*r*(1.22-.22*r)-d;
     if(z< -2||z>32)continue;
     row.twist=ease(i,0,n-1);
     // The contraction front runs outward from the eye, instead of a
     // uniform deformation across the room. Keep one breath suspended.
     const wave=clamp(z/20);
     const kick=wave*s.squeeze+(1-wave)*s.echo;
     row.pressure=clamp(.17*s.wave0+(.23+.56*r)*kick+.22*ease(t,146,147.45));
     for(let k=0;k<4;k++)row[pipeName[k]]=keys[(i+k)%23];
     for(let side=0;side<4;side++){
       if(side===1&&i%3===0||side===3&&i%4===0||side===0&&i>6&&i<10)continue;
       rig.place(0,0,z,1,0,1,side*quadrant);
     }
     rig.draw(u,low||z>11?'warpLow':'warp',row,1);
   }
   for(let i=0;i<10;i++){
     const z=from+(last-from)*i/10-d;
     if(z< -4||z>29)continue;
     rig.place(-1.6,-10,z,.8,0,1,Math.PI);
     count++;
   }
   if(count)rig.draw(u,'underLow',{fold:s.wave0},1);
 }
 const first=last+4.2;
 const stride=4.25;
 const repeat=distance(148.884)+7.4+stride*.5;
 const end=distance(166.2535)+12;
 for(let i=0;i===0||repeat+(i-1)*stride<=end;i++){
   const z=(i===0?first:repeat+(i-1)*stride)-d;
   if(z< -3)continue;
   if(z>25)break;
   const lod=low||z>11?'Low':'';
   // The front row straddles the reveal. Each quadrant has a separate catch.
   // Farther pulleys alone make a dark muscular pocket around the pupil.
   const shift=i%2?.091:0;
   const independent=t>=start&&t<148.884;
   if(i%2===0||i===1){
     for(let side=0;side<4;side++){
       rig.place(0,0,z,1,0,1,side*quadrant+shift);
       rig.draw(u,'tribune'+lod,theatreState(t,side,i,s,keys,state),1);
     }
   }
   for(let side=0;side<4;side++){
     rig.place(0,0,z,1,0,1,side*quadrant+shift);
     if(independent||side===3)rig.draw(u,'ciliary'+lod,theatreState(t,side,i,s,keys,state),1);
   }
 }
}
