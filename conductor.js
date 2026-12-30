import { musicMap, ms, tapFit, kinds, colors, metronome, annotated, addMoment, storeMap } from './music-map.js';
const $ = id => document.getElementById(id);
const fmt = t => Math.floor(t / 60) + ':' + (t % 60).toFixed(2).padStart(5, '0');
const clamp = (t, max) => Math.min(max, Math.max(0, t));
const peakCache = new WeakMap();
export function timeline(canvas, buffer, map) {
  const duration = buffer.duration;
  let peaks = peakCache.get(buffer);
  if (!peaks) {
    peaks = new Float32Array(Math.ceil(duration * 140));
    const data = buffer.getChannelData(0),
      scale = 140 / buffer.sampleRate;
    for (let i = 0; i < data.length; i += 5) {
      const k = Math.floor(i * scale);
      peaks[k] = Math.max(peaks[k], Math.abs(data[i]));
    }
    peakCache.set(buffer, peaks);
  }
  const span = Math.min(9, duration);
  let left = 0;
  const c = canvas.getContext('2d');
  function draw(t, strokes = []) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight,
      d = Math.min(devicePixelRatio, 2);
    if (!w || !h) return;
    if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) {
      canvas.width = Math.round(w * d);
      canvas.height = Math.round(h * d);
    }
    c.setTransform(d, 0, 0, d, 0, 0);
    c.fillStyle = '#061328';
    c.fillRect(0, 0, w, h);
    left = clamp(t - span * 0.35, duration - span);
    const x = s => ((s - left) * w) / span;
    const { bpm, anchor, meter } = map.grid;
    const period = 60 / bpm;
    c.font = '11px monospace';
    for (let i = Math.ceil((left - anchor) / period); ; i++) {
      const s = anchor + i * period;
      if (s > left + span) break;
      c.fillStyle = i % meter ? '#233657' : '#6275ab';
      c.fillRect(x(s), 0, 1, h);
    }
    for (let i = Math.floor(left * 140); i < Math.ceil((left + span) * 140); i++) {
      const amp = (peaks[i] || 0) * (h - 23) * 0.46;
      c.fillStyle = i / 140 < t ? '#54eff0' : '#8387db';
      c.fillRect(x(i / 140), h * 0.55 - amp, 1 + w / (140 * span), 1 + amp * 2);
    }
    for (let s = Math.ceil(left); s <= left + span; s++) {
      if (w < 470 && s % 2) continue;
      c.fillStyle = '#c0d8f8';
      c.fillText(s + 's', x(s) + 3, 11);
    }
    for (const s of strokes) {
      const first = s.points[0].time;
      if (first >= left && first <= left + span) {
        c.fillStyle = s.side < 0 ? '#62ffff' : '#e19aff';
        c.fillRect(x(first), h - 7, Math.max(3, x(s.points.at(-1).time) - x(first)), 6);
      }
    }
    for (const m of map.moments) {
      if (m.end < left || m.time > left + span) continue;
      c.fillStyle = colors[m.kind];
      c.fillRect(x(m.time), 14, 2, h - 15);
      c.fillRect(x(m.time), 14, Math.max(6, x(m.end) - x(m.time)), 4);
    }
    c.fillStyle = '#fff';
    c.fillRect(x(t) - 1, 0, 2, h);
  }
  return {
    draw,
    at: e => clamp(left + (span * (e.clientX - canvas.getBoundingClientRect().left)) / canvas.clientWidth, duration),
  };
}

