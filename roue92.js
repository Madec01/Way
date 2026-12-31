// Act IV: every balcony, stair and shutter keeps its root through the repair.
// Longitudinal placements are developed from the master, independently of fps.
import {ease} from './cosmos-motion.js';
import {poseRig} from './rig.js';
import {frameGrip} from './drape90.js';
import {galleryPose} from './loges90.js';

const q=Math.PI/2;
const mix=(a,b,u)=>a+(b-a)*u;
const held=(t,a,b,c,d)=>ease(t,a,b)*ease(t,d,c);
const recoil=(t,at)=>.06*held(t,at-.14,at-.05,at-.05,at);

export function trapdoor(t){
 const p={fall:ease(t,103.864,105.69895)};
 for(let k=0;k<5;k++)p['fold'+k]=ease(t,103.864+k*.07,105.21745+k*.07);
 return p;
}

export function portico(t,index,keys,s){
 const p={turn:ease(t,104.776+index*.17,106.6178+index*.17),
   spool:ease(t,108.452,110.2912),lift:ease(t,108.452,109.81171),
   stair:ease(t,107.532+index*.06,108.89286+index*.06),
   sway:.5+.45*Math.sin((t-104.776-index*.12)*4)*held(t,104.776,105.21745,108.452,110.2912)};
 for(let k=0;k<12;k++)p['note'+k]=keys[(k+index*5)%23];
 return p;
}

// The 121.664 rise ends a short suspension. The bass and drums still sound.
// Heavy wedges return after the intermeshed paving and before the roof.
export function drum(t,n){
 const suspended=held(t,116.72116,118.07737,121.664,122.66963);
 const part=n*.24;
 const phase=n===0?ease(t,110.2912,116.72116):
   n===1?ease(t,110.72856,118.07737):ease(t,115.32082,118.558);
 const settle=ease(t,121.664+part,123.58848+part);
 const u=phase*(1-settle);
 const p={quarter:n===0?u:0,half:n===1?u:0,eighth:n===2?u:0,
   lift:held(t,110.2912,114.40196,121.664,123.58848),
   sway:.5+.45*Math.sin(3*t+n)*(1-suspended)*held(t,110.2912,111.21006,122.66963,124.99083)};
 const close=[123.15313,124.07198,123.58848,122.23227];
 for(let k=0;k<4;k++){
   const a=close[k]+part;
   p['spread'+k]=ease(t,109.37235+.4*k+part,111.64741+.5*k+part)*(1-ease(t,121.664+part,a)+recoil(t,a));
   p['tilt'+k]=held(t,110.72856+.44*k,114.884,121.31542,a-.25)*(.64+.32*((n+k)%2));
 }
 // A single reserved key is reoriented by the hand during the suspension.
 if(n===0){
   p.spread1*=.49;
   p.tilt1*=1-.94*ease(t,119.478,120.83393);
 }
 for(let k=0;k<6;k++){
   const a=122.23227+part+.118*k;
   p['zip'+k]=held(t,110.72856+.44*k,114.884,121.664+part+.067*k,a)+recoil(t,a);
 }
 return p;
}

export function wheelStation(t,n,D){
 // Opposing drums ride the same carriage, never mix local depth with world metres.
 const a=D(110.2912)+9.3,b=D(119.91307)+11.9,c=D(124.99083)-.15;
 return mix(mix(a,b,ease(t,109.37235,118.07737)),c,ease(t,121.664,124.50733))+6.35*n;
}

const M=new Float32Array(48*12);
export function padAt(model,pose,ctrl,point){
 const j=model.rigs.findIndex(r=>r.channel===ctrl);
 if(j===-1)throw Error(ctrl);
 poseRig(model.rigs,pose,M);
 const origin=model.rigs[j].frames[0],local=point.map((v,i)=>v-origin[4*i+3]);
 const f=k=>M[k]*local[0]+M[k+1]*local[1]+M[k+2]*local[2]+M[k+3];
 return [f(j*12),f(j*12+4),f(j*12+8)];
}

