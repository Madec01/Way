// Boss 1 • visual controls only. V75 retains the bass, drums and brass mechanics.
const prepared = new WeakMap();
const channels = ['strings','pitch','keyboard','voice','synth','deploy','answer','leadPitch'];

function decode(data) {
  const size = Math.ceil(data.hz * data.duration);
  if (data.version !== 1 || data.hz !== 25 || size < 2) throw Error('Format de la cité incompatible');
  const curves = {};
  for (const key of channels) {
    const bytes = atob(data.channels[key]);
    if (bytes.length !== size) throw Error('Signal incomplet • ' + key);
    curves[key] = Uint8Array.from(bytes, c => c.charCodeAt(0));
  }
  // Integrate in master time once. Interpolate before wrapping the phase, including on seeks.
  const turns = new Float32Array(size);
  for (let i=1; i<size; i++) {
    turns[i] = turns[i-1] + curves.synth[i] * (.082 + .19 * curves.leadPitch[i]/255) / (255*data.hz);
  }
  const score = {size,curves,turns};
  prepared.set(data,score);
  return score;
}

const ease = (t,a,b)=>{
  const u = Math.max(0,Math.min(1,(t-a)/(b-a)));
  return u*u*(3-2*u);
};

// A conductor's stroke is a whole phrase. Lead-in, ictus at 80% of the
// authored Blender clip, and rebound. Both ends of the clip are the rest pose.
export const strokes = [
  // String and brass introduction, ensemble entry.
  18.7549,22.49,
  // Brass response, timpani pair, string ascent, last brass phrase.
  92.5832,96.3066,99.9944,104.0725,107.3539,
  // Voice and bass join, then the roll opens the avenue.
  111.0724,114.7706,118.4579,122.15
];

function baton(t) {
  let previous = 15.1;
  for (const accent of strokes) {
    const start = Math.max(previous+.69,accent-2.85);
    if (t < start) return 0;
    if (t < accent) return .8*(t-start)/(accent-start);
    if (t < accent+.68) return .8+.2*(t-accent)/.68;
    previous=accent;
  }
  return 0;
}

export function cityScore(data,t,live) {
  const {size,curves,turns} = prepared.get(data) ?? decode(data);
  t = Math.min(data.duration,Math.max(0,t));
  const frame = Math.min(size-1,t*data.hz);
  const i = Math.min(size-2,Math.floor(frame)), u = frame-i;
  const sample = row => row[i]+(row[i+1]-row[i])*u;
  const pose = {};
  for (const key of channels) pose[key]=sample(curves[key])/255;
  if (live) {
    pose.synth *= live[2] ?? 1;
    pose.keyboard *= live[3] ?? 1;
    pose.strings *= live[4] ?? 1;
    pose.deploy *= live[4] ?? 1;
    pose.voice *= live[5] ?? 1;
  }
  pose.spin = sample(turns)%1;
  pose.wake = ease(t,16.9109,22.49)*(1-ease(t,24.6147,26.17)) + ease(t,88.89,92.5832);
  pose.reveal = ease(t,20.5982,22.49)*(1-ease(t,23.5,26.17)) + ease(t,120.2969,122.15);
  pose.conduct = baton(t);
  return pose;
}
