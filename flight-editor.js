import { flightDistance } from './flight-physics.js';
import { samplePath, validateFlight } from './flight-path.js';

const lanes = { path: 'Courbe', gates: 'Passages', effects: 'Effets' };
const gates = {
  ring: 'Anneau',
  door: 'Porte',
  pillar: 'Pilier',
  bridge: 'Pont',
  barrier: 'Barrière',
  drone: 'Drone',
  portal: 'Portail',
};
const effects = { pulse: 'Impulsion', boost: 'Propulsion', wave: 'Onde' };
const options = map =>
  Object.entries(map)
    .map(([v, n]) => `<option value="${v}">${n}</option>`)
    .join('');
const inside = (t, [a, b]) => t >= a && t <= b;
const clamp = (x, r) => Math.max(-r, Math.min(x, r));
const byTime = (a, b) => a.time - b.time;
const near = (x, y) => Math.abs(x - y) < 1e-6;
const equal = (x, y) => JSON.stringify(x) === JSON.stringify(y);

// Editing a knot can also affect the neighbouring spans of the interpolant.
export function checkLocks(before, after, locks) {
  for (const [a, b] of locks) {
    for (const k of Object.keys(lanes)) {
      const region = chart =>
        chart[k].filter((n, i, list) =>
          k === 'path'
            ? (list[i - 2]?.time ?? -Infinity) <= b && (list[i + 2]?.time ?? Infinity) >= a
            : inside(n.time, [a, b])
        );
      if (!equal(region(before), region(after))) return 'Ce changement touche une section verrouillée.';
    }
  }
  return '';
}

export function followMelody(path, bands, instrument, range, amount = 0.13) {
  // Take the median of the upper MIDI voice in a local window, then smooth in time.
  const notes = path
    .filter(p => inside(p.time, range))
    .map(p => {
      const i = Math.round(p.time * 10);
      const pitches = bands.layers[instrument]
        .slice(Math.max(i - 2, 0), i + 3)
        .filter(Boolean)
        .map(b => b[1])
        .sort((a, b) => a - b);
      return { p, pitch: pitches[Math.floor(pitches.length / 2)] };
    })
    .filter(n => Number.isFinite(n.pitch));
  if (notes.length < 2) return false;
  const mean = notes.reduce((sum, n) => sum + n.pitch, 0) / notes.length;
  for (const { p } of notes) {
    let total = 0,
      weight = 0;
    for (const q of notes) {
      const w = Math.max(0, 1 - Math.abs(q.p.time - p.time) / 1.2);
      total += w * (q.pitch - mean);
      weight += w;
    }
    p.y = +clamp(p.y - amount * clamp(total / weight / 12, 1), 0.92).toFixed(5);
    p.origin ??= p.sourceId;
    p.instrument = instrument;
    p.sourceId = 'deck-bands/' + instrument + '/' + Math.round(p.time * 10);
  }
  return true;
}

