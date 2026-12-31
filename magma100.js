// Caldeira • Y-up conversion and authored keyframes from offline/magma100.py
import * as T from './three.js';
const { sin, cos } = Math;
const ejectTime = 164.09;
const vents = [32.71, 75.85, 108.21];
export function lastCoal(t) {
  return smooth(198.03,198.41,t) * (1-smooth(198.5,199.63,t));
}
const smooth = (a, b, t) => T.MathUtils.smoothstep(t, a, b);
const noise = `
float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){
 vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
`;
const vertexShader = `
varying vec2 v;varying vec3 p;
void main(){
 v=uv;p=position;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
function molten() {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexShader,
    uniforms: { t: { value: 0 }, heat: { value: 0 }, reach: { value: 0 } },
    fragmentShader: `
    varying vec2 v;varying vec3 p; uniform float heat,t,reach;
    ${noise}
    void main(){
      float flow=n(vec2(v.x*1.6,v.y*29.-t*1.4)+p.x*.4);
      float vein=smoothstep(.04,.44,1.-abs(v.x-.5)*2.);
      float intensity=clamp(.65+flow*.63-abs(v.x-.5)*.8,0.,1.3);
      if(v.y>reach+.024*flow || vein<.01)discard;
      vec2 q=vec2(v.x*6.+flow*.7,v.y*58.-t*3.);
      float crust=n(q)+.45*n(q*2.7)+.21*n(q*6.3);
      float molten=vein*(1.-.84*smoothstep(.72,1.12,crust));
      vec3 c=mix(vec3(.019,.007,.01),vec3(1.6,.089,.001),min(1.,heat*intensity*molten));
      c+=vec3(.39,.58,.13)*max(0.,heat*intensity-.58)*molten;
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  });
}

// A staggered fan of molten filaments. Shared indexed strips are extruded
// along ballistic arcs in the vertex shader, so no frame history is needed.
function fountains(mountain, lite) {
  const count = lite ? 38 : 82,
    steps = lite ? 16 : 26;
  const samples = [],
    indices = [];
  for (let i = 0; i < count; ++i) {
    for (let j = 0; j <= steps; ++j) {
      const k = samples.length / 3;
      samples.push(i, j / steps, -1, i, j / steps, 1);
      if (j < steps) indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(samples, 3));
  geo.setIndex(indices);
  const age = { value: 0 };
  const jets = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      uniforms: { age },
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      forceSinglePass: true,
      vertexShader: `
      uniform float age;varying vec4 jet;
      void main(){
        float i=position.x;
        float a=i*2.39996;
        float layer=mod(i,3.);
        float launch=.22*(1.+cos(i*13.53))+layer*.44;
        float speed=11.+5.5*cos(i*6.86);
        float lift=12.8+5.*sin(i*4.68);
        float u=max(0.,age-launch);
        float trailing=position.y*min(u,1.56);
        float t=u-trailing;
        float r=.64+speed*t+.09*sin(i+t*13.)*t;
        float y=t*(lift-7.*t);
        vec3 p=vec3(cos(a)*r,y,sin(a)*r*.62);
        vec2 ortho=normalize(vec2(14.*t-lift,cos(a)*speed+.0001));
        p.xy+=ortho*position.z*mix(.118,.64,position.y)*(1.+.38*sin(7.*i));
        jet=vec4(position.z,position.y,t,i);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }
    `,
      fragmentShader: `
      uniform float age;varying vec4 jet;
      ${noise}
      void main(){
        float v=n(vec2(jet.w,jet.z*41.));
        float hot=(1.-jet.y)*(1.-smoothstep(.88,2.54,jet.z));
        float edge=max(0.,1.-abs(jet.x));
        float flame=edge*edge*(.5+v)*smoothstep(0.,.11,jet.z)*(1.-smoothstep(4.,4.53,age));
        vec3 c=mix(vec3(.82,.024,.002),vec3(2.,.68,.105),hot*edge);
        gl_FragColor=vec4(c,flame*hot);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    })
  );
  jets.name = 'Gerbes';
  jets.frustumCulled = false;
  jets.position.y = 15;
  mountain.add(jets);
  const glow = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      uniforms: { power: { value: 0 } },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader,
      fragmentShader: `
      varying vec2 v;uniform float power;
      void main(){
        float r=length(v-.5)*2.;
        float halo=pow(max(0.,1.-r),2.);
        gl_FragColor=vec4(vec3(.97,.33,.06),halo*power);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    })
  );
  glow.position.set(0, 18, 5);
  mountain.add(glow);
  return (time, power, blast, enabled) => {
    jets.visible = enabled && time > 0 && time < 4.53;
    age.value = time;
    glow.visible = enabled && power > 0;
    glow.scale.set(21 + 28 * blast, 25 + 9 * blast, 1);
    glow.material.uniforms.power.value = 0.38 * power + 0.24 * blast;
  };
}

