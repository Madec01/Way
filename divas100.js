// Les Voix de la caldeira • Mint CC0 portraits and hair, custom bodies and motion. See docs/myboy/V102.md.
import * as T from './three.js';
const clamp = x => Math.max(0, Math.min(x, 1));
function rise(t, a, b) {
  const x = clamp((t - a) / (b - a));
  return x * x * (3 - 2 * x);
}
const windowed = (t, a, b, d = 0.35) => rise(t, a, a + d) * (1 - rise(t, b - d, b));
function mesh(read, spec, count, tris, index, winds = 0) {
  const pos = new Float32Array(count * 3),
    cheek = new Float32Array(count * 3),
    rgb = new Float32Array(count * 3);
  const joints = new Uint8Array(count * 4),
    wt = new Float32Array(count * 4),
    idx = new Uint16Array(tris * 3);
  const color = new T.Color();
  for (let i = 0; i < count; i++) {
    for (let k = 0; k < 3; k++) pos[3 * i + k] = read(2) / 2048;
    color.setRGB(read() / 255, read() / 255, read() / 255, T.SRGBColorSpace).toArray(rgb, i * 3);
    joints[4 * i] = read();
    joints[4 * i + 1] = read();
    wt[4 * i + 1] = read() / 255;
    wt[4 * i] = 1 - wt[4 * i + 1];
    const c = read() / 255;
    cheek[i * 3 + 1] = c * 0.089;
    cheek[i * 3 + 2] = c * 0.064;
  }
  for (let i = 0; i < idx.length; i++) idx[i] = read(2);
  const wind = new Float32Array(count * 3);
  for (let n = 0; n < winds; n++) {
    const i = read(2);
    for (let k = 0; k < 3; k++) wind[3 * i + k] = read(2) / 2048;
  }
  const fiber=new Float32Array(count*3);
  for(let n=0;n<spec.cards[index];n++){
    const idx=read(2)*3;
    fiber[idx]=(read(2)&65535)/65535;fiber[idx+1]=(read(2)&65535)/65535;fiber[idx+2]=1;
  }
  for(let n=0;n<spec.uvcounts[index];n++){
    const idx=read(2)*3;
    fiber[idx]=(read(2)&65535)/65535;fiber[idx+1]=(read(2)&65535)/65535;fiber[idx+2]=-1;
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('fiber', new T.BufferAttribute(fiber,3));
  for (const [name, arr, size] of [
    ['position', pos, 3],
    ['color', rgb, 3],
    ['skinIndex', joints, 4],
    ['skinWeight', wt, 4],
  ])
    geo.setAttribute(name, new T.BufferAttribute(arr, size));
  geo.setIndex(new T.BufferAttribute(idx, 1));
  geo.computeVertexNormals();
  geo.morphTargetsRelative = true;
  geo.morphAttributes.position = [new T.BufferAttribute(cheek, 3)];
  if (winds) geo.morphAttributes.position.push(new T.BufferAttribute(wind, 3));
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.12,
    roughness: 0.49,
    side: T.DoubleSide,
  });
  const singing={value:0};
  mat.onBeforeCompile=shader=>{
    shader.uniforms.portrait={value:spec.maps[index]};
    shader.uniforms.locks={value:spec.maps[index+3]};
    shader.uniforms.tint={value:new T.Vector3(...[[.43,.57,.97],[1.26,.94,.62],[.32,.56,1.15]][index])};
    shader.uniforms.singing=singing;
    shader.vertexShader='attribute vec3 fiber;varying vec3 lockUV;varying vec4 faceCoord;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nlockUV=fiber;faceCoord=vec4(position,skinWeight.y);');
    shader.fragmentShader='uniform vec3 tint;uniform sampler2D locks;uniform sampler2D portrait;uniform float singing;varying vec4 faceCoord;varying vec3 lockUV;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      if(lockUV.z<-.5){
        vec3 face=texture2D(portrait,lockUV.xy).rgb;
        float lip=1.-smoothstep(.19,.42,abs(faceCoord.x));
        float opening=1.-smoothstep(.04,.31,abs(faceCoord.w-.48));
        vec3 enamel=mix(vec3(.048,.005,.008),vec3(.49,.328,.271),1.-smoothstep(.28,.35,faceCoord.w));
        float roots=smoothstep(8.13,8.48,faceCoord.y-1.32*smoothstep(-.58,.91,faceCoord.z));
        face=mix(face,vec3(.014,.009,.012)*tint,roots);
        diffuseColor.rgb=mix(face,enamel,lip*opening*smoothstep(.04,.54,singing)*smoothstep(.81,1.,faceCoord.z));
      }
      if(lockUV.z>.5){
        vec3 hair=texture2D(locks,lockUV.xy).rgb;
        float value=dot(hair,vec3(.46,.42,.12));
        diffuseColor.rgb=mix(vec3(value),hair,tint.x>.9?.82:.13)*tint*1.35;
      }`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif(lockUV.z>.5)roughnessFactor=.65;');
  };
  const body = new T.SkinnedMesh(geo, mat),
    bones = [],
    parts = {};
  for (const [name, parent, x, y, z] of spec.bones) {
    const b = new T.Bone();
    b.name = name;
    b.position.set(x, y, z);
    b.rotation.order = 'YZX';
    if (parent >= 0) {
      const p = spec.bones[parent];
      b.position.x -= p[2];
      b.position.y -= p[3];
      b.position.z -= p[4];
      bones[parent].add(b);
    } else body.add(b);
    bones.push(b);
    parts[name] = b;
  }
  body.bind(new T.Skeleton(bones));
  body.boundingSphere = new T.Sphere(new T.Vector3(0, 6, 0), 17);
  const actor = new T.Group();
  actor.name = ['Ohra', 'Roux', 'Cendre'][index];
  actor.add(body);
  return { actor, body, parts, singing };
}
function sample(clip, t, k) {
  if (t <= clip[0][0]) return clip[0][k];
  for (let i = 1; i < clip.length; i++)
    if (t <= clip[i][0]) {
      const a = clip[i - 1],
        b = clip[i];
      return a[k] + (b[k] - a[k]) * rise(t, a[0], b[0]);
    }
  return clip.at(-1)[k];
}
function pose({ body, parts: b, singing }, i, t, s, clips, waves) {
  const birth = [10.52, 43.53, 70.23][i],
    alive = rise(t, birth - 0.62, birth + 0.48);
  const rest = rise(t, 193.5, 198.03);
  const voice = i === 0 ? s.lead : s.back * windowed(t, birth, 189.12) * (0.53 + 0.45 * Math.sin(t * 2.7 + i * 3));
  // Keep the outgoing tail after the new accent is nearer. The next clip
  // is already preparing as the current clip's hair reaches its apex.
  function part(offset, strength) {
    if (!strength || offset < -0.38 || offset > 1.1) return null;
    const accent = Math.round((t - offset) * 1000);
    const main = [32710, 75850, 108210, 162140, 183700].includes(accent);
    const response = [34059, 54278, 67757, 81403, 109382, 154549, 166012, 178142].includes(accent);
    const repeat = [36585, 45679, 59163, 70455, 78200, 84944, 113000, 156403, 168705, 181512].includes(accent);
    const label = main ? 'lash' : repeat ? 'double' : i === 1 || response ? 'sweep' : 'jab';
    const delay = main ? 0 : [0, 0.09, -0.042][i];
    const power = alive * (main ? 1 : i === 0 ? 0.85 : i === 1 ? 0.96 : 0.92) * Math.sqrt(strength);
    return { curve: clips[label], wave: waves[label], power, a: offset - delay, amp: main ? 0.82 : 0.61 };
  }
  const last = part(s.prevHit ?? s.hit, s.prevForce ?? s.force);
  const next = part(s.nextHit, s.nextForce);
  function stroke(event, k, lag) {
    if (!event) return 0;
    const { curve, power, a, amp } = event;
    return sample(curve, a - lag, k) * power * (1 - rise(a, amp - 0.18, amp));
  }
  const solo = windowed(t, 119, 140.43, 0.67);
  const chorus = Math.max(
    windowed(t, 27.5, 32.57, 1.3),
    windowed(t, 151.35, 162, 1.4),
    windowed(t, 172.89, 176.8, 0.76)
  );
  const arch = t < 76 ? windowed(t, 32.7, 34.4) : windowed(t, 162.14, 165.4, 0.58);
  function axis(k, lag = 0) {
    const phrase = (t + 0.25 * i - 119) % 1.34;
    const cycle = phrase < 0 ? phrase + 1.34 : phrase;
    return (
      stroke(last, k, lag) +
      stroke(next, k, lag) +
      solo * sample(clips.orbit, cycle, k) * (i ? 0.67 : 1.04) +
      windowed(t, 140.43, 142.05) * sample(clips.rise, t - 140.6, k) +
      windowed(t, 189, 190.5) * sample(clips.stop, t - 189.25, k) +
      chorus * sample(clips.cry, 0.55 + 0.13 * Math.cos(t * 3), k) * (i ? 0.57 : 0.89)
    );
  }
  let pitch = axis(1) + 0.26 * (1 - alive) + rest * 0.17 - 0.08 * voice;
  let pan =
    axis(2) +
    (!i ? -0.23 * windowed(t, 141, 151, 3) : 0) +
    [0.11, -0.23, -0.07][i] * alive * Math.sin(t * 0.97 + i) +
    0.06 * Math.sin(t * 0.72) * voice;
  let roll = axis(3) + [0.045, -0.13, 0.14][i] * Math.sin(t * 1.6 + i) * alive;
  const spine = axis(4, -0.035) + 0.023 * Math.cos(t * 3 + i) * alive - 0.045 * voice;
  if (i === 1) {
    pan -= 0.31 * pitch;
    roll -= 0.44 * pitch;
    pitch *= 0.89;
  }
  if (i === 2) {
    pan += 0.14 * pitch;
    roll += 0.28 * pitch;
  }
  const turn = (name, x, y, z) => b[name].rotation.set(x, y, z);
  turn('spine', spine * 0.38, pan * 0.22, roll * 0.22);
  turn('sternum', spine * 0.62, pan * 0.18, roll * 0.16);
  turn('neck', pitch * 0.44, pan * 0.25, roll * 0.27);
  turn('head', pitch * 0.56, pan * 0.35, roll * 0.35);
  for (const side of [-1, 1])
    turn(
      'clav' + side,
      0,
      0,
      side * (spine * 0.43 + 0.035 * s.bass + 0.046 * voice + windowed(t, 9.91, 10.44, 0.2) * 0.14) +
        i * 0.07 * roll
    );
  singing.value=voice;
  body.morphTargetInfluences[0] = voice;
  if (!i)
    body.morphTargetInfluences[1] = Math.max(windowed(t, 32.74, 40.5, 1.31), windowed(t, 162.17, 172.5, 1.45));
  turn('jaw', voice * 0.376, 0, 0);
  const blink = Math.max(0, 1 - Math.abs(((t + i * 3.2) % 5.14) - 2.5) * 12);
  b.gaze.scale.y = 0.004 + 0.996 * (1 - blink) * alive * (1 - rest);
  b.gaze.position.y = 8.48 - 7.44 - 0.086 * (1 - b.gaze.scale.y);
  b.gaze.position.x = 0.033 * Math.sin(t * 1.26) * alive;
  // Sixty spring channels baked with the armature. Interpolate on master
  // time so a seek, pause or missed frame cannot accumulate motion error.
  function whip(event,index){
    if(!event)return 0;
    const {wave,a,amp,power}=event;
    const at=Math.max(0,Math.min(wave.length-1,(a+.25)*60));
    const lo=Math.floor(at),hi=Math.ceil(at);
    return (wave[lo][index]+(wave[hi][index]-wave[lo][index])*(at-lo))*power*(1-rise(a,amp-.12,amp));
  }
  for(let j=0;j<12;j++){
    const side=j===0?0:j%2?-1:1;
    const front=j>0&&j<=4;
    for(let k=0;k<5;k++){
      const lag=.048*k+.011*(j%4);
      const curl=whip(last,j*5+k)+whip(next,j*5+k);
      const orbit=solo*Math.sin((t-lag-119+i*.25)*Math.PI*2/1.34);
      const breeze=(alive+.08)*(1-rest)*(.034+.048*s.fine+.046*s.guitar)*Math.sin(4*t-j-k*.69);
      const swing=(front?-.65:1)*curl+.27*orbit+(j===0?.34:.09)*arch;
      const spread=axis(6,lag);
      turn('veil'+j+k,
        swing*[.64,.54,.30,.15,.07][k]+breeze,
        k<2?roll*.13:0,
        side*(spread*.13+Math.abs(curl)*.043)+breeze-roll*.093+.19*orbit);
    }
  }
}
export async function createDivas(lite = false) {
  const path = 'tracks/myboy/divas100' + (lite ? 'lite' : '');
  const [spec, binary] = await Promise.all([
    fetch(path + '.json').then(r => r.json()),
    fetch(path + '.bin').then(r => r.arrayBuffer()),
  ]);
  const view = new DataView(binary);
  let p = 0;
  function read(n = 1) {
    p += n;
    return n === 2 ? view.getInt16(p - 2, true) : view.getUint8(p - 1);
  }
  spec.maps=await Promise.all([...spec.portraits,...spec.styles].map(async name=>{
    if(typeof document==='undefined')return null;
    const map=await new T.TextureLoader().loadAsync('tracks/myboy/'+name+'.webp');
    map.colorSpace=T.SRGBColorSpace;
    return map;
  }));
  const rigs = spec.actors.map(([n, tris, winds], i) => mesh(read, spec, n, tris, i, winds));
  return {
    actors: rigs.map(r => r.actor),
    update(t, s) {
      for (let i = 0; i < 3; i++) pose(rigs[i], i, t, s, spec.clips, spec.waves);
    },
    dispose() {
      for(const map of spec.maps)map?.dispose();
      for (const r of rigs) {
        r.body.geometry.dispose();
        r.body.material.dispose();
        r.body.skeleton.dispose();
      }
    },
  };
}
