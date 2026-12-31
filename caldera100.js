import { impacts } from './score100.js';
import * as T from './three.js';
const { sin, cos, PI } = Math;
export const smooth = (a, b, t) => T.MathUtils.smoothstep(t, a, b);
const band = (a, b, c, d, t) => smooth(a, b, t) * (1 - smooth(c, d, t));
const clamp = x => Math.min(1, Math.max(0, x));
// All envelopes are sampled from the master, including the outward travelling
// pressure front. No incremental animation state survives a seek.
export function calderaCue(t) {
  const phase = impacts.reduce((i, ms) => i + Number(t >= ms / 1000), 0);
  const last = phase ? impacts[phase - 1] / 1000 : -10;
  const age = t - last;
  const blast = band(162.6,165.5,168,173,t);
  const front = band(0,.14,.95,2.25,age);
  const aurora = .62*band(30.8,32.71,37,42.7,t) +
    .83*band(73,75.85,87,96,t) + band(105.37,108.21,132,140.43,t) +
    band(156.63,162.14,184,189.13,t);
  return { age, front, blast, aurora, phase };
}
const sparksAt = [32.9,34.35,54.3,76,86.67,108.6,163,164.4,181,183.9];
export {frameCamera} from './route105.js';
const noise = `
float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
`;
export async function landscape(scene, lite) {
  const res = await fetch('tracks/myboy/banks105.json'),
    data = await res.json();
  const time = { value: 0 },
    heat = { value: 0 },
    chime = { value: 0 },
    haze = { value: 0 };
  const [stone,melt,flames]=await Promise.all(['basalt','melt','embers'].map(async name=>{
    const texture=await new T.TextureLoader().loadAsync('tracks/myboy/'+name+'.webp');
    texture.wrapS=texture.wrapT=T.RepeatWrapping;
    return {value:texture};
  }));
  const pulse={value:0}, dream={value:0};
  const voices = { value: new T.Vector3() };
  const wave = { value: new T.Vector4() };
  const uniforms = { voices, wave, time, heat, chime, haze, stone, melt, flames, pulse, dream };
  function surface(geo, code) {
    const material = new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms,
      vertexShader: `
 varying vec3 world;
 void main(){vec4 w=modelMatrix*vec4(position,1.);world=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: `varying vec3 world;uniform vec4 wave;uniform vec3 voices;uniform float time,heat,chime,haze,pulse,dream;uniform sampler2D stone,melt;
 ${noise}
 void main(){${code}
 #include <colorspace_fragment>
 }`,
    });
    const obj = new T.Mesh(geo, material);
    scene.add(obj);
    return obj;
  }
  surface(
    new T.SphereGeometry(114, 32, 16),
    `
 vec3 d=normalize(world-cameraPosition);vec2 p=d.xy*3.+vec2(.01*time,0.);
 float m=n(p*2.)*.55+n(p*5.)*.26+n(p*15.)*.12+n(p*42.)*.07;
 float edge=pow(max(0.,1.-abs(d.y-.12)),5.);
 vec3 sky=mix(vec3(.006,.011,.044),vec3(.11,.24,.46),edge);
 sky=mix(sky,vec3(.47,.136,.096),haze*edge);
 sky*=.28+1.5*smoothstep(.22,.82,m);
 sky+=vec3(.28,.39,.62)*step(.997,hash(floor(d.xy*380.)))*smoothstep(.15,.55,d.y);
 // The vent is the optical centre even when a Flow rolls the camera.
 vec2 r=d.xy-normalize(vec3(5.,15.,-54.)-cameraPosition).xy;
 float l=length(r);
 float a=atan(r.y,r.x+.00001);
 float rise=wave.z;
 float age=wave.x;
 float trail=wave.y*exp(-16.*abs(l-.66*age));
 float lens=l-.08*trail;
 // Each entry changes the order of the symmetry before the impact.
 float petals=voices.x;
 float spiral=cos(petals*a+time*.74-8.*lens+voices.y*.32);
 float fold=cos(2.*petals*a+2.6*spiral-.69*time+1.6*sin(lens*6.+.75*time));
 float arc=lens+.068*fold+.053*spiral+(.012+.009*voices.z)*cos(4.*petals*a+time*1.3);
 float iris=pow(.5+.5*cos(57.*arc-time*2.+3.*m),5.);
 float lace=pow(.5+.5*cos(109.*arc+time+6.*m),10.);
 float veil=smoothstep(.04,.31,l)*(.21+.69*m);
 vec3 violet=vec3(.31,.045,.93);
 vec3 dye=mix(violet,vec3(.024,.54,.73),.52+.48*sin(petals*a-3.*lens+time*.6));
 dye=mix(dye,vec3(1.,.165,.023),min(1.,smoothstep(.2,.94,.52+.48*fold)+.28*wave.w));
 sky*=1.-.52*rise;
 sky+=max(dream*.64,rise)*veil*(iris*.54+lace*.25+.09)*dye;
 sky+=vec3(.74,.16,.03)*exp(-6.*l)*(.26+rise+pulse*.26+2.2*wave.w);
 sky+=trail*vec3(1.,.5,.21)*(.4+.42*wave.w);
 gl_FragColor=vec4(sky,1.);`
  ).renderOrder = -3;
  const lake = surface(
    new T.PlaneGeometry(100, 110),
    `
 vec2 p=world.xz*vec2(1.7,1.)+vec2(.01,time*.52);
 float w=n(p+2.*n(.44*p))+.3*n(4.*p)+.12*n(12.*p);
 float vein=1.-smoothstep(.013,.105,abs(w-.66));

 vec2 q=world.xz*.107-vec2(0.,time*.055);
 vec2 flow=vec2(n(q*3.1+time*.11),n(q*2.7-time*.09))-.5;
 vec3 crust=texture2D(stone,q+flow*.14).rgb;
 vec3 hot=texture2D(melt,q.yx*1.7+flow*.12+time*.036).rgb;
 float fissure=1.-smoothstep(.01,.13,abs(w-.61+.25*flow.x));
 float skin=smoothstep(.37,.88,w+.25*flow.y);
 vec3 magma=(crust*crust*.8+hot*hot*(.11+.93*smoothstep(.35,.91,w))+vec3(.69,.14,.006)*vein)*heat;
 magma*=.27+.88*skin;
 magma+=vec3(1.38,.36,.027)*heat*(hot.r+.07)*fissure;
 magma+=heat*vec3(1.,.41,.055)*pow(max(0.,crust.r*hot.r),2.);
 magma+=vec3(.43,.11,.015)*pow(max(0.,crust.r),4.)*(.6+pulse);
 magma+=vec3(.54,.18,.04)*chime*vein*pow(.5+.5*cos(world.z*1.4-time*5.),5.);
 gl_FragColor=vec4(mix(magma,vec3(.046,.044,.084),smoothstep(8.,45.,length(world-cameraPosition))),1.);`
  );
  lake.rotation.x = -PI / 2;
  lake.position.y = -0.34;
  const plates = [],
    dummy = new T.Object3D();
  for (const [key, { v, f, copies }] of Object.entries(data)) {

    const raw = new T.BufferGeometry();
    raw.setAttribute('position', new T.Float32BufferAttribute(v, 3));
    raw.setIndex(f);
    const geo = raw.toNonIndexed();
    geo.computeVertexNormals();
    const mat = lite
      ? new T.MeshLambertMaterial({ color: 0x3c3e57 })
      : new T.MeshStandardMaterial({
          color: key === 'Raft' ? 0x323346 : 0x454764,
          roughness: 0.57,
          metalness: 0.27,
        });
    mat.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader =
        'varying vec3 stone;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          '#include <project_vertex>\nstone=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;'
        );
      shader.fragmentShader =
        'varying vec3 stone;uniform float heat,time,chime;uniform vec4 wave;uniform sampler2D melt;\n' +
        noise +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
 float vein=n(stone.xz*1.8+stone.y*.53)+.18*n(stone.zy*8.);
 float a=1.-smoothstep(.003,.027,abs(vein-.6));
 float hot=exp(-max(.0,stone.y+.2)*1.12);
 vec3 crust=texture2D(melt,stone.xz*.19+stone.y*.061).rgb;
 outgoingLight*=.27+.52*vein+.61*crust.r;
 float edge=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
 float wavefront=wave.y*exp(-.63*abs(stone.z+10.-wave.x*31.));
 outgoingLight+=heat*(hot+.24*edge)*(crust*crust)*(.19+.76*wavefront);
 outgoingLight+=vec3(.84,.24,.046)*wavefront*(a+.19);
 outgoingLight+=heat*vec3(.66,.043,.004)*(a+.16)*hot;
 outgoingLight+=a*chime*vec3(.31,.038,.007)*pow(.5+.5*cos(stone.z+stone.y*1.3-time*4.),8.);
 #include <opaque_fragment>`
        );
    };
    if (key !== 'Raft') {
      for (let j = copies.length - 1; j >= 0; j--)
        if (j % 2 && (Math.abs(copies[j][1][0][0]) > (lite?20:32) || copies[j][1][0][1] > (lite?26:39))) copies.splice(j, 1);
    }
    const mesh = new T.InstancedMesh(geo, mat, copies.length);
    mesh.frustumCulled = false;
    scene.add(mesh);
    copies.forEach(([scale, [a, b]], i) => {
      const place = (mix = 0, ride = 0) => {
        dummy.position.set(
          a[0] + (b ? mix * (b[0] - a[0]) : 0),
          a[2] + ride + (b ? mix * (b[2] - a[2]) : 0),
          -a[1]
        );
        dummy.rotation.set(0, a[5], -a[4] - (b ? mix * (b[4] - a[4]) : 0), 'YXZ');
        dummy.scale.set(scale[0], scale[2], scale[1]);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      };
      place();
      if (b) plates.push({ place, mesh, z: -a[1] });
    });
  }
  const embers=[];
  const vents=[[-4.7,.1],[-5.7,1.1],[6,-6.5],[10,-1],[11,-6],[-8,-5],[-5,-8],[3,-12],[-3,-12]];
  const trace=new T.CatmullRomCurve3([[-3.52,2.4,.61],[-3.44,1,.46],[-3,.14,.1],[.3,.12,-.7],[1,.12,-3],[.5,.1,-6],[2,.1,-8],[1,.1,-12],[4,.1,-20],[5,1,-29],[6,7,-36],[5,14,-53]].map(p=>new T.Vector3(...p)));
  const crack=new T.Mesh(new T.TubeGeometry(trace,120,.075,5),new T.MeshBasicMaterial({color:0xffaf54}));
  scene.add(crack);
  const fire=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,uniforms,
    vertexShader:`varying vec2 q;varying float seed;uniform float time;
    void main(){
      q=uv;seed=instanceMatrix[3].z;
      vec3 p=position;
      p.y+=.5;
      p.x+=q.y*(.11*sin(seed+time*3.+q.y*5.)+.06*sin(seed*2.+time*5.-q.y*8.));
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
    }`,
    fragmentShader:`varying vec2 q;varying float seed;uniform sampler2D flames;uniform float time,heat,pulse;
    ${noise}
    void main(){
      if(q.y>.94 || abs(q.x-.5)>.49)discard;
      vec2 p=q*vec2(4.,2.8)+seed;
      float clock=time*(1.9+.38*sin(seed));
      float eddy=n(p-vec2(0.,clock))-.5;
      float v=n(p*2.7+eddy*1.32-vec2(.34*clock,clock*2.31))-.5;
      float u=q.x+.21*eddy+.086*v+.06*sin(seed+clock-7.*q.y);
      vec2 drift=vec2(u,.14+.72*q.y+.15*eddy+.048*v);
      vec3 tex=texture2D(flames,drift).rgb;
      float filaments=texture2D(flames,vec2(.12+.76*u,.08+.65*q.y-.14*v)).r;
      float dist=abs(u-.5)*1.76+q.y*.87;
      float fine=n(p*6.+4.*v-vec2(clock,7.*clock))-.5;
      float fuel=.32+.44*tex.r+.19*filaments+.52*eddy+.39*v+.17*fine-.97*dist;
      float core=smoothstep(.08,.75,fuel+.1*pulse);
      float rim=exp(-4.3*dist);
      float mask=(1.-smoothstep(.33,.5,abs(q.x-.5)))*(1.-smoothstep(.64,1.,q.y));
      float alpha=mask*(.84*smoothstep(-.09,.21,fuel)+rim*.56);
      vec3 color=mix(vec3(.88,.042,.006),vec3(1.,.42,.045),smoothstep(-.15,.33,fuel));
      color+=vec3(.18,.41,.58)*core*core+.17*tex*tex;
      gl_FragColor=vec4(color,min(.96,alpha)*smoothstep(0.,.09,q.y)*smoothstep(.15,1.12,gl_FragCoord.w>0.?1./gl_FragCoord.w:0.));
    }`
  });
  const jets=new T.InstancedMesh(new T.PlaneGeometry(1,1,2,12),fire,lite?18:36);
  jets.frustumCulled=false;
  scene.add(jets);
  // Backlit volcanic fissures behind the three banks. Two depths of fire,
  // clear of the lake and the arms, including the lateral view at 183.7.
  const inferno=new T.InstancedMesh(new T.PlaneGeometry(1,1,6,16),fire,lite?12:19);
  inferno.frustumCulled=false;
  scene.add(inferno);
  function finale(t,s){
    const burn=band(161.95,165.4,198.24,202.56,t);
    inferno.visible=s.fire&&burn>0;
    if(!inferno.visible)return;
    const roar=band(175,181,188.8,194.4,t)+.45*band(194.55,197.5,198.03,201.6,t);
    for(let i=0;i<inferno.count;i++){
      const n=i%12, flank=n>=8;
      const x=flank?-17.4-.7*cos(i):-19.8+n*5.7;
      const z=flank?2-(n-8)*5.5:-19.9+1.6*sin(i*8);
      const h=burn*(27+11*roar+7*s.guitar+4*s.bass+4*s.kick+6*sin(3.1*t+i*14));
      dummy.position.set(x+(i>=12?2.75:0),-1,z-(i>=12?5:0));
      dummy.rotation.set(0,flank?1.3:.23*sin(i*4),.09*cos(i+1.7*t));
      dummy.scale.set((flank?12:15)*(.72+.28*burn),h,1);
      dummy.updateMatrix();
      inferno.setMatrixAt(i,dummy.matrix);
    }
    inferno.instanceMatrix.needsUpdate=true;
  }
  const count = lite ? 255 : 620;
  const sparks = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshBasicMaterial(), count);
  sparks.frustumCulled = false;
  scene.add(sparks);
  const c = new T.Color();
  for (let i = 0; i < count; i++)
    embers.push([i % 2 ? 1 : -1, sin(i * 55.32) * 0.5 + 0.5, cos(i * 9.53), sin(i * 4.32), (i * 0.618034) % 1]);
  const bursts=new Float32Array(10);
  return (t, s, cue=calderaCue(t)) => {
    voices.value.set(t<65.08?4:t<97.47?6:t<140.43?5:8,s.back,s.synth);
    wave.value.set(cue.age,cue.front,cue.aurora,cue.blast);
    time.value = t;
    finale(t,s);
    heat.value = cue.blast*1.55 + (0.15 + 1.5 * s.pressure + 0.24 * s.bass + 0.14 * s.kick) * (1 - 0.77 * smooth(189, 199, t));
    heat.value *= s.fire ? .08+.92*smooth(32.71,34,t) : 0;
    chime.value = s.keys * 0.66 + s.back * 0.36 + s.hat * 0.09;
    haze.value = clamp(s.pressure * 0.55 + s.strings * 0.3 + smooth(162.6, 164, t) * 0.45);
    lake.position.y=-.34-9.8*smooth(108.38,109.19,t);
    const active =
      band(32.8, 33.2, 62, 65, t) +
      band(75.95, 76.4, 94, 97, t) +
      band(108.44, 109, 136, 140, t) +
      band(162.6, 163.6, 185, 188, t);
    const flow = band(43, 45, 63, 65, t) + band(108.3, 109, 117, 120, t);
    for(const {place,mesh} of plates){
      place(smooth(42.7,45.1,t));
      mesh.instanceMatrix.needsUpdate=true;
    }
    crack.visible=s.fire&&t>=32.71&&t<37;
    crack.geometry.setDrawRange(0,30*Math.floor(120*smooth(32.71,34.06,t)));
    crack.material.color.setRGB(1-.88*smooth(34.1,37,t),.41-.4*smooth(34.1,37,t),.031);
    const passage=band(32.71,33.55,34.1,35.6,t);
    pulse.value=s.guitar*.48+s.kick*.32+s.synth*.2;
    dream.value=passage+.81*band(117,120,136,140,t)+.92*band(161,164,185,189,t);
    jets.visible=s.fire && active>0;
    bursts.fill(0);
    for(const start of sparksAt){
      if(t<start || t>start+1.36)continue;
      for(let j=0;j<bursts.length;j++)bursts[j]+=band(0,.13,.24,.75,t-start-.067*j);
    }
    let emitted=0;
    for(let i=0;i<jets.instanceMatrix.count;i++){
      const side = i % 2 ? 1 : -1;
      const dt = t - (i%10) * 0.067;
      const burst = bursts[i%10];
      const h =
        cue.blast*(2.5+.86*sin(i+dt*4))+passage*(2.96+1.32*sin(i*8.73+t*2)+1.4*s.guitar)+burst * 4.45 +
        active * (0.45 + s.kick * 2.7 + s.fine * 1.35 + s.guitar * 0.62) * (0.57 + 0.43 * sin(i * 8 + t * 4)) +
        0.28 * s.snare * (t < 27 ? 1 : 0);
      if(h<.08)continue;
      const [x,z]=vents[i%vents.length];
      dummy.position.set(x+.29*sin(i*5),-.18,z+.19*cos(i*3));
      dummy.rotation.set(0,-side*(.8+.41*sin(i*19)),side*(.074+.15*sin(i+dt*2)));
      dummy.scale.set(1.46+h*.32,h,.8);
      dummy.updateMatrix();jets.setMatrixAt(emitted++,dummy.matrix);
    }
    jets.count=emitted;
    jets.instanceMatrix.needsUpdate=emitted>0;
    const ash=band(138,140,148,151,t)+smooth(189,194,t);
    const lava = band(75.95, 76.3, 94, 96, t) + band(119, 119.7, 138, 140, t) + band(162.7, 163.4, 187, 189, t);
    if(!s.fire){dream.value=0; wave.value.set(0,0,0,0);}
    sparks.visible = s.fire;
    if (!sparks.visible) return;
    for (let i = 0; i < count; i++) {
      const [side, k, u, v, phase] = embers[i];
      const f = (t * (0.43 + 0.16 * k) + phase) % 1;
      let size;
      if (i < count * 0.52) {
        const height = (10 + 6 * k + 1.2 * s.synth) * lava;
        dummy.position.set(
          vents[i%9][0] + f * (u * 2.7),
          0.12 + 4 * f * (1 - f) * height,
          vents[i%9][1] + v * f * 2
        );
        size = (0.037 + 0.156 * k * k) * lava;
        c.setRGB(1 - f ** 4, 0.05 + 0.53 * (1 - f) ** 3, 0.016);
      } else if (i < count * 0.73) {
        dummy.position.set(5.24 + 0.47 * u, 8 * (1 - f) * flow, -7.7 + 0.28 * v);
        size = 0.043 * flow * (side > 0 || t > 100 ? 1 : 0);
        c.setRGB(1, 0.17 * k, 0.016);
      } else {
        if(ash>0 && i%3)dummy.position.set(-7.3+u*2.7+.35*sin(t+v*6),6+5*(1-f),2.1+v);
        else dummy.position.set(13 * u, 14 * (1 - f), v * 14 + 4);
        size = (0.008 + 0.014 * k)*(ash>0 && i%3 ? .6*ash:1);
        c.setRGB(.21+.74*active+.25*ash,.18+.12*s.hat+.2*ash,.19-.18*active+.26*ash);
      }
      dummy.rotation.set(u + f, v * 3, f);
      dummy.scale.set(size, size * (i < count * 0.52 ? 1.45 : i < count * 0.73 ? 8 : 1.9), size);
      dummy.updateMatrix();
      sparks.setMatrixAt(i, dummy.matrix);
      sparks.setColorAt(i, c);
    }
    sparks.instanceMatrix.needsUpdate = sparks.instanceColor.needsUpdate = true;
  };
}
