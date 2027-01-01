import {markResonance} from '../performance.js';
import {readFileSync} from 'node:fs';
import {Session as BaseSession} from '../orbs.js';
import {finales} from '../formats.js';
import {instrumentalArrangement} from '../boss1.js';
import {cardinalFlows} from '../final-flows.js';
import {evolve} from '../evolution-score.js';

const charts = new Map();
export function* variants(){
  for(const [track,segment] of Object.entries(finales))
    for(const difficulty of ['accessible','normal','expert','rift','voyage'])
      for(const [hand,solo] of [[0,false],[0,true],['quad',false],['quad',true],[-1,true],[1,true]])
        for(const short of [false,true])
          yield {track,difficulty,solo,hand,short,start:short ? segment.first : 0,end:Infinity,span:.87};
}

export function makeSession(options,Session=BaseSession){
  const {track,difficulty,solo,hand,span,start,end}=options;
  const read = name=>JSON.parse(readFileSync(new URL('../tracks/'+track+'/'+name+'.json',import.meta.url)));
  if(!charts.has(track))charts.set(track,[read('voyage.rift'),read('voices')]);
  const chart=instrumentalArrangement(...charts.get(track),difficulty);
  const session=new Session(solo?chart.soloNotes:chart.notes,undefined,chart.difficulty,solo,null,hand);
  cardinalFlows(session.notes,span);
  session.notes=evolve(session.notes,options);
  markResonance(session.notes.filter(n=>!n.evo),chart.fx);
  session.notes=session.notes.filter(n=>n.time>=start && n.time<end);
  session.checkRelays();
  return session;
}
