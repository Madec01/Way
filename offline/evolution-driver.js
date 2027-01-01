// Validation only. This file is never imported by the player or the service worker.
import { target, directionAngle } from '../orbs.js';
import { evoAngle, dropAt, lockAt, evoMarkers } from '../evo.js';

export function perfectInputs(notes, w, h, hz = 60) {
  const events = [];
  let id = 0;
  for (const n of notes) {
    id++;
    const at = t => target(w, h, n, t);
    const add = (type,t,{x,y}=at(t)) => events.push({type,t,id,x,y,side:n.side,n});
    const stroke = (t,a) => {
      const d = Math.max(14,.045 * Math.min(w,h));
      const {x,y} = at(t);
      const p = scale => ({x:x+d*Math.cos(a)*scale, y:y+d*Math.sin(a)*scale});
      add('move',t,p(1.05));
      add('move',t+.013,p(1.72));
      add('up',t+.018,p(1.72));
    };
    if (n.kind === 'cut') {
      add('down', n.time-.033,at(n.time));
      stroke(n.time,n.evo ? evoAngle(n) : directionAngle(n.direction));
      continue;
    }
    add('down',n.time);
    if (n.kind === 'tap') {
      add('up',n.time+.045,at(n.time));
      continue;
    }
    const finish = n.finishDirection ? n.end-.024 : n.end;
    const points = new Set([finish]);
    if (n.evo === 'breach') {
      points.add(lockAt(n)); points.add(dropAt(n));
    } else if (n.evo && n.kind === 'flow') {
      for (const mark of evoMarkers(n)) if (mark<finish) points.add(mark);
    }
    for (let i=1; n.time+i/hz < finish; i++) points.add(n.time+i/hz);
    for (const t of [...points].sort((a,b)=>a-b)) add('move',t);
    if (n.finishDirection) stroke(n.end,directionAngle(n.finishDirection));
    else add('up',n.end);
  }
  return events.sort((a,b)=>a.t-b.t);
}

export function drive(session,{type,t,id,x,y,side},w,h) {
  if (type === 'down') return session.press(side,t,id,x,y,Math.min(w,h)*.128,{width:w,height:h},t);
  session.move(id,t,x,y,Math.max(14,.045*Math.min(w,h)));
  if (type === 'up') session.release(id,t);
}
