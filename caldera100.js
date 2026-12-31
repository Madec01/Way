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
  const age = t - (t >= 198.03 ? 198.03 : last);
  const blast = band(198.03,198.41,199.22,202.52,t);
  const front = band(0,.14,.95,2.25,age);
  const aurora = .62*band(30.8,32.71,37,42.7,t) +
    .83*band(73,75.85,87,96,t) + band(105.37,108.21,132,140.43,t) +
    band(156.63,162.14,184,189.13,t) + blast;
  return { age, front, blast, aurora, phase };
}
const sparksAt = [32.9,34.35,54.3,76,86.67,108.6,163,164.4,181,183.9];
const points = [
  // Master seconds, eye and aim. The singers never move between banks.
  [0, -0.5, 1.15, 29, 0, 1.7, 18],
  [4.6, 0.65, 1.7, 11, -1.2, 4.35, -3],
  [7, -1.7, 4.7, 5.2, -5.45, 7.75, 0],
  [10.65, -3.2, 6.6, 4.4, -5.65, 8, 0],
  [16, -3, 8.2, 3.8, -5.4, 8.3, 0],
  [22, -1.8, 7.8, 5.6, -5, 7.9, 0],
  [27.5, 1.3, 6.1, 7, -4.4, 7.4, 0],
  [32.65, 2.4, 6.2, 11.5, -2.7, 6.95, -1],
  [34, 2, 6.2, 11, -2.85, 6.55, -1],
  [38, -2.65, 4.3, 3.8, -5.6, 7.62, 0],
  [42.7, -2.2, 6.6, 7, -5, 7.45, -1],
  [47, -1.6, 5.4, 14, 0.2, 6.9, -1],
  [52, 0, 6, 16, 0, 7, -1],
  [55, 1, 6.7, 6, 5, 7.7, -2],
  [62, 1, 6, 8, 4, 7, -2],
  [65.08, 0, 3.8, 7, -1, 7, -9],
  [70, 0, 3, 4, -1.85, 8.3, -10],
  [73, 0, 5, 6, -1.6, 8.3, -10],
  [75.85, -0.35, 6.2, 16, 0, 7.55, -1],
  [83, 2, 5, 15, 0, 7, -1],
  [86.67, 1, 7, 10, -1, 7.5, -1],
  [93, -1.5, 8, 21, 0, 6.9, -1],
  [96, 0, 6.7, 33, 0, 1.5, 19],
  [97.47, 0, 1.55, 30, 0, 1.45, 17],
  [105.37, 0, 1.36, 8, 0, 1.7, -4],
  [108.21, 0, 2.45, 3.2, 0, 7.8, -16],
  [110, 0, 1.6, 1, 0, 2.1, -6],
  [114, 0, 9, 6, 0, 20, -38],
  [116, 0, 13, 3, 3, 19, -38],
  [119, 0, 4.5, 4, -4.4, 7.3, 0],
  [125, 1.25, 7.1, 7, -5.2, 7.65, 0],
  [129.82, -2, 7, 6, -5.5, 7.8, 0],
  [136, -2, 5.5, 12, 0, 6.8, -3],
  [139, -3, 7, 8, -4, 8, -1],
  [141, -1.35, 7.85, 3.4, -5.86, 8.25, 0.25],
  [146, -1.94, 8, 3.35, -5.8, 8.25, 0],
  [151.35, -1, 7, 5, -5.2, 8, 0],
  [154, -.65, 9.5, 25, 0, 4, -5],
  [156.63, 0, 1.25, 28, 0, 1.75, 12],
  [160.65, -.35, 2, 10, .45, 6.8, -9],
  [162.14, 1.4, 5.7, 15, -0.2, 7.3, -3],
  [165.5, .15, 7.6, 13, 1, 12.8, -12],
  [167.75, .3, 10, 4.5, 3, 18, -38],
  [170, -2.65, 4.3, 3.8, -5.6, 7.62, 0],
  [173, -0.9, 6, 6, -5.2, 7.9, 0],
  [177, -0.6, 5, 14, 0, 7, -2],
  [181, 0, 6, 17, 0, 7, -3],
  [184, 1, 5.5, 14, -0.4, 7, -2],
  [189.13, 1.8, 6, 10, -3, 7, -1],
  [194.4, 0.15, 7.7, 3.6, -5.7, 8.3, 0],
  [195.65, -0.3, 7.65, 2.4, -5.9, 8.22, 0],
  [198.03,0,9,13,2,14,-23],
  [199.4,0,10,17,2,22,-26],
  [202.56,0,12,23,1,14,-21],
];
export function frameCamera(camera, t, aspect, mode) {
  const fixed = mode === 'off';
  if (fixed) t = 78;
  const i = Math.max(
      0,
      points.findLastIndex(p => p[0] <= t)
    ),
    a = points[i],
    b = points[i + 1] || a;
  const travel=band(96,97.47,105.37,107,t);
  const u = travel ? T.MathUtils.lerp(smooth(a[0], b[0]+.00001,t),(t-a[0])/(b[0]-a[0]),travel*.78) : smooth(a[0], b[0] + 0.00001, t);
  const [, x, y, z, tx, ty, tz] = a.map((v, k) => v + (b[k] - v) * u);
  const wide = band(196,198,202,204,t) +
    band(26, 32, 34, 37, t) * 0.84 +
    band(42, 45, 52, 55, t) +
    band(72, 75.8, 95, 97, t) +
    band(105, 107, 110, 113, t) +
    band(154, 158, 168, 170, t) +
    band(174, 177, 184, 188, t);
  const near = band(105, 106, 109, 111, t);
  camera.aspect = aspect;
  camera.fov = T.MathUtils.radToDeg(
    2 * Math.atan(Math.max(0.435 + wide * 0.06 + .15*band(198.03,198.86,200.3,202.56,t) + near * 0.41, (0.36 + wide * 0.305 + near * 0.44) / aspect))
  );
  camera.position.set(x+travel*.64*sin(z*.49),y+travel*.21*cos(z*.75),z);
  const portrait = 1 - smooth(0.6, 1.4, aspect);
  camera.lookAt(
    tx +
      portrait *
        (-0.53 * band(26, 31, 34, 37, t) + 0.7 * band(116, 119, 128, 134, t) - 0.7 * band(158, 161, 166, 170, t)),
    ty,
    tz
  );
  camera.updateProjectionMatrix();
}
const noise = `
float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
`;
export async function landscape(scene, lite) {
  const res = await fetch('tracks/myboy/crust.json'),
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
 vec2 r=d.xy-normalize(vec3(3.,15.,-38.)-cameraPosition).xy;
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
    if (lite && key !== 'Raft') {
      for (let j = copies.length - 1; j >= 0; j--)
        if (j % 2 && (Math.abs(copies[j][1][0][0]) > 9 || copies[j][1][0][1] < -16)) copies.splice(j, 1);
    }
    const mesh = new T.InstancedMesh(geo, mat, copies.length);
    mesh.frustumCulled = false;
    scene.add(mesh);
    copies.forEach(([scale, [a, b]], i) => {
      const place = (mix = 0, ride = 0) => {
        dummy.position.set(
          a[0] + (b ? mix * (b[0] - a[0]) : 0),
          a[2] + (key==="Strata" && Math.abs(a[0])<3 && a[2]>2 && a[1]<-6 ? 1.3 : 0) + ride + (b ? mix * (b[2] - a[2]) : 0),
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
  // Swept glassy basalt ribs occupy fixed positions along the channel.
  // Their ridges carry a wave of heat towards the viewer.
  const embers=[];
  const shell=new T.InstancedMesh(new T.TorusGeometry(1,.052,lite?5:9,lite?96:192),new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,
    vertexShader:`uniform float time, dream,pulse;varying vec3 q;varying float ridge;
    void main(){
      float a=atan(position.y,position.x);
      float z=instanceMatrix[3].z;
      float f=cos(8.*a+z*.55-time*.88);
      ridge=sin(16.*a+z*.33+time)*.5+.5;
      vec3 p=position;
      p.xy*=1.+.117*f+.053*ridge+.022*pulse;
      p.z+=.126*sin(8.*a+z*.55-time*.88);
      q=(instanceMatrix*vec4(p,1.)).xyz;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
    }`,
    fragmentShader:`uniform sampler2D stone;uniform float dream,time;varying vec3 q;varying float ridge;
    void main(){
      vec3 rock=texture2D(stone,q.xy*.24+q.z*.032).rgb;
      float shine=pow(.5+.5*cos(q.z*.84-time*3.6+ridge*2.),3.);
      vec3 c=vec3(.036,.012,.05)+rock*rock*(.44+shine)+vec3(.45,.084,1.)*ridge*ridge*(.15+.52*shine);
      float alpha=dream*(1.-smoothstep(15.,29.,distance(cameraPosition,q)));
      gl_FragColor=vec4(c,alpha);
      #include <colorspace_fragment>
    }`,transparent:true,depthWrite:false
  }),12);
  for(let i=0;i<shell.count;i++){
    dummy.position.set(0,1.3,-5+i*3.2);
    dummy.rotation.set(0,0,i*.085);
    dummy.scale.setScalar(3.55+.33*cos(i*2.3));
    dummy.updateMatrix();shell.setMatrixAt(i,dummy.matrix);
  }
  scene.add(shell);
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
  const jets=new T.InstancedMesh(new T.PlaneGeometry(1,1,2,12),fire,lite?44:76);
  jets.frustumCulled=false;
  scene.add(jets);
  // Lava curtains are continuous falling sheets, behind the singer plinths.
  const falls = [];
  for (const side of [-1, 1]) {
    const waterfall = surface(
      new T.PlaneGeometry(1.12, 9.5),
      `
 vec2 p=vec2(world.x*8.+sin(2.*world.y+time*3.)*.25,world.y*.53+time*3.);
 float vein=n(p)*.76+.24*n(p*3.);
 vec3 river=texture2D(melt,p*vec2(.085,.29)+vein*.081).rgb;
 float brightness=smoothstep(.32,.89,vein+.22*river.r);
 float edge=1.-smoothstep(.23,.56,abs(abs(world.x)-3.47)+.14*vein);
 gl_FragColor=vec4((vec3(.63,.026,.004)*river+vec3(1.,.42,.04)*brightness)*heat, .91*edge);
 `
    );
    waterfall.material.transparent = true;
    waterfall.material.depthWrite = false;
    waterfall.position.set(side * 3.47, 4.48, -4.85);
    falls.push(waterfall);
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
    heat.value = cue.blast*1.55 + (0.32 + 1.5 * s.pressure + 0.24 * s.bass + 0.14 * s.kick) * (1 - 0.77 * smooth(189, 199, t));
    chime.value = s.keys * 0.66 + s.back * 0.36 + s.hat * 0.09;
    haze.value = clamp(s.pressure * 0.55 + s.strings * 0.3 + smooth(162.6, 164, t) * 0.45);
    for (const p of plates)
      p.place(
        smooth(108.21, 109.24, t - (7 - p.z) * 0.035),
        0.07 * s.bass * sin(t * 4 + p.z) + 0.48 * band(101.35, 101.6, 101.74, 102.4, t) * sin(p.z)
      );
    plates[0].mesh.instanceMatrix.needsUpdate = true;
    const active =
      band(32.8, 33.2, 62, 65, t) +
      band(75.95, 76.4, 94, 97, t) +
      band(108.44, 109, 136, 140, t) +
      band(162.6, 163.6, 185, 188, t);
    const flow = band(43, 45, 63, 65, t) + band(108.3, 109, 117, 120, t);
    falls.forEach((f, i) => {
      const extent = i === 1 ? flow : band(108.3, 109, 117, 120, t);
      f.visible = extent > 0.01;
      f.scale.set(0.18 + extent * 0.74, extent, 1);
      f.position.y = 4.75 * extent;
    });
    const passage=band(-1,0,4.6,7,t)+band(94,97,114,116,t)+band(152,156,160,162,t);
    pulse.value=s.guitar*.48+s.kick*.32+s.synth*.2;
    dream.value=passage+.81*band(117,120,136,140,t)+.92*band(161,164,185,189,t);
    shell.visible=dream.value>.01;
    shell.scale.x=shell.scale.y=1+3*(1-passage);
    jets.visible=!!s.fire;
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
      const z=-7+Math.floor(i/2)*40/(jets.instanceMatrix.count/2);
      dummy.position.set(side*(2.45+.53*sin(i*2.54))+.4*sin(z*.49),-.42,z);
      dummy.rotation.set(0,-side*(.8+.41*sin(i*19)),side*(.074+.15*sin(i+dt*2)));
      dummy.scale.set(1.46+h*.32,h,.8);
      dummy.updateMatrix();jets.setMatrixAt(emitted++,dummy.matrix);
    }
    jets.count=emitted;
    jets.instanceMatrix.needsUpdate=emitted>0;
    const lava = band(75.95, 76.3, 94, 96, t) + band(119, 119.7, 138, 140, t) + band(162.7, 163.4, 187, 189, t);
    sparks.visible = s.fire;
    if (!sparks.visible) return;
    for (let i = 0; i < count; i++) {
      const [side, k, u, v, phase] = embers[i];
      const f = (t * (0.43 + 0.16 * k) + phase) % 1;
      let size;
      if (i < count * 0.52) {
        const height = (10 + 6 * k + 1.2 * s.synth) * lava;
        dummy.position.set(
          side * (2.25 + f * (1 + u * 2.7)),
          0.12 + 4 * f * (1 - f) * height,
          -5 + v * 1.9 + f * 3
        );
        size = (0.037 + 0.156 * k * k) * lava;
        c.setRGB(1 - f ** 4, 0.05 + 0.53 * (1 - f) ** 3, 0.016);
      } else if (i < count * 0.73) {
        dummy.position.set(side * (3.52 + 0.47 * u), 9 * (1 - f) * flow, -4.6 + 0.28 * v);
        size = 0.043 * flow * (side > 0 || t > 100 ? 1 : 0);
        c.setRGB(1, 0.17 * k, 0.016);
      } else {
        dummy.position.set(13 * u, 14 * (1 - f), v * 14 + 4);
        size = 0.008 + 0.014 * k;
        c.setRGB(0.21 + 0.74 * active, 0.18 + 0.12 * s.hat, 0.19 - 0.18 * active);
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
