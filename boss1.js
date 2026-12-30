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
