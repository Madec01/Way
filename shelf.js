import { finales, shortSelected } from './formats.js';
import { setupPlayer, catalog } from './player.js';
import { previewWorld } from './tunnel.js';
import { achievements, daily, styles, summary, readProgress, equip, cosmetics, award, medal } from './progression.js';
import { Session } from './orbs.js';
const $ = id => document.getElementById(id);
const tracks = Array.from($('song').options, option => option.value);
const themes = { roboticdancebattle:'#ffad55', boss1:'#69f5ff', attraction2:'#ffd6aa', finalbattle:'#ffbc55', myboy:'#ff9562' };
const offsets = { boss1:18 };
const pos = i => (i % 2 ? '100%' : '0%') + ' ' + (i > 1 ? '100%' : '0%');
const artwork = i => 'url(tracks/' + tracks[i] + '/cover.webp)';
export function setArt(node, i) {
  node.style.backgroundImage = tracks[i] !== 'boss1' ? artwork(i) : '';
  node.style.backgroundSize = tracks[i] !== 'boss1' ? 'cover' : '';
  node.style.setProperty('--pos', tracks[i] !== 'boss1' ? 'center' : pos(i));
}
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const statKey = 'way.rift.profile.16';
const stats = () => JSON.parse(localStorage.getItem(statKey) || '{}');
const names = { accessible: 'Accessible', normal: 'Normal', expert: 'Expert', rift: 'RIFT', voyage: 'Voyage' };
export function saveRun(key, grade, combo, notes) {
  const all = stats(),
    before = summary(all, readProgress()),
    entry = (all[key] ??= { runs: 0, combo: 0, hits: 0, grade: 'D' });
  entry.runs++;
  entry.hits += notes.filter(n => n.value > 0).length;
  entry.combo = Math.max(entry.combo, combo);
  if (['D', 'C', 'B', 'A', 'S', 'S+'].indexOf(grade) > ['D', 'C', 'B', 'A', 'S', 'S+'].indexOf(entry.grade)) entry.grade = grade;
  localStorage.setItem(statKey, JSON.stringify(all));
  medals(all);
  return award(before, all, { key, combo }, daily(tracks));
}

const currentEdition = id => id === 'roboticdancebattle' ? 'v110' : id === 'myboy' ? 'v101' : id === 'boss1' ? 'v80' : 'v69';
function medals(all) {
  const mode = $('difficulty').value;
  // The profile keeps old grades, while the shelf shows the active arrangement.
  all = Object.fromEntries(Object.entries(all).filter(([key]) => {
    const [, , version, id, keyMode] = key.split('.');
    return version === currentEdition(id, keyMode);
  }));
  for (const [i, button] of [...$('covers').children].entries()) {
    const rank = medal(all, tracks[i], mode);
    const label = $('song').options[i].text;
    button.setAttribute('aria-label', label + (rank ? ' · ' + names[mode] + ' · ' + rank : ''));
    if (rank) button.dataset.rank = rank;
    else delete button.dataset.rank;
  }
  const rank = medal(all, $('song').value, mode);
  if (rank) $('cover').dataset.rank = rank;
  else delete $('cover').dataset.rank;
  for (const button of $('modes').children) {
    const rank = medal(all, $('song').value, button.dataset.mode);
    if (rank) button.dataset.rank = rank;
    else delete button.dataset.rank;
  }
}

