const colors = { tap: '#4ccaff', cut: '#ff6577', hold: '#ffc24b', flow: '#c78aff' };
const overlap = (n, [a, b]) => n.time <= b && n.end >= a;
export function checkDeck(notes, solo, duration) {
  const last = {};
  for (const n of notes) {
    if (
      !Number.isFinite(n.time + n.end) ||
      n.time < 0 ||
      n.end > duration ||
      n.end < n.time ||
      (['hold', 'flow'].includes(n.kind) && n.end - n.time < 0.5)
    )
      return 'Durée ou position invalide';
    const side = solo ? 1 : n.side;
    if (n.time - (last[side] ?? -3) < (n.kind === 'flow' ? 1.85 : 0.285))
      return 'Conflit à ' + n.time.toFixed(2) + ' s · pouce ' + (side > 0 ? 'droit' : 'gauche');
    last[side] = n.end;
  }
  return '';
}
export async function deckEditor({ audio, start, end, difficulty, studio, play }) {
  const [book, bands] = await Promise.all(
    ['deck', 'deck-bands'].map(id => fetch('tracks/boss1/' + id + '.json').then(r => r.json()))
  );
  if (book.sha256 !== audio.sha256 || bands.sha256 !== book.sha256) throw Error('Master incompatible');
  const box = document.createElement('dialog');
  box.id = 'cabinEdit';
  box.innerHTML = `<form method="dialog"><button>‹ Atelier</button><b>PILOT / BOSS 1</b>
 <select id="cab-arrangement"><option value="duo">Duo</option><option value="solo">Solo</option></select>
 <button type="button" id="cab-exportFlight">Exporter JSON</button></form>
 <div><label>Début <input id="cab-from" type="number" step=".1"></label><label>Fin <input id="cab-to" type="number" step=".1"></label>
 <button id="cab-lock">Verrouiller</button><button id="cab-testDeck">▶ Boucle 3D</button></div>
 <canvas width="1040" height="254" id="cab-score"></canvas>
 <div><select id="cab-flightNotes"></select><button id="cab-add">+ Geste</button><button id="cab-remove">Supprimer</button></div>
 <div><label>Temps <input id="cab-time" type="number" step=".01"></label><label>Fin <input id="cab-end" type="number" step=".01"></label>
 <select id="cab-kind"><option value="tap">Impulsion</option><option value="cut">Balayage</option><option value="hold">Puissance</option><option value="flow">Flow</option></select>
 <select id="cab-side"><option value="-1">Gauche</option><option value="1">Droite</option></select>
 <select id="cab-instrument"></select><label id="cab-angle">Angle ° <input type="number" id="cab-direction" step="45"></label>
 <label id="cab-braking"><input type="checkbox" id="cab-brake"> Frein</label><button id="cab-apply">Appliquer</button></div>
 <canvas id="cab-path" width="460" height="130" hidden></canvas><p role="status"></p>`;
  document.body.append(box);
  const $ = id => box.querySelector('#cab-' + id),
    msg = s => (box.querySelector('p').textContent = s);
  const display = () => {
    studio.showModal();
    box.showModal();
  };
  const instruments = [...new Set(Object.values(book.charts).flatMap(c => [...c.duo, ...c.solo].map(n => n.instrument)))];
  $('instrument').replaceChildren(...instruments.map(i => new Option(i, i)));
  $('from').value = start.toFixed(3);
  $('to').value = end.toFixed(3);
  let notes,
    locks,
    key,
    selected,
    solo,
    path = [],
    drawing = false;
  const range = () => [+$('from').value, +$('to').value];
  const locked = n => locks.some(l => overlap(n, l));
  function load() {
    solo = $('arrangement').value === 'solo';
    key = 'pilot.edit.' + book.sha256 + '.' + difficulty + '.' + $('arrangement').value;
    const state = JSON.parse(localStorage.getItem(key) || 'null');
    notes = state?.notes ?? structuredClone(book.charts[difficulty][$('arrangement').value]);
    locks = state?.locks ?? [];
    $('side').disabled = solo;
    refresh();
  }
  function save() {
    localStorage.setItem(key, JSON.stringify({ notes, locks }));
    refresh(selected);
  }
  function plot() {
    const canvas = $('path'),
      c = canvas.getContext('2d');
    c.clearRect(0, 0, 460, 130);
    c.beginPath();
    for (const p of path) c.lineTo((p.x + 1) * 230, (p.y + 1) * 65);
    c.strokeStyle = colors.flow;
    c.lineWidth = 7;
    c.lineJoin = 'round';
    c.stroke();
  }
  function choose(n) {
    selected = n;
    $('flightNotes').value = n ? notes.indexOf(n) : '';
    $('time').value = n?.time ?? range()[0];
    $('end').value = n?.end ?? range()[0];
    $('kind').value = n?.kind ?? 'tap';
    $('side').value = n?.side ?? 1;
    $('instrument').value = n?.instrument ?? 'drums';
    $('direction').value = Math.round(((n?.direction || 0) * 180) / Math.PI);
    $('brake').checked = !!n?.brake;
    path = n?.path?.map(p => ({ ...p, u: (p.time - n.time) / (n.end - n.time) })) ?? [];
    $('kind').onchange();
    draw();
  }
  $('kind').onchange = () => {
    const k = $('kind').value;
    $('angle').hidden = k !== 'cut';
    $('braking').hidden = k !== 'hold';
    $('path').hidden = k !== 'flow';
    $('end').disabled = k === 'cut' || k === 'tap';
    plot();
  };
  function draw() {
    const [a, b] = range(),
      c = $('score').getContext('2d'),
      x = t => 105 + (930 * (t - a)) / (b - a);
    c.clearRect(0, 0, 1040, 254);
    c.font = 'bold 17px sans-serif';
    if (b <= a) return;
    for (const [i, name] of [...Object.keys(book.mix), 'G', 'D'].entries()) {
      const y = i * 36 + 30;
      c.fillStyle = '#ddedff';
      c.fillText(name, 8, y);
      if (i >= 5) continue;
      for (let j = 0; j < 930; j++) {
        const t = a + (j / 930) * (b - a),
          v = book.mix[name][Math.floor(t * 20)],
          band = bands.layers[name][Math.floor(t * 10)];
        c.fillStyle = '#376590';
        c.fillRect(105 + j, y, 1, -v * 0.28);
        if (band) {
          c.fillStyle = '#f8c677';
          c.fillRect(105 + j, y - band[1] * 0.26, 1, 2 + (band[1] - band[0]) * 0.26);
        }
      }
    }
    for (const [u, v] of locks) {
      c.fillStyle = '#ff8d4344';
      c.fillRect(x(Math.max(u, a)), 0, Math.max(0, x(Math.min(v, b)) - x(Math.max(u, a))), 254);
    }
    for (const n of notes.filter(n => overlap(n, [a, b]))) {
      const y = n.side === -1 ? 191 : 227;
      c.fillStyle = colors[n.kind];
      c.fillRect(x(Math.max(a, n.time)), y, Math.max(7, x(n.end) - x(Math.max(a, n.time))), 17);
      if (n === selected) {
        c.fillStyle = 'white';
        c.fillRect(x(n.time), 0, 2, 254);
      }
    }
  }
  function refresh(prefer) {
    const [a, b] = range();
    const shown = notes.filter(n => overlap(n, [a, b]));
    $('flightNotes').replaceChildren(
      ...shown.map(
        n =>
          new Option((locked(n) ? '🔒 ' : '') + n.time.toFixed(3) + ' · ' + n.kind + ' · ' + n.instrument, notes.indexOf(n))
      )
    );
    choose(shown.includes(prefer) ? prefer : shown[0]);
    $('lock').textContent = locks.some(l => l[0] === a && l[1] === b) ? 'Déverrouiller' : 'Verrouiller';
    const conflict = checkDeck(notes, solo, book.duration);
    const valid = a >= 0 && b - a >= 0.5 && b <= book.duration + 0.01;
    $('testDeck').disabled = !!conflict || !valid || !shown.some(n => n.time >= a && n.end <= b);
    $('lock').disabled = !valid;
    $('exportFlight').disabled = !!conflict;
    msg(
      conflict ||
        (!valid
          ? 'Vérifie la sélection'
          : difficulty + ' · bleu = intensité des stems, or = registre MIDI · ' + notes.length + ' gestes')
    );
  }
  $('score').onpointerdown = e => {
    const rect = e.target.getBoundingClientRect(),
      [a, b] = range();
    const u = (((e.clientX - rect.left) * 1040) / rect.width - 105) / 930;
    const t = a + u * (b - a);
    const list = notes.filter(
      n =>
        overlap(n, [a, b]) &&
        ((e.clientY - rect.top) / rect.height < 0.72 || n.side === ((e.clientY - rect.top) / rect.height < 0.86 ? -1 : 1))
    );
    choose(list.sort((x, y) => Math.abs(x.time - t) - Math.abs(y.time - t))[0]);
  };
  $('path').onpointerdown = e => {
    drawing = true;
    path = [];
    e.target.setPointerCapture(e.pointerId);
    $('path').onpointermove(e);
  };
  $('path').onpointermove = e => {
    if (!drawing) return;
    const r = e.target.getBoundingClientRect(),
      norm = u => Math.max(-0.84, Math.min(0.84, 2 * u - 1));
    path.push({ x: norm((e.clientX - r.left) / r.width), y: norm((e.clientY - r.top) / r.height) });
    plot();
  };
  $('path').onlostpointercapture = () => (drawing = false);
  $('arrangement').onchange = load;
  $('from').onchange = $('to').onchange = () => refresh();
  $('flightNotes').onchange = () => choose(notes[+$('flightNotes').value]);
  $('lock').onclick = () => {
    const [a, b] = range(),
      i = locks.findIndex(l => l[0] === a && l[1] === b);
    if (i < 0) locks.push([a, b]);
    else locks.splice(i, 1);
    save();
  };
  $('add').onclick = () => {
    choose(null);
    msg('Règle le geste puis applique-le. Dessine la courbe pour un Flow.');
  };
  $('remove').onclick = () => {
    if (!selected || locked(selected)) return msg('Suppression impossible · sélection ou verrou');
    notes.splice(notes.indexOf(selected), 1);
    save();
  };
  $('apply').onclick = () => {
    const kind = $('kind').value,
      time = +$('time').value,
      end = $('end').disabled ? time : +$('end').value;
    const n = {
      ...selected,
      id: selected?.id ?? crypto.randomUUID(),
      time,
      end,
      side: +$('side').value,
      kind,
      instrument: $('instrument').value,
      sourceId: 'manual',
      phrase: selected?.phrase ?? 'manual',
      intensity: selected?.intensity ?? 1,
      brake: kind === 'hold' && $('brake').checked,
      direction: (+$('direction').value * Math.PI) / 180,
    };
    n.visual = { flow: 'slalom', hold: n.brake ? 'airbrake' : 'boost', tap: 'drone', cut: 'barrier' }[kind];
    if ((selected && locked(selected)) || locked(n)) return msg('Passage verrouillé');
    if (kind === 'flow' && path.length < 2) return msg('Dessine la trajectoire dans la zone violette');
    if (kind === 'flow')
      n.path = path.map(({ x, y, u }, i) => ({ x, y, time: time + (end - time) * (u ?? i / (path.length - 1)) }));
    else delete n.path;
    const list = notes
      .filter(a => a !== selected)
      .concat(n)
      .sort((a, b) => a.time - b.time);
    const problem = checkDeck(list, solo, book.duration);
    if (problem) return msg(problem);
    notes = list;
    selected = n;
    save();
  };
  $('testDeck').onclick = () => {
    const [start, end] = range();
    box.close();
    studio.close();
    play({ notes, start, end, difficulty, solo, back: display });
  };
  $('exportFlight').onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(
      new Blob(
        [
          JSON.stringify({
            version: 1,
            mode: 'cockpit',
            sha256: book.sha256,
            difficulty,
            solo,
            notes,
            locks,
            resonance: book.resonance,
          }),
        ],
        { type: 'application/json' }
      )
    );
    a.download = 'boss1-' + difficulty + '-' + $('arrangement').value + '.cockpit.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  box.oncancel = () => box.remove();
  box.querySelector('form').onsubmit = () => box.remove();
  load();
  box.showModal();
}
