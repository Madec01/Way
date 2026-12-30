import {
  active,
  archive,
  place,
  createStudio,
  snapshot,
  restore,
  mixNotes,
  verifyStudio,
  protectedNote,
  barriers,
  audible,
} from './layers.js';
import { monitorSources, audioRate, mergeAnalysis } from './source-rack.js';
import { workbench, trackView } from './workbench.js';
import { musicMap, loadMap, beatGrid, colors, annotated } from './music-map.js';
import { normalizeNote } from './orbs.js';
const $ = id => document.getElementById(id);
const sort = (a, b) => a.time - b.time;
const round = n => Math.round(n * 1000) / 1000;
const clamp = (v, min, max) => Math.max(min, Math.min(v, max));
const directions = { 'up-left': -135, 'up-right': -45, up: -90, 'down-left': 135, 'down-right': 45 };
const difficulties = ['accessible', 'normal', 'expert', 'rift'];
const clone = structuredClone;
const low = n => Number.isFinite(n.confidence) && n.confidence < 0.6;
const overlaps = (n, a, b) => n.time < b && (n.end > a || n.time >= a);

const inRange = (n, a, b) => n.time >= a && n.time < b && n.end <= b;
const isLong = n => ['flow', 'hold'].includes(n.kind);
const sideColor = side => (side < 0 ? '#67ede8' : '#c094ff');
import { interval } from './recovery.js';
export { interval };
export function validateNotes(notes, duration, difficulty = 'normal', bpm = 130, checkSpacing = true) {
  const previous = new Map();
  for (const n of notes) {
    if (
      !n ||
      ![-1, 1].includes(n.side) ||
      !['tap', 'cut', 'hold', 'flow'].includes(n.kind) ||
      ![n.time, n.end].every(Number.isFinite) ||
      n.time < 0 ||
      n.end > duration + 0.001 ||
      n.time > n.end ||
      (!isLong(n) && n.time !== n.end)
    )
      return 'Geste invalide ou hors du morceau.';
    if (
      n.path === true &&
      (![1, 2, 3].includes(n.waves ?? 1) || n.kind !== 'hold' || n.end - n.time < 1.19 + (n.waves ?? 1) * 0.5)
    )
      return 'Allonge le ruban ou réduis ses ondulations.';
    if (n.kind === 'hold' && n.end - n.time < 0.249) return 'Maintien trop court.';
    if (n.kind === 'flow') {
      const path = n.path;
      if (
        n.end - n.time < 0.449 ||
        !Array.isArray(path) ||
        path.length < 2 ||
        Math.abs(path[0]?.time - n.time) > 0.001 ||
        Math.abs(path.at(-1)?.time - n.end) > 0.001 ||
        path.some(
          (p, i) =>
            !p ||
            ![p.time, p.x, p.y].every(Number.isFinite) ||
            p.x < 0 ||
            p.x > 1 ||
            p.y < 0 ||
            p.y > 1 ||
            (i && p.time <= path[i - 1].time)
        )
      )
        return 'Trajectoire invalide à ' + n.time + ' s · Prévois au moins 450 ms.';
    }
    if ([n.direction, n.finishDirection].some(d => d && !Object.hasOwn(directions, d)))
      return 'Direction de geste inconnue.';
    const last = previous.get(n.side);
    if (last && checkSpacing) {
      const delay = interval(last, difficulty, bpm);
      if (n.time - last.end < delay - 0.001)
        return 'À ' + round(n.time) + ' s · Laisse ' + Math.ceil(delay * 1000) + ' ms sur le même pouce.';
    }
    previous.set(n.side, n);
  }
  return '';
}
async function identity(f, buffer) {
  const bytes = await f.arrayBuffer();
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return {
    sampleRate: audioRate(bytes),
    sha256: Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2, '0')).join(''),
    duration: buffer.duration,
  };
}
function verify(id, expected) {
  if (
    !id?.sha256 ||
    id.sha256 !== expected.sha256 ||
    !Number.isFinite(id.duration) ||
    Math.abs(id.duration - expected.duration) > 0.1
  )
    throw Error('Le fichier audio ne correspond pas à cette partition. Vérifie son empreinte SHA-256 et sa durée.');
}
function timedPath(points, time, end) {
  return points.map((p, i) => ({
    x: p.x,
    y: p.y,
    time: i === 0 ? time : i === points.length - 1 ? end : time + p.u * (end - time),
  }));
}
function relative(n) {
  return n.path.map(p => ({ x: p.x, y: p.y, u: (p.time - n.time) / (n.end - n.time) }));
}
function retime(n, time, end) {
  if (n.kind === 'flow') n.path = timedPath(relative(n), time, end);
  n.time = time;
  n.end = end;
}
function cleanAnalysis(input) {
  const out = { bpm: Number(input.bpm) || 0 };
  for (const k of ['beats', 'subdivisions', 'measures']) {
    out[k] = (input[k] || []).filter(Number.isFinite).sort((a, b) => a - b);
  }
  for (const k of ['notes', 'phrases', 'sections', 'accents', 'tempo']) {
    out[k] = (input[k] || [])
      .filter(v => Number.isFinite(v.time) && (k === 'accents' || k === 'tempo' || Number.isFinite(v.end)))
      .sort(sort);
  }
  return out;
}
async function storage(id, value) {
  const db = await new Promise((resolve, reject) => {
    const r = indexedDB.open('way-rift-studio', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('projects');
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction('projects', value ? 'readwrite' : 'readonly'),
        s = tx.objectStore('projects');
      const r = value ? s.put(value, id) : id ? s.get(id) : s.getAllKeys();
      tx.oncomplete = () => resolve(r.result);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}
export function keepLive(chart) {
  if (!chart?.take?.id) return Promise.resolve();
  const id = 'Live · ' + chart.track + ' · ' + chart.take.id.slice(0, 8);
  return storage(id, { data: clone(chart) });
}
export function atelier({
  playFlight,
  tools,
  openRecorder,
  previewTunnel,
  audio,
  clock,
  songTime,
  heard,
  original,
  choose,
  launch,
  level,
  analysis,
  generated,
  reference,
}) {
  const dialog = $('studio'),
    wave = $('wave'),
    c = wave.getContext('2d'),
    pad = $('flowPad');
  let gridOwner,
    originalGrid = {},
    music,
    file,
    base,
    notes = [],
    locks = [],
    marks = cleanAnalysis({}),
    automatic = [],
    comparison = [],
    project = '',
    peaks,
    history = [],
    selected,
    dirty = false;
  let cursor = 0,
    a = 0,
    b = 0,
    left = 0,
    zoom = 8,
    drag,
    playing = false,
    frame,
    clickTrack,
    curve = [],
    moving = false,
    gesture;
  let margin = 70,
    previousLevel,
    previousTrack;
  const difficulty = () => $('studioLevel').value;
  const recording = new Map();
  const issue = list => validateNotes(list, music.duration, difficulty(), marks.bpm);
  function message(text, error = false) {
    $('message').textContent = text;
    $('message').classList.toggle('error', error);
  }
  const guard =
    fn =>
    async (...args) => {
      try {
        await fn(...args);
      } catch (e) {
        message(e.message || 'Opération impossible.', true);
      }
    };
  let studio,
    redo = [],
    autoTimer,
    sequence = 0,
    comparisonPreview = false;
  const monitors = monitorSources(audio, clock);
  const allLocks = () => barriers(locks, base?.musicMap?.moments);
  const guarded = n => !!active(studio)?.locked || protectedNote(n, allLocks());
  const combined = () => mixNotes(studio);
  const state = () => ({
    s: studio,
    base,
    music,
    left,
    start: a,
    end: b,
    duration: music.duration,
    bpm: marks.bpm || base.bpm || 120,
    difficulty: difficulty(),
    locks: allLocks(),
    moments: base.musicMap?.moments ?? [],
    sources: studio.sources,
    marks,
    otherNotes: mixNotes(studio, active(studio)),
    profiles: [...studio.profiles, ...active(studio).profiles],
  });
  const api = {
    audio,
    state,
    stop,
    seek,
    draw,
    data,
    message,
    focus,
    mutate,
    sourceGrid: grid =>
      applyMap(musicMap({ ...base, beats: marks.beats }, { ...mapForProject(), grid: { ...grid, method: 'manual' } })),
    check: (list, d = difficulty()) => validateNotes(list, music.duration, d, marks.bpm),
    compare: list => {
      comparison = clone(list);
      comparisonPreview = true;
      $('compare').value = 'review';
      status();
    },
    preview: (list, final) => test(true, list, final),
    versions: async () => (await storage()).filter(id => id.startsWith('↺ ' + studio.id.slice(0, 8))),
    saveVersion: () => saveLocal('↺ ' + studio.id.slice(0, 8) + ' · ' + new Date().toISOString()),
    restoreVersion: async id => {
      if (!confirm('Restaurer cette version ? Une copie de travail sera conservée.')) return;
      await api.saveVersion();
      await loadVersion(id);
    },
  };
  const tracks = trackView(api);
  workbench(api);
  $("flightPanel").onclick=guard(async()=>{
    if(file||level().track!=="boss1")return message("Sélectionne Boss 1 pour Rhythm Flight.",true);
    stop();
    const {flightEditor}=await import("./flight-editor.js");
    const start=$("loop").checked?a:Math.min(cursor,music.duration-1);
    await flightEditor({audio:level().audio,start,end:$("loop").checked?b:Math.min(start+14,music.duration),difficulty:difficulty()||"normal",studio:dialog,play:playFlight});
  });
  function focus(l) {
    stop();
    studio.active = l.id;
    notes = l.notes;
    comparison = [];
    comparisonPreview = false;
    tracks.clear();
    select(null);
    status();
  }
  $('activeLayer').onchange = e => focus(studio.layers.find(l => l.id === e.target.value));
  function mutate(fn) {
    stop();
    remember();
    try {
      fn();
    } catch (e) {
      history.pop();
      throw e;
    }
    notes = active(studio).notes;
    tracks.clear();
    comparisonPreview = false;
    select(null);
    status();
  }
  function saveLocal(id) {
    const value = { file, data: clone(data()), analysis: file ? marks : undefined, automatic: file ? automatic : undefined };
    return storage(id, value).then(() => {
      if (dialog.open) list();
    });
  }
  function flush() {
    if (!autoTimer) return;
    clearTimeout(autoTimer);
    autoTimer = null;
    if (dirty)
      saveLocal('Auto · ' + studio.id.slice(0, 8) + ' · ' + base.track).catch(() =>
        message('Sauvegarde locale impossible. Exporte ton projet.', true)
      );
  }
  window.addEventListener('pagehide', flush);
  function scheduleSave() {
    clearTimeout(autoTimer);
    const epoch = sequence;
    autoTimer = setTimeout(() => {
      autoTimer = null;
      if (sequence !== epoch || !dirty) return;
      saveLocal('Auto · ' + studio.id.slice(0, 8) + ' · ' + base.track).catch(() =>
        message('Sauvegarde locale impossible. Exporte ton projet.', true)
      );
    }, 650);
  }
  async function loadVersion(id) {
    const saved = await storage(id);
    if (!saved.file && (saved.data.track || 'boss1') !== level().track) await choose(saved.data.track || 'boss1');
    const buffer = saved.file ? await audio.decodeAudioData(await saved.file.arrayBuffer()) : original();
    await prepare(buffer, saved.file, saved.data, id, saved.analysis, saved.automatic);
    previousTrack = level().track;
    await list();
  }
  function capture() {
    return snapshot(studio, locks, base.musicMap);
  }
  function rewind(stack, next) {
    if (!stack.length) return;
    stop();
    next.push(capture());
    const frame = stack.pop();
    studio = restore(studio, frame);
    locks = frame.locks;
    if (frame.map) applyMap(frame.map);
    else {
      delete base.musicMap;
      Object.assign(marks, originalGrid);
    }
    dirty = true;
    focus(active(studio));
  }
  $('undoTop').onclick = $('undo').onclick = () => rewind(history, redo);
  $('redo').onclick = () => rewind(redo, history);
  dialog.addEventListener('keydown', e => {
    if (e.target.matches('input,select,textarea') || e.altKey) return;
    const mod = e.ctrlKey || e.metaKey;
    const target = mod
      ? e.code === 'KeyZ'
        ? e.shiftKey
          ? 'redo'
          : 'undo'
        : e.code === 'KeyY'
          ? 'redo'
          : e.code === 'KeyS'
            ? 'save'
            : null
      : {
          Space: 'playback',
          ArrowLeft: 'earlier',
          ArrowRight: 'later',
          Delete: 'remove',
          KeyA: 'markA',
          KeyB: 'markB',
          KeyL: 'loop',
        }[e.code];
    if (target) {
      e.preventDefault();
      $(target).click();
    }
  });
  function controls() {
    const type = $('kind').value,
      flow = type === 'trace';
    $('durationRow').hidden = type !== 'hold' && !flow;
    $('directionRow').hidden = type !== 'cut' && !flow;
    $('flowEdit').hidden = !flow;
    if (flow) drawCurve();
  }
  function select(n) {
    selected = n;
    for (const k of ['editNote', 'copy', 'remove']) $(k).disabled = !n || guarded(n);
    if (n) {
      $('kind').value = n.kind === 'flow' ? 'trace' : n.kind;
      $('side').value = n.side;
      $('gestureDirection').value = (n.kind === 'flow' ? n.finishDirection : n.direction) || '';
      curve = n.kind === 'flow' ? relative(n) : [];
      cursor = n.time;
    }
    $('until').value = n && isLong(n) ? round(n.end) : round(cursor + 2);
    controls();
  }
  function status() {
    if (!studio) return;
    const warning = issue(combined());
    $('activeLayer').replaceChildren(...studio.layers.map(l => new Option((l.locked ? '▣ ' : '') + l.name, l.id)));
    $('activeLayer').value = studio.active;
    $('redo').disabled = !redo.length;
    $('undoTop').disabled = !history.length;
    if (dirty) scheduleSave();
    $('meta').textContent =
      notes.length +
      ' gestes · ' +
      (marks.bpm ? Number(marks.bpm.toFixed(2)) + ' BPM · ' : '') +
      music.duration.toFixed(1) +
      ' s';
    $('undo').disabled = !history.length;
    $('markA').textContent = 'A ' + a.toFixed(2);
    $('markB').textContent = 'B ' + b.toFixed(2);
    const overlap = locks.some(l => overlaps(l, a, b));
    $('lock').classList.toggle('on', overlap);
    $('lock').textContent = overlap ? 'Déverrouiller A–B' : 'Verrouiller A–B';
    message(
      warning ||
        (selected && guarded(selected)
          ? 'Geste verrouillé.'
          : (dirty ? 'Modifications non enregistrées' : 'Prêt') +
            (locks.length ? ' · ' + locks.length + ' verrou(s)' : '') +
            (comparison.length ? ' · Comparaison en pointillés · ' + comparison.length + ' gestes' : '') +
            (selected ? ' · ' + round(selected.time) + ' s' + (selected.instrument ? ' · ' + selected.instrument : '') + (low(selected) ? ' · Confiance faible' : '') : '')),
      !!warning
    );
    draw();
  }
  let lastPreview = -Infinity;
  $('toggleMonitor').onclick = () => {
    const active = dialog.classList.toggle('monitoring');
    $('trackBoard').hidden = active;
    $('toggleMonitor').textContent = active ? 'Pistes' : 'Tunnel';
    $('toggleMonitor').setAttribute('aria-pressed', active);
    draw();
  };
  function draw() {
    if (!dialog.open || !music) return;
    const w = wave.clientWidth,
      h = wave.clientHeight,
      dpr = Math.min(devicePixelRatio, 2);
    if (wave.width !== Math.round(w * dpr) || wave.height !== Math.round(h * dpr)) {
      wave.width = Math.round(w * dpr);
      wave.height = Math.round(h * dpr);
    }
    margin = w < 550 ? 55 : 82;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.fillStyle = '#071427';
    c.fillRect(0, 0, w, h);
    c.font = '11px system-ui';
    c.textBaseline = 'middle';
    c.letterSpacing = '0px';
    if (!drag) left = clamp(cursor - zoom * 0.33, 0, Math.max(0, music.duration - zoom));
    const X = t => margin + ((t - left) * (w - margin)) / zoom;
    const bar = (x, y, s, r, color) => {
      c.fillStyle = color;
      c.fillRect(x, y, s, r);
    };
    const text = (x, y, str, color) => {
      c.fillStyle = color;
      c.fillText(str, x, y);
    };
    const visible = t => t >= left && t <= left + zoom;
    const diamond = (x, y) => {
      c.save();
      c.translate(x, y);
      c.rotate(0.785);
      bar(-2.6, -2.6, 5.2, 5.2, '#ffce63');
      c.restore();
    };
    c.save();
    c.beginPath();
    c.rect(margin, 0, w - margin, h);
    c.clip();
    for (const row of [0.075, 0.16, 0.36, 0.48, 0.595, 0.675, 0.836]) bar(0, h * row, w, 1, '#223752');
    if ($('loop').checked) bar(X(a), 0, X(b) - X(a), h, '#8266eb22');
    for (const l of locks) {
      bar(X(l.time), 0, X(l.end) - X(l.time), h, '#ffaf2520');
      bar(X(l.time), h - 4, X(l.end) - X(l.time), 4, '#ffb85a');
    }
    for (const [ticks, color, width] of [
      [marks.subdivisions, '#18314c', 1],
      [marks.beats, '#304c66', 1],
      [marks.measures, '#7086a7', 1.5],
    ]) {
      for (const v of ticks) if (visible(v)) bar(X(v), h * 0.075, width, h * 0.93, color);
    }
    const step = zoom <= 4 ? 0.5 : Math.ceil((zoom * 75) / (w - margin));
    for (let t = Math.ceil(left / step) * step; t < left + zoom; t += step) text(X(t) + 3, h * 0.038, t + ' s', '#bed9f1');
    function band(items, top, color, label) {
      for (const item of items) {
        if (item.end < left || item.time > left + zoom) continue;
        const x = X(item.time),
          width = X(item.end) - x;
        bar(x + 1, h * top + 2, width - 2, h * 0.08 - 4, color);
        if (width > 36) text(Math.max(x, margin) + 5, h * (top + 0.04), String(item.kind || label), '#daeafb');
        if (low(item)) diamond(x, h * (top + 0.04));
      }
    }
    band(marks.sections, 0.075, '#293c69', 'Section');
    band(marks.phrases, 0.595, '#493479', 'Phrase');
    for (let i = margin; i < w; i++) {
      const ix = Math.floor((left + ((i - margin) * zoom) / (w - margin)) * 250);
      let max = 0;
      for (let j = 0; j <= (zoom * 250) / (w - margin); j++) max = Math.max(max, peaks[ix + j] || 0);
      const r = max * h * 0.098;
      bar(i, h * 0.26 - r, 1, 2 * r, '#5ddcd6');
    }
    // Put bar numbers directly on the measure lines, leaving enough space at low zoom.
    let previousLabel = -100;
    marks.measures.forEach((t, i) => {
      if (!visible(t) || X(t) - previousLabel < 48) return;
      text(X(t) + 2, h * 0.34, 'M' + (i + 1), '#d2e6ff');
      previousLabel = X(t);
    });
    for (const p of marks.accents)
      if (visible(p.time)) {
        const x = X(p.time),
          y = h * (0.47 - 0.098 * clamp(p.strength ?? 1, 0.2, 1));
        bar(x, y, 2, h * 0.47 - y, p.type === 'kick' ? '#ff966f' : '#fbd57d');
        if (low(p)) diamond(x, y);
      }
    for (const n of marks.notes)
      if (n.time <= left + zoom && n.end >= left) {
        const y = h * (0.586 - 0.095 * clamp(((n.pitch || 60) - 38) / 52, 0, 1));
        bar(X(n.time), y - 2, Math.max(3, X(n.end) - X(n.time) - 1), 4, '#b6a3ff');
        if (low(n)) diamond(X(n.time), y);
      }
    c.font = 'bold 14px system-ui';
    c.textAlign = 'center';
    for (const group of [comparison, notes]) {
      const ghost = group === comparison;
      c.setLineDash(ghost ? [3, 2] : []);
      for (const n of group) {
        if (n.end < left || n.time > left + zoom) continue;
        const x = X(n.time),
          y = h * (n.side < 0 ? 0.755 : 0.915) + (ghost ? -0.043 * h : comparison.length ? 0.026 * h : 0);
        const color = ghost ? '#ffbf77' : sideColor(n.side),
          r = ghost ? 7 : clamp(h * 0.036, 8, 12);
        c.strokeStyle = color;
        c.lineWidth = ghost ? 1.5 : 4;
        if (isLong(n)) {
          c.beginPath();
          c.moveTo(x, y);
          c.lineTo(X(n.end), y);
          c.stroke();
          bar(X(n.end) - 2, y - 6, 4, 12, color);
        }
        c.beginPath();
        c.arc(x, y, r, 0, Math.PI * 2);
        if (ghost) {
          c.stroke();
          continue;
        }
        c.fillStyle = color;
        c.fill();
        if (n === selected) {
          c.strokeStyle = '#fff';
          c.lineWidth = 2.5;
          c.stroke();
        }
        if (n.kind === 'cut') {
          c.save();
          c.translate(x, y);
          c.rotate((directions[n.direction] * Math.PI) / 180);
          c.lineWidth = 2;
          c.strokeStyle = '#061629';
          c.beginPath();
          c.moveTo(-r * 0.57, 0);
          c.lineTo(r * 0.6, 0);
          c.lineTo(r * 0.12, -r * 0.46);
          c.moveTo(r * 0.6, 0);
          c.lineTo(r * 0.12, r * 0.46);
          c.stroke();
          c.restore();
        } else text(x, y, n.kind === 'flow' ? '∿' : n.kind === 'hold' ? 'II' : '•', '#061629');
        if (low(n)) diamond(x + r, y - r);
      }
    }
    for (const m of base?.musicMap?.moments ?? []) {
      if (m.end < left || m.time > left + zoom) continue;
      bar(X(m.time), h * 0.16, Math.max(3, X(m.end) - X(m.time)), 4, colors[m.kind]);
      bar(X(m.time), h * 0.16, 2, h * 0.2, colors[m.kind]);
    }
    c.restore();
    for (const t of [a, b]) bar(X(t) - 1, 0, 2, h, '#9e8bf7');
    bar(X(cursor) - 1, 0, 2, h, 'white');
    bar(0, 0, margin, h, '#10223c');
    const rows = ['TEMPS', 'SECTION', 'AUDIO', 'FRAPPES', 'NOTES', 'PHRASE', 'GAUCHE', 'DROITE'];
    c.font = 'bold ' + (w < 550 ? 9 : 11) + 'px system-ui';
    [0.038, 0.115, 0.26, 0.42, 0.535, 0.635, 0.755, 0.915].forEach((v, i) =>
      text(4, h * v, rows[i], i > 5 ? sideColor(i === 6 ? -1 : 1) : '#b6cee4')
    );
    if (dialog.classList.contains('monitoring') && base && (!playing || performance.now() - lastPreview > 33)) {
      lastPreview = performance.now();
      previewTunnel({ ...base, beats: marks.beats, fx: effects() }, comparisonPreview ? comparison : combined(), cursor);
    }
    tracks.draw(studio, left, zoom, cursor);
    $('scrub').value = cursor;
    if (document.activeElement !== $('at')) $('at').value = round(cursor);
  }
  function snap(t) {
    const key = $('snap').value;
    let best = t,
      d = 0.25;
    for (const v of marks[key] || []) {
      const u = v.time ?? v,
        gap = Math.abs(t - u);
      if (gap < d) {
        best = u;
        d = gap;
      }
    }
    return round(clamp(best, 0, music.duration));
  }
  // A separate PCM click track starts on the music clock, with identical
  // loop bounds. Rendering frames cannot displace a click across a beat.
  function listen() {
    if (clickTrack) {
      clickTrack.stop();
      clickTrack.disconnect();
      clickTrack = null;
    }
    tools.click.stop();
    if (playing && tools.settings.enabled && base.musicMap)
      tools.click.start(
        base.musicMap.grid,
        music.duration,
        tools.settings.volume,
        $('loop').checked ? { start: a, end: b } : null
      );
    if (!playing || !$('clicks').checked) return;
    const hz = 16000,
      buffer = audio.createBuffer(1, Math.ceil(music.duration * hz), hz);
    const pcm = buffer.getChannelData(0);
    for (const n of comparisonPreview ? comparison : combined()) {
      const ix = Math.round(n.time * hz);
      for (let i = 0; i < 520 && ix + i < pcm.length; i++)
        pcm[ix + i] += 0.21 * Math.sin((2 * Math.PI * (n.side < 0 ? 920 : 1330) * i) / hz) * Math.exp(-i / 118);
    }
    clickTrack = audio.createBufferSource();
    clickTrack.buffer = buffer;
    clickTrack.connect(audio.destination);
    setLoop(clickTrack);
    const t = audio.currentTime;
    clickTrack.start(t, position(t - clock.origin));
  }
  function setLoop(source) {
    source.loopStart = a;
    source.loopEnd = b;
    source.loop = $('loop').checked;
  }
  function position(t) {
    return $('loop').checked && t >= b ? a + ((t - a) % (b - a)) : clamp(t, 0, music.duration);
  }
  function stop() {
    if (playing) {
      cursor = position(songTime());
      clock.pause();
    }
    monitors.stop();
    playing = false;
    recording.clear();
    cancelAnimationFrame(frame);
    listen();
    $('playback').textContent = '▷ Écouter';
    $('playback').classList.remove('on');
    draw();
  }
  function animate() {
    if (!playing) return;
    cursor = position(songTime());
    if (cursor >= music.duration) return stop();
    draw();
    frame = requestAnimationFrame(animate);
  }
  $('playback').onclick = guard(async () => {
    if (playing) return stop();
    await audio.resume();
    if (!dialog.open) return;
    if (cursor >= music.duration) cursor = 0;
    if ($('loop').checked && (cursor < a || cursor >= b)) cursor = a;
    clock.play(music, cursor);
    setLoop(clock.source);
    monitors.play(studio.sources, cursor, $('loop').checked ? { start: a, end: b } : null);
    playing = true;
    listen();
    $('playback').textContent = 'Ⅱ Pause';
    $('playback').classList.add('on');
    animate();
  });
  $('clicks').onchange = listen;
  $('loop').onchange = stop;
  function remember() {
    redo = [];
    history.push(capture());
    if (history.length > 40) history.shift();
    dirty = true;
  }
  function change(list, n = null) {
    if (active(studio).locked) return message('Piste verrouillée.', true);
    remember();
    active(studio).notes = notes = list.sort(sort);
    const t = cursor;
    select(n);
    if (playing) cursor = t;
    status();
  }
  function defaultPath(side) {
    return Array.from({ length: 17 }, (_, i) => {
      const u = i / 16;
      return { x: 0.5 + side * (0.3 - 0.17 * u), y: 0.69 - 0.43 * u, u };
    });
  }
  function drawCurve() {
    const dpr = Math.min(2, devicePixelRatio);
    pad.width = Math.round(pad.clientWidth * dpr);
    pad.height = Math.round((pad.width * 9) / 16);
    const g = pad.getContext('2d'),
      w = pad.width,
      h = pad.height;
    const side = Number($('side').value);
    if (!curve.length) curve = defaultPath(side);
    g.fillStyle = '#163453';
    g.fillRect(w * 0.5, 0, 2, h);
    g.fillRect(0, h * 0.69, w, 1);
    for (const f of [0.2, 0.8]) {
      g.beginPath();
      g.arc(f * w, 0.69 * h, h * 0.125, 0, Math.PI * 2);
      g.strokeStyle = '#26547b';
      g.lineWidth = 2;
      g.stroke();
    }
    g.beginPath();
    for (const p of curve) g.lineTo(p.x * w, p.y * h);
    g.strokeStyle = sideColor(side);
    g.lineWidth = 3.5 * dpr;
    g.stroke();
    for (let i = 0; i < curve.length; i++) {
      const p = curve[i];
      g.beginPath();
      g.arc(p.x * w, p.y * h, dpr * (i === 0 ? 8 : moving ? 4 : 2), 0, Math.PI * 2);
      g.fillStyle = i === 0 ? 'white' : i === curve.length - 1 ? '#ffce63' : '#4479bb';
      g.fill();
    }
  }
  function point(e) {
    const r = pad.getBoundingClientRect();
    return { x: clamp((e.clientX - r.left) / r.width, 0.025, 0.975), y: clamp((e.clientY - r.top) / r.height, 0.04, 0.96) };
  }
  pad.onpointerdown = e => {
    if (gesture) return;
    const p = point(e);
    if (moving) {
      const distance = v => Math.hypot(v.x - p.x, (v.y - p.y) * 0.5625);
      gesture = { node: curve.reduce((a, b) => (distance(a) < distance(b) ? a : b)), id: e.pointerId };
    } else {
      gesture = { old: curve, id: e.pointerId };
      curve = [{ ...p, u: 0 }];
    }
    pad.setPointerCapture(e.pointerId);
    drawCurve();
  };
  pad.onpointermove = e => {
    if (gesture?.id !== e.pointerId) return;
    const p = point(e);
    if (gesture.node) Object.assign(gesture.node, p);
    else {
      const end = curve.at(-1),
        dist = Math.hypot(p.x - end.x, (p.y - end.y) * 0.5625);
      if (dist < 0.018) return;
      curve.push({ ...p, u: end.u + dist });
    }
    drawCurve();
  };
  pad.onlostpointercapture = e => {
    if (gesture?.id !== e.pointerId) return;
    if (!gesture.node) {
      if (curve.length < 2) curve = gesture.old;
      else {
        const total = curve.at(-1).u;
        for (const p of curve) p.u /= total;
      }
    }
    gesture = null;
    drawCurve();
    message(selected ? 'Touche Modifier pour appliquer le tracé.' : 'Touche Ajouter pour créer le Flow.');
  };
  $('flowMode').onclick = () => {
    moving = !moving;
    $('flowMode').textContent = moving ? 'Redessiner' : 'Déplacer les points';
    drawCurve();
  };
  $('flowReset').onclick = () => {
    curve = [];
    drawCurve();
  };
  $('kind').onchange = () => {
    if (Number($('until').value) <= cursor) $('until').value = round(cursor + 2);
    $('gestureDirection').value = '';
    controls();
  };
  $('side').onchange = () => {
    curve = curve.map(p => ({ ...p, x: 1 - p.x }));
    controls();
  };
  function put(t, side, replace, endInput, path = curve) {
    const kind = $('kind').value === 'trace' ? 'flow' : $('kind').value,
      time = snap(t);
    const end = ['flow', 'hold'].includes(kind) ? round(endInput ?? Number($('until').value)) : time;
    if (!Number.isFinite(end) || time < 0 || end > music.duration || end < time)
      return message('Vérifie le début et la fin du geste.', true);
    const n = { ...replace, kind, time, end, side, source: 'manual', confidence: 1 };
    delete n.path;
    delete n.direction;
    delete n.finishDirection;
    if (kind === 'cut') n.direction = $('gestureDirection').value || (side === -1 ? 'up-left' : 'up-right');
    if (kind === 'flow') {
      n.path = timedPath(path.length > 1 ? path : defaultPath(side), time, end);
      if ($('gestureDirection').value) n.finishDirection = $('gestureDirection').value;
    }
    if (guarded(n) || (replace && guarded(replace))) return message('Passage verrouillé.', true);
    const warning = issue([n]);
    if (warning) return message(warning, true);
    change([...notes.filter(item => item !== replace), n], n);
  }
  $('add').onclick = () => put(Number($('at').value), Number($('side').value));
  $('editNote').onclick = () => put(Number($('at').value), Number($('side').value), selected);
  $('remove').onclick = () => selected && !guarded(selected) && change(notes.filter(n => n !== selected));
  $('copy').onclick = () => {
    const n = clone(selected),
      time = snap(n.end + 0.5);
    retime(n, time, round(time + n.end - n.time));
    delete n.id;
    if (n.end > music.duration || guarded(n)) return message('Pas de place après le geste.', true);
    change([...notes, n], n);
  };
  for (const side of [-1, 1]) {
    const button = $(side === -1 ? 'leftPad' : 'rightPad');
    button.onpointerdown = e => {
      e.preventDefault();
      if (!playing) return put(cursor, side);
      const time = position(heard(e.timeStamp));
      if (!['hold', 'trace'].includes($('kind').value)) return put(time, side);
      recording.set(e.pointerId, {
        time,
        side,
        path: curve.map(p => ({ ...p, x: Number($('side').value) === side ? p.x : 1 - p.x })),
      });
      button.setPointerCapture(e.pointerId);
    };
    button.onpointerup = e => {
      const n = recording.get(e.pointerId);
      if (!n) return;
      recording.delete(e.pointerId);
      put(n.time, n.side, null, snap(position(heard(e.timeStamp))), n.path);
    };
    button.onpointercancel = e => recording.delete(e.pointerId);
  }
  function seek(t) {
    cursor = clamp(t, 0, music.duration);
    draw();
  }
  $('at').onchange = () => {
    const t = Number($('at').value);
    stop();
    if (!selected) $('until').value = round(t + 2);
    seek(t);
  };
  $('scrub').oninput = e => {
    const t = Number(e.target.value);
    stop();
    cursor = t;
    select(null);
    seek(t);
  };
  $('zoomIn').onclick = () => {
    zoom = Math.max(0.5, zoom / 2);
    draw();
  };
  $('zoomOut').onclick = () => {
    zoom = Math.min(music.duration, zoom * 2);
    draw();
  };
  for (const delta of [-0.01, 0.01])
    $(delta < 0 ? 'earlier' : 'later').onclick = () => {
      stop();
      if (!selected) return seek(round(cursor + delta));
      const time = round(selected.time + delta),
        end = round(selected.end + delta);
      if (time < 0 || end > music.duration || guarded(selected) || guarded({ time, end }))
        return message('Déplacement impossible.', true);
      remember();
      retime(selected, time, end);
      notes.sort(sort);
      select(selected);
      status();
    };
  wave.onpointerdown = e => {
    if (drag) return;
    stop();
    const rect = wave.getBoundingClientRect(),
      y = (e.clientY - rect.top) / rect.height;
    const sx = (rect.width - margin) / zoom,
      t = left + (e.clientX - rect.left - margin) / sx;
    let hit,
      tail = false,
      min = 16;
    if (y > 0.675) {
      for (const n of notes) {
        if (n.side !== (y < 0.836 ? -1 : 1)) continue;
        for (const edge of ['time', 'end']) {
          const d = Math.abs(n[edge] - t) * sx;
          if (d < min) {
            hit = n;
            tail = edge === 'end';
            min = d;
          }
        }
      }
    }
    drag = { x: e.clientX, origin: hit ? (tail ? hit.end : hit.time) : t, hit, tail, span: hit ? hit.end - hit.time : 0 };
    wave.setPointerCapture(e.pointerId);
    cursor = snap(t);
    select(hit);
    status();
  };
  wave.onpointermove = e => {
    if (!drag || Math.abs(e.clientX - drag.x) < 4) return;
    let t = snap(drag.origin + ((e.clientX - drag.x) * zoom) / (wave.clientWidth - margin));
    const n = drag.hit;
    if (n) {
      if (guarded(n)) return;
      if (!drag.tail) t = Math.min(t, music.duration - drag.span);
      const time = drag.tail ? n.time : t,
        end = drag.tail ? t : round(t + drag.span);
      if (end < time + (n.kind === 'flow' ? 0.449 : n.kind === 'hold' ? 0.249 : 0) || guarded({ time, end })) return;
      if (!drag.moved) remember();
      drag.moved = true;
      retime(n, time, end);
      $('until').value = end;
      t = time;
    }
    seek(t);
  };
  wave.onlostpointercapture = () => {
    drag = null;
    notes.sort(sort);
    status();
  };
  function range(start, end, loop = true) {
    if (!(end > start + 0.02)) return message('Choisis un passage où A précède B.', true);
    stop();
    a = start;
    b = end;
    $('loop').checked = loop;
    if (loop) cursor = a;
    select(null);
    status();
  }
  $('markA').onclick = () => range(cursor, b, $('loop').checked);
  $('markB').onclick = () => range(a, cursor, $('loop').checked);
  $('allRange').onclick = () => range(0, music.duration, false);
  $('measure').onclick = () => {
    const i = marks.measures.findLastIndex(t => t <= cursor + 0.001);
    if (i < 0) {
      if (marks.measures.length) return range(marks.measures[0], marks.measures[1] ?? music.duration);
      return message('Pas de mesure ici. Charge une analyse.', true);
    }
    range(marks.measures[i], marks.measures[i + 1] ?? music.duration);
  };
  for (const [id, key] of [
    ['phrase', 'phrases'],
    ['sectionRange', 'sections'],
  ])
    $(id).onclick = () => {
      const item = marks[key].find(m => cursor < m.end - 0.001);
      if (!item) return message('Pas de ' + (id === 'phrase' ? 'phrase' : 'section') + ' ici.', true);
      range(item.time, Math.min(music.duration, item.end));
    };
  $('lock').onclick = () => {
    stop();
    remember();
    if (locks.some(l => overlaps(l, a, b))) {
      locks = locks.flatMap(l =>
        !overlaps(l, a, b)
          ? [l]
          : [
              { time: l.time, end: a },
              { time: b, end: l.end },
            ].filter(v => v.time < v.end)
      );
    } else locks.push({ time: a, end: b });
    select(selected);
    status();
  };
  const kept = () => notes.filter(n => !inRange(n, a, b) || guarded(n));
  $('clear').onclick = () => {
    stop();
    change(kept());
  };
  // An imported analysis already contains the time grid. Use it directly;
  // no decoding or melody detection is needed to revoice a local track.
  function suggestions() {
    const list = [],
      last = new Map();
    let hand = -1;
    const pool = [...marks.accents, ...marks.notes.filter(v => v.sustained)].sort(sort);
    for (const p of pool) {
      const time = p.time,
        tempo =
          (base.musicMap && base.musicMap.grid.method !== 'estimate'
            ? marks.bpm
            : marks.tempo?.findLast(m => m.time <= time)?.bpm) ||
          marks.bpm ||
          120;
      if (time < 1 || time > music.duration - 0.4 || low(p)) continue;
      const space = (60 / tempo) * { accessible: 0.9, normal: 0.48, expert: 0.28, rift: 0.24 }[difficulty()];
      if (list.length && time - list.at(-1).time < space) continue;
      const side = [hand, -hand].find(k => {
        const n = last.get(k);
        return !n || time >= n.end + interval(n, difficulty(), tempo);
      });
      if (!side) continue;
      const kind = p.sustained && p.end - time > 0.3 ? 'hold' : p.strength > 0.78 ? 'cut' : 'tap';
      const n = normalizeNote({
        time,
        end: kind === 'hold' ? Math.min(p.end, music.duration) : time,
        kind,
        side,
        source: p.type || 'transcription',
        sourceId: p.id,
        confidence: p.confidence ?? 0.5,
      });
      list.push(n);
      last.set(side, n);
      hand = -side;
    }
    return list;
  }
  function parse(obj, expected) {
    if (
      ![1, 2].includes(obj.version) ||
      !Array.isArray(obj.notes) ||
      obj.notes.some(n => !n || !['tap', 'cut', 'hold', 'flow', 'slice'].includes(n.kind))
    )
      throw Error('Partition RIFT attendue.');
    if (obj.version === 1) {
      const warning = validateNotes(obj.notes.slice().sort(sort), music.duration);
      if (warning) throw Error(warning);
    }
    if (obj.version === 2) verify(obj.audio, expected);
    const list = obj.notes.map(normalizeNote).sort(sort);
    const warning = validateNotes(list, music.duration, obj.difficulty, obj.bpm || marks.bpm || 130, !obj.musicMap);
    if (warning) throw Error(warning);
    if (obj.fx && !obj.fx.every(e => Number.isFinite(e.time) && typeof e.type === 'string')) throw Error('Effet invalide.');
    if (
      obj.locks &&
      !obj.locks.every(
        l =>
          Number.isFinite(l.time) &&
          Number.isFinite(l.end) &&
          l.end > l.time &&
          l.time >= 0 &&
          l.end <= music.duration + 0.001
      )
    )
      throw Error('Passage verrouillé invalide.');
    return list;
  }
  function peaksOf(buffer) {
    const channel = buffer.getChannelData(0),
      out = new Float32Array(Math.ceil(buffer.duration * 250));
    for (let i = 0; i < channel.length; i += 3) {
      const k = Math.floor((i * 250) / buffer.sampleRate);
      out[k] = Math.max(out[k], Math.abs(channel[i]));
    }
    return out;
  }
  function applyMap(map) {
    base.musicMap = map;
    if (map.grid.method !== 'estimate') Object.assign(marks, beatGrid(map.grid, music.duration));
    else Object.assign(marks, originalGrid);
  }
  function rememberGrid() {
    const { bpm, beats, subdivisions, measures } = marks;
    originalGrid = { bpm, beats, subdivisions, measures };
    gridOwner = marks;
    if (base.musicMap) applyMap(base.musicMap);
  }
  function mapForProject() {
    return base.musicMap ?? loadMap({ ...base, bpm: marks.bpm || base.bpm, beats: marks.beats });
  }
  $('editMap').onclick = () => {
    stop();
    tools.open(data(), music, mapForProject(), cursor, (map, ok, at) => {
      remember();
      applyMap(map);
      cursor = at;
      dirty = true;
      status();
      if (!ok) message('Stockage local plein. Exporte le JSON.', true);
    });
  };
  $('liveStudio').onclick = () => {
    stop();
    const initial = mapForProject();
    let placed = false;
    dialog.close();
    openRecorder({
      chart: { ...data(), musicMap: initial },
      cursor: $('loop').checked ? a : cursor,
      music,
      start: a,
      end: b,
      archive: result => {
        archive(studio, result);
        dirty = true;
        scheduleSave();
      },
      replace: (result, mode, id) => {
        const raw = archive(studio, result);
        const dest = studio.layers.find(l => l.id === id) ?? active(studio);
        const previous = studio.active;
        remember();
        try {
          studio.active = dest.id;
          place(studio, raw, mode, barriers(locks, result.musicMap?.moments), a, b);
          notes = active(studio).notes;
          if (mode === 'variant') {
            for (const item of studio.layers) item.solo = false;
            active(studio).enabled = true;
            active(studio).solo = true;
          }
          placed = true;
          select(null);
          dirty = true;
        } catch (e) {
          studio.active = previous;
          history.pop();
          throw e;
        }
      },
      back: map => {
        dialog.showModal();
        if (JSON.stringify(map) !== JSON.stringify(initial)) {
          applyMap(map);
          dirty = true;
        }
        tracks.clear();
        comparisonPreview = false;
        status();
        if (placed) {
          message('Prise intégrée · Corriger pour rapprocher les gestes des sources.');
          $('fixPanel').classList.add('suggested');
        }
      },
    });
  };
  function setChart(chart, id) {
    sequence++;
    clearTimeout(autoTimer);
    autoTimer = null;
    base = { version: 2, track: file ? 'local' : level().track, audio: id, fx: [], ...chart };
    base.audio = id;
    if (chart.studio?.masterFx) base.fx = chart.studio.masterFx;
    if (!base.bpm) base.bpm = marks.bpm || 120;
    if (chart.musicMap) base.musicMap = musicMap(base);
    if (originalGrid.beats && marks.beats !== originalGrid.beats && marks === gridOwner) Object.assign(marks, originalGrid);
    rememberGrid();
    notes = (chart.notes || []).map(normalizeNote).sort(sort);
    studio = chart.studio ? verifyStudio(clone(chart.studio), music.duration, validateNotes) : createStudio(chart, notes);
    studio.masterFx = base.fx;
    delete base.studio;
    delete base.soloNotes;
    delete base.take;
    notes = active(studio).notes;
    redo = [];
    tracks.clear();
    comparisonPreview = false;
    locks = clone(chart.locks || []);
    history = [];
    dirty = false;
    comparison = [];
    $('compare').value = '';
    $('compare').querySelector('[value="manual"]').disabled = !!file || level().track !== 'boss1';
    $('name').value = chart.name || (file ? file.name.replace(/\.[^.]+$/, '') : level().name);
    $('studioLevel').value = difficulties.includes(chart.difficulty) ? chart.difficulty : 'normal';
    $('scrub').max = $('until').max = $('at').max = music.duration;
    $('loop').checked = false;
    cursor = a = 0;
    b = music.duration;
    zoom = Math.min(innerWidth < 520 ? 4 : 8, b);
    $('kind').value = 'tap';
    $('side').value = '-1';
    $('gestureDirection').value = '';
    curve = [];
    select(null);
    status();
  }
  async function prepare(buffer, source, chart, key, offline, storedAuto) {
    stop();
    const id = source ? await identity(source, buffer) : level().audio;
    if (chart.version === 2) verify(chart.audio, id);
    if (chart.studio) verifyStudio(chart.studio, buffer.duration, validateNotes);
    const newPeaks = buffer === music ? peaks : peaksOf(buffer);
    music = buffer;
    file = source;
    project = key;
    peaks = newPeaks;
    marks = cleanAnalysis(offline || { beats: chart.detectedBeats ?? chart.beats, bpm: chart.bpm });
    setChart(chart, id);
    automatic = storedAuto || (file ? suggestions() : level().notes.map(normalizeNote));
    if (file) return;
    try {
      const owner = studio;
      if (['attraction2','finalbattle'].includes(base.track) && !chart.studio && !owner.sources.length) {
        const response = await fetch('tracks/'+base.track+'/instruments.json');
        if (response.ok) {
          const report = await response.json();
          if (studio !== owner || project !== key || file) return;
          if (!owner.sources.length) owner.sources = mergeAnalysis([], report, id.sha256);
        }
      }
      const m = await analysis();
      if (project !== key || file) return;
      if (m.audio) verify(m.audio, id);
      marks = cleanAnalysis(m);
      rememberGrid();
      if (chart.difficulty && chart.difficulty !== level().difficulty) {
        const auto = await generated(chart.difficulty);
        if (project !== key || file) return;
        automatic = auto.notes.map(normalizeNote);
      }
      status();
    } catch (e) {
      message('Analyse indisponible · ' + e.message, true);
    }
  }
  function effects() {
    return [...(base.fx ?? []), ...audible(studio).flatMap(l => l.fx || [])].sort(sort);
  }
  function data() {
    return annotated(
      {
        ...base,
        version: 2,
        name: $('name').value.trim() || 'Sans titre',
        studio,
        fx: effects(),
        detectedBeats: base.detectedBeats ?? originalGrid.beats,
        notes: combined().map(note => {
          const item = { source: 'manual', confidence: 1, ...note };
          if (item.kind !== 'flow') delete item.path;
          return item;
        }),
        locks,
        difficulty: difficulty(),
        beats: marks.beats,
      },
      base.musicMap
    );
  }
  $('name').oninput = () => {
    dirty = true;
    scheduleSave();
  };
  const proceed = () => {
    if (!dirty) return true;
    if (!confirm('Quitter ce niveau et conserver la copie locale ?')) return false;
    flush();
    return true;
  };
  async function list() {
    const sel = $('projects');
    sel.replaceChildren(new Option(level().name + ' · original', ''));
    if (project === 'new') sel.add(new Option('Nouvel audio', 'new'));
    for (const id of await storage()) sel.add(new Option(id, id));
    sel.value = project;
  }
  $('projects').onchange = guard(async () => {
    const id = $('projects').value;
    $('projects').value = project;
    if (id === project || !proceed()) return;
    if (!id) await prepare(original(), null, level(), '');
    else await loadVersion(id);
    await list();
  });
  $('studioLevel').onchange = guard(async () => {
    const diff = difficulty();
    if (
      project ||
      base.musicMap ||
      file ||
      studio.layers.length > 1 ||
      studio.takes.length ||
      (studio.sources.length && !['attraction2','finalbattle'].includes(base.track)) ||
      dirty
    ) {
      if (file) automatic = suggestions();
      dirty = true;
      status();
      return;
    }
    $('studioLevel').value = base.difficulty;
    if (!proceed()) return;
    stop();
    const chart = await generated(diff);
    if (file) return;
    const instruments = studio.sources;
    setChart(chart, base.audio);
    studio.sources = instruments;
    automatic = chart.notes.map(normalizeNote);
    project = '';
    await list();
  });
  $('compare').onchange = guard(async () => {
    const type = $('compare').value;
    if (type === 'review') {
      comparisonPreview = !!comparison.length;
      status();
      return;
    }
    comparisonPreview = false;
    comparison = [];
    if (type === 'generated') comparison = automatic;
    if (type === 'manual') {
      const obj = await reference();
      if ($('compare').value !== type || file) return;
      comparison = obj.notes.map(normalizeNote);
    }
    status();
    if (type && !comparison.length) message('Charge une partition générée ou une analyse.', true);
  });
  $('save').onclick = guard(async () => {
    const id = data().name;
    if (id === 'new') throw Error('Choisis un autre titre.');
    if (id !== project && (await storage()).includes(id) && !confirm('Remplacer le niveau enregistré ?')) return;
    await storage(id, { file, data: data(), analysis: file ? marks : undefined, automatic: file ? automatic : undefined });
    project = id;
    dirty = false;
    await list();
    message('Niveau enregistré sur cet appareil.');
  });
  $('audioFile').onclick = () => $('audioInput').click();
  $('audioInput').onchange = guard(async e => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f || !proceed()) return;
    stop();
    message('Décodage audio…');
    const buffer = await audio.decodeAudioData(await f.arrayBuffer());
    await prepare(buffer, f, { notes: [] }, 'new');
    dirty = true;
    await list();
    message('Audio prêt. Importe une analyse, une partition ou enregistre tes gestes.');
  });
  $('export').onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data(), null, 2)], { type: 'application/json' }));
    a.download = data().name + '.rift.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  };
  $('import').onclick = () => $('jsonInput').click();
  $('jsonInput').onchange = guard(async e => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    const obj = JSON.parse(await f.text());
    if (obj.musicMap && !obj.notes) {
      verify(obj.audio, base.audio);
      remember();
      applyMap(musicMap(base, obj.musicMap));
      status();
      return;
    }
    const list = parse(obj, base.audio);
    if (obj.studio) verifyStudio(obj.studio, music.duration, validateNotes);
    if (
      dirty &&
      studio.layers.length &&
      !confirm('Remplacer les gestes et les verrous non enregistrés par cette partition ?')
    )
      return;
    stop();
    const auto = file
      ? list
      : (await generated(difficulties.includes(obj.difficulty) ? obj.difficulty : difficulty())).notes.map(normalizeNote);
    flush();
    setChart({ ...obj, notes: list }, base.audio);
    if (!obj.musicMap && obj.beats?.length && obj.beats.every(Number.isFinite))
      marks.beats = obj.beats.slice().sort((a, b) => a - b);
    automatic = clone(auto);
    dirty = true;
    status();
    message(
      obj.version === 1 ? 'Partition v1 convertie · Audio non vérifiable.' : 'Partition importée · Empreinte audio vérifiée.'
    );
  });
  $('analysisFile').onclick = () => $('analysisInput').click();
  $('analysisInput').onchange = guard(async e => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    const obj = JSON.parse(await f.text());
    if (!Array.isArray(obj.beats) || !Array.isArray(obj.accents)) throw Error('Fichier d’analyse attendu.');
    if (obj.audio) verify(obj.audio, base.audio);
    const next = cleanAnalysis(obj);
    if (next.beats.at(-1) > music.duration + 0.1) throw Error('Analyse plus longue que le morceau.');
    marks = next;
    rememberGrid();
    if (file) automatic = suggestions();
    dirty = true;
    status();
    message('Analyse importée · ' + marks.notes.length + ' notes · ' + marks.accents.length + ' accents.');
  });
  function test(whole, list = comparisonPreview ? comparison : combined(), final) {
    stop();
    const from = whole ? 0 : $('loop').checked ? a : cursor;
    const to = whole ? music.duration : $('loop').checked ? b : Math.min(music.duration, from + 12);
    const group = list.filter(n => n.time >= from - 0.002 && n.time < to);
    const warning = api.check(group, final?.difficulty);
    if (warning || !group.length) return message(warning || 'Aucun geste dans ce passage.', true);
    dialog.close();
    launch({
      ...data(),
      ...final,
      sample: false,
      music,
      notes: clone(group),
      start: from,
      end: Math.max(to, group.at(-1).time + 0.35, ...group.map(n => n.end + 0.1)),
    });
  }
  $('whole').onclick = () => test(true);
  $('test').onclick = () => test(false);
  $('back').onclick = () => dialog.close();
  dialog.onclose = () => {
    stop();
    flush();
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && dialog.open) stop();
  });
  window.addEventListener('resize', () => {
    draw();
    if (!$('flowEdit').hidden) drawCurve();
  });
  $('studioLevel').replaceChildren(
    ...difficulties.map((key, i) => new Option(['Accessible', 'Normal', 'Expert', 'RIFT'][i], key))
  );
  const open = guard(async () => {
    dialog.showModal();
    if (!music || previousTrack !== level().track || (!project && !dirty && (level().variant || level().difficulty) !== previousLevel))
      await prepare(original(), null, level(), '');
    previousLevel = level().variant || level().difficulty;
    previousTrack = level().track;
    draw();
    list().catch(() => message('Sauvegarde locale indisponible.', true));
  });
  open.canSwitch = proceed;
  return open;
}
