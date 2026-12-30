import {instrumentalArrangement} from './ref/boss1.js';
import {Session} from './ref/orbs.js';
import {fitThumbs} from './ref/boss-pulse.js';
import {markResonance} from './ref/performance.js';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
const read=f=>JSON.parse(fs.readFileSync(f));
const stamps=read('actual-before.json');
const hash=o=>crypto.createHash('sha256').update(JSON.stringify(o)).digest('hex');
const rows=[];
for(const test of stamps.sets.filter(s=>s.id==='boss1')){
 const mode=test.mode;
 const level=instrumentalArrangement(read('ref/tracks/boss1/voyage.rift.json'),read('ref/tracks/boss1/voices.json'),mode);
 assert.equal(hash(level),test.src);
 let idx=0;
 for(const [hand,solo] of [['0',false],['0',true],['quad',false],['quad',true],['-1',true],['1',true]]){
 const s=new Session(solo?level.soloNotes:level.notes,()=>{},level.difficulty,solo,null,hand);
 fitThumbs(s.notes,.87);markResonance(s.notes,level.fx);
 const c=test.cases[idx*3+1];idx++;assert.equal(hash(JSON.stringify(s.notes)),c.startHash);
 const dens=s.notes.map(n=>{
  const ns=s.notes.filter(m=>m.time>=n.time&&m.time<n.time+3);
  const kinds=[...new Set(ns.map(m=>m.kind))].join('/');
  return {time:n.time,count:ns.length,kinds,pair:ns.some((m,i)=>i>0&&Math.abs(ns[i-1].time-m.time)<.035)};
 }).sort((a,b)=>b.count-a.count);
 const longest=s.notes.filter(n=>n.kind==='flow').sort((a,b)=>(b.end-b.time)-(a.end-a.time))[0];
 rows.push({key:c.key,window:dens[0],diverse:dens.find(x=>x.kinds.split('/').length>=3),flow:longest?[longest.time,longest.end]:null});
 }}
fs.writeFileSync('density.json',JSON.stringify(rows,null,1));
console.log(rows.filter(r=>r.key.endsWith('.rift.quad')||r.key.endsWith('.normal')));