export async function flightEditor({ audio, start, end, difficulty, studio, play }) {
  const [book, bands] = await Promise.all(
    ['flight', 'deck-bands'].map(id => fetch('tracks/boss1/' + id + '.json').then(r => r.json()))
  );
  if (book.sha256 !== audio.sha256 || bands.sha256 !== book.sha256) throw Error('Master incompatible');
  const box = document.createElement('dialog');
  box.id = 'flightEdit';
  box.innerHTML = `
 <div><button id="flt-back">‹ Atelier</button><b>RHYTHM FLIGHT · BOSS 1</b>
 <select id="flt-level" aria-label="Difficulté">${options({ accessible: 'Accessible', normal: 'Normal', expert: 'Expert', rift: 'RIFT' })}</select>
 <button id="flt-export">Exporter les 4 vols</button></div>
 <div><label>Début <input id="flt-from" type="number" step=".1"></label>
 <label>Fin <input id="flt-to" type="number" step=".1"></label>
 <select id="flt-demo" aria-label="Comparer les figures en Normal"><option value="">Ma partition</option><option value="10">Drop 1 · A</option><option value="11">Drop 1 · B</option><option value="20">Drop 2 · A</option><option value="21">Drop 2 · B</option></select><button id="flt-lock"></button><button id="flt-test">▶ Boucle 3D</button>
 <button id="flt-undo">Annuler</button></div>
 <article><canvas id="flt-score" width="830" height="300"></canvas><canvas id="flt-road" width="450" height="300"></canvas></article>
 <small>Stems en bleu · Registre MIDI en or · Sélectionne une piste puis un événement. La vue en perspective montre les 3 secondes suivantes.</small>
 <div><select id="flt-lane" aria-label="Piste">${options(lanes)}</select>
 <select id="flt-items" aria-label="Événement"></select>
 <button id="flt-add">+ Ajouter</button><button id="flt-remove">Supprimer</button></div>
 <div><label>Temps (s) <input id="flt-time" type="number" step=".01"></label>
 <label>X <input id="flt-x" type="number" step=".01"></label>
 <label>Y ↓ <input id="flt-y" type="number" step=".01"></label>
 <label>Trajet (s) <input id="flt-span" type="number" step=".01"></label>
 <select id="flt-move" aria-label="Figure">${options({ glide: 'Glide', dash: 'Dash', slalom: 'Slalom', dive: 'Dive', thread: 'Thread' })}</select><select id="flt-kind" aria-label="Type"></select>
 <label>Rayon <input id="flt-r" type="number" step=".01"></label>
 <label>Intensité <input id="flt-strength" type="number" step=".05" min="0" max="1"></label>
 <select id="flt-instrument" aria-label="Instrument"></select>
 <button id="flt-apply">Appliquer</button>
 <button id="flt-midi">Suivre ce MIDI sur la sélection</button></div>
 <p role="status"></p>`;
  const $ = id => box.querySelector('#flt-' + id);
  const message = s => (box.querySelector('p').textContent = s);
  const range = () => [+$('from').value, +$('to').value];
  const key = k => 'rhythmFlight.edit.' + book.version + '.' + book.sha256 + '.' + k;
  const read = k => JSON.parse(localStorage.getItem(key(k)) || 'null') ?? { chart: book.charts[k], locks: [] };
  const lane = () => $('lane').value;
  const kinds = () => (lane() === 'gates' ? gates : effects);
  const instruments = Object.keys(book.mix);
  $('from').value = Math.max(0, start);
  $('to').value = Math.min(end, book.duration);
  $('level').value = book.charts[difficulty] ? difficulty : 'normal';
  let state, selected, undo;
  const list = () => state.chart[lane()];
  function load() {
    difficulty = $('level').value;
    state = read(difficulty);
    undo = null;
    refresh();
  }
  function persist(next, n) {
    if ($('demo').value) return message('Extrait de comparaison. Choisis Ma partition pour modifier le vol.');
    try {
      localStorage.setItem(key(difficulty), JSON.stringify(next));
    } catch {
      return message('Stockage local plein. Exporte tes vols avant de continuer.');
    }
    undo = state;
    state = next;
    refresh(n);
  }
  function commit(chart, n) {
    if ($('demo').value) return message('Extrait de comparaison. Choisis Ma partition pour modifier le vol.');
    if (lane() === 'path') {
      if (chart.path.length < 2) return message('Deux points au minimum.');
      for (const g of chart.gates) {
        const old = samplePath(state.chart.path, g.time),
          pos = samplePath(chart.path, g.time);
        if (!near(pos.x, old.x) || !near(pos.y, old.y)) Object.assign(g, pos);
      }
    }
    for (const g of chart.gates) {
      const span = g.span ?? 0.34;
      const p = samplePath(chart.path, g.time - span);
      const old = state.chart.gates.find(x => x.id === g.id);
      if (
        !old ||
        old.x !== g.x ||
        old.y !== g.y ||
        old.time !== g.time ||
        old.move !== g.move ||
        !equal(samplePath(state.chart.path, g.time - span), p)
      ) {
        Object.assign(g, { span, dx: g.x - p.x, dy: g.y - p.y });
      }
    }
    const error = checkLocks(state.chart, chart, state.locks) || validateFlight(chart, book.duration, book.distance);
    if (error) return message(error);
    persist({ ...state, chart }, n);
  }
  function choose(n, t = range()[0]) {
    selected = n;
    $('items').value = n ? list().indexOf(n) : '';
    $('time').value = n?.time ?? t;
    const path = lane() === 'path',
      gate = lane() === 'gates',
      pos = n ?? samplePath(state.chart.path, t);
    const nxt = n ? list()[list().indexOf(n) + 1] : null;
    $('span').value = nxt ? (nxt.time - n.time).toFixed(5) : '';
    $('span').parentElement.hidden = !path || !nxt;
    for (const id of ['x', 'y']) {
      $(id).value = pos[id] ?? 0;
      $(id).parentElement.hidden = !path;
    }
    $('r').value = n?.r ?? state.chart.radius;
    $('r').parentElement.hidden = !gate;
    $('strength').value = n?.intensity ?? 0.8;
    $('strength').parentElement.hidden = path;
    $('move').hidden = !gate;
    $('move').value = n?.move ?? 'glide';
    $('kind').hidden = path;
    $('kind').innerHTML = options(kinds());
    if (n?.kind) $('kind').value = n.kind;
    $('instrument').replaceChildren(
      ...Array.from(new Set([...instruments, n?.instrument].filter(Boolean)), v => new Option(v, v))
    );
    $('instrument').value = n?.instrument ?? 'synth';
    $('midi').hidden = !path;
    $('remove').disabled = !n || $('apply').disabled;
    draw();
    message(
      n
        ? `${n.sourceId ?? 'Manuel'} · ${path ? 'Ajuste X et Y au doigt sur la perspective. La durée déplace le point suivant.' : gate ? 'Le centre suit la courbe.' : 'Intensité entre 0 et 1.'}`
        : 'Choisis un instant puis applique le nouvel événement.'
    );
  }
  function refresh(prefer) {
    const [a, b] = range();
    const valid = a >= 0 && b - a >= 0.5 && b <= book.duration + 0.001;
    const shown = list().filter(n => inside(n.time, [a, b]));
    $('items').replaceChildren(
      ...shown.map(
        n => new Option(n.time.toFixed(3) + ' · ' + (kinds()[n.kind] ?? n.instrument ?? 'Point'), list().indexOf(n))
      )
    );
    $('lock').textContent = state.locks.some(l => near(a, l[0]) && near(b, l[1])) ? 'Déverrouiller' : 'Verrouiller';
    $('undo').disabled = !undo;
    $('test').disabled = $('lock').disabled = $('apply').disabled = $('midi').disabled = $('remove').disabled = !valid;
    choose(shown.includes(prefer) ? prefer : shown[0]);
    if ($('demo').value) for (const id of ['apply', 'add', 'remove', 'midi', 'lock', 'export']) $(id).disabled = true;
    else $('add').disabled = $('export').disabled = false;
    if (!valid) message('Sélection de 0,5 s minimum dans les limites du morceau.');
  }
  function draw() {
    const [a, b] = range(),
      c = $('score').getContext('2d'),
      x = t => 95 + (730 * (t - a)) / (b - a);
    c.clearRect(0, 0, 830, 300);
    c.font = 'bold 17px sans-serif';
    if (b <= a) return;
    for (const beat of book.beats ?? [])
      if (inside(beat, [a, b])) {
        c.fillStyle = '#182844';
        c.fillRect(x(beat), 0, 1.5, 300);
      }
    for (const [i, name] of [...instruments, ...Object.values(lanes)].entries()) {
      const y = i * 37 + 30;
      c.fillStyle = '#ddedff';
      c.fillText(name, 6, y);
      if (i >= instruments.length) continue;
      for (let j = 0; j < 730; j++) {
        const t = a + (j / 730) * (b - a),
          v = book.mix[name][Math.floor(t * 20)],
          band = bands.layers[name]?.[Math.floor(t * 10)];
        c.fillStyle = '#3779aa';
        c.fillRect(95 + j, y, 1, -v * 0.28);
        if (band) {
          c.fillStyle = '#f8c677';
          c.fillRect(95 + j, y - band[1] * 0.26, 1, 2 + (band[1] - band[0]) * 0.26);
        }
      }
    }
    for (const [i, k] of Object.keys(lanes).entries()) {
      const y = 206 + i * 37;
      c.fillStyle = ['#b5a2ff', '#70fff2', '#ffb573'][i];
      for (const n of state.chart[k]) {
        if (!inside(n.time, [a, b])) continue;
        c.fillRect(x(n.time) - 3, y + (n.y || 0) * 13 - 7, 6, 14);
      }
    }
    for (const [u, v] of state.locks) {
      c.fillStyle = '#ff8d4344';
      c.fillRect(x(Math.max(u, a)), 0, Math.max(0, x(Math.min(v, b)) - x(Math.max(u, a))), 300);
    }
    const time = +$('time').value;
    c.fillStyle = 'white';
    c.fillRect(x(time), 0, 2, 300);
    const road = $('road').getContext('2d'),
      points = state.chart.path.map(n => (n === selected ? { ...n, x: +$('x').value, y: +$('y').value } : n));
    road.clearRect(0, 0, 450, 300);
    const depth = dt => 1 + (flightDistance(book.distance, time + dt) - flightDistance(book.distance, time)) / 18;
    const project = (n, dt) => [225 + (n.x * 210) / depth(dt), 150 + (n.y * 140) / depth(dt)];

    road.strokeStyle = '#234161';
    road.lineWidth = 1.5;
    for (let i = 0; i < 6; i++) {
      const scale = 1 / (1 + i * 0.6);
      road.strokeRect(225 - 210 * scale, 150 - 140 * scale, 420 * scale, 280 * scale);
    }
    for (const x of [-1, 0, 1])
      for (const y of [-1, 0, 1]) {
        road.beginPath();
        road.moveTo(...project({ x, y }, 0));
        road.lineTo(...project({ x, y }, 3));
        road.stroke();
      }
    for (const side of [-1, 1]) {
      road.beginPath();
      for (let i = 90; i >= 0; i--) {
        const dt = i / 30;
        const p = samplePath(points, time + dt);
        p.x += side * state.chart.radius;
        road.lineTo(...project(p, dt));
      }
      road.strokeStyle = '#725ba9';
      road.lineWidth = 2;
      road.stroke();
    }
    for (const g of state.chart.gates) {
      const dt = g.time - time;
      if (dt < 0 || dt > 3) continue;
      road.beginPath();
      road.ellipse(...project(g, dt), (210 * g.r) / depth(dt), (140 * g.r) / depth(dt), 0, 0, Math.PI * 2);
      road.strokeStyle = g === selected ? '#fff' : '#3aa6bd';
      road.lineWidth = 3;
      road.stroke();
    }
    for (let i = 90; i >= 0; i--) {
      const t = time + i / 30;
      if (t > book.duration) continue;
      const pos = project(samplePath(points, t), i / 30);
      road.beginPath();
      road.arc(...pos, i === 0 ? 10 : 4 - i / 32, 0, Math.PI * 2);
      road.fillStyle = i === 0 ? '#fff' : '#c597ff';
      road.fill();
    }
  }
  $('score').onpointerdown = e => {
    const rect = e.target.getBoundingClientRect(),
      [a, b] = range();
    const u = (((e.clientX - rect.left) * 830) / rect.width - 95) / 730;
    const i = Math.floor(((e.clientY - rect.top) * 300) / rect.height / 37) - 5;
    if (i >= 0 && i < 3) $('lane').value = Object.keys(lanes)[i];
    const t = a + Math.min(1, Math.max(0, u)) * (b - a);
    const n = list()
      .filter(v => inside(v.time, [a, b]))
      .sort((x, y) => Math.abs(x.time - t) - Math.abs(y.time - t))[0];
    refresh(n);
    if (i < 0) $('instrument').value = instruments[5 + i];
  };
  $('road').onpointerdown = e => {
    if (lane() !== 'path') return;
    e.target.setPointerCapture(e.pointerId);
    $('road').onpointermove(e);
  };
  $('road').onpointermove = e => {
    if (!e.target.hasPointerCapture(e.pointerId)) return;
    const r = e.target.getBoundingClientRect();
    $('x').value = clamp((((e.clientX - r.left) * 450) / r.width - 225) / 210, 0.92).toFixed(3);
    $('y').value = clamp((((e.clientY - r.top) * 300) / r.height - 150) / 140, 0.92).toFixed(3);
    draw();
  };
  for (const k of ['x', 'y', 'time']) $(k).oninput = draw;
  $('level').onchange = load;
  $('demo').onchange = () => {
    const choice = $('demo').value;
    $('level').disabled = !!choice;
    if (!choice) return load();
    $('from').value = choice[0] === '1' ? 15 : 115;
    $('to').value = +$('from').value + 20;
    difficulty = $('level').value = 'normal';
    state = { chart: book.trials[Number(choice[1])], locks: [] };
    undo = null;
    refresh();
    message('Comparaison en Normal · Boucle 3D pour essayer. Ta partition reste intacte.');
  };
  $('lane').onchange = $('from').oninput = $('to').oninput = () => refresh();
  $('items').onchange = () => choose(list()[+$('items').value]);
  $('lock').onclick = () => {
    const [a, b] = range();
    const locks = state.locks.filter(([u, v]) => !near(a, u) || !near(b, v));
    if (locks.length === state.locks.length) locks.push([a, b]);
    persist({ ...state, locks }, selected);
  };
  $('undo').onclick = () => {
    persist(undo);
    undo = null;
    $('undo').disabled = true;
  };
  $('add').onclick = () => choose(null, selected ? Math.min(range()[1], selected.time + 0.6) : range()[0]);
  $('remove').onclick = () => {
    const k = lane();
    if (!selected || (k === 'path' && list().length <= 2)) return;
    const chart = structuredClone(state.chart);
    chart[k].splice(list().indexOf(selected), 1);
    commit(chart);
  };
  $('apply').onclick = () => {
    const time = +$('time').value,
      k = lane(),
      instrument = $('instrument').value;
    if (!inside(time, range()) || !$('time').value) return message('Temps hors sélection.');
    const n = { ...selected, time, instrument, sourceId: 'manual', origin: selected?.origin ?? selected?.sourceId };
    const items = list().filter(v => v !== selected);
    if (k === 'path') {
      n.x = +$('x').value;
      n.y = +$('y').value;
      const i = list().indexOf(selected);
      if (i >= 0 && i < items.length) {
        if (+$('span').value < 0.25) return message('Trajet trop court.');
        const next = items[i];
        if (!near(+$('span').value, +(next.time - selected.time).toFixed(5))) {
          const end = +(time + +$('span').value).toFixed(6);
          if (items[i + 1]?.time <= end) return message('Chevauchement des trajets.');
          items[i] = { ...next, time: end };
        }
      }
    } else {
      n.intensity = +$('strength').value;
      n.kind = $('kind').value;
      if (n.intensity < 0 || n.intensity > 1) return message('Intensité invalide.');
      if (k === 'gates')
        Object.assign(n, samplePath(state.chart.path, time), {
          move: $('move').value,
          r: +$('r').value,
          id: selected?.id ?? 'manual-' + Date.now(),
        });
    }
    items.push(n);
    commit({ ...structuredClone(state.chart), [k]: items.sort(byTime) }, n);
  };
  $('midi').onclick = () => {
    const instrument = $('instrument').value;
    if (!bands.layers[instrument]) return message('Choisis un instrument avec une piste MIDI.');
    for (const amount of [0.16, 0.1, 0.06, 0.03]) {
      const chart = structuredClone(state.chart);
      if (!followMelody(chart.path, bands, instrument, range(), amount))
        return message('Pas assez de notes MIDI pour cette section.');
      if (!validateFlight(chart, book.duration, book.distance)) return commit(chart);
    }
    message('Cette mélodie rend le virage trop brusque. Essaie un passage plus long.');
  };
  $('test').onclick = () => {
    const [start, end] = range();
    box.close();
    studio.close();
    play({
      chart: { ...book, ...state.chart },
      start,
      end,
      difficulty,
      back: () => {
        studio.showModal();
        box.showModal();
      },
    });
  };
  $('export').onclick = () => {
    const charts = {};
    for (const k of Object.keys(book.charts)) {
      const { chart, locks } = read(k);
      const error = validateFlight(chart, book.duration, book.distance);
      if (error) return message(error);
      charts[k] = { ...chart, locks };
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ ...book, charts })], { type: 'application/json' }));
    a.download = 'boss1.flight.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  box.oncancel = $('back').onclick = () => box.remove();
  document.body.append(box);
  load();
  box.showModal();
}