function career(all, launch) {
  const state = summary(all, readProgress());
  const challenge = daily(tracks);
  const complete = state.lastDay === challenge.day;
  const i = tracks.indexOf(challenge.track);
  $('career')?.remove();
  const section = document.createElement('div');
  section.id = 'career';
  $('history').before(section);
  section.innerHTML = `
    <div class="xp"><b>Niveau ${state.level}</b><span>${state.xp.toLocaleString('fr-FR')} / ${state.next.toLocaleString('fr-FR')} XP</span></div>
    <progress aria-label="Progression du niveau" max="${state.next - state.base}" value="${state.xp - state.base}"></progress>
    <button id="daily"><span class="art"></span><span><small>Défi du jour · ${complete ? 'Réussi ✓' : '+100 XP'}</small>
      <b>${$('song').options[i].text}</b><span>${names[challenge.mode]} · Combo ×${challenge.target}</span></span>
      <strong>${complete ? 'Rejouer' : 'Jouer'} ▸</strong></button>
    <small>Renouvelé à minuit UTC · 1 XP par geste réussi</small>
    <h3>Succès · ${state.unlocked.filter(Boolean).length} / ${achievements.length}</h3>
    <div class="trophies">${achievements
      .map(
        ([name, goal, path], i) => `
      <article class="${state.unlocked[i] ? 'earned' : ''}">
        <svg aria-hidden="true" viewBox="0 0 36 40"><path d="M18 1 35 10V30L18 39 1 30V10Z" fill="currentColor" fill-opacity=".13"/>
        <path d="${path}" transform="translate(6,8)" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/></svg>
        <span><b>${name} ${state.unlocked[i] ? '✓' : ''}</b><small>${goal}</small></span></article>`
      )
      .join('')}</div>
    <small>+40 XP par succès obtenu</small>
    <div id="wardrobe"></div><h3>Records</h3>`;
  setArt($('daily').firstElementChild, i);
  $('daily').disabled = !launch || $('song').disabled;
  $('daily').onclick = () => {
    $('profile').close();
    const today = daily(tracks);
    launch(today.track, today.mode);
  };
  for (const [kind, options] of Object.entries(styles)) {
    const label = document.createElement('h3');
    label.textContent = kind === 'skin' ? 'Billes' : 'Traînées';
    const grid = document.createElement('div');
    grid.className = 'cosmetics';
    $('wardrobe').append(label, grid);
    for (const [id, title, level, color] of options) {
      const b = document.createElement('button');
      b.style.setProperty('--color', color);
      b.dataset.style = id;
      b.disabled = level > state.level;
      b.setAttribute('aria-pressed', cosmetics()[kind] === id);
      b.innerHTML = `<i class="${kind}"></i>${title}<small>${b.disabled ? 'Niv. ' + level : 'Disponible'}</small>`;
      b.onclick = () => {
        if (equip(kind, id, state)) {
          for (const child of grid.children) child.setAttribute('aria-pressed', child === b);
        }
      };
      grid.append(b);
    }
  }
}

