// Run from the repository root with the V81 commit available locally.
// Compare the same isolated Normal ribbons in both versions.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { instrumentalArrangement } from './boss1.js';
import { fitThumbs } from './boss-pulse.js';
const previous = execFileSync('git', ['show', '7ec4a1c:orbs.js']);
const versions = { V81: 'data:text/javascript;base64,' + previous.toString('base64'), current: './orbs.js' };
for (const [version, file] of Object.entries(versions)) {
  const { Session, target } = await import(file);
  const count = { still: 0, center: 0, drift: 0, early: 0 };
  let total = 0;
  for (const id of ['boss1', 'attraction2', 'finalbattle']) {
    const read = f => JSON.parse(readFileSync('tracks/' + id + '/' + f + '.json'));
    const { notes } = instrumentalArrangement(read('voyage.rift'), read('voices'), 'normal');
    for (const f of notes.filter(n => n.kind === 'flow' && !n.finishDirection))
      for (const hand of [0, 'quad'])
        for (const [width, height] of [
          [390, 844],
          [844, 390],
        ]) {
          total++;
          for (const test of Object.keys(count)) {
            const s = new Session([f], undefined, 'normal', false, null, hand);
            fitThumbs(s.notes, 0.87);
            const n = s.notes[0],
              p = t => target(width, height, n, t),
              a = p(n.time);
            s.press(n.side, n.time, 1, a.x, a.y, a.r, { width, height });
            const end = n.end - (test === 'early' ? 0.22 : 0);
            for (let t = n.time + 1 / 60; t <= end; t += 1 / 60) {
              if (test !== 'still') {
                const v = p(t - (test === 'drift' ? 0.14 : 0));
                s.move(1, t, v.x, v.y + (test === 'drift' ? a.r * 0.68 : 0));
              }
              s.tick(t);
            }
            s.release(1, end);
            s.tick(n.end + 1);
            if (n.value) count[test]++;
          }
        }
  }
  console.log(version, total, count);
}
