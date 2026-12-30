// LIVE uses one audio clock, independent gain automation and no media elements.
const bands = [
  { id: 'low', name: 'Graves' },
  { id: 'mid', name: 'Médiums' },
  { id: 'high', name: 'Aigus' },
];
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const hash = async bytes =>
  Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), n => n.toString(16).padStart(2, '0')).join('');

export function verifyLive(pack, audio) {
  if (
    pack.version !== 1 ||
    pack.master !== audio.sha256 ||
    !(pack.gain > 0 && pack.gain <= 1.5) ||
    pack.sampleRate !== 48000 ||
    !Number.isInteger(pack.frames) ||
    Math.abs(pack.frames / pack.sampleRate - audio.duration) > 0.01 ||
    !Array.isArray(pack.groups) ||
    !pack.groups.length ||
    new Set(pack.groups.map(g => g.id)).size !== pack.groups.length
  )
    throw Error('Pack LIVE incompatible avec le master.');
  for (const g of pack.groups) {
    if (!g.clips?.length) throw Error('Groupe LIVE vide.');
    let last = 0;
    for (const c of g.clips) {
      if (
        !/^[a-z]+-\d+\.ogg$/.test(c.file) ||
        !/^[a-f0-9]{64}$/.test(c.sha256) ||
        !Number.isInteger(c.start) ||
        !Number.isInteger(c.frames) ||
        c.frames <= 0 ||
        c.start < last ||
        c.start + c.frames > pack.frames
      )
        throw Error('Segment LIVE invalide.');
      last = c.start + c.frames;
    }
  }
}

async function unpack(level, progress, signal) {
  const root = 'tracks/boss1/live/';
  async function get(file) {
    const response = await fetch(root + file, { signal });
    if (!response.ok) throw Error('Pack LIVE indisponible. Vérifie la connexion.');
    return response;
  }
  progress('Vérification du mix');
  const bytes = await (await get('manifest.json')).arrayBuffer();
  const pack = JSON.parse(new TextDecoder().decode(bytes));
  verifyLive(pack, level.audio);
  pack.signature = pack.master + '.' + (await hash(bytes));
  // Decode off the playback graph. A 32 kHz buffer retains stereo at 2/3
  // of native PCM memory. Process one file at a time to cap temporary memory.
  const decoder = new OfflineAudioContext(2, 1, navigator.deviceMemory <= 4 ? 24000 : 32000);
  for (const [i, g] of pack.groups.entries()) {
    progress(g.name + ' · ' + (i + 1) + ' / ' + pack.groups.length);
    for (const clip of g.clips) {
      const file = await (await get(clip.file)).arrayBuffer();
      if ((await hash(file)) !== clip.sha256) throw Error('Empreinte invalide · ' + g.name);
      clip.buffer = await decoder.decodeAudioData(file);
      signal?.throwIfAborted();
      if (Math.abs(clip.buffer.duration - clip.frames / pack.sampleRate) > 0.001) throw Error('Décodage décalé · ' + g.name);
    }
  }
  return pack;
}

// Piecewise-linear AudioParam model, including ramps scheduled in the future.
// A later command replaces only events at and after its target time.
export function automation(points, time) {
  if (time >= points.at(-1).time) return points.at(-1).value;
  let prev = points[0];
  for (const next of points) {
    if (next.time > time) {
      if (!next.ramp || time <= prev.time) return prev.value;
      return prev.value + ((next.value - prev.value) * (time - prev.time)) / (next.time - prev.time);
    }
    prev = next;
  }
  return prev.value;
}

function ramp(track, now, time, seconds, value) {
  let events = track.events;
  const start = automation(events, time);
  const parameter = track.gain?.gain;
  const replacing = events.at(-1).time >= time;
  const crossing = replacing && events.find(e => e.time >= time)?.ramp;
  if (parameter) {
    if (parameter.cancelAndHoldAtTime) parameter.cancelAndHoldAtTime(time);
    else {
      parameter.cancelScheduledValues(time);
      if (crossing) parameter.linearRampToValueAtTime(start, time);
    }
    parameter.setValueAtTime(start, time);
    parameter.linearRampToValueAtTime(value, time + seconds);
  }
  if (replacing) events = events.filter(e => e.time < time);
  while (events.length > 1 && events[1].time <= now) events.shift();
  events.push({ time, value: start, ramp: !!crossing }, { time: time + seconds, value, ramp: true });
  track.events = events;
}

// Continuous soft knee only above 0.80, bounded at 0.96. No compressor
// lookahead or change in judgement time. Scale before the WaveShaper to
// preserve over-range peaks through the [-1,1] transfer table.
function output(ctx, destination, level) {
  const bus = ctx.createGain(),
    guard = ctx.createWaveShaper();
  bus.gain.value = level / 3;
  const curve = new Float32Array(8193);
  for (let i = 0; i < curve.length; i++) {
    const x = (i / 4096 - 1) * 3;
    curve[i] = Math.abs(x) <= 0.8 ? x : Math.sign(x) * (0.8 + 0.16 * Math.tanh((Math.abs(x) - 0.8) / 0.16));
  }
  guard.curve = curve;
  bus.connect(guard);
  guard.connect(destination);
  return { bus, guard };
}

