// The roll belongs to the stage, never to the hit plane. Once launched,
// complete the turn even when the thumb lets go or taps with the other hand.
export function barrelWorld(track){
  return track==='boss1'||track==='attraction2';
}
export function ribbonAngle(notes,t){
  let angle=0,first=Infinity;
  for(const n of notes){
    if(n.time>t)break;
    if(n.kind!=='flow'||n.end<=t||!Number.isFinite(n.down)||n.down>=first)continue;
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
