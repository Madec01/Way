import {loadSources,channels} from './tides.mjs';
import {writeFileSync} from 'node:fs';
const {sha256,lanes}=loadSources();
const score={sha256};
// Keep the stem attack. Find the strongest coincident MIDI voice, favouring
// higher notes in a synth chord. Unpitched attacks excite the whole sound box.
for(const key of channels){
  const notes=lanes[(key==='other'?'fx':key)+'-midi'];
  score[key]=lanes[key].map(e=>{
    const rank=n=>n.importance+(key==='synth'?n.pitch*.013:0)-5*Math.abs(n.time-e.time);
    const [n]=notes.filter(n=>Math.abs(n.time-e.time)<.065).sort((a,b)=>rank(b)-rank(a));
    return [e.time,+e.importance.toFixed(3),n?.pitch??-1,n?+(n.end-n.time).toFixed(4):0];
  }).sort((a,b)=>a[0]-b[0]);
}
writeFileSync(new URL('../tracks/attraction2/resonators.json',import.meta.url),JSON.stringify(score)+'\n');
