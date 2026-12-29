import { actionsUI, paths } from './symbols.js';
import { Clock, demo } from './audio.js';
import { Run } from './engine.js';
import { bind } from './input.js';
import { renderer } from './renderer.js';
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
  ...paths,
};
function icon(name) {
  return `<svg viewBox="0 0 24 24" fill="${['pause', 'play'].includes(name) ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${shapes[name]}"/></svg>`;
}
for (const k of ['options', 'full', 'pause', 'play', 'edit', 'switch']) $('#' + k).insertAdjacentHTML('afterbegin', icon(k));
const pads = {};
for (const [type, [name, color, shortcut]] of Object.entries(actionsUI)) {
  const button = document.createElement('button');
  button.dataset.action = type;
  button.style.setProperty('--ink', color);
  button.innerHTML = icon(type) + '<span>' + name + '</span>';
  button.title = name + ' · ' + shortcut;
  $(type === 'left' || type === 'right' ? '#depth' : '#moves').append(button);
  pads[type] = button;
}
function legend() {
  $('footer').innerHTML = Object.entries(actionsUI)
    .map(
      ([k, [name, , shortcut]]) =>
        '<span>' +
        icon(k) +
        (matchMedia('(pointer:coarse)').matches ? (prefs.swipes ? (k === 'shoot' ? 'Tap' : shortcut) + ' ' : '') : shortcut + ' ') +
        name +
        '</span>'
    )
    .join('');
  $('#controls').hidden = prefs.swipes;
}
$('#wave').innerHTML = Array.from(
  { length: 20 },
  (_, i) => `<i style="height:${15 + 80 * Math.abs(Math.sin(i * 0.68) * Math.cos(i * 0.28))}%"></i>`
).join('');
const prefs = {
  volume: 0.85,
  effects: 0.4,
  offset: 0,
  vibrate: true,
  swipes: false,
  reduced: matchMedia('(prefers-reduced-motion)').matches,
  dim: false,
  low: false,
  ...JSON.parse(localStorage.waySettings || '{}'),
};
const ctx = new AudioContext(),
  clock = new Clock(ctx),
  draw = await renderer($('#world'), prefs.low, alignStrike);
