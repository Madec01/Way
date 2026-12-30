// The supplied MP3 stems run faster than the master. MIDI already follows
// the master tempo map and must never go through this audio conversion.
export async function alignAttraction(bytes, rate = 32000) {
  const offline = new OfflineAudioContext(2, Math.round(166.2535 * rate), rate);
  const source = offline.createBufferSource();
  source.buffer = await offline.decodeAudioData(bytes);
  source.playbackRate.value = 47851 / 48000;
  source.connect(offline.destination);
  source.start(0, (1404 / 48000) * source.playbackRate.value);
  return offline.startRendering();
}
export async function personalPack(level, files, progress, signal) {
  if(level.track==='finalbattle') return battlePack(level,files,progress,signal);
  files = await expandAttraction(files);
  const raw = await fetch('tracks/attraction2/instruments.json', { signal });
  const data = await raw.json();
  if (files.length !== 5 || data.audio.sha256 !== level.audio.sha256)
    throw Error('Sélectionne les cinq MP3 d’Attraction 2.');
  const order = ['drums', 'bass', 'synth', 'percussion', 'other'];
  const names = ['Batterie', 'Basse', 'Synthé', 'Percussions', 'Autres'];
  const groups = [];
  for (const file of files) {
    signal?.throwIfAborted();
    const bytes = await file.arrayBuffer();
    const sha = await digest(bytes);
    const i = order.indexOf(data.sources.find(s => s.originalSha256 === sha)?.id);
    if (i < 0 || groups[i]) throw Error('Piste inconnue ou en double · ' + file.name);
    progress('Calage · ' + names[i]);
    const buffer = await alignAttraction(bytes, navigator.deviceMemory <= 4 ? 24000 : 32000);
    groups[i] = { id: ['drums', 'bass', 'lead', 'perc', 'air'][i], name: names[i], clips: [{ buffer, start: 0 }] };
  }
  return { groups, gain: 0.77, sampleRate: 48000, signature: data.audio.sha256 + '.personal65' };
}

// Accept only the known export, so zip offsets and inflated lengths are trusted.
export async function expandAttraction(files) {
  if (files.length !== 1 || !files[0].name.toLowerCase().endsWith('.zip')) return files;
  const zip = files[0];
  if (
    zip.size > 10000000 ||
    (await digest(await zip.arrayBuffer())) !== 'fc9c1f58d9bcec81398091ca44d7c0e0d793655c1f996f4f8487a62865714945'
  )
    throw Error('Choisis le ZIP Stems original d’Attraction 2 ou ses cinq MP3.');
  const bytes = await zip.arrayBuffer(),
    v = new DataView(bytes),
    parts = [];
  // This archive uses ZIP64 with the size and position fields in extra block 0x0001.
  const uint64 = pos => Number(v.getBigUint64(pos, true));
  let ptr = uint64(uint64(bytes.byteLength - 34) + 48);
  for (let i = 0; i < 5; i++) {
    const extra = ptr + 46 + v.getUint16(ptr + 28, true),
      offset = uint64(extra + 20);
    const start = offset + 30 + v.getUint16(offset + 26, true) + v.getUint16(offset + 28, true);
    const stream = zip
      .slice(start, start + uint64(extra + 12))
      .stream()
      .pipeThrough(new DecompressionStream('deflate-raw'));
    const name = new TextDecoder().decode(bytes.slice(ptr + 46, ptr + 46 + v.getUint16(ptr + 28, true)));
    parts.push(new File([await new Response(stream).blob()], name, { type: 'audio/mpeg' }));
    ptr += 46 + v.getUint16(ptr + 28, true) + v.getUint16(ptr + 30, true) + v.getUint16(ptr + 32, true);
  }
  return parts;
}
async function digest(bytes) {
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), b => b.toString(16).padStart(2, '0')).join(
    ''
  );
}

// Standard ZIP export. Whitelist the original archive before trusting its directory.
export async function expandBattle(files) {
  if (files.length !== 1 || !/\.zip$/i.test(files[0].name)) return files;
  const zip = files[0];
  if (zip.size > 42000000 || await digest(await zip.arrayBuffer()) !== 'cbd7a99c37bbb035ecee1b1ba814c68249f46d6099a90540d6efec88209dc364')
    throw Error('Choisis le ZIP Stems original de Final Battle Drop ou ses onze MP3.');
  const bytes = await zip.arrayBuffer(), v = new DataView(bytes), parts = [];
  let ptr = v.getUint32(bytes.byteLength-6,true);
  for (let i=0;i<v.getUint16(bytes.byteLength-12,true);i++) {
    const length=v.getUint16(ptr+28,true);
    const name=new TextDecoder().decode(bytes.slice(ptr+46,ptr+46+length));
    if (/\.mp3$/i.test(name)) {
      const offset=v.getUint32(ptr+42,true);
      const start=offset+30+v.getUint16(offset+26,true)+v.getUint16(offset+28,true);
      let stream=zip.slice(start,start+v.getUint32(ptr+20,true)).stream();
      if(v.getUint16(ptr+10,true)===8)stream=stream.pipeThrough(new DecompressionStream('deflate-raw'));
      parts.push(new File([await new Response(stream).blob()],name,{type:'audio/mpeg'}));
    }
    ptr+=46+length+v.getUint16(ptr+30,true)+v.getUint16(ptr+32,true);
  }
  return parts;
}

async function battlePack(level,files,progress,signal) {
  files=await expandBattle(files);
  const data=await (await fetch('tracks/finalbattle/instruments.json',{signal})).json();
  if(files.length!==11||data.audio.sha256!==level.audio.sha256)throw Error('Sélectionne les onze MP3 de Final Battle Drop.');
  const groups=[
    ['drums','Batterie',['drums']],['bass','Basse',['bass']],['lead','Synthé',['synth','keyboard']],
    ['keys','Cuivres',['brass','percussion']],['strings','Cordes',['strings','woodwinds']],['air','Chœurs',['vocals','backing-vocals','fx']]
  ].map(([id,name,ids])=>({id,name,ids,clips:[]}));
  const seen=new Set(), decoder=new OfflineAudioContext(2,1,24000);
  for(const file of files){
    signal?.throwIfAborted();
    const bytes=await file.arrayBuffer(), sha=await digest(bytes);
    const source=data.sources.find(s=>!s.midi&&s.sha256===sha);
    const group=groups.find(g=>g.ids.includes(source?.id));
    if(!group||seen.has(sha))throw Error('Piste inconnue ou en double · '+file.name);
    seen.add(sha);
    progress(seen.size+'/11 · '+source.instrument);
    const buffer=await decoder.decodeAudioData(bytes);
    const dest=group.clips[0]?.buffer;
    if(!dest)group.clips.push({buffer,start:0});
    else for(let c=0;c<dest.numberOfChannels;c++){
      const target=dest.getChannelData(c),input=buffer.getChannelData(c);
      for(let j=0;j<input.length;j++)target[j]+=input[j];
    }
  }
  return {groups,gain:.68,sampleRate:48000,signature:data.audio.sha256+'.personal66'};
}
