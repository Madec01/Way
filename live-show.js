import {instruments} from './accents.js';
const $ = id => document.getElementById(id);
const clamp = (v, hi = 1) => Math.max(0, Math.min(hi, v));
const colors = ['#ff717f', '#ffca62', '#58fff0', '#80aaff', '#e99aff', '#ff97ca'];
const library = level => 'rift.live.1.' + level.audio.sha256 + '.';
const actions = ['mix', 'focus', 'solo', 'drag', 'space', 'release', 'sweep', 'preset'];

export function liveMenu(level) {
  return (
    '<b id="stageTrack"></b><p>' +
    (level.track === 'boss1'
      ? '6 groupes instrumentaux · 12,4 Mo à la première écoute. Mix reconstitué, niveau plus doux que le master.'
      : level.track === 'finalbattle'
        ? 'Six groupes · Choisis le ZIP Stems original ou les onze MP3. Sans fichiers, le master reste jouable en trois bandes.</p><label class="importLive">Mes 11 stems<input hidden id="localMix" type="file" multiple accept=".mp3,.zip"></label><p id="localCount">'
      : level.track === 'attraction2'
        ? 'Cinq instruments · Choisis le ZIP Stems original ou les cinq MP3. Sans fichiers, le master reste jouable en trois bandes.</p><label class="importLive">Mes 5 stems<input hidden id="localMix" type="file" multiple accept=".mp3,.zip"></label><p id="localCount">'
      : 'Master filtré · Graves, médiums et aigus. Aucun instrument séparé.') +
    '</p>' +
    '<p>Touche pour accentuer, maintiens pour isoler. Glisse en hauteur pour doser. Balaie sur le côté pour relancer le mix ou écarte deux doigts pour l’ouvrir.</p>' +
    '<div class="liveRow"><select id="livePreset" aria-label="Mix"><option value="mix">Mix de départ</option><option value="pulse">Pulsation</option><option value="sky">Envol</option></select><label class="importLive">Importer<input hidden id="liveImport" type="file" accept=".json"></label></div>' +
    '<div class="liveRow"><label><input id="liveSync" type="checkbox" checked> Balayage sur le temps</label><label><input id="liveRec" type="checkbox"> Enregistrer</label></div>'
  );
}
export function performanceOptions(level) {
  $('stageTrack').textContent = level.name || level.track;
  const sel = $('livePreset'),
    rec = $('liveRec'),
    status = $('stageStatus');
  const picker = $('localMix');
  if (picker) picker.onchange = () => $('localCount').textContent = picker.files[0]?.name.toLowerCase().endsWith('.zip') ? 'Archive locale sélectionnée' : picker.files.length + ' / ' + (level.track==='finalbattle'?11:5) + ' pistes locales';
  const key = library(level);
  for (const k of Object.keys(localStorage)
    .filter(k => k.startsWith(key))
    .sort()
    .reverse())
    sel.add(new Option('Prise · ' + new Date(+k.slice(key.length)).toLocaleString('fr-FR'), k));
  sel.onchange = () => {
    rec.disabled = sel.selectedIndex >= 3;
    if (rec.disabled) rec.checked = false;
  };
  $('liveImport').onchange = async e => {
    try {
      const file = e.target.files[0];
      if (!file) return;
      if (file.size > 5000000) throw Error();
      const data = JSON.parse(await file.text());
      if (data.version !== 1 || !data.signature?.startsWith(level.audio.sha256 + '.') || !Array.isArray(data.commands))
        throw Error();
      sel.add(new Option('Lecture · ' + file.name, 'import', false, true));
      sel.take = data;
      sel.onchange();
      status.textContent = '';
    } catch {
      status.textContent = 'Prise incompatible avec ce morceau.';
    }
  };
}

