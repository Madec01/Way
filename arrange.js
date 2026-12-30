// The same recovery intervals as the editor. Inputs always stay in master seconds.
import { interval } from './recovery.js';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const order = (a, b) => a.time - b.time || (a.side ?? 0) - (b.side ?? 0);
const round = t => Math.round(t * 100000) / 100000;
const long = kind => kind === 'hold' || kind === 'flow';
const ids = ['accessible', 'normal', 'expert', 'rift'];
const band = m => (m.end > m.time ? [m.time, m.end] : [m.time - 0.075, m.time + 0.075]);
const contains = (m, t) => {
  const [a, b] = band(m);
  return t >= a && t < b;
};
function overlap(m, n) {
  const [a, b] = band(m);
  return n.time < b && (n.time >= a || n.end > a);
}
function options(ctx) {
  const difficulty = ctx.difficulty ?? 'normal';
  const moments = ctx.moments ?? [];
  return {
    ...ctx,
    difficulty,
    rank: Math.max(0, ids.indexOf(difficulty)),
    bpm: ctx.bpm || ctx.marks?.bpm || 120,
    start: ctx.start ?? 0,
    end: ctx.end ?? ctx.duration,
    moments,
    locks: [...(ctx.locks ?? []), ...moments.filter(m => m.locked)],
  };
}
function protectedNote(n, c) {
  return n.locked || n.time < c.start || n.time >= c.end || n.end > c.end || c.locks.some(m => overlap(m, n));
}
const roles = { note: 'lead', phrase: 'lead', section: 'fx', onset: 'drums' };
function events(c) {
  const result = [];
  function add(raw, type, id, sourceId, role, offset = 0) {
    if (!Number.isFinite(raw.time) || !Object.hasOwn(roles, type)) return;
    if (role === 'drums' && ['kick', 'snare', 'hat'].includes(raw.kind)) role = raw.kind;
    const time = round(raw.time + offset);
    if (time < 0 || time >= c.duration) return;
    const end = clamp(round((raw.end ?? raw.time + (raw.duration || 0)) + offset), time, c.duration);
    const confidence = clamp(raw.confidence ?? 0.7);
    const importance = clamp(raw.importance ?? raw.strength ?? raw.amplitude ?? raw.intensity ?? confidence);
    result.push({
      time,
      end,
      confidence,
      importance,
      type,
      role: role || roles[type],
      id: raw.id ?? id,
      sourceId,
      kind: raw.kind,
      offset,
      raw,
    });
  }
  for (const [key, type] of Object.entries({ accents: 'onset', notes: 'note', phrases: 'phrase', sections: 'section' })) {
    (c.marks?.[key] ?? []).forEach((a, i) => add(a, type, key + i, 'master', type === 'onset' ? a.type : undefined));
  }
  for (const s of c.sources ?? []) {
    if (s.muted || s.enabled === false) continue;
    (s.events ?? []).forEach((a, i) => add(a, a.type, s.id + '-' + i, s.id, s.role || a.role, Number(s.offset) || 0));
  }
  const role = c.regenerate && c.s?.layers?.find(l => l.id === c.s.active)?.role;
  let pool = result;
  if (role === 'flow') pool = result.filter(e => e.type === 'phrase');
  else if (role && !['master', 'left', 'right'].includes(role)) {
    // Prefer the actual isolated part. Only use master estimates when that
    // role has no stem, never invent a missing instrumental part.
    const candidates = result.filter(e => matches(role, e));
    const stems = candidates.filter(e => e.sourceId !== 'master' && e.type !== 'section');
    pool = stems.length ? stems : candidates;
  }
  return pool.sort((a, b) => a.time - b.time);
}
function nearby(all, t, r) {
  let a = 0,
    b = all.length;
  while (a < b) {
    const i = (a + b) >> 1;
    if (all[i].time < t - r) a = i + 1;
    else b = i;
  }
  let end = a;
  while (end < all.length && all[end].time <= t + r) end++;
  return all.slice(a, end);
}
function matches(source, e) {
  return (
    !source ||
    source === e.sourceId ||
    source === e.role ||
    (source === 'drums' && ['kick', 'snare', 'hat', 'cymbal'].includes(e.role))
  );
}
function fit(n, e) {
  const span = e.end - e.time;
  if (n.kind === 'flow')
    return span >= 0.45 ? (e.type === 'phrase' ? 1 : e.type === 'note' && e.raw.contour?.length ? 0.55 : 0) : 0;
  if (n.kind === 'hold') return e.type === 'note' && span >= 0.25 ? 1 : e.type === 'phrase' && span >= 0.25 ? 0.5 : 0;
  if (n.kind === 'cut')
    return e.type === 'onset'
      ? ['snare', 'impact', 'fx', 'drums'].includes(e.role)
        ? 1
        : e.importance > 0.65
          ? 0.55
          : 0
      : 0;
  return e.type === 'onset' ? 1 : e.type === 'note' ? 0.88 : e.type === 'phrase' ? 0.55 : 0;
}
function collision(a, b, c) {
  const early = a.time < b.time ? a : b,
    late = early === a ? b : a;
  const same = a.side === b.side;
  if (c.solo && (a.kind === 'flow' || b.kind === 'flow') && late.time < early.end + (same ? 0.8 : 0.55) - 0.00001)
    return 'Espace réservé au Flow solo';
  if (same) {
    const recovery = interval(early, c.difficulty, c.bpm);
    if (late.time >= early.end + 0.53) return '';
    const tempo = c.marks?.tempo?.findLast(m => m.time <= early.time)?.bpm || c.bpm;
    if (late.time < early.end + Math.max(recovery, interval(early, c.difficulty, tempo)) - 0.00001)
      return 'Pouce déjà occupé';
  }
  return '';
}
function conflict(n, list, c) {
  for (const other of list) {
    const problem = collision(n, other, c);
    if (problem) return problem + ' à ' + other.time.toFixed(3) + ' s';
  }
  return '';
}
function melody(e) {
  if (!e) return [];
  const samples = (e.raw.segments?.length ? e.raw.segments : (e.raw.contour ?? [])).filter(
    p => Number.isFinite(p?.pitch) && Number.isFinite(p.time)
  );
  if (!samples.length) return [];
  const low = Math.min(...samples.map(p => p.pitch)),
    high = Math.max(...samples.map(p => p.pitch));
  return samples
    .map(p => ({
      time: clamp((p.time + e.offset - e.time) / (e.end - e.time)),
      value: (p.pitch - (high + low) / 2) / Math.max(6, high - low),
    }))
    .sort((a, b) => a.time - b.time);
}
function interp(path, t, key) {
  if (t <= path[0].time) return path[0][key];
  const b = path.findIndex(p => p.time >= t);
  if (b < 0) return path.at(-1)[key];
  const l = path[b - 1],
    r = path[b];
  return l[key] + ((r[key] - l[key]) * (t - l.time)) / Math.max(1e-8, r.time - l.time);
}
// Work in phrase progress. Preserve the player's dominant direction, blend the
// smaller pitch inflections, then limit speed in each thumb's reachable area.
function ribbon(n, e, original, soft = false) {
  const cont = melody(e);
  const player = Array.isArray(original?.path) && original.path.length >= 2 ? original.path : null;
  const length = n.end - n.time;
  const count = Math.ceil(length * 20);
  const sign = player && cont.length && (player.at(-1).y - player[0].y) * (cont.at(-1).value - cont[0].value) > 0 ? -1 : 1;
  const points = [];
  for (let i = 0; i <= count; i++) {
    const k = i / count,
      time = i === count ? n.end : n.time + k * length;
    const tune = cont.length ? interp(cont, k, 'value') : 0;
    const t = player ? original.time + k * (original.end - original.time) : 0;
    const x = player ? interp(player, t, 'x') : 0.5 + n.side * (0.29 - 0.11 * k + 0.055 * tune);
    const y = player
      ? interp(player, t, 'y') - 0.13 * sign * (tune - (cont[0]?.value ?? 0))
      : 0.55 - (soft ? 0.25 : 0.41) * tune;
    points.push({ time, x: clamp(x, n.side === 1 ? 0.6 : 0.11, n.side === 1 ? 0.89 : 0.4), y: clamp(y, 0.2, 0.82) });
  }
  const path = [];
  for (let i = 0; i <= count; i++) {
    const p = { ...points[i] };
    for (const axis of ['x', 'y']) {
      if (i && i < count) p[axis] = (points[i - 1][axis] + 2 * p[axis] + points[i + 1][axis]) / 4;
      if (i) {
        const prev = path[i - 1][axis];
        const reach = ((axis === 'x' ? 0.36 : 0.68) * (soft ? 0.75 : 1) * length) / count;
        p[axis] = clamp(p[axis], prev - reach, prev + reach);
      }
    }
    path.push(p);
  }
  return path;
}
function matchEvent(n, pool, limit, source) {
  let chosen,
    best = -Infinity;
  for (const e of nearby(pool, n.time, limit)) {
    if (!matches(source, e) || e.confidence < 0.35) continue;
    const score = fit(n, e);
    if (!score) continue;
    if (long(n.kind) && e.time > n.end) continue;
    const rating =
      0.35 * score +
      0.35 * e.confidence +
      0.1 * e.importance -
      (0.48 * Math.abs(n.time - e.time)) / limit +
      (e.sourceId === 'master' ? 0 : 0.07);
    if (rating > best) {
      best = rating;
      chosen = e;
    }
  }
  return chosen;
}
export function propose(notes, ctx) {
  const c = options(ctx),
    light = c.mode === 'light';
  if (c.mode === 'raw') return [];
  const limit = c.mode === 'custom' ? clamp(c.limit ?? 0.12, 0, 1) : light ? 0.09 : 0.14;
  if (!limit) return [];
  const all = events(c),
    changes = [],
    accepted = [];
  notes.forEach((before, index) => {
    if (protectedNote(before, c)) return;
    const target = c.moments.find(m => m.sourceId && contains(m, before.time) && (!m.side || m.side === before.side));
    const e = matchEvent(before, all, limit, c.sourceId || target?.sourceId);
    if (!e || (light && (Math.abs(before.time - e.time) < 0.035 || e.confidence < 0.65))) return;
    const after = structuredClone(before);
    after.time = e.time;
    after.end = long(before.kind) ? (Math.abs(before.end - e.end) <= limit ? e.end : before.end) : after.time;
    if (after.end - after.time < (after.kind === 'flow' ? 0.45 : after.kind === 'hold' ? 0.25 : 0)) return;
    if (before.kind === 'flow') after.path = ribbon(after, e, before, c.rank === 0);
    else if (after.time === before.time && after.end === before.end) return;
    const guard = { time: Math.min(before.time, after.time), end: Math.max(before.end, after.end) };
    const blocked = c.moments.some(
      m => overlap(m, after) && (m.gesture === 'rest' || m.forbid === after.kind || (m.exclusive && !matches(m.sourceId, e)))
    );
    const issue = protectedNote(guard, c)
      ? 'Hors sélection ou verrou'
      : blocked
        ? 'Incompatible avec une intention'
        : conflict(
            after,
            notes.filter((_, i) => i !== index),
            c
          ) ||
          conflict(after, c.otherNotes ?? [], c) ||
          conflict(after, accepted, c);
    // Every subset can be approved in any order: test both the original and
    // proposed positions of other gestures, never force a cascading retime.
    if (!issue) accepted.push(after);
    after.correction = { sourceId: e.sourceId, eventId: e.id, confidence: e.confidence };
    changes.push({
      before: structuredClone(before),
      after,
      index,
      sourceId: e.sourceId,
      eventId: e.id,
      confidence: e.confidence,
      reason: { tap: 'Attaque', cut: 'Accent', hold: 'Note tenue', flow: 'Contour mélodique' }[after.kind] + ' · ' + e.role,
      conflict: issue,
    });
  });
  return changes;
}
const defaultEffect = {
  kick: 'kick',
  snare: 'snare',
  bass: 'bass',
  pads: 'halo',
  chords: 'halo',
  build: 'rise',
  rise: 'rise',
  drop: 'drop',
  silence: 'silence',
  calm: 'silence',
};
function constraints(e, c) {
  const layer = c.regenerate && c.s?.layers?.find(l => l.id === c.s.active);
  const rule =
    layer?.role === 'left'
      ? { side: -1 }
      : layer?.role === 'right'
        ? { side: 1 }
        : layer?.role === 'flow'
          ? { gesture: 'flow' }
          : {};
  const relevant = m => matches(m.sourceId, e);
  // Narrower passages override a song-wide profile. Rules on a named
  // instrument are evaluated against that source's own events only.
  const profiles = (c.profiles ?? []).filter(p => relevant(p) && e.time >= (p.start ?? 0) && e.time < (p.end ?? Infinity));
  for (const p of profiles.sort((a, b) => b.end - b.start - (a.end - a.start))) Object.assign(rule, p);
  for (const m of c.moments) {
    if (!contains(m, e.time)) continue;
    if (m.exclusive && !relevant(m)) return { gesture: 'rest' };
    if (!relevant(m)) continue;
    if (m.gesture) rule.gesture = m.gesture;
    if (m.forbid) rule.forbid = m.forbid;
    if (m.side) rule.side = m.side;
    if (m.exclusive) rule.exclusive = true;
    if (Number.isFinite(m.intensity)) rule.intensity = m.intensity;
    if (m.importance) rule.importance = m.importance;
    if (!m.gesture && m.kind === 'calm') rule.gesture = 'rest';
    if (!m.gesture && m.kind === 'drop' && Math.abs(m.time - e.time) < 0.06) rule.gesture = 'double';
  }
  return rule;
}
function suggestedKind(e) {
  const span = e.end - e.time;
  if (e.type === 'section') return e.kind === 'drop' ? 'double' : '';
  if (span >= 0.45 && ['lead', 'secondary'].includes(e.role)) {
    const line = melody(e);
    if (
      line.length >= 2 &&
      (e.type === 'phrase' || (e.type === 'note' && line.some(p => Math.abs(p.value - line[0].value) > 0.22)))
    )
      return 'flow';
  }
  if (e.type === 'phrase' && span >= 0.4 && ['chords', 'pads'].includes(e.role)) return 'hold';
  if (e.type === 'note' && span >= 0.25 && ['bass', 'chords', 'pads'].includes(e.role)) return 'hold';
  if (e.type === 'phrase') return '';
  if (['snare', 'impact', 'fx'].includes(e.role) && e.importance >= 0.58) return 'cut';
  return 'tap';
}
function noteFor(e, kind, side, original, c) {
  const n = original
    ? structuredClone(original)
    : { time: e.time, end: e.time, source: e.role, sourceId: e.id, stemId: e.sourceId, confidence: e.confidence };
  n.side = side;
  if (kind !== n.kind) {
    delete n.path;
    delete n.direction;
    delete n.finishDirection;
    n.end = long(kind) ? e.end : n.time;
  }
  n.kind = kind;
  if (kind === 'cut') n.direction ??= side < 0 ? 'up-left' : 'up-right';
  if (kind === 'flow') {
    if (!original?.path) n.path = ribbon(n, e, null, c.rank === 0);
    else if (side !== original.side) n.path = n.path.map(p => ({ ...p, x: 1 - p.x }));
    if (c.solo) delete n.finishDirection;
  }
  return n;
}
export function arrange(notes, ctx) {
  const c = options(ctx),
    all = events(c),
    out = [],
    fx = [],
    report = [],
    pool = [],
    blocked = [...(c.otherNotes ?? [])];
  const generated = [],
    reasons = [];
  let clashes = 0,
    skipped = 0;
  const noteBudget = [0.74, 0.56, 0.42, 0.31][c.rank];
  const minGap = ([0.72, 0.47, 0.3, 0.21][c.rank] * 60) / c.bpm;
  const effect = (e, type) => {
    if (!type || e.time < c.start || e.time >= c.end || c.locks.some(m => overlap(m, e))) return;
    const cue = { time: e.time, type, value: clamp(e.importance ?? 1), sourceId: e.id };
    if (e.end > e.time) cue.end = Math.min(c.end, e.end);
    fx.push(cue);
  };
  function queue(e, original, requested = false) {
    if (e.time < c.start || e.time >= c.end) return;
    const r = constraints(e, c);
    let kind = r.gesture || original?.kind || suggestedKind(e);
    if (!kind || kind === 'rest' || r.intensity === 0) return;
    if (!original && e.type === 'section' && e.kind !== 'drop' && !requested) return;
    if (e.type === 'section' && !requested && r.gesture && kind !== 'double') return;
    if (kind === r.forbid || (kind === 'double' && r.forbid === 'tap')) kind = r.forbid === 'tap' ? '' : 'tap';
    if (!kind) return;
    const span = e.end - e.time;
    if ((kind === 'flow' && span < 0.45) || (kind === 'hold' && span < 0.25)) return;
    if (long(kind) && e.end > c.end) return;
    if (
      long(kind) &&
      c.moments.some(
        m =>
          overlap(m, e) &&
          ((matches(m.sourceId, e) && (m.gesture === 'rest' || (m.kind === 'calm' && !m.gesture) || m.forbid === kind)) ||
            (m.exclusive && !matches(m.sourceId, e)))
      )
    )
      return;
    const hard = !!(r.gesture || r.side || requested);
    if (!hard && !original && e.role === 'hat' && c.rank < 2) return;
    if (!hard && !original && e.type === 'note' && kind === 'tap' && e.confidence < 0.45) return;
    const intensity = r.intensity ?? 0.55;
    let priority = 0.42 * e.confidence + 0.5 * e.importance + (intensity - 0.55) * 0.32;
    if (e.sourceId !== 'master') priority += 0.075;
    if (kind === 'flow') priority += 0.16;
    if (kind === 'double') priority += 0.14;
    if (['hat', 'secondary'].includes(e.role)) priority -= 0.1;
    if (r.importance) priority += 0.11 * (r.importance - 1);
    if (!hard && !original && (priority < noteBudget || e.confidence < 0.29)) return;
    if (original) priority += 0.35;
    if (hard) priority += 0.5;
    if (e.type === 'note' && e.raw.articulation === 'legato') priority += 0.04;
    if (requested) priority += 1;
    if (c.solo && kind === 'flow') priority += 0.24;
    const side = r.side || original?.side || (['bass', 'kick', 'drums', 'chords', 'pads'].includes(e.role) ? -1 : 1);
    pool.push({ e, kind, priority, original, side, r, hard, requested });
  }
  const canGenerate = all.some(e => e.time >= c.start && e.time < c.end && e.type !== 'section');
  for (const n of notes) {
    if (protectedNote(n, c)) {
      out.push(structuredClone(n));
      blocked.push(n);
      continue;
    }
    if (c.regenerate && canGenerate) continue;
    const matched = matchEvent(n, all, 0.085, n.stemId);
    const event = {
      ...matched,
      time: n.time,
      end: n.end,
      sourceId: n.stemId ?? matched?.sourceId ?? 'master',
      role: matched?.role ?? n.source ?? 'manual',
      confidence: matched?.confidence ?? n.confidence ?? 0.82,
      importance: matched?.importance ?? (long(n.kind) ? 0.95 : 0.7),
      raw: matched?.raw ?? {},
      offset: matched?.offset ?? 0,
    };
    queue(event, n);
  }
  for (const [i, m] of c.moments.entries()) {
    if (m.locked) continue;
    const event = {
      time: m.time,
      end: m.end ?? m.time,
      sourceId: m.sourceId || 'master',
      id: 'moment-' + i,
      role: 'intent',
      kind: m.kind,
      type: 'section',
      raw: m,
      confidence: 1,
      importance: clamp((m.importance ?? 2) / 3),
    };
    effect(event, m.effect || defaultEffect[m.kind]);
    // Treat a point as an explicit cue. A range is a routing instruction,
    // except a requested held gesture, which represents the entire phrase.
    if ((!m.gesture && m.kind !== 'drop') || m.gesture === 'rest') continue;
    if (event.end > m.time && !long(m.gesture) && m.gesture !== 'double') continue;
    const near = nearby(all, m.time, 0.08).filter(e => matches(m.sourceId, e) && e.type !== 'section');
    const best = near.sort((a, b) => Math.abs(a.time - m.time) - Math.abs(b.time - m.time))[0];
    if (long(m.gesture)) {
      const phrase = all.find(
        e => matches(m.sourceId, e) && e.type === (m.gesture === 'flow' ? 'phrase' : 'note') && contains(m, e.time)
      );
      if (phrase) Object.assign(event, { raw: phrase.raw, offset: phrase.offset, role: phrase.role, id: phrase.id });
      if (event.end === m.time && phrase) event.end = phrase.end;
      if (event.end - event.time < (m.gesture === 'flow' ? 0.45 : 0.25))
        reasons.push('Durée manquante pour ' + m.gesture + ' à ' + m.time + ' s.');
    } else if (best && contains(m, best.time)) event.time = best.time;
    queue(event, null, true);
  }
  for (const e of all) {
    if (e.time < c.start || e.time >= c.end) continue;
    // A silent stem is not a silent mix. Only master sections control the whole landscape.
    if (e.type === 'section' && e.sourceId !== 'master') continue;
    const type = defaultEffect[e.type === 'section' ? e.kind : e.role];
    if (
      type &&
      (e.type === 'section' || e.importance > 0.56) &&
      !c.moments.some(m => contains(m, e.time) && matches(m.sourceId, e) && (m.effect || m.gesture === 'rest'))
    )
      effect(e, type);
    queue(e);
  }
  // In Solo, reserve breathing room and compose a deliberate lead-in and
  // response on the opposite thumb from accents at the two phrase edges.
  // These can be melodic secondary notes ignored by the normal density filter.
  if (c.solo) {
    const minimum = 60 / c.bpm;
    const phrases = pool.filter(x => x.kind === 'flow');
    for (const f of phrases) {
      for (const sign of [-1, 1]) {
        const t = sign < 0 ? f.e.time : f.e.end;
        const goal = t + sign * (0.55 + minimum * 0.55);
        const best = nearby(all, goal, minimum * 0.52)
          .filter(
            e =>
              e.type !== 'section' &&
              e.type !== 'phrase' &&
              e.confidence >= 0.54 &&
              e.role !== 'hat' &&
              e.time >= c.start &&
              e.time < c.end
          )
          .sort(
            (a, b) =>
              b.importance + b.confidence - (a.importance + a.confidence) ||
              Math.abs(goal - a.time) - Math.abs(goal - b.time)
          )[0];
        if (!best) continue;
        const r = constraints(best, c);
        if (r.side || r.gesture || r.forbid === 'tap' || r.intensity === 0 || best.importance < noteBudget * 0.72) continue;
        pool.push({
          e: best,
          kind: 'tap',
          priority: Math.min(f.priority - 0.03, 1.1),
          side: -f.side,
          r: { ...r, side: -f.side },
          soloEdge: true,
        });
      }
    }
  }
  pool.sort((a, b) => b.priority - a.priority || a.e.time - b.e.time);
  function tryPlace(candidate) {
    const { kind, e, side, original, r, hard, requested } = candidate;
    const double = kind === 'double';
    const actual = double ? 'tap' : kind;
    const n = noteFor(e, actual, side, original, c);
    if (protectedNote(n, c)) return false;
    const same = generated.filter(p => Math.abs(p.n.time - n.time) < 0.055);
    if (same.length && ((!hard && !original) || same.some(p => p.exclusive || r.exclusive || p.n.double))) return false;
    if (same.length && !original && !requested && same.some(p => p.source === e.sourceId && p.role === e.role)) return false;
    if (!hard && !original && generated.some(p => Math.abs(p.n.time - n.time) < minGap)) return false;
    if (
      !hard &&
      original &&
      c.rank < 2 &&
      generated.some(p => Math.abs(p.n.time - n.time) > 0.04 && Math.abs(p.n.time - n.time) < minGap)
    )
      return false;
    if (generated.some(p => (p.exclusive || r.exclusive) && n.end >= p.n.time && n.time <= p.n.end)) return false;
    const options = double ? [-1, 1] : r.side || (original && long(kind)) ? [side] : [side, -side];
    const chosen = [];
    for (const hand of options) {
      const gesture = hand === side ? n : noteFor(e, actual, hand, original, c);
      if (conflict(gesture, blocked, c)) continue;
      chosen.push(gesture);
      if (!double) break;
    }
    if (chosen.length !== (double ? 2 : 1)) return false;
    for (const item of chosen) {
      item.reason = candidate.soloEdge
        ? 'Réponse de phrase Solo'
        : requested
          ? 'Intention du compositeur'
          : original
            ? 'Motif original'
            : r.gesture || r.side
              ? 'Profil · ' + e.role
              : 'Accent · ' + e.role;
      if (double) item.double = true;
      out.push(item);
      blocked.push(item);
      generated.push({ n: item, source: e.sourceId, role: e.role, exclusive: r.exclusive });
    }
    return true;
  }
  for (const candidate of pool) {
    if (tryPlace(candidate)) continue;
    if (candidate.hard || candidate.original) {
      clashes++;
      if (candidate.requested || candidate.original?.kind === 'flow' || (candidate.r.side && candidate.r.gesture))
        reasons.push('Vérifier ' + candidate.kind + ' à ' + candidate.e.time + ' s · conflit ou verrou.');
    } else skipped++;
  }
  out.sort(order);
  // One visual cue per simultaneous accent, even when both stem and master heard it.
  if (!c.regenerate) {
    for (const cue of c.base?.fx ?? []) {
      if (c.moments.some(m => !m.locked && m.effect === cue.type && contains(m, cue.time))) continue;
      fx.push({ ...cue });
    }
  }
  fx.sort((a, b) => a.time - b.time);
  const recent = new Map();
  const cues = fx.filter(cue => {
    const prev = recent.get(cue.type);
    if (prev && cue.time - prev.time < 0.045) {
      prev.value = Math.max(prev.value ?? 1, cue.value ?? 1);
      return false;
    }
    recent.set(cue.type, cue);
    return true;
  });
  report.push(
    out.length +
      ' gestes · ' +
      generated.length +
      ' placés · ' +
      (out.length - generated.length) +
      ' conservés hors sélection ou verrouillés.'
  );
  if (!canGenerate) report.push('Aucune analyse exploitable sur ce passage. Vérifie les sources musicales.');
  if (c.solo) {
    const edges = generated.filter(p => p.n.reason === 'Réponse de phrase Solo').length;
    report.push('Solo · ' + edges + ' réponses mélodiques autour des Flow, avec les deux mains libres pendant la trace.');
  }
  if (clashes || skipped)
    report.push(clashes + ' motifs à vérifier · ' + skipped + ' accents secondaires ou redondants écartés.');
  report.push(...reasons.slice(0, 8));
  if (reasons.length > 8) report.push(reasons.length - 8 + ' autres conflits. Réduis la sélection pour les examiner.');
  return { notes: out, fx: cues, report };
}
