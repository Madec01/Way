import { setArt } from './shelf.js';
import { arrange, addEntrances, melodicPhrases } from './setlist.js';
import { chapterAt } from './itinerary.js';

// One object per named Mix. IndexedDB stores only three IDs, their order,
// the mode and optional user-supplied File objects, never decoded songs.
async function library(action, name, entry) {
  const db = await new Promise((resolve, reject) => {
    const request = indexedDB.open('way-rift-mixes', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('mixes');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction('mixes', action === 'get' || action === 'list' ? 'readonly' : 'readwrite');
      const mixes = tx.objectStore('mixes');
      const result =
        action === 'list' ? mixes.getAllKeys() : action === 'put' ? mixes.put(entry, name) : mixes[action](name);
      tx.oncomplete = () => resolve(result.result);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

function collection(dialog, { lineup, read, restore, notify, validate }) {
  const box = document.createElement('div');
  box.className = 'mixLibrary';
  box.innerHTML = `<select id="savedMixes" aria-label="Rappeler un Mix"><option value="">Mes Mix</option></select>
    <input id="mixName" type="text" maxlength="42" autocomplete="off" placeholder="Nom du Mix" aria-label="Nom du Mix">
    <button id="saveMix">Enregistrer</button>
    <button id="deleteMix" disabled aria-label="Supprimer ce Mix" title="Supprimer ce Mix">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/></svg>
    </button>`;
  dialog.querySelector('#lineup').after(box);
  const saved = box.querySelector('select'),
    name = box.querySelector('input');
  const save = box.querySelector('#saveMix'),
    remove = box.querySelector('#deleteMix');
  const details = document.createElement('details');
  details.id = 'mixStems';
  details.innerHTML = `<summary>Entrées instrumentales <small>Facultatif</small></summary>
    <p>Ajoute une piste isolée par titre, exportée depuis le même instant zéro, silences compris, avec la même durée. Elle cède sa place au mix complet en quatre temps. Les fichiers restent sur cet appareil.</p>`;
  box.after(details);
  let busy = false,
    unique = false,
    attachments = {};
  const rows = Array.from({ length: 3 }, () => {
    const row = document.createElement('div');
    row.innerHTML = `<span></span><label><span>+ Piste</span><input type="file" accept="audio/*,.wav,.mp3,.flac"></label><button>Retirer</button>`;
    const input = row.querySelector('input'),
      clear = row.querySelector('button');
    input.onchange = () => {
      const file = input.files[0];
      input.value = '';
      if (!file) return;
      attachments[input.dataset.track] = file;
      refresh();
      notify('Piste ajoutée · Enregistre le Mix pour la conserver.');
    };
    clear.onclick = () => {
      delete attachments[input.dataset.track];
      refresh();
    };
    details.append(row);
    return row;
  });
  function refresh() {
    const { tracks, mode } = read();
    unique = new Set(tracks).size === 3;
    saved.disabled = busy || saved.options.length === 1;
    name.disabled = busy;
    save.disabled = busy || !unique;
    remove.disabled = busy || !saved.value;
    details.hidden = mode !== 'fusion';
    let count = 0;
    rows.forEach((row, i) => {
      const id = tracks[i],
        file = attachments[id];
      const input = row.querySelector('input');
      input.dataset.track = id;
      input.disabled = busy || !unique;
      input.setAttribute('aria-label', 'Piste de ' + lineup[i].selectedOptions[0].text);
      row.firstChild.textContent = lineup[i].selectedOptions[0].text;
      row.querySelector('label span').textContent = file?.name || '+ Piste';
      row.querySelector('button').hidden = !file;
      row.querySelector('button').disabled = busy;
      if (file) count++;
    });
    details.querySelector('small').textContent = count ? count + ' / 3' : 'Facultatif';
  }
  function clear() {
    saved.value = name.value = '';
    attachments = {};
    details.open = false;
    refresh();
  }
  async function list(current = '') {
    const names = await library('list');
    saved.replaceChildren(new Option('Mes Mix', ''), ...names.map(n => new Option(n, n)));
    saved.value = current;
    refresh();
    return names;
  }
  const guard = fn => async () => {
    try {
      await fn();
    } catch (e) {
      notify(
        e?.name === 'QuotaExceededError'
          ? 'Espace local insuffisant. Retire une piste ou libère de la place.'
          : 'Sauvegarde locale indisponible.'
      );
    }
  };
  const load = guard(() => list(saved.value));
  saved.onchange = guard(async () => {
    const id = saved.value;
    if (!id) {
      clear();
      validate();
      return;
    }
    const entry = await library('get', id);
    if (saved.value !== id || busy) return;
    if (
      !entry ||
      entry.tracks.length !== 3 ||
      entry.tracks.some(key => !Array.from(lineup[0].options).some(o => o.value === key))
    ) {
      await list();
      notify('Ce Mix est indisponible.');
      return;
    }
    attachments = entry.files || {};
    details.open = false;
    name.value = id;
    restore(entry);
  });
  save.onclick = guard(async () => {
    const id = name.value.trim().normalize('NFC');
    if (!id) {
      notify('Donne un nom à ton Mix.');
      name.focus();
      return;
    }
    const { mode, tracks } = read();
    if ((await library('list')).includes(id) && !confirm('Remplacer le Mix « ' + id + ' » ?')) return;
    const files = {};
    if (mode === 'fusion') for (const key of tracks) if (attachments[key]) files[key] = attachments[key];
    await library('put', id, { mode, tracks, files });
    await list(id);
    name.value = id;
    notify('Mix enregistré sur cet appareil.');
  });
  remove.onclick = guard(async () => {
    const id = saved.value;
    if (!id || !confirm('Supprimer le Mix « ' + id + ' » de cet appareil ?')) return;
    await library('delete', id);
    clear();
    await list();
    notify('Mix supprimé.');
  });
  return {
    load,
    refresh,
    clear,
    setBusy(on) {
      busy = on;
      refresh();
    },
    file: id => attachments[id],
  };
}

export function setupMixer({ audio, load, launch, stop, settings }) {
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
  const key = () => [mode === 'fusion' ? 'rift.mix37' : 'rift.mix33', mode, ...ids(), settings() + (ids().includes('boss1') ? '.v80' : '.v69')].join('.');
  const mixes = collection(dialog, {
    lineup: picks,
    read: () => ({ tracks: ids(), mode }),
    restore: entry => {
      mode = entry.mode;
      picks.forEach((s, i) => (s.value = entry.tracks[i]));
      refresh();
    },
    notify: text => (status.textContent = text),
    validate: refresh,
  });
  function refresh() {
    mixes.refresh();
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
        : 'Neuf passages entrelacés, découpés au fil des phrases musicales.';
    play.textContent = 'Jouer · ' + (mode === 'voyage' ? 'Voyage' : 'Fusion');
  }
  function busy(on) {
    mixes.setBusy(on);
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
      const trio = [...new Set([previous, ...options.map(o => o.value)])];
      picks.forEach((s, i) => (s.value = trio[i]));
      mixes.clear();
    }
    busy(false);
    refresh();
    dialog.showModal();
    mixes.load();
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
      if (mode === 'fusion') {
        // The beat-grid fallback keeps cached songs playable offline even
        // during a service worker upgrade from an earlier version.
        const table = await fetch('./mix-phrases.json', { signal: task.signal })
          .then(r => r.json())
          .catch(() => ({}));
        task.signal.throwIfAborted();
        for (const level of levels) level.phrases = melodicPhrases(level, table);
      }
      const set = arrange(levels, mode);
      if (mode === 'fusion')
        for (const [i, id] of ids().entries()) {
          const file = mixes.file(id);
          if (!file) continue;
          status.textContent = 'Préparation · ' + file.name;
          try {
            const pcm = await audio.decodeAudioData(await file.arrayBuffer());
            task.signal.throwIfAborted();
            addEntrances(audio, set, id, pcm);
          } catch (error) {
            if (task.signal.aborted) return;
            busy(false);
            refresh();
            status.textContent =
              picks[i].selectedOptions[0].text +
              ' · ' +
              (error instanceof RangeError ? error.message : 'Piste illisible. Essaie un WAV ou un MP3.');
            return;
          }
        }
      set.recordKey = key();
      const images = new Map();
      for (const clip of set.clips.slice(1)) {
        const { track, beats, fx } = clip.level;
        const index = Math.round(chapterAt(track, clip.from, beats, fx));
        const src = 'tracks/' + track + (track === 'myboy' ? '/mix/' : '/scenes/') + index + '.webp';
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
