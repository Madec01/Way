// node offline/mix-phrases.cjs — rebuild the compact Fusion cue table.
// No audio data is copied. The audio digest prevents using stale detections.
const { readdirSync, readFileSync, writeFileSync, existsSync } = require('node:fs');
const { join } = require('node:path');
const root = join(__dirname, '..');
const table = {};
for (const track of readdirSync(join(root, 'tracks')).sort()) {
  const path = join(root, 'tracks', track, 'analysis.json');
  if (!existsSync(path)) continue;
  const { audio, phrases } = JSON.parse(readFileSync(path));
  table[track] = {
    sha256: audio.sha256,
    phrases: phrases.filter(p => p.end > p.time).map(({ time, end, confidence }) => [time, end, Math.round(confidence * 100) / 100]),
  };
}
writeFileSync(join(root, 'mix-phrases.json'), JSON.stringify(table) + '\n');
