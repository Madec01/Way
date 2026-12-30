import { wake, architecture, route, point, guidance, scale } from './flight-course.js';
import { samplePath } from './flight-path.js';
import { instruments } from './cockpit.js';
import * as T from './three.js';
import { city } from './pilot-city.js';
import { ship, drone } from './pilot-fleet.js';

const smooth = T.MathUtils.smoothstep;
const palette = [0x202849, 0x596788, 0x949fc1, 0x0b1025, 0x6dffff, 0xff354a, 0xffc674].map(c => new T.Color(c));

// Split Blender's evaluated triangles into the lit hull and luminous inlays.
function structure([vertices, indices, materials]) {
  const group = new T.Group();
  for (const light of [false, true]) {
    const pos = [],
      tints = [];
    for (let i = 0; i < indices.length; i++) {
      const m = materials[Math.floor(i / 3)];
      if (m >= 4 !== light) continue;
      const j = indices[i] * 3;
      pos.push(vertices[j], vertices[j + 1], vertices[j + 2]);
      palette[m].toArray(tints, tints.length);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(tints, 3));
    geo.computeVertexNormals();
    const Mat = light ? T.MeshBasicMaterial : T.MeshLambertMaterial;
    const mesh = new T.Mesh(geo, new Mat({ vertexColors: true, side: T.DoubleSide }));
    mesh.castShadow = mesh.receiveShadow = !light;
    group.add(mesh);
  }
  return group;
}

// A right-hand bend has positive lateral acceleration and clockwise bank.
// The hull leads the camera, so the wings remain legible even in pursuit.
export function flightAttitude(game, t, path, ahead, age) {
  const prior = route(t - 0.7);
  const bend = (ahead.x + prior.x - 2 * path.x) * 0.32;
  const bank = Math.tanh(game.roll * 1.42 + bend);
  const motion = game.motion;
  const burst = smooth(age, 0, 0.17) * (1 - smooth(age, 0.21, 1.65));
  return {
    roll: -motion * (game.cockpit ? 0.59 : 0.43) * bank,
    wings: -0.94 * Math.tanh(game.bank * 1.65 + bend),
    yaw: -motion * game.roll * 0.105,
    pitch: motion * game.lift * 0.27,
    widen: motion * (8 * game.thrust + 11 * burst),
  };
}

