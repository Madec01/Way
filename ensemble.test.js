import test from 'node:test';
import assert from 'node:assert/strict';
import {ensemble} from './ensemble.js';
import {accent} from './accents.js';
import {station} from './metropolis.js';
import book from './tracks/boss1/voices.json' with {type:'json'};
import {score} from './chrono/run.js';

for(const [mode,chart] of Object.entries(book.charts))for(const hand of ['notes','soloNotes']){
  test('Boss 1 • '+mode+' '+hand+' • sources et appels instrumentaux',()=>{
    const line=chart[hand].filter(n=>n.instrument&&['tap','cut'].includes(n.kind));
    const distinct=new Set(line.map(n=>n.instrument));
    for(const k of ['brass','strings','keyboard','synth','bass','backing-vocals','vocals'])assert.ok(distinct.has(k),k);
    assert.ok(line.filter(n=>['drums','percussion'].includes(n.instrument)).length<.32*line.length);
    assert.ok(line.some(n=>n.instrument==='brass'&&n.time===109.277));
    for(const n of line.filter(n=>n.midiId)){
      assert.ok(ensemble[n.instrument].some(([ms,,key])=>Math.abs(ms-n.time*1000)<24.01&&key===n.pitch),n.time+' '+n.instrument);
    }
  });
}
test('Chronofall • toutes les attaques après la porte ont une source',()=>{
  for(const n of score.filter(n=>n.time>22.49))assert.ok(ensemble[n.source].some(e=>e[0]===Math.round(n.time*1000)));
});
test('Cité • vitesse, repères et reprise des dix instruments',()=>{
  for(const [t,m] of [[22.49,55],[51,150],[88.89,264],[122.15,364],[131.6,392]]) assert.equal(station(t),m);
  for(const t of [22.49,122.15]) assert.ok(station(t)-station(t-.5)>station(t-5)-station(t-5.5));
  for (const [k,line] of Object.entries(ensemble)){
    for(const [ms,strength] of line)assert.ok(accent(k,ms/1000)>=strength*.01-1e-6);
  }
});
