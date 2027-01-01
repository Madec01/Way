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

// Apply only to the shipped arrangements, before hand, lane and clip selection.
import phrasing from './phrasing146.js';
export function concert(level,book,mode) {
  const score=phrasing[level.track];
  if(!score)return level;
  const result={...level};
  for(const key of ['notes','soloNotes']){
    const edit=score[mode+key];
    if(!edit || level[key].length!==edit.length)continue;
    const notes=level[key].concat(edit.additions.map(i=>book.charts.rift[key][i]));
    for(const [i,change] of edit.patches)notes[i]={...notes[i],...change};
    result[key]=notes.sort((a,b)=>a.time-b.time);
    // Robotic's alternating attacks land 229–239 ms apart. Allow a
    // two-tap answer on a single pad, then reserve a full beat to recover.
    if(level.track==='roboticdancebattle' && mode==='rift' && key==='soloNotes'){
      for(let i=1;i<notes.length-1;i++){
        const prev=notes[i-1], n=notes[i];
        if(prev.kind!=='tap' || n.kind!=='tap' || n.time-prev.time>=.25 ||
           n.time-prev.time<.225 || notes[i+1].time-n.time<.4)continue;
        notes[i]={...n,quickAnswer:prev.time};
      }
    }
  }
  return result;
}
