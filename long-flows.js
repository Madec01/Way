// Merge only into built-in arrangements. Never rewrite a player project.
export function longFlows(chart, book, solo = false) {
  const score = book[chart.track];
  if (!score || score.sha !== chart.audio.sha256) throw Error('Trajectoires incompatibles');
  const advanced = !solo && ['expert', 'rift'].includes(chart.difficulty);
  let notes = solo ? chart.soloNotes : chart.notes;
  for (const { mode, split, path } of score.lines) {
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
