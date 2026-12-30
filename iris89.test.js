import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {motion} from './cosmos-motion.js';
import {animateEye,register} from './iris89.js';
import {eyeScore} from './iris89-score.js';
import {poseRig} from './rig.js';

const read=name=>readFileSync(new URL('./tracks/attraction2/'+name,import.meta.url));
const d=JSON.parse(read('tides.json')), m=JSON.parse(read('iris89.json')), bytes=read('iris89.bin');
const eye=t=>animateEye(motion(d,t),t,d);
test('Iris • attaques alignées, double frappe et silence des graves',()=>{
  const {kicks}=eyeScore;
  assert.equal(kicks.length,231);
  for(const t of d.kicks)assert.ok(kicks.includes(t));
  assert.deepEqual(kicks.filter(t=>t>83.638&&t<104.776),[84.07783]);
  for(const t of kicks)assert.equal(eye(t).squeeze,1);
  assert.ok(eye(58.77).squeeze<.2);
  assert.equal(eye(89).squeeze,.104);
  assert.equal(eye(97.86262).kick,0);
});
test('Iris • contractions géométriques dans les deux exports',()=>{
  const rigs=m.core.rigs,i=rigs.findIndex(r=>r.channel==='squeeze');
  for(const lod of [m.core,m.coreLow]){
    assert.ok(Array.from({length:lod.count},(_,j)=>bytes[lod.start+j*12+10]).includes(i));
  }
  const radius=t=>{
    const a=poseRig(rigs,eye(t));
    return Math.hypot(a[i*12],a[i*12+4],a[i*12+8]);
  };
  assert.ok(radius(58.602)<.6*radius(58.4));
  for(const asset of Object.values(m).filter(a=>a.rigs)){
    assert.ok(asset.rigs.length<=48);
    asset.rigs.forEach((r,j)=>{assert.ok(r.parent<j);assert.equal(r.frames.length,25)});
  }
});
test('Iris • voix simultanées et branches secondaires décalées',()=>{
  const t=97.08019, chord=eyeScore.petals.filter(p=>p[0]===t);
  assert.deepEqual(chord.map(p=>p[2]),[50,57,62,65,69]);
  for(const [,,pitch] of chord){
    const i=register(pitch);
    assert.ok(eye(t)['sector'+i]>.65);
    assert.ok(eye(t+.052)['fern'+i]>.65);
  }
});
test('Iris • scrubbing indépendant des images précédentes',()=>{
  for(const t of [56.076,103.864,147.968]){
    const before=poseRig(m.lids.rigs,eye(t));
    for(const hz of [30,60,120])for(let i=8;i>0;i--)eye(t-i/hz);
    assert.deepEqual(poseRig(m.lids.rigs,eye(t)),before);
  }
});
