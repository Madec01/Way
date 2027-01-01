import * as T from './three.js';
import {route} from './flight119.js';
import {unpackVault} from './vault123.js';
import {createScore} from './score100.js';
import {readFileSync as read} from 'fs';
const score=createScore(JSON.parse(read('tracks/myboy/sync.json')));
import assert from 'node:assert/strict';
import test from 'node:test';
for(const lite of [true,false])test('My Boy • vault camera clearance and instance budget · '+(lite?'lite':'full'),()=>{
 const scene=new T.Scene(),camera=new T.PerspectiveCamera();
 const update=unpackVault(scene,Uint8Array.from(read('tracks/myboy/vault123'+(lite?'-lite':'')+'.bin')).buffer,lite);
 const m=new T.Matrix4(),v=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),tri=new T.Triangle(a,b,c),sph=new T.Sphere();
 for(const o of scene.children)o.geometry.computeBoundingSphere();
 let min=1e9,max=0,worst,pri=0;
 for(const motion of [0,1])for(let f=0;f<187*20;f++){
   const t=f/20;
   camera.position.set(...route(t)); update(t,score(t),camera,motion,1);
   let count=0;
   for(const o of scene.children){
     const idx=o.geometry.index.array,pos=o.geometry.attributes.position;
     assert.ok(o.count<=o.instanceMatrix.count);
     count+=idx.length*o.count/3;
     for(let i=0;i<o.count;i++){
       o.getMatrixAt(i,m);
       if(sph.copy(o.geometry.boundingSphere).applyMatrix4(m).distanceToPoint(camera.position)>1.2)continue;
       for(let j=0;j<idx.length;j+=3){
         a.fromBufferAttribute(pos,idx[j]).applyMatrix4(m);
         b.fromBufferAttribute(pos,idx[j+1]).applyMatrix4(m);
         c.fromBufferAttribute(pos,idx[j+2]).applyMatrix4(m);
         tri.closestPointToPoint(camera.position,v);
         const d=v.distanceTo(camera.position);
         if(d<min){min=d;worst=[t,o.name,i,motion];}
       }
     }
   }
   if(count>max){max=count;pri=t;}
 }
 console.log(lite,{min,max,worst,pri});
 assert.ok(min>.65,JSON.stringify(worst));
 assert.ok(max<=(lite?11000:40000));
 assert.equal(scene.children.length,5);
 function pose(t){
   camera.position.set(...route(t)); update(t,score(t),camera,1,1);
   return scene.children.flatMap(o=>Array.from(o.instanceMatrix.array.subarray(0,o.count*16)));
 }
 for(const t of [32.71,36,75.85,112,132,162.14]){
    const first=pose(t);
    assert.ok(first.length>0&&first.every(Number.isFinite));
    assert.notDeepEqual(first,pose(t+.3));
    pose(t+10);
    assert.deepEqual(first,pose(t));
 }
});
