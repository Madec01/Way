// Final Battle Drop only. Source times in instruments.json + MIDI offset,
// thinned to distinct attacks at least 410 ms apart.
const attacks = new Map([
  [7865, [79.0831,79.5213,80.5159,81.0627,82.6099,83.0466]],
  [11573, [116.1511,116.594,117.0365,117.4744,117.9171,118.3591,118.8025,119.2401,119.6823]],
  [14222, [142.7081,143.1514,143.5939,144.0315,144.4741,144.9165,145.3598,145.7966,146.2396]]
]);
const clamp = x => Math.min(1,Math.max(0,x));
const tau = 2*Math.PI;
export function arrangeFinal(notes) {
  for (const n of notes) {
    if (n.kind !== 'flow' || !n.path) continue;
    const key = Math.round(n.time*100);
    const twin = n.duet==='twin' && notes.some(a=>a.side===-n.side && a.duet==='twin' && a.time===n.time && a.end===n.end);
    if (!twin && n.duet==='twin') n.duet='single';
    n.figure = twin ? (key===17308?'fusion':'mirror')
      : n.duet==='pass'||n.duet==='receive' ? 'relay'
      : [2900,9319,20212].includes(key) ? 'orbit'
      : attacks.has(key) ? 'pulse'
      : [23044,15020,5570].includes(key) ? 'release' : 'wave';
    n.accents = (attacks.get(key)??[]).filter(t=>t<n.end-.1);
    n.flowAxis=true;
  }
}

// A physical circle on both orientations. Reserve the centre seam for
// light, so two real thumbs need never touch or switch pointer ownership.
export function figurePoint(w,h,n,t,r) {
  const v=Math.min(w,h), side=n.side, u=clamp((t-n.time)/(n.end-n.time));
  const size=Math.min(1,n.thumb||.87), a=v*size;
  const edge=Math.min(w*.25,v*.48);
  const reach=Math.min(w*.25-v*.08,v*.34)*size;
  let x=edge, y=.68*h;
  switch(n.figure) {
    case 'orbit': {
      const radius=.157*a, theta=tau*u;
      x+=radius*Math.sin(theta);
      y+=radius*Math.cos(theta);
      break;
    }
    case 'mirror':
      x+=reach*.78*Math.cos(tau*u);
      y+=.146*a*Math.cos(Math.PI*u);
      break;
    case 'fusion':
      x+=reach*(1-Math.cos(Math.PI*u))*.5;
      y-=.105*a*Math.sin(Math.PI*u);
      break;
    case 'relay': {
      const f=n.duet==='pass'?u:1-u;
      x+=reach*f;
      y+=.14*a*Math.cos(Math.PI*f);
      break;
    }
    case 'release':
      x+=reach*.65*Math.sin(Math.PI*u);
      y+=.17*a*(1-2*u*u*u);
      break;
    default: {
      const down=n.path.at(-1).y>n.path[0].y?1:-1;
      x+=.085*a*Math.sin(tau*u);
      y+=down*.17*a*(2*u-1);
    }
  }
  return {x:side<0?x:w-x,y,r};
}

export const prompts={
  wave:'VAGUE · SUIS LE RUBAN',orbit:'ORBIT · FAIS LE TOUR',
  fusion:'FUSION · RAPPROCHE',mirror:'MIROIR · DEUX POUCES',
  pulse:'PULSE · GARDE LE CONTACT',release:'LIBÈRE VERS LE HAUT',
  relay:'RELAIS'
};

// Apply only to the playable copy after hand assignment. Keep the advanced
// arrangements available to authoring tools, out of the default experience.
export function cardinalFlows(notes, span = .87) {
  const twins = new Map();
  let vertical = 0, horizontal = 'right';
  for (const n of notes) {
    if (n.kind !== 'flow' || !n.path?.length) continue;
    const a = n.path[0], b = n.path.at(-1);
    const dx = (b.x-a.x) * (n.hand && n.hand !== Math.sign(a.x-.5) ? -1 : 1);
    const dy = b.y-a.y;
    let axis = ['left','right','up','down'].includes(n.flowAxis) ? n.flowAxis
      : Math.abs(dx)*1.64 > Math.abs(dy)*.68 ? (dx<0?'left':'right')
      : dy>0?'down':'up';
    // Horizontal hand-offs continue in the same direction across the seam.
    if (n.duet==='pass') axis=n.side<0?'right':'left';
    if (n.duet==='receive') axis=n.side<0?'left':'right';
    // Long runs of similar vertical phrases get a lateral answer.
    // Count simultaneous starts once, so both thumbs keep the same cue.
    const pair = n.duet==='twin' || n.duet==='mirror';
    if (!pair || !twins.has(n.time)) {
      if (!n.flowAxis && (axis==='up'||axis==='down') && vertical>=2) {
        axis=horizontal;
        horizontal=horizontal==='right'?'left':'right';
      }
      vertical=axis==='up'||axis==='down'?vertical+1:0;
    }
    if (pair) {
      axis=twins.get(n.time) ?? axis;
      twins.set(n.time,axis);
    }
    const x = Number(axis==='right')-Number(axis==='left');
    const y = Number(axis==='down')-Number(axis==='up');
    // Invert the two scale factors in target() so both axes have equal
    // physical length on phones. Bound reach and speed for short phrases.
    const half = Math.min(.113, .16*(n.end-n.time));
    const point = (time,sign) => ({
      time, x:(n.side < 0 ? .25 : .75)+sign*x*half/1.64, y:.575+sign*y*half/.68
    });
    n.path=[point(n.time,-1),point(n.end,1)];
    n.flowAxis=axis;
    n.thumb=span;
    n.straight=true;
    delete n.figure;
    delete n.finishDirection;
  }
}