function profile(launch) {
  const all = stats();
  const values = Object.values(all);
  $('totals').replaceChildren(
    ...['Parties', 'Combo max', 'Gestes réussis'].map((name, i) => {
      const node = document.createElement('span');
      const total = values.reduce((sum, r) => (i === 1 ? Math.max(sum, r.combo) : sum + (i ? r.hits : r.runs)), 0);
      node.innerHTML = '<b>' + total.toLocaleString('fr-FR') + '</b>' + name;
      return node;
    })
  );
  $('history').replaceChildren();
  tracks.forEach((id, i) => {
    const name = $('song').options[i].text;
    const records = [];
    for (const edition of ['v101','v80','v69', 'v51', 'v49', 'v43', 'v42', 'v32', 'v30', 'v2'])
      for (const mode in names)
        for (const [suffix, label] of [
          ['', 'Complet'],
          ['.solo', 'Solo'],
          ['.hand-1', 'Gauche'],
          ['.hand1', 'Droite'],
          ['.quad', 'Quad'],
          ['.quad.solo', 'Quad · Solo'],
        ]) {
          const key = 'way.rift.' + edition + '.' + id + '.' + mode + suffix;
          const points = Number(localStorage.getItem(key));
          if (points || all[key])
            records.push([
              (edition !== currentEdition(id, mode) ? 'Archive · ' : '') +
              (edition === 'v2'
                ? 'V29 · '
                : edition === 'v30' && (suffix.includes('solo') || suffix.includes('hand') || mode === 'expert' || mode === 'rift')
                  ? 'V30 · '
                  : '') +
                names[mode] +
                ' · ' +
                label,
              points,
              all[key]?.grade,
            ]);
        }
    if (id === 'boss1') {
      for (const [key,label] of [['chrono80','Chronofall'],['chrono62','Archive · Chronofall']]) {
        const high=Number(localStorage.getItem('stage.'+key));
        if(high>0)records.push([label,high,'']);
      }
    }
    if (id === 'boss1') for (const mode of ['accessible','normal','expert','rift']) {
      try {
        const past=JSON.parse(localStorage.getItem('stage.flight.boss1.v1.'+mode));
        if(past) records.push(['Archive · Flight V56 · '+names[mode],past.score,past.grade]);
        const flight = JSON.parse(localStorage.getItem('stage.flight.boss1.v2.' + mode));
        if (flight) records.push(['Rhythm Flight · ' + names[mode], flight.score, flight.grade]);
      } catch { /* Leave other records available. */ }
      for (const edition of ['dual54','deck52solo','deck52',3,2,1]) for (const suffix of ['', '.assist']) {
        const saved = localStorage.getItem('stage.pilot.boss1.'+edition+'.' + mode + suffix);
        if (!saved) continue;
        try {
          const {score,grade} = JSON.parse(saved);
          records.push([('Archive · PILOT ' + edition + ' · ') + names[mode] + (suffix ? ' · Aide' : ''), score, grade]);
        } catch { /* An unreadable flight should not hide the RIFT profile. */ }
      }
    }
    if (!records.length) records.push(['Aucun record', 0, '']);
    for (const [mode, points, grade] of records) {
      const row = document.createElement('article');
      row.innerHTML = '<div class="art"></div><div></div><strong></strong>';
      setArt(row.firstChild, i);
      row.children[1].textContent = name;
      const label = document.createElement('small');
      label.textContent = mode;
      row.children[1].append(label);
      row.lastChild.textContent = (grade ? grade + '  ' : '') + (points ? points.toLocaleString('fr-FR') : '—');
      $('history').append(row);
    }
  });
  career(all, launch);
  $('profile').showModal();
  $('profile').scrollTop = 0;
}
export function library(audio, clock, onDaily) {
  let selected = -1, index = -1,
    level,
    buffer,
    player,
    enabled = false,
    pointer;
  const song = $('song'),
    mode = $('difficulty'),
    cover = $('cover'),
    sound = $('sound');
  const updatePlayer = setupPlayer({ tracks, setArt, stop, stats, themes });
  function hint(on) {
    if(!on) $("home").classList.remove("audible");
    cover.classList.toggle('audition',on);
    $('pressHint').textContent=on?'♫ En écoute':'♫ Maintenir pour écouter';
  }
  function silence(seconds = 0.12) {
    hint(false);
    if (!player) return;
    if (player.pending) {
      player = null;
      return;
    }
    const { gain, source } = player;
    clearInterval(player.timer);
    const t = audio.currentTime;
    if (gain.gain.cancelAndHoldAtTime) gain.gain.cancelAndHoldAtTime(t);
    else {
      const current = gain.gain.value;
      gain.gain.cancelScheduledValues(t);
      gain.gain.setValueAtTime(current, t);
    }
    gain.gain.linearRampToValueAtTime(0, t + seconds);
    source.stop(t + seconds);
    player = null;
    $('wavelet').replaceChildren();
  }
  function listen() {
    silence(.12);
    if (!enabled || !buffer || document.hidden || $('home').hidden || document.querySelector('dialog[open]')) return stop();
    // Never start the excerpt on the Web Audio clock until the streaming
    // player is actually muted, even if a busy frame delayed its fade.
    const queued = player = { pending: true };
    hint(true);
    sound.querySelector('span').textContent = 'Couper';
    const begin = () => {
      if (player === queued) startExcerpt();
    };
    if (window.pulseAudio) window.pulseAudio.preview(true, begin);
    else begin();
  }
  function startExcerpt() {
    const source = audio.createBufferSource(),
      gain = audio.createGain();
    const t = audio.currentTime,
      offset =
        (shortSelected() && ['classic','zen','evolution'].includes($('config').dataset.experience)
          ? finales[tracks[index]].intro : offsets[tracks[index]]) ??
        Math.max(0, Math.min(buffer.duration - 15, (level.fx.find(f => f.type === 'drop' && f.time > 12)?.time ?? 40) - 4));
    source.buffer = buffer;
    source.connect(gain).connect(clock.music);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.8, t + (pointer?.listening ? 0.10 : 0.52));
    gain.gain.setValueAtTime(0.8, t + 14.2);
    gain.gain.linearRampToValueAtTime(0, t + 15);
    source.start(t, offset, 15);
    player = { source, gain, t, offset, timer: setInterval(frame, 65) };
    $('wavelet').replaceChildren(...Array.from({ length: 48 }, () => document.createElement('i')));
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
      if (player?.source === source) {
        clearInterval(player.timer);
        player = null;
        hint(false);
        $('wavelet').replaceChildren();
        stop();
        sound.querySelector('span').textContent = 'Réécouter';
      }
    };
  }
  function stop() {
    cancelPress();
    enabled = false;
    silence();
    window.pulseAudio?.preview(false);
    sound.setAttribute('aria-pressed', 'false');
    sound.querySelector('span').textContent = 'Préécoute';
    $('muteMark').setAttribute('d', 'm16 10 5 5m0-5-5 5');
  }
  function preview() {
    if (sound.disabled || document.hidden || $('home').hidden) return;
    audio.resume().catch(()=>stop());
    enabled = true;
    sound.setAttribute('aria-pressed', 'true');
    $('muteMark').setAttribute('d', 'M16 8q4 4 0 8m3-11q7 7 0 14');
    listen();
  }
  sound.onclick = () => player ? stop() : preview();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
  });
  for (const id of ['openStudio', 'openProfile', 'options', 'sample', 'start', 'zen', 'free']) $(id).addEventListener('click', stop);
  $('openProfile').onclick = () => profile(onDaily);
  $('openProfile').title = 'Progression, défi quotidien et apparence';
  $('closeProfile').onclick = () => $('profile').close();
  const left=document.querySelector('.sleeve.left'), right=document.querySelector('.sleeve.right');
  function present(i) {
    if(selected===i)return;
    const direction=(i-selected+tracks.length)%tracks.length===1?1:-1;
    selected=i;
    const id=tracks[i];
    $('home').style.setProperty('--sky', id==='boss1'?'url(sky-boss1.webp)':artwork(i));
    $('home').style.setProperty('--accent',themes[id]);
    $('trackIndex').textContent='Piste '+String(i+1).padStart(2,'0')+' / '+String(tracks.length).padStart(2,'0');
    $('trackTitle').textContent=song.options[i].text;
    $('trackTitle').classList.toggle('long',song.options[i].text.length>=12);
    cover.querySelector('.timeBadge').textContent = catalog[id][1];
    setArt(cover,i);
    setArt(left,(i+tracks.length-1)%tracks.length);
    setArt(right,(i+1)%tracks.length);
    for(const [j,b] of [...$('covers').children].entries())b.setAttribute('aria-pressed',j===i);
    if(!reduce.matches){
      cover.getAnimations().forEach(a=>a.cancel());
      cover.animate([{opacity:.55,transform:'translateX('+direction*18+'%) rotateY('+direction*-18+'deg) scale(.91)'},
        {opacity:1,transform:'none'}],{duration:270,easing:'cubic-bezier(.16,.75,.22,1)'});
    }
  }
  function pending(id){
    cancelPress();
    present(tracks.indexOf(id));
    silence(.15);
    sound.disabled=true;
    $('metadata').textContent='Chargement…';
    $('amount').textContent=$('best').textContent='';
    delete cover.dataset.rank;
    $('home').classList.add('loadingTrack');
  }
  function pick(i) {
    if(index<0)return;
    const choice=tracks[(i+tracks.length)%tracks.length];
    if(choice===song.value)return;
    song.value=choice;
    song.dispatchEvent(new Event('change'));
  }
  $('prev').onclick=()=>pick(selected-1);
  $('next').onclick=()=>pick(selected+1);
  $('library').onclick = () => {
    $('home').scrollTop = 0;
    cover.focus();
  };
  cover.tabIndex = 0;
  cover.setAttribute('role', 'group');
  const deck = document.querySelector('.deck');
  function cancelPress() {
    if (!pointer) return;
    clearTimeout(pointer.timer);
    pointer=null;
    cover.style.transform='';
  }
  cover.oncontextmenu=e=>e.preventDefault();
  cover.onkeydown=e=>{
    if(!e.repeat && ['Enter',' '].includes(e.key)){
      e.preventDefault();
      sound.click();
    }
  };
  deck.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0||e.target.closest('button'))return;
    pointer={x:e.clientX,y:e.clientY,id:e.pointerId,time:e.timeStamp,target:e.target};
    deck.setPointerCapture(e.pointerId);
    if(!cover.contains(e.target)||sound.disabled)return;
    const press=pointer;
    audio.resume().catch(()=>{});
    press.timer=setTimeout(()=>{
      if(pointer!==press||sound.disabled)return;
      press.listening=true;
      cover.style.transform='';
      preview();
    },320);
  };
  deck.onpointermove=e=>{
    if(pointer?.id!==e.pointerId||pointer.listening)return;
    if(Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)>12)clearTimeout(pointer.timer);
    if(reduce.matches)return;
    const dx=Math.max(-85,Math.min(85,e.clientX-pointer.x));
    cover.style.transform='translateX('+dx*.65+'px) rotateY('+dx*.15+'deg)';
  };
  deck.onpointerup=e=>{
    if(pointer?.id!==e.pointerId)return;
    const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
    clearTimeout(pointer.timer);
    if(pointer.listening){
      // Some mobile browsers grant audio activation only on the first touchend.
      if(audio.state==='suspended' && player){
        cancelPress();
        audio.resume().catch(stop);
      }else stop();
      return;
    }
    const fast=e.timeStamp-pointer.time<230;
    cover.style.transform='';
    if(Math.abs(dx)>(fast?16:30)&&Math.abs(dx)>Math.abs(dy))pick(selected+(dx>0?-1:1));
    else if(Math.hypot(dx,dy)<10&&pointer.target.classList.contains('sleeve'))pick(selected+(pointer.target===left?-1:1));
    else if(Math.hypot(dx,dy)<10&&player)stop();
    pointer=null;
  };
  deck.onpointercancel=deck.onlostpointercapture=e=>{
    if(pointer?.id!==e.pointerId)return;
    if(pointer.listening)stop();
    else cancelPress();
  };
  window.addEventListener('keydown', e => {
    if ($('home').hidden || document.querySelector('dialog[open]') || e.target.tagName === 'SELECT') return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') pick(selected + (e.key === 'ArrowRight' ? 1 : -1));
  });
  tracks.forEach((id, i) => {
    const b = document.createElement('button');
    b.className = 'art';
    b.setAttribute('aria-label', song.options[i].text);
    setArt(b, i);
    b.onclick = () => pick(i);
    $('covers').append(b);
  });
  for (const b of document.querySelectorAll("#trackSheet [data-mode]"))
    b.onclick = () => {
      if (mode.disabled || mode.value === b.dataset.mode) return;
      mode.value = b.dataset.mode;
      mode.dispatchEvent(new Event('change'));
    };
  function update(chart, music, key, adapt) {
    const changed = index !== tracks.indexOf(chart.track);
    level = chart;
    buffer = music;
    index = tracks.indexOf(chart.track);
    present(index);
    $('home').classList.remove('loadingTrack');
    const high = Number(localStorage.getItem(key)),
      grade = adapt ? JSON.parse(localStorage.getItem(key+'.stats')||'null')?.grade : stats()[key]?.grade;
    $('best').textContent = high ? 'Record · ' + high.toLocaleString('fr-FR') + (grade ? ' · ' + grade : '') : '';
    setArt(cover, index);
    medals(stats());
    cover.setAttribute('aria-label', chart.name + ' · ' + catalog[chart.track][1] + ' · Balayer pour changer de morceau, maintenir ou appuyer sur Entrée pour écouter');
    for (const b of document.querySelectorAll("#trackSheet [data-mode]")) b.setAttribute('aria-pressed', mode.value === b.dataset.mode);
    let { notes } = new Session(
      $('solo').checked ? chart.soloNotes : chart.notes,
      undefined,
      chart.difficulty,
      $('solo').checked,
      null,
      $('hand').value
    );
    if (adapt) notes=adapt(notes,chart,shortSelected()?finales[chart.track].first:0).filter(n=>!n.secondary);
    if (shortSelected()) notes = notes.filter(n => n.time >= finales[chart.track].first);
    $('amount').textContent = notes.length + ' gestes';
    $('gestures').replaceChildren(
      ...[
        ['tap', '●', 'Tap', '#55eaff'],
        [
          'cut',
          '<svg viewBox="0 0 16 16" width="1em" height="1em" style="vertical-align:middle"><path d="M2 14L14 2M4 2H14V12" fill="none" stroke="currentColor" stroke-width="2.5"/></svg>',
          'Slice',
          '#ff6481',
        ],
        ['hold', '◎', 'Hold', '#ffbe55'],
        ['flow', '∿', 'Flow', '#da9bff'],
      ].map(([kind, icon, label, color]) => {
        const el = document.createElement('span');
        el.innerHTML = '<i style="color:' + color + '">' + icon + '</i>' + label + ' ' + notes.filter(n => n.kind === kind).length;
        return el;
      })
    );
    updatePlayer(key);
    sound.disabled = false;
    if (changed || (enabled && !player)) listen();
  }
  function frame() {
    if (player) {
      const t = player.offset + audio.currentTime - player.t;
      if (t - player.offset > .65 && !reduce.matches && previewWorld(level,t)) $("home").classList.add("audible");
      // RMS of the last 768 ms of the decoded preview, newest samples on the right.
      const pcm = buffer.getChannelData(0);
      const width = Math.round(buffer.sampleRate * .016);
      const bars = $('wavelet').children;
      let start = Math.floor(t * buffer.sampleRate) - width * bars.length;
      for (const bar of bars) {
        let sum = 0;
        for (let j = Math.max(0,start); j < Math.min(start + width,pcm.length); j++)
          sum += pcm[j] * pcm[j];
        bar.style.transform = 'scaleY(' + Math.min(1,.06 + 2.2 * Math.sqrt(sum / width)) + ')';
        start += width;
      }
    }
  }
  return { update, stop, pending };
}

