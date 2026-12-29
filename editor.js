import { actions, tracks, analyse, generate, validate } from './analysis.js';

const labels = {
  jump: 'Saut',
  slide: 'Glissade',
  shoot: 'Tir',
  left: 'Gauche',
  right: 'Droite',
  environment: 'Décor',
  light: 'Lumière',
  particles: 'Éclats',
  camera: 'Caméra',
  speed: 'Vitesse',
};
const icons = ['↑', '↓', '◎', '←', '→'];
const colors = ['#72f6eb', '#f6a96a', '#ff7165', '#ca9af9', '#78c1ff', '#99ecb3'];
const clamp = (v, l, h) => Math.max(l, Math.min(v, h));
const num = (n, min, max, fallback = 0) => clamp(Number.isFinite(+n) ? +n : fallback, min, max);
function fmt(t) {
  const cs = Math.round(t * 100);
  return String(Math.floor(cs / 6000)).padStart(2, '0') + ':' + ((cs % 6000) / 100).toFixed(2).padStart(5, '0');
}
const variants = ['Accessible', 'Normal', 'Expert'];
const options = types => types.map(t => `<option value="${t}">${labels[t] || t}</option>`).join('');
const laneFor = (type, start) => clamp(start + (type === 'left' ? -1 : type === 'right' ? 1 : 0), 0, 2);
const rowOf = e => tracks.indexOf(e.type) + 1;
// A passage survives a round-trip through training, without being exported in JSON.
const sessions = new WeakMap();
const button = (id, label) => `<button data-id="${id}">${label}</button>`;
const field = (id, label, min, max, step = 0.01) =>
  `<label>${label}<input data-id="${id}" type="number" step="${step}" min="${min}" max="${max}"></label>`;

