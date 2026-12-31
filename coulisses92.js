import {distance as D,clavier,accents,windowAt as W} from './theatre90.js';
import {galleryPose,cornice} from './loges90.js';
import {ease as E} from './cosmos-motion.js';

const Q=Math.PI/2, hinge=D(103.864)+6;
const bays=[];
for(const [start,end] of [[0,D(56.076)+12],[D(78),hinge-4]]){
 for(let z=end-4;z>=start-4;z-=8)bays.push(z);
}
bays.push(hinge);
export function galleryRun({gallery,low,t,d,bass,hit,air,eye,manual,keys,u,hand}){
 const release=E(t,56.076,57.82);
 for(const station of bays){
  const z=station-d;
  if(z< -6||z>Math.min(low?21:30,eye.z+6))continue;
  const local=station-D(56.076), tear=local<15&&local> -15;
  if(tear&&release===1)continue;
  const balcony=station>D(28.9342)&&station<D(44);
  const stair=station>D(85);
  const hatch=station>D(3)&&station<D(24);
  const hush=W(t,90.764,91.8,96.9585,97.86);
  const snap=E(t,43.64432,44.08);
  clavier(keys,t-Math.max(0,z-5)*.021);
  for(let side=0;side<4;side++){
   const wall=!(side%2);
   if(hatch&&side===3||station>D(20)&&station<D(24)&&side===1||station>D(77)&&station<D(85)&&wall)continue;
   if(balcony&&station<D(39)&&(side===0||side===1))continue;
   const name=stair?'stairs':side===3?'floor':side===1?'roof':
    balcony&&side===2?'stairs':station>D(31)?'keys':'box';
   const free=stair&&station!==hinge?E(t,accents[4+(side+Math.round((hinge-station)/8))%7],104.4):0;
   const shift=station===hinge?E(t,103.864,105.6):balcony?(1-snap)*E(t,40.88977+(side===2?.919:0),42.65):0;
   const fan=stair?.68:balcony?W(t,42.72346+side*.09,43.31+side*.07,43.64,43.98):0;
   const a=side*Q+(stair&&station!==hinge?(hinge-station)*.026+free*.55:0);
   const radius=3.85+.085*bass*(1-hush)+(tear?release*(wall?11:15)-.45*W(t,54,56,56.076,56.5):0)+free*4;
   if(station===hinge&&wall&&t>90.764&&t<107){
     const [x,y,dz]=cornice(shift,fan);
     const load=W(t,90.764,96.9585,106,107);
     hand('grip',-1+load,0,side,radius+x,y,z-dz,.86*load);
   }
   const state=galleryPose(name,shift,fan,manual[side>>1],bass*(1-hush),hit*(1-hush),air,t);
   gallery.place(Math.cos(a)*radius,Math.sin(a)*radius,z,1,tear?release*(side===1?1.49:-.84):0,1,a);
   gallery.draw(u,name+(z<10&&!low?'':'Low'),state,1);
  }
  if(hatch||balcony){
    for(let i=0;i<3;i++){
     if(hatch)gallery.place((i-1)*3.9,i===1?-11.6:-7.7,z,1,0,1,(i+1)*Q);
     else gallery.place(7.7,(i-1)*3.86,z+(i===1?-4:0),1,i===1?0:Q,1,i===1?0:i===0?-Q:Q);
     gallery.draw(u,['boxLow','keysLow','boxLow'][i],galleryPose('keys',0,0,manual[0],bass,hit,air,t),1);
    }
  }
 }
}

// Irregular rail. The foreground is sparser where the bridge has to be read.
export const jambs=[];
for(const [a,b,step] of [[.5,53,.81],[56.9,77,.69],[85,91,.93],[97,103,.8]]){
 let i=0;
 for(let at=a;at<b;at+=step*[1,.83,1.21,.95,1.14][i++%5])
   jambs.push([D(at)+2.4,[0,2,1,0,3,2,0][i%7],i%4]);
}
export function wings({t,d,u,low,hand,drape,keys,rig,bass,hit,lod,eye}){
 const keyed={tilt:bass};
 for(let i=0;i<10;i++)keyed['key'+i]=Math.max(keys[i],keys[12+i]);
 let count=0;
 for(const [station,side,index] of jambs){
   const z=station-d;
   if(z<.1||z>(low?8:13))continue;
   const a=Q*side,off=(index-1.5)*.95;
   const x=(t>55&&t<78?1.08:.18)+.24*index;
   rig.place(x*Math.cos(a)-off*Math.sin(a),x*Math.sin(a)+off*Math.cos(a),z,.9,0,1,a);
   count++;
 }
 if(count)rig.draw(u,'lace'+lod,keyed,1);
 if(t<23){
   const open=.84*E(t,1.3,3.8)+.16*E(t,6.6,9.3);
   for(const at of [5.2,7.85,10.44,13,16,19,21.5]){
     const z=D(at)-d;
     if(z< -4||z>19)continue;
     for(const side of [-1,1])rig.place(0,0,z,1,0,side,0);
     rig.draw(u,'hatch'+lod,{open},1);
   }
   for(const at of [4.39,10]){
     const z=D(at)+9.4-d;
     if(z< -2||z>26)continue;
     for(const side of [0,2]){
       drape.place(0,-5.25,z,.58,0,1,Q*side);
       hand('grip',-1+E(t,1.3,2.9)+E(t,3.3,4.11),0,side,.58*(1.52+2.6*E(t,3,5.1)),-5.25*(1-side),z-.52*.58,.73);
     }
     drape.draw(u,'frameLow',{open:E(t,3,5.1)},5);
   }
   for(const dz of [0,1.15,2.3]){
     const z=D(14.95928)+4.8+dz-d;
     if(z< -1||z>19)continue;
     rig.place(0,0,z,1,0,1,0);rig.place(0,0,z,1,0,1,2*Q);
     rig.draw(u,'lid'+lod,{breath:W(t,13.2,14.95928,15.1,16.9),fan:E(t,15,16.5)},1);
   }
 }
 if(t>26&&t<44){
   const z=D(34.1)+8-d;
   if(z> -3&&z<32)hand('key',Math.sin((t-34.1)*3.42)*.55,2,1,2.94,-5.7*(1-E(t,30.5,34)),z,1.3);
 }
 if(t>87&&t<97.86262){
   const f=W(t,87,90.764,96.9585,97.86262);
   const yaw=E(t,90.764,96.9585);
   for(const side of [0,2])hand('grip',-1+yaw,1,side+.35*(yaw-.5),3.12,.2,D(94)+8.7-d,1.05*f);
 }
 if(t>70&&t<88){
   let n=0;
   for(let i=0;i<7;i++){
     const z=D(78)+3*i-d;
     if(z< -1||z>eye.z+4)continue;
     for(const side of [-1,1])rig.place(0,0,z,1,.21*Math.sin(i),side,0);
     n++;
   }
   if(n)rig.draw(u,'forestLow',keyed,1);
   hand('grip',-1+E(t,78,82)+E(t,82,84),1,1,2.67,0,D(82)+7.4-d,1.55);
 }
}
