import { Clock, demo } from './audio.js';
import { Run } from './engine.js';
import { bind } from './input.js';
import { createScene } from './scene.js';
import { openEditor } from './editor.js';
import { generate, validate } from './analysis.js';
import { read, write } from './library.js';
const $ = s => document.querySelector(s),
  menu = $('#menu'),
  game = $('#game'),
  modal = $('#modal'),
  studio = $('#studio');
const shapes = {
  sound: 'M3 9h4l5-5v16l-5-5H3z M16 9q3 3 0 6M19 5q6 7 0 14',
  mute: 'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6',
  options: 'M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
  full: 'M4 10V4h6m4 0h6v6M4 14v6h6m4 0h6v-6',
  edit: 'M3 16v5h5L21 8l-5-5zM13 6l5 5M13 21h8',
  play: 'M6 3v18l15-9z',
  pause: 'M7 4h3v16H7zM14 4h3v16h-3z',
  trophy: 'M6 3h12v5a6 6 0 0 1-12 0zM6 5H2q0 7 5 7m11-7h4q0 7-5 7m-5 2v6m-5 1h10',
  switch: 'M8 5l7 7-7 7',
  jump: 'M12 21V4m-7 7 7-7 7 7',
  slide: 'M12 3v17m-7-7 7 7 7-7',
  left: 'M21 12H3m8-8-8 8 8 8',
  right: 'M3 12h18m-8-8 8 8-8 8',
  shoot: 'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 2v5m0 10v5M2 12h5m10 0h5M12 12h.1',
};
function icon(name) {
  return `<svg viewBox="0 0 24 24" fill="${['pause', 'play'].includes(name) ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${shapes[name]}"/></svg>`;
}
for (const k of ['options', 'full', 'pause', 'play', 'edit', 'switch']) $('#' + k).insertAdjacentHTML('afterbegin', icon(k));
$('footer').innerHTML = ['jump', 'slide', 'left', 'shoot']
  .map(
    (k, i) =>
      `<span>${icon(k)}${i === 2 ? icon('right') : ''}${['Saut', 'Glissade', 'Couloir', matchMedia('(pointer:coarse)').matches ? 'Toucher · Tir' : 'Espace · Tir'][i]}</span>`
  )
  .join('');
$('#wave').innerHTML = Array.from(
  { length: 20 },
  (_, i) => `<i style="height:${15 + 80 * Math.abs(Math.sin(i * 0.68) * Math.cos(i * 0.28))}%"></i>`
).join('');
const prefs = {
  volume: 0.85,
  effects: 0.4,
  offset: 0,
  vibrate: true,
  reduced: matchMedia('(prefers-reduced-motion)').matches,
  dim: false,
  low: false,
  ...JSON.parse(localStorage.waySettings || '{}'),
};
const ctx = new AudioContext(),
  clock = new Clock(ctx),
  draw = createScene($('#world'));
let buffer, chart, key,
  pending,
  mode = 'menu',
  run,
  start,
  end,
  practice,
  lastFeedback;
const recordKey = () => 'wayRecord/' + key + '/' + chart.difficulty;
const record = () => JSON.parse(localStorage[recordKey()] || '{"score":0,"best":0}');
const stamp = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
function settings() {
  localStorage.waySettings = JSON.stringify(prefs);
  clock.volume = prefs.mute ? 0 : prefs.volume;
  clock.effects = prefs.mute ? 0 : prefs.effects;
  $('#sound').innerHTML = icon(prefs.mute ? 'mute' : 'sound');
}
settings();
$('#sound').onclick = () => {
  prefs.mute = !prefs.mute;
  settings();
};
$('#full').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.());
function home() {
  mode = 'menu';
  clock.pause();
  modal.close();
  studio.hidden = game.hidden = true;
  menu.hidden = false;
  $('#info strong').textContent = chart.name;
  $('#info small').textContent = Math.round(chart.bpm) + ' BPM   •   ' + stamp(buffer.duration);
  $('#record').innerHTML = icon('trophy') + ' Record <b>' + record().score.toLocaleString('fr-FR') + '</b>';
  for (const btn of $('#levels').children) {
    btn.classList.toggle('active', btn.textContent === chart.difficulty);
    btn.onclick = () => {
      const difficulty = btn.textContent;
      if (chart.difficulty === difficulty) return;
      const variants = { ...chart.variants, [chart.difficulty]: { events: chart.events, fx: chart.fx } };
      const mix = variants[difficulty] || (key === 'demo' ? demo(ctx, difficulty).chart : generate(buffer, difficulty, chart.name));
      chart = { ...chart, events: mix.events, fx: mix.fx, difficulty, variants };
      home();
    };
  }
}
function akatsuki() {
  key = 'demo';
  ({ buffer, chart } = demo(ctx));
  home();
}