export function openEditor({ root, buffer, ctx, chart, onImport, onSave, onTest, onExit }) {
  chart = structuredClone(chart);
  chart.fx ??= [];
  let length = buffer.duration,
    cursor = 0,
    left = 0,
    span = Math.min(innerWidth < 640 ? 5 : 12, length),
    selected = null;
  let source, startTime, raf, peaks, drag;
  const view = document.createElement('div');
  root.replaceChildren(view);
  view.className = 'way-studio';
  view.innerHTML = `<section>
    <div class="row" data-id="bar">${button('exit', '‹ Accueil')}<b>WAY <span style="color:#7ef4ea">/</span> Studio</b>
      <span class="end"></span>${button('audio', '+ Audio')}${button('json', 'Ouvrir JSON')}${button('export', 'Exporter')}${button('save', 'Enregistrer')}
      <input hidden type="file" accept=".wav,.mp3,audio/*" data-id="file"><input hidden type="file" accept=".json" data-id="data">
    </div>
    <div class="row"><input aria-label="Titre" data-id="name" maxlength="70">
      <select aria-label="Difficulté" data-id="diff">${options(variants)}</select>
      ${button('generate', 'Générer')}<span class="end"></span>${button('test', '▷ Tester le passage')}
    </div>
    <div data-id="stats"></div>
    <div class="row">${button('play', '▷ Lire')}<output data-id="clock"></output>
      ${button('a', 'Début')}${button('b', 'Fin')}${button('all', 'Tout')}
      <label><input style="display:inline" type="checkbox" data-id="loop"> Boucle</label>
      <span class="end"></span>
      <select aria-label="Magnétisme" data-id="snap"><option value="0">Libre</option><option value="1">Temps</option><option selected value="2">½ temps</option><option value="4">¼ temps</option></select>
      ${button('out', '−')}${button('in', '+')}
    </div>
    <canvas aria-label="Forme d’onde et pistes"></canvas>
    <input type="range" min="0" step=".001" value="0" data-id="seek" aria-label="Position">
    <div class="row edit">
      <label>Événement<select data-id="type">${options([...actions, ...tracks])}</select></label>
      ${field('time', 'Instant (s)', 0, length, 0.001)}
      <label>Couloir<select data-id="lane"><option value="0">1 · Fond</option><option value="1">2 · Centre</option><option value="2">3 · Avant</option></select></label>
      ${field('duration', 'Durée (s)', 0, 30)}${field('window', 'Marge (ms)', 40, 250, 1)}${field('lead', 'Préavis (s)', 0.5, 5)}
      ${field('value', 'Valeur', 0, 2, 0.05)}
      ${button('add', '+ Ajouter')}${button('copy', 'Dupliquer')}${button('del', 'Supprimer')}
    </div>
    <div role="status" data-id="status"></div>
    <small>Cliquez sur l’onde pour déplacer la tête de lecture. Double-cliquez sur une piste pour ajouter un repère. Faites-le glisser pour le déplacer. Les champs modifient la sélection directement. Les boutons A et B fixent le passage à écouter ou tester.</small>
  </section>`;
  const el = id => view.querySelector('[data-id="' + id + '"]');
  const click = (id, fn) => (el(id).onclick = fn);
  const status = (msg, warning = false) => {
    el('status').textContent = msg;
    el('status').style.color = warning ? '#ff9b80' : '';
  };
  const canvas = view.querySelector('canvas'),
    g = canvas.getContext('2d');
  let a = 0,
    b = length,
    w,
    h,
    m,
    unit;
  const x = t => m + ((t - left) * (w - m)) / span;
  const at = px => clamp(left + ((px - m) * span) / (w - m), 0, length);
  const y = row => unit * (row + 3.5);
  function snap(t) {
    const div = +el('snap').value;
    if (!div || !chart.beats.length) return t;
    const ix = chart.beats.findIndex(beat => beat >= t);
    if (ix < 0) return t;
    if (ix === 0) return chart.beats[0];
    const first = chart.beats[ix - 1],
      step = (chart.beats[ix] - first) / div;
    return step ? first + Math.round((t - first) / step) * step : first;
  }
  function draw() {
    const dpr = Math.min(devicePixelRatio, 2);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    m = w < 500 ? 61 : 92;
    unit = h / 9;
    if (!w || !h) return;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = '#06121b';
    g.fillRect(0, 0, w, h);
    g.font = '11px monospace';
    g.textBaseline = 'middle';
    g.save();
    g.beginPath();
    g.rect(m, 0, w - m, h);
    g.clip();
    g.fillStyle = '#12303a';
    g.fillRect(x(a), 0, x(b) - x(a), h);
    const div = +el('snap').value || 1;
    chart.beats.forEach((v, i) => {
      if (x(v) < m - 200 || x(v) > w) return;
      for (let j = 0; j < div; j++) {
        g.fillStyle = j ? '#ffffff0d' : i % 4 ? '#ffffff23' : '#ffffff47';
        g.fillRect(x(v + ((chart.beats[i + 1] - v || 0) * j) / div), 0, 1, h);
      }
    });
    for (let i = 0; i < 6; i++) {
      g.fillStyle = i % 2 ? '#01101c44' : '#01101c77';
      g.fillRect(m, y(i) - unit / 2, w, unit);
    }
    let labelX = -100;
    for (const s of chart.sections || []) {
      if (x(s.time) < m || x(s.time) - labelX < 75) continue;
      g.fillStyle = s.kind === 'Drop' ? '#ff7755' : '#88ceca';
      g.fillText(String(s.kind), (labelX = x(s.time) + 3), unit * 0.38);
    }
    for (let i = m; i < w; i++) {
      const lo = Math.floor(at(i) * 160),
        hi = Math.ceil(at(i + 1) * 160);
      let peak = 0;
      for (let j = lo; j < hi; j++) peak = Math.max(peak, peaks[j] || 0);
      g.fillStyle = '#6be1d8';
      g.fillRect(i, unit * (1.55 - peak), 1, 1 + unit * 2 * peak);
    }
    g.fillStyle = '#c1d9e3';
    const step = [0.25, 0.5, 1, 2, 5, 10, 30, 60, 120, 600].find(v => x(v) - x(0) > 69) || 1200;
    for (let i = Math.ceil(left / step) * step; i <= left + span; i += step) g.fillText(i + 's', x(i) + 2, 2.77 * unit);
    for (const e of [...chart.events, ...chart.fx]) {
      const row = rowOf(e),
        px = x(e.time),
        py = y(row),
        r = Math.min(unit * 0.41, 16);
      const width = x(e.time + (e.duration || 0)) - px;
      if (px + width < m - 20 || px > w + 20) continue;
      g.fillStyle = colors[row];
      g.fillRect(px, py - 2, width, 4);
      g.save();
      g.translate(px, py);
      if (e === selected) {
        g.strokeStyle = 'white';
        g.lineWidth = 2;
        g.strokeRect(-r - 2, -r - 2, 2 * r + 4, 2 * r + 4);
      }
      if (!row) {
        g.fillRect(-r, -r, r * 2, r * 2);
        g.fillStyle = '#041521';
        g.font = 'bold ' + r * 1.35 + 'px Arial';
        g.textAlign = 'center';
        g.fillText(icons[actions.indexOf(e.type)], 0, 0);
      } else {
        g.rotate(Math.PI / 4);
        g.fillRect(-r * 0.55, -r * 0.55, r * 1.1, r * 1.1);
      }
      g.restore();
    }
    g.fillStyle = '#ff6146';
    g.fillRect(x(cursor) - 1, 0, 2, h);
    g.fillRect(x(cursor) - 5, 0, 10, 7);
    g.restore();
    g.fillStyle = '#0c202a';
    g.fillRect(0, 0, m, h);
    g.font = 'bold ' + (w < 500 ? 10 : 12) + 'px Arial';
    g.fillStyle = 'white';
    g.fillText('AUDIO', 8, unit * 1.55);
    ['Gestes', ...tracks.map(k => labels[k])].forEach((label, i) => {
      g.fillStyle = colors[i];
      g.fillText(label, 8, y(i));
    });
    el('seek').value = cursor;
    if (source && !selected) {
      el('time').value = cursor.toFixed(3);
      el('lane').value = chart.events.findLast(e => e.time < cursor)?.lane ?? 1;
    }
    el('clock').value = fmt(cursor) + ' / ' + fmt(length);
    el('a').textContent = 'A ' + fmt(a);
    el('b').textContent = 'B ' + fmt(b);
  }
  function pause() {
    cancelAnimationFrame(raf);
    if (source) {
      source.stop();
      source.disconnect();
      source = null;
    }
    el('play').textContent = '▷ Lire';
  }
  function follow() {
    if (cursor < left || cursor >= left + span) left = clamp(cursor - span * 0.2, 0, length - span);
    draw();
  }
  function play() {
    pause();
    ctx.resume();
    select(null);
    if (cursor < a || cursor >= b - 0.01) cursor = a;
    source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.loop = el('loop').checked;
    source.loopStart = a;
    source.loopEnd = b;
    startTime = ctx.currentTime - cursor;
    source.start(0, cursor);
    if (!source.loop) source.stop(startTime + b);
    el('play').textContent = 'Ⅱ Pause';
    const frame = () => {
      cursor = ctx.currentTime - startTime;
      if (cursor >= b) {
        if (source.loop) cursor = a + ((cursor - a) % (b - a));
        else {
          cursor = b;
          pause();
          follow();
          return;
        }
      }
      follow();
      raf = requestAnimationFrame(frame);
    };
    frame();
  }
  function report(msg = '') {
    const errors = validate(chart, length);
    el('stats').textContent =
      chart.bpm +
      ' BPM EST.   /   ' +
      chart.events.length +
      ' GESTES   /   ' +
      chart.fx.length +
      ' EFFETS   /   ' +
      (chart.tempi?.length
        ? Math.min(...chart.tempi.map(v => v.bpm)) + '–' + Math.max(...chart.tempi.map(v => v.bpm)) + ' BPM LOCAUX'
        : chart.beats.length + ' TEMPS');
    status(
      msg +
        (errors.length
          ? errors.length + ' alertes · ' + errors.slice(0, 3).join(' • ')
          : chart.events.length
            ? '✓ Parcours valide'
            : 'Aucun geste'),
      !!errors.length
    );
    return !errors.length && chart.events.length;
  }
  function controls() {
    const fx = tracks.includes(el('type').value);
    for (const key of ['lane', 'duration', 'window', 'lead']) el(key).parentNode.hidden = fx;
    el('value').parentNode.hidden = !fx;
    for (const key of ['copy', 'del']) el(key).hidden = !selected;
    el('add').textContent = selected ? '+ Nouveau' : '+ Ajouter';
  }
  function select(e) {
    selected = e;
    if (e) cursor = e.time;
    el('type').value = e?.type || 'jump';
    el('lane').value = e?.lane ?? chart.events.filter(v => v.time < cursor).at(-1)?.lane ?? 1;
    el('time').value = cursor.toFixed(3);
    el('duration').value = e?.duration || 0;
    el('window').value = Math.round((e?.window || [0.18, 0.12, 0.1][variants.indexOf(chart.difficulty)]) * 1000);
    el('lead').value = e?.lead || 2;
    el('value').value = e?.value ?? 1;
    controls();
    follow();
  }
  function reset() {
    pause();
    length = buffer.duration;
    a = 0;
    b = length;
    cursor = left = 0;
    span = Math.min(innerWidth < 640 ? 5 : 12, length);
    el('time').max = el('seek').max = length;
    peaks = new Float32Array(Math.ceil(length * 160));
    const data = buffer.getChannelData(0);
    let top = 0.001;
    for (let i = 0; i < data.length; i++) {
      const j = Math.floor((i * 160) / buffer.sampleRate);
      peaks[j] = Math.max(peaks[j], Math.abs(data[i]));
      top = Math.max(top, peaks[j]);
    }
    for (let i = 0; i < peaks.length; i++) peaks[i] /= top;
    el('name').value = chart.name;
    el('diff').value = chart.difficulty;
    select(null);
    report();
  }
  function clean(e) {
    const time = num(e.time, 0, length),
      type = e.type;
    if (tracks.includes(type)) return { type, time, value: num(e.value, 0, ['speed', 'light'].includes(type) ? 2 : 1, 1) };
    if (!actions.includes(type)) throw Error('Geste inconnu');
    return {
      type,
      time,
      lane: Math.round(num(e.lane, 0, 2, 1)),
      duration: num(e.duration, 0, 30),
      lead: num(e.lead, 0.5, 5, 2),
      window: num(e.window, 0.04, 0.25, 0.12),
    };
  }
  function remove(e) {
    chart.events = chart.events.filter(v => v !== e);
    chart.fx = chart.fx.filter(v => v !== e);
  }
  function upsert(e) {
    pause();
    if (selected) remove(selected);
    const list = tracks.includes(e.type) ? chart.fx : chart.events;
    list.push(e);
    list.sort((a, b) => a.time - b.time);
    select(e);
    report();
  }
  function edit() {
    const e = clean(
      Object.fromEntries(
        ['type', 'time', 'duration', 'lane', 'lead', 'window', 'value'].map(k => [k, k === 'window' ? +el(k).value / 1000 : el(k).value])
      )
    );
    upsert(e);
  }
  for (const id of ['type', 'time', 'duration', 'lane', 'lead', 'window', 'value'])
    el(id).onchange = () => {
      if (id === 'type') {
        const from = chart.events.filter(v => v.time < +el('time').value).at(-1)?.lane ?? 1;
        el('lane').value = laneFor(el('type').value, from);
      }
      if (selected) edit();
      else {
        cursor = clamp(+el('time').value, 0, length);
        controls();
        follow();
      }
    };
  click('add', () => (selected ? select(null) : edit()));
  click('copy', () => {
    const time = chart.beats.find(t => t >= selected.time + 0.36) ?? Math.min(length, selected.time + 0.5);
    const copy = { ...selected, time };
    selected = null;
    upsert(copy);
  });
  click('del', () => {
    remove(selected);
    select(null);
    report();
  });
  click('play', () => (source ? pause() : play()));
  click('a', () => {
    pause();
    if (cursor < b - 0.05) a = cursor;
    draw();
  });
  click('b', () => {
    pause();
    if (cursor > a + 0.05) b = cursor;
    draw();
  });
  click('all', () => {
    pause();
    a = 0;
    b = length;
    draw();
  });
  el('loop').onchange = () => {
    if (source) play();
  };
  el('snap').onchange = draw;
  el('seek').oninput = () => {
    pause();
    cursor = +el('seek').value;
    select(null);
  };
  function zoom(factor) {
    span = clamp(span * factor, Math.min(length, 1), length);
    left = clamp(cursor - span * 0.4, 0, length - span);
    draw();
  }
  click('in', () => zoom(0.5));
  click('out', () => zoom(2));
  const coords = e => [e.clientX - canvas.getBoundingClientRect().left, e.clientY - canvas.getBoundingClientRect().top];
  canvas.onpointerdown = e => {
    pause();
    const [px, py] = coords(e);
    if (px < m) return;
    canvas.setPointerCapture(e.pointerId);
    const row = Math.floor(py / unit) - 3;
    const event = [...chart.events, ...chart.fx]
      .filter(v => rowOf(v) === row && Math.abs(x(v.time) - px) < 17)
      .sort((a, b) => Math.abs(x(a.time) - px) - Math.abs(x(b.time) - px))[0];
    cursor = row < 0 ? at(px) : snap(at(px));
    select(event || null);
    if (!event && row > 0) {
      el('type').value = tracks[row - 1];
      controls();
    }
    drag = { px, event, row };
  };
  canvas.onpointermove = e => {
    if (!drag) return;
    const [px] = coords(e);
    if (Math.abs(px - drag.px) < 4) return;
    cursor = drag.row < 0 ? at(px) : snap(at(px));
    if (drag.event) {
      selected.time = cursor;
      chart.events.sort((a, b) => a.time - b.time);
      chart.fx.sort((a, b) => a.time - b.time);
      report();
    }
    el('time').value = cursor.toFixed(3);
    draw();
  };
  canvas.onpointerup = canvas.onpointercancel = () => {
    drag = null;
  };
  canvas.ondblclick = e => {
    if (!selected && coords(e)[1] >= 3 * unit) edit();
  };
  el('name').onchange = () => {
    chart.name = el('name').value.trim() || 'Mix';
  };
  el('diff').onchange = () => {
    pause();
    const diff = el('diff').value;
    chart.variants ??= {};
    chart.variants[chart.difficulty] = { events: chart.events, fx: chart.fx };
    const alt = chart.variants[diff] || generate(buffer, diff, chart.name);
    chart.difficulty = diff;
    chart.events = alt.events;
    chart.fx = alt.fx;
    select(null);
    report();
  };
  click('generate', () => {
    if (chart.events.length && !confirm('Remplacer les gestes et effets de cette difficulté ?')) return;
    chart = { ...generate(buffer, chart.difficulty, chart.name), variants: chart.variants };
    reset();
  });
  function snapshot() {
    if (chart.variants) delete chart.variants[chart.difficulty];
    return structuredClone(chart);
  }
  async function save() {
    try {
      await onSave(snapshot());
      report('Enregistré · ');
      return true;
    } catch {
      status('Stockage indisponible. Exportez votre JSON.', true);
      return false;
    }
  }
  click('save', save);
  function close() {
    pause();
    observer.disconnect();
    document.removeEventListener('visibilitychange', pause);
    view.remove();
  }
  click('exit', async () => {
    if (await save()) {
      sessions.delete(buffer);
      close();
      onExit();
    }
  });
  click('test', async () => {
    if (!report()) return;
    if (!chart.events.some(e => e.time >= a && e.time < b)) {
      status('Aucun geste dans ce passage.', true);
      return;
    }
    if (!(await save())) return;
    sessions.set(buffer, { a, b, cursor, span, left, loop: el('loop').checked });
    close();
    onTest(snapshot(), a, b);
  });
  click('export', () => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([JSON.stringify(snapshot())], { type: 'application/json' }));
    link.download = chart.name + '.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  });
  click('audio', () => el('file').click());
  click('json', () => el('data').click());
  el('file').onchange = async () => {
    const file = el('file').files[0];
    if (!file) return;
    pause();
    status('Analyse en cours…');
    view.inert = true;
    try {
      const audio = await onImport(file);
      const next = generate(audio, chart.difficulty, file.name.replace(/\.[^.]+$/, ''));
      buffer = audio;
      chart = next;
      reset();
      await save();
    } catch {
      status('Impossible de lire cet audio.', true);
    } finally {
      view.inert = false;
      el('file').value = '';
    }
  };
  el('data').onchange = async () => {
    const file = el('data').files[0];
    if (!file) return;
    pause();
    try {
      const data = JSON.parse(await file.text());
      const parse = o => {
        if (!o.events.every(e => actions.includes(e.type)) || !(o.fx || []).every(e => tracks.includes(e.type)))
          throw Error('Piste inconnue');
        return { events: o.events.map(clean).sort((a, b) => a.time - b.time), fx: (o.fx || []).map(clean).sort((a, b) => a.time - b.time) };
      };
      const next = {
        ...analyse(buffer),
        ...parse(data),
        name: String(data.name || chart.name).slice(0, 70),
        difficulty: variants.includes(data.difficulty) ? data.difficulty : 'Normal',
        variants: {},
      };
      if (data.beats?.length && data.beats.every((t, i) => Number.isFinite(t) && t >= 0 && t <= length && (!i || t > data.beats[i - 1]))) {
        next.beats = data.beats;
        next.bpm = num(data.bpm, 1, 500, next.bpm);
      }
      for (const d of variants) if (data.variants?.[d]) next.variants[d] = parse(data.variants[d]);
      chart = next;
      reset();
    } catch {
      status('Partition illisible.', true);
    }
    el('data').value = '';
  };
  const observer = new ResizeObserver(draw);
  observer.observe(canvas);
  document.addEventListener('visibilitychange', pause);
  reset();
  const session = sessions.get(buffer);
  if (session) {
    ({ a, b, cursor, span, left } = session);
    el('loop').checked = session.loop;
    select(null);
  }
}
