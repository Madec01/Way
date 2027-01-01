// Screen-space geometry shared by the workshop, renderer and contact integrator.
export const names = {}, tips = {};
names.flowPulse = 'Flow Pulse'; tips.flowPulse = 'Suis les losanges';
names.orbital = 'Flow Orbital'; tips.orbital = 'Tourne dans le sens indiqué';
names.vibrato = 'Flow Vibrato'; tips.vibrato = 'Alterne sans lâcher';
names.free = 'Flow Libre'; tips.free = 'Relie les cibles à ta façon';
names.magnetic = 'Flow Magnétique'; tips.magnetic = 'Rapproche puis écarte';
names.wave = 'Flow Wave'; tips.wave = 'Fais onduler les deux rubans';
names.cross = 'Cross'; tips.cross = 'Balaie les deux flèches';
names.pulse = 'Pulse'; tips.pulse = 'Retape sur chaque anneau';
names.bounce = 'Bounce'; tips.bounce = 'Rattrape chaque rebond';
names.charge = 'Charge'; tips.charge = 'Maintiens puis relâche sur l’impact';
names.impact = 'Impact'; tips.impact = 'Frappe les deux moitiés';
names.breach = 'RIFT Breach'; tips.breach = 'Rapproche, maintiens, déchire';
const clamp = x => Math.max(0, Math.min(1,x));
export const dropAt = n => n.drop ?? n.end-.34;
export const lockAt = n => n.time+.45*(dropAt(n)-n.time);
const angles = {left:180,right:0,up:-90,down:90,'up-left':-135,'up-right':-45,'down-left':135,'down-right':45};
export const evoAngle = n => angles[n.direction]*Math.PI/180;
const defaults = new WeakMap();
export function evoMarkers(n) {
  if (n.marks?.length && (n.evo!=='free' || n.end-n.marks.at(-1)<=.25)) return n.marks;
  if (!defaults.has(n)) {
    const count = n.evo==='magnetic'?2:4;
    defaults.set(n,n.marks?.length ? [...n.marks,n.end] :
      Array.from({length:count},(_,i)=>n.time+(n.end-n.time)*(i+1)/count));
  }
  return defaults.get(n);
}
export function evoCenter(w,h,n) {
  const v=Math.min(w,h), inset=Math.min(.25*w,.48*v);
  return {x:n.side<0?inset:w-inset,y:.68*h,r:.096*v};
}
export function evoTarget(w,h,n,t=n.time) {
  const p=evoCenter(w,h,n), s=n.side, a=Math.min(w,h)*(n.thumb||.87);
  const u=clamp((t-n.time)/Math.max(.001,n.end-n.time));
  let x=0,y=0;
  if(n.evo==='orbital'){
    const theta=2*Math.PI*(n.turns||.5)*u-Math.PI/2, radius=n.spiral?.1+.045*u:.135;
    x=radius*Math.cos(theta); y=radius*Math.sin(theta);
  } else if(n.evo==='breach'){
    const push=clamp((t-n.time)/(lockAt(n)-n.time));
    x=s*(.14*Math.cos(push*Math.PI)+.28*clamp((t-dropAt(n))/.22));
  } else if(n.evo==='bounce'){
    y=n.index%2?-.092:.092; x=(n.index%2?.063:-.063)*s;
  } else if(n.evo==='flowPulse'){
    y=.17-.34*u; x=-s*.058*Math.sin(Math.PI*u);
  } else if(n.evo==='wave'||n.evo==='magnetic'||n.evo==='vibrato'||n.evo==='free'){
    const marks=evoMarkers(n);
    let i=0;
    while(i<marks.length && marks[i]<=t)i++;
    const start=i?marks[i-1]:n.time;
    const phase=i+(i===marks.length?0:clamp((t-start)/(marks[i]-start)));
    const swing=Math.cos(Math.PI*phase);
    if(n.evo==='magnetic')x=s*.14*swing;
    if(n.evo==='wave'){y=.128*swing*(n.parallel?1:s);x=s*(u-.5)*.11;}
    if(n.evo==='vibrato'){
      x=.106*swing;y=.103-.206*u;
      if(n.vertical)[x,y]=[y,x];
    }
    if(n.evo==='free'){x=s*.116*swing;y=.142-.284*phase/marks.length;}
  }
  p.x+=x*a; p.y+=y*a;
  return p;
}
