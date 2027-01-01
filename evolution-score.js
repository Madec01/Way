import {scores} from './evolution-data.js';

const minimum = {flowPulse:0,pulse:0,free:0,charge:0,impact:0,breach:0,
  magnetic:1,bounce:1,orbital:1,cross:1,wave:2,vibrato:2};
const rank={accessible:0,normal:1,voyage:1,expert:2,rift:3};
const twoLines = new Set(['magnetic','wave','breach']);
const twoHits = new Set(['impact','cross']);
const relay = n=>n.duet==='pass'||n.duet==='receive';
const instant = n=>n.end===n.time;

// Expand the score of one phrase. All attacks and releases are master times.
// The only synthetic duration is the recovery AFTER the tear.
function parts(cue,level,hand,solo,span,group){
  const {evo,side,attacks,reason,limit,angles,turns,...variant}=cue;
  const fixed=Number(hand)||0;
  const paired=!fixed && (twoHits.has(evo)||(!solo && twoLines.has(evo)));
  const repeated=evo==='pulse'||evo==='bounce';
  const times=attacks.map(a=>a[0]);
  const sides=times.map((_,i)=>fixed || (evo==='bounce' && i%2 ? -side : side));
  const kind=repeated||evo==='impact'?'tap':evo==='cross'?'cut':evo==='charge'?'hold':'flow';
  return (repeated ? sides : paired ? [-1,1] : [fixed||side]).map((s,i)=>{
    const [time,source,sourceId]=attacks[repeated?i:0];
    const end=repeated ? time : times.at(-1)+(evo==='breach'?.34:0);
    const n={evo,kind,time,end,side:s,group,source,sourceId,hand:fixed,quad:hand==='quad',lane:0,
      pair:paired,secondary:paired && s>0,...variant};
    if(repeated)Object.assign(n,{times,sides,index:i,countHits:times.length});
    if(evo==='cross')n.direction=angles[s>0?1:0];
    if(kind==='flow'){
      n.straight=false;
      n.thumb=span;
      if(evo==='orbital'){
        n.turns=turns * (fixed && fixed!==side ? -1 : 1);
        if(n.spiral && level<3)n.spiral=false;
      }else if(evo==='breach')n.drop=times.at(-1);
      else n.marks=times.slice(1);
      // Mark this as a sustained ribbon for the rest of the engine. All
      // playable coordinates are evaluated in evoTarget, never from this chord.
      n.path=[{time,x:s>0?.75:.25,y:.68},{time:end,x:s>0?.75:.25,y:.68}];
    }
    return n;
  });
}

export function evolve(notes,{track,difficulty,solo=false,hand=0,span=.87,start=0,end=Infinity,report}){
  const level=rank[difficulty];
  const copies=new Map(notes.map(n=>[n,{...n}]));
  for(const [src,n] of copies){
    if(src.link)n.link=copies.get(src.link);
    if(src.path)n.path=src.path.map(p=>({...p}));
    for(const k of ["accents","ribbonAccents"])if(src[k])n[k]=src[k].slice();
  }
  let live=[...copies.values()];
  const rows=scores[track]??[];
  for(const [i,cue] of rows.entries()){
    if(level<Math.max(minimum[cue.evo],cue.limit??0))continue;
    const group=track+':'+i;
    const batch=parts(cue,level,hand,solo,span,group);
    const a=batch[0].time,b=batch.at(-1).end;
    if(b<start || a>=end)continue;
    const reason = a<start || b>=end ? 'limite extrait' : null;
    const busy = new Set(batch.map(n=>n.side));
    // Reserve both thumbs through a coordinated figure (including its solo
    // reduction). In technical modes keep independent short counterpoints.
    const all=level<2 || cue.evo==='bounce'||twoLines.has(cue.evo)||twoHits.has(cue.evo);
    const hits=live.filter(n=>{
      if(!all && !busy.has(n.side) && instant(n) && Math.abs(n.time-a)>.16 && Math.abs(n.time-b)>.16)return false;
      const before=Number(hand) && batch[0].kind==='flow' ? .58 : instant(n) && n.kind!=='cut' ? .36 : .52;
      const after=batch[0].kind==='tap' ? .37 : .56;
      return n.end>a-before && n.time<b+after;
    });
    const skip=reason || (hits.some(n=>n.evo||relay(n))?'relais ou phrase déjà réservée':null);
    if(report)report.push({group,start:a,end:b,skip,contacts:batch[0].pair?2:1,
      simplification:batch[0].pair?null:twoLines.has(cue.evo)||twoHits.has(cue.evo)?'un contact':
        cue.evo==='bounce' && Number(hand)?'deux positions, même main':null,
      replaced:skip?[]:hits.map(n=>[n.time,n.end,n.side,n.kind,n.sourceId??n.source])});
    if(skip)continue;
    const blocked=new Set(hits);
    live=live.filter(n=>!blocked.has(n)).concat(batch);
  }
  const retained=new Set(live);
  for(const n of live)if(n.link && !retained.has(n.link))delete n.link;
  return live.sort((a,b)=>a.time-b.time);
}
