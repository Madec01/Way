const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' });
  try {
    const page = await browser.newPage();
    const url = process.argv[2] || 'http://127.0.0.1:4211/';
    await page.goto(url + 'live-audio.js');
    const results = await page.evaluate(async () => {
      const { loadLive } = await import('./live-audio.js');
      const chart = await (await fetch('tracks/boss1/voyage.rift.json')).json();
      const masterBytes = await (await fetch('tracks/boss1/music.mp3')).arrayBuffer();
      const rate = 48000;
      const ctx = new OfflineAudioContext(2, rate * 6, rate);
      const master = await ctx.decodeAudioData(masterBytes);
      const starts = [];
      const create = ctx.createBufferSource.bind(ctx);
      ctx.createBufferSource = () => {
        const v = create(),
          start = v.start.bind(v);
        v.start = (when, offset) => {
          if (v.buffer === master) throw Error('Master doubled');
          starts.push({ when, offset, duration: v.buffer.duration });
          start(when, offset);
        };
        return v;
      };
      const t = performance.now();
      const rack = await loadLive(ctx, chart, master);
      const loadMs = performance.now() - t;
      rack.play(0.1, 38);
      rack.set(Array(6).fill(0), 0.04, 1.3);
      rack.set([1, 0, 0, 0, 0, 0], 0.04, 2.1);
      rack.set(Array(6).fill(1.35), 0.04, 3.2);
      const rendered = await ctx.startRendering();
      const sample = rendered.getChannelData(0);
      const metrics = (t, d = 0.6) => {
        const x = sample.subarray(Math.round(rate * t), Math.round(rate * (t + d)));
        let energy = 0,
          peak = 0;
        for (const f of x) {
          energy += f * f;
          peak = Math.max(Math.abs(f), peak);
        }
        return { peak, rms: Math.sqrt(energy / x.length) };
      };
      let correlation = -1,
        lag;
      const ref = master.getChannelData(0);
      for (let offset = -128; offset <= 128; offset++) {
        let m = 0,
          r = 0,
          dot = 0;
        for (let i = rate * 0.2; i < rate * 1.25; i += 3) {
          const x = sample[i],
            y = ref[i + rate * 37.9 + offset];
          m += x * x;
          r += y * y;
          dot += x * y;
        }
        const c = dot / Math.sqrt(m * r);
        if (c > correlation) {
          correlation = c;
          lag = offset;
        }
      }
      const result = {
        loadMs,
        starts,
        normal: metrics(0.2),
        muted: metrics(1.45, 0.5),
        solo: metrics(2.25),
        max: metrics(3.35, 2.5),
        lag,
        correlation,
      };
      rack.dispose();
      const small = new OfflineAudioContext(2, rate * 2, rate);
      const fallback = await loadLive(small, { ...chart, track: 'test' }, master);
      fallback.play(0.1, 38);
      const flat = (await small.startRendering()).getChannelData(0);
      let error = 0;
      for (let i = rate * 0.2; i < rate * 1.9; i++) error = Math.max(error, Math.abs(flat[i] - ref[i + rate * 37.9]));
      result.flatError = error;
      fallback.dispose();
      return result;
    });
    console.log(results);
    assert.ok(results.starts.length >= 6);
    assert.ok(results.normal.rms > 0.04 && results.muted.peak < 1e-5 && results.solo.rms > 0.01);
    assert.ok(results.max.peak <= 0.960001 && results.max.rms > results.normal.rms);
    assert.ok(Math.abs(results.lag) < 8 && results.correlation > 0.72);
    assert.ok(results.flatError < 0.005);
  } finally {
    await browser.close();
  }
})().catch(e => {
  console.error(e);
  process.exitCode = 1;
});
