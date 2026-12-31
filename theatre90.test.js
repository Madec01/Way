import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {eyeScore} from './iris89-score.js';
import {animateEye} from './iris89.js';
import {accents,drops,actions,eventPhase,regard,distance,gaze,clavier,rigging} from './theatre90.js';
const source=JSON.parse(readFileSync('tracks/attraction2/resonators.json'));
const score=JSON.parse(readFileSync('tracks/attraction2/tides.json'));
const look=t=>regard(animateEye({air:.2},t,score),t,1,false);
test('11 contacts prioritaires, registres et gestes uniques',()=>{
 assert.deepEqual(accents,source.percussion.map(x=>x[0]));
 const hits=actions.filter(a=>a.source==='Percussion');
 assert.deepEqual(hits.map(e=>e.at),accents);
 assert.equal(new Set(hits.slice(4).map(e=>e.variant)).size,7);
 for(const e of actions){
  assert.ok(eventPhase(e,e.at-.001)<0);
  assert.equal(eventPhase(e,e.at),0);
  assert.ok(eventPhase(e,e.at+e.hold+.001)>0);
  assert.ok(Math.abs(e.station-distance(e.at)-e.z)<1e-6);
  if(e.kind==='fist')assert.ok(source.bass.some(row=>row[0]===e.at));
  if(e.source==='Synth')assert.ok(eyeScore.petals.some(row=>row[0]===e.at));
 }
 const keys=clavier(new Float32Array(24),97.08019);
 for(const i of [8,10,13,15,18])assert.ok(keys[i]>.65);
 assert.equal(new Set([...rigging,...actions].map(e=>e.id)).size,actions.length+rigging.length);
});
test('L’expression du rideau ne crée ni kick ni doublon',()=>{
 assert.equal(eyeScore.kicks.length,231);
 assert.deepEqual(eyeScore.kicks.filter(x=>x>83.638&&x<104.776),[84.07783]);
 for(const t of drops)assert.ok(!eyeScore.kicks.includes(t));
 for(const t of [56.164,58.602,58.82946,148.884])assert.ok(look(t).pose.squeeze>.999);
 assert.ok(look(58.77).pose.squeeze<.22);
});
test('Retour arrière, seuils et perte de trames à 30, 60 et 120 Hz',()=>{
 const times=[4.39,...accents,...drops,58.77,148.884,165.1192];
 const frames=times.map(look);
 for(const hz of [30,60,120]){
   for(let i=0;i<166.25*hz;i+=7)look(i/hz);
   assert.deepEqual(times.map(look),frames);
   assert.deepEqual(times.slice().reverse().map(look).reverse(),frames);
 }
 assert.equal(look(165.73).pose.upper,0);
 assert.ok(look(166.2535).pose.upper>.85);
});
test('Inverse de la rotation locale et tension de clôture',()=>{
 for(const x of [-3,1,2.5])assert.equal(gaze(x,0,13,Math.atan2(x,13)).gazeX,.5);
 const e=actions.at(-1);
 assert.equal(e.at+e.hold,165.1192);
 assert.equal(eventPhase(e,165.119),0);
});
