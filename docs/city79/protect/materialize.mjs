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
for(const [file,mode,hand] of [['normal','normal','0'],['quad','rift','quad']]){
 const level=instrumentalArrangement(read('ref/tracks/boss1/voyage.rift.json'),read('ref/tracks/boss1/voices.json'),mode);
 const test=stamps.sets.find(o=>o.id==='boss1'&&o.mode===mode);
 assert.equal(hash(level),test.src);
 const s=new Session(level.notes,()=>{},level.difficulty,false,null,hand);
 fitThumbs(s.notes,.87);markResonance(s.notes,level.fx);
 assert.equal(hash(JSON.stringify(s.notes)),test.cases[hand==='0'?1:7].startHash);
 fs.writeFileSync('../'+file+'.json',JSON.stringify({...level,notes:s.notes}));
 console.log(file,level.notes.length,s.notes.length);
}
