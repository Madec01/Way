// Bake staging poses using the actual game rig, Blender channels and instance transforms.
import * as T from '../three.js';
import {myth} from '../myth119.js';
import {unpackPhoenix,phoenixRig} from '../phoenix119.js';
import {unpackStrata} from '../strata119.js';
import {unpackVault} from '../vault123.js';
import {createScore} from '../score100.js';
import {route,band} from '../flight119.js';
import chunks from '../basin119.js';
import fs from 'node:fs';
const read=n=>Uint8Array.from(fs.readFileSync('tracks/myboy/'+n+'.bin')).buffer;
const score=createScore(JSON.parse(fs.readFileSync('tracks/myboy/sync.json')));
const base=read('basin119'),out=[];
for(const [name,t,from,until] of [['Prison',77.4,70,88],['Flight',171.94,162,177]]){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(),s=score(t);
 const vault=unpackVault(scene,read('vault123'));
 const story=myth(scene,camera,{
 geo:n=>{const [o,l]=chunks[n],g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(base,o,l*3),3));g.name=n;return g},
 batch:(g,m,count)=>{const a=new T.InstancedMesh(g,m,count);a.count=0;scene.add(a);return a}
 },phoenixRig(unpackPhoenix(read('phoenix123'))),unpackStrata(read('strata119')),false);
 const path=[];
 function point(time){
  const [x,y,z,h,p]=route(time);camera.position.set(x,y,z);camera.rotation.set(p*Math.PI/180,-h*Math.PI/180,0,'YXZ');
  camera.updateMatrixWorld(true);
  return [time,...camera.matrixWorld.elements,61+score(time).pressure*4+5*band(161,164,166,170,time)];
 }
 for(let i=from*10;i<=until*10;i++)path.push(point(i/10));
 point(t);story(t,s,1,1,16/9);vault(t,s,camera,1,1);scene.updateMatrixWorld(true);
 const pieces=[];
 scene.traverseVisible(o=>{
  if(!o.isMesh||(!o.isSkinnedMesh&&!o.isInstancedMesh&&!o.material.uniforms?.pose))return;
  if(o.isInstancedMesh&&!o.count)return;
  const g=o.geometry,ps=g.attributes.position,vs=[],indices=g.index?Array.from(g.index.array):Array.from({length:ps.count},(_,i)=>i),matrices=[],pt=new T.Vector3(),m=new T.Matrix4();
  for(let i=0;i<ps.count;i++){
   pt.fromBufferAttribute(ps,i);
   if(o.isSkinnedMesh)o.applyBoneTransform(i,pt);
   if(g.attributes.joint)pt.applyMatrix4(m.fromArray(o.material.uniforms.pose.value.image.data,g.attributes.joint.getX(i)*16));
   vs.push([pt.x,pt.y,pt.z]);
  }
  if(o.isInstancedMesh)for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);matrices.push(m.toArray())}
  else matrices.push(o.matrixWorld.toArray());
  pieces.push([o.name||g.name||'Plumage',vs,indices,matrices]);
 });
 out.push({name,t,path,pieces});
}
fs.writeFileSync('/tmp/phoenix-sets.json',JSON.stringify(out));
