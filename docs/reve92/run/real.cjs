const { chromium } = require('playwright'),
  fs = require('fs');
const track=process.env.TRACK;const ver = process.argv[2];
async function play(profile) {
  const b = await chromium.launch({
    executablePath: '/usr/bin/chromium',
    args: [
      '--ignore-gpu-blocklist',
      '--use-gl=angle',
      '--use-angle=gl-egl',
      '--disable-software-rasterizer',
      '--enable-precise-memory-info',
      '--autoplay-policy=no-user-gesture-required',
      '--disable-dev-shm-usage',
    ],
  });
  try {
    const w = profile === 'wide' ? 568 : 320;
    const p = await b.newPage({ viewport: { width: w, height: 888 - w }, serviceWorkers: 'block', hasTouch: true });
    const errors = [];
    p.on('pageerror', err => {
      errors.push(err.message);
      console.error(err);
    });
    p.on('console', m => {
      if (/ERROR|sanctuaire|PROGRESS/.test(m.text())) console.log(m.text());
    });
    await p.addInitScript(() => {
      localStorage.riftMode = 'normal';
      localStorage.riftCamera26 = 'soft';
      window.skipped = 0;
      window.bossRun=location.hash.includes('boss1');
      let calls = 0,
        tri = 0,
        peak = 0,
        prev = 0;
      const proto = WebGL2RenderingContext.prototype;
      for (const name of ['drawElementsInstanced', 'drawElements', 'drawArrays', 'drawArraysInstanced', 'compileShader', 'linkProgram']) {
        const f = proto[name];
        proto[name] = function (...a) {
          if (name.startsWith('draw')) {
            calls++;
            const indexed = name.startsWith('drawElements'),
              n = a[indexed ? 1 : 2],
              instances = a[indexed ? 4 : 3] ?? 1;
            tri +=
              instances *
              (a[0] === this.TRIANGLES ? n / 3 : a[0] === this.TRIANGLE_STRIP || a[0] === this.TRIANGLE_FAN ? Math.max(n - 2, 0) : 0);
            return f.apply(this, a);
          }
          const now = performance.now();
          const ret = f.apply(this, a);
          peak = Math.max(peak, performance.now() - now);
          return ret;
        };
      }
      window.rows = [];
      window.enter = () => {
        calls = tri = 0;
        return performance.now();
      };
      window.leave = (t, stamp, n) => {
        let canvas = document.querySelector('#voyage');
        rows.push([
          t,
          stamp - prev,
          performance.now() - stamp,
          tri,
          calls,
          canvas.width,
          canvas.height,
          performance.memory?.usedJSHeapSize,
          peak,
          n,
          window.compact,
          window.played,
          window.degraded,
          window.budget,
          window.limited,
        ]);
        prev = stamp;
        if (rows.length % 100 === 0) console.log('PROGRESS', t);
        if (t >= (window.bossRun?147.2:166.1)) window.complete = true;
      };
    });
    await p.route('**/rift.js', async r => {
      const response = await r.fetch();
      let s = (await response.text())
        .replace(
          '    session.tick(t - Number',
          `
    if(!window.events){
     const actions=[], vb={w:innerWidth,h:innerHeight};
     for(const [i,n] of session.notes.entries()){
      const tt=n.time,{x,y,r}=target(vb.w,vb.h,n,tt);
      actions.push([tt,'press',n.side,tt,i,x,y,r,vb]);
      if(n.kind==='cut'){
       const a=directionAngle(n.direction);
       actions.push([tt+.02,'move',i,tt+.02,x+42*Math.cos(a),y+42*Math.sin(a)]);
      }
      if(n.kind==='flow'){
       for(let u=tt+.06;u<n.end;u+=.06){
        const v=target(vb.w,vb.h,n,u);
        actions.push([u,'move',i,u,v.x,v.y]);
       }
      }
      const end=Math.max(tt+.035,n.end);
      actions.push([end,'release',i,end]);
     }
     window.events=actions.sort((a,b)=>a[0]-b[0]);window.played=0;
    }
    while(window.events[window.played]?.[0]<=t){
      const [at,op,...args]=window.events[window.played++];
      session.tick(at);session[op](...args)
    }
    window.lastScore=[session.points,session.best,session.notes.length];
    session.tick(t - Number`
        )
        .replace('  render(lastDraw, session.notes', '  const stamp=window.enter();render(lastDraw, session.notes')
        .replace('stage ?? power, trails);', 'stage ?? power, trails);window.leave(t,stamp,session.notes.length);');
      if (process.env.GARDEN) s=s.replace(': -countdown * 3,',': 145,');
      if (profile !== 'adaptive')
        s = s.replace('  paceFrame(t);', profile === 'light' ? '  if(!window.rows.length)for(let i=0;i<5;i++)paceFrame(i*.22);' : '');
      await r.fulfill({ response, body: s });
    });
    await p.route('**/tunnel.js', async r => {
      const response = await r.fetch();
      await r.fulfill({
        response,
        body: (await response.text())
          .replace(
            'm.compact = panoramaOnly',
            'window.degraded=panoramaOnly;window.limited=limited;window.compact=m.compact = panoramaOnly'
          )
          .replace(
            'function glow(x, y, r, color, power) {',
            'function glow(x, y, r, color, power) {' +
              (ver === '82' && !process.env.NO_GUARD ? 'if(!Number.isFinite(x)){window.skipped++;return}' : '')
          ),
      });
    });
    await p.route('**/voyage.js', async r => {
      const response = await r.fetch();
      await r.fulfill({ response, body: (await response.text()).replace('const bloom = ', 'window.budget=budget;const bloom = ') });
    });
    await p.goto('http://127.0.0.1:47' + ver + '/#' + track + '', { timeout: 150000 });
    await p.waitForSelector('#start:enabled', { timeout: 120000 });
    const meta = await p.evaluate(() => {
      let gl = document.querySelector('#voyage').getContext('webgl2');
      return [
        performance.now(),
        navigator.userAgent,
        gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),
        document.querySelector('#autoMotion').value,
        document.querySelector('#quality').value,
      ];
    });
    await p.tap('#start', { timeout: 100000 });
    console.log('start', ver, profile, meta);
    await p
      .waitForFunction(() => window.complete, null, { timeout: 260000, polling: 2000 })
      .catch(e => console.log(e));
    let result = await p.evaluate(() => ({
      rows,
      skipped,
      score: window.lastScore,
      assets: performance
        .getEntriesByType('resource')
        .filter(a => /cosmos|iris83|tides|.bin|music.mp3/.test(a.name))
        .map(a => [a.name, a.duration, a.decodedBodySize]),
    }));
    fs.writeFileSync(__dirname + (process.env.GARDEN?'/garden':'/play') + track + ver + profile + '.json', JSON.stringify({ meta, errors, ...result }));
    console.log('end', profile, result.rows.length, result.rows.at(-1));
  } finally {
    await b.close();
  }
}
(async () => {
  const profiles = process.argv.slice(3);
  if (!profiles.length) profiles.push('wide', 'light', 'adaptive');
  if (process.env.PARALLEL) await Promise.all(profiles.map(play));
  else for (const profile of profiles) await play(profile);
})().catch(e => {
  console.error(e);
  process.exit(1);
});
