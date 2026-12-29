import { setArt } from './shelf.js';
import { arrange } from './setlist.js';
import { chapterAt } from './itinerary.js';

export function setupMixer({ load, launch, stop, settings }) {
  const $ = id => document.getElementById(id);
  const dialog = $('mixer'),
    status = $('setStatus'),
    play = $('launchSet');
  const tabs = [...$('mixTabs').children];
  const options = [...$('song').options];
  const picks = Array.from({ length: 3 }, (_, i) => {
    const card = document.createElement('label'),
      art = document.createElement('span'),
      number = document.createElement('b'),
      select = document.createElement('select');
    art.className = 'art';
    number.textContent = '0' + (i + 1);
    select.setAttribute('aria-label', 'Morceau ' + (i + 1));
    select.append(...options.map(o => o.cloneNode(true)));
    select.onchange = refresh;
    card.append(art, number, select);
    $('lineup').append(card);
    return select;
  });
  let mode = 'voyage',
    request,
    previous;
  const ids = () => picks.map(s => s.value);
  const key = () => ['rift.mix33', mode, ...ids(), settings()].join('.');
  function refresh() {
    for (const s of picks) setArt(s.parentNode.firstChild, s.selectedIndex);
    const unique = new Set(ids()).size === 3;
    const score = Number(localStorage.getItem(key()));
    play.disabled = !unique;
    status.textContent = !unique
      ? 'Choisis trois titres différents.'
      : score
        ? 'Record · ' + score.toLocaleString('fr-FR') + ' pts'
        : $('difficulty').selectedOptions[0].text + ' · ' + $('hand').selectedOptions[0].text;
    for (const b of tabs) b.setAttribute('aria-pressed', b.dataset.set === mode);
    $('setDescription').textContent =
      mode === 'voyage'
        ? 'Trois morceaux entiers. Traverse deux portails et garde ton combo.'
        : 'Neuf passages entrelacés. Les trois titres se croisent sur les temps forts.';
    play.textContent = 'Jouer · ' + (mode === 'voyage' ? 'Voyage' : 'Fusion');
  }
  function busy(on) {
    for (const b of [...tabs, ...picks, play]) b.disabled = on;
  }
  for (const b of tabs)
    b.onclick = () => {
      mode = b.dataset.set;
      refresh();
    };
  $('openMix').onclick = () => {
    stop();
    if (previous !== $('song').value) {
      previous = $('song').value;
      const trio = [...new Set([previous, 'boss1', 'mywork', 'evi6'])];
      picks.forEach((s, i) => (s.value = trio[i]));
    }
    busy(false);
    refresh();
    dialog.showModal();
  };
  $('closeMix').onclick = () => dialog.close();
  dialog.onclose = () => {
    if (!dialog.open) request?.abort();
  };
  play.onclick = async () => {
    busy(true);
    const task = (request = new AbortController());
    try {
      const levels = [];
      for (const id of ids()) {
        status.textContent = 'Chargement · ' + (levels.length + 1) + ' / 3';
        levels.push(await load(id, task.signal));
        task.signal.throwIfAborted();
      }
      const set = arrange(levels, mode);
      set.recordKey = key();
      const images = new Map();
      for (const clip of set.clips.slice(1)) {
        const { track, beats, fx } = clip.level;
        const index = Math.round(chapterAt(track, clip.from, beats, fx));
        const src = 'tracks/' + track + '/scenes/' + index + '.webp';
        if (!images.has(src)) {
          const img = new Image();
          img.src = src;
          images.set(src, img);
        }
        clip.view = images.get(src);
      }
      if (!dialog.open) return;
      request = null;
      dialog.close();
      await launch(set);
    } catch (e) {
      if (task.signal.aborted) return;
      if (!dialog.open) dialog.showModal();
      console.error(e);
      busy(false);
      refresh();
      status.textContent = 'Mix indisponible. Vérifie la connexion et réessaie.';
    }
  };
}
