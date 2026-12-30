// SMF 0 and 1, common PPQ clock. Keep all times on the MIDI clock. The
// source rack applies the offset to master time when events are consumed.
export function parseMidi(arrayBuffer, sourceId, role) {
  const view = new DataView(arrayBuffer);
  let p = 0,
    end = view.byteLength;
  const check = valid => {
    if (!valid) throw Error('MIDI incomplet ou invalide.');
  };
  function read(length) {
    check(p + length <= end);
    let value = 0;
    for (let i = 0; i < length; i++) value = value * 256 + view.getUint8(p++);
    return value;
  }
  function variable() {
    let v = 0;
    for (let i = 0; i < 4; i++) {
      const n = read(1);
      v = v * 128 + (n & 127);
      if (n < 128) return v;
    }
    throw Error('Delta MIDI invalide.');
  }
  check(read(4) === 0x4d546864);
  const header = read(4);
  check(header >= 6);
  const format = read(2),
    tracks = read(2),
    ppq = read(2);
  if (format > 1 || ppq >= 32768 || !ppq) throw Error('Utilise un MIDI 0 ou 1 avec une base de temps PPQ.');
  check(tracks && (format || tracks === 1));
  p = header + 8;
  const messages = [];
  let last = 0;
  for (let track = 0; track < tracks; track++) {
    end = view.byteLength;
    check(read(4) === 0x4d54726b);
    const length = read(4);
    end = p + length;
    check(end <= view.byteLength);
    let tick = 0,
      status;
    while (p < end) {
      tick += variable();
      const byte = read(1);
      if (byte < 128) {
        check(status && status < 240);
        p--;
      } else status = byte;
      if (status === 255) {
        const type = read(1),
          n = variable();
        if (type === 81 && n === 3) {
          const us = read(3);
          check(us > 0);
          messages.push({ tick, us });
        } else if (type === 88 && n === 4) {
          const meter = read(1),
            denominator = 2 ** read(1);
          messages.push({ tick, meter, denominator });
          p += 2;
        } else p += n;
      } else if (status === 240 || status === 247) {
        const n = variable();
        p += n;
      } else {
        check(status < 240);
        const kind = status >> 4,
          channel = status & 15;
        const a = read(1),
          b = [12, 13].includes(kind) ? 0 : read(1);
        check(a < 128 && b < 128);
        if ([8, 9, 14].includes(kind)) messages.push({ tick, channel, track, kind, a, b });
      }
      check(p <= end && messages.length <= 500000);
    }
    last = Math.max(last, tick);
  }
  const events = [],
    tempo = [],
    signatures = [];
  const active = new Map(),
    bends = new Map();
  let bendSamples = 0;
  let time = 0,
    tick = 0,
    us = 500000;
  const round = x => Math.round(x * 10000) / 10000;
  for (const msg of messages.sort((a, b) => a.tick - b.tick)) {
    time += ((msg.tick - tick) * us) / (ppq * 1e6);
    tick = msg.tick;
    const t = round(time);
    if (msg.us) {
      us = msg.us;
      tempo.push({ time: t, bpm: round(6e7 / us) });
      continue;
    }
    if (msg.meter != null) {
      signatures.push({ time: t, meter: msg.meter, denominator: msg.denominator });
      continue;
    }
    const channel = msg.track * 16 + msg.channel;
    if (!active.has(channel)) active.set(channel, new Map());
    const voices = active.get(channel);
    if (msg.kind === 14) {
      const bend = (2 * (msg.b * 128 + msg.a - 8192)) / 8192;
      bends.set(channel, bend);
      for (const queue of voices.values())
        for (const n of queue) {
          check(++bendSamples <= 500000);
          if (n.contour.length < 2048) n.contour.push({ time: t, pitch: round(n.pitch + bend) });
        }
      continue;
    }
    const pitch = msg.a;
    if (msg.kind === 9 && msg.b) {
      const intensity = round(msg.b / 127);
      const event = {
        sourceId,
        role,
        pitch,
        time: t,
        end: t,
        intensity,
        importance: intensity,
        confidence: 1,
        channel: msg.channel,
        track: msg.track,
      };
      events.push({ ...event, type: 'onset', kind: role });
      const note = { ...event, type: 'note', contour: [{ time: t, pitch: round(pitch + (bends.get(channel) || 0)) }] };
      if (!voices.has(pitch)) voices.set(pitch, []);
      check(voices.get(pitch).length < 256);
      voices.get(pitch).push(note);
    } else {
      const n = voices.get(pitch)?.shift();
      if (n && t > n.time) {
        n.end = t;
        n.articulation = t - n.time >= 0.45 ? 'sustained' : 'short';
        events.push(n);
      }
    }
  }
  if (!events.length) throw Error('Ce MIDI ne contient aucune attaque de note.');
  const counts = new Map();
  events.sort((a, b) => a.time - b.time || a.pitch - b.pitch);
  for (const n of events) {
    const key = sourceId + ':' + n.type + ':' + Math.round(n.time * 10000);
    counts.set(key, (counts.get(key) || 0) + 1);
    n.id = key + ':' + counts.get(key);
  }
  return { events, duration: round(time + ((last - tick) * us) / (ppq * 1e6)), tempo, signatures, sampleRate: null };
}
