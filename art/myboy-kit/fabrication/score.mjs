import {readFileSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
const root=resolve(process.argv[2]||'../Way');
const {windmill,backing,vowels,roundAt,blinkAt,nod,beatPhase}=await import(pathToFileURL(join(root,'acting105.js')));
const {createScore}=await import(pathToFileURL(join(root,'score100.js')));
const score=createScore(JSON.parse(readFileSync(join(root,'tracks/myboy/sync.json'))));
const sat=x=>Math.max(0,Math.min(x,1));
const ease=x=>sat(x)**2*(3-2*sat(x));
for(let i=0;i<3;i++){
 const frames=[];
 for(let n=0;n<=20256;n++){
  let t=n/100,s=score(t),v=vowels(t,i>0),p=windmill({},i,t);
  let live=ease((t-[9.9,42.91,69.61][i])/1.1),voice=i?s.back*backing(i,t)*live:s.lead;
  let sing=sat(voice*(.79+.61*v.open)),round=ease((voice-.02)/.41)*Math.max(i?0:roundAt(t),.79*v.round);
  let accent=nod(beatPhase(t),i)*live*(1-.82*ease((t-193)/5));
  frames.push([p.angle,p.power*live,sing,round,blinkAt(i,t),sat(.23*voice+.42*p.power*live+.25*s.guitar*live),accent,s.guitar*live,s.kick*live]);
 }
 writeFileSync('performance'+i+'.json',JSON.stringify(frames,(_k,v)=>typeof v==='number'?Math.round(1e5*v)/1e5:v));
}
