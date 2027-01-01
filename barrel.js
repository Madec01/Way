// The roll belongs to the stage, never to the hit plane. Once launched,
// complete the turn even when the thumb lets go or taps with the other hand.
export function barrelWorld(track){
  return track==='boss1'||track==='attraction2'||track==='myboy'||track==='roboticdancebattle';
}
export function ribbonAngle(notes,t){
  let angle=0,first=Infinity;
  for(const n of notes){
    if(n.time>t)break;
    if(n.kind!=='flow'||n.evo==='breach'||n.end<=t||!Number.isFinite(n.down)||n.down>=first)continue;
    const start=Math.max(n.time,n.down),span=n.end-start;
    if(span<=0)continue;
    first=n.down;
    const u=Math.max(0,(t-start)/span);
    const sign=n.duet==='twin'?1:n.side;
    angle=sign*(span>=2.55?2*Math.PI*u*u*(3-2*u):Math.min(1.45,span*.82)*Math.sin(Math.PI*u)**2);
  }
  return angle;
}
export function cameraMode(global,local){
  if(global==='immersive'||global==='off'||global==='stable')return global;
  return local && local!=='auto'?local:global;
}

// Both the Atelier and the player use the full chart to reserve the drop.
// A preview only sends nearby heads to the rasterizer, which is too late
// to decide whether to start a second turn.
export function ribbonCues(notes,fx){
  const flows=notes.filter(n=>n.kind==='flow' && n.evo!=='breach' && n.end-n.time>=2.55);
  return fx.map(f=>f.type==='drop' && flows.some(n=>f.time>=n.time-6 && f.time<n.end)
    ? {...f,ribbonRoll:true} : f);
}
