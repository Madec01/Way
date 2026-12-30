import { deckFlight, deckRoute } from './deck-world.js';
import { instruments } from './cockpit.js';
import { immersion } from './immersion.js';
import { flightLine } from './aviation.js';
import * as T from './three.js';
import { city } from './pilot-city.js';
import { ship, drone } from './pilot-fleet.js';
import { pilotTarget } from './pilot-chart.js';

const smooth = T.MathUtils.smoothstep;
const X = 6,
  Y = -3.3;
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

// A series of thick, banked tunnel sections, built once in world coordinates.
// The open ends have structural depth. Only sections behind the camera are culled.
function infrastructure(scene, chart, point) {
  const blocks = [],
    lamps = [];
  const place = (p, w, h, d, color, angle = 0, light = false) => {
    (light ? lamps : blocks).push([
      new T.Matrix4()
        .makeRotationZ(angle)
        .scale(new T.Vector3(w, h, d))
        .setPosition(p),
      new T.Color(color),
    ]);
  };
  for (let i = -16; i <= 112; i++) {
    const t = i * 0.2,
      p = point(t);
    const tunnel = t >= 8.6 && t < 22.49;
    place(p.clone().add(new T.Vector3(0, -5, 0)), 19, 0.75, 3.55, i % 2 ? 0x222646 : 0x1b203a);
    for (const sign of [-1, 1]) {
      const offset = (x, y) => p.clone().add(new T.Vector3(x * sign, y, 0));
      place(offset(6.7, -4.59), 0.12, 0.08, 3.4, 0x60edff, 0, true);
      if (!tunnel) continue;
      place(offset(8.65, 0), 1.2, 12, 3.9, 0x171730);
      place(offset(7.85, 0), 0.55, 11, 0.52, 0x485079);
      place(offset(7.45, 0), 0.09, 4, 0.12, i % 3 ? 0x79ecff : 0xff5476, 0, true);
      for (const s of [-1, 1]) {
        place(offset(7.5, s * 4.3), 2.6, 0.65, 3.8, 0x303454, -sign * s * 0.8);
        place(offset(6.7, s * 3.94), 1.9, 0.13, 0.2, i % 5 ? 0x58eeff : 0xffae6b, -sign * s * 0.8, true);
      }
    }
    if (tunnel) {
      place(p.clone().add(new T.Vector3(0, 5.55, 0)), 18, 1, 3.8, 0x252443);
      place(p.clone().add(new T.Vector3(0, 4.7, 0)), 13, 0.26, 0.45, 0x42496c);
      place(p.clone().add(new T.Vector3(0, 4.54, 0)), 5, 0.07, 0.45, i % 4 ? 0x9eaaff : 0xff8654, 0, true);
    }
  }
  // Banked optical guides on open rooftops and inside the tower.
  for (const e of chart.events.filter(e => e.action === 'flow')) {
    for (const sign of [-1, 1]) {
      const pts = [];
      for (let t = e.time; t < e.end + 0.04; t += 0.04) {
        const at = Math.min(t, e.end),
          q = pilotTarget(e, at);
        pts.push(point(at, q.x + sign * e.r, q.y));
      }
      const tube = new T.TubeGeometry(new T.CatmullRomCurve3(pts), pts.length, 0.061, 5, false);
      scene.add(new T.Mesh(tube, new T.MeshBasicMaterial({ color: 0x65fff1 })));
      pts.forEach((p, i) => {
        if (i % 6 === 0) place(p, 0.14, 0.33, 0.15, 0xffffff, 0, true);
      });
    }
  }
  for (const set of [blocks, lamps]) {
    const lit = set === lamps;
    const mesh = new T.InstancedMesh(
      new T.BoxGeometry(),
      lit ? new T.MeshBasicMaterial() : new T.MeshLambertMaterial(),
      set.length
    );
    set.forEach(([m, c], i) => {
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, c);
    });
    mesh.receiveShadow = !lit;
    scene.add(mesh);
  }
}

