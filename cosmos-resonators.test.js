import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadSources,channels} from './offline/tides.mjs';
import {resonate} from './resonators.js';
import {poseRig} from './rig.js';
const read=n=>JSON.parse(readFileSync('tracks/attraction2/'+n+'.json'));
const score=read('resonators'),rig=read('chimes84').lyre.rigs;
test('V84 • attaques du master et cinq sources alignées',()=>{
  const {lanes,sha256}=loadSources();
  assert.equal(sha256,score.sha256);
  for(const name of channels)assert.deepEqual(score[name].map(e=>e[0]),lanes[name].map(e=>e.time).sort((a,b)=>a-b));
  assert.equal(score.synth.filter(e=>e[2]>=0).length,566);
});
test('V84 • chaque famille entraîne son mécanisme indépendamment',()=>{
  for(const [name,key] of Object.entries({bass:'low0',drums:'beat0',percussion:'beat0',synth:'key5',other:'mist'})){
    const parts=Object.fromEntries(channels.map(c=>[c,c===name?[[3,.8, c==='synth'?67:35,.4]]:[]]));
    assert.ok(resonate(parts,3,0)[key]>.8);
    assert.equal(resonate(parts,4,0)[key]??0,0);
    if(name!=='other')assert.notDeepEqual(poseRig(rig,resonate(parts,3,0)),poseRig(rig,{}));
  }
});
test('V84 • les poses des sept lames sont reproductibles après recherche',()=>{
  const sample=t=>poseRig(rig,resonate(score,t,.4));
  const times=[15,56.076,103.864,125.23,147.968,163];
  const refs=times.map(sample);
  for(const fps of [30,60,120]){
    for(let i=0;i<fps*166;i++)assert.ok(sample(i/fps).every(Number.isFinite));
    for(let i=times.length-1;i>=0;i--)assert.deepEqual(sample(times[i]),refs[i]);
  }
});
