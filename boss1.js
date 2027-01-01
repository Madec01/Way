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
