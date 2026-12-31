import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {poseRig} from './rig.js';
import {wheelStation,drum,portico,trapdoor,padAt,roue} from './roue92.js';
import {distance as D} from './theatre90.js';

const root='./tracks/attraction2/roue92.';
const m=JSON.parse(readFileSync(root+'json'));
const bytes=readFileSync(root+'bin');

test("Tribunes • demi-tour inverse, suspension, reprise et verrouillage en cascade",()=>{
 const a=drum(119,0),b=drum(119,1),c=drum(119,2);
 assert.equal(a.quarter,1);
 assert.equal(b.half,1);
 assert.equal(c.eighth,1);
 assert.deepEqual(b,drum(121,1));
 assert.deepEqual(c,drum(121,2));
 assert.deepEqual(Object.keys(a).filter(k=>a[k]!==drum(121,0)[k]),['tilt1']);
 assert.ok(D(121.664)>D(119));
 for(let n=0;n<3;n++){
   const p=drum(122.49+n*.24,n);
   assert.equal(p.zip0,0);
   assert.ok(p.zip5>p.zip4);
   const v=drum(123.6+n*.24,n);
   assert.equal(v.spread0+v.spread2+v.spread3,0);
   assert.ok(v.spread1>0);
   assert.deepEqual(drum(125,n),drum(108,n));
 }
});

test("Roue • volumes balayés, deux niveaux de détail et le même passage libre",()=>{
 const bounds={};
 function check(name,pose){
   const a=poseRig(m[name].rigs,pose);
   const b=bounds[name]??=[Infinity,Infinity,-Infinity];
   for(const lod of ['','Low']){
     const model=m[name+lod];
     for(let i=0;i<model.count;i++){
       const off=model.start+i*12,n=bytes[off+10]*12;
       const x=bytes.readInt16LE(off)*.001,y=bytes.readInt16LE(off+2)*.001,z=bytes.readInt16LE(off+4)*.001;
       const X=a[n]*x+a[n+1]*y+a[n+2]*z+a[n+3];
       const Y=a[n+4]*x+a[n+5]*y+a[n+6]*z+a[n+7];
       const Z=a[n+8]*x+a[n+9]*y+a[n+10]*z+a[n+11];
       b[0]=Math.min(b[0],X*X+Y*Y);b[1]=Math.min(b[1],Z);b[2]=Math.max(b[2],Z);
     }
   }
 }
 for(let i=0;i<=200;i++){
   const t=i/10+110;
   for(let j=0;j<3;j++)check('tambour',drum(t,j));
   if(i<=34)check('bascule',trapdoor(103+i/10));
   if(i<=74)check('portant',portico(103+i/10,0,new Array(23).fill(i%2)));
   if(i<=24)check('arc',{roll:i/24});
 }
 for(const [name,[sq,zmin,zmax]] of Object.entries(bounds)){
   assert.ok(sq>2.8**2&&zmin> -6&&zmax<6,JSON.stringify({name,sq,zmin,zmax}));
 }
});

test('Prise de la clé • contact projeté sur 320 et 568 px, sans déplacement de caméra',()=>{
 function contact(t,w){
   const [x,y,z]=padAt(m.tambour,drum(t,0),'tilt1',[3.69,0,2.21]);
   const depth=wheelStation(t,0,D)-D(t)-z;
   assert.ok(Math.abs(y)<.001);
   return w*.5*(1+1.55*x/depth);
 }
 for(const width of [320,568]){
   const start=contact(119.478,width),end=contact(120.83393,width);
   assert.ok(start-end>width*.13&&end>width*.08);
 }
});

test('Rouage • restitution des poses après un saut et simulation à 30, 60 ou 120 Hz',()=>{
 function seek(t,low){
   const out=[];
   const capture=(...args)=>out.push(args);
   const rig={draw:capture,place:capture};
   roue({rig,t,d:D(t),low,hand:capture,keys:new Float32Array(23),s:{air:0,wave0:0,echo:0},distance:D,
     drape:rig,gallery:rig,soleilRig:rig,meshes:[m]});
   return out;
 }
 for(const low of [false,true])for(const t of [104,108,119.5,120.5,122,128,130,132,134]){
   const first=seek(t,low);
   assert.ok(first.length>0);
   for(const fps of [30,60,120]){
     seek(t+1/fps,low);
     seek(t-7,low);
     assert.deepEqual(seek(t,low),first);
   }
 }
});
