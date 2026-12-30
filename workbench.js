import { roles, active, audible, layer, mixNotes, byTime, protectedNote, share, place } from './layers.js';
import { features, inspectSource, localSource, mergeAnalysis, stemRoles } from './source-rack.js';
import { arrange, propose } from './arrange.js';
const $ = id => document.getElementById(id);
function el(tag, text, cls) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
function btn(text, fn, on = false) {
  const b = el('button', text);
  b.type = 'button';
  b.setAttribute('aria-pressed', String(on));
  b.onclick = async () => {
    try {
      await fn(b);
    } catch (e) {
      $('benchInfo').textContent = e.message;
    }
  };
  return b;
}
function line(...children) {
  const d = el('div', null, 'benchLine');
  d.append(...children);
  return d;
}
function select(items, value, fn) {
  const node = el('select');
  for (const [id, title] of Object.entries(items)) node.add(new Option(title, id));
  node.value = value ?? '';
  if (fn) node.onchange = () => fn(node.value);
  return node;
}
function input(value, type = 'text', fn) {
  const n = el('input');
  n.type = type;
  n.value = value;
  n.maxLength = 80;
  if (fn) n.onchange = () => fn(n.value);
  return n;
}
function label(name, node) {
  const n = el('label', name);
  n.append(node);
  return n;
}
export function download(data, name) {
  const link = el('a');
  link.download = name + '.json';
  link.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
const gestures = {
  '': 'Automatique',
  tap: 'Tap',
  cut: 'Slice',
  hold: 'Hold',
  flow: 'Flow',
  double: 'Double',
  rest: 'Repos',
};
export function workbench(api) {
  const modal = el('dialog');
  modal.id = 'workbench';
  const title = el('h2'),
    content = el('div'),
    info = el('p');
  info.id = 'benchInfo';
  info.role = 'status';
  const exit = btn('Fermer', () => modal.close());
  modal.append(line(title, exit), info, content);
  document.body.append(modal);
  const show = text => {
    api.stop();
    title.textContent = text;
    info.textContent = '';
    content.replaceChildren();
    if (!modal.open) modal.showModal();
  };
  const state = () => api.state();
  const touch = fn => {
    api.mutate(fn);
  };
  const optSources = s =>
    Object.fromEntries([['', 'Toutes les sources'], ['master', 'Master'], ...s.sources.map(r => [r.id, r.instrument])]);
  function layers() {
    show('Pistes et prises');
    const { s, start, end, locks } = state(),
      l = active(s);
    const role = select(roles, 'drums');
    const create = n => {
      s.layers.push(n);
      s.active = n.id;
    };
    const action = fn => () => {
      touch(fn);
      layers();
    };
    content.append(
      line(
        role,
        btn(
          '+ Piste',
          action(() => create(layer(role.value)))
        ),
        btn(
          'Dupliquer',
          action(() =>
            create({
              ...structuredClone(l),
              id: crypto.randomUUID(),
              enabled: false,
              solo: false,
              name: l.name + ' · copie',
            })
          )
        )
      )
    );
    for (const item of s.layers) {
      const flag = (key, text) =>
        btn(
          text,
          action(() => (item[key] = !item[key])),
          item[key]
        );
      const name = input(item.name, 'text', val => {
        if (val.trim()) touch(() => (item.name = val.trim()));
      });
      name.setAttribute('aria-label', 'Nom de piste');
      const row = line(
        btn(
          item === l ? '●' : '○',
          action(() => (s.active = item.id)),
          item === l
        ),
        name,
        select(roles, item.role, v => touch(() => (item.role = v))),
        el('small', item.notes.length + ' gestes'),
        flag('enabled', 'Active'),
        flag('hidden', 'Masquée'),
        flag('solo', 'Solo'),
        flag('locked', 'Verrou')
      );
      if (item !== l)
        row.append(
          btn(
            'Fusionner',
            action(() => {
              if (l.locked || item.locked) throw Error('Piste verrouillée.');
              create({
                ...layer(l.role, l.name + ' + ' + item.name, structuredClone([...l.notes, ...item.notes]).sort(byTime)),
                enabled: false,
              });
            })
          )
        );
      if (s.layers.length > 1)
        row.append(
          btn(
            '×',
            action(() => {
              if (item.locked || item.notes.some(n => protectedNote(n, locks))) throw Error('Piste ou passage verrouillé.');
              if (confirm('Supprimer ' + item.name + ' ? Les prises brutes seront conservées.')) {
                s.layers = s.layers.filter(a => a !== item);
                if (l === item) s.active = s.layers[0].id;
              }
            })
          )
        );
      content.append(row);
    }
    content.append(
      el(
        'p',
        'Une copie, une fusion ou une variante commence désactivée. Active-la et choisis Solo pour l’écouter seule. Les pistes masquées restent jouables.'
      )
    );
    content.append(el('h3', 'Prises brutes · ' + s.takes.length));
    for (const raw of [...s.takes].reverse()) {
      content.append(
        line(
          el(
            'span',
            raw.name + ' · ' + raw.take.strokes.length + ' gestes · ' + (raw.notes[0]?.time ?? 0).toFixed(2) + ' s'
          ),
          btn('Comparer', () => {
            api.compare(raw.notes);
            modal.close();
          }),
          btn('Écouter', () => {
            modal.close();
            api.preview(raw.notes);
          }),
          btn(
            'Variante A–B',
            action(() => place(s, raw, 'variant', locks, start, end))
          ),
          btn('↓ Brut', () => download({ ...share(api.data()), take: raw.take, notes: raw.notes }, raw.name + '.rift'))
        )
      );
    }
  }
  function sources() {
    show('Sources locales');
    const { s, base, music } = state();
    const add = el('input');
    add.type = 'file';
    add.accept = 'audio/*,.wav,.mp3,.mid,.midi,.json';
    if(['attraction2','finalbattle'].includes(base.track))add.accept+=',.zip';
    add.multiple = true;
    add.id = 'sourceFiles';
    const master = base.audio;
    content.append(
      el(
        'p',
        'Master · ' +
          music.duration.toFixed(3) +
          ' s · ' +
          (master.stream?.sample_rate || master.sampleRate || music.sampleRate) +
          ' Hz · ' +
          master.sha256.slice(0, 12)
      ),
      label('Stems, MIDI ou stems.analysis.json', add),
      el(
        'p',
        'Les stems restent sur cet appareil. « Écouter » isole les sources cochées à la lecture des pistes. Décalage positif = source retardée. Après rechargement, rattache les fichiers pour les entendre.'
      )
    );
    add.onchange = async () => {
      let files = [...add.files];
      add.disabled = true;
      try {
        if(base.track==='attraction2') files=await (await import('./attraction.js')).expandAttraction(files);
        if(base.track==='finalbattle') files=await (await import('./attraction.js')).expandBattle(files);
        const decoder=base.track==='finalbattle'?new OfflineAudioContext(2,1,24000):api.audio;
        let next = [...s.sources],
          grid;
        for (const file of files.sort((a, b) => Number(/\.json$/i.test(a.name)) - Number(/\.json$/i.test(b.name)))) {
          info.textContent = 'Lecture · ' + file.name;
          if (/\.json$/i.test(file.name)) {
            const report = JSON.parse(await file.text());
            next = mergeAnalysis(next, report, master.sha256);
            grid = report.grid;
            continue;
          }
          const src = await inspectSource(decoder, music, file, next);
          const match = next.find(item => item.sha256 === src.sha256);
          if (!match) next.push(src);
          else next[next.indexOf(match)] = { ...src, ...match, match: src.match };
        }
        if (s !== state().s) return;
        touch(() => {
          s.sources = next;
          if (grid?.bpm && confirm('Utiliser le tempo du manifeste (' + grid.bpm + ' BPM) ?')) api.sourceGrid(grid);
        });
        sources();
        info.textContent = next.length + ' sources · Empreintes vérifiées';
      } catch (e) {
        info.textContent = e.message;
      } finally {
        add.disabled = false;
      }
    };
    for (const src of s.sources) {
      const isAudio = !!localSource(src);
      const name = input(src.instrument, 'text', v => touch(() => (src.instrument = v)));
      const type = select(Object.fromEntries(stemRoles.map(k => [k, roles[k]])), src.role, v => touch(() => (src.role = v)));
      const off = input(Math.round(src.offset * 1000), 'number', v =>
        touch(() => {
          src.offset = +v / 1000;
          src.adjusted = true;
        })
      );
      const toggle = (key, text) =>
        btn(
          text,
          () => {
            touch(() => (src[key] = !src[key]));
            sources();
          },
          src[key]
        );
      const row = line(name, type, label('Décalage (ms)', off), toggle('muted', 'Exclure de l’analyse'));
      if (isAudio) row.append(toggle('listen', 'Écouter'));
      const match = src.match;
      if (match && match.offset)
        row.append(
          btn('Appliquer ' + Math.round(match.offset * 1000) + ' ms', () => {
            touch(() => {
              src.offset = match.offset;
              src.adjusted = true;
            });
            sources();
          })
        );
      row.append(
        btn('Retirer', () => {
          touch(() => (s.sources = s.sources.filter(a => a !== src)));
          sources();
        })
      );
      const rate = Number(master.stream?.sample_rate || master.sampleRate);
      const details = [
        src.sha256.slice(0, 10),
        src.events.length + ' événements',
        src.duration?.toFixed(3) + ' s',
        src.sampleRate ? src.sampleRate + ' Hz' : src.midi ? 'MIDI' : 'Fréquence non vérifiée',
      ];
      if (Math.abs(src.duration - master.duration) > 0.04) details.push('⚠ durée différente');
      if (rate && src.sampleRate && rate !== src.sampleRate) details.push('⚠ fréquence différente');
      if (match)
        details.push(
          (match.confidence < 0.15 ? 'Alignement incertain' : 'Estimation') + ' · ' + Math.round(match.offset * 1000) + ' ms'
        );
      if (!isAudio && !src.midi) details.push('Fichier à rattacher');
      content.append(row, el('p', details.join(' · ')));
    }
  }
  function profiles() {
    show('Interprétation');
    const { s, start, end, duration } = state(),
      l = active(s);
    const target = select({ track: 'Piste · ' + l.name, song: 'Morceau' }, 'track');
    const src = select({ ...Object.fromEntries(stemRoles.map(k => [k, 'Rôle · ' + roles[k]])), ...optSources(s) }, '');
    const side = select({ 0: 'Deux mains', '-1': 'Gauche', 1: 'Droite' }, '0'),
      g = select(gestures, '');
    const a = input(start, 'number'),
      b = input(end, 'number');
    content.append(
      line(target, src, side, g),
      line(
        label('A (s)', a),
        label('B (s)', b),
        btn('+ Règle', () => {
          if (+a.value < 0 || +b.value > duration || +b.value <= +a.value) throw Error('Bornes invalides.');
          touch(() => {
            (target.value === 'track' ? l : s).profiles.push({
              start: +a.value,
              end: +b.value,
              side: +side.value,
              gesture: g.value,
              sourceId: src.value,
            });
          });
          profiles();
        })
      )
    );
    for (const obj of [s, l])
      for (const p of obj.profiles)
        content.append(
          line(
            el(
              'span',
              [
                obj.name || 'Morceau',
                p.start + '–' + p.end + ' s',
                optSources(s)[p.sourceId] || p.sourceId,
                gestures[p.gesture],
                p.side === -1 ? 'Gauche' : p.side ? 'Droite' : 'Auto',
              ].join(' · ')
            ),
            btn('Retirer', () => {
              touch(() => (obj.profiles = obj.profiles.filter(q => q !== p)));
              profiles();
            })
          )
        );
  }
  function correction() {
    $('fixPanel').classList.remove('suggested');
    show('Correction · A–B');
    const c = state(),
      l = active(c.s);
    if (l.locked) {
      info.textContent = 'Déverrouille cette piste pour la corriger.';
      return;
    }
    const mode = select({ raw: 'Brut', light: 'Légère', musical: 'Musicale', custom: 'Personnalisée' }, 'musical');
    const source = select(optSources(c.s), '');
    const max = input(100, 'number');
    max.min = 1;
    max.max = 500;
    const list = el('div');
    let changes = [];
    const run = () => {
      list.replaceChildren();
      changes = [];
      const proposals = propose(l.notes, {
        ...c,
        mode: mode.value,
        limit: Math.max(0.001, Math.min(0.5, +max.value / 1000)),
        sourceId: source.value,
      });
      info.textContent = proposals.length + ' propositions · ' + c.start.toFixed(2) + ' à ' + c.end.toFixed(2) + ' s';
      for (const p of proposals) {
        const box = input('', 'checkbox');
        box.checked = !p.conflict;
        box.disabled = !!p.conflict;
        changes.push({ box, p });
        const delta = key => Math.round((p.after[key] - p.before[key]) * 1000);
        list.append(
          line(
            box,
            el(
              'span',
              p.before.time.toFixed(3) +
                ' s · ' +
                p.before.kind +
                ' → ' +
                p.after.kind +
                ' · début ' +
                delta('time') +
                ' ms · fin ' +
                delta('end') +
                ' ms' +
                (p.before.kind === 'flow' ? ' · courbe lissée' : '')
            ),
            el(
              'small',
              [
                optSources(c.s)[p.sourceId] || p.sourceId,
                p.eventId,
                Math.round(p.confidence * 100) + ' %',
                p.reason,
                p.conflict,
              ]
                .filter(Boolean)
                .join(' · ')
            )
          )
        );
      }
    };
    for (const node of [mode, source, max]) node.onchange = run;
    max.oninput = () => {
      mode.value = 'custom';
    };
    const result = () => {
      const edits = new Map(changes.filter(x => x.box.checked && !x.p.conflict).map(({ p }) => [p.index, p.after]));
      return l.notes.map((n, i) => edits.get(i) ?? n).sort(byTime);
    };
    content.append(
      line(mode, source, label('Seuil (ms)', max)),
      line(
        btn('Aucun', () => changes.forEach(x => (x.box.checked = false))),
        btn('Tous sauf conflits', () => changes.forEach(x => (x.box.checked = !x.p.conflict))),
        btn('Comparer', () => {
          api.compare(result());
          modal.close();
        }),
        btn('Accepter la sélection', () => {
          const next = result();
          const issue = api.check(next);
          if (issue && !api.check(l.notes)) throw Error(issue);
          touch(() => (l.notes = next));
          modal.close();
        })
      ),
      list
    );
    run();
  }
  function generation() {
    show('Arrangements');
    const ctx = state(),
      s = ctx.s,
      l = active(s);
    const summary = el('p'),
      list = el('div');
    const regen = btn('Régénérer la piste A–B', () => {
      if (l.locked) throw Error('Piste verrouillée.');
      const generated = arrange(l.notes, { ...ctx, regenerate: true });
      summary.textContent = generated.report.join(' · ');
      api.compare(generated.notes);
      regen.disabled = true;
      list.replaceChildren(
        btn('Appliquer A–B', () => {
          touch(() => {
            l.notes = generated.notes;
            l.fx = [
              ...(l.fx || []).filter(
                f =>
                  f.time < ctx.start || f.time >= ctx.end || protectedNote({ time: f.time, end: f.end ?? f.time }, ctx.locks)
              ),
              ...generated.fx,
            ].sort((a, b) => a.time - b.time);
          });
          modal.close();
        }),
        btn('Voir la comparaison', () => modal.close())
      );
    });
    const showFinals = () => {
      list.replaceChildren();
      for (const [key, f] of Object.entries(s.finals)) {
        const warning = api.check(f.notes, f.difficulty);
        list.append(
          line(
            el('span', key + ' · ' + f.notes.length + ' gestes'),
            btn('Tester', () => {
              modal.close();
              api.preview(f.notes, f);
            }),
            btn('↓ Partition', () =>
              download({ ...share(api.data()), ...f, report: undefined, edition: key }, key + '.rift')
            )
          ),
          el('p', warning || f.report.join(' · '))
        );
      }
    };
    content.append(
      line(
        regen,
        btn('Décliner les 4 niveaux + Solo', async button => {
          const worker = new Worker(new URL('./arrange-worker.js', import.meta.url), { type: 'module' });
          button.disabled = regen.disabled = true;
          list.replaceChildren();
          summary.textContent = 'Arrangement 0 / 8';
          let cancel;
          try {
            const next = await new Promise((resolve, reject) => {
              cancel = () => resolve(null);
              modal.addEventListener('close', cancel, { once: true });
              worker.onerror = e => reject(Error(e.message || 'Génération impossible.'));
              worker.onmessage = ({ data }) => {
                if (data.finals) resolve(data.finals);
                else summary.textContent = 'Arrangement ' + data.progress + ' / 8';
              };
              worker.postMessage({
                notes: mixNotes(s),
                context: {
                  duration: ctx.duration,
                  bpm: ctx.bpm,
                  marks: ctx.marks,
                  moments: ctx.moments,
                  locks: ctx.locks,
                  sources: s.sources,
                  base: { fx: api.data().fx },
                  profiles: [
                    ...s.profiles,
                    ...audible(s).flatMap(layer =>
                      layer.profiles.map(p => ({
                        ...p,
                        sourceId:
                          p.sourceId || (!['master', 'flow', 'left', 'right'].includes(layer.role) ? layer.role : ''),
                      }))
                    ),
                  ],
                },
              });
            });
            if (!next || !modal.open || s !== state().s) return;
            touch(() => (s.finals = next));
            summary.textContent = '8 arrangements · pistes de travail conservées';
            showFinals();
          } finally {
            worker.terminate();
            modal.removeEventListener('close', cancel);
            button.disabled = regen.disabled = false;
          }
        })
      ),
      summary,
      list
    );
    showFinals();
  }
  function versions() {
    show('Versions locales');
    const c = state();
    const mark = btn('Créer un point de restauration', async () => {
      await api.saveVersion();
      versions();
    });
    content.append(
      line(
        mark,
        btn('↓ Projet complet', () => download(api.data(), 'atelier-v3')),
        btn('↓ Partition active', () => download(share(api.data()), 'partition.rift')),
        btn('↓ Intentions', () => download({ version: 1, audio: c.base.audio, musicMap: c.base.musicMap }, 'moments')),
        btn('↓ Analyse des sources', () =>
          download({ version: 1, audio: c.base.audio, sources: c.s.sources }, 'stems.analysis')
        )
      )
    );
    api.versions().then(ids => {
      if (title.textContent === 'Versions locales')
        for (const id of ids.reverse())
          content.append(
            line(
              el('span', id),
              btn('Restaurer', async () => {
                await api.restoreVersion(id);
                modal.close();
              })
            )
          );
    });
  }
  for (const [id, fn] of Object.entries({
    layerPanel: layers,
    sourcePanel: sources,
    profilePanel: profiles,
    fixPanel: correction,
    arrangePanel: generation,
    generate: generation,
    versionPanel: versions,
  }))
    $(id).onclick = fn;
}

export function trackView(api) {
  const wave = $('layerWave'),
    c = wave.getContext('2d');
  let rows = [],
    multi = false,
    chosen = new Set(),
    drag = null,
    sx = 1;
  const pad = 116,
    height = 44;
  function draw(s, left, zoom, t) {
    if ($('trackBoard').hidden) return;
    rows = [...s.layers.filter(l => !l.hidden), ...s.sources];
    const w = wave.clientWidth,
      h = Math.max(1, rows.length) * height;
    const d = Math.min(devicePixelRatio, 2);
    if (wave.width !== Math.round(w * d) || wave.height !== Math.round(h * d)) {
      wave.width = Math.round(w * d);
      wave.height = Math.round(h * d);
      wave.style.height = h + 'px';
    }
    c.setTransform(d, 0, 0, d, 0, 0);
    c.fillStyle = '#061322';
    c.fillRect(0, 0, w, h);
    c.font = '12px system-ui';
    sx = (w - pad) / zoom;
    const X = time => pad + sx * (time - left);
    rows.forEach((l, i) => {
      const y = i * height;
      if (l === active(s)) {
        c.fillStyle = '#133550';
        c.fillRect(0, y, w, height);
      }
      c.fillStyle = '#243b5a';
      c.fillRect(0, y, w, 1);
      c.fillStyle = '#d5efff';
      c.fillText(l.name || l.instrument, 5, y + 16, pad - 9);
      c.fillStyle = '#83b8d5';
      c.fillText(
        l.notes
          ? [l.locked ? 'Verrou' : '', l.solo ? 'Solo' : '', l.enabled ? l.notes.length : 'Muette'].join(' ')
          : l.role + ' · ' + Math.round(l.offset * 1000) + ' ms',
        5,
        y + 33,
        pad - 9
      );
      c.save();
      c.beginPath();
      c.rect(pad, y, w - pad, height);
      c.clip();
      if (l.notes) {
        for (const n of l.notes) {
          if (n.end < left || n.time > left + zoom) continue;
          const x = X(n.time) + (drag && chosen.has(n) ? drag.delta * sx : 0),
            v = y + (n.side < 0 ? 12 : 32);
          c.fillStyle = chosen.has(n)
            ? 'white'
            : { tap: '#54e4ff', cut: '#ff547a', flow: '#c285ff', hold: '#ffc85f' }[n.kind];
          if (n.end > n.time) c.fillRect(x, v - 2, (n.end - n.time) * sx, 4);
          c.beginPath();
          if (n.kind === 'cut') {
            c.moveTo(x, v - 8);
            c.lineTo(x + 7, v);
            c.lineTo(x, v + 8);
            c.lineTo(x - 7, v);
          } else if (n.kind === 'tap') c.arc(x, v, 6, 0, 2 * Math.PI);
          else c.roundRect(x - 5, v - 6, 10, 12, 3);
          c.fill();
        }
      } else {
        const data = localSource(l);
        if (data) {
          const { peaks } = features(data);
          c.fillStyle = '#74cedd';
          for (let x = pad; x < w; x++) {
            const j = Math.floor((left + (x - pad) / sx - l.offset) * 200);
            let amp = 0;
            for (let k = 0; k < Math.ceil(200 / sx); k++) amp = Math.max(amp, peaks[j + k] || 0);
            c.fillRect(x, y + 22 - amp * 20, 1, 1 + 40 * amp);
          }
        }
        c.fillStyle = '#ffcb70';
        for (const e of l.events)
          if (e.type === 'onset' || e.type === 'note')
            c.fillRect(X(e.time + l.offset), y + (Number.isFinite(e.pitch) ? Math.min(37,Math.max(3,56-e.pitch*.52)) : 5), Math.max(1, ((e.end ?? e.time) - e.time) * sx), 4);
      }
      c.restore();
    });
    c.fillStyle = '#fff';
    c.fillRect(X(t), 0, 1, h);
    $('selectionCount').textContent = chosen.size + ' sélectionné(s)';
  }
  const clear = () => {
    chosen.clear();
    drag = null;
  };
  function shift(dt, remove = false) {
    const { s, locks, duration } = api.state(),
      l = active(s);
    if (!chosen.size || l.locked) return;
    const targets = l.notes.filter(n => chosen.has(n));
    if (
      targets.some(
        n =>
          protectedNote(n, locks) ||
          n.time + dt < 0 ||
          n.end + dt > duration ||
          protectedNote({ time: n.time + dt, end: n.end + dt }, locks)
      )
    )
      return api.message('Déplacement bloqué par une borne ou un verrou.', true);
    api.mutate(() => {
      if (remove) l.notes = l.notes.filter(n => !chosen.has(n));
      else
        for (const n of targets) {
          n.time += dt;
          n.end += dt;
          for (const p of n.path || []) p.time += dt;
        }
      l.notes.sort(byTime);
    });
    if (!remove) chosen = new Set(targets);
    api.draw();
  }
  wave.onpointerdown = e => {
    const rect = wave.getBoundingClientRect(),
      x = e.clientX - rect.left,
      y = e.clientY - rect.top;
    const l = rows[Math.floor(y / height)];
    if (!l?.notes) return;
    const { s, left } = api.state();
    if (active(s) !== l) api.focus(l);
    if (x < pad) return;
    const time = left + (x - pad) / sx;
    const n = l.notes.find(n => n.side === (y % height < 22 ? -1 : 1) && Math.abs(n.time - time) * sx < 12);
    if (!multi && !e.shiftKey && !chosen.has(n)) chosen.clear();
    if (n) {
      if (multi && chosen.has(n)) chosen.delete(n);
      else chosen.add(n);
      drag = { x, delta: 0 };
      wave.setPointerCapture(e.pointerId);
    }
    api.seek(time);
  };
  wave.onpointermove = e => {
    if (drag) {
      drag.delta = Math.round((1000 * (e.clientX - wave.getBoundingClientRect().left - drag.x)) / sx) / 1000;
      api.draw();
    }
  };
  wave.onpointerup = () => {
    const dx = drag?.delta;
    drag = null;
    if (dx) shift(dx);
    api.draw();
  };
  wave.onpointercancel = () => {
    drag = null;
    api.draw();
  };
  $('selectMany').onclick = e => {
    multi = !multi;
    e.target.setAttribute('aria-pressed', multi);
  };
  $('selectRegion').onclick = () => {
    const { s, start, end } = api.state();
    chosen = new Set(active(s).notes.filter(n => n.time >= start && n.time < end));
    api.draw();
  };
  $('shiftBack').onclick = () => shift(-0.01);
  $('shiftFwd').onclick = () => shift(0.01);
  $('deleteMany').onclick = () => shift(0, true);
  return { draw, clear };
}
