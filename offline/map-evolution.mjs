// node offline/map-evolution.mjs > arrangements.json
import {variants, makeSession} from './evolution-matrix.js';
import {scores} from '../evolution-data.js';

const arrangements=[];
for(const options of variants()){
  const report=[];
  const {notes}=makeSession({...options,report});
  const busy=new Map();
  let simultaneous=0;
  for(const n of notes){
    for(const [side,t] of busy)if(t<=n.time)busy.delete(side);
    if(busy.has(n.side))throw Error('Conflit '+JSON.stringify([options,n.side,n.time]));
    busy.set(n.side,n.end===n.time?n.time+.08:n.end);
    simultaneous=Math.max(simultaneous,busy.size);
  }
  for(const row of report){
    row.played=notes.filter(n=>n.group===row.group).map(n=>[n.time,n.side,n.direction??n.turns??null]);
  }
  arrangements.push({...options,end:undefined,simultaneous,count:notes.length,figures:report});
}
console.log(JSON.stringify({
  units:'secondes absolues du master',
  group:'nom du morceau:index à partir de 0 dans sources[morceau]',
  attacks:['temps','instrument ou rôle','id source'],
  replaced:['temps','fin','main','geste','id source'],
  played:['temps','main','direction ou tours'],
  conflict:'Chaque remplacement réserve la main et une marge de transition. Un relais bloque la transformation (skip).',
  sources:scores,arrangements
}));
