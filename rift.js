import { atelier } from './atelier.js';
import { outputTime, settings } from './sync.js';
let draft, openStudio;
import { Clock } from './audio.js';
import { Session, geometry, directionAngle } from './orbs.js';
import { ready, render } from './tunnel.js';
const $ = id => document.getElementById(id);
const audio = new AudioContext(),
  clock = new Clock(audio);
let state = 'home',
  buffer,
  session,
  bursts = [],
  frozen = 0;
let current;
const song = $('song'), select = $('difficulty');
async function read(path, id = current.track) {
  const r = await fetch('tracks/' + id + '/' + path);
  if (!r.ok) throw Error(path);
  return r;
}
async function generated(mode, id = current.track, music = buffer, sha = current.audio.sha256) {
  if (!['accessible', 'normal', 'expert', 'reference'].includes(mode)) throw Error('Difficulté inconnue');
  const level = await (await read(mode + '.rift.json', id)).json();
  if (level.version !== 2 || level.track !== id || level.audio.sha256 !== sha || Math.abs(level.audio.duration - music.duration) > 0.1)
    throw Error('Audio et partition incompatibles');
  return level;
}
async function choose(id) {
  if (![...song.options].some(o => o.value === id)) throw Error('Morceau inconnu');
  song.disabled = select.disabled = $('start').disabled = $('sample').disabled = $('openStudio').disabled = true;
  $('start').textContent = 'Chargement…';
  try {
    let music = buffer, sha = current?.audio.sha256;
    if (id !== current?.track) {
      const bytes = await (await read('music.mp3', id)).arrayBuffer();
      sha = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), b => b.toString(16).padStart(2, '0')).join('');
      music = await audio.decodeAudioData(bytes);
    }
    const level = await generated(select.value, id, music, sha);
    current = level;
    buffer = music;
    localStorage.riftSong = song.value = id;
    localStorage.riftMode = select.value;
    $('metadata').textContent = Math.round(level.bpm) + ' BPM / ' + Math.floor(music.duration / 60) + ':' +
      String(Math.floor(music.duration % 60)).padStart(2, '0');
    $('sample').hidden = id !== 'boss1';
    showBest();
  } catch (e) {
    if (current) {
      song.value = current.track;
      select.value = current.difficulty;
      $('best').textContent = 'Chargement impossible · vérifie la connexion';
    }
    throw e;
  } finally {
    song.disabled = select.disabled = false;
    $('start').disabled = $('sample').disabled = $('openStudio').disabled = !current;
    $('start').textContent = current ? '▶　Jouer' : 'Réessayer';
  }
}
const record = () => 'way.rift.v2.' + current.track + '.' + current.difficulty;
const endTime = () => draft?.end ?? buffer.duration;
const songTime = timestamp => outputTime(audio, timestamp) - clock.origin;

const fmt = n =>
  String(n)
    .padStart(6, '0')
    .replace(/(...)$/, ' $1');
