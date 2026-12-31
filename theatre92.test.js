import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {tempoRail,distance as D,classicDistance,passage,actions,drops,clavier} from './theatre90.js';
import {galleryRun,wings,jambs} from './coulisses92.js';
import {handPose} from './hands90.js';
import {poseRig} from './rig.js';

test('Rail du théâtre • intégrale, raccords C1, suspensions et débits',()=>{
 for(const [t,v] of tempoRail)assert.ok(Math.abs((D(t+.00001)-D(t-.00001))/.00002-v)<.0001);
 for(let i=1;i<20000;i++)assert.ok(D(i/120)>D((i-1)/120));
 for(const e of actions)assert.ok(Math.abs(e.station-D(e.at)-e.z)<1e-10);
 for(const t of drops)assert.ok(Math.abs(passage(t,t,8)-8)<1e-10);
 assert.ok(D(76)-D(48)>1.4*(classicDistance(76)-classicDistance(48)));
 assert.ok(D(120.5)-D(119.5)<.2);
 for(const [x] of jambs)assert.ok(jambs.filter(([y])=>y>=x&&y<x+14).length<=14);
});
const models=JSON.parse(readFileSync('tracks/attraction2/foyer92.json'));
const bytes=readFileSync('tracks/attraction2/foyer92.bin');
test('Soliste • bague articulée, pulpe au contact sur les deux LOD',()=>{
 for(const kind of ['key','string'])for(const lod of ['','Low']){
  const {name,channels}=handPose(kind,0,0);
  const m=models[name+lod],rigs=models[name].rigs,pose=poseRig(rigs,channels);
  let min=Infinity,ring=0;
  for(let i=0;i<m.count;i++){
   const k=m.start+i*12,j=bytes[k+10],channel=rigs[j].channel;
   if(channel==='raise0'&&bytes[k+9]===8)ring++;
   if(channel!=='curl0'||bytes[k+9]!==7)continue;
   const f=n=>[0,1,2].reduce((a,u)=>a+pose[n+u]*bytes.readInt16LE(k+u*2)*.001,pose[n+3]);
   min=Math.min(min,Math.hypot(f(j*12),f(j*12+4),f(j*12+8)));
  }
  assert.ok(min<.003&&ring>0,[name,lod,min,ring].join(' '));
 }
});
function sample(t,low){
 const rows=[],keys=clavier(new Float32Array(24),t),mark=(...args)=>rows.push(args);
 let n=0;
 const rig={place(...args){assert.ok(++n<=14);assert.ok(args.every(Number.isFinite));mark(...args)},
 draw(_,model,state){assert.ok(n>0);n=0;mark(model,{...state})}};
 const ctx={t,d:D(t),keys,manual:[keys.subarray(0,12),keys.subarray(12)],eye:{z:29},low,lod:low?'Low':'',bass:.24,hit:.1,air:.41,hand:mark,gallery:rig,drape:rig,rig};
 galleryRun(ctx);clavier(keys,t);wings(ctx);return rows;
}
test('Positions et prises reproductibles après saut, pause et changement de LOD',()=>{
 const times=[4.39,14.95928,20.46838,42.72346,55.88,...drops,58.602,82.1,96.9585,103.38175];
 const a=times.map(t=>sample(t,false));
 for(let k=0;k<795;k++)sample(k/7,k%2);
 assert.deepEqual(times.map(t=>sample(t,false)),a);
});
