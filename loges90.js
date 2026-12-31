// Pitches, pressure and rotation enter from the master in gallery space.
// User actions never enter this function.
const sat = x => Math.max(0, Math.min(1, x || 0));
export function galleryPose(name, flip, fan, keys, bass, hit, air, time) {
  const state = {flip:sat(flip), fan:sat(fan), breath:sat(bass), ratchet:sat(hit),
    cloth:sat(air), split:sat(fan), pressure:sat(.7*bass+.3*hit)};
  for(let i=0;i<12;i++){
    const current=sat(keys?.[i]);
    state['note'+i]=current;
  }
  return state;
}

// Front edge of the vertical jamb, in panel space, before mounting on a wall.
// Its hinge is independent of the fan. Match Blender's baked affine samples
// instead of applying an analytic rotation to an interpolated panel.
const clip = Array.from({length:25},(_,i)=>{
  const angle=i*Math.PI/24,round=v=>Math.round(v*1e5)/1e5;
  return [round(.5+3.51*Math.sin(angle)),round(Math.cos(angle)),round(Math.sin(angle))];
});
export function cornice(shift,fan,side=-1){
  const u=sat(shift)*24,i=Math.min(23,Math.floor(u)),f=u-i;
  const a=clip[i],b=clip[i+1],z=side*3.69,x=.82-.55/2-.5;
  const origin=a[0]+f*(b[0]-a[0]),c=a[1]+f*(b[1]-a[1]),s=a[2]+f*(b[2]-a[2]);
  return [origin+c*x+s*z,0,c*z-s*x];
}
