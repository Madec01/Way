// Each clip owns [at, until) on the shared clock, with a little audio
// on either side of the boundary for the crossfade.
// Keep excerpt lengths close to their rhythmic targets, but let the actual
// attack and release of a detected melody displace the cut by up to one bar.
function phrase(level, round, previousEnd) {
  const { beats, fx, notes, phrases = [] } = level;
  const target = [24, 16, 32][round];
  const focus = [0.17, 0.48, 0.77][round] * level.audio.duration;
  const drops = fx.filter(f => f.type === 'drop');
  const beat = 60 / level.bpm;
  const pad = 2 * beat + 0.02;
  let best = -Infinity,
    result;
  function consider(from, to, bonus) {
    if (from < previousEnd || from < pad || to > level.music.duration - pad || Math.abs(from - focus) > level.audio.duration * 0.21) return;
    const gestures = notes.filter(n => n.time >= from + 1.05 && n.end < to - 0.72);
    if (!gestures.length) return;
    const drop = drops.some(e => e.time >= from && e.time <= to - 1);
    const broken = notes.filter(n => (n.time < from && n.end > from) || (n.time < to && n.end > to)).length;
    const cut = phrases.some(p => (p.time < from && from < p.end) || (p.time < to && to < p.end));
    const score =
      bonus + (drop ? 7 : 0) + Math.min(7, gestures.length * 0.45) - broken * 1.5 - (cut ? 6 : 0) - Math.abs(from - focus) * 0.19;
    if (score > best) {
      best = score;
      result = { from, to };
    }
  }
  // Bar-aligned fallback for passages without reliable melody detections.
  for (let i = 4; i + target + 4 < beats.length; i += 4) consider(beats[i], beats[i + target], 0);
  for (const start of phrases) {
    if (start.confidence < 0.25 || Math.abs(start.time - focus) > level.audio.duration * 0.21) continue;
    const index = beats.findIndex(t => t >= start.time);
    if (index < 0 || !beats[index + target]) continue;
    // Follow the local beat grid, including tempo changes.
    const duration = beats[index + target] - beats[index];
    for (const end of phrases) {
      const delta = Math.abs(end.end - start.time - duration) / beat;
      if (delta > 4 || end.confidence < 0.25) continue;
      const reliability = (start.confidence ?? 0.5) + (end.confidence ?? 0.5);
      consider(start.time, end.end, 10 + 3 * reliability - 0.76 * delta);
    }
  }
  if (!result) throw Error('Phrase introuvable');
  return result;
}

export function melodicPhrases(level, table) {
  const row = table[level.track];
  if (!row || row.sha256 !== level.audio.sha256) return [];
  return row.phrases.map(([time, end, confidence]) => ({ time, end, confidence }));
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
    const { from, to } = weave
      ? phrase(level, Math.floor(i / 3), clips.findLast(c => c.index === index)?.to ?? 0)
      : { from: 0, to: level.music.duration };
    const prev = clips.at(-1);
    let fade = 0;
    if (prev) {
      if (weave) {
        const beat = 60 / Math.max(level.bpm, prev.level.bpm);
        fade = beat * (Math.abs(level.bpm - prev.level.bpm) < 3 ? 2 : 0.5);
      } else {
        // Use only the quiet lead-in and tail for the full-song transitions.
        fade = Math.max(0, Math.min(1.05, (level.notes[0].time - 0.5) / 2, (prev.to - prev.level.notes.at(-1).end - 0.45) / 2));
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

// A local instrumental bounce must have the same zero and duration as the
// original. Retain only the first four beats of each incoming excerpt rather
// than keeping three extra full PCM tracks in memory on a phone.
export function addEntrances(ctx, set, track, buffer) {
  if (set.mode !== 'fusion') return;
  const clips = set.clips.filter(c => c.level.track === track);
  if (!clips.length || Math.abs(buffer.duration - clips[0].level.music.duration) > 0.08)
    throw new RangeError('La piste doit commencer au même instant et avoir la même durée que le morceau.');
  for (const clip of clips) {
    const length = Math.min((4 * 60) / clip.level.bpm, (clip.until - clip.at) * 0.45) + clip.fade;
    const offset = Math.round((clip.from - clip.fade) * buffer.sampleRate);
    const intro = ctx.createBuffer(buffer.numberOfChannels, Math.round(length * buffer.sampleRate), buffer.sampleRate);
    for (let channel = 0; channel < buffer.numberOfChannels; channel++)
      intro.copyToChannel(buffer.getChannelData(channel).subarray(offset, offset + intro.length), channel);
    clip.intro = intro;
  }
}

// Schedule all sources once, including a resume inside an overlap.
// The two linear gains sum to one. No tempo or pitch transformation.
export function schedule(ctx, destination, clips, origin, start) {
  const nodes = [],
    blends = [];
  for (const [i, c] of clips.entries()) {
    const begin = c.at - c.fade,
      end = c.until + c.out;
    if (start >= end) continue;
    const t = Math.max(begin, start);
    const source = ctx.createBufferSource(),
      gain = ctx.createGain();
    source.buffer = c.level.music;
    const elapsed = t - begin;
    if (c.intro && elapsed < c.intro.duration) {
      // Two complementary weights feed the same transition envelope. Never
      // sum an isolated instrument with the full master at unity gain.
      const solo = ctx.createBufferSource();
      solo.buffer = c.intro;
      const stop = c.intro.duration,
        change = Math.min(stop * 0.75, Math.max(c.fade * 2, stop * 0.4));
      const mix = Math.max(0, (elapsed - change) / (stop - change));
      for (const [input, weight, target] of [
        [solo, 1 - mix, 0],
        [source, mix, 1],
      ]) {
        const blend = ctx.createGain();
        blend.gain.setValueAtTime(weight, origin + t);
        if (elapsed < change) blend.gain.setValueAtTime(weight, origin + begin + change);
        blend.gain.linearRampToValueAtTime(target, origin + begin + stop);
        input.connect(blend);
        blend.connect(gain);
        blends.push(blend);
      }
      solo.start(origin + t, elapsed, stop - elapsed);
      nodes.push({ source: solo });
    } else source.connect(gain);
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
      for (const blend of blends) blend.disconnect();
      for (const { source, gain } of nodes) {
        source.disconnect();
        gain?.disconnect();
      }
    },
  };
}