export function flightWorld(surface, chart, color, data, settings) {
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
  const lite = document.getElementById('quality')?.value === 'lite' || localStorage.riftGraphics === 'lite';
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: !lite, powerPreference: 'high-performance' });
  if (!gl) return null;
  const renderer = new T.WebGLRenderer({ canvas, context: gl, alpha: false, antialias: !lite });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(57, 1, 0.18, 330);
  scene.fog = new T.FogExp2(0x754368, 0.011);
  const district = city(scene, route, lite);
  const sun = new T.DirectionalLight(0xffdfd2, 2.1);
  scene.add(new T.HemisphereLight(0xbde2ff, 0xac85cc, 1.9), sun, sun.target);
  renderer.shadowMap.enabled = !lite;
  sun.castShadow = !lite;
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 65 });
  sun.shadow.bias = -0.0006;
  const pulse = new T.PointLight(0x78edff, 0, 10);
  scene.add(pulse);
  const hero = ship(color);
  hero.traverse(m => {
    if (m.isMesh && !m.material.transparent) m.castShadow = true;
  });
  scene.add(hero);

  const models = Object.fromEntries(
    ['Dashboard', 'Yoke', 'Viaduct', 'Lock', 'Iris', 'Pylon'].map(k => [k, structure(data[k])])
  );
  const waves = chart.effects.filter(e => e.kind === 'wave').map(e => e.time);
  const box = new T.BoxGeometry();
  const materials = new Map();
  function bar(root, x, y, z, w, h, d, c) {
    if (!materials.has(c)) materials.set(c, new T.MeshBasicMaterial({ color: c }));
    const m = new T.Mesh(box, materials.get(c));
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    root.add(m);
    return m;
  }
  const cockpit = instruments(models);
  const structures = architecture(scene, chart, lite);
  const rails = settings.guide ? guidance(scene, chart, samplePath) : null;
  scene.add(camera);
  const arc = new T.TorusGeometry(1, 0.037, 5, 12, Math.PI * 0.32);
  const circle = new T.TorusGeometry(1, 0.062, 6, 40);
  const trim = new T.MeshPhongMaterial({ color: 0x38456f, specular: 0x949fc1, shininess: 25 });
  const enemy = drone();
  const segments = chart.gates.map(e => {
    const g = new T.Group();
    g.position.copy(point(e.time, e.x, e.y));
    scene.add(g);
    const r = scale * e.r,
      side = e.x < 0 ? -1 : 1;
    const edge = new T.MeshBasicMaterial({ color: 0x6fffff, transparent: true, depthWrite: false });
    const ticks = new T.Group();
    g.add(ticks);
    for (let i = 0; i < 4; i++) {
      const part = new T.Mesh(arc, edge);
      part.rotation.z = i * Math.PI * 0.5 - 0.16 * Math.PI;
      ticks.add(part);
    }
    const parts = [];
    const mount = (name, x = 0, y = 0, z = 0) => {
      const m = models[name].clone();
      parts.push(m);
      m.position.set(x, y, z);
      g.add(m);
      return m;
    };
    const portal = e.kind === 'portal';
    let update = () => {};
    if (e.kind === 'ring' || portal) {
      const rim = new T.Mesh(circle, trim);
      rim.position.z = -0.13;
      g.add(rim);
      const iris = portal ? mount('Iris') : null;
      update = dt => {
        const gap = 1 + 0.64 * smooth(dt, 0, 1.8);
        ticks.rotation.z = dt * 0.64;
        rim.scale.setScalar((r + 0.15) * gap);
        ticks.scale.setScalar(r * gap);
        if (iris) iris.rotation.z = dt * 0.58;
      };
    }
    if (e.kind === 'door' || portal) {
      for (const s of [-1, 1]) {
        const lock = mount('Lock');
        lock.scale.set(s, 1, 0.6);
      }
      const animate = update;
      update = dt => {
        animate(dt);
        const gap = r + 0.55 + (portal ? 3 : 1.2) * (1 - smooth(dt, 0, 1.18));
        parts.at(-2).position.x = -gap;
        parts.at(-1).position.x = gap;
      };
    } else if (e.kind === 'pillar') {
      const pylon = mount('Pylon', -side * (r + 2.25));
      bar(pylon, 0, -33, 0, 2.38, 51, 2.25, 0x231e3e);
      bar(pylon, side * 1.14, -33, 1.13, 0.052, 51, 0.1, 0xff8163);
    } else if (e.kind === 'bridge') {
      const m = mount('Viaduct', 0, r + 0.76);
      m.scale.z = 0.48;
      for (const s of [-1, 1]) bar(m, s * 8, -32, 0, 1.35, 50, 3, 0x211c38);
    } else if (e.kind === 'barrier') {
      const beam = new T.Group();
      g.add(beam);
      for (const s of [-1, 1]) {
        bar(beam, s * (r + 4.4), 0, 0, 7.6, 0.12, 0.08, 0xff427a);
        bar(beam, s * (r + 4.4), 0, 0.05, 7.6, 0.036, 0.03, 0xffead3);
      }
      update = dt => (beam.rotation.z = side * 1.52 * smooth(dt, 0, 1.42));
    } else if (e.kind === 'drone') {
      const wing = new T.Group();
      g.add(wing);
      for (const s of [-1, 1]) {
        const m = enemy.clone();
        m.position.set(s * (r + 1.46), 0.32, 0);
        wing.add(m);
      }
      update = (dt, hit) => {
        const collapse = hit ? smooth(-dt, 0, 0.24) : 0;
        wing.position.y = smooth(dt, 0.4, 2.1) * 2.1 + smooth(-dt, 0, 0.32) * 1.6;
        wing.rotation.z = 0.55 * Math.sin(dt * 2.7);
        wing.scale.setScalar(1 - collapse);
        wing.position.z = -4;
      };
    }
    return { e, g, ticks, edge, update };
  });
  const laser = bar(scene, 0, 0, 0, 0.08, 0.08, 1, 0xfff9ad);
  const afterburn = wake(scene, camera, lite);
  surface.before(canvas);
  let width,
    height,
    pressure = 0,
    quality = 1,
    previous;
  function adapt(t) {
    if (previous != null && t > previous && t - previous < 1) {
      pressure = Math.max(0, pressure + (t - previous > 0.052 ? 2 : -1));
      if (pressure >= 14 && quality > 0.62) {
        pressure = 0;
        quality *= 0.76;
        width = 0;
        renderer.shadowMap.enabled = false;
      }
    }
    previous = t;
  }
  function draw(game, t, w, h) {
    adapt(t);
    if (width !== w || height !== h) {
      width = w;
      height = h;
      const k = quality * Math.min(devicePixelRatio, lite ? 1 : 1.6, (lite ? 940 : 1560) / Math.max(w, h));
      renderer.setSize(Math.round(w * k), Math.round(h * k), false);
      camera.aspect = w / h;
    }
    const path = route(t),
      ahead = route(t + 0.7);
    const origin = point(t, game.vx, game.vy);
    const level = id => (chart.mix[id]?.[Math.floor(t * 20)] || 0) * 0.01;
    const beat = Math.exp(-9 * (t - (chart.beats.findLast(b => b <= t) ?? -10)));
    const sample = chart.effects.findLast(e => e.time <= t);
    const trigger = sample ? sample.intensity * Math.exp(-(t - sample.time) * (sample.kind === 'boost' ? 1.5 : 6)) : 0;
    const age = t - (waves.findLast(at => at <= t) ?? -10);
    const drop = 1 - smooth(age, 0.12, 1.8);
    const charge = Math.min(1, game.thrust + 0.14 + drop * 0.85 + trigger * 0.36);
    district(t, beat * 0.38 + trigger * 0.7 + level('drums') * 0.55, -path.z, waves);
    structures(t);
    rails?.(t);
    enemy.userData.animate(t, beat, charge);
    hero.visible = !game.cockpit;
    hero.position.copy(origin);
    hero.scale.setScalar(0.62);
    const flight = flightAttitude(game, t, path, ahead, age);
    hero.rotation.set(game.pitch + 0.075, -game.bank * 0.27, flight.wings, 'YXZ');
    hero.userData.animate(t, beat, charge);
    const hit = game.effects.findLast(q => q.t <= t);
    const dt = t - (hit?.t ?? -10);
    const glow = Math.exp(-dt * 7) * (hit?.gate.intensity ?? 1);
    pulse.position.copy(origin);
    pulse.position.y += 1;
    pulse.color.setHex(hit?.perfect ? 0xffdb7a : hit?.pass ? 0x78edff : 0xff2244);
    pulse.intensity = 55 * glow + drop * 40;
    const turn = Math.atan2(ahead.x - path.x, 9.8);
    path.pitch = Math.atan2(ahead.y - path.y, 9.8);
    path.roll = flight.roll;
    const chase = !game.cockpit;
    const body = chase ? point(t - 0.32, game.vx, game.vy) : origin;
    camera.position.copy(body);
    camera.position.y += chase ? 1.12 : 0;
    if (!hit?.pass) camera.position.y += game.motion * glow * 0.095 * Math.sin(dt * 65);
    camera.rotation.set(
      path.pitch * 0.84 - (chase ? 0.09 : 0.055) + flight.pitch,
      -turn * 0.83 + flight.yaw,
      path.roll,
      'YXZ'
    );
    camera.fov = (w < h ? 82 : 59) + flight.widen;
    camera.updateProjectionMatrix();
    sun.position.copy(origin).add(new T.Vector3(10, 21, 7));
    sun.target.position.copy(origin);
    laser.visible = false;
    for (const { e, g, ticks, edge, update } of segments) {
      const left = e.time - t;
      g.visible = left < chart.lookahead + 0.42 && left > -0.85;
      if (!g.visible) continue;
      const done = game.effects.findLast(q => q.gate === e && q.t <= t);
      edge.color.setHex(done ? (done.pass ? 0xffe6aa : 0xff345a) : left < 0.76 ? 0xffe89e : 0x69fffa);
      // Dissolve the painted guidance after crossing. Solid frames stay in
      // the scene until the pursuit camera also clears them.
      edge.opacity = smooth(left, -0.18, 0.02);
      ticks.scale.setScalar(e.r * scale);
      update(left, done?.pass);
    }
    if (hit && dt < 0.44) {
      const a = point(t + 0.34, hit.gate.x, hit.gate.y);
      if (hit.gate.kind === 'drone') a.x += 1.46 + hit.gate.r * scale;
      const muzzle = origin.clone();
      muzzle.y -= 0.53;
      muzzle.x += 0.7;
      laser.visible = dt < 0.11 && (hit.perfect || (hit.pass && hit.gate.kind === 'drone'));
      laser.position.lerpVectors(muzzle, a, 0.5);
      laser.scale.z = muzzle.distanceTo(a);
      laser.lookAt(a);
      afterburn.animate(t, age, drop, charge, game.motion, w / h, hit, dt, a);
    } else afterburn.animate(t, age, drop, charge, game.motion, w / h);
    renderer.render(scene, camera);
    cockpit.draw(renderer, game, t, w / h, path, pulse);
  }
  return {
    draw,
    dispose() {
      const assets = new Set();
      scene.traverse(m => {
        if (m.geometry) assets.add(m.geometry);
        if (m.material) assets.add(m.material);
        if (m.isInstancedMesh) assets.add(m);
      });
      assets.forEach(m => m.dispose());
      afterburn.dispose();
      cockpit.dispose();
      sun.shadow.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
