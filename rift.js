import {Evolution,scores,railClip,directEvolution,evolutionKey} from './evolution134.js';
import {arrangeSilk,instructions} from './sillage130.js';
import {Parade,passage} from './parade133.js';
import {silkLayer,painter} from './practice-art.js';
import {training} from "./practice-room.js";
import {cardinalFlows,prompts} from './final-flows.js';
import { keepScreenAwake } from './screen-awake.js';
import { finales, shortSelected } from './formats.js';
import {cameraMode,barrelWorld,ribbonCues} from './barrel.js';
import {loadCosmos} from './cosmos.js';
import {loadMetropolis} from "./metropolis.js";
import { loadSanctuary, prepareCourt } from './sanctuary.js';
import { loadCity } from './city.js';
import { loadSentinels } from './sentinels.js';
import { BossPulse } from './boss-pulse.js';
import { experiences } from './stage.js';
import { conductor, timeline, markerPads } from './conductor.js';
import { musicMap, loadMap, annotated, addMoment, kinds, colors, storeMap } from './music-map.js';
import { Take, classify, paintTake } from './take.js';
import { cosmetics } from './progression.js';
import { Ghost } from './ghost.js';
let ghost;
import { setupMixer } from './mixer.js';
import { sceneAt } from './setlist.js';
import {withLongFlows, longFlows} from './long-flows.js';
import { bossArrangement, concertArrangement } from './boss1.js';
import { lesson, instruction } from './lesson.js';
import { itinerary, routeTimes } from './itinerary.js';
import { freestyle } from './resonance.js';
let freeMode = false,
  fusion = false,
  mix;
import { library, saveRun, dissolve } from './shelf.js';
import { Euphoria, results, Trance, Haptics, markResonance } from './performance.js';
let energy,
  excerpt,
  wasActive,
  zen = false,
  trance,
  haptics;
const trails = new Map();
import { atelier, keepLive } from './atelier.js';
import { outputTime, settings, suggestDelay } from './sync.js';
let draft, openStudio;
import { Clock } from './audio.js';
import { Session, geometry, directionAngle, target } from './orbs.js';
import { ready, equip, render, prepareGame, paceFrame, preloadScenes, loadFactory, closeFactory, loadCaldera, closeCaldera } from './tunnel.js';
const $ = id => document.getElementById(id);
const audio = new AudioContext(),
  clock = new Clock(audio);
let state = 'home',
  buffer,
  session,
  bursts = [],
  frozen = 0;
let bossPulse;
for(const id of ['thumbSpan','cityGain','cityRoll']){
  const control=$(id),key='way.boss1.'+id;
  if(Array.from(control.options).some(o=>o.value===localStorage.getItem(key))) control.value=localStorage.getItem(key);
  control.onchange=()=>localStorage.setItem(key,control.value);
}
let current,
  countdown = 0;
let evolution=false;
const shelf = library(audio, clock, async (id, mode) => {
  if (state !== 'home' || song.disabled) return;
  shelf.stop();
  try {
    await audio.resume();
    select.value = mode;
    await choose(id);
    await start();
  } catch (e) {
    console.warn(e);
    if (state !== 'home') home();
    $('best').textContent = 'Défi indisponible · vérifie la connexion';
  }
});
$('showGhost').checked = localStorage.riftGhost !== 'off';
$('showGhost').onchange = () => (localStorage.riftGhost = $('showGhost').checked ? 'on' : 'off');
const guide = $('guidance'),
  pauseGuide = $('pauseGuide');
pauseGuide.replaceChildren(...Array.from(guide.options, o => o.cloneNode(true)));
guide.value = pauseGuide.value = localStorage.riftGuide || 'numbers';
guide.onchange = pauseGuide.onchange = e => {
  localStorage.riftGuide = guide.value = pauseGuide.value = e.target.value;
};
const guideText = () =>
  ({
    numbers: 'Vise le 1 · Deux 1 ensemble',
    rings: 'Frappe quand les cercles se rejoignent',
    pulse: 'Frappe quand la lumière atteint le cœur',
  })[guide.value];
const camera = $('autoMotion'),
  pauseCamera = $('pauseMotion');
pauseCamera.replaceChildren(...Array.from(camera.options, o => o.cloneNode(true)));
function setCamera(value) {
  camera.value = pauseCamera.value = value;
  $('motionDepth').parentElement.hidden = ['stable', 'off'].includes(value);
}
setCamera(localStorage.riftCamera26 || (localStorage.riftAutoMotion === 'off' ? 'off' : camera.value));
camera.onchange = pauseCamera.onchange = e => {
  localStorage.riftCamera26 = e.target.value;
  setCamera(e.target.value);
};
$('quality').value = localStorage.riftGraphics || 'auto';
$('quality').onchange = () => {
  localStorage.riftGraphics = $('quality').value;
};
const song = $('song'),
  select = $('difficulty');