async function boss(saved) {
  modal.close();
  menu.inert = true;
  $('#info strong').textContent = 'Boss 1';
  $('#info small').textContent = 'Chargement…';
  try {
    const load = async path => {
      const response = await fetch('./tracks/boss1.' + path, { signal: AbortSignal.timeout(30000) });
      if (!response.ok) throw new Error(response.statusText);
      return path === 'mp3' ? ctx.decodeAudioData(await response.arrayBuffer()) : response.json();
    };
    [buffer, chart] = await Promise.all([key === 'boss1' ? buffer : load('mp3'), saved || load('json')]);
    key = 'boss1';
    home();
  } catch (error) {
    console.error(error);
    akatsuki();
    panel('Boss 1 indisponible', '<p>Vérifiez votre connexion puis réessayez.</p>', [
      ['Réessayer', () => boss(saved)],
      ['Jouer à Akatsuki', home],
    ]);
  } finally {
    menu.inert = false;
  }
}
if (new URLSearchParams(location.search).get('track') === 'akatsuki') akatsuki();
else boss();

function panel(title, body, buttons) {
  modal.innerHTML = '<h2>' + title + '</h2>' + body;
  for (const [name, fn] of buttons) {
    const b = document.createElement('button');
    b.textContent = name;
    if (!modal.querySelector('button')) b.className = 'primary';
    b.onclick = fn;
    modal.append(b);
  }
  if (!modal.open) modal.showModal();
}
$('#track').onclick = async () => {
  const buttons = [
    ['Boss 1 · Original', () => boss()],
    ['Akatsuki · Original', akatsuki],
  ];
  for (const id of await read('charts')) {
    const saved = await read('charts', id);
    buttons.push([
      saved.name + ' · ' + saved.difficulty,
      async () => {
        if (id === 'boss1') return boss(saved);
        const data = id === 'demo' ? demo(ctx).buffer : await ctx.decodeAudioData(await (await read('audio', id)).arrayBuffer());
        key = id;
        chart = saved;
        buffer = data;
        home();
      },
    ]);
  }
  panel(
    'Morceaux',
    '',
    buttons.concat([
      ['+ Importer dans l’éditeur', edit],
      ['Retour', home],
    ])
  );
};
function options() {
  panel(
    'Réglages',
    Object.entries({
      volume: 'Musique',
      effects: 'Effets sonores',
      offset: 'Décalage (ms)',
      vibrate: 'Vibrations',
      reduced: 'Mouvements réduits',
      dim: 'Lumières atténuées',
      low: 'Mode léger · 30 FPS',
    })
      .map(
        ([k, label]) =>
          `<label>${label}<input id="${k}" ${k === 'offset' ? 'type="number" min="-350" max="350"' : typeof prefs[k] === 'boolean' ? 'type="checkbox" ' + (prefs[k] ? 'checked' : '') : 'type="range" min="0" max="1" step=".01"'} value="${prefs[k]}"></label>`
      )
      .join(''),
    [
      ['Calibrer', calibrate],
      ['Retour', home],
    ]
  );
  for (const el of modal.querySelectorAll('input'))
    el.oninput = () => {
      prefs[el.id] = el.type === 'checkbox' ? el.checked : Math.max(-350, Math.min(350, +el.value));
      if (el.type === 'range') prefs.mute = false;
      settings();
    };
}
$('#options').onclick = options;
let calibration;
function stopCalibration() {
  calibration?.stop();
  calibration = null;
}
async function calibrate() {
  await ctx.resume();
  const start = ctx.currentTime + 0.6,
    taps = new Map();
  const source = (calibration = ctx.createBufferSource()),
    click = ctx.createBuffer(1, ctx.sampleRate * 0.65, ctx.sampleRate);
  const a = click.getChannelData(0);
  for (let i = 0; i < 2200; i++) a[i] = 0.46 * Math.sin((i * 5655) / ctx.sampleRate) * Math.exp(-i / 400);
  source.buffer = click;
  source.loop = true;
  source.connect(ctx.destination);
  source.start(start);
  function tap(e) {
    const t = ctx.currentTime - start - (performance.now() - e.timeStamp) / 1000,
      n = Math.round(t / 0.65);
    if (n < 0) return;
    taps.set(n, (t - n * 0.65) * 1000);
    $('#count').textContent = taps.size;
    if (taps.size === 8) {
      stopCalibration();
      const values = [...taps.values()].sort((a, b) => a - b);
      prefs.offset = Math.round((values[3] + values[4]) / 2);
      settings();
      options();
    }
  }
  panel(
    'Calibration',
    '<p>Appuyez au rythme des clics avec votre casque habituel. Le test utilise son propre volume.</p><b id="count">0</b> / 8',
    [
      ['Taper', tap],
      [
        'Annuler',
        () => {
          stopCalibration();
          options();
        },
      ],
    ]
  );
}
function edit() {
  ctx.resume();
  modal.close();
  mode = 'editor';
  game.hidden = menu.hidden = true;
  studio.hidden = false;
  function save(c) {
    chart = c;
    return write(key, c, pending).then(() => {
      pending = null;
    });
  }
  openEditor({
    root: studio,
    ctx,
    chart,
    buffer,
    onExit: home,
    onSave: save,
    onImport: async file => {
      const data = await ctx.decodeAudioData(await file.arrayBuffer());
      pending = file;
      key = crypto.randomUUID();
      buffer = data;
      return data;
    },
    onTest: (c, a, b) => {
      begin(a, b, true);
    },
  });
}
$('#edit').onclick = edit;
$('#play').onclick = () => begin(0, buffer.duration, false);
function begin(a, b, test) {
  chart.fx.sort((x, y) => x.time - y.time);
  const errors = validate(chart, buffer.duration);
  if (!chart.events.length) errors.push('Ajoutez des gestes dans le studio.');
  if (errors.length) {
    panel('Partition à corriger', '<p></p>', [
      ['Éditeur', edit],
      ['Accueil', home],
    ]);
    modal.querySelector('p').textContent = errors.slice(0, 4).join(' • ');
    return;
  }
  start = a;
  end = b;
  practice = test;
  run = new Run(chart, a, b, test);
  lastFeedback = null;
  studio.hidden = menu.hidden = true;
  game.hidden = false;
  resume(test || run.events[0]?.time < 1.6 ? a - 1.6 : a);
}
function resume(t) {
  modal.close();
  document.activeElement?.blur();
  ctx.resume();
  mode = 'run';
  clock.play(buffer, t);
}
function again() {
  begin(start, end, practice);
}
function actions() {
  return [['Rejouer', again], ...(practice ? [['Studio', edit]] : []), ['Accueil', home]];
}
function pause() {
  if (mode !== 'run') return;
  mode = 'pause';
  const t = clock.pause();
  panel('Pause', '<p>Flèches ou balayages pour bouger. Espace ou toucher bref pour tirer.</p>', [
    ['Reprendre', () => resume(t)],
    ...actions(),
  ]);
}
$('#pause').onclick = pause;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
});
window.addEventListener('pagehide', pause);
ctx.onstatechange = () => {
  if (ctx.state !== 'running') pause();
};
modal.oncancel = e => {
  e.preventDefault();
  stopCalibration();
  if (mode === 'pause') resume(clock.offset);
  else home();
};
window.addEventListener('keydown', e => {
  if (mode === 'run' && ['Escape', 'KeyP'].includes(e.code)) {
    e.preventDefault();
    pause();
  }
});
function finish() {
  mode = 'result';
  clock.pause();
  const r = record(),
    won = !run.failed && !practice;
  if (won)
    localStorage[recordKey()] = JSON.stringify({
      score: Math.max(run.score, r.score),
      best: Math.max(run.best, r.best),
      accuracy: Math.max(run.accuracy, r.accuracy || 0),
    });
  panel(
    practice ? 'Entraînement' : won ? 'Victoire' : 'Défaite',
    `<b>${run.grade}　 ${run.score.toLocaleString('fr-FR')} pts</b><p>Précision　${run.accuracy.toFixed(1)} %<br>Combo max　×${run.best}<br>${won && run.score > r.score ? 'Nouveau record !' : practice ? '' : 'Record　' + r.score}</p>`,
    actions()
  );
}
bind(game, (type, ts) => {
  if (mode !== 'run') return false;
  const t = clock.time(ts) - prefs.offset / 1000;
  if (t >= start - 0.2 && t < end) run.gesture(type, t);
});
const labels = {
  jump: '↑ Saut',
  slide: '↓ Glissade',
  left: '← Gauche',
  right: '→ Droite',
  shoot: matchMedia('(pointer:coarse)').matches ? '◎ Toucher' : '◎ Tir · Espace',
};
const colors = { jump: '#ff633a', slide: '#f079ff', shoot: '#61faff', left: '#ffcb45', right: '#ffcb45' };
const nodes = [];
function hud(time, marks) {
  $('#score').textContent = String(run.score).padStart(6, '0');
  $('#hp div').style.transform = 'scaleX(' + run.life / 100 + ')';
  $('#progress div').style.transform = 'scaleX(' + Math.max(0, (time - start) / (end - start)) + ')';
  $('#stats').innerHTML = Math.round(run.accuracy) + ' %　<b>' + (run.fever ? 'EUPHORIE ' : '') + '×' + run.combo + '</b>';
  const next = run.events[run.index];
  $('#tip').textContent = next && next.time - time <= next.lead ? labels[next.type] : practice ? 'Entraînement' : chart.name;
  const fb = run.feedback;
  if (fb && fb !== lastFeedback) {
    lastFeedback = fb;
    clock.sfx(!!fb.points);
    if (prefs.vibrate) navigator.vibrate?.(fb.points ? 9 : 28);
    $('#feedback').textContent = fb.label + (fb.points ? ' +' + fb.points : '');
    $('#feedback').style.color = fb.points ? '#fff' : '#ff705f';
  }
  $('#feedback').style.opacity = fb ? Math.max(0, 1.5 - (time - fb.time) * 3) : 0;
  nodes.forEach(n => (n.hidden = true));
  marks.forEach(({ x, y, event }, i) => {
    let n = nodes[i];
    if (!n) {
      n = nodes[i] = document.createElement('div');
      n.className = 'cue';
      $('#cues').append(n);
    }
    if (n.dataset.type !== event.type) {
      n.dataset.type = event.type;
      n.innerHTML = icon(event.type) + '<i></i>';
      n.style.color = colors[event.type];
    }
    n.hidden = false;
    n.style.left = x + 'px';
    n.style.top = y + 'px';
    const dt = event.time - time;
    n.lastChild.style.transform = 'scale(' + (1 + Math.max(0, dt) * 1.25) + ')';
    n.lastChild.style.opacity = Math.min(1, 1.2 - dt * 1.7);
    n.style.background = Math.abs(dt) <= event.window ? '#fff' : '#061427';
  });
}
function effects(t) {
  const fx = { environment: 0, light: 1, camera: 0, particles: 0, roadTime: t };
  let previous = 1;
  for (const e of chart.fx) {
    if (e.time > t) continue;
    if (e.type === 'speed') {
      fx.roadTime += (t - e.time) * (e.value - previous);
      previous = e.value;
    } else fx[e.type] = e.value;
  }
  const beat = chart.beats.findLast(b => b <= t);
  fx.pulse = beat == null ? 0 : Math.exp(-9 * (t - beat));
  return fx;
}
let last = -100;
function frame(ms) {
  requestAnimationFrame(frame);
  if (modal.open || !['run', 'menu'].includes(mode) || ms - last < (prefs.low || mode === 'menu' ? 32 : 0)) return;
  last = ms;
  const idle = mode === 'menu',
    time = idle ? ms * 0.001 : clock.time() - prefs.offset / 1000;
  const fx = idle ? { environment: 0, pulse: 0 } : effects(time);
  const sky = $('#sky');
  sky.style.transform = prefs.reduced ? '' : 'translateX(' + Math.sin(time * 0.23) * 0.9 + '%)';
  sky.style.filter = prefs.dim
    ? 'brightness(.8)'
    : fx.environment
      ? 'hue-rotate(' +
        -32 * fx.environment +
        'deg) saturate(' +
        (1 + 0.4 * fx.environment) +
        ') brightness(' +
        (1 + (prefs.low ? 0 : 0.12 * fx.pulse)) +
        ')'
      : '';
  if (idle) {
    draw({ ...prefs, time, menu: true });
    return;
  }
  run.tick(time);
  const marks = draw({
    ...prefs,
    ...fx,
    time,
    lane: run.lane,
    events: run.events,
    action: run.action,
    duration: run.duration,
    age: run.age,
    hit: run.hit,
    fever: run.fever || (fx.particles > 0.7 && fx.pulse > 0.3),
  });
  hud(time, marks);
  if (time >= end || run.failed) finish();
}
requestAnimationFrame(frame);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js');