export function markerPads(root, keys, time, insert) {
  root.replaceChildren();
  for (const kind of keys) {
    const b = document.createElement('button');
    b.textContent = kinds[kind];
    b.dataset.kind = kind;
    b.style.setProperty('--tone', colors[kind]);
    let start;
    b.onpointerdown = e => {
      if (e.button !== 0) return;
      b.setPointerCapture(e.pointerId);
      start = time(e);
      b.classList.add('pressed');
    };
    b.onpointerup = e => {
      if (start != null) insert(kind, start, time(e));
      start = null;
      b.classList.remove('pressed');
    };
    b.onlostpointercapture = () => {
      start = null;
      b.classList.remove('pressed');
    };
    b.onclick = e => {
      if (e.detail === 0) insert(kind, time(e), time(e));
    };
    b.oncontextmenu = e => e.preventDefault();
    root.append(b);
  }
}
export function conductor({ audio, clock, songTime, heard }) {
  const modal = $('conductor'),
    click = metronome(audio, clock);
  const settings = { enabled: localStorage.riftClick === 'yes', volume: Number(localStorage.riftClickVolume ?? 42) };
  for (let i = 2; i <= 12; i++) $('mapMeter').add(new Option(i, i));
  for (const [k, name] of Object.entries(kinds)) $('markerType').add(new Option(name, k));
  let playing = false,
    frame,
    position = 0,
    loop = null,
    base,
    buffer,
    map,
    wave,
    apply,
    taps = [],
    chosen;
  const duration = () => buffer.duration;
  const wrap = t =>
    loop && t >= loop.end ? loop.start + ((t - loop.start) % (loop.end - loop.start)) : clamp(t, duration());
  const time = e => (playing ? wrap(heard(e.timeStamp)) : position);
  function sync() {
    click.stop();
    if (playing && settings.enabled) click.start(map.grid, duration(), settings.volume, loop);
  }
  function draw() {
    $('mapTime').textContent = fmt(position);
    $('mapSeek').value = position;
    wave.draw(position, base.take?.strokes);
  }
  function stop() {
    if (playing) {
      position = wrap(songTime());
      clock.pause();
    }
    playing = false;
    cancelAnimationFrame(frame);
    click.stop();
    $('mapPlay').textContent = '▶ Écouter';
  }
  function tick() {
    position = wrap(songTime());
    draw();
    if (position >= duration()) return stop();
    frame = requestAnimationFrame(tick);
  }
  function start() {
    cancelAnimationFrame(frame);
    if (position >= duration()) position = 0;
    clock.play(buffer, position);
    if (loop) {
      clock.source.loopStart = loop.start;
      clock.source.loopEnd = loop.end;
      clock.source.loop = true;
    }
    playing = true;
    sync();
    $('mapPlay').textContent = 'Ⅱ Pause';
    tick();
  }
  function seek(t) {
    taps = [];
    position = clamp(t, duration());
    loop = null;
    $('mapLoop').setAttribute('aria-pressed', 'false');
    if (playing) start();
    else draw();
  }
  $('mapPlay').onclick = async () => {
    taps = [];
    if (playing) return stop();
    await audio.resume();
    if (modal.open) start();
  };
  $('mapSeek').oninput = e => seek(+e.target.value);
  $('mapWave').onpointerdown = e => seek(wave.at(e));
  $('mapBack').onclick = () => seek(position - 5);
  $('mapNext').onclick = () => seek(position + 5);
  $('mapLoop').onclick = () => {
    if (loop) return seek(position);
    const bar = (60 * map.grid.meter) / map.grid.bpm;
    const a = map.grid.anchor + Math.floor((position - map.grid.anchor) / bar) * bar;
    const left = clamp(a, Math.max(0, duration() - 0.25));
    loop = { start: left, end: Math.min(duration(), left + 4 * bar) };
    position = left;
    $('mapLoop').setAttribute('aria-pressed', 'true');
    if (playing) start();
    else draw();
  };
  function summary() {
    $('mapSummary').textContent = Number(map.grid.bpm.toFixed(2)) + ' BPM · ' + map.moments.length + ' repère(s)';
    $('momentsTab').textContent = '02　Moments · ' + map.moments.length;
    draw();
  }
  function fields() {
    $('mapBpm').value = Number(map.grid.bpm.toFixed(2));
    $('mapMeter').value = map.grid.meter;
    $('mapAnchor').value = ms(map.grid.anchor);
    $('mapClick').checked = settings.enabled;
    $('mapVolume').value = settings.volume;
    $('tapAdvice').textContent =
      map.grid.method === 'estimate'
        ? 'Estimation. Lance l’écoute et tape au moins 4 temps réguliers en commençant sur un premier temps.'
        : 'Grille manuelle · Le premier temps de chaque mesure est accentué.';
    summary();
  }
  function change(values) {
    taps = [];
    map.grid = musicMap(base, { grid: { ...map.grid, ...values, method: 'manual' } }).grid;
    if (loop) seek(position);
    fields();
    sync();
  }
  $('mapBpm').onchange = e => change({ bpm: +e.target.value });
  $('mapMeter').onchange = e => change({ meter: +e.target.value });
  $('mapAnchor').onchange = e => change({ anchor: +e.target.value });
  $('mapHalf').onclick = () => change({ bpm: map.grid.bpm / 2 });
  $('mapDouble').onclick = () => change({ bpm: map.grid.bpm * 2 });
  $('mapEarly').onclick = () => change({ anchor: ms(map.grid.anchor - 0.01) });
  $('mapLate').onclick = () => change({ anchor: ms(map.grid.anchor + 0.01) });
  $('mapPin').onpointerdown = e => change({ anchor: ms(time(e)) });
  $('mapPin').onclick = e => {
    if (e.detail === 0) change({ anchor: ms(position) });
  };
  $('mapReset').onclick = () => {
    taps = [];
    map.grid = musicMap(base, {}).grid;
    seek(position);
    fields();
    sync();
  };
  $('mapClick').onchange = e => {
    settings.enabled = e.target.checked;
    localStorage.riftClick = settings.enabled ? 'yes' : 'no';
    sync();
  };
  $('mapVolume').oninput = e => {
    settings.volume = +e.target.value;
    localStorage.riftClickVolume = settings.volume;
    click.volume(settings.volume);
  };
  $('tapTempo').onpointerdown = async e => {
    if (!playing) {
      await audio.resume();
      if (!modal.open) return;
      start();
    }
    if (loop) seek(position);
    const t = time(e);
    if (t - taps.at(-1) > 2.1 || t < taps.at(-1)) taps = [];
    if (taps.length >= 32) taps.splice(0, map.grid.meter);
    if (t - taps.at(-1) < 0.15) return;
    taps.push(t);
    const fit = tapFit(taps, map.grid);
    if (fit) {
      map.grid = fit;
      fields();
      sync();
    }
    $('tapAdvice').textContent =
      taps.length + ' frappes · ' + (fit ? fit.bpm + ' BPM · continue pour affiner' : 'continue en rythme…');
  };
  function tab(moments) {
    $('momentsPane').hidden = !moments;
    $('tempoPane').hidden = moments;
    $('tempoTab').setAttribute('aria-pressed', !moments);
    $('momentsTab').setAttribute('aria-pressed', moments);
  }
  $('tempoTab').onclick = () => tab(false);
  $('momentsTab').onclick = () => tab(true);
  function select(m) {
    chosen = m;
    $('markerForm').hidden = !m;
    if (m) {
      $('markerType').value = m.kind;
      $('markerStart').value = m.time;
      $('markerEnd').value = m.end;
      $('markerText').value = m.label;
      $('markerPower').value = m.importance;
    }
    $('mapList').replaceChildren(
      ...map.moments.map(item => {
        const b = document.createElement('button');
        b.textContent =
          fmt(item.time) + (item.end > item.time ? ' – ' + fmt(item.end) : '') + '　' + kinds[item.kind] + '　' + item.label;
        b.style.borderLeft = '4px solid ' + colors[item.kind];
        b.setAttribute('aria-pressed', item === m);
        b.onclick = () => {
          select(item);
          seek(item.time);
        };
        return b;
      })
    );
    summary();
  }
  markerPads($('mapPads'), Object.keys(kinds), time, (k, t, end) => select(addMoment(map, k, t, end, duration())));
  for (const id of ['markerType', 'markerStart', 'markerEnd', 'markerText', 'markerPower'])
    $(id).onchange = () => {
      const t = clamp(+$('markerStart').value, duration());
      const end = chosen.time === chosen.end && id === 'markerStart' ? t : clamp(+$('markerEnd').value, duration());
      Object.assign(chosen, {
        kind: $('markerType').value,
        time: t,
        end: Math.max(t, end),
        label: $('markerText').value,
        importance: +$('markerPower').value,
      });
      map.moments.sort((a, b) => a.time - b.time);
      select(chosen);
    };
  $('markerDelete').onclick = () => {
    map.moments.splice(map.moments.indexOf(chosen), 1);
    select(null);
  };
  $('markerCue').onclick = async () => {
    await audio.resume();
    if (modal.open && chosen) {
      stop();
      seek(chosen.time - 1.5);
      start();
    }
  };
  $('mapExport').onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(annotated(base, map))], { type: 'application/json' }));
    a.download = (base.track || 'local') + '-atelier.rift.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  };
  $('mapApply').onclick = () => {
    stop();
    modal.close();
    apply(map, storeMap(base, map), position);
  };
  $('mapCancel').onclick = () => {
    stop();
    modal.close();
  };
  modal.oncancel = stop;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && modal.open) stop();
  });
  audio.addEventListener('statechange', () => {
    if (modal.open && audio.state !== 'running') stop();
  });
  window.addEventListener('resize', () => {
    if (modal.open) draw();
  });
  function open(level, music, initial, at, done) {
    base = level;
    buffer = music;
    map = structuredClone(initial);
    apply = done;
    taps = [];
    loop = null;
    position = clamp(at, duration());
    wave = timeline($('mapWave'), buffer, map);
    $('mapSeek').max = duration();
    $('mapLoop').setAttribute('aria-pressed', 'false');
    $('mapHeading').textContent = level.name || 'Tempo et moments';
    modal.showModal();
    tab(false);
    fields();
    select(null);
    modal.scrollTop = 0;
  }
  return { open, settings, click };
}
