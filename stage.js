import { keepScreenAwake } from './screen-awake.js';
import { release } from './release.js';
import { drawFigure } from './flight-tricks.js';
import { RhythmFlight } from './rhythm-flight.js';
import { validateFlight } from './flight-path.js';
import { outputTime } from './sync.js';
import { shipPreview } from './pilot-ship.js';
import { liveMenu, LiveShow, performanceOptions } from './live-show.js';

const $ = id => document.getElementById(id);
const modes = { accessible: 'Accessible', normal: 'Normal', expert: 'Expert', rift: 'RIFT' };
const profiles = { direct: 'Direct', arcade: 'Arcade', assisted: 'Assisté' };
const hints = {
  direct: 'Glisse pour déplacer le vaisseau. Relâche pour le stabiliser.',
  arcade: 'Pose le pouce, puis décale-le pour virer. Maintiens pour continuer, relâche pour stabiliser.',
  assisted: 'Même geste qu’en Arcade, avec une légère correction vers la courbe pendant le virage.',
};
const colors = ['#55efff', '#ff7ba6', '#ffd873', '#8bffac'];
const get = (key, def) => localStorage.getItem('stage.' + key) ?? def;
const put = (key, v) => localStorage.setItem('stage.' + key, v);
const fmt = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
const text = (id, value) => {
  const node = $(id);
  if (node.textContent !== value) node.textContent = value;
};
const grade = q => (q >= 0.975 ? 'S+' : q >= 0.9 ? 'S' : q >= 0.8 ? 'A' : q >= 0.65 ? 'B' : 'C');
const recordKey = difficulty => 'flight.boss1.v2.' + difficulty;
function best(difficulty) {
  try {
    return JSON.parse(get(recordKey(difficulty), 'null'));
  } catch {
    return null;
  }
}