export function dissolve() {
  if (reduce.matches) return;
  const cover = $('cover'),
    box = cover.getBoundingClientRect();
  const i = tracks.indexOf($('song').value);
  const size = box.width / 9;
  for (let y = 0; y < 9; y++)
    for (let x = 0; x < 9; x++) {
      const tile = document.createElement('div');
      tile.className = 'fragment';
      Object.assign(tile.style, {
        width: size + 'px',
        height: size + 'px',
        left: box.left + x * size + 'px',
        top: box.top + y * size + 'px',
        backgroundImage: tracks[i] !== 'boss1' ? artwork(i) : '',
        backgroundSize: box.width * (tracks[i] !== 'boss1' ? 1 : 2) + 'px auto',
        backgroundPosition:
          tracks[i] !== 'boss1'
            ? -x * size + 'px ' + -y * size + 'px'
            : -x * size - (i % 2) * box.width + 'px ' + (-y * size - (i > 1 ? box.width : 0)) + 'px',
      });
      document.body.append(tile);
      const dx = (x - 4) * size,
        dy = (y - 4) * size;
      const a = tile.animate(
        [
          { opacity: 1, transform: 'none' },
          {
            opacity: 0,
            transform: 'translate(' + dx * 1.1 + 'px,' + dy * 1.3 + 'px) rotate(' + (x - y) * 10 + 'deg) scale(.05)',
          },
        ],
        { duration: 420, delay: (x + y) * 7, fill: 'both', easing: 'ease-in' }
      );
      a.onfinish = () => tile.remove();
    }
  $('voyage').animate(
    [
      { transform: 'scale(1.42)', opacity: 0.2 },
      { transform: 'scale(1)', opacity: 1 },
    ],
    { duration: 950, easing: 'ease-out' }
  );
}
