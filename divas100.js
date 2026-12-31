// Les Voix de la caldeira • Mint CC0 portraits and hair, custom bodies and motion. See docs/myboy/V102.md.
import {beatPhase,nod,vowels,windmill,backing,roundAt,blinkAt} from './acting105.js';
import {grip} from './hands105.js';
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
  const expression={value:new T.Vector4()},hideHair={value:0};
  mat.userData.hideHair=hideHair;
  mat.onBeforeCompile=shader=>{
    shader.uniforms.art=expression;
    shader.uniforms.hideHair=hideHair;
    shader.uniforms.lipY={value:lipY};
    shader.uniforms.portrait={value:spec.maps[index]};
    shader.uniforms.locks={value:spec.maps[index+3]};
    shader.uniforms.tint={value:new T.Vector3(...[[.66,.47,.45],[1.54,.87,.49],[1.55,1.75,2.1]][index])};
    shader.uniforms.singing=singing;
    shader.uniforms.closed=closed;
    shader.uniforms.gust=gust;
    shader.uniforms.eyeX={value:eyeX};
    shader.uniforms.skin={value:new T.Color([0xc37d67,0x844a34,0xd78c76][index])};
    shader.vertexShader='uniform float lipY;uniform vec4 art;uniform vec2 gust;attribute vec3 fiber;varying vec3 lockUV;varying vec4 faceCoord;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nlockUV=fiber;faceCoord=vec4(position,skinWeight.y);')
      .replace('#include <morphtarget_vertex>',`
        #include <morphtarget_vertex>
        if(fiber.z<-.5 && position.z>.45){
          float lip=smoothstep(.45,.86,position.z)*(1.-smoothstep(.26,.54,abs(position.x)))*(1.-smoothstep(.044,.24,abs(position.y-lipY)));
          transformed.x+=lip*position.x*(.092*art.y-.41*art.x);
          transformed.z+=.105*lip*art.x;
          transformed.y+=.023*lip*(1.-smoothstep(.02,.24,abs(position.x)))*(1.-2.*skinWeight.y)*art.y;
          transformed.z+=.065*lip*art.x;
          transformed.y+=mix(-.042,.035,smoothstep(-.05,.05,position.y-lipY))*lip*art.y;
        }
      `)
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
    shader.fragmentShader='uniform float hideHair;uniform vec4 art;uniform float closed,eyeX;uniform vec3 skin,tint;uniform sampler2D locks;uniform sampler2D portrait;uniform float singing;varying vec4 faceCoord;varying vec3 lockUV;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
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
        vec2 gaze=vec2(faceCoord.x-sign(faceCoord.x)*eyeX,eye.y)-vec2(.055*art.z,-.012-.024*art.z);
        float pupil=1.-smoothstep(.046,.089,length(gaze));
        face=mix(face,vec3(.048,.014,.006),pupil*(1.-closed)*.9);
        vec2 gleam=gaze-vec2(-.024,.018);
        face+=vec3(.58,.42,.29)*(1.-closed)*(1.-smoothstep(.004,.023,length(gleam)));
        face=mix(base,face,front);
        float lip=1.-smoothstep(.24,.408,abs(faceCoord.x));
        float rim=abs(faceCoord.w-.49)+1.62*faceCoord.x*faceCoord.x;
        float opening=1.-smoothstep(.205,.31,rim);
        float edge=smoothstep(.22,.32,rim)*(1.-smoothstep(.36,.49,rim));
        face=mix(face,face*vec3(1.13,.53,.6),edge*lip*singing);
        float teeth=smoothstep(.15,.23,faceCoord.w)*(1.-smoothstep(.327,.394,faceCoord.w+.38*faceCoord.x*faceCoord.x));
        vec3 enamel=mix(vec3(.021,.002,.006),vec3(.40,.35,.30),teeth*lip*(1.-.75*art.x));
        float groove=smoothstep(.36,.5,abs(fract(faceCoord.x*8.6)-.5));
        enamel*=1.-.19*groove*teeth;
        enamel+=vec3(.34,.057,.063)*smoothstep(.47,.67,faceCoord.w)*(1.-smoothstep(.1,.27,abs(faceCoord.x)));
        float dust=fract(sin(dot(floor(faceCoord.xy*85.),vec2(23.4,74.2)))*2453.56);
        face=mix(face,vec3(.15,.128,.145),.46*art.w*smoothstep(.21,.7,abs(faceCoord.x))*dust);
        float roots=smoothstep(8.13,8.48,faceCoord.y-1.32*smoothstep(-.58,.91,faceCoord.z));
        face=mix(face,vec3(.014,.009,.012)*tint,roots);
        float mouth=lip*opening*smoothstep(.025,.25,singing)*smoothstep(.81,1.,faceCoord.z);
        diffuseColor.rgb=mix(face,enamel,mouth);
        totalEmissiveRadiance+=mouth*enamel*.24;
      }
      if(lockUV.z>.5){
        if(hideHair>.5)discard;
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
  return { actor, body, parts, singing, closed, gust, expression };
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
const rotation={}, arc={}, down=new T.Vector3(0,-1,0), aim=new T.Vector3(),
  basis=new T.Quaternion(), parent=new T.Quaternion(), initial=new T.Vector3(), local=new T.Quaternion(), target=new T.Quaternion(), neutral=new T.Quaternion();
function pose({ body, parts: b, singing, closed, gust, expression:art }, i, t, s, clips, waves) {
  const birth = [10.52, 43.53, 70.23][i],
    alive = rise(t, birth - 0.62, birth + 0.48);
  const rest = rise(t, 193.5, 198.03);
  const voice = i===0 ? s.lead : s.back*backing(i,t)*alive;
  const mill=windmill(rotation,i,t);
  const orbit=mill.angle, energy=mill.power*alive;
  const sweep=Math.sin(orbit)*energy;
  const gaze=i===0
    ? windowed(t,10.43,11.38,.22)-windowed(t,12.41,15.91,.54)+windowed(t,17.92,21.32,.63)-windowed(t,193.5,197.7,.75)
    : (i===1?-1:1)*windowed(t,68.2,72.3,.51);
  const shape=vowels(t,i!==0);
  const opening=clamp(voice*(.79+.61*shape.open));
  const purse=rise(voice,.02,.43)*Math.max(i?0:roundAt(t),.79*shape.round);
  art.value.set(purse,opening,gaze,rise(t,183.7,194.4));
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

    return (
      stroke(last, k, lag) +
      stroke(next, k, lag) +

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
  let spine = axis(4, -0.035) + 0.023 * Math.cos(t * 3 + i) * alive - 0.045 * voice;
  if (i === 1) {
    pan -= 0.31 * pitch;
    roll -= 0.44 * pitch;
    pitch *= 0.89;
  }
  if (i === 2) {
    pan += 0.14 * pitch;
    roll += 0.28 * pitch;
  }
  const grand=(1-rise(Math.abs(s.hit),.16,.31))*rise(s.force,.96,.985);
  // The downbeat is locked to the four authored attacks. Between them the
  // shoulders lead and the neck describes the opposite side of the ellipse.
  const blend=energy*(.71-.58*grand);
  pitch=pitch*(1-blend)+blend*(.31+.64*Math.cos(orbit));
  pitch-=.18*windowed(t,71.15,73,.28)*(i===2?1:0);
  const highArc=solo*(s.contour||0);
  pitch-=highArc*(i===2?.29:.125);
  pan+=sweep*.35+.09*gaze+(i===1?-.22:.17)*highArc;
  roll-=sweep*(i===1?1.05:.82);
  spine=spine*(1-blend)+blend*(.19+.23*Math.cos(orbit+.11));
  // Keep the near cheek visible under the falling locks. The rear arc
  // is deliberately smaller on the front-lit chorus than in the low shot.
  const ledge=windowed(t,31.72,33.17,.27);
  pan+=.53*ledge;
  const clear=grand*(.23*ledge+.31*windowed(t,75.47,76.26,.15)
    +[.075,.23,.27][i]*windowed(t,107.81,108.65,.16)
    +[.045,.24,.31][i]*windowed(t,161.78,162.57,.14));
  pitch*=1-clear;
  spine*=1-clear*.78;
  // Let the riff take precedence over the underlying pulse. The chest
  // leads, then the head settles on the accent and the locks follow.
  const phase=beatPhase(t);
  const weight=alive*(1-rest)*(1-grand)*(1-.91*energy);
  const amplitude=weight*(.065+.11*s.pressure+.048*s.bass)*(1-.32*voice)*(i===2?.86:1);
  const beat=amplitude*nod(phase,i);
  pitch+=beat;
  spine+=.32*amplitude*nod(phase+.17,i);
  roll+=.39*amplitude*Math.sin(phase*Math.PI*.5+i);
  pan+=.33*amplitude*Math.sin(phase*Math.PI*.25+i*.7);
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
  singing.value=opening;
  body.morphTargetInfluences[0] = opening;
  if (!i)
    body.morphTargetInfluences[1] = rise(t,163.82,165.35)*(1-rise(t,165.63,166.7));
  // Let the brows carry the high notes. Jaw contacts remain
  // tied to the isolated voice, not to the kick or the camera.
  const high = rise(s.voicePitch || 0,55,76);
  const feeling = clamp(voice*(.63+.4*high)+.23*chorus);
  turn('jaw', opening*(.41+.045*high), .019*opening*Math.sin(phase*1.6), 0);
  const blink = blinkAt(i,t);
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
  basis.copy(b.spine.quaternion).multiply(b.sternum.quaternion).multiply(b.neck.quaternion).multiply(b.head.quaternion);
  for(let j=0;j<12;j++){
    parent.copy(basis);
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
      const orbit=solo*Math.sin(mill.angle-lag*mill.speed);
      const breeze=(alive+.08)*(1-rest)*(.034+.048*s.fine+.046*s.guitar)*Math.sin(4*t-j-k*.69);
      const drift=(axis(1,lag+.034)-tilt)*.13+.30*(amplitude*nod(phase-.11-.085*k,i)-beat);
      const swing=(front?-.65:1)*curl+.27*orbit+(j===0?.34:.09)*arch+drift;
      const spread=axis(6,lag);
      turn('veil'+j+k,
        swing*[.64,.54,.30,.15,.07][k]+breeze,
        roll*.13*(1-.23*k)+side*(lead-recoil)*.074,
        side*(spread*.11+Math.abs(curl)*.043)+breeze-roll*.093+.19*orbit+.09*(axis(3,lag)-lean));
      // Solve each section in the local frame of its parent. The head
      // itself never rolls through 360°. Hair tips orbit in the bank plane.
      const lagTime=(.035+.024*k+.006*(j%5))*(i===1?.83:i===2?1.12:1);
      const section=windmill(arc,i,t-lagTime);
      const bone=b['veil'+j+k];
      if(section.power*alive>0){
        const angle=section.angle-.43*ledge+.055*side+.025*Math.sin(j*3.74);
        const radial=(1-k*.19);
        aim.set(Math.sin(angle)+side*.25*radial,-Math.cos(angle)*.97+.16*radial,
          .38+.24*Math.cos(angle)+(front?.42:-.21)*radial).normalize();
        // Blend the bend only. Interpolating two unrelated frames directly
        // changes quaternion hemisphere near the zenith, twisting the lock.
        aim.applyQuaternion(local.copy(parent).invert());
        initial.copy(down).applyQuaternion(bone.quaternion);
        target.setFromUnitVectors(initial,aim);
        local.slerpQuaternions(neutral,target,section.power*alive*(k===0?.74:.94));
        bone.quaternion.premultiply(local);
      }
      parent.multiply(bone.quaternion);
    }
  }
  grip(b,i,t,s,nod(phase,i));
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
