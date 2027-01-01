// Run from the repository root. One JSON row per chart, no audio or MIDI.
import { variants,makeSession } from './evolution-matrix.js';
import { perfectInputs,drive } from './evolution-driver.js';
import { EvolutionSession } from '../evolution-session.js';

const report=[];
for (const options of variants()) {
  const runs=[];
  for(const [hz,w,h] of [[30,320,640],[60,844,390],[120,390,844]]) {
    const s=makeSession(options,EvolutionSession).prepare();
    const events=perfectInputs(s.notes,w,h,hz);
    let frame=0;
    const active=new Set();
    let fingers=0;
    for(const e of events) {
      while(frame/hz<e.t) s.tick(frame++/hz);
      if(e.type==='down') active.add(e.id);
      if(e.type==='up') active.delete(e.id);
      fingers=Math.max(fingers,active.size);
      drive(s,e,w,h);
    }
    s.tick(events.at(-1).t+2);
    const failed=s.notes.filter(n=>n.value!==1);
    runs.push({hz,w,h,points:s.points,max:s.maxPoints,fingers});
    if (failed.length || s.points!==s.maxPoints || fingers>(Number(options.hand)?1:2)) {
      console.error(JSON.stringify([options,runs.at(-1),failed.map(n=>[n.evo??n.kind,n.time,n.side,n.value,n.diagnostic])]));
      process.exitCode=1;
    }
  }
  report.push({...options,end:undefined,runs});
}
console.log(JSON.stringify(report,null,2));
