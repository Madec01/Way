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
  // Eyelids, brows and lip corners on the actual Mint portrait. The eyes
  // are painted into the mesh so moving the old gaze bone alone did nothing.
  // Rest-space masks are generated once, before skinning, for either LOD.
  const lid = new Float32Array(count*3), tension = new Float32Array(count*3);
  const lipY = [7.674,7.617,7.651][index];
  const eyeX = [.535,.53,.465][index];
  for(let k=0;k<pos.length;k+=3){
    if(fiber[k+2]!==-1 || pos[k+2]<.45) continue;
    const x=pos[k], y=pos[k+1], dx=Math.abs(x)-eyeX, dy=y-8.48;
    const frontal=rise(pos[k+2],.45,.86);
    const eye=frontal*(1-rise(Math.abs(dx),.18,.34))*(1-rise(Math.abs(dy),.091,.23));
    lid[k+1]=-eye*(dy*.85+.039-.044*dx);
    lid[k+2]=.024*eye;
    const brow=frontal*(1-rise(Math.abs(dx),.23,.41))*windowed(dy,.08,.56,.16);
    tension[k+1]=brow*(.084-.235*dx);
    tension[k]=-brow*Math.sign(x)*.04;
    const corner=frontal*windowed(Math.abs(x),.15,.62,.20)*(1-rise(Math.abs(y-lipY),.025,.18));
    tension[k]+=.061*corner*Math.sign(x);
    tension[k+1]+=.042*corner;
    tension[k+2]=-.043*corner;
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
  geo.morphAttributes.position.push(new T.BufferAttribute(lid,3),new T.BufferAttribute(tension,3));
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.12,
    roughness: 0.49,
    side: T.DoubleSide,
  });
  const singing={value:0}, closed={value:0}, gust={value:new T.Vector2()};
  mat.onBeforeCompile=shader=>{
    shader.uniforms.portrait={value:spec.maps[index]};
    shader.uniforms.locks={value:spec.maps[index+3]};
    shader.uniforms.tint={value:new T.Vector3(...[[.43,.57,.97],[1.26,.94,.62],[.32,.56,1.15]][index])};
    shader.uniforms.singing=singing;
    shader.uniforms.closed=closed;
    shader.uniforms.gust=gust;
    shader.uniforms.eyeX={value:eyeX};
    shader.uniforms.skin={value:new T.Color([0xc37d67,0x844a34,0xd78c76][index])};
    shader.vertexShader='uniform vec2 gust;attribute vec3 fiber;varying vec3 lockUV;varying vec4 faceCoord;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nlockUV=fiber;faceCoord=vec4(position,skinWeight.y);')
      .replace('#include <skinning_vertex>',`
        #include <skinning_vertex>
        // Secondary bend along the loose lengths only, after skinning.
        // Object-space waves preserve continuity across UV seams.
        if(fiber.z>.5){
          float lengthMask=1.-smoothstep(1.7,7.83,position.y);
          vec2 bend=sin(vec2(1.7,2.1)*position.y+vec2(.73,.41)*position.z+position.x*1.6-gust.x);
          transformed.xz+=bend*lengthMask*gust.y;
        }
      `);
    shader.fragmentShader='uniform float closed,eyeX;uniform vec3 skin,tint;uniform sampler2D locks;uniform sampler2D portrait;uniform float singing;varying vec4 faceCoord;varying vec3 lockUV;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      if(lockUV.z<-.5){
        vec3 face=texture2D(portrait,lockUV.xy).rgb;
        vec2 eye=vec2(abs(faceCoord.x)-eyeX,faceCoord.y-8.48);
        float iris=length(eye*vec2(3.2,6.6));
        float lid=closed*(1.-smoothstep(.76,1.32,iris));
        float lashes=1.-smoothstep(.016,.052,abs(eye.y+.023-.86*eye.x*eye.x));
        float front=smoothstep(.48,.90,faceCoord.z);
        vec3 base=face;
        face=mix(face,skin*(.71+.39*eye.y)*(1.-lashes*.89),lid);
        vec2 gleam=eye-vec2(-.024,.018);
        face+=vec3(.58,.42,.29)*(1.-closed)*(1.-smoothstep(.004,.023,length(gleam)));
        face=mix(base,face,front);
        float lip=1.-smoothstep(.213,.394,abs(faceCoord.x));
        float opening=1.-smoothstep(.163,.358,abs(faceCoord.w-.495)+.84*faceCoord.x*faceCoord.x);
        float teeth=smoothstep(.146,.19,faceCoord.w)*(1.-smoothstep(.308,.347,faceCoord.w+.38*faceCoord.x*faceCoord.x));
        vec3 enamel=mix(vec3(.021,.002,.006),vec3(.48,.39,.30),teeth*lip);
        enamel+=vec3(.126,.012,.014)*smoothstep(.46,.79,faceCoord.w);
        float roots=smoothstep(8.13,8.48,faceCoord.y-1.32*smoothstep(-.58,.91,faceCoord.z));
        face=mix(face,vec3(.014,.009,.012)*tint,roots);
        diffuseColor.rgb=mix(face,enamel,lip*opening*smoothstep(.03,.38,singing)*smoothstep(.81,1.,faceCoord.z));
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
  return { actor, body, parts, singing, closed, gust };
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
function pose({ body, parts: b, singing, closed, gust }, i, t, s, clips, waves) {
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
  // Let the brows carry the high notes. Jaw contacts remain
  // tied to the isolated voice, not to the kick or the camera.
  const high = rise(s.voicePitch || 0,55,76);
  const feeling = clamp(voice*(.63+.4*high)+.23*chorus);
  turn('jaw', voice * (.38+.055*high), 0, 0);
  const blink = windowed((t+i*3.2)%5.14,2.38,2.61,.10);
  const squeeze = Math.max(.76*chorus*feeling,.56*rise(pitch,.32,.88),.67*windowed(t,142.79,143.63,.32)*feeling);
  closed.value = 1-(1-Math.max(blink,squeeze))*alive*(1-rest);
  const expression=body.morphTargetInfluences;
  expression[expression.length-2]=closed.value;
  expression[expression.length-1]=feeling;
  b.gaze.scale.y = 1-.996*closed.value;
  b.gaze.position.y = 8.48 - 7.44 - 0.086 * (1 - b.gaze.scale.y);
  b.gaze.position.x = 0.033 * Math.sin(t * 1.26) * alive;
  // Sixty spring channels baked with the armature. Interpolate on master
  // time so a seek, pause or missed frame cannot accumulate motion error.
  gust.value.set(t*7.1+i,alive*(1-rest)*(.05+.18*Math.abs(axis(5,.1))+.09*s.guitar));
  const tilt=axis(1), lean=axis(3);
  function whip(event,index,offset){
    if(!event)return 0;
    const {wave,a,amp,power}=event;
    const at=Math.max(0,Math.min(wave.length-1,(a+.25-offset)*60));
    const lo=Math.floor(at),hi=Math.ceil(at);
    return (wave[lo][index]+(wave[hi][index]-wave[lo][index])*(at-lo))*power*(1-rise(a,amp-.12,amp));
  }
  for(let j=0;j<12;j++){
    const side=j===0?0:j%2?-1:1;
    const front=j>0&&j<=4;
    for(let k=0;k<5;k++){
      const lag=.048*k+.011*(j%4);
      // Secondary locks lag behind the roots and recoil once. Keep the
      // absolute time law so reversing a seek never leaves stale velocities.
      const offset=(.0028*k+.0035*(j%5))*(1+.18*i);
      const n=j*5+k;
      const lead=whip(last,n,offset)+whip(next,n,offset);
      const recoil=whip(last,n,offset+.068)+whip(next,n,offset+.068);
      const curl=lead+(.047*k+.035)*(lead-recoil);
      const orbit=solo*Math.sin((t-lag-119+i*.25)*Math.PI*2/1.34);
      const breeze=(alive+.08)*(1-rest)*(.034+.048*s.fine+.046*s.guitar)*Math.sin(4*t-j-k*.69);
      const drift=(axis(1,lag+.034)-tilt)*.13;
      const swing=(front?-.65:1)*curl+.27*orbit+(j===0?.34:.09)*arch+drift;
      const spread=axis(6,lag);
      turn('veil'+j+k,
        swing*[.64,.54,.30,.15,.07][k]+breeze,
        roll*.13*(1-.23*k)+side*(lead-recoil)*.074,
        side*(spread*.11+Math.abs(curl)*.043)+breeze-roll*.093+.19*orbit+.09*(axis(3,lag)-lean));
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