let buffer,
  chart,
  key,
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
  legend();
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
  $('.home').inert = $('.tools').inert = false;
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
  $('.home').inert = $('.tools').inert = true;
  $('#info strong').textContent = 'Boss 1';
  $('#info small').textContent = 'Chargement…';
  try {
    const load = async path => {
      const response = await fetch(path === 'mp3' ? './tracks/boss1/music.mp3' : './tracks/boss1.json', { signal: AbortSignal.timeout(30000) });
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
    $('.home').inert = $('.tools').inert = false;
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
      swipes: 'Balayages au lieu des boutons',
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
      [
        'Taper',
        e => {
          if (!e.detail && !e.pointerType) tap(e);
        },
      ],
      [
        'Annuler',
        () => {
          stopCalibration();
          options();
        },
      ],
    ]
  );
  modal.querySelector('button').onpointerdown = e => {
    if (e.button === 0) {
      e.preventDefault();
      tap(e);
    }
  };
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
  const help = prefs.swipes
    ? 'Balayez vers la gauche pour le fond, vers la droite pour l’avant. Touchez pour tirer.'
    : 'Appuyez quand le symbole atteint la ligne dorée. Couloirs à gauche, actions à droite.';
  panel('Pause', '<p>' + help + '</p>', [
    ['Reprendre', () => resume(t)],
    [
      prefs.swipes ? 'Utiliser les boutons' : 'Utiliser les balayages',
      () => {
        prefs.swipes = !prefs.swipes;
        settings();
        resume(t);
      },
    ],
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
bind(
  game,
  (type, ts) => {
    if (mode !== 'run') return false;
    const t = clock.time(ts) - prefs.offset / 1000;
    if (t >= start - 0.2 && t < end) {
      run.gesture(type, t);
      feedback(t);
      if (!prefs.reduced && !prefs.swipes)
        pads[type].animate([{ transform: 'scale(.92)', backgroundColor: '#fff9' }, { transform: 'scale(1)' }], { duration: 140 });
    }
  },
  () => prefs.swipes
);

function feedback(time) {
  const fb = run.feedback;
  if (!fb || fb === lastFeedback) return;
  lastFeedback = fb;
  clock.sfx(!!fb.points, fb.type, fb.duration, fb.perfect, time - fb.time);
  if (prefs.vibrate) navigator.vibrate?.(fb.points ? 9 : 28);
  $('#feedback').textContent = fb.label + (fb.points ? ' +' + fb.points : '');
  $('#feedback').style.color = fb.points ? '#fff7de' : '#ff9079';
}
function hud(time) {
  $('#score').textContent = String(run.score).padStart(6, '0');
  $('#hp div').style.transform = 'scaleX(' + run.life / 100 + ')';
  $('#progress div').style.transform = 'scaleX(' + Math.max(0, (time - start) / (end - start)) + ')';
  const stats = Math.round(run.accuracy) + ' %　<b>' + (run.fever ? 'EUPHORIE ' : '') + '×' + run.combo + '</b>';
  if ($('#stats').innerHTML !== stats) $('#stats').innerHTML = stats;
  const next = run.events[run.index];
  const hint = next && next.time - time < Math.min(next.lead, 1.45) ? next.type : '';
  for (const [type, button] of Object.entries(pads)) button.classList.toggle('expected', hint === type);
  const title = hint ? actionsUI[hint][0] : practice ? 'Entraînement' : chart.name;
  if ($('#tip').textContent !== title) $('#tip').textContent = title;

  $('#strike').classList.toggle('hot', !!next && Math.abs(next.time - time) <= next.window);
  feedback(time);
  $('#feedback').style.opacity = lastFeedback ? Math.max(0, 1.4 - (time - lastFeedback.time) * 3.2) : 0;
}
function alignStrike(impactX) {
  if (mode === 'run') $('#strike').style.left = impactX + 'px';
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
function journeyTime(time) {
  if (key === 'demo') return Math.min(32, Math.max(0, time));
  if (key !== 'boss1') return Math.min(32, Math.max(0, (32 * time) / buffer.duration));
  const anchors = [
    [0, 0],
    [22.47, 5],
    [37.21, 11],
    [59.36, 16],
    [81.52, 20],
    [122.14, 22],
    [136.9, 24],
    [buffer.duration, 32],
  ];
  for (let i = 1; i < anchors.length; i++) {
    const [t1, b] = anchors[i],
      [t0, a] = anchors[i - 1];
    if (time < t1) return a + (b - a) * Math.max(0, (time - t0) / (t1 - t0));
  }
  return 32;
}
let last = -100;
function frame(ms) {
  requestAnimationFrame(frame);
  if (modal.open || !['run', 'menu'].includes(mode) || ms - last < (prefs.low || mode === 'menu' ? 32 : 0)) return;
  last = ms;
  const idle = mode === 'menu',
    time = idle ? ms * 0.001 : clock.time() - prefs.offset / 1000;
  const fx = idle ? { environment: 0, pulse: 0 } : effects(time);
  // The five scenes are authored in seconds for Akatsuki. Stretch the route
  // between musical landmarks for Boss 1 while leaving input times untouched.
  const route = idle ? 0 : journeyTime(time);
  const fade = (a, b) => Math.min(1, Math.max(0, (route - a) / (b - a)));
  const sunset = fade(3, 6) * (1 - fade(10, 12));
  const sanctuary = fade(14, 16) * (1 - fade(22, 25));
  $('#sky').style.transform = prefs.reduced ? '' : 'translateX(' + (0.95 - (1.9 * route) / 32) + '%)';
  $('#sky').style.filter = prefs.dim ? 'brightness(.78)' : '';
  $('#sunrise').style.opacity = fade(22.8, 25);
  $('#dusk').style.opacity = sunset * 0.86 + sanctuary * 0.96;
  if (!idle) fx.light *= 1 - sunset * 0.22 + (prefs.dim ? 0 : 0.18 * sanctuary);
  if (idle) {
    draw({ ...prefs, time, menu: true });
    return;
  }
  run.tick(time);
  draw({
    ...prefs,
    ...fx,
    route,
    time,
    lane: run.lane,
    events: run.events.filter(e => e.time - time <= e.lead && e.time - time >= -0.8),
    action: run.action,
    duration: run.duration,
    age: run.age,
    hit: run.hit,
    fever: run.fever || (fx.particles > 0.7 && fx.pulse > 0.3),
  });
  hud(time);
  if (time >= end || run.failed) finish();
}
requestAnimationFrame(frame);