function at(event, t) {
  const a = event.duration ? clamp((t - event.time) / event.duration) : 1;
  return event.values.map((v, i) => event.from[i] + (v - event.from[i]) * a);
}
function clean(e, n, end) {
  if (
    !actions.includes(e.action) ||
    !Number.isFinite(e.time) ||
    e.time < 0 ||
    e.time > end + 0.01 ||
    !Number.isFinite(e.duration) ||
    e.duration < 0 ||
    e.duration > 2 ||
    !Array.isArray(e.values) ||
    e.values.length !== n ||
    !e.values.every(x => Number.isFinite(x) && x >= 0 && x <= 1.35) ||
    !Number.isInteger(e.group) ||
    e.group < -1 ||
    e.group >= n
  )
    throw Error('Commande LIVE invalide');
  return { time: e.time, duration: e.duration, values: e.values, group: e.group, action: e.action };
}
export function scoreLive(data, signature, n, end) {
  if (
    data.version !== 1 ||
    signature !== data.signature ||
    !Array.isArray(data.commands) ||
    !data.commands.length ||
    data.commands.length > 30000
  )
    throw Error('Cette prise requiert le même mix et la même version du morceau.');
  let prev;
  return data.commands.map(raw => {
    const e = clean(raw, n, end);
    if (prev ? e.time < prev.time : e.time !== 0) throw Error('Ordre des gestes invalide.');
    e.from = prev ? at(prev, e.time) : e.values;
    return (prev = e);
  });
}
function layout(w, h, n, i) {
  const cols = w >= h ? 3 : n === 3 ? 1 : 2,
    rows = Math.ceil(n / cols);
  const dx = w / cols,
    dy = (h - 122) / rows;
  return {
    x: dx * (0.5 + (i % cols) + (i >= (rows - 1) * cols ? (cols * rows - n) / 2 : 0)),
    y: 49 + dy * (0.5 + Math.floor(i / cols)) - 8,
    r: Math.max(16, Math.min(dx * 0.23, dy * 0.287, 78)),
  };
}
export class LiveShow {
  static settings() {
    const sel = $('livePreset'),
      preset = sel.value;
    return {
      preset, files: Array.from($('localMix')?.files ?? []),
      sync: $('liveSync').checked,
      record: $('liveRec').checked,
      replay: preset === 'import' ? sel.take : sel.selectedIndex >= 3 ? JSON.parse(localStorage.getItem(preset)) : null,
    };
  }
  constructor(mixer, level, settings, audio) {
    this.mixer = mixer;
    this.level = level;
    this.options = settings;
    this.audio = audio;
    this.ones = mixer.groups.map(() => 1);
    this.hands = new Map();
    if (settings.replay) this.take = scoreLive(settings.replay, mixer.signature, this.ones.length, level.audio.duration);
  }
  restart(tools, control) {
    this.control = control;
    this.replay = !!this.take;
    this.sync = this.options.sync;
    const preset = this.options.preset;
    const values = this.ones.map((_, i) =>
      preset === 'pulse'
        ? i < (this.ones.length === 3 ? 1 : 2)
          ? 1.2
          : 0.36
        : preset === 'sky'
          ? i < (this.ones.length === 3 ? 1 : 2)
            ? 0.23
            : 1.04
          : 1
    );
    this.events = this.take?.slice() || [{ time: 0, values, from: values, group: -1, action: 'preset', duration: 0 }];
    this.base = values;
    this.saved = false;
    tools.innerHTML =
      '<button id="liveReset">Mix initial</button><input id="liveTime" aria-label="Position" type="range" min="0" step=".01"><button id="liveBeat">Sur le temps</button>';
    const slider = $('liveTime');
    slider.max = this.level.audio.duration;
    this.scrub = false;
    slider.oninput = () => (this.scrub = true);
    slider.onchange = () => {
      this.scrub = false;
      control.seek(+slider.value);
    };
    slider.onpointercancel = () => (this.scrub = false);
    $('liveReset').onclick = () => {
      this.replay = false;
      this.clear();
      this.base = this.ones;
      this.send(this.ones, 0.25, 'mix');
    };
    const sync = () => {
      $('liveBeat').setAttribute('aria-pressed', this.sync);
      $('liveBeat').textContent = this.sync ? 'Sur le temps' : 'Libre';
    };
    $('liveBeat').onclick = () => {
      this.sync = !this.sync;
      sync();
    };
    sync();
  }
  index(t) {
    let a = 0,
      b = this.events.length;
    while (b - a > 1) {
      let m = (a + b) >> 1;
      if (this.events[m].time <= t) a = m;
      else b = m;
    }
    return a;
  }
  play(origin, offset) {
    this.origin = origin;
    const i = this.index(offset),
      e = this.events[i];
    if (!this.base || !this.pausedAt || Math.abs(offset - this.pausedAt) > 0.2) this.base = at(e, offset);
    this.pausedAt = null;
    this.mixer.set(at(e, offset), 0);
    this.mixer.play(origin + offset, offset);
    if (e.time + e.duration > offset) this.mixer.set(e.values, e.time + e.duration - offset, origin + offset);
    this.next = i + 1;
    this.schedule();
  }
  schedule() {
    while (this.next < this.events.length && this.events[this.next].time < this.audio.currentTime - this.origin + 0.45) {
      const e = this.events[this.next++];
      this.mixer.set(e.values, e.duration, this.origin + e.time);
    }
  }
  clear() {
    for (const p of this.hands.values()) clearTimeout(p.timer);
    this.hands.clear();
  }
  stop() {
    if (this.hands.size && !this.replay) this.send(this.base, 0.12, 'release');
    this.pausedAt = this.control.now();
    this.clear();
    this.mixer.stop();
  }
  dispose() {
    this.mixer.dispose();
  }
  send(values, duration, action, group = -1, delay = 0) {
    const time = clamp(this.audio.currentTime - this.origin + delay, this.level.audio.duration);
    const i = this.index(time),
      from = at(this.events[i], time);
    // A new gesture after seeking punches in from this point.
    this.events.length = i + 1;
    this.events.push({ time, from, values, duration, action, group });
    this.saved = false;
    this.next = this.events.length;
    this.mixer.set(values, duration, this.origin + time);
  }
  input(op, id, x, y, t, w, h) {
    if (this.replay) return;
    const hands = this.hands,
      groups = this.mixer.groups;
    if (op === 'down') {
      if (hands.size >= 2) return;
      let j = 0,
        d = Infinity;
      groups.forEach((g, i) => {
        const a = layout(w, h, groups.length, i),
          r = Math.hypot(a.x - x, a.y - y);
        if (r < d) {
          j = i;
          d = r;
        }
      });
      const p = { j, x, y, x0: x, y0: y, t, start: this.base[j] };
      hands.set(id, p);
      if (hands.size === 2) {
        const [a, b] = hands.values();
        clearTimeout(a.timer);
        a.duo = b.duo = { d: Math.hypot(a.x - b.x, a.y - b.y), base: this.base };
        this.send(this.base, 0.12, 'release');
        return;
      }
      this.send(
        this.base.map((v, i) => (i === j ? 1.32 : v * 0.76)),
        0.055,
        'focus',
        j
      );
      p.timer = setTimeout(() => {
        p.solo = true;
        this.send(
          this.base.map((v, i) => (i === j ? 1.22 : v * 0.04)),
          0.32,
          'solo',
          j
        );
      }, 270);
      return;
    }
    const p = hands.get(id);
    if (!p) return;
    const dx = x - p.x0,
      dy = y - p.y0;
    p.x = x;
    p.y = y;
    if (op === 'move') {
      if (t - p.last < 0.025) return;
      p.last = t;
      if (p.duo) {
        if (hands.size < 2) return;
        const [a, b] = hands.values(),
          r = (Math.hypot(a.x - b.x, a.y - b.y) - p.duo.d) / (0.52 * Math.min(w, h));
        this.base = p.duo.base.map(v => clamp(r > 0 ? v + (1.25 - v) * r : v * (1 + r), 1.35));
        this.send(this.base, 0.1, 'space');
      } else if (Math.abs(dy) > 9 || p.drag) {
        p.drag = true;
        clearTimeout(p.timer);
        this.base = this.base.map((v, i) => (i === p.j ? clamp(p.start - dy / (Math.min(w, h) * 0.34), 1.35) : v));
        this.send(this.base, 0.075, 'drag', p.j);
      }
      return;
    }
    clearTimeout(p.timer);
    hands.delete(id);
    if (p.duo) return;
    if (Math.abs(dx) > Math.max(38, w * 0.085) && Math.abs(dx) > Math.abs(dy) * 1.6) {
      const now = this.audio.currentTime - this.origin;
      const beat = this.sync ? this.level.beats.find(b => b > now + 0.06) : null;
      const delay = beat && beat - now < 1.4 ? beat - now : 0.09;
      this.send(
        this.base.map(v => v * 0.32),
        Math.min(0.22, delay),
        'sweep',
        p.j
      );
      this.base = this.ones;
      this.send(this.base, 0.12, 'mix', -1, delay);
    } else if (!p.drag) this.send(this.base, 0.21, 'release', p.j, p.solo ? 0 : Math.max(0, 0.14 - (t - p.t)));
  }
  summary() {
    return (
      '<p>' +
      this.title +
      ' · ' +
      (this.events.length - 1) +
      ' transitions</p>' +
      (this.options.record
        ? '<div class="liveRow"><button id="saveLive">Garder la prise</button><button id="exportLive">Exporter JSON</button></div><p>Les prises gardées sont accessibles dans le menu LIVE du morceau.</p>'
        : '')
    );
  }
  bindSummary() {
    if (!this.options.record) return;
    const json = JSON.stringify({
      version: 1,
      signature: this.mixer.signature,
      commands: this.events.map(({ from, ...rest }) => rest),
    });
    $('saveLive').onclick = () => {
      try {
        if (!this.saved) localStorage.setItem(library(this.level) + Date.now(), json);
        this.saved = true;
        $('stageStatus').textContent = 'Prise enregistrée sur cet appareil.';
      } catch {
        $('stageStatus').textContent = 'Stockage plein. Utilise Exporter JSON.';
      }
    };
    $('exportLive').onclick = () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
      a.download = 'RIFT-LIVE-' + this.level.track + '.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 3000);
    };
  }
  frame(c, w, h, t) {
    this.schedule();
    if (!this.scrub) $('liveTime').value = t;
    const m = this.mixer.meters().slice(),
      e = this.events[this.index(t)],
      levels = at(e, t);
    this.title =
      (this.replay ? 'Lecture · ' : this.options.record ? '● REC · ' : '') +
      (this.mixer.stems ? this.ones.length + ' groupes' : 'Master filtré');
    this.message =
      t - e.time < 0.9
        ? { mix: 'Mix ouvert', focus: 'Accent', solo: 'Solo', drag: 'Présence', space: 'Espace', sweep: 'Relance' }[
            e.action
          ] || ''
        : '';
    const symphony=this.level.track==='boss1';
    if(symphony && m.length===6) instruments(t).forEach((peak,i)=>{m[i]=Math.max(m[i],clamp(peak*levels[i]));});
    const power = Math.max(...m);
    const live = m.length === 6 ? m : m.length === 5 ? [m[0],m[1],m[2],m[3],m[2],m[4]] : [m[0], m[0], m[1], m[1], m[2], m[2]];
    const opening = clamp(levels.reduce((a, b) => a + b) / levels.length - 0.86);
    const tilt =
      levels.length === 6 ? (levels[2] + levels[5] - levels[0] - levels[3]) * 0.045 : (levels[2] - levels[0]) * 0.065;
    this.mixer.groups.forEach((g, i) => {
      const a = layout(w, h, m.length, i);
      const wait = (this.mixer.entrances?.[i] ?? 0) - t;
      crystal(
        c,
        a,
        wait > 0 ? g.name + ' · ' + Math.ceil(wait) + ' s' : g.name,
        colors[i],
        m[i],
        levels[i],
        t + i * 2,
        e.group === i ? clamp(1 - (t - e.time) * 2) : 0
      );
    });
    return { symphony, live, power, opening, extra: 0, trance: 0, spin: 0, roll: tilt, dive: 0 };
  }
}
function crystal(c, { x, y, r }, name, color, m, v, t, hit) {
  c.save();
  c.translate(x, y);
  const halo = c.createRadialGradient(0, 0, 0, 0, 0, r * 2.15);
  halo.addColorStop(0, color + 'df');
  halo.addColorStop(0.51, '#020820bc');
  halo.addColorStop(1, '#03081b00');
  c.fillStyle = halo;
  c.fillRect(-r * 2.2, -r * 2.2, r * 4.4, r * 4.4);
  const tau = Math.PI * 2;
  c.strokeStyle = color;
  c.lineWidth = 2;
  c.beginPath();
  c.arc(0, 0, r, -Math.PI / 2, (tau * v) / 1.35 - Math.PI / 2);
  c.stroke();
  c.save();
  c.rotate(t * 0.32);
  for (let i = 0; i < 24; i++) {
    c.rotate(tau / 24);
    c.fillStyle = i % 6 === 0 ? 'white' : color + '99';
    c.fillRect(-0.9, -1.08 * r, 1.8, -(i % 6 === 0 ? 6 : 2 + 4 * m));
  }
  c.restore();
  c.save();
  c.rotate(Math.sin(t * 0.8) * 0.16);
  const size = r * (0.52 + 0.18 * m + 0.14 * hit);
  c.scale(size, size);
  c.globalAlpha = 0.4 + 0.6 * clamp(v);
  for (let i = 0; i < 6; i++) {
    const a = t * 0.56 + (i * tau) / 6,
      b = a + tau / 6;
    if (Math.cos(a + tau / 12) < 0) continue;
    for (const sign of [-1, 1]) {
      c.beginPath();
      c.moveTo(0, sign * 1.14);
      c.lineTo(0.79 * Math.sin(a), 0.16 * Math.cos(a));
      c.lineTo(0.79 * Math.sin(b), 0.16 * Math.cos(b));
      c.closePath();
      const shine = c.createLinearGradient(0, sign, Math.sin(a), 0);
      shine.addColorStop(0, sign < 0 ? 'white' : color);
      shine.addColorStop(1, Math.sin(a + 0.5) * sign > 0.05 ? color : '#140f3c');
      c.fillStyle = shine;
      c.fill();
      c.lineWidth = 0.024;
      c.strokeStyle = '#ffffffad';
      c.stroke();
    }
  }
  c.restore();
  c.font = 'bold ' + Math.round(Math.max(12, Math.min(18, r * 0.4))) + 'px Barlow,sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const label = name + (hit > 0 ? ' ' + Math.round(v * 100) + '%' : '');
  const width = c.measureText(label).width + 18;
  c.translate(0, r + 17);
  c.beginPath();
  c.roundRect(-width / 2, -12, width, 24, 12);
  c.fillStyle = '#060b24ee';
  c.fill();
  c.fillStyle = 'white';
  c.fillText(label, 0, 0);
  c.restore();
}
