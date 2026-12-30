// Only the five visual envelopes travel to the phone.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const analysis = JSON.parse(fs.readFileSync(process.argv[2]));
const chart = JSON.parse(fs.readFileSync('tracks/boss1/pilot.json'));
assert.equal(analysis.audio.sha256, chart.audio.sha256);
const mix = {};
for (const name of ['drums', 'bass', 'synth', 'strings', 'brass']) {
  const stem = analysis.sources.find(s => s.id === 'mp3-' + name);
  const attacks = stem.events.filter(e => e.type === 'onset');
  const notes = analysis.sources.find(s => s.id === name).events.filter(e => e.type === 'note' && e.time < 60);
  mix[name] = Array.from({ length: 1201 }, (_, i) => {
    const t = i / 20;
    let power = 0;
    for (const n of notes) if (t >= n.time && t < n.end) power = Math.max(power, n.intensity * 0.78);
    for (const a of attacks) {
      const age = t - a.time - stem.offset;
      if (age >= 0 && age < 1) power = Math.max(power, a.importance * Math.exp(-age * (name === 'drums' ? 8 : 4)));
    }
    return Math.round(100 * Math.min(1, power * 1.6));
  });
}
fs.writeFileSync('tracks/boss1/flight-mix.json', JSON.stringify({ sha: chart.audio.sha256, mix }) + '\n');