export function flightWorld(surface, chart, color, data, settings) {
  const route = chart.deck ? deckRoute(chart.deck.notes) : t => flightLine(t, settings.motion);
  const point = (t, x = 0, y = 0) => {
    const p = route(t);
    return new T.Vector3(p.x + x * X, p.y + y * Y * Math.cos(p.pitch), p.z + y * Y * Math.sin(p.pitch));
  };
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
  const lite = document.getElementById('quality')?.value === 'lite' || localStorage.riftGraphics === 'lite';
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: !lite, powerPreference: 'high-performance' });
  if (!gl) return null;
  const renderer = new T.WebGLRenderer({ canvas, context: gl, alpha: false, antialias: !lite });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(57, 1, 0.18, 330);
  scene.fog = new T.FogExp2(0x754368, 0.011);
  const district = city(scene, route, lite, !!chart.deck);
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
  if (!chart.deck) infrastructure(scene, chart, point);
  const models = Object.fromEntries(Object.entries(data).map(([k, v]) => [k, structure(v)]));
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
  const updateFlight = (chart.deck ? deckFlight : immersion)(scene, camera, models, bar, route, point, chart, lite);
  const segments = (chart.deck ? [] : chart.events).map(e => {
    const g = new T.Group(),
      center = point(e.time, e.x, e.y),
      side = e.x < 0 ? -1 : 1;
    g.position.copy(center);
    scene.add(g);
    const rx = e.r * X,
      ry = -e.r * Y;
    let update = () => {};
    if (e.action === 'bridge') {
      const m = models.Viaduct.clone();
      if (e.time > 22.49) {
        for (const sign of [-1, 1]) bar(m, 8 * sign, -19, 0, 1.6, 24, 3.4, 0x192138);
      }
      m.position.y = ry;
      g.add(m);
      update = dt => {
        m.position.y = ry + smooth(-dt, 0, 0.62) * 3;
      };
    } else if (e.action === 'pylon' || e.action === 'fence') {
      const m = models.Pylon.clone();
      g.add(m);
      if (e.time > 22.49) {
        bar(m, 0, -18, 0, 2.38, 24, 2.18, 0x211c38);
        bar(m, side * 1.1, -18, 1.12, 0.06, 24, 0.08, 0xff5564);
      }
      const fence = e.action === 'fence';
      if (fence) {
        for (let i = -6; i <= 6; i++) {
          bar(m, -side * 6, i * 0.72, 0, 12, 0.075, 0.15, 0xff365d);
          bar(m, -side * 6, i * 0.72, 0.09, 12, 0.02, 0.1, 0xffd0a6);
        }
      }
      update = dt => {
        m.position.x = -side * (rx + 1.56 + 5 * smooth(-dt, 0, 0.67) + (fence ? 2 * smooth(dt, 0, 1.5) : 0));
      };
    } else if (e.action === 'lock' || e.action === 'portal') {
      const portal = e.action === 'portal';
      for (const s of [-1, 1]) {
        const m = models.Lock.clone();
        m.scale.x = s;
        g.add(m);
        if (portal) {
          bar(m, 4, 0, -1.7, 6, 25, 2.8, 0x231632);
          for (let i = 0; i < 4; i++) bar(m, 1 + i * 0.7, 0, 1.5, 0.1, 24, 0.16, 0xdd70ff);
        }
      }
      if (e.time > 22.49) {
        for (const m of g.children) bar(m, 4, -18, 0, 6, 25, 1.7, 0x1e1a31);
      }
      if (portal)
        for (const s of [-1, 1]) {
          const beam = new T.Group();
          bar(beam, 0, 0, 0, 21, 3, 2, 0x191537);
          bar(beam, 0, -s * 1.49, 1, 20, 0.14, 0.23, 0xff94ff);
          g.add(beam);
        }
      update = dt => {
        const gap = 1 - smooth(dt, 0.12, 1.52),
          passed = smooth(-dt, 0, 0.69);
        g.children.forEach((m, i) => {
          const s = i % 2 ? 1 : -1;
          if (i < 2) m.position.x = s * (0.12 + gap * (rx + 0.42) + passed * 6);
          else m.position.y = s * (1.55 + gap * (ry + 0.32) + passed * 4);
        });
      };
    } else if (e.action === 'shot') {
      const enemy = drone(e.weapon === 'burst');
      g.add(enemy);
      const locks = [-1, 1].map(s => bar(g, s, 0, 0.7, 0.42, 0.065, 0.09, 0xb0fffd));
      const escorts = [];
      if (e.time < 26)
        for (const s of [-1, 1]) {
          const m = drone();
          m.scale.setScalar(0.52);
          m.position.set(s * 2.35, 0.76, -1.7);
          escorts.push(m);
          g.add(m);
        }
      update = (dt, t, game, beat) => {
        const shot = game.shots.get(e),
          age = t - Math.max(e.time, shot?.t ?? e.time);
        const hit = shot?.quality >= 0.36 && age >= (e.hold || 0);
        const recede = smooth(-dt, 0.16, 0.72);
        g.position.z = center.z - 6 - Math.max(0, -dt * 22);
        g.position.x = center.x + side * (4 * smooth(dt, 0.3, 2.25) + recede * 8);
        g.position.y = center.y + 1.4 * smooth(dt, 0.45, 1.8) + recede * 5;
        const aligned = game.precision(e, t) >= 0.36;
        locks.forEach((m, i) => {
          m.visible = dt < 1.12 && !hit;
          m.position.x = (i ? 1 : -1) * (1.28 + smooth(dt, 0.05, 1.1) * 1.6);
          m.scale.y = aligned ? 0.14 : 0.05;
          m.material.color.setHex(aligned ? 0x79fff0 : 0xff9d55);
        });
        enemy.rotation.z = 0.24 * Math.sin(t * 5) * smooth(dt, 0.05, 1);
        enemy.scale.setScalar(1.24 * (hit ? 1 - smooth(age, 0, 0.22) : 1));
        enemy.userData.animate(t, beat, 1 - smooth(dt, 0, 1.5));
        for (const m of escorts) {
          m.userData.animate(t, beat, 0);
          m.position.x = Math.sign(m.position.x) * (2.35 + smooth(-dt, 0, 0.48) * 6);
        }
      };
    }
    if (e.action === 'fence' || e.action === 'bridge') {
      const animate = update;
      const mount = models.Cannon.clone();
      const high = e.action === 'bridge';
      const x = high ? 0 : -side * (rx + 1.15),
        y = high ? ry + 1 : 0;
      mount.position.set(x, y, 1);
      mount.scale.setScalar(0.68);
      g.add(mount);
      const ray = bar(g, 0, 0, 1.27, high ? 17 : 0.09, high ? 0.09 : 12, 0.09, 0xff2649);
      const aim = bar(g, 0, 0, 1.29, high ? 17 : 0.026, high ? 0.026 : 12, 0.03, 0xffb390);
      update = (dt, ...args) => {
        animate(dt, ...args);
        const angle = high ? 0 : side * smooth(dt, 0, 1.35) * 1.44;
        for (const m of [ray, aim]) {
          m.position.x = high ? 0 : -side * rx;
          m.position.y = high ? ry : 0;
          m.rotation.z = angle;
        }
        aim.visible = dt > 0.22 && dt < 1.6;
        ray.visible = dt <= 0.22 && dt > -0.1;
        mount.position.z = 0.83 + smooth(dt, 0, 0.24) * 0.47;
      };
    }
    // A small beacon at the musical crossing, with no screen-space reticle.
    if (!['flow', 'shot'].includes(e.action)) {
      const beacon = new T.Mesh(new T.OctahedronGeometry(0.2), new T.MeshBasicMaterial({ color: 0xffdf78 }));
      g.add(beacon);
      const animate = update;
      update = (dt, ...args) => {
        animate(dt, ...args);
        beacon.visible = dt > 0;
        beacon.scale.setScalar(1 + smooth(dt, 0, 2));
        beacon.rotation.y = dt * 3;
      };
    }
    return { e, g, update };
  });
  const laser = bar(scene, 0, 0, 0, 0.08, 0.08, 1, 0xfff9ad);
  const flash = new T.Mesh(
    new T.IcosahedronGeometry(1, 1),
    new T.MeshBasicMaterial({ color: 0xffba57, transparent: true, wireframe: true })
  );
  scene.add(flash);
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
  function draw(game, t, w, h, energy) {
    adapt(t);
    if (width !== w || height !== h) {
      width = w;
      height = h;
      const k = quality * Math.min(devicePixelRatio, lite ? 1 : 1.6, (lite ? 940 : 1560) / Math.max(w, h));
      renderer.setSize(Math.round(w * k), Math.round(h * k), false);
      camera.aspect = w / h;
      camera.fov = w < h ? 74 : 57;
      camera.updateProjectionMatrix();
    }
    const path = route(t),
      origin = game.deck ? point(t, game.vx * .37, game.vy * .48) : point(t, game.vx, game.vy);
    const prior = game.chart.beats.findLast(b => b <= t) ?? -10;
    const beat = Math.exp(-8 * (t - prior));
    district(t, beat, -path.z, game.deck?.resonance);
    hero.visible = !game.cockpit;
    hero.position.copy(origin);
    hero.scale.setScalar(1.13 + energy.trance * 0.045);
    hero.rotation.set(path.pitch + game.pitch + 0.075, game.bank * 0.23, -game.bank * 1.35);
    hero.userData.animate(t, beat, energy.power);
    const impact = game.effects.at(-1);
    const age = impact ? t - impact.t : 1;
    const glow = age >= 0 ? Math.exp(-age * 6) : 0;
    pulse.position.copy(origin);
    pulse.position.y += 1;
    pulse.color.setHex(impact?.pass ? 0x78edff : 0xff2244);
    pulse.intensity = (impact?.portal ? 120 : 48) * glow;
    updateFlight(game, t, origin, w / h);
    sun.position.copy(origin).add(new T.Vector3(10, 21, 7));
    sun.target.position.copy(origin);
    laser.visible = flash.visible = false;
    for (const { e, g, update } of segments) {
      const dt = e.time - t;
      g.visible = dt < e.approach + 1.5 && dt > -0.92;
      if (!g.visible) continue;
      update(dt, t, game, beat);
      const shot = game.shots.get(e);
      if (!shot) continue;
      const age = t - shot.t;
      const beam = e.hold && (game.auto || game.weaponDown || shot.release > t);
      const burst = e.weapon === 'burst' && age < 0.34 && age % 0.115 < 0.07;
      if (e.weapon !== 'wave' && age >= 0 && (age < 0.105 || burst || (beam && age < e.hold))) {
        laser.visible = true;
        const muzzle = origin.clone();
        muzzle.y -= 0.53;
        muzzle.x += burst && age > 0.11 ? -0.81 : 0.81;
        laser.scale.x = laser.scale.y = beam ? 0.22 : 0.084;
        laser.position.lerpVectors(muzzle, g.position, 0.5);
        laser.scale.z = muzzle.distanceTo(g.position);
        laser.lookAt(g.position);
      }
      const a = t - Math.max(shot.t + (e.hold || 0), e.time);
      if (shot.quality >= 0.36 && a >= 0 && a < 0.4) {
        flash.visible = true;
        flash.position.copy(g.position);
        flash.scale.setScalar(0.44 + a * 5);
        flash.rotation.y = a * 4;
        flash.material.opacity = 1 - a / 0.4;
      }
    }
    renderer.render(scene, camera);
    cockpit.draw(renderer, game, t, w / h);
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
      cockpit.dispose();
      sun.shadow.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
