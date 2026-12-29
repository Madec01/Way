import { analyse } from './analysis.js';
import { chart } from './orbs.js';
const $ = id => document.getElementById(id);
const sort = (a, b) => a.time - b.time;
const round = n => Math.round(n * 1000) / 1000;
const clamp = (v, min, max) => Math.max(min, Math.min(v, max));
export function validateNotes(notes, duration) {
  const ends = new Map();
  for (const n of notes) {
    if (
      !n ||
      ![-1, 1].includes(n.side) ||
      !['tap', 'cut', 'hold'].includes(n.kind) ||
      ![n.time, n.end].every(Number.isFinite) ||
      n.time < 0 ||
      n.end > duration + 0.001 ||
      n.time > n.end ||
      (n.kind !== 'hold' && n.end !== n.time)
    )
      return 'Geste invalide ou hors du morceau.';
    if (n.path && (![1, 2, 3].includes(n.waves ?? 1) || n.kind !== 'hold' || n.end - n.time < 1.19 + (n.waves ?? 1) * 0.5))
      return 'Allonge le ruban ou réduis ses ondulations.';
    if (n.kind === 'hold' && n.end - n.time < 0.249) return 'Maintien trop court.';
    if (n.time - (ends.get(n.side) ?? -1) < 0.35)
      return 'À ' + n.time + ' s, rapprochement excessif sur le même pouce. Laisse au moins 350 ms.';
    ends.set(n.side, n.end);
  }
  return '';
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
export function atelier({ audio, clock, heard, boss, launch }) {
  const dialog = $('studio'),
    canvas = $('wave'),
    c = canvas.getContext('2d');
  let music,
    analysis,
    file,
    notes,
    selected,
    peaks,
    project = '',
    history = [],
    cursor = 0,
    zoom = 8,
    left = 0,
    playing = false,
    frameId,
    a = 0,
    b = 30,
    drag,
    dirty = false;
  const message = (text, error = false) => {
    $('message').textContent = text;
    $('message').classList.toggle('error', error);
  };
  const guard =
    fn =>
    async (...args) => {
      try {
        await fn(...args);
      } catch (e) {
        message(e.message || 'Opération impossible.', true);
      }
    };
  function settings() {
    $('durationRow').hidden = !['hold', 'trace'].includes($('kind').value);
    $('wavesRow').hidden = $('kind').value !== 'trace';
  }
  $('kind').onchange = settings;
  function select(n) {
    selected = n;
    for (const id of ['editNote', 'copy', 'remove']) $(id).disabled = !n;
    if (n) {
      $('kind').value = n.path ? 'trace' : n.kind;
      $('side').value = n.side;
      if (n.kind === 'hold') $('duration').value = round(n.end - n.time);
      $('waves').value = n.waves ?? (n.end - n.time > 2.6 ? 2 : 1);
      cursor = n.time;
    }
    settings();
  }
  function status() {
    const warning = validateNotes(notes, music.duration);
    $('meta').textContent = notes.length + ' gestes · ≈ ' + Math.round(analysis.bpm) + ' BPM · ' + music.duration.toFixed(1) + ' s';
    $('markA').textContent = 'A ' + a.toFixed(2);
    $('markB').textContent = 'B ' + b.toFixed(2);
    $('undo').disabled = !history.length;
    message(
      warning ||
        (selected
          ? 'Sélection à ' + selected.time + ' s · Modifie les champs puis touche Modifier.'
          : 'Prêt · ' + (dirty ? 'Modifications non enregistrées' : 'Sélectionne un geste ou place la tête de lecture.')),
      !!warning
    );
    draw();
  }
  function draw() {
    if (!dialog.open || !music) return;
    const w = canvas.clientWidth,
      h = canvas.clientHeight,
      scale = Math.min(devicePixelRatio, 2);
    if (canvas.width !== Math.round(w * scale) || canvas.height !== Math.round(h * scale)) {
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
    }
    c.setTransform(scale, 0, 0, scale, 0, 0);
    c.fillStyle = '#0a1930';
    c.fillRect(0, 0, w, h);
    if (!drag) left = clamp(cursor - zoom * 0.33, 0, Math.max(0, music.duration - zoom));
    const X = t => ((t - left) * w) / zoom;
    const bar = (x, y, width, height, color) => {
      c.fillStyle = color;
      c.fillRect(x, y, width, height);
    };
    if ($('loop').checked) bar(X(a), 0, X(b) - X(a), h, '#a969ff22');
    c.font = '12px system-ui';
    for (const t of analysis.beats) if (t >= left && t < left + zoom) bar(X(t), 0, 1, h, '#446287');
    for (const t of analysis.accents)
      if (t.time >= left && t.time < left + zoom) bar(X(t.time), h * 0.49, 1, -h * 0.13 * t.strength, '#fed86a');
    const step = zoom <= 4 ? 0.5 : Math.ceil((zoom * 75) / w);
    for (let t = Math.ceil(left / step) * step; t < left + zoom; t += step) {
      c.fillStyle = '#b9daef';
      c.fillText(t + 's', X(t) + 3, 13);
    }
    for (let i = 0; i < w; i++) {
      const ix = Math.floor((left + (i * zoom) / w) * 250);
      let max = 0;
      for (let j = 0; j <= (zoom * 250) / w; j++) max = Math.max(max, peaks[ix + j] || 0);
      const r = max * h * 0.16;
      bar(i, h * 0.3 - r, 1, 2 * r, '#52dccc');
    }
    for (const [side, label] of [
      [-1, 'G'],
      [1, 'D'],
    ]) {
      const y = h * (side < 0 ? 0.625 : 0.87);
      bar(0, y, w, 1, '#365173');
      for (const n of notes) {
        if (n.side !== side || n.end < left || n.time > left + zoom) continue;
        const x = X(n.time),
          color = n.path ? '#ca86ff' : n.kind === 'hold' ? '#ffbf6a' : n.kind === 'tap' ? '#61faff' : '#ff6579';
        bar(x, y - 4, X(n.end) - x, 8, color);
        c.beginPath();
        c.arc(x, y, 10, 0, Math.PI * 2);
        c.fillStyle = color;
        c.fill();
        if (n === selected) {
          c.lineWidth = 3;
          c.strokeStyle = 'white';
          c.stroke();
        }
        c.fillStyle = '#061425';
        c.fillText(n.path ? '~' : n.kind === 'cut' ? 'X' : n.kind === 'hold' ? 'H' : '●', x - 4, y + 4);
      }
      c.fillStyle = 'white';
      c.fillText(label, 4, y + 4);
    }
    bar(X(cursor) - 1, 0, 2, h, 'white');
    $('scrub').value = cursor;
    if (document.activeElement !== $('at')) $('at').value = round(cursor);
  }
  function seek(t) {
    cursor = clamp(t, 0, music.duration);
    draw();
  }
  function stop() {
    if (playing) {
      cursor = clamp(heard(), 0, music.duration);
      clock.pause();
    }
    playing = false;
    cancelAnimationFrame(frameId);
    $('playback').textContent = 'Écouter';
    $('playback').classList.remove('on');
    draw();
  }
  function loop() {
    if (!playing) return;
    cursor = Math.max(0, heard());
    if ($('loop').checked && cursor >= b) {
      clock.play(music, a);
      cursor = a;
    }
    if (cursor >= music.duration) return stop();
    draw();
    frameId = requestAnimationFrame(loop);
  }
  $('playback').onclick = async () => {
    if (playing) return stop();
    await audio.resume();
    if (!dialog.open) return;
    if ($('loop').checked && (cursor < a || cursor >= b)) cursor = a;
    if (cursor >= music.duration) cursor = 0;
    clock.play(music, cursor);
    playing = true;
    $('playback').textContent = 'Pause';
    $('playback').classList.add('on');
    loop();
  };
  function snap(t) {
    const mode = $('snap').value;
    let best = t,
      gap = 0.21;
    function test(u) {
      if (Math.abs(t - u) < gap) {
        gap = Math.abs(t - u);
        best = u;
      }
    }
    if (mode === 'accents') for (const p of analysis.accents) test(p.time);
    else if (mode !== 'free')
      analysis.beats.forEach((v, i) => {
        test(v);
        if (mode === 'half' && i) test((v + analysis.beats[i - 1]) / 2);
      });
    return round(clamp(best, 0, music.duration));
  }
  function remember() {
    history.push(structuredClone(notes));
    if (history.length > 60) history.shift();
    dirty = true;
  }
  function change(list, n = null) {
    remember();
    notes = list.sort(sort);
    select(n);
    status();
  }
  function put(t, side, replace) {
    const kind = $('kind').value,
      trace = kind === 'trace',
      time = snap(t);
    const end = round(time + (['hold', 'trace'].includes(kind) ? Number($('duration').value) : 0));
    const n = { kind: trace ? 'hold' : kind, path: trace, time, end, side, waves: Number($('waves').value) };
    if (!Number.isFinite(time) || end > music.duration || end < time) return message('Vérifie la position et la durée.', true);
    const wasPlaying = playing,
      now = cursor;
    change([...notes.filter(v => v !== replace), n], n);
    if (wasPlaying) cursor = now;
  }
  $('add').onclick = () => put(Number($('at').value), Number($('side').value));
  $('editNote').onclick = () => put(Number($('at').value), Number($('side').value), selected);
  $('copy').onclick = () => put(selected.end + 0.5, selected.side);
  $('remove').onclick = () => change(notes.filter(n => n !== selected));
  $('undo').onclick = () => {
    if (history.length) {
      notes = history.pop();
      dirty = true;
      select(null);
      status();
    }
  };
  $('clear').onclick = () => change([]);
  $('generate').onclick = () => {
    const list = [];
    let prev = -1;
    for (const p of analysis.accents) {
      if (p.time < 1.5 || p.time > music.duration - 0.4 || p.strength < 0.35 || p.time - prev < 0.48) continue;
      list.push({
        time: p.time,
        end: p.time,
        side: list.length % 2 ? 1 : -1,
        kind: p.strength > 0.8 && list.length % 3 === 2 ? 'cut' : 'tap',
        path: false,
      });
      prev = p.time;
    }
    change(list);
  };
  for (const side of [-1, 1])
    $(side < 0 ? 'leftPad' : 'rightPad').onpointerdown = e => {
      e.preventDefault();
      put(playing ? heard(e.timeStamp) : cursor, side);
    };
  $('at').onchange = () => {
    const t = Number($('at').value);
    stop();
    seek(t);
  };
  $('scrub').oninput = e => {
    const t = Number(e.target.value);
    stop();
    select(null);
    seek(t);
  };
  $('zoomIn').onclick = () => {
    zoom = Math.max(1, zoom / 2);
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
      if (selected.time + delta < 0 || selected.end + delta > music.duration) return;
      remember();
      selected.time = round(selected.time + delta);
      selected.end = round(selected.end + delta);
      cursor = selected.time;
      notes.sort(sort);
      status();
    };
  $('markA').onclick = () => {
    if (cursor >= b - 0.25) return message('A doit précéder B.', true);
    a = cursor;
    status();
  };
  $('markB').onclick = () => {
    if (cursor <= a + 0.25) return message('B doit suivre A.', true);
    b = cursor;
    status();
  };
  $('loop').onchange = draw;
  canvas.onpointerdown = e => {
    stop();
    const rect = canvas.getBoundingClientRect(),
      y = (e.clientY - rect.top) / rect.height,
      t = left + ((e.clientX - rect.left) * zoom) / rect.width;
    const n =
      y > 0.49 ? notes.filter(n => n.side === (y < 0.75 ? -1 : 1)).sort((a, b) => Math.abs(a.time - t) - Math.abs(b.time - t))[0] : null;
    const hit = n && (Math.abs(n.time - t) * rect.width) / zoom < 18 ? n : null;
    drag = { x: e.clientX, hit, origin: hit ? hit.time : t, span: hit ? hit.end - hit.time : 0 };
    canvas.setPointerCapture(e.pointerId);
    select(hit);
    seek(hit ? hit.time : snap(t));
    status();
  };
  canvas.onpointermove = e => {
    if (!drag || Math.abs(e.clientX - drag.x) < 4) return;
    const t = clamp(snap(drag.origin + ((e.clientX - drag.x) * zoom) / canvas.clientWidth), 0, music.duration - drag.span);
    if (drag.hit) {
      if (!drag.moved) remember();
      drag.moved = true;
      drag.hit.time = t;
      drag.hit.end = round(t + drag.span);
    }
    seek(t);
  };
  canvas.onlostpointercapture = () => {
    drag = null;
    notes.sort(sort);
    status();
  };
  function init(buffer, source, data, key) {
    stop();
    music = buffer;
    file = source;
    project = key;
    analysis = analyse(music);
    const channel = music.getChannelData(0);
    peaks = new Float32Array(Math.ceil(music.duration * 250));
    for (let i = 0; i < channel.length; i += 3) {
      const k = Math.floor((i * 250) / music.sampleRate);
      peaks[k] = Math.max(peaks[k], Math.abs(channel[i]));
    }
    notes = data.notes;
    history = [];
    dirty = false;
    $('name').value = data.name;
    $('scrub').max = music.duration;
    $('loop').checked = false;
    cursor = a = 0;
    b = music.duration;
    zoom = Math.min(8, b);
    select(null);
    status();
  }
  function data() {
    return { version: 1, name: $('name').value.trim() || 'Sans titre', notes };
  }
  $('name').oninput = () => (dirty = true);
  function proceed() {
    return !dirty || confirm('Quitter ce niveau sans enregistrer les changements ?');
  }
  async function list() {
    const sel = $('projects');
    sel.replaceChildren(new Option('Boss 1 · original', ''));
    if (project === 'new') sel.add(new Option('Nouvel audio', 'new'));
    for (const id of await storage()) sel.add(new Option(id, id));
    sel.value = project;
  }
  $('projects').onchange = guard(async () => {
    const id = $('projects').value;
    $('projects').value = project;
    if (id === project || !proceed()) return;
    if (!id) init(boss, null, { name: 'Boss 1', notes: chart() }, '');
    else {
      const saved = await storage(id);
      init(saved.file ? await audio.decodeAudioData(await saved.file.arrayBuffer()) : boss, saved.file, saved.data, id);
    }
    await list();
  });
  $('save').onclick = guard(async () => {
    const id = data().name;
    if (id === 'new') throw Error('Choisis un autre titre.');
    if (id !== project && (await storage()).includes(id) && !confirm('Remplacer le niveau enregistré ?')) return;
    await storage(id, { file, data: data() });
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
    message('Analyse du morceau…');
    const buffer = await audio.decodeAudioData(await f.arrayBuffer());
    init(buffer, f, { name: f.name.replace(/\.[^.]*$/, ''), notes: [] }, 'new');
    dirty = true;
    await list();
    message('Audio prêt. Enregistre tes gestes ou utilise Générer.');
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
    if (obj.version !== 1 || !Array.isArray(obj.notes)) throw Error('Partition RIFT attendue.');
    const list = obj.notes.map(({ time, end, side, kind, path, waves }) => ({ time, end, side, kind, path: !!path, waves })).sort(sort);
    const issue = validateNotes(list, music.duration);
    if (issue) throw Error(issue);
    change(list);
    $('name').value = obj.name || 'Import';
  });
  function test(whole) {
    stop();
    const from = whole ? 0 : $('loop').checked ? a : cursor,
      to = whole ? Math.min(music.duration, (notes.at(-1)?.end ?? 0) + 0.8) : $('loop').checked ? b : Math.min(music.duration, from + 12);
    const group = notes.filter(n => n.time >= from - 0.002 && n.time < to);
    const issue = validateNotes(group, music.duration);
    if (issue || !group.length) return message(issue || 'Aucun geste dans ce passage.', true);
    dialog.close();
    launch({
      music,
      beats: analysis.beats,
      notes: group,
      start: from,
      end: Math.max(to, group.at(-1).time + 0.35, ...group.map(n => n.end + 0.1)),
      name: data().name,
    });
  }
  $('whole').onclick = () => test(true);
  $('test').onclick = () => test(false);
  $('back').onclick = () => dialog.close();
  dialog.onclose = stop;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && dialog.open) stop();
  });
  window.addEventListener('resize', draw);
  return () => {
    dialog.showModal();
    if (!music) init(boss, null, { notes: chart(), name: 'Boss 1' }, '');
    draw();
    list().catch(() => message('Sauvegarde locale indisponible.', true));
  };
}
