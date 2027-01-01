import assert from 'node:assert/strict';
import test from 'node:test';
import {vents} from './crests123.js';
import {readMantle,zones,spread} from './mantle123.js';
import {route,band,smooth} from './flight119.js';
import * as T from './three.js';
import {readFileSync as read} from 'node:fs';
import {createScore} from './score100.js';
const score=createScore(JSON.parse(read('tracks/myboy/sync.json')));
const p=new T.Vector3(),v=new T.Vector3(),q=new T.Vector3(),tri=new T.Triangle();
for(const lod of ['','-lite'])test('Chambres • distance aux triangles à 10 Hz '+lod,()=>{
 for(const [k,{g,at}] of readMantle(Uint8Array.from(read('tracks/myboy/mantle123'+lod+'.bin')).buffer).entries()){
 const a=g.attributes.position,b=g.attributes.openPose,idx=g.index.array,vs=Array.from({length:a.count},()=>new T.Vector3());
 let min=1000,tm;
 for(let frame=0;frame<2025;frame++){
 const t=frame*.1,f=band(...zones[k],t);
 if(f===0)continue;
 const s=score(t);p.set(...route(t));
 const u=spread(k,t,s,at,f);
 for(let i=0;i<vs.length;i++)vs[i].fromBufferAttribute(a,i).lerp(v.fromBufferAttribute(b,i),u);
 for(let i=0;i<idx.length;i+=3){
 tri.set(vs[idx[i]],vs[idx[i+1]],vs[idx[i+2]]);
 const d=tri.closestPointToPoint(p,q).distanceTo(p);if(d<min){min=d;tm=t}
 }
 }
 assert.ok(min>2,JSON.stringify({lod,k,min,tm}))
 }});
test('Crêtes • le premier foyer est visible avant le choc et la vague se propage en profondeur',()=>{
 for(const a of [390/844,16/9])for(const t of [183.5,...vents.map(v=>v[0])]){
  const c=new T.PerspectiveCamera(61+Math.max(0,1-a)*31,a,.08,230);
  const [x,y,z,h]=route(t);
  c.position.set(x,y,z);c.rotation.y=-h*Math.PI/180;c.updateMatrixWorld(true);
  const [,vx,vy,vz]=vents.find(v=>v[0]===t)||vents[0];
  const pt=new T.Vector3(vx,vy,vz).project(c);
  assert.ok(Math.max(Math.abs(pt.x),Math.abs(pt.y))<1&&pt.z<1,JSON.stringify({t,a,pt}));
 }
});