export function experiences({ audio, clock, render, prepareGame, paceFrame, pulse, current, stop, enter, leave, boss }) {
  const card = $('stageCard'),
    stage = $('stage'),
    canvas = $('surface'),
    ctx = canvas.getContext('2d', { alpha: true });
  let kind,
    status = 'closed',
    level,
    music,
    duration,
    origin,
    offset = 0,
    raf,
    abort,
    game,
    world,
    show,
    stats,
    settings,
    chart,
    masterGain,
    transport;
  let frameTime, visualDelay, inputDelay;
  const songTime = stamp => outputTime(audio, stamp) - origin;
  const caption = () => (kind === 'chrono' ? 'CHRONOFALL' : kind === 'pilot' ? 'FLIGHT' : 'LIVE');
  function dialog(head, body, buttons) {
    card.dataset.mode = kind;
    card.innerHTML =
      '<div class="stageKicker">RIFT <em>/</em> ' +
      caption() +
      '</div><h2>' +
      head +
      '</h2>' +
      body +
      '<div class="stageActions">' +
      buttons +
      '</div><p role="status" id="stageStatus"></p>';
    if (!card.open) card.showModal();
    card.scrollTop = 0;
  }
  function steeringControls() {
    return `<div class="steering">
     <label>Sensibilité <input id="flightSpeed" type="range" min="30" max="200" step="5"><output for="flightSpeed"></output></label>
     <label>Inertie <input id="flightInertia" type="range" min="0" max="100" step="5"><output for="flightInertia"></output></label>
     <small>La sensibilité règle la vitesse en joystick et la distance en Direct. L’inertie adoucit les virages.</small>
    </div>`;
  }
  function bindSteering() {
    const speed = $('flightSpeed'),
      inertia = $('flightInertia');
    // Keep an existing low sensitivity. V57 saved 100 even without a user change.
    speed.value = get('gain58', Math.min(70, Number(get('speed', 100))));
    inertia.value = get('inertia58', 65);
    function apply() {
      settings.sensitivity = +speed.value / 100;
      settings.inertia = +inertia.value / 100;
      if (game) {
        game.settings.sensitivity = settings.sensitivity;
        game.settings.inertia = settings.inertia;
      }
      for (const slider of [speed, inertia]) slider.nextElementSibling.value = slider.value + ' %';
    }
    speed.oninput = inertia.oninput = () => {
      apply();
      put('gain58', speed.value);
      put('inertia58', inertia.value);
    };
    apply();
  }
  function options(edit) {
    status = 'setup';
    ({ level, music } = current());
    if (kind === 'chrono') {
      settings = {};
      dialog(
        'Chronofall · ' + release,
        `
        <div class="chronoBanner"><b>Les toits du temps</b><span>BOSS 1　 /　 30 S</span></div>
        <p>Joue en paysage. Quand le symbole arrive au-dessus du héros, touche le côté qui s’allume.</p>
        <div class="chronoHands"><div>↑　Gauche<small>Saut · Maintiens pour planer</small><small>↓ Glisse vers le bas</small></div><div>✦　Droite<small>Frappe à l’épée</small><small>» Balaie vers la droite</small></div></div>
        <p>◆　Au drop, frappe les deux côtés ensemble.</p>
        <small>Clavier · Espace, ↓, J, → et K</small>`,
        '<button id="stageClose">Retour</button><button class="go" id="stageGo">Courir</button>'
      );
    } else if (kind === 'pilot') {
      dialog(
        'Rhythm Flight · ' + release,
        `
      <div class="flightArt"><canvas id="shipDemo" width="520" height="196"></canvas><div><b>Boss 1</b><small>${edit ? 'Boucle Atelier' : '02:27 · MaDeC'}</small></div></div>
      <p id="controlHint"></p>
      <div class="stageModes" ${edit ? 'hidden' : ''}>${Object.entries(modes)
        .map(([v, n]) => `<button data-flight="${v}">${n}</button>`)
        .join('')}</div>
      <div class="flightSettings rig">
      <label>Pilotage <select id="flightProfile">${Object.entries(profiles)
        .map(([v, n]) => `<option value="${v}">${n}</option>`)
        .join('')}</select></label>
      ${edit ? '' : '<label>Laboratoire <select id="flightLab"><option value="">Vol complet</option><option value="drop">Drop · 15–35 s</option><option value="free">Libre · 15–35 s</option></select></label>'}
      </div>
      <div class="flightSettings rig">
      <label><input id="figures" type="checkbox"> Figures</label><label>Vue <select id="view50"><option value="in">Cockpit</option><option value="out">Poursuite</option></select></label>
      <label><input id="guide" type="checkbox"> Trajectoire</label>
      </div>
      <details><summary>Réglages de vol</summary>
      ${steeringControls()}
      <div class="flightSettings rig">
      <label>Horizon <select id="motion50"><option value="0">Stable</option><option value="0.45">Souple</option><option value="1">Dynamique</option></select></label>
      <label><input id="invert" type="checkbox"> Inverser haut / bas</label></div></details>
      <div class="flightSettings"><div id="paints">${colors.map((c, i) => `<button data-paint="${c}" style="--paint:${c}" aria-label="Coque ${['cyan', 'rose', 'or', 'jade'][i]}"></button>`).join('')}</div><span id="flightBest"></span></div>`,
        '<button id="stageClose">Retour</button>' +
          (edit ? '' : '<button id="pilotZen">Zen</button>') +
          '<button class="go" id="stageGo">Décoller</button>'
      );
      const paint = get('paint', colors[0]);
      settings = {
        edit,
        difficulty: edit?.difficulty ?? get('flightDiff', modes[level.difficulty] ? level.difficulty : 'normal'),
        color: colors.includes(paint) ? paint : colors[0],
      };
      $('view50').value = get('view50', 'in');
      $('figures').checked = get('figures', '1') === '1';
      const profile = $('flightProfile'),
        lab = $('flightLab');
      profile.value = get('profile60', 'arcade');
      if (!profile.value) profile.value = 'arcade';
      function explain() {
        const free = lab?.value === 'free';
        $('figures').disabled = $('guide').disabled = free;
        $('figures').parentElement.style.display = $('guide').parentElement.style.display = free ? 'none' : '';
        const hint = free && profile.value === 'assisted' ? hints.arcade : hints[profile.value];
        text(
          'controlHint',
          hint +
            (free
              ? ' Vol sans obstacles ni aide.'
              : $('figures').checked
                ? ' Pilote à droite, tape les billes à gauche.'
                : '')
        );
      }
      profile.onchange = $('figures').onchange = explain;
      if (lab)
        lab.onchange = () => {
          explain();
          refresh();
        };
      explain();
      $('guide').checked = get('guide', '1') === '1';
      $('invert').checked = get('invert', '0') === '1';
      $('motion50').value = matchMedia('(prefers-reduced-motion: reduce)').matches
        ? '0'
        : get('flightMotion56', get('flightMotion') === '0' ? '0' : '1');
      function refresh() {
        const record = best(settings.difficulty);
        text(
          'flightBest',
          edit || lab?.value
            ? 'Sans record'
            : record
              ? record.grade + ' · ' + record.score.toLocaleString('fr-FR') + ' pts'
              : 'Premier vol'
        );
        for (const n of card.querySelectorAll('[data-flight]'))
          n.setAttribute('aria-pressed', n.dataset.flight === settings.difficulty);
        for (const n of card.querySelectorAll('[data-paint]'))
          n.setAttribute('aria-pressed', n.dataset.paint === settings.color);
        const c = $('shipDemo').getContext('2d');
        c.clearRect(0, 0, 520, 196);
        shipPreview(c, 298, 91, 254, settings.color, 1.3);
      }
      for (const n of card.querySelectorAll('[data-flight]'))
        n.onclick = () => {
          settings.difficulty = n.dataset.flight;
          refresh();
        };
      for (const n of card.querySelectorAll('[data-paint]'))
        n.onclick = () => {
          settings.color = n.dataset.paint;
          refresh();
        };
      bindSteering();
      refresh();
      if (!edit) $('pilotZen').onclick = () => launch(true);
    } else {
      dialog(
        'Scène libre',
        liveMenu(level),
        '<button id="stageClose">Retour</button><button class="go" id="stageGo">Entrer en scène</button>'
      );
      performanceOptions(level);
    }
    $('stageClose').onclick = close;
    $('stageGo').onclick = () => launch(false);
  }
  async function launch(zen) {
    status = 'loading';
    const token = (abort = new AbortController());
    const progress = s => {
      if (!token.signal.aborted) text('stageStatus', s);
    };
    try {
      progress('Préparation…');
      if (kind === 'live') settings = LiveShow.settings();
      for (const el of card.querySelectorAll('button:not(#stageClose),input,select')) el.disabled = true;
      await audio.resume();
      if (kind === 'chrono') {
        await boss();
        if (token.signal.aborted) return;
        ({ level, music } = current());
        if (level.audio.sha256 !== '22f5de98d67af840e6a48e45cb414f5eda066918774b485cbd56726b73ab44aa')
          throw Error('Master Boss 1 incompatible');
        const [{ Run }, { chronoWorld }] = await Promise.all([import('./chrono/run.js'), import('./chrono/city.js')]);
        if (token.signal.aborted) return;
        settings.Run = Run;
        duration = 30;
        world = chronoWorld(canvas, ctx, level.beats);
      } else if (kind === 'pilot') {
        settings.profile = $('flightProfile').value;
        settings.lab = $('flightLab')?.value;
        if (!settings.lab) put('profile60', settings.profile);
        if (settings.lab) {
          settings.labStart = 15;
          settings.labEnd = 35;
          settings.trials = {};
          settings.free = settings.lab === 'free';
        }
        settings.zen = zen || settings.free;
        settings.figures = $('figures').checked;
        put('figures', +settings.figures);
        settings.cockpit = $('view50').value === 'in';
        settings.motion = +$('motion50').value;
        settings.guide = $('guide').checked;
        settings.invert = $('invert').checked;
        put('view50', $('view50').value);
        put('flightMotion56', settings.motion);
        put('invert', +settings.invert);
        put('guide', +settings.guide);
        if (settings.free) settings.guide = settings.figures = false;
        put('paint', settings.color);
        if (!settings.edit) put('flightDiff', settings.difficulty);
        await boss();
        if (token.signal.aborted) return;
        ({ level, music } = current());
        progress('Construction de la cité…');
        const [{ flightWorld }, structures, book] = await Promise.all([
          import('./flight-world.js'),
          fetch('assets/pilot/structures' + ($('quality').value === 'lite' ? '-lite' : '') + '.json', {
            signal: token.signal,
          }).then(r => r.json()),
          settings.edit ? null : fetch('tracks/boss1/flight.json', { signal: token.signal }).then(r => r.json()),
        ]);
        if (token.signal.aborted) return;
        chart = settings.edit?.chart ?? { ...book, ...book.charts[settings.difficulty] };
        if (chart.sha256 !== level.audio.sha256 || Math.abs(chart.duration - music.duration) > 0.25)
          throw Error('Master incompatible');
        const error = validateFlight(chart, chart.duration);
        if (error) throw Error(error);
        if (settings.free) chart = { ...chart, gates: [] };
        duration = Math.min(settings.edit?.end ?? settings.labEnd ?? chart.duration, music.duration);
        world = flightWorld(canvas, chart, settings.color, structures, settings);
        if (!world) throw Error('Le vol nécessite WebGL 2.');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      } else {
        const { loadLive } = await import('./live-audio.js');
        if (token.signal.aborted) return;
        const mixer = await loadLive(audio, level, music, progress, clock.music, token.signal, settings.files);
        if (token.signal.aborted) {
          mixer.dispose();
          return;
        }
        try {
          show = new LiveShow(mixer, level, settings, audio);
        } catch (e) {
          mixer.dispose();
          throw e;
        }
        duration = music.duration;
      }
      if (token.signal.aborted) return;
      enter();
      stage.hidden = false;
      stage.dataset.mode = kind;
      $('flightDeck').hidden = kind !== 'pilot';
      if (world) text('switchView', settings.cockpit ? 'Poursuite' : 'Cockpit');
      stage.classList.toggle('cockpit', !!world && settings.cockpit);
      $('stageTools').hidden = !show;
      document.body.classList.add('inStage');
      restart();
    } catch (e) {
      if (token.signal.aborted) return;
      if (!stage.hidden) close();
      else if (world) {
        world.dispose();
        world = null;
      }
      options(settings?.edit);
      text('stageStatus', e.message || 'Chargement impossible');
    }
  }
  function restart() {
    if (kind === 'chrono') {
      game = new settings.Run(pulse);
      stats = game.frame(-2.4);
    } else if (kind === 'pilot') {
      game = new RhythmFlight(chart, { ...settings, vibrate: pulse });
      stats = { score: 0, combo: 0, power: 0, accuracy: 0 };
    } else show.restart($('stageTools'), { pause, seek, now: () => Math.max(0, songTime()) });
    offset = game ? (settings.edit?.start ?? settings.labStart ?? -2.4) : 0;
    if (game) {
      world.draw(game, offset, innerWidth, innerHeight);
    }
    play(false);
  }
  function play(resume) {
    globalThis.pulseAudio?.silence();
    card.close();
    prepareGame(resume, !!show && level.track === 'boss1');
    inputDelay = +$('delay').value / 1000;
    visualDelay = +$('visual').value / 1000;
    origin = audio.currentTime + 0.065 - offset;
    if (show) show.play(origin, offset);
    else {
      masterGain = audio.createGain();
      masterGain.connect(clock.music);
      const from = Math.max(0, offset),
        when = origin + from;
      masterGain.gain.setValueAtTime(0, when);
      masterGain.gain.linearRampToValueAtTime(1, when + 0.035);
      masterGain.gain.setValueAtTime(1, origin + Math.max(from + 0.035, duration - 0.42));
      masterGain.gain.linearRampToValueAtTime(0, origin + duration);
      transport = audio.createBufferSource();
      transport.buffer = music;
      transport.connect(masterGain);
      transport.start(when, from, duration - from);
    }
    status = 'running';
    keepScreenAwake(true);
    frameTime = 0;
    text('stageBrand', (kind === 'pilot' ? profiles[settings.profile] : caption()) + (game && settings.zen ? ' · ZEN' : ''));
    if (document.hidden || audio.state !== 'running') pause();
    else frame();
  }
  function halt() {
    keepScreenAwake(false);
    cancelAnimationFrame(raf);
    game?.resetInputs();
    show?.stop();
    if (transport) {
      masterGain.gain.cancelScheduledValues(audio.currentTime);
      masterGain.gain.setTargetAtTime(0, audio.currentTime, 0.005);
      transport.stop(audio.currentTime + 0.025);
      const gain = masterGain;
      transport.onended = () => gain.disconnect();
      transport = null;
    }
  }
  function close() {
    abort?.abort();
    card.close();
    if (!stage.hidden) {
      halt();
      world?.dispose();
      world = null;
      canvas.style.opacity = '';
      show?.dispose();
      show = game = null;
      $('stageTools').replaceChildren();
      stage.hidden = true;
      document.body.classList.remove('inStage');
      leave();
    }
    status = 'closed';
    if (kind === 'pilot' && settings?.edit) settings.edit.back();
  }
  function seek(t) {
    if (!show || status !== 'running') return;
    halt();
    offset = Math.min(duration - 0.1, Math.max(0, t));
    play(true);
  }
  function pause(end = false) {
    if (status !== 'running') return;
    offset = Math.min(duration - 0.08, Math.max(game ? -2.4 : 0, songTime()));
    status = end ? 'end' : 'paused';
    halt();
    let block = '',
      title = end ? 'Fin du morceau' : 'Pause';
    if (kind === 'chrono') {
      if (end) title = 'Faille traversée';
      const best = Math.max(+get('chrono80', 0), end ? game.points : 0);
      if (end) put('chrono80', best);
      block =
        '<p>Boss 1 · ' +
        fmt(end ? duration : Math.max(0, offset)) +
        '</p><div class="stageResult"><strong>' +
        grade(stats.accuracy) +
        '</strong><div>' +
        game.points +
        ' pts<br>Gestes · ' +
        game.hits +
        ' / ' +
        game.notes.filter(n => n.result).length +
        '<br>Parfaits · ' +
        game.perfect +
        ' · Combo ×' +
        game.peak +
        '</div></div><p>Record · ' +
        best +
        ' pts</p>';
    } else if (game) {
      if (end) title = settings.zen ? 'Vol terminé' : 'Arrivée';
      const q = stats.accuracy || 0;
      let high = best(settings.difficulty);
      if (end && !settings.lab && !settings.edit && !settings.zen && (!high || stats.score > high.score)) {
        high = {
          score: stats.score,
          grade: grade(q),
          accuracy: q,
          combo: game.peak,
          fluidity: stats.fluidity,
          perfect: game.perfect,
        };
        put(recordKey(settings.difficulty), JSON.stringify(high));
      }
      block = '<p>Boss 1 · ' + modes[settings.difficulty] + ' · ' + fmt(end ? duration : Math.max(offset, 0)) + '</p>';
      if (!settings.zen)
        block +=
          '<div class="stageResult"><strong>' +
          grade(q) +
          '</strong><div>' +
          stats.score.toLocaleString('fr-FR') +
          ' pts<br>' +
          Math.round(q * 100) +
          ' % · Combo ×' +
          (game.peak ?? stats.combo) +
          '<br>Passages · ' +
          game.hits +
          ' / ' +
          (game.index - game.first) +
          '<br>Perfect · ' +
          game.perfect +
          ' · Fluidité ' +
          Math.round(100 * stats.fluidity) +
          ' %' +
          '</div></div>';
      if (!settings.lab && !settings.zen)
        block += '<p>Record de vol · ' + (high?.score ?? 0).toLocaleString('fr-FR') + '</p>';
      if (settings.lab) {
        title = (end ? 'Bilan' : 'Pause') + ' · ' + profiles[settings.profile];

        if (end) {
          settings.trials[settings.profile] = settings.zen ? 'Essayé' : Math.round(q * 100) + ' %';
          block +=
            '<p>Relancer le même extrait avec un profil</p><div class="stageModes">' +
            Object.entries(profiles)
              .map(
                ([id, name]) =>
                  `<button data-try="${id}" aria-pressed="${id === settings.profile}">${name} ${settings.trials[id] ?? ''}</button>`
              )
              .join('') +
            '</div>';
        }
      }
      if (settings.figures)
        block +=
          '<p>Figures · ' +
          game.tricks +
          ' / ' +
          game.figures.filter(g => g.time <= (end ? duration : offset) || g.played).length +
          '</p>';
      if (!end) block += steeringControls();
    } else block = show.summary(end);
    dialog(
      title,
      block,
      '<button id="stageExit">Accueil</button><button id="stageAgain">Rejouer</button>' +
        (end ? '' : '<button id="stageResume" class="go">Reprendre</button>')
    );
    if (kind === 'pilot' && !end) bindSteering();
    if (settings.edit) text('stageExit', 'Atelier');
    if (show) show.bindSummary();
    if (game && settings.lab && end) {
      for (const b of card.querySelectorAll('[data-try]'))
        b.onclick = async () => {
          settings.profile = b.dataset.try;
          await audio.resume();
          restart();
        };
      text('stageAgain', 'Garder ' + profiles[settings.profile]);
    }
    $('stageExit').onclick = close;
    $('stageAgain').onclick = async () => {
      if (game && settings.lab && end) {
        put('profile60', settings.profile);
        close();
        options();
        return;
      }
      await audio.resume();
      restart();
    };
    if (!end)
      $('stageResume').onclick = async () => {
        await audio.resume();
        play(true);
      };
  }
  function frame() {
    if (status !== 'running') return;
    const t = songTime(),
      v = t - visualDelay,
      w = innerWidth,
      h = innerHeight;
    const scale = game ? 1 : Math.min(devicePixelRatio, 1.6, 1550 / Math.max(w, h));
    if (canvas.width !== Math.round(w * scale) || canvas.height !== Math.round(h * scale)) {
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
      game?.resetInputs();
    }
    const elapsed = t - frameTime;
    frameTime = t;
    paceFrame(t);
    const position = Math.max(0, Math.min(t, duration));
    $('stageProgress').firstElementChild.style.transform =
      'scaleX(' + (position - (settings.labStart ?? 0)) / (duration - (settings.labStart ?? 0)) + ')';
    let energy;
    if (kind === 'chrono') {
      stats = game.frame(t - inputDelay);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      text('stageInfo', '×' + game.combo);
      text('stageScore', game.points.toLocaleString('fr-FR'));
      text('stageToast', '');
    } else if (game) {
      stats = game.frame(t - inputDelay);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      drawFigure(ctx, game, v, w, h);
      text(
        'stageInfo',
        settings.zen ? fmt(position) : '×' + stats.combo + '  ·  ' + Math.round(100 * (stats.accuracy || 0)) + ' %'
      );
      text('stageScore', settings.zen ? '' : stats.score.toLocaleString('fr-FR'));
      const latest = game.effects.at(-1);
      const missedBeat = latest?.safe && !latest.pass && t - latest.t < 0.48;
      text(
        'stageToast',
        t < 0 ? 'Glisse pour piloter · ' + Math.ceil(-t) : missedBeat && !settings.zen ? 'Bouge sur l’accent' : ''
      );
    } else {
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.save();
      energy = show.frame(ctx, w, h, position, elapsed);
      ctx.restore();
      text('stageScore', fmt(position));
      text('stageInfo', show.title);
      text('stageToast', show.message);
    }
    if (world) world.draw(game, v, w, h);
    else render(Math.max(0, v), [], [], false, level.beats, level.fx, level.spectrum, level.track, energy);
    if (settings.edit && t >= duration) {
      halt();
      restart();
      return;
    }
    if (t >= duration + (game ? Math.max(0, inputDelay) : 0)) pause(true);
    else raf = requestAnimationFrame(frame);
  }
  $('switchView').onclick = () => {
    if (!game) return;
    settings.cockpit = game.cockpit = !game.cockpit;
    stage.classList.toggle('cockpit', game.cockpit);
    put('view50', game.cockpit ? 'in' : 'out');
    text('switchView', game.cockpit ? 'Poursuite' : 'Cockpit');
  };
  canvas.oncontextmenu = () => false;
  for (const type of ['down', 'move', 'up', 'cancel'])
    canvas.addEventListener('pointer' + type, e => {
      if (status !== 'running') return;
      if (type === 'down' && e.isTrusted) canvas.setPointerCapture(e.pointerId);
      const op = type === 'cancel' ? 'up' : type;
      if (game)
        game.input(op, e.pointerId, e.clientX, e.clientY, songTime(e.timeStamp) - inputDelay, innerWidth, innerHeight);
      else show.input(op, e.pointerId, e.clientX, e.clientY, Math.max(0, songTime(e.timeStamp)), innerWidth, innerHeight);
    });
  for (const key of ['keydown', 'keyup'])
    window.addEventListener(key, e => {
      if (status !== 'running') return;
      if (key === 'keydown' && !e.repeat && ['Escape', 'KeyP'].includes(e.code)) {
        pause();
        return;
      }
      if (game) {
        if (kind === 'chrono') {
          if (['Space', 'KeyJ', 'KeyK', 'ArrowDown', 'ArrowRight'].includes(e.code)) {
            e.preventDefault();
            if (!e.repeat) game.key(e.code, key === 'keydown', songTime(e.timeStamp) - inputDelay);
          }
          return;
        }
        if (e.code === 'Space' && settings.figures) {
          e.preventDefault();
          if (key === 'keydown' && !e.repeat) game.perform(songTime(e.timeStamp) - inputDelay);
        }
        if (e.code.startsWith('Arrow')) {
          e.preventDefault();
          game.key(e.code, key === 'keydown', songTime(e.timeStamp) - inputDelay);
        }
      }
    });
  $('stagePause').onclick = () => pause();
  card.oncancel = e => {
    e.preventDefault();
    if (status !== 'paused') close();
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
  });
  window.addEventListener('pagehide', () => pause());
  audio.addEventListener('statechange', () => {
    if (audio.state !== 'running') pause();
  });
  return (mode, edit, quick = false) => {
    if (status !== 'closed') return;
    stop();
    kind = mode === 'chrono' ? 'chrono' : mode === 'live' ? 'live' : 'pilot';
    options(edit);
    if (quick && kind !== 'pilot') launch(false);
  };
}
