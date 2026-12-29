import { atelier } from './atelier.js';
import { outputTime, settings } from './sync.js';
let draft, openStudio;
import { Clock } from './audio.js';
import { chart, Session, geometry } from './orbs.js';
import { ready, render } from './tunnel.js';
const $ = id => document.getElementById(id);
const audio = new AudioContext(),
  clock = new Clock(audio);
let state = 'home',
  buffer,
  session,
  bursts = [],
  frozen = 0;
const record = 'way.rift.boss1.flow';
const fmt = n =>
  String(n)
    .padStart(6, '0')
    .replace(/(...)$/, ' $1');
const labels = { tap: 'Toucher', cut: 'Trancher', hold: 'Maintenir' };
const board = $('field');
// Prefer the frame actually reaching the output device to the render head.
function heard(timestamp = performance.now()) {
  const delta = outputTime(audio, timestamp) - clock.origin;
  return delta - Number($('delay').value) / 1000;
}
$('delay').value = localStorage.riftDelay || 0;
$('delay').oninput = () => {
  localStorage.riftDelay = $('delay').value;
  $('ms').textContent = $('delay').value + ' ms';
};
$('delay').oninput();
$('buzz').checked = localStorage.riftBuzz !== 'off';
$('buzz').onchange = () => (localStorage.riftBuzz = $('buzz').checked ? 'on' : 'off');
$('vibration').hidden = !navigator.vibrate;
settings(audio, clock);
function pulse(duration) {
  if ($('buzz').checked && navigator.vibrate) navigator.vibrate(duration);
}
function showBest() {
  const high = Number(localStorage.getItem(record));
  $('best').textContent = high ? 'Record · ' + fmt(high) : '';
}
function feedback(note, time, value) {
  const hit = value > 0;
  bursts.push({ note, time, hit });
  if (hit) pulse(note.kind === 'cut' ? 22 : note.kind === 'hold' ? 16 : 10);
  $('verdict').textContent = hit ? (value === 1 ? 'Parfait' : value > 0.8 ? 'Excellent' : 'Correct') : 'Manqué';
  if (hit && note.kind !== 'hold') {
    const ms = Math.round((note.down - note.time) * 1000);
    $('verdict').textContent += ' ' + (ms > 0 ? '+' : '') + ms + ' ms';
  }
  $('verdict').style.color = hit ? '#8bfffc' : '#ff7169';
  $('score').textContent = fmt(session.points);
  $('combo').textContent = session.combo ? session.combo + ' ×' : '';
}
async function start(resume = false) {
  await audio.resume();
  if (!resume) {
    session = new Session(draft ? structuredClone(draft.notes) : chart(), feedback);
    bursts = [];
    frozen = 0;
    $('score').textContent = fmt(0);
    $('combo').textContent = $('verdict').textContent = '';
  }
  $('panel').close();
  $('home').hidden = $('apps').hidden = true;
  $('live').hidden = $('hud').hidden = false;
  state = 'play';
  clock.play(draft?.music ?? buffer, resume ? Math.max(-1.5, frozen - 1.25) : draft ? draft.start - 1.65 : 0);
}
function home() {
  state = 'home';
  clock.pause();
  $('panel').close();
  $('home').hidden = $('apps').hidden = false;
  $('live').hidden = $('hud').hidden = true;
  showBest();
  if (draft) {
    draft = null;
    openStudio();
  }
}
function panel(end = false) {
  if (state !== 'play') return;
  frozen = heard();
  clock.pause();
  $('tuning').hidden = end;
  state = end ? 'end' : 'pause';
  $('resume').hidden = end;
  $('again').className = end ? 'primary' : '';
  $('exit').textContent = draft ? 'Atelier' : 'Accueil';
  $('title').textContent = end ? (draft?.name ?? 'Boss 1') + ' · Résultat' : 'Pause';
  $('details').textContent = 'Reprise avec une seconde d’élan';
  if (end) {
    const accuracy = Math.round((session.credit / session.notes.length) * 100);
    const high = Number(localStorage.getItem(record));
    if (!draft && session.points > high) localStorage.setItem(record, session.points);
    $('details').textContent =
      fmt(session.points) +
      ' pts　·　' +
      accuracy +
      ' %\nCombo max ×' +
      session.best +
      (!draft && session.points > high ? '\nNouveau record !' : '');
  } else {
    for (const n of session.notes)
      if (!n.done && n.id != null) {
        frozen = Math.min(frozen, n.time);
        delete n.id;
      }
  }
  $('panel').showModal();
}
$('panel').oncancel = e => {
  e.preventDefault();
  home();
};
$('pause').onclick = () => panel();
$('resume').onclick = () => start(true);
$('again').onclick = () => start();
$('exit').onclick = home;
$('full').onclick = async () => {
  if (document.fullscreenElement) await document.exitFullscreen();
  else await document.documentElement.requestFullscreen();
};
$('full').hidden = !document.fullscreenEnabled;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) panel();
});
window.addEventListener('pagehide', () => panel());
audio.onstatechange = () => {
  if (audio.state !== 'running') panel();
};
board.oncontextmenu = e => e.preventDefault();
board.onpointerdown = e => {
  if (state !== 'play' || e.button !== 0) return;
  const side = e.clientX < innerWidth / 2 ? -1 : 1;
  const { x, y, r } = geometry(innerWidth, innerHeight, side);
  if (Math.hypot(x - e.clientX, y - e.clientY) > r * 1.8) return;
  if (e.isTrusted) board.setPointerCapture(e.pointerId);
  const n = session.press(side, heard(e.timeStamp), e.pointerId, e.clientX, e.clientY, r);
  if (n?.kind === 'hold') pulse(9);
};
function move(e) {
  if (state === 'play')
    session.move(e.pointerId, heard(e.timeStamp), e.clientX, e.clientY, Math.max(14, Math.min(innerHeight, innerWidth) * 0.045));
}
board.onpointermove = move;
board.onpointerup = e => {
  move(e);
  if (state === 'play') session.release(e.pointerId, heard(e.timeStamp));
};
board.onpointercancel = () => panel();
window.addEventListener('keydown', e => {
  if (e.repeat || $('app-dialog').open) return;
  if (state === 'play' && e.code === 'KeyP') panel();
  if (state !== 'play' || !['KeyF', 'KeyJ', 'KeyD', 'KeyK'].includes(e.code)) return;
  const side = ['KeyF', 'KeyD'].includes(e.code) ? -1 : 1,
    t = heard(e.timeStamp);
  const n = session.press(side, t, e.code, 0, 0);
  if (n?.kind === 'cut' && ['KeyD', 'KeyK'].includes(e.code)) session.move(e.code, t, side * 30, -30, 16);
});
window.addEventListener('keyup', e => {
  if (state === 'play') session.release(e.code, heard(e.timeStamp));
});
let lastMenu = -100;
function frame(ms) {
  requestAnimationFrame(frame);
  if (state === 'home') {
    if ($('studio').open || $('settings').open) return;
    if (ms - lastMenu >= 32) {
      lastMenu = ms;
      render(ms / 1000, [], [], true);
    }
    return;
  }
  const t = state === 'play' ? heard() : frozen;
  if (state === 'play') {
    session.tick(t);
    const next =
      session.notes.find(n => n.path && !n.done && n.id != null) ||
      session.notes.find(n => !n.done && n.id == null) ||
      session.notes.find(n => !n.done);
    $('hint').textContent = next ? (next.time - t > 1.65 ? 'Vise les cercles' : next.path ? 'Suis la trace' : labels[next.kind]) : 'Combo';
    $('fill').style.width = Math.max(0, ((t - (draft?.start ?? 0)) / ((draft?.end ?? 30) - (draft?.start ?? 0))) * 100) + '%';
    if (!bursts.length || t < bursts.at(-1).time || t - bursts.at(-1).time > 0.48) $('verdict').textContent = '';
    if (t >= (draft?.end ?? 30)) panel(true);
  }
  render(t - Number($('visual').value) / 1000, session.notes, bursts, false, draft?.beats);
}
showBest();
try {
  const load = async path => {
    const r = await fetch('tracks/boss1.' + path);
    if (!r.ok) throw Error(path);
    return r;
  };
  const [music] = await Promise.all([
    load('mp3')
      .then(r => r.arrayBuffer())
      .then(a => audio.decodeAudioData(a)),

    ready,
  ]);
  buffer = music;
  openStudio = atelier({
    audio,
    clock,
    heard,
    boss: buffer,
    launch: level => {
      draft = level;
      start();
    },
  });
  $('openStudio').onclick = openStudio;
  $('openStudio').disabled = false;
  function route() {
    if (state !== 'home') return;
    if (location.hash === '#atelier') {
      if ($('settings').open) $('settings').close();
      openStudio();
    }
    if (location.hash === '#reglages') {
      if ($('studio').open) $('studio').close();
      $('options').click();
    }
  }
  window.addEventListener('hashchange', route);
  route();

  requestAnimationFrame(frame);
  $('start').textContent = '▶　Jouer';
  $('start').onclick = () => start();
} catch (e) {
  console.error(e);
  $('start').textContent = 'Réessayer';
  $('start').onclick = () => location.reload();
}
$('start').disabled = false;
