// The lighting, tempo map and immutable master are shared with Voyage.
export function bossArrangement(world, book, difficulty) {
  const page = book.charts?.[difficulty];
  if (
    world.track !== 'boss1' ||
    world.variant !== 'voyage' ||
    ![42,49,51].includes(book.edition) ||
    book.sha256 !== world.audio.sha256 ||
    !Array.isArray(page?.notes) ||
    !Array.isArray(page.soloNotes)
  )
    throw Error('Partition Boss 1 incompatible');
  const { variant, ...shared } = world;
  return { ...shared, name: 'Boss 1', edition: book.edition, difficulty, notes: page.notes, soloNotes: page.soloNotes };
}

// V69 ships both thumb arrangements already orchestrated, including ribbons.
export function instrumentalArrangement(world, book, mode) {
  const page = book.charts?.[mode];
  if (world.variant !== 'voyage' || (book.edition !== 69 && !(world.track === "roboticdancebattle" && book.edition === 110) && !(world.track === "myboy" && book.edition === 101) && !(world.track === "boss1" && book.edition === 80)) || book.sha256 !== world.audio.sha256 ||
      !page?.notes?.length || !page.soloNotes?.length) throw Error('Partition instrumentale incompatible');
  const { variant, ...shared } = world;
  const title = mode === 'voyage' ? {variant} : {name:world.name.split(' · ')[0],difficulty:mode};
  return {...shared,...title,edition:book.edition,notes:page.notes,soloNotes:page.soloNotes};
}

// Pick complete replies within four real beats. The beat map groups attacks,
// never quantizes them. Give each hand time to reset after a cut or a hold.
function arrangePhrases(base, top, beats, goal, expert, solo) {
  const notes = base.slice();
  const spacing = (a,b) => (expert ? .26 : .355) + (a.kind==='cut'||b.kind==='cut' ? .06 : 0);
  const cross = expert ? .175 : .218;
  const used = new Set(base.map(n => n.sourceId).filter(Boolean));
  const groups = new Map();
  const chords = new Set();
  for (let i=1;i<top.length;i++) {
    if (top[i].time === top[i-1].time) chords.add(top[i].time);
  }
  let beat = 0;
  for (const n of top) {
    if (!['tap','cut'].includes(n.kind) || n.time !== n.end || n.duet ||
        (n.sourceId && used.has(n.sourceId))) continue;
    while (beat+1 < beats.length && beats[beat+1] <= n.time) beat++;
    const bar = Math.floor(beat/4);
    const group = groups.get(bar) ?? {events:[], weight:0};
    groups.set(bar,group);
    const simultaneous = base.find(a=>a.time===n.time);
    if (simultaneous && (solo || !expert || !chords.has(n.time) ||
        simultaneous.kind !== 'tap' || n.kind !== 'tap' || simultaneous.instrument === n.instrument)) continue;
    if (base.some(a => a.end > a.time
      ? n.time >= a.time-.55 && n.time <= a.end+.55
      : a.time !== n.time && Math.abs(a.time-n.time) < cross)) continue;
    const melodic = !/drum|kick|snare|percussion/i.test(n.instrument ?? n.source);
    group.weight += (simultaneous ? 4 : 0) + (n.confidence ?? .5) + (melodic ? .5 : 0);
    group.events.push(n);
  }
  for (const {events} of [...groups.values()].sort((a,b)=>b.weight-a.weight)) {
    for (const n of events) {
      if (notes.length >= goal) break;
      if (n.sourceId && used.has(n.sourceId)) continue;
      const near = notes.filter(a=>Math.abs(a.time-n.time)<.55);
      const blockers = side => near.filter(a => {
        const gap = Math.abs(n.time-a.time);
        if (side===a.side) return gap < spacing(a,n);
        if (gap) return gap < cross;
        return solo || !expert || !chords.has(n.time) || a.kind!=='tap' ||
          n.kind!=='tap' || a.instrument===n.instrument;
      });
      const hands = [n.side,-n.side];
      let hand = hands.find(side=>!blockers(side).length);
      // Turn an isolated offbeat into a three-hit left/right/left figure.
      // Only move a single short tap, never a chord, cut or occupied thumb.
      if (!hand && expert && !solo && near.every(a=>a.time!==n.time)) {
        for (const side of hands) {
          const conflicts = blockers(side);
          const a = conflicts[0];
          if (conflicts.length!==1 || a.kind!=='tap' || a.side!==side) continue;
          if (notes.some(b=>b!==a && (a.time===b.time ||
              (b.side===-side && Math.max(a.time-b.end,b.time-a.end)<spacing(a,b)) ||
              (b.end>b.time && Math.max(a.time-b.end,b.time-a.end)<.55)))) continue;
          notes[notes.indexOf(a)] = {...a,side:-side};
          hand = side;
          break;
        }
      }
      if (!hand) continue;
      const copy = {...n, side:hand};
      if (hand !== n.side && copy.direction)
        copy.direction = copy.direction.replace(/left|right/,d=>d==='left'?'right':'left');
      notes.push(copy);
      used.add(n.sourceId);
    }
  }
  return notes.sort((a,b)=>a.time-b.time);
}

// A falling phrase calls for a return stroke. Leave isolated hits, chords
// and every sustained gesture on their authored side and direction.
function returnStrokes(notes) {
  const previous = new Map();
  return notes.map((n,i)=>{
    const last = previous.get(n.instrument);
    previous.set(n.instrument,n);
    if (n.kind!=='cut' || !last || n.time-last.time>1.8 ||
        notes[i-1]?.time===n.time || notes[i+1]?.time===n.time ||
        !(n.pitch < last.pitch) || !n.direction?.startsWith('up-')) return n;
    return {...n,direction:n.direction.replace('up-','down-')};
  });
}

export function concertArrangement(world, book, mode) {
  const level = instrumentalArrangement(world, book, mode);
  if (mode !== 'expert' && mode !== 'normal') return level;
  const expert = mode === 'expert';
  for (const key of ['notes','soloNotes']) {
    const base = level[key], first = book.charts.accessible[key], top = book.charts.rift[key];
    const goal = Math.min(Math.floor(top.length*.95), Math.max(
      Math.round(base.length*(expert ? 1.06 : 1.02)),
      Math.round(first.length+(top.length-first.length)*(expert ? .79 : .435))));
    const notes = arrangePhrases(base,top,world.beats,goal,expert,key==='soloNotes');
    level[key] = expert ? returnStrokes(notes) : notes;
  }
  return level;
}
