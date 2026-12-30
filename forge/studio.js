import { workshop } from './titan.js';
import { Casting, master, choices, modes, verbs } from './score.js';
import { outputTime } from '../sync.js';
import { release } from '../release.js';
const key = 'rift.titan.1';
function read() {
  try {
    return JSON.parse(localStorage.getItem(key) || '[]').filter(a => a.master === master && a.version === 1);
  } catch {
    return [];
  }
}
function name(a) {
  return (
    modes[a.mode] +
    ' · ' +
    choices.map(c => c.options[a.prefs[c.key]]).join(' / ') +
    ' · ' +
    a.grades.filter(q => q === 2).length +
    ' parfaits'
  );
}
export async function studio({ audio, clock, pulse, load, leave }) {
  const screen = document.createElement('div');
  screen.id = 'foundry';
  screen.innerHTML =
    '<canvas></canvas><div class="forgeTop"></div><div class="forgeFoot"></div><div class="forgePanel">Préparation de la forge…</div>';
  document.body.append(screen);
  const $ = q => screen.querySelector(q),
    canvas = $('canvas'),
    panel = $('.forgePanel'),
    top = $('.forgeTop'),
    foot = $('.forgeFoot');
  let model,
    run,
    mode = 1,
    state = 'menu',
    raf,
    paused = 0,
    replay = null,
    rotation,
    previewTime = 0,
    liveAt = 0,
    warning = '',
    lastFrame = 0;
  const history = read();
  const unlocked = () => history.some(a => a.grades.filter(q => q === 2).length >= 10);
  const abort = new AbortController();
  const btn = (id, label, primary = false) =>
    '<button id="' + id + '" ' + (primary ? 'class="ember"' : '') + '>' + label + '</button>';
  function stop() {
    cancelAnimationFrame(raf);
    clock.pause();
    rotation = null;
  }
  function exit() {
    stop();
    abort.abort();
    model?.dispose();
    screen.remove();
    leave();
  }
  let music;
  try {
    const [book, track] = await Promise.all([fetch('tracks/boss1/flight.json').then(r => r.json()), load()]);
    if (track.level.audio.sha256 !== master || book.sha256 !== master) throw Error('Master de Boss 1 incompatible');
    music = track.music;
    model = await workshop(canvas, book.mix);
  } catch (e) {
    exit();
    throw e;
  }
  const click = audio.createBuffer(1, Math.floor(audio.sampleRate * 0.065), audio.sampleRate);
  const samples = click.getChannelData(0);
  for (let i = 0; i < samples.length; i++) {
    const t = i / audio.sampleRate;
    samples[i] = 0.16 * ((Math.random() - 0.5) * Math.exp(-160 * t) + 0.45 * Math.sin(2420 * t) * Math.exp(-78 * t));
  }
  function feedback(n) {
    pulse(n.kind === 'ignite' ? [22, 45, 33] : n.kind === 'weld' ? [7, 22, 10] : n.kind === 'open' ? 17 : 8);
    if (clock.effects && n.kind !== 'weld') {
      const s = audio.createBufferSource();
      s.buffer = click;
      s.connect(clock.fx);
      s.start();
    }
  }
  const time = stamp => outputTime(audio, stamp) - clock.origin;
  function menu() {
    stop();
    state = 'menu';
    top.innerHTML = foot.innerHTML = '';
    panel.hidden = false;
    panel.innerHTML =
      '<small>RIFT　 /　 FORGE　 ·　 ' +
      release +
      '</small><h2>Le Cœur du titan</h2><p>Boss 1　 ·　 2 min 27　 ·　 MaDeC</p><p>Quand la pièce rejoint son empreinte, touche n’importe où. Suis ensuite les indications pour orienter, souder et déployer. Au drop, touche pour activer le cœur.</p><div class="temper">' +
      modes.map((m, i) => btn('d' + i, m, i === mode)).join('') +
      '</div><p id="fgrules"></p><div>' +
      btn('fgback', 'Accueil') +
      btn('fgcollection', 'Galerie · ' + history.length) +
      btn('fgcast', 'Forger', true) +
      '</div>';
    function select(i) {
      mode = i;
      modes.forEach((_, k) => $('#d' + k).classList.toggle('ember', i === k));
      $('#fgrules').textContent = [
        'Aide automatique en cas d’écart.',
        'Gestes simples et maintiens.',
        'Contretemps et gravures supplémentaires.',
        'Deux mains pour les doubles verrous et les fusions accompagnées.',
      ][mode];
    }
    select(mode);
    modes.forEach((_, k) => ($('#d' + k).onclick = () => select(k)));
    $('#fgcast').onclick = () => begin(null);
    $('#fgcollection').onclick = () => gallery(history[0]);
    $('#fgback').onclick = exit;
    run = new Casting(mode);
    model.draw(run, 1.3);
  }
  function restore(a) {
    const g = new Casting(a.mode);
    g.prefs = { ...a.prefs };
    g.unlocked = Object.values(a.prefs).includes(2);
    g.notes.forEach((n, i) => {
      n.quality = a.grades[i];
      n.at = n.end;
    });
    return g;
  }
  function gallery(a) {
    stop();

    state = 'gallery';
    panel.hidden = !!a;
    if (!a) {
      panel.innerHTML =
        '<h2>Galerie</h2><p>Termine Boss 1 pour conserver ta première œuvre sur cet appareil.</p>' +
        btn('fgreturn', 'Retour');
      $('#fgreturn').onclick = menu;
      return;
    }
    top.innerHTML =
      btn('fgreturn', 'Forge') +
      '<select aria-label="Œuvre exposée" id="fgworks">' +
      history
        .map((item, i) => '<option value="' + i + '">N° ' + (history.length - i) + ' · ' + name(item) + '</option>')
        .join('') +
      '</select>' +
      btn('fgphoto', 'Photo');
    $('#fgreturn').onclick = menu;
    $('#fgworks').value = history.indexOf(a);
    $('#fgworks').onchange = e => gallery(history[+e.target.value]);
    run = restore(a);
    previewTime = 147;
    liveAt = performance.now();
    foot.innerHTML =
      '<span id="caption"></span><div>' +
      btn('fgless', '−') +
      btn('fgmore', '+') +
      btn('fgcompare', 'Comparer') +
      btn('fglisten', 'Revivre', true) +
      '</div>';
    $('#caption').textContent = warning || name(a) + ' · Glisse pour tourner';
    $('#fglisten').onclick = () => begin(a);
    $('#fgmore').onclick = () => model.zoom(1.16);
    $('#fgless').onclick = () => model.zoom(0.86);
    $('#fgphoto').onclick = () => {
      model.draw(run, previewTime, true, second);
      const link = document.createElement('a');
      link.download = 'Titan-' + a.date + '.png';
      link.href = canvas.toDataURL();
      link.click();
    };
    $('#fgcompare').disabled = history.length < 2;
    let second = null;
    $('#fgcompare').onclick = () => {
      if (second) {
        second = null;
        $('#caption').textContent = name(a);
        $('#fgcompare').textContent = 'Comparer';
        return;
      }
      second = restore(history[a === history[0] ? 1 : 0]);
      $('#caption').textContent =
        (innerWidth > innerHeight ? 'À gauche, sélection · À droite, ' : 'En haut, sélection · En bas, ') +
        (a === history[0] ? 'précédente' : 'plus récente');
      $('#fgcompare').textContent = 'Solo';
    };
    function animate(now) {
      previewTime = 147 + (now - liveAt) / 1000;
      if (now - lastFrame > 32) {
        model.draw(run, previewTime, true, second);
        lastFrame = now;
      }
      raf = requestAnimationFrame(animate);
    }
    raf = requestAnimationFrame(animate);
  }
  async function begin(a, resume = false) {
    stop();
    panel.hidden = true;
    state = 'starting';
    await audio.resume();
    if (!resume) {
      replay = a;
      paused = -1;
      run = a ? restore(a) : new Casting(mode, feedback);
      model.reset();
      if (!a) run.unlocked = unlocked();
    }
    top.innerHTML =
      '<b>FORGE　 /　 ' + (a ? 'RELECTURE' : modes[mode]) + '</b><span id="fgcount"></span>' + btn('fgfreeze', 'Pause');
    $('#fgfreeze').onclick = pause;
    foot.innerHTML = '<strong></strong><div class="heat"><i></i></div><span></span>';
    clock.play(music, paused);
    state = 'playing';
    frame();
  }
  function pause() {
    if (state !== 'playing') return;
    paused = Math.min(music.duration - 0.02, time());
    stop();
    run.pause();
    state = 'paused';
    panel.hidden = false;
    panel.innerHTML =
      '<small>FORGE　 /　 BOSS 1</small><h2>Pause</h2><div>' +
      btn('fgquit', 'Sortir') +
      btn('fgagain', 'Recommencer') +
      btn('fgresume', 'Reprendre', true) +
      '</div>';
    $('#fgquit').onclick = () => (replay ? gallery(replay) : menu());
    $('#fgagain').onclick = () => begin(replay);
    $('#fgresume').onclick = () => begin(replay, true);
  }
  function finish() {
    stop();
    state = 'finished';
    if (replay) return gallery(replay);
    const a = run.save();
    history.unshift(a);
    const reward = unlocked() && !run.unlocked ? 'Or rose et jade débloqués pour tes prochaines œuvres. ' : '';
    try {
      localStorage.setItem(key, JSON.stringify(history));
    } catch {
      warning = 'Stockage plein · œuvre temporaire';
    }
    panel.hidden = false;
    panel.innerHTML =
      '<small>FORGE　 /　 ' +
      modes[mode] +
      '</small><h2>Le titan s’éveille</h2><p>' +
      name(a) +
      '</p><p>' +
      reward +
      (warning || 'Œuvre n° ' + history.length + ' conservée sur cet appareil') +
      '</p><div>' +
      btn('fghome', 'Accueil') +
      btn('fgagain', 'Rejouer') +
      btn('fgsee', 'Observer en 3D', true) +
      '</div>';
    $('#fghome').onclick = exit;
    $('#fgagain').onclick = () => begin(null);
    $('#fgsee').onclick = () => gallery(a);
  }
  function frame() {
    const t = time(),
      v = t - Number(document.getElementById('visual').value) / 1000;
    if (!replay) run.update(t - inputDelay());
    model.draw(run, v);
    const c = choices.find(q => v >= q.time && v < q.end);
    const next = run.notes.find(n => n.quality == null && n.held == null);
    const hold = run.notes.find(n => n.held != null && n.quality == null);
    const n = hold && (!next || next.time - v > 0.85) ? hold : next;
    const recent = run.last;
    let action = '',
      detail = '',
      progress = 0;
    if (replay) {
      action = 'Le Cœur du titan';
      detail = name(replay);
    } else if (c) {
      action = '‹ ' + c.options[0] + '　 ·　 ' + c.options[1] + ' ›';
      detail = 'Balaye vers ton choix' + (run.unlocked ? ' · ↑ ' + c.options[2] : '') + ' / ' + c.options[run.prefs[c.key]];
      progress = (v - c.time) / (c.end - c.time);
    } else if (n && n.time - v < 1.65) {
      const held = n.held != null;
      action = held
        ? n.resume
          ? 'Reprends le maintien'
          : 'Maintiens'
        : verbs[n.kind] + (n.kind === 'turn' ? (n.dir > 0 ? '　→' : '　←') : n.kind === 'open' ? '　↑' : '');
      detail = held
        ? 'Soudure en cours'
        : n.kind === 'turn'
          ? 'Glisse dans le sens indiqué'
          : n.kind === 'open'
            ? 'Balaye vers le haut'
            : n.kind === 'weld'
              ? 'Pose et garde le doigt'
              : n.kind === 'twin'
                ? 'Un doigt de chaque côté'
                : n.kind === 'ignite'
                  ? 'Touche sur le drop'
                  : 'Touche quand les bords se rejoignent';
      if (hold && !held) detail = 'Maintiens et touche avec l’autre main';
      progress = held ? (v - n.time) / (n.end - n.time) : 1 - (n.time - v) / 1.65;
    } else if (!n) {
      action = 'Le Cœur du titan';
      detail = 'Éveil';
    } else action = 'Prépare la pièce';
    if (recent && v - recent.at < 0.5 && v - recent.at >= 0 && !c)
      detail = ['Forme brute', 'Assemblé', 'Parfait　✦'][recent.quality];
    foot.querySelector('strong').textContent = action;
    foot.querySelector('span').textContent = detail;
    foot.querySelector('i').style.transform = 'scaleX(' + Math.min(1, Math.max(0, progress)) + ')';
    $('#fgcount').textContent = run.notes.filter(n => n.quality != null && n.time <= t).length + ' / ' + run.notes.length;
    if (t >= music.duration) finish();
    else raf = requestAnimationFrame(frame);
  }
  const inputDelay = () => Number(document.getElementById('delay').value) / 1000;
  for (const op of ['down', 'move', 'up', 'cancel'])
    canvas.addEventListener('pointer' + op, e => {
      if (op === 'down' && e.isTrusted) canvas.setPointerCapture(e.pointerId);
      if (state === 'gallery') {
        if (op === 'down') rotation = e;
        if (op === 'move' && rotation) {
          model.rotate((e.clientX - rotation.clientX) * 0.012, (e.clientY - rotation.clientY) * 0.012);
          rotation = e;
        }
        if (op === 'up' || op === 'cancel') rotation = null;
      } else if (state === 'playing' && !replay)
        run.input(op, e.pointerId, e.clientX / innerWidth, e.clientY / innerHeight, time(e.timeStamp) - inputDelay());
    });
  const opts = { signal: abort.signal };
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) pause();
    },
    opts
  );
  audio.addEventListener(
    'statechange',
    () => {
      if (audio.state !== 'running') pause();
    },
    opts
  );
  window.addEventListener(
    'keydown',
    e => {
      if (e.key === 'Escape') pause();
    },
    opts
  );
  menu();
}
