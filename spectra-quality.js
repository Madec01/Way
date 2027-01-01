export function profile(){
 const choice=globalThis.localStorage?.riftGraphics;
 return ['lite','standard','ultra'].includes(choice)?choice:'auto';
}
export function compact(){
 return ['lite','standard'].includes(profile()) ||
  (profile()==='auto' && (globalThis.navigator?.deviceMemory<=4 || globalThis.navigator?.hardwareConcurrency<=4));
}
// Adapt only on consecutive playback frames. Ignore seeks, menu stalls and pauses.
export function governor(choice,small){
 let level=choice==='lite'?0:choice==='ultra'?2:1,slow=0,fast=0,last;
 return t=>{
  const dt=t-last;last=t;
  if(choice!=='auto')return level;
  if(!(dt>0&&dt<.25)){slow=fast=0;return level}
  slow=dt>.038?slow+1:Math.max(0,slow-2);
  fast=dt<(small?.036:.020)?fast+1:Math.max(0,fast-4);
  if(slow>=14){level=Math.max(0,level-1);slow=fast=0}
  if(fast>=240){level=Math.min(small?1:2,level+1);slow=fast=0}
  return level;
 };
}
