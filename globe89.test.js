import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {poseRig} from './rig.js';
import {motion} from './cosmos-motion.js';
import {animateEye} from './iris89.js';

const read=name=>readFileSync(new URL('./tracks/attraction2/'+name,import.meta.url));
const {globe,globeLow}=JSON.parse(read('globe89.json'));
const score=JSON.parse(read('tides.json'));
const bytes=read('globe89.bin');

// Decode just the vertices needed by the probe. Same 12-byte layout and
// affine transforms as the scene. The observer sees the positive Z side.
function point(offset,m) {
  const x=bytes.readInt16LE(offset)/1000,y=bytes.readInt16LE(offset+2)/1000,z=bytes.readInt16LE(offset+4)/1000;
  const j=bytes[offset+10]*12;
  return [j,j+4,j+8].map(i=>m[i]*x+m[i+1]*y+m[i+2]*z+m[i+3]);
}
const neutral={gazeX:.5,gazeY:.5};
function radius(model,squeeze) {
  const m=poseRig(globe.rigs,{...neutral,squeeze});
  let r=0;
  for(let i=0;i<model.count;i++){
    const offset=model.start+i*12;
    if(bytes[offset+9]!==0)continue;
    const [x,y]=point(offset,m);
    r=Math.max(r,Math.hypot(x,y));
  }
  return r;
}

// Orthographic centre-line occlusion, including the actual indexed triangles.
function front(model,upper,lower,x,y){
  const m=poseRig(globe.rigs,{...neutral,upper,lower});
  let depth=-Infinity,channel;
  const start=model.start+12*model.count;
  const index=i=>model.start+12*bytes.readUInt16LE(start+2*i);
  for(let i=0;i<model.length;i+=3){
    const first=index(i);
    const [ax,ay,az]=point(first,m),[bx,by,bz]=point(index(i+1),m),[cx,cy,cz]=point(index(i+2),m);
    const area=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);
    if(Math.abs(area)<1e-8)continue;
    const u=((x-ax)*(cy-ay)-(y-ay)*(cx-ax))/area;
    const v=((bx-ax)*(y-ay)-(by-ay)*(x-ax))/area;
    if(u<0||v<0||u+v>1)continue;
    const z=az+u*(bz-az)+v*(cz-az);
    if(z>depth){depth=z;channel=globe.rigs[bytes[first+10]].channel}
  }
  return channel;
}
for(const model of [globe,globeLow]){
  const name=model===globe?'Globe':'Globe léger';
  test(name+' • deux contractions et relâchement sur le doublé instrumental',()=>{
    const r=t=>radius(model,animateEye(motion(score,t),t,score).squeeze);
    assert.ok(Math.abs(radius(model,0)-.83)<.001);
    assert.ok(r(58.4)>.74);
    assert.ok(Math.abs(r(58.602)-.31)<.001);
    assert.ok(r(58.77)>.72);
    assert.ok(Math.abs(r(58.82946)-.31)<.001);
  });
  test(name+' • occlusion indépendante par les deux paupières',()=>{
    for(const y of [.36,-.36]){
      assert.equal(front(model,0,0,.07,y),y>0?'upper':'lower');
      assert.equal(front(model,1,1,.07,y),'squeeze');
      assert.equal(front(model,1,0,.07,y),y>0?'squeeze':'lower');
      assert.equal(front(model,0,1,.07,y),y>0?'upper':'squeeze');
    }
  });
}
