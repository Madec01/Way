import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {instrumentalArrangement} from '../boss1.js';
import {cardinalFlows} from '../final-flows.js';
import {Session} from '../orbs.js';
import {EvolutionSession} from '../evolution-session.js';
import {evolve} from '../evolution-score.js';
const read=f=>JSON.parse(fs.readFileSync('tracks/myboy/'+f+'.json'));
for(const mode of ['accessible','normal','expert','rift','voyage']){
 const level=instrumentalArrangement(read('voyage.rift'),read('voices'),mode);
 for(const solo of [false,true])for(const hand of [-1,0,1,'quad'])for(const span of [.63,.87,1.04])for(const evolution of [false,true]){
 const sim=new (evolution?EvolutionSession:Session)(solo?level.soloNotes:level.notes,undefined,level.difficulty,solo,null,String(hand));
 cardinalFlows(sim.notes,span);
 const notes=evolution?evolve(sim.notes,{track:'myboy',difficulty:level.variant||level.difficulty,solo,hand,span,start:0,end:level.end}):sim.notes;
 console.log(createHash('sha256').update(JSON.stringify(notes)).digest('hex'),mode,solo,hand,span,evolution,notes.length)
 }}
