import {compact} from './spectra-quality.js';
import * as T from './three.js';
import { makeWorld } from './myboy-world.js';
import { keepScreenAwake } from './screen-awake.js';
import { outputTime } from './sync.js';
import { stamp } from './formats.js';

const $ = id => document.getElementById(id);
const query = new URLSearchParams(location.search);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mode = reduced ? 'off' : localStorage.riftCamera26 || 'stable';
const lite = query.has('lite') || compact();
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
  const [{web,scene,camera,score,paint},buffer]=await Promise.all([
    makeWorld(film,lite,query),
    fetch('tracks/myboy/music.mp3').then(r=>r.arrayBuffer()).then(a=>ctx.decodeAudioData(a))
  ]);
  if (Math.abs(buffer.duration - 202.56) > 0.05) throw Error('Master incompatible');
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
    const s=paint(t,mode,Number(glow.value)/85,innerWidth/innerHeight);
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
  if ('serviceWorker' in navigator && !navigator.serviceWorker.controller) {
    warmCache(lite).then(()=>{film.dataset.warmed='yes'}).catch(console.warn);
  }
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
  // ready can resolve before clients.claim() reaches this page. In that case
  // a direct MP3 request misses the worker, leaving the first offline seek broken.
  if (!navigator.serviceWorker.controller) {
    await new Promise(resolve=>navigator.serviceWorker.addEventListener('controllerchange',resolve,{once:true}));
  }
  const variant = lite ? '-lite' : '';
  for (const file of [
    'music.mp3',
    'sync.json',
    'basalt.webp','melt.webp','embers.webp','basin119.bin',
    'phoenix'+variant+'.bin','strata119'+variant+'.bin',
  ]) {
    const response = await fetch('tracks/myboy/' + file, { cache: 'force-cache' });
    await response.blob();
  }
}
