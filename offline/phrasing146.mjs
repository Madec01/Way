// node offline/phrasing146.mjs /path/to/Boss1-stems-midi.analysis.json
// Only source references and edits are shipped. No audio or MIDI files.
import fs from 'node:fs';
import {interval} from '../recovery.js';
import {validateNotes} from '../atelier.js';
const read=f=>JSON.parse(fs.readFileSync(f));
const edits={};
const voices=['boss1','attraction2','finalbattle','roboticdancebattle','myboy'];
for (const track of voices) {
  const root='tracks/'+track+'/';
  const book=read(root+'voices.json'),world=read(root+'voyage.rift.json');
  const analysis=read(root+'analysis.json');
  const refs=new Map([...analysis.notes,...analysis.accents].map(n=>[n.id,n.time]));
  if(voices.indexOf(track)<3){
    const stems=read(track==='boss1'?process.argv[2]:root+'instruments.json');
    if(stems.audio.sha256!==book.sha256)throw Error(track);
    for(const s of stems.sources)for(const e of s.events)refs.set(e.id,+(e.time+s.offset).toFixed(5));
  } else {
    const sync=read(root+'sync.json');
    for(const [instrument,notes] of Object.entries(sync.midi))
      notes.forEach(([ms],i)=>{if(!refs.has(instrument+':'+i))refs.set(instrument+':'+i,ms/1000)});
  }
  edits[track]={};
  for(const [mode,page] of Object.entries(book.charts))for(const part of ['notes','soloNotes']){
    const solo=part==='soloNotes',rank=['accessible','normal','expert','rift','voyage'].indexOf(mode);
    const out=structuredClone(page[part]), patches=[], additions=[];
    const gap=n=>interval(n,mode,world.bpm);
    const simple=n=>n && n.time===n.end && ['tap','cut'].includes(n.kind);
    const isolated=n=>!out.some(m=>m!==n && Math.abs(n.time-m.time)<.08);
    let aligned=0;
    for(const n of out){
      const t=refs.get(n.sourceId);
      if(!simple(n)||t==null)continue;
      if(Math.abs(t-n.time)<.0001){aligned++;continue}
      // Preserve simultaneous chords, authored drops and mapped syncopation.
      if(Math.abs(t-n.time)>.04 || !isolated(n)||n.cue||n.drop||n.resonant)continue;
      if(out.some(m=>m!==n && (Math.abs(t-m.time)<.13 || (n.side===m.side && t<m.end+gap(m) && t>m.time-gap(n)))))continue;
      n.time=n.end=t;
    }
    const moved=out.filter((n,i)=>n.time!==page[part][i].time).length;
    // Answer the foreground with another real attack from the same phrase.
    // Aim for an intermediate density between Normal and RIFT in Expert.
    const count=key=>book.charts[key][part].length;
    const quota=Math.max(0,Math.round([0,(count('expert')-count('normal'))*.1,
      (count('rift')-count('normal'))*.59+count('normal')-count('expert'),0,0][rank]));
    const pool=book.charts.rift[part].filter(n=>simple(n)&&n.sourceId);
    const priority=n=>Number(!!n.midiId||n.pitch!=null)+Number(!/drum|percussion/i.test(n.instrument))+(n.confidence??0);
    for(const n of pool.sort((a,b)=>priority(b)-priority(a))){
      if(additions.length>=quota)break;
      if(!out.some(m=>Math.abs(n.time-m.time)<.65))continue;
      if(out.some(m=>m.sourceId===n.sourceId||Math.abs(n.time-m.time)<(rank===1?.26:.17)||
        ((solo||m.side===n.side)&&n.time<m.end+Math.max(gap(m),.28)&&n.time>m.time-Math.max(gap(n),.28))))continue;
      additions.push(n);out.push({...n});
    }
    const sorted=out.slice().sort((a,b)=>a.time-b.time);
    const hands=[-1,1].map(side=>sorted.filter(n=>n.side===side));
    const safe=n=>{
      const hand=hands[(n.side+1)/2], next=hand[hand.indexOf(n)+1];
      return simple(n)&&(!next||next.time-n.time>=gap({kind:'cut'})-.0001);
    };
    let pairs=0,returns=0,last=-Infinity;
    if(rank)for(let i=1;i<sorted.length;i++){
      const a=sorted[i-1],b=sorted[i];
      if(a.time!==b.time||a.time-last<3||!safe(a)||!safe(b))continue;
      const pattern=[['up-left','up-right'],['up-right','up-right'],['up-right','down-left'],['up-right','up-left'],['down-left','down-left']];
      const dirs=pattern[(pairs++ + (rank===3?2:0))%(rank===1?2:5)];
      for(const n of [a,b])Object.assign(n,{kind:'cut',direction:dirs[(n.side+1)/2],doubleSlice:true});
      last=a.time;
    }
    last=-Infinity;
    if(rank)for(const a of sorted){
      const hand=hands[(a.side+1)/2],b=hand[hand.indexOf(a)+1];
      if(!b||a.resonant||b.resonant||a.time-last<[0,24,12,8,18][rank]||!safe(a)||!safe(b)||!isolated(a)||!isolated(b))continue;
      if(b.time-a.time<.33||b.time-a.time>.78||a.instrument!==b.instrument)continue;
      if(sorted.some(n=>n!==a&&n!==b&&n.time>a.time-.14&&n.time<b.time+.14))continue;
      const pairId=a.time;
      Object.assign(a,{kind:'cut',direction:a.side<0?'up-right':'up-left',outCut:true,pairId});
      Object.assign(b,{kind:'cut',direction:a.side<0?'down-left':'down-right',returnCut:true,pairId});
      last=b.time;returns++;
    }
    const issue=validateNotes(sorted,world.audio.duration,mode,world.bpm);
    if(issue)throw Error(track+' '+mode+' '+part+' '+issue);
    for(const [i,n] of out.entries()){
      const orig=page[part][i]??additions[i-page[part].length];
      const delta=Object.fromEntries(Object.entries(n).filter(([k,v])=>typeof v!=='object'&&orig[k]!==v));
      if(Object.keys(delta).length)patches.push([i,delta]);
    }
    edits[track][mode+part]={length:page[part].length,additions:additions.map(n=>book.charts.rift[part].indexOf(n)),patches};
    console.log(track,mode,part,out.length,aligned,moved,additions.length,pairs,returns);
  }
}
fs.writeFileSync('phrasing146.js','// Generated by offline/phrasing146.mjs\nexport default '+JSON.stringify(edits,null,0)+';\n');
