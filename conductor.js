import {
  beatGrid,
  detectedBeats,
  measureLoop,
  tempoAt,
  lowerBound,
  gestures,
  effects,
  musicMap,
  ms,
  tapFit,
  kinds,
  colors,
  metronome,
  annotated,
  addMoment,
  storeMap,
} from './music-map.js';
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
  let left = 0,
    cachedGrid,
    guide;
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
    if (cachedGrid !== map.grid) {
      cachedGrid = map.grid;
      guide = beatGrid(map.grid, duration);
      guide.strong = new Set(guide.measures);
    }
    c.font = '11px monospace';
    for (let i = lowerBound(guide.beats, left); i < guide.beats.length; i++) {
      const s = guide.beats[i];
      if (s > left + span) break;
      c.fillStyle = guide.strong.has(s) ? '#859bd5' : '#253c63';
      c.fillRect(x(s), 0, 1, h);
    }
    if (map.grid.method !== 'detected')
      for (const s of map.grid.segments ?? []) {
        if (s.time < left || s.time > left + span) continue;
        c.fillStyle = '#ffe275';
        c.fillRect(x(s.time), 0, 2, h);
        c.fillText(s.bpm + ' · ' + s.meter + '/' + s.unit, x(s.time) + 3, h - 4);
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
      if (m.end > m.time) c.fillRect(x(m.end) - 2, 14, 2, 10);
      if (m.locked) c.fillRect(x(m.time), h - 4, Math.max(6, x(m.end) - x(m.time)), 3);
    }
    c.fillStyle = '#fff';
    c.fillRect(x(t) - 1, 0, 2, h);
  }
  return {
    draw,
    onMark(e) {
      const seconds = left + (span * (e.clientX - canvas.getBoundingClientRect().left)) / canvas.clientWidth;
      const radius = (14 * span) / canvas.clientWidth;
      let hit,
        best = radius;
      for (const m of map.moments) {
        const d = Math.min(Math.abs(m.time - seconds), Math.abs(m.end - seconds));
        if (d > best) continue;
        best = d;
        hit = { m, resize: m.time !== m.end && Math.abs(m.end - seconds) < Math.abs(m.time - seconds) };
      }
      return hit;
    },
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
  for (let i = 1; i <= 16; i++) $('mapMeter').add(new Option(i, i));
  for (const [k, name] of Object.entries(kinds)) $('markerType').add(new Option(name, k));
  for (const [id, choices, empty] of [
    ['momentGesture', gestures, 'Libre'],
    ['momentForbid', gestures, 'Aucun'],
    ['momentEffect', effects, 'Auto'],
  ]) {
    $(id).add(new Option(empty, ''));
    for (const [key, value] of Object.entries(choices)) $(id).add(new Option(value, key));
  }
  let detected = [],
    original,
    segment = -1,
    drag;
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
    const current = tempoAt(map.grid, position);
    const summaryText =
      Number(current.bpm.toFixed(2)) +
      ' BPM · ' +
      current.meter +
      '/' +
      (current.unit ?? 4) +
      ' · ' +
      map.moments.length +
      ' repère(s)';
    if ($('mapSummary').textContent !== summaryText) $('mapSummary').textContent = summaryText;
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
  $('mapWave').onpointerdown = e => {
    if (e.button !== 0 || drag) return;
    const hit = !$('momentsPane').hidden && wave.onMark(e);
    if (!hit) return seek(wave.at(e));
    stop();
    select(hit.m);
    if (hit.m.locked) return;
    $('mapWave').setPointerCapture(e.pointerId);
    drag = { ...hit, id: e.pointerId, x: wave.at(e), time: hit.m.time, end: hit.m.end };
  };
  $('mapWave').onpointermove = e => {
    if (drag?.id !== e.pointerId) return;
    const delta = wave.at(e) - drag.x;
    const { m, time, end, resize } = drag;
    if (resize) m.end = Math.max(time, clamp(ms(end + delta), duration()));
    else {
      m.time = clamp(ms(time + delta), duration() - (end - time));
      m.end = Math.min(duration(), ms(m.time + end - time));
    }
    $('markerStart').value = m.time;
    $('markerEnd').value = m.end;
    draw();
  };
  $('mapWave').onlostpointercapture = e => {
    if (drag?.id !== e.pointerId) return;
    map.moments.sort((a, b) => a.time - b.time);
    select(drag.m);
    drag = null;
  };
  $('mapBack').onclick = () => seek(position - 5);
  $('mapNext').onclick = () => seek(position + 5);
  $('mapLoop').onclick = () => {
    if (loop) return seek(position);
    loop = measureLoop(map.grid, duration(), position, +$('loopCount').value);
    position = loop.start;
    $('mapLoop').setAttribute('aria-pressed', 'true');
    if (playing) start();
    else draw();
  };
  $('loopCount').onchange = () => {
    if (!loop) return;
    loop = null;
    $('mapLoop').click();
  };
  function targetGrid() {
    if (segment < 0) return map.grid;
    const part = map.grid.segments[segment];
    return { ...part, anchor: part.time };
  }
  function summary() {
    $('momentsTab').textContent = '02　Moments · ' + map.moments.length;
    draw();
  }
  function fields() {
    const target = targetGrid(),
      measured = map.grid.method === 'detected';
    $('mapBpm').value = Number(target.bpm.toFixed(2));
    $('mapMeter').value = target.meter;
    $('mapUnit').value = target.unit ?? 4;
    $('mapAnchor').value = ms(target.anchor);
    $('mapClick').checked = settings.enabled;
    $('mapVolume').value = settings.volume;
    $('mapDetected').disabled = detected.length < 2;
    $('mapDetected').setAttribute('aria-pressed', measured);
    $('tempoSegment').replaceChildren(
      new Option('Début du morceau', '-1'),
      ...(map.grid.segments ?? []).map(
        (s, i) => new Option(fmt(s.time) + ' · ' + s.bpm + ' · ' + s.meter + '/' + s.unit, String(i))
      )
    );
    $('tempoSegment').value = segment;
    $('segmentDelete').hidden = segment < 0;
    for (const id of ['tempoSegment', 'segmentAdd', 'mapBpm', 'mapHalf', 'mapDouble', 'tapTempo']) $(id).disabled = measured;
    $('tapAdvice').textContent = measured
      ? 'Battements réels · Le repère fixe l’accent. Désactive ce mode pour reprendre les segments manuels.'
      : map.grid.method === 'estimate'
        ? 'Estimation. Tape au moins 4 pulsations en commençant sur le premier temps. Chaque segment démarre une mesure.'
        : 'Chaque segment démarre une mesure. Le BPM compte les pulsations indiquées par la signature.';
    summary();
  }
  function updateGrid(grid, at) {
    map.grid = musicMap(base, { grid }).grid;
    segment = at == null ? -1 : (map.grid.segments ?? []).findIndex(s => s.time === at);
    if (loop) seek(position);
    fields();
    sync();
  }
  function change(values, method = 'manual', keepTaps = false) {
    if (!keepTaps) taps = [];
    if (document.activeElement === $('mapBpm') && $('mapBpm').valueAsNumber > 0)
      values = { bpm: $('mapBpm').valueAsNumber, ...values };
    if (document.activeElement === $('mapAnchor') && $('mapAnchor').valueAsNumber >= 0)
      values = { anchor: $('mapAnchor').valueAsNumber, ...values };
    const grid = map.grid;
    if (segment < 0) {
      updateGrid({ ...grid, ...values, method: grid.method === 'detected' ? 'detected' : method });
      return;
    }
    const selected = grid.segments[segment];
    const time = values.anchor ?? selected.time;
    if (time <= 0 || time >= duration() || grid.segments.some(s => s !== selected && Math.abs(s.time - time) < 0.001)) {
      fields();
      $('tapAdvice').textContent = 'Choisis une position libre à l’intérieur du morceau.';
      return;
    }
    updateGrid({ ...grid, segments: grid.segments.map(s => (s === selected ? { ...s, ...values, time } : s)) }, time);
  }
  $('tempoSegment').onchange = e => {
    segment = +e.target.value;
    seek(segment < 0 ? 0 : targetGrid().anchor);
    fields();
  };
  $('segmentAdd').onclick = () => {
    const time = ms(position);
    const grid = map.grid;
    if (time <= 0 || time >= duration() || grid.segments?.some(s => Math.abs(s.time - time) < 0.001)) {
      $('tapAdvice').textContent = 'Déplace le curseur vers le début du nouveau segment.';
      return;
    }
    const { bpm, meter, unit } = tempoAt(grid, time);
    taps = [];
    updateGrid({ ...grid, method: 'manual', segments: [...(grid.segments ?? []), { time, bpm, meter, unit }] }, time);
  };
  $('segmentDelete').onclick = () => {
    if (segment < 0) return;
    taps = [];
    updateGrid({ ...map.grid, segments: map.grid.segments.filter((_, i) => i !== segment) });
  };
  $('mapDetected').onclick = () => {
    taps = [];
    const grid = map.grid;
    updateGrid(grid.method === 'detected' ? { ...grid, method: 'manual' } : { ...grid, method: 'detected', detected });
  };
  $('mapBpm').onchange = e => change({ bpm: +e.target.value });
  $('mapMeter').onchange = e => change({ meter: +e.target.value });
  $('mapUnit').onchange = e => change({ unit: +e.target.value });
  $('mapAnchor').onchange = e => change({ anchor: +e.target.value });
  $('mapHalf').onclick = () => change({ bpm: targetGrid().bpm / 2 });
  $('mapDouble').onclick = () => change({ bpm: targetGrid().bpm * 2 });
  $('mapEarly').onclick = () => change({ anchor: ms(targetGrid().anchor - 0.01) });
  $('mapLate').onclick = () => change({ anchor: ms(targetGrid().anchor + 0.01) });
  $('mapPin').onpointerdown = e => change({ anchor: ms(time(e)) });
  $('mapPin').onclick = e => {
    if (e.detail === 0) change({ anchor: ms(position) });
  };
  $('mapReset').onclick = () => {
    if (
      map.grid.segments?.length &&
      !confirm('Réinitialiser la grille de tempo et supprimer les segments de ce brouillon ?')
    )
      return;
    taps = [];
    updateGrid(original);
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
    if (taps.length >= 32) taps.splice(0, targetGrid().meter);
    if (t - taps.at(-1) < 0.15) return;
    taps.push(t);
    const fit = tapFit(taps, targetGrid());
    if (fit) change({ anchor: fit.anchor, bpm: fit.bpm }, 'tap', true);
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
    if (chosen !== m) $('intentions').open = false;
    chosen = m;
    $('markerForm').hidden = !m;
    if (m) {
      $('markerType').value = m.kind;
      $('markerStart').value = m.time;
      $('markerEnd').value = m.end;
      $('markerText').value = m.label;
      $('markerPower').value = m.importance;
      if (m.sourceId && ![...$('momentSource').options].some(o => o.value === m.sourceId))
        $('momentSource').add(new Option('Source absente · ' + m.sourceId, m.sourceId));
      $('momentSource').value = m.sourceId ?? '';
      $('momentSide').value = m.side ?? 0;
      $('momentGesture').value = m.gesture ?? '';
      $('momentForbid').value = m.forbid ?? '';
      $('momentEffect').value = m.effect ?? '';
      $('momentIntensity').value = Number.isFinite(m.intensity) ? Math.round(m.intensity * 100) : '';
      $('momentExclusive').checked = !!m.exclusive;
      $('momentLocked').checked = !!m.locked;
      for (const el of $('markerForm').querySelectorAll('input,select,#markerDelete'))
        el.disabled = !!m.locked && el.id !== 'momentLocked';
    }
    $('mapList').replaceChildren(
      ...map.moments.map(item => {
        const b = document.createElement('button');
        b.textContent =
          (item.locked ? '🔒 ' : '') +
          fmt(item.time) +
          (item.end > item.time ? ' – ' + fmt(item.end) : '') +
          '　' +
          kinds[item.kind] +
          '　' +
          item.label +
          (item.gesture ? ' · ' + gestures[item.gesture] : '');
        b.style.borderLeft = '4px solid ' + colors[item.kind];
        b.setAttribute('aria-pressed', item === m);
        b.onclick = () => {
          select(item);
          seek(item.time);
        };
        return b;
      })
    );
    $('markerPrev').disabled = $('markerNext').disabled = !map.moments.length;
    summary();
  }
  function adjacent(d) {
    if (!map.moments.length) return;
    const list = map.moments;
    const idx = list.indexOf(chosen);
    const m =
      idx >= 0
        ? list[(idx + d + list.length) % list.length]
        : d > 0
          ? (list.find(m => m.time > position) ?? list[0])
          : (list.findLast(m => m.time < position) ?? list.at(-1));
    select(m);
    seek(m.time);
  }
  $('markerPrev').onclick = () => adjacent(-1);
  $('markerNext').onclick = () => adjacent(1);
  markerPads($('mapPads'), Object.keys(kinds), time, (k, t, end) =>
    select(addMoment(map, k, t, loop && end < t ? loop.end : end, duration()))
  );
  for (const id of [
    'markerType',
    'markerStart',
    'markerEnd',
    'markerText',
    'markerPower',
    'momentSource',
    'momentGesture',
    'momentSide',
    'momentForbid',
    'momentEffect',
    'momentIntensity',
    'momentExclusive',
    'momentLocked',
  ])
    $(id).onchange = () => {
      const t = clamp(+$('markerStart').value, duration());
      const end = chosen.time === chosen.end && id === 'markerStart' ? t : clamp(+$('markerEnd').value, duration());
      if ($('momentGesture').value === $('momentForbid').value)
        $(id === 'momentForbid' ? 'momentGesture' : 'momentForbid').value = '';
      if ($('momentIntensity').value === '') delete chosen.intensity;
      else chosen.intensity = clamp(+$('momentIntensity').value, 100) / 100;
      Object.assign(chosen, {
        sourceId: $('momentSource').value,
        side: +$('momentSide').value,
        gesture: $('momentGesture').value,
        forbid: $('momentForbid').value,
        effect: $('momentEffect').value,
        exclusive: $('momentExclusive').checked,
        locked: $('momentLocked').checked,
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
    map = musicMap(level, initial);
    segment = -1;
    drag = null;
    detected = map.grid.detected ?? detectedBeats(level);
    original = musicMap({ ...level, beats: detected }, {}).grid;
    const sources = level.studio?.sources ?? [];
    const roles = {
      master: 'Master',
      drums: 'Batterie',
      kick: 'Kick',
      snare: 'Caisse claire',
      hat: 'Charleston',
      bass: 'Basse',
      lead: 'Mélodie principale',
      secondary: 'Mélodie secondaire',
      chords: 'Accords',
      pads: 'Nappes',
      fx: 'Effets',
    };
    const roleGroup = document.createElement('optgroup');
    roleGroup.label = 'Rôles musicaux';
    for (const [role, label] of Object.entries(roles))
      if (!sources.some(s => s.id === role)) roleGroup.append(new Option(label, role));
    $('momentSource').replaceChildren(
      new Option('Toutes', ''),
      ...sources.map(s => new Option((s.instrument || s.role) + ' · ' + s.id, s.id)),
      roleGroup
    );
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
