import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import * as T from './three.js';
import {bodyFrame,chainPoint,myth} from './myth119.js';
import {route,band} from './flight119.js';
import {phoenixRig,unpackPhoenix} from './phoenix119.js';
import {unpackStrata} from './strata119.js';
import {createScore} from './score100.js';
import chunks from './basin119.js';
const score=createScore(JSON.parse(read('tracks/myboy/sync.json')));
const data=key=>Uint8Array.from(read('tracks/myboy/'+key+'.bin')).buffer;
const basin=data('basin119');
function geo(key){
 const [offset,num]=chunks[key];
 const g=new T.BufferGeometry();
 return g.setAttribute('position',new T.BufferAttribute(new Float32Array(basin,offset,3*num),3));
}
test('My Boy · world-space spine, full overhead sweep and mirrored chain release',()=>{
 const wings=new T.Group();
 for(const aspect of [390/844,844/390]){
   const height=t=>{
     bodyFrame(wings,t,aspect,1);
     return wings.position.y-route(t)[1];
   };
   assert.ok(height(151.35)<0);
   assert.ok(height(167.85)>2);
   assert.ok(height(174.65)<0);
   const p=wings.position.clone();
   height(194.4);height(174.65);
   assert.deepEqual(wings.position,p);
 }
 const a=new T.Vector3(-3,0,0),b=new T.Vector3(-14,0,0);
 const halves=t=>chainPoint(a,b,t,.49).distanceTo(chainPoint(a,b,t,.51));
 assert.ok(halves(162.14)<.25);
 assert.ok(halves(162.36)>5);
 assert.ok(chainPoint(a,b,162.46,0).equals(a));
 assert.ok(chainPoint(a,b,162.46,1).equals(b));
});
for(const lite of [true,false])test('My Boy · connected maillons, camera and seek '+(lite?'lite':'HD'),()=>{
 const lod=lite?'-lite':'',scene=new T.Scene(),camera=new T.PerspectiveCamera();
 const bird=phoenixRig(unpackPhoenix(data('phoenix123'+lod)));
 const rocks=unpackStrata(data('strata119'+lod));
 const batches=[];
 const land={geo,batch(g,m,n){
   const b=new T.InstancedMesh(g,m,n);
   batches.push(b);scene.add(b);
   return b;
 }};
 const display=myth(scene,camera,land,bird,rocks,lite);
 const links=batches[0],matrix=new T.Matrix4(),p=new T.Vector3();
 assert.equal(links.geometry.index.count,lite?384:1536);
 assert.equal(bird.wings.parent,scene);
 function frame(t){
   camera.position.fromArray(route(t));
   display(t,score(t),1,1,1.8);
   assert.ok(links.count<=links.instanceMatrix.count);
 }
 let clearance=Infinity;
 for(const [a,b] of [[60,110],[133,163.7]])for(let it=a*10;it<=b*10;it++){
   frame(it/10);
   assert.ok(links.count>0);
   for(let i=0;i<links.count;i++){
     links.getMatrixAt(i,matrix);p.setFromMatrixPosition(matrix);
     clearance=Math.min(clearance,p.distanceTo(camera.position));
   }
 }
 assert.ok(clearance>.65,'nearest link centre '+clearance);
 frame(162.14);
 const before=links.instanceMatrix.array.slice(0,16*links.count);
 frame(164);assert.equal(links.count,0);
 frame(162.14);
 assert.deepEqual(before,links.instanceMatrix.array.slice(0,16*links.count));
 frame(180.9);
 assert.equal(batches[2].count,lite?61:97);
 frame(202.56);
 assert.equal(bird.shadow.material.opacity,0);
 assert.ok(bird.young.material.opacity>.8);
 bird.dispose();rocks.dispose();
});

// Project the moving rig, not its rest bounds. These windows catch the
// greatest risk of a wrist covering the line of sight during a stroke.
test('My Boy · player wings leave the central sight line free at takeoff and dive',()=>{
 const bird=phoenixRig(unpackPhoenix(data('phoenix123-lite')));
 const cam=new T.PerspectiveCamera(61,1,.08,230),p=new T.Vector3(),skin=bird.wings.children[0];
 for(const aspect of [.46,1.77])for(const motion of [0,1]){
   let nearest=Infinity,centre=Infinity;
   for(const t of [151.35,152.1,156.63,161.9,162,162.14,164.5,165,166.2,167.1,168,169.5,170.6,171,172.97,174.65,176.1,178,180.9,183.75,194.4,198.03]){
     const s=score(t);
     bird.update(t,s,!motion);
     bodyFrame(bird.wings,t,aspect,motion);
     bird.wings.updateMatrixWorld(true);
     const [x,y,z,heading,tilt]=route(t);
     cam.position.set(x,y,z);
     cam.rotation.set(tilt*motion*Math.PI/180,-heading*Math.PI/180,0,'YXZ');
     cam.fov=61+Math.max(0,1-aspect)*31+motion*(s.pressure*4+5*band(161,164,166,170,t));
     cam.aspect=aspect;
     cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
     for(let i=0;i<skin.geometry.attributes.position.count;i++){
       skin.getVertexPosition(i,p).applyMatrix4(skin.matrixWorld);
       nearest=Math.min(nearest,p.distanceTo(cam.position));
       p.project(cam);
       if(Math.abs(p.y)<.8&&p.z<1)centre=Math.min(centre,Math.abs(p.x));
     }
   }
   assert.ok(nearest>1,'camera clearance '+nearest);
   assert.ok(centre>.28,'central gap '+centre);
 }
 bird.dispose();
});