function eruption(mountain, lite) {
  const jets = fountains(mountain, lite);
  // Incandescent turbulent column and overlapping inclined spires
  const fire = new T.Group();
  mountain.add(fire);
  fire.position.y = 14.85;
  const body = new T.CylinderGeometry(0.68, 1, 1, lite ? 13 : 23, lite ? 15 : 32, 1, true);
  body.translate(0, 0.5, 0);
  const material = new T.ShaderMaterial({
    uniforms: { t: { value: 0 }, heat: { value: 1 } },
    vertexShader: `
    uniform float t;varying vec3 p;varying float side;
    ${noise}
    void main(){
      p=position;
      float y=p.y;
      float w=.78+.44*n(vec2(1.35*p.x+y*3.,y*9.-t*2.9))+.16*sin(y*13.-t);
      w*=(.49+.44*smoothstep(.02,.58,y)+.12*sin(y*14.-t*3.))*(1.-.7*smoothstep(.48,1.,y));
      p.xz*=w;
      p.x+=y*.28*sin(y*27.-t*4.+position.z*7.);
      p.x+=.24*sin(y*5.+t*.6)*y;
      p.y+=y*y*.24*sin(9.*p.x+8.*p.z+t*3.);
      side=abs(dot(normalize(normalMatrix*normal),vec3(0.,0.,1.)));
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
    }`,
    fragmentShader: `
    uniform float t,heat; varying vec3 p;varying float side;
    ${noise}
    void main(){
      vec2 uv=vec2(p.x*4.+p.y*2.,p.y*6.-t*3.);
      float a=n(uv)+.43*n(uv*2.3)+.21*n(uv*5.7);
      float crust=n(uv*vec2(4.,2.)+.54*a);
      if(p.y>.4+.42*a+.19*crust)discard;
      float glow=max(.03,side*.27+a*.81-.87*p.y+.34*crust+.15);
      vec3 c=mix(vec3(.019,.005,.009),vec3(1.95,.104,.001),smoothstep(.34,.95,glow));
      c+=vec3(1.6,1.3,.44)*smoothstep(.93,1.47,glow);
      gl_FragColor=vec4(c*heat,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  });
  const spires = new T.InstancedMesh(body, material, lite ? 5 : 10);
  spires.frustumCulled = false;
  fire.add(spires);
  for (let i = 0; i < spires.count; i++) {
    const m = new T.Object3D(),
      a = i * 2.4,
      w = i ? 0.22 + sin(i * 78) * 0.11 : 1;
    m.position.set(i ? cos(a) * 0.69 : 0, 0, i ? sin(a) * 0.69 : 0);
    m.rotation.set(i ? sin(a) * 0.47 : 0, 0, i ? cos(a) * 0.54 : 0);
    m.scale.set(w, i ? 0.72 + 0.19 * cos(i * 67) : 1, w);
    m.updateMatrix();
    spires.setMatrixAt(i, m.matrix);
  }
  // Thin fiery cinders carried into the cloud, cooling over their ballistic arc.
  const sparks = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshBasicMaterial(), lite ? 68 : 190);
  sparks.frustumCulled = false;
  sparks.position.y = 15;
  mountain.add(sparks);
  const ejecta = new T.InstancedMesh(sparks.geometry, sparks.material, (lite ? 42 : 88) * 7);
  ejecta.name = 'Finale';
  ejecta.frustumCulled = false;
  ejecta.position.y = 15;
  mountain.add(ejecta);
  const c = new T.Color();
  const geo = new T.IcosahedronGeometry(1, lite ? 1 : 3);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const r = 1 + 0.13 * sin(x * 7 + y * 4) * cos(z * 7) + 0.09 * sin(z * 9 + y * 7);
    p.setXYZ(i, r * x, r * y, r * z);
  }
  geo.computeVertexNormals();
  const cloudMat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { heat: { value: 0 }, at: { value: 0 } },
    vertexShader: `
      varying vec3 p; varying float l; varying float age; varying float rim;
      void main(){
       p=position;
       vec3 N=normalize(mat3(instanceMatrix)*position);
       rim=abs((normalMatrix*N).z);
       l=.5+.5*dot(N,normalize(vec3(-.6,.6,.4)));
       age=instanceMatrix[3].y*.05;
       gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 p; varying float l; varying float age; varying float rim;uniform float heat,at;
      ${noise}
      void main(){
       vec2 pos=(p.xy+vec2(.4,.1)*p.z)*1.9-vec2(.01,.08)*at;
       float w=.52*n(pos*2.)+.28*n(pos*4.1)+.14*n(pos*9.3)+.07*n(pos*18.6);
       float d=w*.98+l*.42;
       float alpha=smoothstep(.42,1.16,rim*.87+.89*w)*.93;
       float cool=smoothstep(.22,.74,age+.33*p.y+.45*(.5-w));
       vec3 c=mix(vec3(.008,.006,.014),vec3(.11,.121,.155),d*d);
       c+=vec3(.72,.098,.021)*heat*(1.-.94*cool)*max(.08,.76-p.y)*d;
       c+=vec3(.36,.067,.017)*heat*pow(max(0.,1.-rim),2.)*d;
       gl_FragColor=vec4(c,alpha*mix(.71,1.,cool));
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
      }`,
  });
  const clouds = new T.InstancedMesh(geo, cloudMat, lite ? 20 : 43);
  clouds.frustumCulled = false;
  clouds.position.set(0, 14.4, -1.7);
  mountain.add(clouds);
  const o = new T.Object3D();
  clouds.name = 'Cendres';
  return (t, s) => {
    const rupture = smooth(162.6, 164.1, t),
      release = smooth(183.8, 189.13, t);
    const pulse = vents.reduce(
      (v, start) => v + smooth(start, start + 0.45, t) * (1 - smooth(start + 5, start + 10, t)),
      0
    );
    const age = t - ejectTime;
    const blast = smooth(0, 0.24, age) * (1 - smooth(1.13, 4.37, age));
    // Basalt lifts at 162.14, ash vents first, the lava wave follows the
    // dislodged teeth. Branch fissures reconverge for one last lateral lash.
    const reunion = smooth(180.9,183.7,t) * (1 - smooth(183.7,185.95,t));
    const power = (.84*rupture + .42*reunion + .51*pulse) * (1-release) + .61*blast;
    jets(age, power, blast, s.fire !== false);
    ejecta.visible = s.fire !== false && age > 0 && age < 4.53;
    if (ejecta.visible) {
      o.rotation.set(0, 0, 0);
      // Seven samples along each ballistic trail, evaluated directly on seek.
      for (let j = 0; j < ejecta.count; j++) {
        const i = Math.floor(j / 7),
          a = i * 2.4,
          tail = j % 7;
        const u = Math.max(0, age - 0.025 * tail - 0.19 * (1 + sin(i * 14)));
        const r = (8 + 5 * cos(i * 24)) * u;
        const y = u * (17 + 8 * sin(i * 7.7) - 7 * u);
        o.position.set(cos(a) * r, y, sin(a) * r * 0.58);
        o.scale.setScalar((0.26 - 0.029 * tail) * smooth(0, 0.06, u) * smooth(-11, 0, y));
        o.updateMatrix();
        ejecta.setMatrixAt(j, o.matrix);
        ejecta.setColorAt(j, c.setRGB(1, 0.05 + 0.85 * Math.exp(-u - 0.42 * tail), 0.02));
      }
      ejecta.instanceMatrix.needsUpdate = ejecta.instanceColor.needsUpdate = true;
    }
    const scale = power * (0.57 + 0.35 * smooth(164, 173, t) + 0.08 * s.bass);
    fire.visible = s.fire !== false && power > 0;
    fire.scale.set((4.9 + 1.85 * blast) * power, 14.4 * scale * (1 + 0.16 * s.kick), 3.1 * power);
    material.uniforms.t.value = t;
    material.uniforms.heat.value = 0.76 + 0.24 * s.pressure;
    cloudMat.uniforms.heat.value = power;
    // The ash front expands far beyond the jets, then lingers over the rim.
    const ash = smooth(162.14, 164.89, t) * (1-smooth(181,189.13,t));
    cloudMat.uniforms.at.value = t;
    const h = (0.19 + .52 * smooth(32.7, 40, t) + .42 * smooth(71.3, 73, t)
      + 1.1 * smooth(162.14,162.54,t) + 1.32 * rupture) * (1 - .92 * smooth(185.95, 189.13, t));
    clouds.visible = s.fire !== false && t < 189.13;
    for (let i = 0; i < clouds.count; i++) {
      const a = i * 2.39,
        q = (i / clouds.count + t * 0.095) % 1,
        w = h * (0.25 + q * 0.9) * (0.88 + 0.21 * sin(a * 22)) * Math.min(1, (1 - q) * 6, q * 7);
      o.scale.set(w * 1.28, w, w);
      o.position.set(h * (q * cos(a + t * 0.3) * 1.95 + q * q * 1.29), q * h * 6.4, h * (q * sin(a) * 1.29 - 0.6));
      if (age > 0) {
        const trunk = i % 6 === 0,
          edge = i % 3 === 0;
        const u = smooth(0.13 + 0.12 * cos(a), 1.03 + 0.29 * sin(a), age)*ash;
        const radial = trunk ? 0.94 : (edge ? 1.5 : 6.4) + u * (edge ? 11 : 3.4) * (0.84 + 0.19 * sin(17 * a));
        const rise = trunk ? 1.4 + (11.7 * i) / clouds.count : (edge ? 2.9 : 10.1) + Math.min(age,8) * 1.35 + sin(a * 15.3) * 2.7;
        const billow = u * (trunk ? 3.55 : edge ? 2.92 : 5.8) * (0.83 + 0.16 * cos(a * 8.6));
        o.position.x += u * (radial * cos(a) - o.position.x) + .26 * age * ash;
        o.position.y += u * (rise - o.position.y);
        o.position.z += u * (radial * 0.52 * sin(a) - o.position.z - (edge ? 0 : 4));
        o.scale.set(w * 1.28 + billow * 1.3, w + billow, w + billow);
      }
      o.rotation.set(a, q * 3, t * 0.11);
      o.updateMatrix();
      clouds.setMatrixAt(i, o.matrix);
    }
    clouds.instanceMatrix.needsUpdate = true;
    sparks.visible = s.fire !== false && power > 0;
    if (sparks.visible) {
      for (let i = 0; i < sparks.count; i++) {
        const a = i * 19.751,
          d = 1.84 + 0.75 * sin(5.5 * i),
          f = (t - 162.74) / d - i / sparks.count;
        const u = f - Math.floor(f),
          shot = t - u * d;
        const airborne = (shot>32.71 && shot<42.71) || (shot>75.85 && shot<85.85) ||
          (shot>108.21 && shot<118.21) || shot>162.6;
        const r = power * (0.1 + 0.056 * cos(i * 4.1)) * Math.min(1, u * 7, (1 - u) * 7);
        const speed = 5.3 + sin(i * 7.2) * 2.8,
          peak = power * (10.6 + cos(i * 8.15) * 5.12);
        o.position.set(cos(a) * speed * u * d + 2.7*u*u*ash, 4 * u * (1 - u) * peak - 3 * u, sin(a) * speed * u * d);
        o.scale.setScalar(airborne ? r : 0);
        o.scale.y *= 1 + Math.abs(1 - 2 * u) * 2;
        o.rotation.set(0, -a, (u - 0.5) * 1.6);
        o.updateMatrix();
        sparks.setMatrixAt(i, o.matrix);
        sparks.setColorAt(i, c.setRGB(1.7 * (1 - u * u), 0.48 * (1 - u) ** 2, 0.09 * (1 - u) ** 4));
      }
      sparks.instanceMatrix.needsUpdate = sparks.instanceColor.needsUpdate = true;
    }
  };
}
function pose(mesh, frames, t) {
  if (frames.length === 1) return;
  let i = 1;
  while (i < frames.length - 1 && frames[i][0] < t) i++;
  const a = frames[i - 1],
    b = frames[i],
    f = smooth(a[0], b[0], t);
  const at = k => a[k] + (b[k] - a[k]) * f;
  mesh.position.set(at(1), at(2), at(3));
  mesh.rotation.set(at(4), at(5), at(6), 'YZX');
}
export async function createVolcano(lite = false) {
  const [meta, data] = await Promise.all(
    ['json', 'bin'].map(async ext => {
      const r = await fetch('tracks/myboy/magma.' + ext);
      if (!r.ok) throw Error('My Boy • ' + ext);
      return ext === 'json' ? r.json() : r.arrayBuffer();
    })
  );
  const mountain = new T.Group(),
    reader = new DataView(data),
    animated = [],
    lava = [];
  const heat = { value: 0 },
    at = { value: 0 };
  const basalt = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.78,
    metalness: 0.1,
    flatShading: true,
    side: T.DoubleSide,
  });
  basalt.onBeforeCompile = shader => {
    shader.uniforms.flame = heat;
    shader.uniforms.at = at;
    shader.vertexShader =
      'varying vec3 ridge;\n' + shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nridge=position;');
    shader.fragmentShader =
      'varying vec3 ridge;uniform float flame,at;\n' +
      noise +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec2 uvRock=ridge.xz*1.52+vec2(.1,1.3)*ridge.y;
      float quartz=n(uvRock)+.26*n(uvRock*2.9)+.13*n(uvRock*8.42);
      float vein=(1.-smoothstep(.0,.03,abs(quartz-.53)));
      float bands=n(ridge.xy*vec2(4.,.56)+ridge.z*.4+quartz*.7);
      float magma=smoothstep(.03,1.,flame*1.2);
      outgoingLight*=.31+.52*quartz+.77*bands;
      outgoingLight+=vec3(.11,.026,.008)*magma*(.18+vein)*(.42+bands);
      outgoingLight+=vec3(.23,.054,.008)*smoothstep(8.,16.,ridge.y)*flame*max(.0,.91-bands);
      outgoingLight+=vec3(.23,.028,.002)*(1.-smoothstep(.1,1.62,abs(ridge.y+ridge.z*.32-8.-.5*quartz)))*smoothstep(156.,163.,at);
      #include <opaque_fragment>`
      );
  };
  // Merge the 21 slabs into one dynamic draw. Their Blender pivots stay independent.
  const slabs = [];
  let offset = 0;
  for (const [name, count, tris, clip] of meta) {
    const g = new T.BufferGeometry(),
      positions = new Float32Array(count * 3);
    const hot = /Laves|Fente|Lac/.test(name);
    const attr = new Float32Array(count * (hot ? 2 : 3));
    for (let i = 0; i < count; i++, offset += 8) {
      for (let j = 0; j < 3; j++) positions[i * 3 + j] = reader.getInt16(offset + j * 2, true) / 920;
      const a = reader.getUint8(offset + 6) / 255;
      if (hot) {
        attr[2 * i] = a;
        attr[2 * i + 1] = reader.getUint8(offset + 7) / 255;
      } else {
        attr[3 * i] = 0.11 * a;
        attr[3 * i + 1] = 0.168 * a;
        attr[3 * i + 2] = 0.31 * a;
      }
    }
    g.setIndex(new T.BufferAttribute(new Uint16Array(data, offset, tris * 3), 1));
    offset += tris * 6;
    g.setAttribute('position', new T.BufferAttribute(positions, 3));
    g.setAttribute(hot ? 'uv' : 'color', new T.BufferAttribute(attr, hot ? 2 : 3));
    if (!hot) g.computeVertexNormals();
    const m = new T.Mesh(g, hot ? molten() : basalt);
    m.name = name;
    if (name.startsWith('Couronne')) slabs.push(m);
    else mountain.add(m);
    if (hot) lava.push(m);
    if (clip.length > 1) animated.push([m, clip]);
  }
  const joined = new T.BufferGeometry(),
    indices = [];
  let count = 0;
  const colors = [];
  for (const slab of slabs) {
    for (const i of slab.geometry.index.array) indices.push(i + count);
    count += slab.geometry.attributes.position.count;
    colors.push(...slab.geometry.attributes.color.array);
  }
  joined.setIndex(indices);
  const vertices = new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(T.DynamicDrawUsage);
  joined.setAttribute('position', vertices);
  joined.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  joined.setAttribute('normal', new T.BufferAttribute(new Float32Array(count * 3), 3));
  const crown = new T.Mesh(joined, basalt);
  crown.frustumCulled = false;
  mountain.add(crown);
  const pt = new T.Vector3();
  const erupt = eruption(mountain, lite);
  function update(t, s) {
    for (const [m, c] of animated) pose(m, c, t);
    let id = 0;
    for (const slab of slabs) {
      // Secondary throw added to the authored rotations. Each slab
      // lands once on the cone and keeps its displacement in the coda.
      const offset = .37*(1+sin(id*1.151));
      const split = smooth(162.65+offset,164.31+offset,t);
      slab.position.x *= 1 + .41*split;
      slab.position.z *= 1 + .41*split;
      slab.position.y += split*((1-smooth(164.31+offset,165.48+offset,t))*(2.9+sin(id))-.48);
      slab.updateMatrix();
      const p = slab.geometry.attributes.position;
      for (let j = 0; j < p.count; j++) {
        pt.fromBufferAttribute(p, j).applyMatrix4(slab.matrix);
        vertices.setXYZ(id++, pt.x, pt.y, pt.z);
      }
    }
    vertices.needsUpdate = true;
    const charge = smooth(151.35, 162, t);
    const pressure = s.pressure * 0.36 + s.bass * 0.14 + s.keys * 0.09;
    for (const m of lava) {
      const i = m.name.startsWith('Laves') ? +m.name.at(-1) : -1;
      const start = i < 0 ? (m.name === 'Fente' ? 32.71 : 0) : [32.91, 75.91, 108.21, 162.97][i];
      const u = m.material.uniforms;
      m.visible = t >= start;
      u.t.value = t;
      u.reach.value = i < 0 ? 1 : smooth(start, start + 6.6, t) * 1.03;
      const finale = smooth(ejectTime,165.1,t)*(1-smooth(167.2,169,t));
      const die = 1 - (i>0?.89:.68)*smooth(185.95,189.13,t);
      u.heat.value =
        (0.58 + 0.68 * finale + pressure + charge * 0.26 + 0.25 * smooth(162.14, 163.7, t)) *
        die *
        (1 - 0.54 * (smooth(139, 141, t) - smooth(151.35, 158, t)));
      if (m.name === 'Fente') u.heat.value += .78 * smooth(162.14,162.6,t)*die;
      if (i===0) u.heat.value += .26*lastCoal(t);
      if (s.fire===false) m.visible=false;
    }
    heat.value = pressure + 0.17 * charge + 0.24 * smooth(162, 164, t);
    at.value = t;
    basalt.emissive.setRGB(0.036 * pressure + 0.028 * smooth(162, 164, t), 0.008 * pressure, 0.008 * pressure);
    erupt(t, s);
  }
  return { mountain, update };
}

// A ribbon starts on the actual Blender hinge, follows the exposed
// face of the hinged slab and falls away under gravity at the throat.
export function lavaCurtain(count,lite,clock) {
  const shape=new T.PlaneGeometry(1,1,lite?6:11,lite?14:28);
  const material=new T.ShaderMaterial({
    side:T.DoubleSide,
    uniforms:clock,
    vertexShader:`
      uniform float time,torrent;
      varying vec2 stream;
      varying float seed;
      void main(){
        seed=instanceMatrix[3].z*.56+instanceMatrix[3].x;
        float u=uv.x-.5, v=uv.y;
        stream=vec2(u,v);
        vec3 axis=instanceMatrix[0].xyz;
        vec3 up=instanceMatrix[1].xyz;
        vec3 p=instanceMatrix[3].xyz;
        // Thickness vanishes upstream so the flow runs out of the lip.
        p+=axis*min(1.,v*1.52);
        p+=normalize(up)*(.025+.19*smoothstep(.03,.24,v)+.063*sin(seed+u*5.+v*10.-time*6.));
        float w=torrent*(u*(.85+.65*sin(seed))*(1.55-v*.52)+.08*cos(4.*u+seed+8.*v-time*3.));
        if(axis.z<1.)p.z+=w;
        else p.x+=w;
        p.x-=sign(p.x)*(.41*sqrt(v)+.08*sin(seed+11.*u+v*9.-time*3.));
        p.y-=max(0.,v-.62)*15.;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      uniform float time,pressure;
      varying vec2 stream;
      varying float seed;
      ${noise}
      void main(){
        float x=stream.x, y=stream.y;
        float d=n(vec2(seed+2.*x,4.*y-time*1.12));
        float hot=n(vec2(12.*x+seed+d,8.*y-time*2.08))+.39*n(vec2(29.*x,17.*y-time*4.77));
        float spread=1.-smoothstep(.24,.5,abs(x+.16*(d-.5)));
        float heat=spread*(.65+.21*pressure)*(.52+hot*.89);
        if(heat<.13)discard;
        vec3 col=vec3(.118,.008,.002)+vec3(1.,.092,.005)*smoothstep(.12,.83,heat);
        col+=vec3(.55,.64,.17)*smoothstep(.74,1.31,heat);
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const mesh=new T.InstancedMesh(shape,material,count);
  mesh.name='Coulées de la faille';
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled=false;
  return mesh;
}