// Complementary bands from one source. At unity gain the two subtractions
// cancel the filters exactly, preserving the master waveform and phase.
function split(ctx, voice, tracks) {
  function lowpass(hz) {
    const node = ctx.createBiquadFilter();
    node.type = 'lowpass';
    node.frequency.value = hz;
    node.Q.value = -3;
    voice.connect(node);
    return node;
  }
  function subtract(node, track) {
    const inverse = ctx.createGain();
    inverse.gain.value = -1;
    node.connect(inverse);
    inverse.connect(track.gain);
  }
  const low = lowpass(210),
    mid = lowpass(2700);
  low.connect(tracks[0].gain);
  mid.connect(tracks[1].gain);
  subtract(low, tracks[1]);
  voice.connect(tracks[2].gain);
  subtract(mid, tracks[2]);
}

export async function loadLive(ctx, level, masterBuffer, progress = () => {}, destination = ctx.destination, signal, files = []) {
  const pack = ['attraction2','finalbattle'].includes(level.track) && files.length
    ? await (await import('./attraction.js')).personalPack(level,files,progress,signal)
    : level.track === 'boss1' ? await unpack(level, progress, signal) : null;
  const groups = (pack?.groups ?? bands).map(({ id, name }) => ({ id, name }));
  const tracks = groups.map(() => ({ events: [{ time: 0, value: 1 }] }));
  const graph = output(ctx, destination, pack?.gain ?? 1);
  const samples = new Float32Array(512),
    readings = groups.map(() => 0);
  let sources = [],
    envelope = null,
    disposed = false;
  function set(values, seconds = 0.08, when = ctx.currentTime) {
    if (disposed) return;
    if (
      values.length !== tracks.length ||
      !Number.isFinite(when) ||
      !Number.isFinite(seconds) ||
      !values.every(Number.isFinite)
    )
      throw Error('Paramètres LIVE invalides.');
    const now = ctx.currentTime;
    tracks.forEach((t, i) =>
      ramp(t, now, Math.max(now, when), Math.max(envelope ? 0.012 : 0, seconds), clamp(values[i], 0, 1.35))
    );
  }
  function stop() {
    const now = ctx.currentTime;
    if (envelope) {
      const gain = envelope.gain;
      const level = gain.value;
      gain.cancelScheduledValues(now);
      gain.setValueAtTime(level, now);
      gain.linearRampToValueAtTime(0, now + 0.012);
      for (const src of sources) src.stop(now + 0.013);
      sources = [];
      envelope = null;
    }
    for (const t of tracks) {
      t.events = [{ time: 0, value: automation(t.events, now) }];
      t.gain = t.analyser = null;
    }
    readings.fill(0);
  }
  function play(when, offset = 0) {
    if (disposed) throw Error('Mix fermé.');
    if (!Number.isFinite(when) || !Number.isFinite(offset)) throw Error('Temps LIVE invalide.');
    if (envelope) stop();
    envelope = ctx.createGain();
    envelope.gain.value = 0;
    envelope.gain.setValueAtTime(0, when);
    envelope.gain.linearRampToValueAtTime(1, when + 0.014);
    envelope.connect(graph.bus);
    for (const t of tracks) {
      t.gain = ctx.createGain();
      t.gain.gain.value = automation(t.events, when);
      t.gain.gain.setValueAtTime(t.gain.gain.value, when);
      for (const e of t.events)
        if (e.time > when) {
          if (e.ramp) t.gain.gain.linearRampToValueAtTime(e.value, e.time);
          else t.gain.gain.setValueAtTime(e.value, e.time);
        }
      t.analyser = ctx.createAnalyser();
      t.analyser.fftSize = samples.length;
      t.gain.connect(t.analyser);
      t.analyser.connect(envelope);
    }
    function source(buffer) {
      const voice = ctx.createBufferSource();
      voice.buffer = buffer;
      sources.push(voice);
      return voice;
    }
    // Never connect the master alongside the stems.
    if (pack)
      pack.groups.forEach((group, i) => {
        for (const clip of group.clips) {
          const dt = clip.start / pack.sampleRate - offset;
          if (dt + clip.buffer.duration <= 0) continue;
          const voice = source(clip.buffer);
          voice.connect(tracks[i].gain);
          voice.start(when + Math.max(dt, 0), Math.max(-dt, 0));
        }
      });
    else if (offset < masterBuffer.duration) {
      const voice = source(masterBuffer);
      split(ctx, voice, tracks);
      voice.start(when + Math.max(0, -offset), Math.max(0, offset));
    }
  }
  function meters() {
    tracks.forEach((t, i) => {
      if (!t.analyser) return;
      t.analyser.getFloatTimeDomainData(samples);
      let energy = 0;
      for (const s of samples) energy += s * s;
      readings[i] = Math.min(
        1,
        Math.sqrt(energy / samples.length) * ({ lead: 20, air: 12, keys: 10, strings: 12 }[groups[i].id] ?? 6)
      );
    });
    return readings;
  }
  function dispose() {
    if (disposed) return;
    stop();
    disposed = true;
    if (pack) for (const g of pack.groups) for (const c of g.clips) c.buffer = null;
    masterBuffer = null;
    // Allow the stop fade to finish before breaking the last output link.
    setTimeout(() => {
      graph.bus.disconnect();
      graph.guard.disconnect();
    }, 80);
  }
  return {
    groups,
    entrances: pack?.groups.map(g => g.clips[0].start / pack.sampleRate),
    play,
    stop,
    set,
    meters,
    dispose,
    stems: !!pack,
    signature: pack?.signature ?? level.audio.sha256 + '.bands1',
  };
}
