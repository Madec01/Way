import { roles } from './layers.js';
export const stemRoles = Object.keys(roles).filter(k => !['master', 'flow', 'left', 'right'].includes(k));
export const guessRole = name => stemRoles.find(k => name.toLowerCase().includes(k)) || 'secondary';
const buffers = new Map();
export const localSource = src => buffers.get(src.sha256);
const featureCache = new WeakMap();
export function features(buffer) {
  if (featureCache.has(buffer)) return featureCache.get(buffer);
  const data = buffer.getChannelData(0),
    peaks = new Float32Array(Math.ceil(buffer.duration * 200));
  for (let i = 0; i < data.length; i += 3) {
    const j = Math.floor((i * 200) / buffer.sampleRate);
    peaks[j] = Math.max(peaks[j], Math.abs(data[i]));
  }
  const onset = peaks.map((v, i) => Math.max(0, v - (peaks[i - 1] || 0)));
  const info = { peaks, onset };
  featureCache.set(buffer, info);
  return info;
}
// Compare sparse transients at 5 ms resolution. A weak/periodic match is not proof of sync.
export function alignment(master, stem) {
  const a = features(master).onset,
    b = features(stem).onset;
  const indices = [];
  for (let i = 1; i < b.length; i++) if (b[i] > 0.003 && b[i] >= b[i - 1] && b[i] >= (b[i + 1] || 0)) indices.push(i);
  indices.sort((x, y) => b[y] - b[x]);
  indices.length = Math.min(800, indices.length);
  if (indices.length < 3) return { confidence: 0, offset: 0 };
  const scores = [];
  for (let lag = -400; lag <= 400; lag++) {
    let score = 0;
    for (const i of indices) score += b[i] * (a[i + lag] || 0);
    scores.push({ lag, score });
  }
  scores.sort((x, y) => y.score - x.score || Math.abs(x.lag) - Math.abs(y.lag));
  const best = scores[0],
    next = scores.find(s => Math.abs(best.lag - s.lag) > 3);
  return { offset: best.lag / 200, confidence: best.score ? 1 - next.score / best.score : 0 };
}
export function audioRate(bytes) {
  const v = new DataView(bytes);
  if (v.byteLength >= 28 && v.getUint32(0) === 0x52494646 && v.getUint32(8) === 0x57415645) return v.getUint32(24, true);
  return null;
}
export async function inspectSource(audio, master, file, known = []) {
  const bytes = await file.arrayBuffer();
  const sha256 = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), b =>
    b.toString(16).padStart(2, '0')
  ).join('');
  const stem = known.find(s => s.originalSha256 === sha256);
  if (stem) {
    const { alignAttraction } = await import('./attraction.js');
    buffers.set(stem.sha256, await alignAttraction(bytes, 24000));
    return stem;
  }
  const role = guessRole(file.name),
    id = sha256.slice(0, 20);
  const base = { id, role, instrument: file.name.replace(/\.[^.]+$/, ''), sha256, offset: 0, events: [] };
  if (/\.midi?$/i.test(file.name)) {
    const { parseMidi } = await import('./midi-import.js');
    return { ...base, ...parseMidi(bytes, id, role), midi: true };
  }
  const sampleRate = audioRate(bytes);
  const buffer = await audio.decodeAudioData(bytes);
  const match = alignment(master, buffer);
  buffers.set(sha256, buffer);
  return { ...base, sampleRate, duration: buffer.duration, match };
}
export function mergeAnalysis(sources, json, sha) {
  if (json.version !== 1 || json.audio?.sha256 !== sha || !Array.isArray(json.sources))
    throw Error('Empreinte du master ou analyse incompatible.');
  const result = [...sources];
  for (const item of json.sources) {
    if (
      !item.id ||
      !item.sha256 ||
      !Array.isArray(item.events) ||
      item.events.some(e => !e.id || !Number.isFinite(e.time) || !Number.isFinite(e.confidence))
    )
      throw Error('Analyse de source invalide.');
    const match = result.find(s => s.sha256 === item.sha256);
    if (result.some(s => s.id === item.id && s !== match)) throw Error('Empreinte incompatible pour ' + item.id);
    const id = match?.id ?? item.id;
    const source = {
      ...item,
      id,
      offset: match?.adjusted ? match.offset : Number(item.offset) || 0,
      adjusted: match?.adjusted,
      match: match?.match ?? item.match,
      events: item.events.map(e => ({ ...e, sourceId: id })),
    };
    if (match) result[result.indexOf(match)] = source;
    else result.push(source);
  }
  return result;
}
export function monitorSources(audio, clock) {
  let playing = [];
  function stop() {
    for (const voice of playing) {
      voice.stop();
      voice.disconnect();
    }
    playing = [];
  }
  function play(sources, position, loop) {
    stop();
    const selected = sources.filter(s => s.listen && localSource(s));
    if (!selected.length) return;
    clock.source.disconnect();
    for (const source of selected) {
      const original = localSource(source);
      const voice = audio.createBufferSource();
      // Pad a loop only if it crosses a boundary of the actual stem.
      let offset = source.offset;
      if (loop && (loop.start < offset || loop.end - offset > original.duration)) {
        const padded = audio.createBuffer(
          original.numberOfChannels,
          Math.ceil(loop.end * original.sampleRate),
          original.sampleRate
        );
        const i = Math.round(offset * original.sampleRate);
        for (let ch = 0; ch < original.numberOfChannels; ch++) {
          if (i < padded.length)
            padded.copyToChannel(original.getChannelData(ch).subarray(Math.max(0, -i)), ch, Math.max(0, i));
        }
        voice.buffer = padded;
        offset = 0;
      } else voice.buffer = original;
      if (loop) {
        voice.loop = true;
        voice.loopStart = loop.start - offset;
        voice.loopEnd = loop.end - offset;
      }
      voice.connect(clock.music);
      const now = Math.max(position, audio.currentTime - clock.origin);
      voice.start(clock.origin + Math.max(offset, now), Math.max(0, now - offset));
      playing.push(voice);
    }
  }
  return { play, stop };
}
