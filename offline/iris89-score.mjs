import {loadSources,tides} from './tides.mjs';
import {writeFileSync} from 'node:fs';
const source=loadSources(), {lanes}=source, d=tides(source);
const notes=id=>lanes[id+'-midi'].filter(n=>n.type==='note');
const nearest=(a,t)=>a.reduce((best,n)=>Math.abs(n.time-t)<Math.abs(best.time-t)?n:best);
const r=t=>+t.toFixed(5);
const kicks=[...d.kicks], chips=[];
for(const e of notes('drums')){
  const attack=nearest(lanes.drums,e.time);
  if(Math.abs(e.time-attack.time)>.035)continue;
  if(e.pitch===36){
    if(kicks.every(t=>Math.abs(t-e.time)>.045))kicks.push(attack.time);
  }else if([38,39,45,49].includes(e.pitch)&&d.percussion.every(t=>Math.abs(t-attack.time)>.045)
      &&(!chips.length||attack.time-chips.at(-1)[0]>.026)){
    chips.push([attack.time,e.pitch,r(attack.importance)]);
  }
}
kicks.sort((a,b)=>a-b);
// Preserve chord voices. A single pitch in a chord can be doubled by the transcription.
const petals=[];
for(const e of notes('synth')){
  const a=nearest(lanes.synth,e.time);
  const time=Math.abs(e.time-a.time)<.032?a.time:r(e.time);
  if(petals.some(([start,,pitch])=>pitch===e.pitch&&Math.abs(start-time)<.025))continue;
  const power=d.lights[3][Math.round(time*20)]||0;
  if(power<8&&Math.abs(time-a.time)>.05)continue;
  petals.push([time,r(Math.max(time,e.end)),e.pitch,r(e.importance)]);
}
petals.sort((a,b)=>a[0]-b[0]);
const score={kicks,petals,chips};
console.log(kicks.length,petals.length,chips.length,kicks.filter(t=>t>83.638&&t<104.776));
writeFileSync(new URL('../iris89-score.js',import.meta.url),
  '// Derived from the aligned master analysis by offline/iris89-score.mjs\nexport const eyeScore='+JSON.stringify(score)+';\n');
