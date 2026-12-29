// Each clip owns [at, until) on the shared clock, with a little audio
// on either side of the boundary for the crossfade.
function phrase(level, round) {
  const { beats, fx, notes } = level;
  const length = [24, 16, 32][round];
  const focus = [0.17, 0.48, 0.77][round] * level.audio.duration;
  const drops = fx.filter(f => f.type === 'drop');
  let best = -Infinity,
    first;
  for (let i = 4; i + length + 4 < beats.length; i += 4) {
    const start = beats[i],
      end = beats[i + length];
    if (Math.abs(start - focus) > level.audio.duration * 0.21) continue;
    const gestures = notes.filter(n => n.time >= start + 0.9 && n.end < end - 0.65);
    if (!gestures.length) continue;
    const drop = drops.some(e => e.time >= start && e.time <= end - 1);
    const broken = notes.filter(n => (n.time < start && n.end > start) || (n.time < end && n.end > end)).length;
    const score = (drop ? 7 : 0) + Math.min(7, gestures.length * 0.45) - broken * 1.5 - Math.abs(start - focus) * 0.19;
    if (score > best) {
      best = score;
      first = i;
    }
  }
  if (first == null) throw Error('Phrase introuvable');
  return { from: beats[first], to: beats[first + length] };
}
export function arrange(levels, mode) {
  const weave = mode === 'fusion';
  const order = weave ? [0, 1, 2, 1, 0, 2, 0, 1, 2] : [0, 1, 2];
  const clips = [],
    notes = [],
    beats = [],
    fx = [];
  let cursor = 0;
  for (const [i, index] of order.entries()) {
    const level = levels[index];
    const { from, to } = weave ? phrase(level, Math.floor(i / 3)) : { from: 0, to: level.music.duration };
    const prev = clips.at(-1);
    let fade = 0;
    if (prev) {
      if (weave) {
        const beat = 60 / Math.max(level.bpm, prev.level.bpm);
        fade = beat * (Math.abs(level.bpm - prev.level.bpm) < 3 ? 2 : 0.5);
      } else {
        // Use only the quiet lead-in and tail for the full-song transitions.
        fade = Math.max(
          0,
          Math.min(1.05, (level.notes[0].time - 0.5) / 2, (prev.to - prev.level.notes.at(-1).end - 0.45) / 2)
        );
        cursor -= fade;
        prev.until = cursor;
      }
      prev.out = fade;
    }
    const entry = weave ? from : fade;
    const clip = { level, from: entry, to, at: cursor, until: cursor + to - entry, fade, out: 0, index };
    clips.push(clip);
    cursor = clip.until;
  }
  for (const [i, clip] of clips.entries()) {
    const { level, from, at } = clip;
    const shift = at - from;
    const end = clip.until - shift;
    const inClip = time => time >= from && time < end;
    for (const n of level.notes) {
      if (!inClip(n.time)) continue;
      if (weave && (n.time < from + (i ? 1.05 : 0.25) || n.end > end - 0.72)) continue;
      const note = { ...n, time: n.time + shift, end: n.end + shift };
      if (n.path) note.path = n.path.map(p => ({ ...p, time: p.time + shift }));
      notes.push(note);
    }
    beats.push(...level.beats.filter(inClip).map(t => t + shift));
    fx.push(
      ...level.fx
        .filter(f => inClip(f.time))
        .map(f => ({ ...f, time: f.time + shift, ...(Number.isFinite(f.end) ? { end: Math.min(f.end, end) + shift } : {}) }))
    );
  }
  const first = levels[0];
  return {
    track: first.track,
    difficulty: first.difficulty,
    bpm: first.bpm,
    notes,
    beats,
    fx,
    clips,
    name: weave ? 'Fusion' : 'Voyage',
    start: 0,
    end: cursor,
    sample: true,
    music: { clips },
    mode,
  };
}
export function sceneAt(clips, time) {
  const clip = clips.findLast(c => c.at <= time) ?? clips[0];
  const gate = clips.find(c => c.at > 0 && time >= c.at - 1.6 && time < c.at + 0.65);
  return { clip, local: time - clip.at + clip.from, gate, age: gate ? time - gate.at : null };
}

// Schedule all sources once, including a resume inside an overlap.
// The two linear gains sum to one. No tempo or pitch transformation.
export function schedule(ctx, destination, clips, origin, start) {
  const nodes = [];
  for (const [i, c] of clips.entries()) {
    const begin = c.at - c.fade,
      end = c.until + c.out;
    if (start >= end) continue;
    const t = Math.max(begin, start);
    const source = ctx.createBufferSource(),
      gain = ctx.createGain();
    source.buffer = c.level.music;
    source.connect(gain);
    gain.connect(destination);
    const up = i === 0 && c.from > 0 ? 0.12 : c.fade * 2;
    const down = i === clips.length - 1 && c.to < source.buffer.duration ? 0.28 : c.out * 2;
    const weight = Math.min(1, up ? (t - begin) / up : 1, down ? (end - t) / down : 1);
    gain.gain.setValueAtTime(weight, origin + t);
    if (t < begin + up) gain.gain.linearRampToValueAtTime(1, origin + begin + up);
    if (down) {
      if (t < end - down) gain.gain.setValueAtTime(1, origin + end - down);
      gain.gain.linearRampToValueAtTime(0, origin + end);
    }
    source.start(origin + t, Math.max(0, c.from + t - c.at), end - t);
    nodes.push({ source, gain });
  }
  return {
    stop() {
      for (const { source } of nodes) source.stop();
    },
    disconnect() {
      for (const { source, gain } of nodes) {
        source.disconnect();
        gain.disconnect();
      }
    },
  };
}