const labels = { tap: 'Toucher', cut: 'Trancher', hold: 'Maintenir', flow: 'Tracer' };
const board = $('field');
window.addEventListener('resize', () => {
  if (
    state === 'play' &&
    session.notes.some(n => n.id != null && !n.done && n.kind === 'flow' && (n.w !== innerWidth || n.h !== innerHeight))
  )
    panel();
});
// Prefer the frame actually reaching the output device to the render head.
function heard(timestamp = performance.now()) {
  const delta = songTime(timestamp);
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
  const high = Number(localStorage.getItem(record()));
  $('best').textContent = high ? 'Record · ' + fmt(high) : '';
}
function feedback(note, time, value) {
  const hit = value > 0;
  bursts.push({ note, time, hit });
  hintUntil = 0;
  if (hit) pulse(note.kind === 'cut' ? 22 : note.kind === 'hold' ? 16 : 10);
  $('verdict').textContent = hit ? (value === 1 ? 'Parfait' : value > 0.8 ? 'Excellent' : 'Correct') : ({
    direction: 'Sens inverse', outside: 'Hors de la trace', early: 'Relâché trop tôt',
    late: 'Relâché trop tard', slice: 'Glisse sur la flèche', miss: 'Trop tard'
  }[note.reason] ?? 'Manqué');
  if (hit && note.kind !== 'hold') {
    const ms = Math.round(note.offset * 1000);
    $('verdict').textContent += ' ' + (ms > 0 ? '+' : '') + ms + ' ms';
  }
  $('verdict').style.color = hit ? '#8bfffc' : '#ff7169';
  $('score').textContent = fmt(session.points);
  $('combo').textContent = session.combo ? session.combo + ' ×' : '';
}
async function start(resume = false) {
  await audio.resume();
  if (!resume) {
    session = new Session((draft ?? current).notes, feedback, (draft ?? current).difficulty);
    lastDraw = undefined;
    hintUntil = 0;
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
    const sample = draft.sample;
    draft = null;
    if (!sample) openStudio();
  }
}
function panel(end = false) {
  if (state !== 'play') return;
  frozen = songTime();
  clock.pause();
  $('tuning').hidden = end;
  state = end ? 'end' : 'pause';
  $('resume').hidden = end;
  $('again').className = end ? 'primary' : '';
  $('exit').textContent = draft && !draft.sample ? 'Atelier' : 'Accueil';
  $('title').textContent = end ? (draft?.name ?? current.name) + ' · Résultat' : 'Pause';
  $('details').textContent = 'Reprise avec une seconde d’élan';
  if (end) {
    const accuracy = Math.round((session.credit / session.notes.length) * 100);
    const high = Number(localStorage.getItem(record()));
    if (!draft && session.points > high) localStorage.setItem(record(), session.points);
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
  const { r } = geometry(innerWidth, innerHeight, side);
  if (e.isTrusted) board.setPointerCapture(e.pointerId);
  const t = heard(e.timeStamp);
  const n = session.press(side, t, e.pointerId, e.clientX, e.clientY, r,
    { width: innerWidth, height: innerHeight }, lastDraw ?? t);
  if (!n) {
    const next = session.notes.find(a => !a.done && a.id == null && a.side === side && a.time > t);
    if (next && next.time - t < 0.55) {
      $('verdict').textContent = next.time - t > session.mode.catch ? 'Trop tôt' : 'Vise la bille';
      $('verdict').style.color = '#ffd780';
      hintUntil = songTime() + 0.32;
    }
  }
  if (n?.kind === 'hold' || n?.kind === 'flow') pulse(9);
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
  if (n?.kind === 'cut' && ['KeyD', 'KeyK'].includes(e.code))
    session.move(e.code, t, Math.cos(directionAngle(n.direction)) * 40, Math.sin(directionAngle(n.direction)) * 40, 16);
});
window.addEventListener('keyup', e => {
  if (state === 'play') session.release(e.code, heard(e.timeStamp));
});
let lastMenu = -100, lastDraw, hintUntil = 0;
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
  const t = state === 'play' ? songTime() : frozen;
  if (state === 'play') {
    session.tick(t - Number($('delay').value) / 1000);
    const next =
      session.notes.find(n => n.path && !n.done && n.id != null) ||
      session.notes.find(n => !n.done && n.id == null) ||
      session.notes.find(n => !n.done);
    $('hint').textContent = next ? (next.time - t > 1.65 ? 'Vise les cercles' : next.path ? (next.id == null ? 'Attrape la bille' : 'Suis la traîne') : labels[next.kind]) : 'Combo';
    $('fill').style.width = Math.max(0, ((t - (draft?.start ?? 0)) / (endTime() - (draft?.start ?? 0))) * 100) + '%';
    if (t >= hintUntil && (!bursts.length || t < bursts.at(-1).time || t - bursts.at(-1).time > 0.48)) $('verdict').textContent = '';
    if (t >= endTime()) {
      session.tick(endTime() + 1);
      panel(true);
    }
  }
  lastDraw = t - Number($('visual').value) / 1000;
  const level = draft ?? current;
  render(lastDraw, session.notes, bursts, false, level.beats, level.fx, level.spectrum, level.track);
}
try {
  await ready;
  select.value = ['normal', 'expert', 'accessible'].includes(localStorage.riftMode) ? localStorage.riftMode : 'normal';
  try {
    await choose(localStorage.riftSong || 'boss1');
  } catch {
    await choose('boss1');
  }
  song.onchange = () => {
    if (!openStudio.canSwitch()) return void (song.value = current.track);
    choose(song.value).catch(console.warn);
  };
  select.onchange = () => choose(current.track).catch(console.warn);
  $('sample').disabled = false;
  $('sample').onclick = async () => {
    await audio.resume();
    draft = { ...(await generated('reference')), sample: true, start: 0, end: 30, music: buffer };
    start();
  };
  openStudio = atelier({
    audio,
    clock,
    heard,
    songTime,
    original: () => buffer,
    choose,
    level: () => current,
    analysis: async () => (await read('analysis.json')).json(),
    generated,
    reference: () => generated('reference'),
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
