// The vertical sweep always advances. Musical bends steer its tangent
// instead of forcing the thumb to retrace a previous stroke.
export function sweep(path) {
  const first = path[0], last = path.at(-1);
  const duration = last[0] - first[0];
  const span = Math.min(.408, duration * .194);
  const direction = last[2] - first[2] > .045 ? 1 : -1;
  const start = .575 - direction * span / 2;
  const sigma = Math.min(.44, duration * .18);
  const result = [];
  let x = 0, slope = 0, previous = first[0];
  for (const [time] of path) {
    // Smooth in seconds, so dense MIDI passages don't create extra turns.
    let bend = 0, weight = 0;
    for (let i = 1; i < path.length; i++) {
      const [t, u, v] = path[i], [a, b, c] = path[i - 1];
      const delta = ((t + a) / 2 - time) / sigma;
      const k = Math.exp(-.5 * delta * delta);
      bend += k * (.78 * (u - b) + .62 * (v - c));
      weight += k * (t - a);
    }
    const desired = .36 * Math.tanh(12 * bend / weight);
    const dt = time - previous;
    const next = result.length ? slope + Math.max(-.84 * dt, Math.min(.84 * dt, desired - slope)) : desired;
    x += dt * span / duration * (slope + next) / 2;
    result.push([time, x, start + direction * span * (time - first[0]) / duration]);
    previous = time;
    slope = next;
  }
  const offsets = result.map(p => p[1]);
  const center = .25 - (Math.min(...offsets) + Math.max(...offsets)) / 2;
  for (const p of result) p[1] += center;
  return result;
}

// Merge only into built-in arrangements. Never rewrite a player project.
export function longFlows(chart, book, solo = false) {
  if (chart.edition === 80 || chart.edition === 69 || chart.edition === 49 || chart.edition === 51) return solo ? chart.soloNotes : chart.notes;
  const score = book[chart.track];
  if (!score || score.sha !== chart.audio.sha256) throw Error('Trajectoires incompatibles');
  const advanced = !solo && ['expert', 'rift'].includes(chart.difficulty);
  let notes = (solo ? chart.soloNotes : chart.notes).map(n => {
    if (n.kind !== 'flow' || !Array.isArray(n.path)) return n;
    const path = sweep(n.path.map(p => [p.time, p.x, p.y]));
    return { ...n, path: path.map(([time, x, y]) => ({ time, x: n.side > 0 ? x + .5 : x, y })) };
  });
  for (const { mode, split, path: raw } of score.lines) {
    const path = sweep(raw);
    const start = path[0][0],
      end = path.at(-1)[0];
    const hand = mode === 'left' || mode === 'relayRight' ? -1 : 1;
    const pair = mode === 'twin' && !solo;
    const relay = split && !solo;
    // Leave room to see the landing before touching. Only the free hand
    // may play discrete accents during the advanced single-hand phrases.
    notes = notes.filter(n => {
      if (n.end <= start - 0.88 || n.time >= end + 0.88) return true;
      return (
        advanced &&
        !pair &&
        !relay &&
        n.side !== hand &&
        ['tap', 'cut'].includes(n.kind) &&
        n.time > start + 0.55 &&
        n.end < end - 0.6
      );
    });
    function add(route, side, duet) {
      notes.push({
        kind: 'flow',
        side,
        time: route[0][0],
        end: route.at(-1)[0],
        duet,
        path: route.map(([time, x, y]) => ({ time, x: side === 1 ? x + 0.5 : x, y })),
      });
    }
    if (pair) {
      add(path, -1, 'twin');
      add(path, 1, 'twin');
    } else if (relay) {
      add(path.slice(0, split + 1), hand, 'pass');
      add(path.slice(split), -hand, 'receive');
    } else add(path, hand, 'single');
  }
  return notes.sort((a, b) => a.time - b.time || a.side - b.side);
}

export function withLongFlows(chart, book) {
  return { ...chart, notes: longFlows(chart, book), soloNotes: longFlows(chart, book, true) };
}