export function roue({rig,u,t,d,low,s,hand,keys,distance:D,gallery,drape,meshes,soleilRig}){
 if(t<91||t>139)return;
 const lod=low?'Low':'';
 const models=meshes.find(m=>m.bascule);
 function draw(name,p,z,a=0){
   rig.place(0,0,z,1,0,1,a);
   rig.draw(u,name+(low||z>12?'Low':''),p,1);
 }
 const from=D(103.864)+13.35;
 const trap=from-d;
 if(trap<34&&trap> -4){
   const pose=trapdoor(t);
   draw('bascule',pose,trap);
   const size=.71*held(t,101.54204,103.17,105.69895,106.6178);
   if(size>0){
     const [x,y,z]=padAt(models.bascule,pose,'fold0',[-.57,-3.561,2.34]);
     for(const side of [0,2])hand('grip',-1+held(t,102.4629,103.864,105.21745,106.13631),0,side,-x,side?-y:y,trap-z,size);
   }
 }
 // The outer cabinet rotates behind a separate climbing keyboard.
 for(let i=0;i<4;i++){
   const z=from+6.6+i*3.86-d;
   if(z>34||z< -4)continue;
   const state=portico(t,i,keys,s);
   draw('portant',state,z,i*q);
   draw('portant',state,z,(i+2)*q);
 }
 for(let n=0;n<3;n++){
   const z=wheelStation(t,n,D)-d;
   if(z>36||z< -5)continue;
   const pose=drum(t,n);
   draw('tambour',pose,z);
   const size=.87*held(t,117.15852,118.99422,121.31542,122.66963);
   if(n===0&&size>0){
     const [x,y,dz]=padAt(models.tambour,pose,'tilt1',[3.69,0,2.21]);
     hand('grip',-1+held(t,118.558,119.478,120.83393,121.75278),2,2,-x,-y,z-dz,1.07*size);
   }
 }
 // Foyer recovered in the original velvet and ivory. At the hinge the
 // next room is standing on a wall and the stair run unwinds last.
 const gate=D(129.016)+8.01-d;
 if(gate<33&&gate> -5){
   const open=.32*ease(t,129.016,129.936)+.68*ease(t,129.936,130.98945);
   const [x,y,dz]=frameGrip(open);
   for(let side=0;side<4;side++){
     drape.place(0,0,gate,1,0,1,side*q);
     if(side%2===0)hand('grip',-1+held(t,127.74739,129.016,130.98945,131.85815),0,side,x,y,gate-dz,.71);
   }
   drape.draw(u,'frame'+lod,{open},5);
   for(const side of [-1,1]){
     soleilRig.place(side*(.018+2.6*open),0,gate-.28,1,0,side,0);
     soleilRig.draw(u,(side<0?'leftSun':'rightSun')+lod,{flight:0},1);
   }
 }
 const roll=ease(t,129.936,132.33965);
 const ring=D(131.654)+1.55-d;
 if(ring<33&&ring> -3){
   draw('arc',{roll},ring,q);
   const [x,y,z]=padAt(models.arc,{roll},'roll',[3.61,0,.345]);
   for(const side of [1,3])hand('grip',-1+held(t,129.016,129.936,132.33965,133.2585),1,side,x,y,ring-z,.66);
 }
 for(let j=0;j<2;j++){
   const z=(j===0?D(129.016)+2.96:D(135)-4.2)-d;
   if(z>34||z< -5)continue;
   for(let side=0;side<4;side++){
     const name=j&&side===2?'stairs':['box','roof','box','floor'][side];
     const residual=name==='stairs'?.17*held(t,131.85815,132.33965,132.33965,134.494):0;
     const a=side*q+(j?q*(1-roll+residual):0);
     gallery.place(3.85*Math.cos(a),3.85*Math.sin(a),z,1,0,1,a);
     gallery.draw(u,name+(low||z>12?'Low':''),galleryPose(name,0,0,keys,s.wave0,s.echo,s.air,t),1);
   }
 }
}