async function read(path, id = current.track, signal) {
  const r = await fetch('tracks/' + id + '/' + path, { signal });
  if (!r.ok) throw Error(path);
  return r;
}
const hasVoyage = id => id === 'roboticdancebattle' || id === 'myboy' || id === 'boss1' || id === 'finalbattle' || id === 'attraction2';
async function generated(mode, id = current.track, music = buffer, sha = current.audio.sha256) {
  if (!(mode === 'voyage' && hasVoyage(id)) && !['accessible', 'normal', 'expert', 'rift', 'reference'].includes(mode)) throw Error('Difficulté inconnue');
  const orchestrated = hasVoyage(id) && mode !== 'reference';
  const file = orchestrated ? 'voyage' : mode === 'reference' ? mode : 'v30/' + mode;
  const [level, book] = await Promise.all([
    read(file + '.rift.json', id).then(r => r.json()),
    orchestrated ? read('voices.json', id).then(r => r.json()) : null,
  ]);
  if (
    level.version !== 2 ||
    level.track !== id ||
    level.audio.sha256 !== sha ||
    Math.abs(level.audio.duration - music.duration) > 0.1
  )
    throw Error('Audio et partition incompatibles');
  if(!book)return level;
  const chart=concertArrangement(level,book,mode);
  if(scores[id])Object.defineProperty(chart,'accents',{value:book.charts.rift.notes});
  if(scores[id])Object.defineProperty(chart,'evolutionSource',{value:book.charts.normal.notes});
  return chart;
}
let lines;
async function loadTrack(id, signal) {
  if (id === 'myboy') await loadCaldera();
  if(id==='roboticdancebattle') await loadFactory();
  if (id === 'finalbattle') {loadSentinels();loadSanctuary()}
  if (id === 'boss1') { loadCity(); loadMetropolis(); }
  if (!lines) {
    const response = await fetch('flow-lines.json', {signal});
    if (!response.ok) throw Error('Trajectoires indisponibles');
    lines = await response.json();
  }
  let music = buffer,
    sha = current?.audio.sha256;
  if (id !== current?.track) {
    const bytes = await (await read('music.mp3', id, signal)).arrayBuffer();
    sha = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), b =>
      b.toString(16).padStart(2, '0')
    ).join('');
    signal?.throwIfAborted();
    music = await audio.decodeAudioData(bytes);
    signal?.throwIfAborted();
  }
  const mode = select.value === 'voyage' && !hasVoyage(id) ? 'normal' : select.value;
  if (id === 'boss1') await loadMetropolis();
  if (hasVoyage(id)) return { level: await generated(mode, id, music, sha), music };
  const [level, arrangement] = await Promise.all([
    generated(mode, id, music, sha),
    read('solo/' + mode + '.rift.json', id).then(r => r.json()),
  ]);
  if (
    arrangement.track !== id ||
    arrangement.difficulty !== mode ||
    arrangement.audio.sha256 !== sha ||
    arrangement.arrangement !== 'solo'
  )
    throw Error('Partition Solo incompatible');
  level.soloNotes = arrangement.notes;

  return { level: withLongFlows(level, lines), music };
}
let choosing;
async function choose(id) {
  if (![...song.options].some(o => o.value === id)) throw Error('Morceau inconnu');
  choosing?.abort();
  const request = choosing = new AbortController();
  const { signal } = request;
  if (current && (id !== current.track || song.disabled)) shelf.pending(id);
  $('createTake').disabled =
    $('openMix').disabled =
    $('travel').disabled =
    song.disabled =
    select.disabled =
    $('start').disabled =
    $('zen').disabled =
    $('pilot').disabled = $('free').disabled =
    $('learn').disabled =
    $('sample').disabled =
    $('openStudio').disabled =
      true;
  $('start').textContent = 'Chargement…';
  try {
    if (current && id !== current.track) await new Promise(resolve => setTimeout(resolve, 95));
    if (signal.aborted) return;
    const { level, music } = await loadTrack(id, signal);
    if (signal.aborted) return;
    if (!localStorage.riftCamera26 && localStorage.riftAutoMotion !== 'off')
      setCamera(level.difficulty === 'accessible' && !barrelWorld(id) ? 'stable' : 'immersive');
    if(id==='finalbattle'){
      prepareCourt(level.fx);
      await loadSanctuary();
      if(signal.aborted)return;
    }
    current = level;
    if(id!=='myboy')closeCaldera();
    if(id!=='roboticdancebattle')closeFactory();
    preloadScenes(id);
    buffer = music;
    localStorage.riftSong = song.value = id;
    localStorage.riftMode = select.value = level.variant || level.difficulty;
    document.querySelector('[data-mode="voyage"]').hidden = !hasVoyage(id);
    $('metadata').textContent = Math.round(level.bpm) + ' BPM';
    $('learn').hidden = $('sample').hidden = id !== 'boss1';
    showBest();
  } catch (e) {
    if (signal.aborted) return;
    if (current) {
      shelf.stop();
      song.value = current.track;
      select.value = current.variant || current.difficulty;
      showBest();
      $('metadata').textContent = Math.round(current.bpm) + ' BPM';
      $('best').textContent = 'Chargement impossible · vérifie la connexion';
    }
    throw e;
  } finally {
    if (choosing === request) {
      choosing = null;
      song.disabled = select.disabled = false;
      $('createTake').disabled =
        $('openMix').disabled =
        $('travel').disabled =
        $('start').disabled =
        $('zen').disabled =
        $('pilot').disabled = $('free').disabled =
        $('learn').disabled =
        $('sample').disabled =
        $('openStudio').disabled =
          !current;
      $('start').textContent = current ? '▶　JOUER' : 'Réessayer';
    }
  }
}
const solo = $('solo');
solo.checked = localStorage.riftSolo === 'on';
solo.onchange = () => {
  localStorage.riftSolo = solo.checked ? 'on' : 'off';
  if (current) showBest();
};
const hand = $('hand');
hand.value = ['-1', '1', '0', 'quad'].includes(localStorage.riftHand) ? localStorage.riftHand : 'quad';
hand.onchange = () => {
  localStorage.riftHand = hand.value;
  solo.disabled = !!Number(hand.value);
  solo.checked = solo.disabled || localStorage.riftSolo === 'on';
  if (current) showBest();
};
hand.onchange();
song.addEventListener('lengthchange', () => { if (current) showBest(); });
const record = (short = false) =>
  (evolution?'rift.sillages.v130.':'') +
  (current.edition === 110 ? 'way.rift.v110.' : current.edition === 101 ? 'way.rift.v101.' : current.edition === 80 ? 'way.rift.v80.' : current.edition === 69 ? 'way.rift.v69.' : current.edition === 51 ? 'way.rift.v51.' : 'way.rift.v43.') +
  current.track +
  '.' +
  (current.variant || current.difficulty) +
  (hand.value === 'quad' ? '.quad' : '') +
  (Number(hand.value) ? '.hand' + hand.value : solo.checked ? '.solo' : '') + (short ? '.short' : '');
let samples = [];
const startTime = () => excerpt?.intro ?? excerpt?.start ?? draft?.start ?? 0;
const endTime = () => excerpt?.end ?? draft?.end ?? buffer.duration;
const songTime = timestamp => outputTime(audio, timestamp) - clock.origin;

const fmt = n =>
  String(n)
    .padStart(6, '0')
    .replace(/(...)$/, ' $1');
