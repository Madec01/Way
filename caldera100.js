import * as T from './three.js';
const { sin, cos, PI } = Math;
export const smooth = (a, b, t) => T.MathUtils.smoothstep(t, a, b);
const band = (a, b, c, d, t) => smooth(a, b, t) * (1 - smooth(c, d, t));
const clamp = x => Math.min(1, Math.max(0, x));
const points = [
  // Master seconds, eye and aim. The singers never move between banks.
  [0, 1.5, 1.05, 6.65, -3.3, 4.35, 0],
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
  [93, -1.5, 6, 15, 0, 6.9, -1],
  [96, 0, 3.7, 19, 0, 4.5, -8],
  [97.47, 0, 1.55, 17, 0, 0.9, 6],
  [101.35, 0, 1.2, 13, 0, 1, 5],
  [104.5, 0, 1.3, 10, 0, 1.4, 6],
  [106.4, 0, 1.6, 7, 0, 8, -2],
  [108.21, 0, 2.1, 7.3, 0, 5.4, -2],
  [110, 0, 1.3, 6, 0, 1.7, -3],
  [115, 0, 2, 2, 0, 6, -10],
  [119, 0, 4.5, 4, -4.4, 7.3, 0],
  [125, 1.25, 7.1, 7, -5.2, 7.65, 0],
  [129.82, -2, 7, 6, -5.5, 7.8, 0],
  [136, -2, 5.5, 12, 0, 6.8, -3],
  [139, -3, 7, 8, -4, 8, -1],
  [141, -1.35, 7.85, 3.4, -5.86, 8.25, 0.25],
  [146, -1.94, 8, 3.35, -5.8, 8.25, 0],
  [151.35, -1, 7, 5, -5.2, 8, 0],
  [156.63, -1, 6.6, 12, 0, 7.7, -3],
  [162.14, 1.4, 5.7, 15, -0.2, 7.3, -3],
  [166, 1.7, 4.6, 14, 0, 8.6, -4],
  [170, -2.65, 4.3, 3.8, -5.6, 7.62, 0],
  [173, -0.9, 6, 6, -5.2, 7.9, 0],
  [177, -0.6, 5, 14, 0, 7, -2],
  [181, 0, 6, 17, 0, 7, -3],
  [184, 1, 5.5, 14, -0.4, 7, -2],
  [189.13, 1.8, 6, 10, -3, 7, -1],
  [194.4, 0.15, 7.7, 3.6, -5.7, 8.3, 0],
  [198.03, -0.3, 7.65, 2.4, -5.9, 8.22, 0],
  [202.56, -0.3, 7.65, 2.4, -5.9, 8.22, 0],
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
  const u = smooth(a[0], b[0] + 0.00001, t);
  const [, x, y, z, tx, ty, tz] = a.map((v, k) => v + (b[k] - v) * u);
  const wide =
    band(26, 32, 34, 37, t) * 0.84 +
    band(42, 45, 52, 55, t) +
    band(72, 75.8, 95, 97, t) +
    band(105, 107, 110, 113, t) +
    band(154, 158, 168, 170, t) +
    band(174, 177, 184, 188, t);
  const near = band(105, 106, 109, 111, t);
  camera.aspect = aspect;
  camera.fov = T.MathUtils.radToDeg(
    2 * Math.atan(Math.max(0.435 + wide * 0.06 + near * 0.41, (0.36 + wide * 0.305 + near * 0.44) / aspect))
  );
  camera.position.set(x, y, z);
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
  const uniforms = { time, heat, chime, haze };
  function surface(geo, code) {
    const material = new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms,
      vertexShader: `
 varying vec3 world;
 void main(){vec4 w=modelMatrix*vec4(position,1.);world=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: `varying vec3 world;uniform float time,heat,chime,haze;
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
 gl_FragColor=vec4(sky,1.);`
  ).renderOrder = -3;
  const lake = surface(
    new T.PlaneGeometry(100, 110),
    `
 vec2 p=world.xz*vec2(1.7,1.)+vec2(.01,time*.52);
 float w=n(p+2.*n(.44*p))+.3*n(4.*p)+.12*n(12.*p);
 float vein=1.-smoothstep(.013,.105,abs(w-.66));
 float g=pow(max(0.,w-.28),2.)+.5*vein;
 vec3 magma=vec3(g*1.6,g*g*.23,g*g*g*.034)*heat;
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
        'varying vec3 stone;uniform float heat,time,chime;\n' +
        noise +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
 float vein=n(stone.xz*1.8+stone.y*.53)+.18*n(stone.zy*8.);
 float a=1.-smoothstep(.003,.027,abs(vein-.6));
 float hot=exp(-max(.0,stone.y+.2)*1.12);
 outgoingLight*=.45+.84*vein;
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
  const jets = [],
    embers = [],
    geom = new T.CylinderGeometry(0.035, 0.46, 1, 10, 12, 1, true);
  const fire = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    uniforms,
    vertexShader: `varying vec2 q;uniform float time;
 void main(){q=uv;vec3 p=position;p.x+=.12*q.y*sin(time*10.+q.y*6.);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying vec2 q;uniform float time;${noise}
 void main(){float v=n(vec2(q.x*6.,q.y*4.-time*6.));float a=1.-smoothstep(.15,.99,q.y+.52*(v-.5));gl_FragColor=vec4(1.,.04+.64*a*a,.008+.17*a*a*a,a*.91);}`,
  });
  for (let i = 0; i < 16; i++) {
    const vent = new T.Group();
    scene.add(vent);
    vent.position.set((i % 2 ? 1 : -1) * (3.07 + 0.5 * sin(i)), 0.12, -6 + Math.floor(i / 2) * 2.65);
    const flame = new T.Mesh(geom, fire);
    flame.position.y = 0.5;
    vent.add(flame);
    jets.push(vent);
  }
  // Lava curtains are continuous falling sheets, behind the singer plinths.
  const falls = [];
  for (const side of [-1, 1]) {
    const waterfall = surface(
      new T.PlaneGeometry(1.12, 9.5),
      `
 vec2 p=vec2(world.x*8.+sin(2.*world.y+time*3.)*.25,world.y*.53+time*3.);
 float vein=n(p)*.76+.24*n(p*3.);
 float brightness=smoothstep(.22,.74,vein);
 gl_FragColor=vec4((vec3(.8,.037,.006)+vec3(1.,.52,.04)*brightness)*heat, .78);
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
  return (t, s) => {
    time.value = t;
    heat.value = (0.32 + 1.5 * s.pressure + 0.24 * s.bass + 0.14 * s.kick) * (1 - 0.77 * smooth(189, 199, t));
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
    jets.forEach((v, i) => {
      const side = i % 2 ? 1 : -1;
      const dt = t - i * 0.067;
      const burst = [32.9, 34.35, 54.3, 76, 86.67, 108.6, 163, 164.4, 181, 183.9].reduce(
        (a, b) => a + band(b, b + 0.13, b + 0.24, b + 0.75, dt),
        0
      );
      const h =
        burst * 6.45 +
        active * (0.45 + s.kick * 2.7 + s.fine * 1.35 + s.guitar * 0.62) * (0.57 + 0.43 * sin(i * 8 + t * 4)) +
        0.28 * s.snare * (t < 27 ? 1 : 0);
      v.visible = s.fire && h > 0.05;
      v.scale.set(0.32 + h * 0.18, h, 0.42 + h * 0.13);
      v.rotation.z = side * (0.21 + 0.18 * sin(i + dt * 2));
    });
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
