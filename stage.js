import { armCourse } from './aviation.js';
import { outputTime } from './sync.js';
import { Euphoria, Trance } from './performance.js';
import { shipPreview } from './pilot-ship.js';
import { buildCourse } from './pilot-chart.js';
import { Pilot } from './pilot.js';
import { liveMenu, LiveShow, performanceOptions } from './live-show.js';

const $ = id => document.getElementById(id);
const modes = { accessible: 'Accessible', normal: 'Normal', expert: 'Expert', rift: 'RIFT' };
const colors = ['#55efff', '#ff7ba6', '#ffd873', '#8bffac'];
const get = (key, def) => localStorage.getItem('stage.' + key) ?? def;
const put = (key, v) => localStorage.setItem('stage.' + key, v);
const fmt = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
const text = (id, value) => {
  const node = $(id);
  if (node.textContent !== value) node.textContent = value;
};
const grade = q => (q >= 0.975 ? 'S+' : q >= 0.9 ? 'S' : q >= 0.8 ? 'A' : q >= 0.65 ? 'B' : 'C');
const recordKey = (difficulty, assist, edition = 3) =>
  'pilot.boss1.' + edition + '.' + difficulty + (assist ? '.assist' : '');
function best(difficulty, assist, edition) {
  try {
    return JSON.parse(get(recordKey(difficulty, assist, edition), 'null'));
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
  let euphoria, trance, lastCombo, frameTime, visualDelay, inputDelay;
  const songTime = stamp => outputTime(audio, stamp) - origin;
  const caption = () => (kind === 'pilot' ? 'PILOT' : 'LIVE');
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
  }
  function flightOptions() {
    const initial = modes[level.difficulty] ? level.difficulty : 'normal';
    return (
      '<div class="flightArt"><canvas id="shipDemo" width="520" height="196"></canvas><div><b>Boss 1</b><small>01:00 · Immersion</small></div></div>' +
      '<p>Pilote à gauche. Vise l’or et évite le rouge. Tire au blanc ou maintiens RAYON. Tir auto en Accessible et Zen.</p>' +
      '<div class="stageModes">' +
      Object.entries(modes)
        .map(([v, n]) => '<button data-flight="' + v + '" aria-pressed="' + (initial === v) + '">' + n + '</button>')
        .join('') +
      '</div>' +
      '<div class="flightSettings"><label>Sensibilité <input id="flightSpeed" type="range" min="60" max="200" value="' +
      Number(get('speed', 100)) +
      '"></label>' +
      '<label><input id="flightAssist" type="checkbox" ' +
      (get('assist', '0') === '1' ? 'checked' : '') +
      '> Aide de voie</label></div>' +
      '<div class="flightSettings rig"><label>Vue <select id="view50"><option value="in">Cockpit</option><option value="out">Poursuite</option></select></label><label>Figures <select id="motion50"><option value="0">Stable</option><option value="0.45">Douces</option><option value="1">360°</option></select></label><label>Inertie <input id="lag50" type="range" min="0" max="100"></label></div>' +
      '<div class="flightSettings"><div id="paints">' +
      colors
        .map(
          (c, i) =>
            '<button data-paint="' +
            c +
            '" style="--paint:' +
            c +
            '" aria-label="Coque ' +
            ['cyan', 'rose', 'or', 'jade'][i] +
            '"></button>'
        )
        .join('') +
      '</div><span id="flightBest"></span></div>'
    );
  }
  function options() {
    status = 'setup';
    ({ level, music } = current());
    if (kind === 'pilot') {
      dialog(
        'Immersion',
        flightOptions(),
        '<button id="stageClose">Retour</button><button id="freeFly">Vol libre</button><button id="pilotZen">Zen</button><button class="go" id="stageGo">Décoller</button>'
      );
      const paint = get('paint', colors[0]);
      settings = {
        difficulty: card.querySelector('[data-flight][aria-pressed=true]').dataset.flight,
        color: colors.includes(paint) ? paint : colors[0],
      };
      $('view50').value = get('view50', 'in');
      $('lag50').value = get('lag50', 42);
      $('motion50').value = matchMedia('(prefers-reduced-motion: reduce)').matches ? '0' : get('motion50', '0.45');
      function refresh() {
        settings.sensitivity = +$('flightSpeed').value / 100;
        settings.assist = $('flightAssist').checked;
        const record = best(settings.difficulty, settings.assist);
        text('flightBest', record ? record.grade + ' · ' + record.score.toLocaleString('fr-FR') + ' pts' : 'Premier vol');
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
      $('flightAssist').onchange = $('flightSpeed').oninput = refresh;
      refresh();
      $('freeFly').onclick = () => {
        settings.free = true;
        launch(true);
      };
      $('pilotZen').onclick = () => launch(true);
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
      if (kind === 'pilot') {
        settings.zen = zen;
        for (const k of ['view50', 'motion50', 'lag50']) put(k, $(k).value);
        settings.cockpit = get('view50') === 'in';
        settings.motion = Number(get('motion50'));
        settings.inertia = Number(get('lag50')) / 100;
        put('speed', Math.round(settings.sensitivity * 100));
        put('assist', +settings.assist);
        put('paint', settings.color);
        await boss();
        if (token.signal.aborted) return;
        ({ level, music } = current());
        const res = await fetch('tracks/boss1/pilot.json', { signal: token.signal });
        if (!res.ok) throw Error('Parcours indisponible');
        chart = buildCourse(await res.json(), settings.difficulty);
        if (chart.audio.sha256 !== level.audio.sha256) throw Error('Master incompatible');
        duration = chart.duration;
        progress('Construction de la cité…');
        const [{ flightWorld }, structures, mix] = await Promise.all([
          import('./flight-world.js'),
          fetch('assets/pilot/structures' + ($('quality').value === 'lite' ? '-lite' : '') + '.json', {
            signal: token.signal,
          }).then(r => r.json()),
          fetch('tracks/boss1/flight-mix.json', { signal: token.signal }).then(r => r.json()),
        ]);
        if (token.signal.aborted) return;
        const legacy = chart;
        chart = structuredClone(chart);
        armCourse(chart, mix, settings.free);
        world = flightWorld(canvas, chart, settings.color, structures, settings);
        if (!world) {
          chart = legacy;
          settings.motion = 0;
          if (settings.free) chart.events = [];
        }
        settings.edition = world ? 3 : 1;
        canvas.style.opacity = world ? '0' : '';
        if (!world) for (const e of chart.events) delete e.action;
      } else {
        const { loadLive } = await import('./live-audio.js');
        if (token.signal.aborted) return;
        const mixer = await loadLive(audio, level, music, progress, clock.music, token.signal);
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
      $('flightDeck').hidden = !world;
      $('cannon').hidden = !world || settings.free;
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
      options();
      text('stageStatus', e.message || 'Chargement impossible');
    }
  }
  function restart() {
    if (kind === 'pilot') {
      game = new Pilot(chart, { ...settings, vibrate: pulse });
      lastCombo = 0;
      euphoria = new Euphoria(level);
      trance = new Trance();
      stats = { score: 0, combo: 0, power: 0, accuracy: 0 };
    } else show.restart($('stageTools'), { pause, seek, now: () => Math.max(0, songTime()) });
    offset = game ? -2.4 : 0;
    play(false);
  }
  function play(resume) {
    card.close();
    prepareGame(resume);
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
    frameTime = 0;
    text('stageBrand', caption() + (game && !world ? ' · V46' : '') + (game && settings.zen ? ' · ZEN' : ''));
    if (document.hidden || audio.state !== 'running') pause();
    else frame();
  }
  function halt() {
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
    if (game) {
      if (end) title = settings.zen ? 'Vol terminé' : world && game.bossDown ? 'Boss détruit' : 'Arrivée';
      const q = stats.accuracy || 0;
      let high = best(settings.difficulty, settings.assist, settings.edition);
      if (end && !settings.zen && (!high || stats.score > high.score)) {
        high = { score: stats.score, grade: grade(q), accuracy: q };
        put(recordKey(settings.difficulty, settings.assist, settings.edition), JSON.stringify(high));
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
          (world
            ? '<br>Systèmes neutralisés · ' +
              game.broken.size +
              ' / ' +
              chart.events.filter(e => e.system).length +
              '<br>Tirs · ' +
              game.hits +
              ' / ' +
              chart.events.filter(e => e.action === 'shot').length
            : '') +
          '</div></div><p>Record de vol · ' +
          (high?.score ?? 0).toLocaleString('fr-FR') +
          '</p>';
    } else block = show.summary(end);
    dialog(
      title,
      block,
      '<button id="stageExit">Accueil</button><button id="stageAgain">Rejouer</button>' +
        (end ? '' : '<button id="stageResume" class="go">Reprendre</button>')
    );
    if (show) show.bindSummary();
    $('stageExit').onclick = close;
    $('stageAgain').onclick = async () => {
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
    const scale = Math.min(devicePixelRatio, 1.6, 1550 / Math.max(w, h));
    if (canvas.width !== Math.round(w * scale) || canvas.height !== Math.round(h * scale)) {
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
      game?.resetInputs();
    }
    const elapsed = t - frameTime;
    frameTime = t;
    paceFrame(t);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const position = Math.max(0, Math.min(t, duration));
    $('stageProgress').firstElementChild.style.transform = 'scaleX(' + position / duration + ')';
    let energy;
    ctx.save();
    if (game) {
      stats = game.frame(world ? null : ctx, w, h, t - inputDelay, v);
      if (stats.combo > lastCombo) euphoria.score(t, 1);
      if (stats.combo === 0 && lastCombo) euphoria.score(t, 0);
      lastCombo = stats.combo;
      const boost = euphoria.state(t);
      energy = {
        pilot: true,
        power: Math.max(boost.power, stats.power || 0),
        extra: boost.extra,
        trance: trance.state(t, stats.combo),
        spin: 0,
      };
      text(
        'stageInfo',
        settings.zen ? fmt(position) : '×' + stats.combo + '  ·  ' + Math.round(100 * (stats.accuracy || 0)) + ' %'
      );
      text('stageScore', settings.zen ? '' : stats.score.toLocaleString('fr-FR'));
      const next = chart.events[game.index];
      if (world) {
        const shot = game.shots.get(next);
        const fire = $('cannon'),
          label = fire.firstElementChild;
        const ready = next?.weapon && next.time - v < 1.6;
        const danger = ['bridge', 'fence', 'lock'].includes(next?.action) && next.time - v < 0.67;
        const beam = shot && next.hold && game.weaponDown;
        const gold = ['Tir parfait', 'Système détruit', 'Vaisseau détruit'].includes(stats.message);
        const ideal = ready && Math.abs(next.time - v) <= game.window;
        fire.style.setProperty('--beam', ideal || beam ? 'white' : danger ? '#ff3656' : gold ? '#ffd36b' : '#54dfff');
        fire.style.setProperty(
          '--charge',
          (beam ? Math.min(1, (v - shot.t) / next.hold) : ready ? Math.min(1, 1 - (next.time - v) / 1.6) : gold ? 1 : 0) *
            360 +
            'deg'
        );
        label.textContent = game.auto
          ? 'AUTO'
          : danger
            ? 'ÉVITE'
            : ready
              ? { pulse: 'TIR', wave: 'ONDE', burst: 'RAFALE', beam: 'RAYON' }[next.weapon]
              : 'TIR';
      }
      const armed = !!next?.weapon && next.time - v < 1.12 && !game.shots.has(next);
      const aligned = armed && game.precision(next, t - inputDelay) >= 0.36;
      const sustaining = next?.hold && game.shots.has(next) && game.weaponDown;
      const prompt = sustaining
        ? 'Maintiens le rayon'
        : armed
          ? !aligned
            ? 'Vise le noyau lumineux'
            : game.auto
              ? 'Tir automatique'
              : Math.abs(next.time - v) <= game.window
                ? next.hold
                  ? 'Maintiens le rayon'
                  : 'TIR'
                : 'Verrouillé · Prépare le tir'
          : '';
      text(
        'stageToast',
        armed || sustaining
          ? prompt
          : t < 0
            ? (world ? 'Glisse pour piloter  ·  ' : 'Mode classique sans WebGL 2 · ') + Math.ceil(-t)
            : stats.message || (boost.active ? 'Euphorie' : '')
      );
    } else {
      energy = show.frame(ctx, w, h, position, elapsed);
      text('stageScore', fmt(position));
      text('stageInfo', show.title);
      text('stageToast', show.message);
    }
    ctx.restore();
    if (world) world.draw(game, v, w, h, energy);
    else render(Math.max(0, v), [], [], false, level.beats, level.fx, level.spectrum, level.track, energy);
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
  for (const type of ['down', 'up', 'cancel'])
    $('cannon').addEventListener('pointer' + type, e => {
      if (!world || status !== 'running') return;
      if (type === 'down' && e.isTrusted) e.currentTarget.setPointerCapture(e.pointerId);
      game.trigger(type === 'down', songTime(e.timeStamp) - inputDelay, e.pointerId);
    });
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
        if (e.code === 'Space') {
          e.preventDefault();
          if (!e.repeat) game.trigger(key === 'keydown', songTime(e.timeStamp) - inputDelay, 'space');
          return;
        }
        if (e.code.startsWith('Arrow')) e.preventDefault();
        game.key(e.code, key === 'keydown');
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
  return mode => {
    if (status !== 'closed') return;
    stop();
    kind = mode;
    options();
  };
}
