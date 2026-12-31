import * as T from './three.js';
import { createScore } from './score100.js';
import { createVolcano } from './magma100.js';
import { frameCamera, landscape, smooth } from './caldera100.js';
import { keepScreenAwake } from './screen-awake.js';
import { outputTime } from './sync.js';
import { stamp } from './formats.js';

const $ = id => document.getElementById(id);
const query = new URLSearchParams(location.search);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mode = reduced ? 'off' : localStorage.riftCamera26 || 'stable';
const lite = query.has('lite') || localStorage.riftGraphics === 'lite';
const film = $('film'),
  seek = $('seek'),
  play = $('play'),
  chap = $('chap'),
  glow = $('glow');
const ctx = new AudioContext(),
  master = ctx.createGain();
master.gain.value = Number(localStorage.riftVolume ?? 85) / 100;
master.connect(ctx.destination);
const cap = x => T.MathUtils.clamp(x, 0, 202.56);
glow.value = localStorage.riftGlow100 || 85;
async function load() {
  const web = new T.WebGLRenderer({ canvas: film, antialias: !lite, powerPreference: 'high-performance' });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(48, 1, 0.08, 165);
  scene.background = new T.Color(0x151d34);
  scene.fog = new T.FogExp2(0x29304d, 0.013);
  const [data, buffer, divas, volcano, terrain] = await Promise.all([
    fetch('tracks/myboy/sync.json').then(r => r.json()),
    fetch('tracks/myboy/music.mp3')
      .then(r => r.arrayBuffer())
      .then(a => ctx.decodeAudioData(a)),
    query.has('mountainOnly') ? null : import('./divas100.js').then(m => m.createDivas(lite)),
    createVolcano(lite),
    landscape(scene, lite),
  ]);
  if (Math.abs(buffer.duration - 202.56) > 0.05) throw Error('Master incompatible');
  const score = createScore(data);
  volcano.mountain.position.set(3, -6, -38);
  volcano.mountain.scale.setScalar(1.4);
  scene.add(volcano.mountain);
  const hemi = new T.HemisphereLight(0xb4cdff, 0xfb6454, 1.3);
  const light = (color, x, y, z) => {
    const l = new T.DirectionalLight(color);
    l.position.set(x, y, z);
    scene.add(l);
    return l;
  };
  const key = light(0xffd9c3, 5, 8, 7),
    rim = light(0xff9560, 1, 3, -6),
    edge = light(0x87baff, -7, 4, 0);
  const core = new T.PointLight(0xff491b, 46, 22);
  core.position.set(0, 2, 2);
  scene.add(hemi, core);
  if (divas)
    divas.actors.forEach((a, i) => {
      a.position.set(
        ...[
          [-6, 0, 0],
          [6, 0.1, -2],
          [-1.85, 1.3, -10],
        ][i]
      );
      a.rotation.y = [0.66, -0.75, 0.24][i];
      scene.add(a);
    });
  const glint = new T.PointLight(0xff9a68, 0, 4);
  scene.add(glint);
  let debug;
  if (query.has('debug')) {
    const canvas = document.createElement('canvas');
    canvas.id = 'debug';
    canvas.width = 460;
    canvas.height = 270;
    document.body.append(canvas);
    debug = canvas.getContext('2d');
    debug.scale(2, 2);
  }
  let origin = 0,
    source = null,
    offset = cap(Number(query.get('t')) || 0),
    size = 1,
    frame,
    timeout,
    drag = false,
    last = -1,
    slow = 0;
  function resize() {
    web.setPixelRatio(
      Math.min(devicePixelRatio, Math.sqrt((lite ? 380000 : 1050000) / (innerWidth * innerHeight))) * size
    );
    web.setSize(innerWidth, innerHeight, false);
  }
  resize();
  function draw(t) {
    const s = score(t);
    s.fire = !query.has('noFire');
    const gain = Number(glow.value) / 85;
    film.style.filter = gain === 1 ? 'none' : 'brightness(' + (0.5 + 0.5 * gain) + ')';
    frameCamera(camera, Number(query.get('camera') ?? t), innerWidth / innerHeight, mode);
    const awake = 0.05 + 0.95 * smooth(8, 12, t),
      flare = smooth(162.6, 164, t) * (1 - smooth(185, 196, t));
    key.intensity = awake * (1.44 + s.lead * 0.45);
    hemi.intensity = 0.18 + 0.87 * awake + 0.24 * s.strings;
    edge.intensity = 0.28 + 0.95 * awake + 0.41 * s.synth;
    rim.intensity = (0.3 + 1.1 * awake + 3 * s.pressure + 3 * flare) * gain;
    core.intensity = gain * (3 + 12 * awake + 42 * s.pressure + 22 * s.bass + 14 * s.kick + 45 * flare);
    scene.fog.density = 0.01 + 0.002 * s.air;
    const tear = smooth(196.5, 198.03, t);
    glint.position.set(-4.83, 8.52 - tear * 3.65, 0.43);
    glint.intensity = 0.52 * Math.sin(Math.PI * tear);
    terrain(t, s);
    volcano.update(t, s);
    if (divas) {
      divas.actors[1].position.y = 0.1 - 11 * (1 - smooth(42.7, 45.1, t));
      divas.actors[2].position.y = 1.3 - 12 * (1 - smooth(65, 70, t));
      divas.actors[1].visible = t > 42.7;
      divas.actors[2].visible = t > 65;
      divas.update(t, s);
    }
    web.render(scene, camera);
    $('time').textContent = stamp(t) + ' / 3:22';
    if (!drag) seek.value = t;
    chap.selectedIndex = s.act - 1;
    if (debug) {
      debug.fillStyle = '#061027db';
      debug.fillRect(0, 0, 230, 135);
      debug.font = '12px monospace';
      debug.fillStyle = 'white';
      debug.fillText(t.toFixed(3) + ' s   Δ riff ' + s.hit.toFixed(3), 6, 17);
      debug.fillText('Guitare   Voix   Kick   Snare', 6, 35);
      ['guitar', 'lead', 'kick', 'snare'].forEach((name, j) => {
        debug.strokeStyle = ['#ffc25a', '#9dfbef', '#ed7460', '#aaaaff'][j];
        debug.beginPath();
        for (let x = 0; x < 220; x += 2) debug.lineTo(5 + x, 103 - 60 * score(cap(t + (x - 110) * 0.015))[name]);
        debug.stroke();
      });
      debug.fillRect(115, 40, 1, 66);
      debug.fillText(web.info.render.triangles + ' triangles · ' + web.info.render.calls + ' appels', 6, 125);
    }
    return s;
  }
  const current = () => (source ? cap(outputTime(ctx) - origin) : offset);
  const tick = () => {
    const t = current();
    if (last >= 0 && t - last > 0.044 && t - last < 0.5 && ++slow === 25 && size > 0.66) {
      size *= 0.8;
      resize();
      slow = 0;
    }
    last = t;
    draw(cap(t - Number(localStorage.riftVisual || 0) / 1000));
    if (source) frame = requestAnimationFrame(tick);
  };
  function reveal() {
    clearTimeout(timeout);
    document.body.classList.remove('hide');
    if (source && !drag) timeout = setTimeout(() => document.body.classList.add('hide'), 4500);
  }
  function pause(at = current()) {
    offset = at;
    if (source) {
      source.onended = null;
      source.stop();
      source.disconnect();
      source = null;
    }
    cancelAnimationFrame(frame);
    keepScreenAwake(false);
    play.textContent = at >= 202.55 ? 'Rejouer' : 'Lecture';
    reveal();
    draw(at);
  }
  function start(at) {
    if (document.hidden) return;
    if (source) {
      source.onended = null;
      source.stop();
      source.disconnect();
      cancelAnimationFrame(frame);
    }
    source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(master);
    origin = ctx.currentTime - at;
    source.onended = () => pause(202.56);
    source.start(0, at);
    play.textContent = 'Pause';
    keepScreenAwake(true);
    reveal();
    last = -1;
    tick();
  }
  play.onclick = async () => {
    if (source) return pause();
    await ctx.resume();
    start(offset >= 202.55 ? 0 : offset);
  };
  film.onclick = () => (source ? reveal() : play.click());
  document.addEventListener('focusin', reveal);
  document.addEventListener('pointermove', event => {
    if (event.pointerType === 'mouse') reveal();
  });
  for (const node of [chap, glow, seek, play]) {
    node.addEventListener('pointerdown', () => clearTimeout(timeout));
    node.addEventListener('pointerup', reveal);
  }
  window.onresize = () => {
    resize();
    draw(current());
  };
  let resume = false;
  seek.oninput = () => {
    drag = true;
    const t = Number(seek.value);
    if (source) {
      resume = true;
      pause(t);
    }
    offset = t;
    draw(t);
  };
  seek.onchange = () => {
    drag = false;
    if (resume) start(offset);
    resume = false;
    reveal();
  };
  chap.onchange = () => {
    const t = Number(chap.value);
    if (source) start(t);
    else pause(t);
  };
  glow.oninput = () => {
    localStorage.riftGlow100 = glow.value;
    draw(current());
    reveal();
  };
  document.onkeydown = e => {
    if (e.code === 'Space' && e.target === document.body) {
      e.preventDefault();
      play.click();
    }
  };
  const suspend = () => {
    resume = false;
    if (source) pause();
  };
  document.onvisibilitychange = () => {
    if (document.hidden) suspend();
  };
  window.onpagehide = suspend;
  ctx.onstatechange = () => {
    if (ctx.state !== 'running') suspend();
  };
  if (query.has('check')) window.check = { draw, web, scene, camera, score, current };
  draw(offset);
  $('status').hidden = true;
  play.disabled = false;
  if ('serviceWorker' in navigator && !navigator.serviceWorker.controller) warmCache(lite).catch(console.warn);
}
load().catch(err => {
  console.error(err);
  $('status').textContent = 'Chargement impossible. Vérifie la connexion et WebGL, puis recharge la page.';
});

// A first visit through a shared preview link bypasses the game shell.
// Populate the verified offline cache only for the chosen level of detail.
async function warmCache(lite) {
  await navigator.serviceWorker.register('./sw.js');
  await navigator.serviceWorker.ready;
  const variant = lite ? 'divas100lite' : 'divas100';
  for (const file of [
    'music.mp3',
    'sync.json',
    'crust.json',
    'magma.bin',
    'magma.json',
    variant + '.json',
    variant + '.bin',
  ]) {
    const response = await fetch('tracks/myboy/' + file, { cache: 'force-cache' });
    await response.blob();
  }
}
