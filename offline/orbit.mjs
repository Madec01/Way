// Attraction 2 — orbital arrangement. Times are in the master clock.
import { readFileSync,writeFileSync } from 'node:fs';
import {validateNotes} from '../atelier.js';
const root='tracks/attraction2/';
const read=name=>JSON.parse(readFileSync(root+name+'.json'));
const {pages,lights,master}=read('performance');
const level=read('v30/normal.rift');
const synth=read('instruments').sources.find(s=>s.id==='synth-midi');
if(master!==level.audio.sha256) throw Error('Master incompatible');
const clock=n=>n.time+synth.offset;
const drops=level.fx.filter(f=>f.type==='drop');
function arc(start,stop,side,up){
 const phrase=synth.events.filter(n=>clock(n)>=start&&clock(n)<stop);
 if(!phrase.length)throw Error('Phrase muette '+start);
 const time=clock(phrase[0]),end=Math.min(stop,phrase.at(-1).end+synth.offset);
 const path=[];
 for(let i=0;i<=64;i++){
  const t=i/64,at=time+t*(end-time);
  let sum=0,w=0;
  for(const n of phrase){
   const k=n.importance*Math.exp(-(((clock(n)-at)/.78)**2));
   sum+=k*n.pitch;w+=k;
  }
  const drift=Math.tanh((sum/w-57)/16);
  path.push({time:at,x:.5+side*(.245+.052*Math.sin(Math.PI*t)*drift),y:up?.77-.37*t:.4+.37*t});
 }
 return {kind:'flow',side,time,end,path,duet:'single',source:'synth',sourceId:phrase[0].id,stemId:synth.id,confidence:1};
}
function compose(solo){
 const key=solo?'soloNotes':'notes';
 const notes=pages.normal[key].filter(n=>n.kind==='flow'&&n.end-n.time>1.5);
 for(const args of [[7.4,12.9,1,true],[29,34.5,-1,false],[65,69,1,true],[98.8,102.6,-1,true],[116,121,1,false]])notes.push(arc(...args));
 for(const n of synth.events.filter(n=>n.time>74&&n.time<86&&Math.abs(n.end-n.time-2)<.01))
  notes.push({kind:'hold',side:n.time<80?-1:1,time:clock(n),end:n.end+synth.offset,source:'synth',sourceId:n.id,stemId:synth.id,confidence:1});
 for(const {time} of drops)for(const side of solo?[1]:[-1,1]) notes.push({time,end:time,kind:'tap',side,source:'drop',sourceId:'drop:'+time,confidence:1});
 const pool=[...pages.normal[key],...pages.expert[key]].filter(n=>['tap','cut'].includes(n.kind));
 const priority=n=>n.confidence+(n.source==='drums'?.22:0);
 for(const n of pool.sort((a,b)=>priority(b)-priority(a))){
  const hot=drops.some(d=>n.time>d.time&&n.time<d.time+12);
  if(notes.some(m=>{
   const gap=Math.max(m.time-n.end,n.time-m.end);
   if(m.kind==='flow'&&m.side!==n.side&&!solo&&m.duet==='single'&&n.kind==='tap'&&gap<-.65)return false;
   return gap<(m.kind==='flow'?.86:m.kind==='hold'?.53:hot?.38:.66);
  }))continue;
  notes.push(n);
 }
 notes.sort((a,b)=>a.time-b.time);
 const error=validateNotes(notes,level.audio.duration,'normal',level.bpm);
 if(error)throw Error(error);
 console.log(key,notes.length,notes.filter(n=>n.kind==='flow').length);
 return notes;
}
level.spectrum.instruments=lights;
writeFileSync(root+'voyage.rift.json',JSON.stringify({...level,name:'Attraction 2 · Voyage',edition:66,variant:'voyage',notes:compose(false),soloNotes:compose(true)})+'\n');
