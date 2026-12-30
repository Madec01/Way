// Final Battle Drop • sample an instrument pose at any absolute master timestamp.
// Compile once into typed arrays. No audio decoding and no running frame clock.
const cached = new WeakMap();
const channels = ['bass','brass','strings','piano','synth','air','woodwind','melody','percussion'];

function prepare(data) {
  const size = Math.ceil(data.hz * data.duration);
  if (data.version !== 1 || data.hz !== 25 || size < 2) throw Error('Partition de décor incompatible');
  const curves = {};
  for (const key of channels) {
    const bytes = atob(data.channels[key]);
    if (bytes.length !== size) throw Error('Courbe incomplète • ' + key);
    const values = curves[key] = new Uint8Array(size);
    for (let i=0; i<size; i++) values[i] = bytes.charCodeAt(i);
  }
  // Integrate the mechanical rates in advance. Units are turns, left unwrapped
  // to interpolate across revolutions and permit playback in either direction.
  const gear = new Float32Array(size), spin = new Float32Array(size);
  const step = 1 / (data.hz * 255);
  for (let i=1; i<size; i++) {
    gear[i] = gear[i-1] + step * curves.percussion[i] * .18;
    spin[i] = spin[i-1] + step * curves.synth[i] * (.045 + .07 * curves.melody[i] / 255);
  }
  const score = { curves, gear, spin, size };
  cached.set(data, score);
  return score;
}

export function sacredScore(data, t) {
  const {curves, gear, spin, size} = cached.get(data) ?? prepare(data);
  const frame = Math.min(size-1, Math.max(0, t * data.hz));
  const i = Math.min(size-2, Math.floor(frame)), u = frame - i;
  const pose = {
    gear: gear[i] + u * (gear[i+1] - gear[i]),
    spin: spin[i] + u * (spin[i+1] - spin[i]),
  };
  for (const key of channels) {
    const c = curves[key];
    pose[key] = (c[i] + u * (c[i+1] - c[i])) / 255;
  }
  return pose;
}
