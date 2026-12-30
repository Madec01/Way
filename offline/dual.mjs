// Rebuild the 30-second flight from the V52 attack library and private MIDI analysis.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const read = p => JSON.parse(fs.readFileSync(p));
const score = read('tracks/boss1/deck.json'),
  analysis = read(process.argv[2]);
assert.equal(analysis.audio.sha256, score.sha256);
const phrases = analysis.sources.flatMap(s =>
  s.events.filter(e => e.type === 'phrase').map(e => ({ ...e, time: e.time + s.offset }))
);
const flight = { sha256: score.sha256, duration: 30, charts: {} };
const round = x => +x.toFixed(5);
for (const [rank, difficulty] of ['accessible', 'normal', 'expert', 'rift'].entries()) {
  const notes = [];
  function cue(instrument, time, end, control, dx = 0, dy = 0) {
    const source = phrases.find(p => p.sourceId === instrument && round(p.time) === time);
    assert.ok(source);
    const kind = control === 'turbo' ? 'hold' : 'flow';
    const n = {
      kind,
      control,
      side: control === 'bank' ? 1 : -1,
      time,
      end,
      instrument,
      sourceId: source.id,
      phrase: source.id,
      id: control + ':' + source.id,
      intensity: source.importance,
      visual: control,
    };
    if (kind === 'flow') {
      // Cumulative MIDI articulations vary speed without reversing the stroke.
      const density = Array.from(
        { length: 24 },
        (_, i) =>
          1 +
          source.contour.reduce(
            (s, p) => s + 0.32 * Math.exp(-(((time + ((end - time) * (i + 0.5)) / 24 - p.time) / 0.38) ** 2)),
            0
          )
      );
      let run = 0;
      const total = density.reduce((a, b) => a + b);
      n.path = [{ x: 0, y: 0, time }];
      for (let i = 0; i < 24; i++) {
        const u = (run += density[i]) / total;
        const curve = Math.sin(Math.PI * u) * (rank ? 0.09 : 0.04);
        n.path.push({
          time: round(time + ((end - time) * (i + 1)) / 24),
          x: round(dx * u + (dy ? curve : 0)),
          y: round(dy * u),
        });
      }
    }
    notes.push(n);
  }
  cue('strings', 4.4685, rank >= 2 ? 7.4534 : 7.2237, 'lift', rank ? 0.32 : 0, -0.96);
  cue('brass', 7.7078, 11.3803, 'bank', -0.94);
  if (rank) cue('strings', 9.5261, 13.2233, 'lift', rank >= 2 ? -0.43 : 0, 0.94);
  if (rank) cue('brass', 16.9109, 20.5982, 'bank', 0.94);
  cue('bass', 18.7808, 22.49, 'turbo');
  cue('strings', 24.7288, 29.615, 'lift', rank ? -0.43 : 0, -1);
  const shots = [
    [2.235, 4.067, 13.303, 15.367, 16.991, 23.395],
    [2.235, 4.067, 12.619, 14.255, 21.149, 22.49, 23.395, 24.083, 26.153, 27.997, 29.155],
    [
      2.235, 4.067, 12.177, 13.057, 13.869, 14.255, 21.605, 22.49, 22.933, 23.625, 24.083, 25.461, 26.153, 26.847, 27.997,
      28.463, 29.155,
    ],
    [
      2.235, 4.067, 12.177, 12.619, 13.057, 13.869, 14.255, 21.149, 21.605, 21.937, 22.49, 22.933, 23.625, 24.083, 25.461,
      26.153, 26.847, 27.309, 27.997, 28.463, 29.155, 29.615,
    ],
  ][rank];
  for (const time of shots) {
    const source = [...score.charts.rift.duo, ...score.charts.normal.duo].find(
      n => n.time === time && (time !== 22.49 || n.instrument === 'percussion')
    );
    assert.ok(source, String(time));
    notes.push({
      ...source,
      kind: 'tap',
      id: 'fire:' + source.sourceId,
      control: 'fire',
      side: 1,
      visual: time === 22.49 ? 'resonance' : 'drone',
      direction: undefined,
    });
  }
  flight.charts[difficulty] = notes.sort((a, b) => a.time - b.time);
}
fs.writeFileSync('tracks/boss1/dual.json', JSON.stringify(flight) + '\n');
