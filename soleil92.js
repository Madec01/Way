// Couronne et clavier processionnel. The timetables are master seconds. A single
// rigid body follows each half from fitted crown to keystone on the lower deck.
import {ease,clamp} from './cosmos-motion.js';

const mix=(a,b,u)=>a+(b-a)*u;
const ramp=(t,a,b)=>clamp((t-a)/(b-a));
const stones=[22.7635,24.14379,23.22493];
export const stonePhase=(t,i)=>{
  const end=stones[i];
  return (t<21.72829 ? 10*ramp(t,20.9258,21.72829):
    t<end ? 10+12*ramp(t,21.72829,end):22+2*ramp(t,end,end+.19))/24;
};
export function solarPose(t,side,distance){
  const at=side<0?58.602:58.82946;
  const end=side<0?61.3573:61.81874;
  const depart=distance(56.076)+9.86,cruise=distance(59.5196)+14.24,dock=distance(65.49415);
  const station=t<59.5196?mix(depart,cruise,ease(t,55.78,59.5196)):mix(cruise,dock,ease(t,59.5196,62.16581));
  const a=t<at ? 0 : t<end?22*ramp(t,at,end):22+2*ramp(t,end,end+.25);
  return {station,flight:a/24};
}
const cues=[61.3573,61.81874,62.16581,62.73959,63.19701,63.65644,64.00352,64.57931,65.03472,65.49415,65.83922,66.413,66.87242,67.33185,67.67692,68.25271];
export function tilePhase(t,j,i,side){
  const offset=i*.042+(side<0?0:.056);
  const stop=cues[j]+offset;
  const move=65.49415+j*.36+offset,vault=69.17357+j*.33+offset;
  const start=(side<0?58.602:58.82946)+.34*j+i*.052;
  if(t<stop)return 17/24*ramp(t,start,stop);
  if(t<move)return (17+2*ramp(t,stop,stop+.17))/24;
  if(t<vault)return (19+3*ease(t,move,move+1.07))/24;
  return (22+2*ease(t,vault,vault+1.32))/24;
}
export function soleil({rig,u,t,d,low,hand,keys,distance}){
  if(t<15||t>84||t>33&&t<44)return;
  function place(name,z,side,pose){
    if(z< -6||z>38)return;
    const wave=name==='manual'?ease(pose.tile0,0,.17)*ease(pose.tile0,.46,.32):0;
    rig.place(0,name==='voussure'?-.58:side===1?wave*1.07:0,z,1,0,side,0);
    rig.draw(u,name+(low||z>17?'Low':''),pose,1);
  }
  if(t<33){
    const z=mix(distance(21.72829)+8.4,distance(24.14379)+7.63,ease(t,20.46838,24.85))-d;
    const phase=stonePhase(t,1);
    place('voussure',z,1,{stone0:stonePhase(t,0),stone1:phase,stone2:stonePhase(t,2)});
    if(t>=22.12&&t<=25.56){
      const size=.67*ease(t,22.12,23.08)*ease(t,25.56,24.74);
      const frame=24*phase;
      const clearance=.6*(1-ramp(frame,20,22))+.058*(ramp(frame,22,23)-ramp(frame,23,24));
      hand('grip',Math.min(0,(frame-20)/4)+ease(t,24.36,25.24),1,1,2.77+clearance,0,z-.66,size);
    }
    return;
  }
  for(const side of [-1,1]){
    const {station,flight}=solarPose(t,side,distance);
    place(side<0?'leftSun':'rightSun',station-d,side,{flight});
    place('flight',distance(56.076)+6.5-d,side,{peel:(2*ease(t,54.8,56.076)+22*ease(t,56.076,58.6))/24});
  }
  const station=distance(65.49415);
  for(let j=0;j<cues.length;j++){
    const z=mix(distance(58.602)+9.5,station+2.15,ease(t,58.602,61.3573))+j*3-d;
    if(z< -5||z>32)continue;
    for(const side of [-1,1]){
      const pose={};
      for(let i=0;i<6;i++){
        pose['tile'+i]=tilePhase(t,j,i,side);
        pose['key'+i]=keys[(i+(j%2)*6+(side<0?11:0))%23];
      }
      place('manual',z,side,pose);
    }
  }
}