const labels = { tap: 'Toucher', cut: 'Trancher', hold: 'Maintenir', flow: 'Tracer' };
const board = $('field');
window.addEventListener('resize', () => {
  mix?.reset();
  if (take) {
    if (take.active.size) panel();
    return;
  }
  if (freeMode) return;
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
$('feel').value = localStorage.riftFeel || 'normal';
$('feel').onchange = () => (localStorage.riftFeel = $('feel').value);
function pulse(duration) {
  if (!$('buzz').checked || !navigator.vibrate || !duration) return;
  const scale = { soft: 0.55, normal: 1, strong: 1.55 }[$('feel').value] ?? 1;
  const length = (value, i = 0) => (i % 2 ? value : Math.round(value * scale));
  navigator.vibrate(Array.isArray(duration) ? duration.map(length) : length(duration));
}
$("train").onclick=()=>{
  if(state!=="home"||song.disabled||!buffer)return;
  $("trackSheet").close();shelf.stop();training(audio,clock,current,buffer,pulse);
};
function showBest() {
  $('bossSettings').hidden=!hasVoyage(current.track);
  shelf.update(current, buffer, record(shortSelected()));
}
function paradeFeedback(n,t,value){
  if(value)pulse(n.kind==='cut'?16:8);
  $('score').textContent=fmt(session.points);
  $('combo').textContent=session.combo?session.combo+' ×':'';
  const other=session.parade.results.at(-2);
  const pair=other && other.side!==n.side && Math.abs(other.time-n.time)<.045;
  $('verdict').textContent=pair && !!other.value!==!!value
    ? ((value?other:n).side===1?'Droite':'Gauche')+' · '+(value?other:n).message
    : n.message;
  $('verdict').style.color=value&&(!pair||other.value)?'#8bfffc':'#ff9385';
  hintUntil=songTime()+.56;
}
function feedback(note, time, value) {
  const delta = ghost?.compare(note, session.points);
  if (delta != null && $('showGhost').checked) {
    const badge = $('ghost');
    badge.hidden = false;
    badge.textContent = 'Fantôme  ' + (delta > 0 ? '+' : '') + delta.toLocaleString('fr-FR');
    badge.style.color = delta < 0 ? '#ffbf95' : '#83ffef';
  }
  const hit = value > 0;
  // The contact effect is immediate even with separate visual and input offsets.
  const now = songTime();
  // Expired notes still count, but never stack stale flashes after a stalled frame.
  if (!hit && (zen || (note.reason === 'miss' && time - note.expires > 0.12))) return;
  // The tap keeps its score and local light, without a second camera or haptic impulse.
  const accompaniment = note.kind === 'tap' && session.notes.some(
    n => n.kind === 'flow' && !n.done && n.id != null && n.side !== note.side
  );
  bursts.push({ note, time: now - Number($('visual').value) / 1000, hit, accompaniment });
  if(hit && !accompaniment)bossPulse?.hit(note,bursts.at(-1).time);
  if (hit && note.kind === 'tap' && Math.abs(note.offset) < 0.32) {
    samples.push(note.offset * 1000 + Number($('delay').value));
  }
  hintUntil = now + 0.48;
  if (hit && !accompaniment) {
    const paired = bursts.some(
      b => b.hit && b.note.side !== note.side && Math.abs(b.note.time - note.time) < 0.035 && b.note !== note
    );
    if (fusion) mix?.accent(note, paired);
    pulse(
      note.merged ? [14, 24, 32] : paired
        ? [12, 22, 18]
        : note.resonant
          ? [22, 24, 35]
          : note.kind === 'flow'
            ? [10, 18, 14]
            : note.kind === 'hold'
              ? 24
              : note.kind === 'cut'
                ? 17
                : value === 1
                  ? 10
                  : 6
    );
  }
  if (zen) return;
  const loose = hit && Math.abs(note.offset) > session.mode.catch;
  $('verdict').textContent = loose
    ? note.offset < 0
      ? 'En avance'
      : 'En retard'
    : hit
      ? value === 1
        ? 'Parfait'
        : value > 0.8
          ? 'Excellent'
          : 'Correct'
      : ({
          direction: 'Sens inverse',
          outside: 'Hors de la trace',
          early: 'Relâché trop tôt',
          late: 'Relâché trop tard',
          slice: 'Glisse sur la flèche',
          miss: 'Trop tard',
        }[note.reason] ?? 'Manqué');
  if (hit && !loose && note.kind !== 'hold') {
    const ms = Math.round(note.offset * 1000);
    $('verdict').textContent += ' ' + (ms > 0 ? '+' : '') + ms + ' ms';
  }
  $('verdict').style.color = loose ? '#ffdb91' : hit ? '#8bfffc' : '#ff7169';
  $('score').textContent = fmt(session.points);
  $('combo').textContent = session.combo ? session.combo + ' ×' : '';
}
for (const key of ['soundDepth', 'motionDepth', 'sacredLight', 'cosmicLight']) {
  const slider = $(key);
  slider.value = localStorage.getItem('rift.' + key) ?? slider.value;
  slider.oninput = () => {
    $(key + 'Value').textContent = slider.value + ' %';
    localStorage.setItem('rift.' + key, slider.value);
  };
  slider.oninput();
}
const clockLabel = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
$('closeMap').onclick = () => $('atlas').close();
$('travel').onclick = () => {
  const { track, beats, fx, name } = current;
  const times = routeTimes(track, beats, fx);
  if (!times) return;
  $('atlas').querySelector('small').textContent='Voyage　/　'+String(times.length).padStart(2,'0')+' étapes';
  $('destination').textContent = name;
  $('stages').replaceChildren(
    ...itinerary(track).map(([, label, , color], i) => {
      const btn = document.createElement('button');
      btn.style.setProperty('--image', 'url("tracks/' + track + '/scenes/' + i + '.webp")');
      btn.style.setProperty('--hue', '#' + color);
      const mark = document.createElement('small'),
        title = document.createElement('strong'),
        when = document.createElement('span');
      mark.textContent = '0' + (i + 1);
      title.textContent = label;
      when.textContent = '▶　' + clockLabel(times[i]);
      btn.append(mark, title, when);
      btn.onclick = () => {
        const begin = times[i],
          until = times[i + 1] ?? buffer.duration;
        // Keep the entire release of any phrase crossing the chapter boundary.
        const end = (solo.checked ? current.soloNotes : current.notes).reduce(
          (last, n) => (n.time >= begin && n.time < until ? Math.max(last, n.end + 0.65) : last),
          until
        );
        excerpt = { start: begin, until, end: Math.min(buffer.duration, end), place: label, stage: i };
        $('atlas').close();
        start();
      };
      return btn;
    })
  );
  $('atlas').showModal();
};

function locationTitle(level, t) {
  const node = $('district');
  node.classList.toggle('lesson', !!level.lesson);
  if (level.clips) {
    const { clip, gate } = sceneAt(level.clips, t);
    const target = gate ?? clip;
    const label =
      (gate ? '›　' : '') +
      String(level.clips.indexOf(target) + 1).padStart(2, '0') +
      ' / ' +
      String(level.clips.length).padStart(2, '0') +
      '　' +
      target.level.name;
    if (node.textContent !== label) node.textContent = label;
    node.hidden = t < 0;
    node.style.opacity = gate ? 1 : 0.85;
    return;
  }
  if (level.lesson) {
    const text = instruction(t, level.edition);
    if (node.textContent !== text) node.textContent = text;
    node.hidden = !text;
    node.style.opacity = 1;
    return;
  }
  const times = routeTimes(level.track, level.beats, level.fx);
  if (!times || camera.value === 'off' || t < startTime()) {
    node.hidden = true;
    return;
  }
  const i = times.reduce((current, time, i) => (time <= t ? i : current), 0);
  const age = t - times[i];
  if (i < 0 || age > 3.4) {
    node.hidden = true;
    return;
  }
  const label = '0' + (i + 1) + '　/　' + itinerary(level.track)[i][1];
  if (node.textContent !== label) node.textContent = label;
  node.hidden = false;
  node.style.opacity = Math.min(1, age * 2.5, (3.4 - age) * 1.5);
}

let take,
  savedTake,
  unsaved = false;
function previewTunnel(chart, notes, t) {
  const dest = $('monitor'),
    width = dest.clientWidth,
    height = dest.clientHeight;
  if (!width || !height) return;
  const visible = [];
  for (const n of notes) {
    if (n.time > t + 2) continue;
    if (n.end < t - 0.08) continue;
    if (n.time <= t && n.end > n.time) {
      const p = target(width, height, n, t);
      visible.push({ ...n, id: 1, down: n.time, contact: p, px: p.x, py: p.y, releaseWindow: 0.1 });
    } else visible.push(n);
  }
  const track = chart.track === 'local' ? 'boss1' : chart.track;
  const fx=chart.fx ?? [];
  const cues=barrelWorld(track) && camera.value==='immersive' ? ribbonCues(notes,fx) : fx;
  render(t, visible, [], false, chart.beats ?? [], cues, chart.spectrum, track, {
    power: 0,
    extra: 0,
    viewportHeight: height,
    cosmos: chart.track === 'attraction2',
    solarChoir: chart.track === 'finalbattle',
    symphony: chart.track === 'boss1',
    viewportWidth: width,
  });
  if (dest.width !== board.width || dest.height !== board.height) {
    dest.width = board.width;
    dest.height = board.height;
  }
  const ctx = dest.getContext('2d');
  ctx.drawImage($('voyage'), 0, 0, dest.width, dest.height);
  ctx.drawImage(board, 0, 0);
}
const tools = conductor({ audio, clock, songTime, heard });
let projectSource, liveMap, liveWave, liveChart;
const takeLevel = () => projectSource?.chart ?? current;
const takeMusic = () => projectSource?.music ?? buffer;
const takeKey = () => 'rift.take.' + takeLevel().audio.sha256;
function openRecorder(source) {
  projectSource = source;
  $('captureOptions').hidden = !source;
  $('repeatPass').checked = false;
  if (source) {
    $('captureLayer').replaceChildren(...source.chart.studio.layers.map(l => new Option(l.name, l.id)));
    $('captureLayer').value = source.chart.studio.active;
    $('captureMode').value = 'variant';
  }
  shelf.stop();
  const level = takeLevel();
  savedTake = null;
  unsaved = false;
  try {
    savedTake = JSON.parse(localStorage.getItem(takeKey()));
  } catch {}
  liveMap = level.musicMap ? musicMap(level) : loadMap({ ...level, musicMap: savedTake?.musicMap });
  takeMenu();
}
function exportTake() {
  const level = takeLevel();
  let chart = savedTake ?? new Take(level, Number($('delay').value)).chart();
  if (chart.take?.strokes && chart.bpm !== liveMap.grid.bpm) {
    const rebuilt = new Take({ ...level, difficulty: chart.difficulty, bpm: liveMap.grid.bpm }, chart.take.delayMs);
    rebuilt.strokes = chart.take.strokes;
    chart = rebuilt.chart();
    if (savedTake?.take.id) chart.take.id = savedTake.take.id;
  }
  return annotated({ ...chart, beats: level.beats }, liveMap);
}
$('takeMap').onclick = () => {
  tools.open(
    {
      ...exportTake(),
      detectedBeats: takeLevel().detectedBeats ?? takeLevel().beats,
      studio: projectSource ? { sources: projectSource.chart.studio.sources } : undefined,
    },
    takeMusic(),
    liveMap,
    take ? frozen : (projectSource?.cursor ?? 0),
    (map, ok) => {
      liveMap = map;
      if (take) take.base.bpm = map.grid.bpm;
      if (savedTake) savedTake = exportTake();
      takeMenu(!!take && state === 'pause');
      if (!ok) $('takeStatus').textContent = 'Stockage plein. Télécharge ce fichier avant de quitter.';
    }
  );
};
function showTimeline(on) {
  document.body.classList.toggle('recording', on);
  $('liveTrack').hidden = $('quickMarks').hidden = !on;
  if (!on) tools.click.stop();
}
function launchTimeline() {
  showTimeline(true);
  liveChart = annotated(takeLevel(), liveMap);
  liveWave = timeline($('liveWave'), takeMusic(), liveMap);
  $('liveSeek').max = takeMusic().duration;
  if (tools.settings.enabled) tools.click.start(liveMap.grid, takeMusic().duration, tools.settings.volume);
  markerPads(
    $('quickMarks'),
    ['highlight', 'instrument', 'calm', 'rise', 'drop'],
    e => heard(e.timeStamp),
    (kind, t, end) => {
      if (!take || state !== 'play') return;
      addMoment(liveMap, kind, t, end, takeMusic().duration);
      pulse(16);
      $('verdict').textContent = kinds[kind] + ' ✓';
      $('verdict').style.color = colors[kind];
      hintUntil = songTime() + 0.6;
    }
  );
}
function liveSeek(t) {
  if (!take || state !== 'play') return;
  take.stop(heard());
  clock.play(takeMusic(), t);
  if (tools.settings.enabled) tools.click.start(liveMap.grid, takeMusic().duration, tools.settings.volume);
}
$('liveWave').onpointerdown = e => liveSeek(liveWave.at(e));
$('liveSeek').onchange = e => liveSeek(+e.target.value);
function takeMenu(paused = false) {
  const count = savedTake?.take.strokes.length ?? 0;
  $('takeTitle').textContent = paused ? 'Prise en pause' : take ? 'Fin de la prise' : 'Créer en direct';
  $('takeInfo').textContent =
    takeLevel().name +
    ' · ' +
    (count ? count + ' gestes · ' + savedTake.notes.length + ' jouables' : takeLevel().difficulty);
  $('takeHelp').hidden = !!take;
  $('takePlay').disabled = !savedTake?.notes.length;
  $('takeResume').hidden = !paused;
  $('takeStart').textContent = count ? '● Nouvelle prise' : '● Enregistrer';
  $('takeStart').classList.toggle('primary', !paused);
  $('takeTools').hidden = !count && !liveMap.moments.length && liveMap.grid.method === 'estimate';
  $('takeToStudio').hidden = !projectSource || !count;
  $('takeMap').textContent =
    'Tempo et moments · ' + Number(liveMap.grid.bpm.toFixed(2)) + ' BPM · ' + liveMap.moments.length + ' repères';
  $('takeStatus').textContent = count
    ? (unsaved ? 'Stockage plein. Télécharge avant de quitter.' : 'Dernière prise conservée sur cet appareil.') +
      ' Le fichier contient tous les gestes, sans audio.'
    : '';
  $('takeClose').textContent = projectSource ? 'Retour à l’Atelier' : take ? 'Accueil' : 'Retour';
  if (!$('recorder').open) $('recorder').showModal();
}
$('createTake').onclick = () => openRecorder(null);
async function beginTake(resume) {
  if (
    !resume &&
    !projectSource &&
    savedTake &&
    !savedTake.take?.id &&
    !confirm('Télécharge la prise V2 avant de la remplacer. Continuer ?')
  )
    return;
  await audio.resume();
  if (!resume) {
    take = new Take({ ...takeLevel(), bpm: liveMap.grid.bpm }, Number($('delay').value));
    take.id = crypto.randomUUID();
    frozen = (projectSource ? ($('repeatPass').checked ? projectSource.start : projectSource.cursor) : 0) - 1.5;
  }
  $('recorder').close();
  $('home').hidden = $('apps').hidden = $('power').hidden = $('ghost').hidden = true;
  $('live').hidden = $('hud').hidden = false;
  $('hint').textContent = 'Prise en direct';
  $('combo').textContent = $('verdict').textContent = '';
  prepareGame(resume);
  state = 'play';
  keepScreenAwake(true);
  cancelAnimationFrame(frameId);
  clock.play(takeMusic(), frozen);
  launchTimeline();
  frameId = requestAnimationFrame(frame);
}
$('takeStart').onclick = () => beginTake(false);
$('takeResume').onclick = () => beginTake(true);
function pauseTake(end) {
  state = end ? 'end' : 'pause';
  take.stop(frozen - take.delayMs / 1000);
  showTimeline(false);
  storeMap(takeLevel(), liveMap);
  if (take.strokes.length) {
    savedTake = annotated(take.chart(), liveMap);
    savedTake.take.id = take.id;
    if (projectSource) projectSource.archive(savedTake);
    else
      keepLive(savedTake).catch(() => {
        $('takeStatus').textContent = 'Archive indisponible. Télécharge la prise avant de quitter.';
      });
    try {
      localStorage.setItem(takeKey(), JSON.stringify(savedTake));
      unsaved = false;
    } catch {
      unsaved = true;
    }
  }
  takeMenu(!end);
}
function closeTake(testing = false) {
  $('recorder').close();
  if (take) {
    take = null;
    home();
  }
  if (projectSource && !testing) {
    const src = projectSource;
    projectSource = null;
    src.back(liveMap);
  }
}
$('takeClose').onclick = () => closeTake();
$('takeToStudio').onclick = () => {
  if (!projectSource) return;
  const result = exportTake();
  try {
    projectSource.replace(result, $('captureMode').value, $('captureLayer').value);
  } catch (e) {
    $('takeStatus').textContent = e.message;
    return;
  }
  closeTake();
};
$('recorder').oncancel = e => {
  e.preventDefault();
  closeTake();
};
$('takeSave').onclick = () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(exportTake())], { type: 'application/json' }));
  a.download = takeLevel().track + '-live-' + Date.now() + '.rift.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
};
$('takePlay').onclick = () => {
  const pausedTake = take && state === 'pause' ? { take, frozen } : null;
  closeTake(true);
  const notes = exportTake().notes;
  draft = {
    ...takeLevel(),
    ...exportTake(),
    notes,
    music: takeMusic(),
    previewTake: true,
    pausedTake,
    start: Math.max(0, notes[0].time - 0.5),
    end: Math.min(takeMusic().duration, Math.max(...notes.map(n => n.end)) + 1),
  };
  start();
};
function recordTouch(type, e) {
  if (state !== 'play' || (projectSource && $('repeatPass').checked && heard(e.timeStamp) < projectSource.start)) return;
  const rect = board.getBoundingClientRect();
  const stroke = take.input(
    type,
    e.pointerId,
    heard(e.timeStamp),
    e.clientX - rect.left,
    e.clientY - rect.top,
    rect.width,
    rect.height
  );
  if (!stroke) return;
  if (type === 'down') pulse(10);
  else {
    const kind = classify(stroke).kind;
    $('verdict').textContent = { tap: 'Tap', hold: 'Hold', cut: 'Slice', flow: 'Flow' }[kind];
    $('verdict').style.color = { tap: '#4df5ff', cut: '#ff4866', hold: '#ffc547', flow: '#cd85ff' }[kind];
    hintUntil = songTime() + 0.34;
  }
}
function drawTake(t) {
  if (projectSource && $('repeatPass').checked && t >= projectSource.end) {
    take.stop(projectSource.end);
    if (take.strokes.length) {
      savedTake = annotated(take.chart(), liveMap);
      savedTake.take.id = take.id;
      projectSource.archive(savedTake);
    }
    take = new Take({ ...takeLevel(), bpm: liveMap.grid.bpm }, Number($('delay').value));
    take.id = crypto.randomUUID();
    liveSeek(projectSource.start - 1.5);
    return;
  }
  const cue = projectSource && $('repeatPass').checked ? projectSource.start : 0;
  if (t >= takeMusic().duration) return panel(true);
  $('score').textContent = '● ' + take.strokes.length;
  $('hint').textContent = t < cue ? 'Prépare-toi · ' + Math.min(3, Math.ceil((cue - t) * 2)) : 'REC · ' + clockLabel(t);
  if (t >= hintUntil) $('verdict').textContent = '';
  $('fill').style.width = Math.max(0, (t / takeMusic().duration) * 100) + '%';
  const height = board.clientHeight;
  liveWave.draw(Math.max(0, t), take.strokes);
  if (!$('liveSeek').matches(':active')) $('liveSeek').value = t;
  render(
    t,
    [],
    [],
    false,
    liveChart.beats ?? [],
    liveChart.fx ?? [],
    liveChart.spectrum,
    liveChart.track === 'local' ? 'boss1' : liveChart.track,
    { power: 0, extra: 0, viewportHeight: height }
  );
  paintTake(board.getContext('2d'), t - take.delayMs / 1000, take, innerWidth, height);
}

$('zen').onclick = () => {
  zen = true;
  start();
};
const openExperience = experiences({
  audio, clock, render, prepareGame, paceFrame, pulse,
  current: () => ({level: current, music: buffer}),
  stop: () => shelf.stop(),
  enter: () => { state = 'stage'; $('home').hidden = true; },
  leave: home,
  boss: async () => {
    if(current.track !== 'boss1'){
      if(!openStudio.canSwitch()) throw Error('Enregistre le projet en cours avant de changer de morceau.');
      await choose('boss1');
    }
  }
});
$('free').onclick = () => openExperience('live');
$('pilot').onclick = () => openExperience('chrono');
function stopMix() {
  mix?.bus?.close();
  mix = null;
}
async function start(resume = false) {
  await audio.resume();
  if (!resume) {
    equip(cosmetics());
    ghost = null;
    $('ghost').hidden = true;
  }
  if(current.track==='myboy')await loadCaldera();
  if(current.track==='roboticdancebattle')await loadFactory();
  const cosmos=current.track==='attraction2'&&!freeMode&&!take&&!zen&&!draft;
  if(cosmos)await loadCosmos();
  prepareGame(resume, !freeMode && !draft && !take && current.track === 'boss1' && !current.clips, cosmos);
  fusion = !freeMode && (!draft || draft.sample);
  document.body.classList.toggle('zen', zen);
  if (!resume) {
    trance = new Trance();
    haptics = new Haptics(draft ?? current);
  }

  if (freeMode || fusion) {
    stopMix();
    mix = freestyle(audio, clock.music, fusion ? { clock: songTime, fx: (draft ?? current).fx } : null);
  }
  if (freeMode) {
    samples = [];
    $('score').textContent = 'Freestyle';
    $('power').hidden = true;
    $('combo').textContent = $('verdict').textContent = '';
    if (!resume) frozen = 0;
  } else if (!resume) {
    samples = [];
    const level = draft ?? current;
    energy = new Euphoria(level, songTime);
    const parade = evolution && !draft && !zen && (scores[level.track] || level.track==='attraction2');
    const score = parade ? [] : solo.checked && !draft ? level.soloNotes : level.notes;
    session = new Session(
      score,
      parade ? paradeFeedback : feedback,
      parade ? 'normal' : level.difficulty,
      !draft?.lesson && solo.checked && (!draft || draft.sample),
      energy,
      draft?.lesson ? '0' : !draft || draft.sample ? hand.value : 0
    );
    if(parade){
      const custom=!!scores[level.track];
      const Game=custom?Evolution:Parade;
      session.parade=new Game(custom?level:level.beats,innerWidth,innerHeight,(n,text)=>{
        n.message=text;
        session.judge(n,n.time,n.value,'miss');
      },painter,excerpt);
      session.paintSilk=session.parade.paint.bind(session.parade);
    }
    session.silk=!parade&&evolution&&!draft&&!zen&&level.track==='finalbattle';
    bossPulse=fusion && hasVoyage(level.track) ? new BossPulse() : null;
    // Resolve before clipping, so practice and the full song agree.
    if (!draft || draft.sample || draft.recordKey) {
      cardinalFlows(session.notes, {short:.63,normal:.87,wide:1.04}[$('thumbSpan').value]);
    }
    if(bossPulse){
      // A drop already played with a long ribbon gets one roll, not two.
      if(session.parade instanceof Evolution)bossPulse.motionFx=level.fx;
      else if(barrelWorld(level.track)) bossPulse.motionFx=ribbonCues(session.parade?.ribbons ??session.notes,level.fx);
      else {
        const flows=session.notes.filter(n=>n.thumb && n.end-n.time>=3.2);
        bossPulse.motionFx=level.fx.map(f=>f.type==='drop' && flows.some(n=>f.time>=n.time-6 && f.time<n.end) ? {...f,ribbonRoll:true}:f);
      }
    }
    if (!draft || draft.sample) markResonance(session.notes, level.fx);
    session.zen = zen;
    if (excerpt) {
      session.notes = session.notes.filter(n => n.time >= excerpt.start && n.time < excerpt.until);
      session.checkRelays();
    }
    if(session.silk){
      arrangeSilk(session.notes);
      session.paintSilk=silkLayer(session.notes);
    }
    if (!parade && (!excerpt || excerpt.short) && !zen && (!draft || draft.recordKey)) ghost = new Ghost(session.notes, draft?.recordKey ?? record(excerpt?.short));
    wasActive = false;
    lastDraw = undefined;
    hintUntil = 0;
    bursts = [];
    frozen = 0;
    $('score').textContent = fmt(0);
    $('combo').textContent = $('verdict').textContent = '';
  }
  const launch = state === 'home' && (!draft || draft.sample);
  shelf.stop();
  if (launch) dissolve();
  countdown = launch && !freeMode ? 60 / ((draft ?? current).bpm || 120) : 0;
  trails.clear();
  $('panel').close();
  $('home').hidden = $('apps').hidden = true;
  $('live').hidden = $('hud').hidden = false;
  state = 'play';
  keepScreenAwake(true);
  cancelAnimationFrame(frameId);
  frameId = requestAnimationFrame(frame);
  clock.play(
    draft?.music ?? buffer,
    freeMode
      ? Math.max(0, frozen)
      : resume
        ? Math.max(excerpt?.intro ?? -1.5, frozen - 1.25)
        : excerpt?.short ? excerpt.intro
        : draft || excerpt
          ? startTime() - Math.max(1.65, countdown * 3)
          : -countdown * 3,
    freeMode ? mix.bus.input : clock.music,
    excerpt?.short ? (resume ? .08 : .48) : 0
  );
}
function home() {
  evolution=false;
  stopMix();
  bossPulse=null;
  freeMode = fusion = zen = false;
  document.body.classList.remove('zen', 'trance');
  $('power').hidden = false;
  hideCountdown();
  excerpt = null;
  state = 'home';
  clock.pause();
  keepScreenAwake(false);
  trails.clear();
  $('panel').close();
  $('home').hidden = $('apps').hidden = false;
  $('live').hidden = $('hud').hidden = true;
  showBest();
  if (draft) {
    if (draft.clips) preloadScenes(current.track);
    const sample = draft.sample,
      preview = draft.previewTake;
    const paused = draft.pausedTake;
    draft = null;
    if (paused) {
      take = paused.take;
      frozen = paused.frozen;
      state = 'pause';
      takeMenu(true);
    } else if (preview) takeMenu();
    else if (!sample) openStudio();
  }
}
function report() {
  const stats = results(session.parade?.results ?? session.notes, startTime(), endTime());
  const key = session.parade instanceof Evolution ? evolutionKey(current.track) : session.parade ? 'rift.parade133.attraction2' : draft?.recordKey ?? record(excerpt?.short);
  const high = Number(localStorage.getItem(key));
  const best = (!excerpt || excerpt.short) && (!draft || draft.recordKey) && session.points > high;
  if (best) localStorage.setItem(key, session.points);
  ghost?.finish();
  if (!session.parade && !session.silk && !excerpt && (!draft || draft.recordKey)) {
    $('reward').textContent = saveRun(key, stats.grade, session.best, session.notes);
    $('reward').hidden = false;
  }
  const grade = document.createElement('b');
  grade.textContent = stats.grade;
  $('details').replaceChildren(
    grade,
    ' ' +
      fmt(session.points) +
      ' pts · ' +
      Math.round(100 * stats.accuracy) +
      ' % · Combo max ×' +
      session.best +
      (session.precisionMode ? ' · Série parfaite ×' + session.bestPerfect : '') +
      (best ? ' ★ Record' : '')
  );
  $('breakdown').replaceChildren(
    ...Object.entries(stats.kinds).map(([kind, g]) => {
      const item = document.createElement('span');
      item.className = kind;
      item.textContent =
        { tap: 'Tap', cut: 'Slice', hold: 'Hold', flow: 'Flow' }[kind] + ' ' + Math.round((100 * g.hits) / g.total) + ' %';
      return item;
    })
  );
  $('timeline').replaceChildren(
    ...stats.bins.map(bin => {
      const bar = document.createElement('i');
      const ratio = bin.total ? bin.sum / bin.total : 0;
      bar.style.height = (bin.total ? 12 + 88 * ratio : 4) + '%';
      bar.style.background = !bin.total ? '#42607a' : ratio >= 0.85 ? '#68ffde' : ratio >= 0.6 ? '#ffcd72' : '#ff6384';
      bar.title = Math.floor(bin.time) + ' s · ' + (bin.total ? Math.round(ratio * 100) + ' %' : '—');
      return bar;
    })
  );
  const stops = $('stops');
  stops.firstElementChild.textContent = clockLabel(startTime());
  stops.lastElementChild.textContent = clockLabel(endTime());
  $('practice').replaceChildren();
  if (!session.parade && !excerpt)
    for (const range of stats.practice) {
      const button = document.createElement('button');
      button.textContent = 'Travailler ' + clockLabel(range.start) + ' – ' + clockLabel(range.end);
      button.onclick = () => {
        excerpt = range;
        start();
      };
      $('practice').append(button);
    }
  $('practice').hidden = !$('practice').childElementCount;
}
function panel(end = false) {
  if (state !== 'play') return;
  hideCountdown();
  frozen = songTime();
  clock.pause();
  keepScreenAwake(false);
  stopMix();
  if (take) return pauseTake(end);
  $('guideRow').hidden = freeMode;
  $('mixControls').hidden = (!freeMode && !fusion) || end;
  $('tuning').hidden = end || freeMode;
  $('audioEffects').hidden = $('freeGuide').hidden = !freeMode;
  $('panel').classList.toggle('result', end);
  $('reward').hidden = true;
  $('report').hidden = !end || freeMode;
  $('again').textContent = excerpt?.short ? 'Rejouer la version courte' : excerpt ? 'Rejouer le passage' : 'Rejouer';
  state = end ? 'end' : 'pause';
  $('resume').hidden = end;
  $('again').className = end ? 'primary' : '';
  $('exit').textContent = draft?.previewTake ? 'Ma prise' : draft && !draft.sample ? 'Atelier' : 'Accueil';
  $('title').textContent = end ? (excerpt?.short ? current.name + ' · Courte' : excerpt ? 'Entraînement' : (draft?.name ?? current.name) + ' · Résultat') : 'Pause';
  $('details').textContent = 'Reprise avec une seconde d’élan';
  if (fusion && !end) {
    $('title').textContent = (draft?.name ?? current.name) + (zen ? ' · Zen' : ' · RIFT');
    $('details').textContent = excerpt?.place ?? guideText();
  }
  if (freeMode) {
    $('title').textContent = (draft?.name ?? current.name) + ' · Freestyle';
    $('details').textContent = end ? 'Fin du morceau' : 'Casque conseillé · Relâche pour revenir au mix original';
  } else if (end && zen) {
    $('title').textContent = (draft?.name ?? current.name) + ' · Zen';
    $('details').textContent = 'Fin du morceau';
    $('report').hidden = true;
  } else if (end) {
    report();
  } else {
    for (const n of session.notes)
      if (!n.done && n.id != null) {
        frozen = Math.min(frozen, n.time);
        delete n.id;
      }
  }
  if(session?.parade && !freeMode){
    $('title').textContent=(scores[current.track]?.title??'Attraction 2')+' · Évolution';
    if(!end){
      frozen=session.parade.pause(frozen);
      $('details').textContent='Rails et billes · Reprise du geste en cours';
    }
  }
  const suggestion = zen ? null : suggestDelay(samples, Number($('delay').value));
  const apply = $('suggest');
  apply.hidden = suggestion == null;
  if (!apply.hidden) {
    apply.textContent = 'Ajuster le toucher · ' + (suggestion > 0 ? '+' : '') + suggestion + ' ms';
    apply.onclick = () => {
      $('delay').value = suggestion;
      $('delay').oninput();
      samples = [];
      apply.textContent = 'Toucher ajusté ✓';
      apply.disabled = true;
    };
    apply.disabled = false;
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
function paradeTouch(type,e){
  if(state!=='play')return;
  const game=session.parade;
  if(type==='move' && game.part?.grid){
    for(const point of e.getCoalescedEvents?.()??[]){
      if(point.timeStamp<e.timeStamp)game.input(type,e.pointerId,point.clientX,point.clientY,heard(point.timeStamp));
    }
  }
  game.input(type,e.pointerId,e.clientX,e.clientY,heard(e.timeStamp));
  if(!(game instanceof Evolution)&&(type==='up'||game.part.key==='orange')){
    mix?.input(type,e);
    if(type==='down')mix?.grab(e.pointerId,{kind:'flow'});
  }
}
board.onpointerdown = e => {
  if (state !== 'play' || e.button !== 0) return;
  if (e.isTrusted) board.setPointerCapture(e.pointerId);
  if (take) return recordTouch('down', e);
  if (freeMode) return mix?.input('down', e);
  if(session.parade)return paradeTouch('down',e);
  const side = session.hand || (e.clientX < innerWidth / 2 ? -1 : 1);
  const { r } = geometry(innerWidth, innerHeight, side);
  const t = heard(e.timeStamp);
  const n = session.press(
    side,
    t,
    e.pointerId,
    e.clientX,
    e.clientY,
    r,
    { width: innerWidth, height: innerHeight },
    lastDraw ?? t
  );
  // A cut belongs to the score. Never register its pointer as a camera gesture.
  if (fusion && n?.kind !== 'cut') mix.input('down', e);
  if (n) {
    if (fusion && n.kind !== 'cut') mix.grab(e.pointerId, n);
    if (trails.size >= 8) trails.delete(trails.keys().next().value);
    trails.set(e.pointerId, { note: n, kind: n.kind, points: [{ x: e.clientX, y: e.clientY, t: performance.now() }] });
  }
  if (!n && !fusion) {
    const next = session.notes.find(a => !a.done && a.id == null && a.side === side && a.time > t);
    if (next && next.time - t < 0.55) {
      $('verdict').textContent = next.time - t > session.mode.catch ? 'Trop tôt' : 'Vise la bille';
      $('verdict').style.color = '#ffd780';
      hintUntil = songTime() + 0.32;
    }
  }
  if (n && n.kind !== 'tap') {
    pulse(9);
    $('verdict').textContent = n.figure ? prompts[n.figure] : n.thumb ? (n.recovered ? 'Repris' : 'Flow') : n.kind === 'flow' ? 'Suis la traîne' : labels[n.kind];
    $('verdict').style.color = '#a4ffef';
    hintUntil = songTime() + 0.25;
  }
};
function move(e) {
  if (take) return recordTouch('move', e);
  if(!freeMode && session?.parade)return paradeTouch('move',e);
  mix?.input('move', e);
  if (freeMode) return;
  const trail = trails.get(e.pointerId);
  if (state === 'play' && trail && !trail.ended) {
    if (e.type === "pointermove" && trail.note?.link) {
      const linked = session.slide(trail.note, e.pointerId, heard(e.timeStamp), e.clientX, e.clientY);
      if (linked) trail.note = linked;
    }
    trail.points.push({ x: e.clientX, y: e.clientY, t: performance.now() });
    if (trail.points.length > 24) trail.points.shift();
  }
  if (state === 'play')
    session.move(
      e.pointerId,
      heard(e.timeStamp),
      e.clientX,
      e.clientY,
      Math.max(14, Math.min(innerHeight, innerWidth) * 0.045)
    );
}
board.onpointermove = move;
board.onpointerup = e => {
  if (take) return recordTouch('up', e);
  if (freeMode) return mix?.input('up', e);
  if(session.parade)return paradeTouch('up',e);
  move(e);
  mix?.input('up', e);
  const trail = trails.get(e.pointerId);
  if (trail) trail.ended = true;
  if (state === 'play') session.release(e.pointerId, heard(e.timeStamp));
};
board.onpointercancel = e => {
  const flow = bossPulse && state==='play' && session.notes.find(n=>n.id===e.pointerId&&!n.done&&n.thumb);
  if(!flow || document.hidden)return panel();
  mix?.input('up',e);
  trails.delete(e.pointerId);
  session.release(e.pointerId,heard(e.timeStamp));
};
window.addEventListener('keydown', e => {
  if (e.repeat || $('app-dialog').open) return;
  if (state === 'play' && e.code === 'KeyP') panel();
  if (take || freeMode || state !== 'play' || !['KeyF', 'KeyJ', 'KeyD', 'KeyK'].includes(e.code)) return;
  const side = ['KeyF', 'KeyD'].includes(e.code) ? -1 : 1,
    t = heard(e.timeStamp);
  const n = session.press(side, t, e.code, 0, 0);
  if (n?.kind === 'cut' && ['KeyD', 'KeyK'].includes(e.code))
    session.move(e.code, t, Math.cos(directionAngle(n.direction)) * 40, Math.sin(directionAngle(n.direction)) * 40, 16);
});
window.addEventListener('keyup', e => {
  if (!take && !freeMode && state === 'play') session.release(e.code, heard(e.timeStamp));
});
function hideCountdown() {
  countdown = 0;
  const count = $('countdown');
  count.hidden = true;
  count.textContent = '';
}

let frameId,
  lastDraw,
  hintUntil = 0;
function levelFlowPulse(notes,t) {
  for (const n of notes) {
    if (n.time>t) break;
    if (n.figure!=='pulse'||n.done||n.id==null||n.detached!=null||n.quality<.5) continue;
    const accent=n.accents.find(a=>a<=t && t-a<.08 && a!==n.lastBuzz);
    if (accent!=null) { n.lastBuzz=accent; return true; }
  }
  return false;
}
function frame() {
  if (state !== 'play') return;
  frameId = requestAnimationFrame(frame);
  const t = state === 'play' ? songTime() : frozen;
  paceFrame(t);
  if (take) return drawTake(t);
  locationTitle(draft ?? current, t);
  if (freeMode) {
    if (!mix) return;
    $('fill').style.width = Math.max(0, (t / buffer.duration) * 100) + '%';
    if (t >= buffer.duration) return panel(true);
    pulse(haptics.tick(t, []));
    render(t, [], [], false, current.beats, current.fx, current.spectrum, current.track, mix.frame());
    return;
  }
  if (state === 'play') {
    if (countdown) {
      const cue = excerpt?.start ?? startTime();
      if (t >= cue) hideCountdown();
      else {
        const count = $('countdown');
        count.hidden = false;
        const digit = String(Math.min(excerpt?.short ? 4 : 3, Math.ceil((cue - t) / countdown)));
        if (count.textContent !== digit) count.textContent = digit;
      }
    }
    (session.parade ?? session).tick(t - Number($('delay').value) / 1000);
    pulse(haptics.tick(t, session.notes));
    if((draft??current).track==='finalbattle' && levelFlowPulse(session.notes,t)) pulse(7);
    const next =
      session.notes.find(n => n.path && !n.done && n.id != null) ||
      session.notes.find(n => !n.done && n.id == null) ||
      session.notes.find(n => !n.done);
    $('hint').textContent = next
      ? next.time - t > 1.65
        ? guide.value === 'pulse'
          ? 'Vise le cœur'
          : session.hand
            ? 'Vise le repère coloré'
            : 'Vise les cercles'
        : next.path
          ? next.id == null
            ? 'Attrape la violette'
            : next.thumb && next.detached != null ? 'Reprends la traîne' : 'Suis la traîne'
          : next.resonant
            ? 'Résonance · Maintiens'
            : labels[next.kind]
      : 'Combo';
    if (next && next.id == null && next.time - t > 0.15 && session.combo < 4) $('hint').textContent = guideText();
    if(session.silk){
      const cue=session.notes.find(n=>n.sillage&&!n.done&&n.time-t<1.6);
      if(cue)$('hint').textContent=(cue.duet==='twin'?'Miroir · ':'')+instructions[cue.sillage];
    }
    if(session.parade)$('hint').textContent='Évolution · Duo';
    if(next?.figure && next.time-t<1.6 && next.detached==null) $('hint').textContent=prompts[next.figure];
    $('fill').style.width = Math.max(0, ((t - startTime()) / (endTime() - startTime())) * 100) + '%';
    if (t >= hintUntil) $('verdict').textContent = '';
    if (t >= endTime()) {
      session.tick(endTime() + 1);
      panel(true);
    }
  }
  lastDraw = t - Number($('visual').value) / 1000;
  const level = draft ?? current;
  bursts = bursts.filter(b => lastDraw - b.time <= 0.45);
  const power = energy.state(t);
  const depth = trance.state(t, session.combo);
  document.body.classList.toggle('trance', depth > 0.55);
  const gauge = $('power');
  gauge.firstElementChild.style.transform = 'scaleX(' + power.fill + ')';
  gauge.lastElementChild.textContent = power.active
    ? (session.recordKey ? 'EUPHORIE' : 'EUPHORIE ×2')
    : trance.milestone
      ? 'TRANSE · ' + trance.milestone
      : power.ready
        ? 'PRÊT'
        : '';
  gauge.classList.toggle('active', power.active);
  if (power.active && !wasActive && state === 'play') pulse([12, 25, 22]);
  wasActive = power.active;
  const stage = fusion && mix ? mix.frame() : null;
  if (stage) {
    stage.power = Math.max(stage.power * 0.55, power.power);
    stage.extra = power.extra;
    if(bossPulse){
      const mode=$('cityRoll').value;
      const rotation=barrelWorld(level.track)||level.track==='finalbattle'
        ? cameraMode(camera.value,mode)
        : mode==='auto'||camera.value==='off'||camera.value==='stable'?camera.value:mode;
      bossPulse.frame(lastDraw,session.notes,stage,{soft:.42,normal:.85,full:1.24}[$('cityGain').value],rotation,
        matchMedia('(prefers-reduced-motion: reduce)').matches);
    }
    if ([...trails.values()].some(p => !p.ended && p.note?.link && !p.note.link.done && p.note.value))
      $('hint').textContent = 'Glisse vers la seconde bleue';
    else if (camera.value === 'immersive' && stage.points.some(p => p.orb?.kind === 'tap'))
      $('hint').textContent = 'Glisse ou tourne avec la bille';
  }
  (stage ?? power).trance = depth;
  (stage ?? power).fixedStage = excerpt?.stage ?? 0;
  const scene = level.clips ? sceneAt(level.clips, lastDraw) : null;
  const world = scene?.clip.level ?? level;
  (stage ?? power).cosmos = world.track === 'attraction2' && !zen && !take && !freeMode && !draft && !scene;
  (stage ?? power).solarChoir = world.track === 'finalbattle' && !zen && !take && !freeMode && !scene;
  (stage ?? power).symphony = world.track === 'boss1' && !take && (!draft || !!scene);
  if (scene) (stage ?? power).scene = { ...scene, hybrid: level.mode === 'fusion' };
  (stage ?? power).paintSilk=session.paintSilk;
  (stage ?? power).rollNotes=session.parade?.rollNotes;
  if(session.parade instanceof Evolution){
    const v=session.parade.camera(lastDraw);
    const strength=Number($('motionDepth').value)/100;
    (stage??power).duo={bank:v.bank*strength,lift:v.lift*strength,depth:v.depth*strength,light:v.light};
  }
  render(lastDraw, session.notes, bursts, false, world.beats, world.fx, world.spectrum, world.track, stage ?? power, trails);
}
try {
  await ready;
  select.value = ['normal', 'expert', 'accessible', 'rift'].includes(localStorage.riftMode)
    ? localStorage.riftMode
    : 'normal';
  try {
    const battle = ['#evolution','#finalbattle','#finalbattle-voyage'].includes(location.hash);
    const caldera = ['#myboy','#myboy-voyage'].includes(location.hash);
    const factory = ['#roboticdancebattle','#roboticdancebattle-voyage'].includes(location.hash);
    const customSong=directEvolution();
    const direct = customSong || location.hash==='#rails' || factory || caldera || battle || ['#attraction2','#attraction2-voyage', '#boss1', '#voyage', '#chrono','#flight','#pilot', '#dual', '#cockpit', '#live'].includes(location.hash);
    if (direct && !['#roboticdancebattle-voyage','#myboy-voyage','#voyage','#attraction2-voyage','#finalbattle-voyage'].includes(location.hash)) select.value = 'normal';
    else if (direct || localStorage.riftMode === 'voyage') select.value = 'voyage';
    await choose(customSong || (factory ? 'roboticdancebattle' : caldera ? 'myboy' : battle ? 'finalbattle' : (location.hash==='#rails'||location.hash.startsWith('#attraction2')) ? 'attraction2' : direct ? 'boss1' : [...song.options].find(o => o.value === localStorage.riftSong)?.value || 'boss1'));
    if (direct && !['#chrono','#flight','#pilot','#dual','#cockpit','#live'].includes(location.hash)) history.replaceState(null, '', location.pathname + location.search);
  } catch {
    if (select.value === 'voyage') select.value = 'normal';
    await choose('boss1');
  }
  setupMixer({
    audio,
    stop: () => shelf.stop(),
    settings: () => [current.variant || current.difficulty, hand.value, solo.checked].join('.'),
    load: async (id, signal) => {
      await audio.resume();
      const { level, music } = id === current.track ? { level: current, music: buffer } : await loadTrack(id, signal);
      return { ...level, music, notes: solo.checked ? level.soloNotes : level.notes };
    },
    launch: async set => {
      draft = set;
      try {
        await start();
      } catch (e) {
        home();
        throw e;
      }
    },
  });
  song.onchange = () => {
    if (!openStudio.canSwitch()) return void (song.value = current.track);
    choose(song.value).catch(console.warn);
  };
  select.onchange = () => choose(current.track).catch(console.warn);
  $('learn').disabled = $('sample').disabled = false;
  $('learn').onclick = async () => {
    const chosen = current;
    $('learn').disabled = true;
    try {
      await audio.resume();
      const chart = chosen.track === 'boss1'
        ? bossArrangement(await generated('voyage'), await (await read('arrangements.json', 'boss1')).json(), 'normal')
        : await generated('normal');
      if (state !== 'home' || chosen !== current || song.disabled) return;
      draft = lesson(chart, buffer);
      await start();
    } catch {
      home();
      $('best').textContent = 'Tutoriel indisponible';
    } finally {
      $('learn').disabled = song.disabled;
    }
  };
  $('sample').onclick = async () => {
    await audio.resume();
    const clip = current;
    draft = { ...clip, notes: (solo.checked ? clip.soloNotes : clip.notes).filter(n => n.end <= 30), sample: true, start: 0, end: 30, music: buffer };
    start();
  };
  openStudio = atelier({
    playFlight: edit=>openExperience('flight',edit),
    tools,
    openRecorder,
    previewTunnel,
    audio,
    clock,
    heard,
    songTime,
    original: () => buffer,
    choose,
    level: () => current,
    analysis: async () => (await read('analysis.json')).json(),
    generated: async mode => {
      const chart = await generated(mode);
      return {...chart, notes:longFlows(chart,lines)};
    },
    reference: () => generated('reference'),
    launch: level => {
      draft = level;
      start();
    },
  });
  $('openStudio').onclick = () => {
    shelf.stop();
    openStudio();
  };
  $('openStudio').disabled = false;
  function route() {
    if (state !== 'home') return;
    if ($('profile').open) $('profile').close();
    if (['#chrono','#flight','#pilot','#dual','#cockpit','#live'].includes(location.hash)) {
      const mode = location.hash.slice(1);
      history.replaceState(null, '', location.pathname + location.search);
      openExperience(mode);
    }
    if (location.hash === '#profil') {
      $('studio').close();
      $('settings').close();
      $('openProfile').click();
    }
    if (location.hash === '#atelier') {
      if ($('settings').open) $('settings').close();
      shelf.stop();
      openStudio();
    }
    if (location.hash === '#reglages') {
      if ($('studio').open) $('studio').close();
      $('options').click();
    }
  }
  window.addEventListener('hashchange', route);
  route();

  $('start').textContent = '▶　JOUER';
  $('start').onclick = () => {
    const mode = $('config').dataset.experience;
    evolution=mode==='evolution'&&(!!scores[current.track]||['finalbattle','attraction2'].includes(current.track));
    if(evolution && scores[current.track]){
      excerpt=railClip(current,$('paradeChapter').value);
      return start();
    }
    if(evolution && current.track==='attraction2'){
      excerpt=passage(current.beats,$('paradeChapter').value);
      return start();
    }
    if (shortSelected() && ['classic','zen','evolution'].includes(mode)) {
      const {intro,first} = finales[current.track];
      excerpt = {short:true, intro, start:first, until:buffer.duration, end:buffer.duration, place:'Version courte'};
    }
    if (mode === 'zen') $('zen').click();
    else if (mode === 'live' || mode === 'chrono') openExperience(mode, null, true);
    else start();
  };
} catch (e) {
  console.error(e);
  $('start').textContent = 'Réessayer';
  $('start').onclick = () => location.reload();
}
$('start').disabled = false;

document.dispatchEvent(new Event('rift-home-ready'));
