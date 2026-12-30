import * as T from './three.js';
import { ramp } from './aviation.js';
import { drone } from './pilot-fleet.js';

// Boss 1, master seconds. Continuous depth is shared with the waterfront
// sector index. Only lens and engine light change with the power control.
export function deckRoute(notes) {
  const dual = notes.some(n => n.control === 'lift');
  const phrases = notes.filter(n => n.kind === 'flow');
  return t => {
    const lift = (a, b) => ramp(t, a, b);
    // Launch, first drop, dive through the towers, quiet lake, second drop.
    let y =
      1 +
      6 * lift(0, 7.7322) +
      22 * lift(11.4126, 22.49) -
      24 * lift(28, 37.2304) +
      15 * lift(40.92, 50.15) -
      11 * lift(53.842, 59.382) +
      26 * lift(66.766, 81.5253) -
      31 * lift(88.92, 101.8659) +
      29 * lift(111.072, 122.15) -
      23 * lift(125.838, 133.224) +
      32 * lift(136.916, 144.7184);
    let x = 4.1 * Math.sin(0.51 * t) + 1.4 * Math.sin(0.87 * t);
    if (dual) {
      // Lift over the first bridge, dive through the mouth of the tunnel,
      // then bank with the brass and climb through the bass release.
      y = 1 + 9 * lift(3.9, 8.2) - 6 * lift(9.52, 13.22) + 23 * lift(15.7, 22.49) + 7 * lift(24.73, 30);
      x = 2 * Math.sin(0.63 * t) - 7 * lift(7.7, 11.38) + 11 * lift(16.91, 20.6) - 4 * lift(24.73, 30);
    }
    for (const n of phrases) {
      if (t < n.time - 1.6 || t > n.end + 1.6) continue;
      const weight = lift(n.time - 1.6, n.time) - lift(n.end, n.end + 1.6);
      const path = n.path;
      const i = path.findIndex(p => p.time >= t);
      const b = path[i < 0 ? path.length - 1 : i],
        a = i <= 0 ? b : path[i - 1];
      const f = a === b ? 0 : (t - a.time) / (b.time - a.time);
      x += weight * 2.35 * (a.x + (b.x - a.x) * f);
      y -= weight * 1.7 * (a.y + (b.y - a.y) * f);
    }
    return { x, y, z: -14 * t, pitch: 0 };
  };
}

export const TUNNELS = [
  [11.4126, 22.49, 0x52efff],
  [57.536, 66.766, 0xff8844],
  [111.072, 122.15, 0xfc63c1],
];

export const fleetCapacity = 16;

function architecture(scene, models, point, chart, lite) {
  // Octagonal tunnel liners and ribs, built in static instanced batches.
  for (const [a, b, color] of TUNNELS) {
    if (a > chart.end) continue;
    const plates = [],
      lanterns = [];
    const count = Math.ceil((b - a) * 4);
    for (let i = 0; i < count; i++) {
      const p = point(a + ((b - a) * (i + 0.5)) / count);
      const span = ((b - a) * 14) / count;
      for (let j = 0; j < 8; j++) {
        const angle = (j * Math.PI) / 4;
        const place = (set, r, w, d, tint, height) => {
          const m = new T.Matrix4().makeRotationZ(angle).scale(new T.Vector3(height, w, d));
          m.setPosition(p.x + r * Math.cos(angle), p.y + r * Math.sin(angle), p.z);
          set.push([m, new T.Color(tint)]);
        };
        place(plates, 7.9, 6.8, span + 2, i % 2 ? 0x232645 : 0x1a1933, 1.8);
        place(plates, 6.75, 5.67, 0.61, 0x404963, 0.65);
        place(lanterns, 6.38, i % 4 === 0 ? 4.8 : 1.75, 0.11, i % 4 ? color : 0xffffff, 0.1);
        if (!lite && j % 2) place(lanterns, 6.53, 0.1, span, color, 0.1);
      }
    }
    for (const set of [plates, lanterns]) {
      const mesh = new T.InstancedMesh(
        new T.BoxGeometry(),
        set === plates ? new T.MeshLambertMaterial() : new T.MeshBasicMaterial(),
        set.length
      );
      set.forEach(([m, c], i) => {
        mesh.setMatrixAt(i, m);
        mesh.setColorAt(i, c);
      });
      // Let the tunnel depth reject obscured windows before shading the city.
      mesh.renderOrder = -1;
      scene.add(mesh);
    }
  }
  const moving = [];
  function mount(type, t, x = 0, y = 0) {
    const m = models[type].clone();
    m.position.copy(point(t));
    m.position.x += x;
    m.position.y += y;
    scene.add(m);
    moving.push({ m, t });
    return m;
  }
  for (const t of [4.0635, 7.7322, 35.3946, 42.766, 50.15, 55.688, 72.304, 103.6771, 109.2267, 131.376, 136.916]) {
    if (t < chart.end) mount('Viaduct', t, 0, 5.25);
  }
  for (const t of [22.49, 66.766, 122.15, 140.614, 142.5125]) {
    if (t > chart.end) continue;
    const arch = mount('Iris', t);
    arch.scale.setScalar(1.16);
    moving.at(-1).spin = true;
    for (const side of [-1, 1]) {
      const wall = mount('Lock', t);
      wall.scale.x = side;
      moving.at(-1).side = side;
    }
  }
  // Following the same melodic centreline as the moving camera, outside
  // the reachable flight envelope. Rails are never judgement targets.
  for (const n of chart.deck.notes.filter(n => n.kind === 'flow')) {
    for (const side of [-1, 1]) {
      const steps = Math.max(6, Math.ceil((n.end - n.time) * 7));
      const points = Array.from({ length: steps + 1 }, (_, i) =>
        point(n.time + ((n.end - n.time) * i) / steps, side * 0.73, 0.43)
      );
      const geometry = new T.TubeGeometry(new T.CatmullRomCurve3(points), steps, 0.052, 5, false);
      scene.add(new T.Mesh(geometry, new T.MeshBasicMaterial({ color: 0xe798ff })));
    }
  }
  // Faceted basalt banks surround the tidal sluice, leaving the skyline
  // visible through the gaps between spires.
  const shard = new T.DodecahedronGeometry(1, lite ? 0 : 1);
  const pos = shard.getAttribute('position'),
    veins = [];
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i),
      v = pos.getY(i),
      w = pos.getZ(i);
    const band = Math.sin(16 * (v + w * 0.185) + u * 3);
    const light = 0.76 + 0.4 * v + 0.22 * band;
    veins.push(light, light * (1 + 0.46 * v), light + 0.34 * Math.max(0, band));
    pos.setXYZ(i, u + 0.15 * v, v + band * 0.05, w - 0.18 * v);
  }
  shard.setAttribute('color', new T.Float32BufferAttribute(veins, 3));
  shard.computeVertexNormals();
  const stone = new T.InstancedMesh(
    shard,
    new T.MeshPhongMaterial({ flatShading: true, shininess: 8, vertexColors: true }),
    76
  );
  for (let i = 0; i < 76; i++) {
    const p = point(91 + i * 0.24),
      height = 6 + 14 * Math.sin(i * 3.47) ** 2;
    const m = new T.Matrix4().makeRotationY(i).scale(new T.Vector3(5, height, 7));
    m.setPosition(p.x + (i % 2 ? 1 : -1) * 12, -2, p.z);
    stone.setMatrixAt(i, m);
    stone.setColorAt(i, new T.Color(i % 3 ? 0x392745 : 0x3e4766));
  }
  scene.add(stone);
  return t => {
    stone.visible = t > 81 && t < 111;
    for (const { m, t: at, spin, side } of moving) {
      const dt = at - t;
      m.visible = dt < 10 && dt > -0.85;
      if (!m.visible) continue;
      if (spin) m.rotation.z = dt * 0.47;
      if (side) m.position.x = point(at).x + side * (0.13 + 7.5 * (1 - ramp(dt, 0.02, 1.35)));
    }
  };
}

// Reuse one small pool for the entire arrangement. A drone banks out of
// the lane after a miss. On a hit it collapses into an expanding spark.
function weapons(scene, camera, bar, notes) {
  const targets = notes.filter(n => n.kind === 'tap' || n.kind === 'cut');
  let first = 0,
    length = 0;
  targets.forEach((n, i) => {
    while (n.time - targets[first].time > 2.781) first++;
    length = Math.max(length, i - first + 1);
  });
  const pool = Array.from({ length: Math.min(length, fleetCapacity) }, () => {
    const root = new T.Group();
    scene.add(root);
    const enemy = drone();
    root.add(enemy);
    const blade = bar(root, 0, 0, 0.1, 3.8, 0.075, 0.09, 0xff2647);
    const glint = bar(root, 0, 0, 0.2, 3.8, 0.022, 0.09, 0xffffad);
    const trace = bar(root, 0, 0, 0.31, 1, 0.09, 0.07, 0xff3663);
    const pulse = bar(root, 0, 0, 0, 0.055, 0.055, 1, 0x68f6ff);
    pulse.material = pulse.material.clone();
    const burst = new T.Mesh(
      new T.IcosahedronGeometry(0.5, 1),
      new T.MeshBasicMaterial({ wireframe: true, transparent: true })
    );
    root.add(burst);
    return { root, enemy, blade, glint, trace, pulse, burst };
  });
  const start = new T.Vector3(),
    v = new T.Vector3();
  return (t, synth, aspect) => {
    let i = 0;
    for (const n of targets) {
      const dt = n.time - t;
      if (dt > 1.92 || i >= pool.length) break;
      if (dt < -0.86) continue;
      const { root, enemy, blade, glint, trace, pulse, burst } = pool[i++];
      const cut = n.kind === 'cut',
        age = t - (n.hitAt ?? Infinity),
        hit = age >= 0;
      const z = 7.6 + Math.max(0, dt) * 13;
      const distance = z * Math.tan((camera.fov * Math.PI) / 360);
      const entry = ramp(dt, 0, 1.92),
        exit = hit ? 0 : ramp(-dt, 0.16, 0.85);
      root.visible = true;
      root.position
        .set(
          n.side * distance * Math.min(1.7, aspect) * (0.2 + 0.95 * entry + 1.4 * exit),
          distance * (0.13 + 0.095 * Math.cos(n.time * 5) + 0.28 * entry + exit),
          -z
        )
        .applyQuaternion(camera.quaternion)
        .add(camera.position);
      root.quaternion.copy(camera.quaternion);
      enemy.rotation.z = 0.42 * n.side * (entry - exit);
      enemy.scale.setScalar((hit ? 1 - ramp(age, 0, 0.18) : 1) * 0.84);
      enemy.userData.animate(t, synth, 1 - entry);
      const half = Math.min(3.2, distance * aspect * 0.52);
      blade.visible = glint.visible = cut && age < 0.13;
      if (blade.visible) {
        blade.rotation.z = glint.rotation.z = Math.PI / 2 - n.direction;
        blade.scale.x = glint.scale.x = half * 1.65 * (hit ? 1 - ramp(age, 0, 0.13) : 1 - entry);
        blade.scale.y = 0.035 + 0.11 * (1 - ramp(dt, 0, 0.3));
      }
      trace.visible = cut && hit && age < 0.36;
      if (trace.visible) {
        const p = 2 * ramp(age, 0, 0.26) - 1;
        trace.rotation.z = -n.direction;
        trace.scale.set(half * 2.9, 0.26 * (1 - ramp(age, 0.1, 0.36)), 0.18);
        trace.position.set(p * half * Math.cos(n.direction), -p * half * Math.sin(n.direction), 0.37);
      }
      pulse.visible = hit && age < (cut ? 0.26 : 0.145);
      if (pulse.visible) {
        pulse.material.color.setHex(cut ? 0xff4162 : 0x74f4ff);
        start.set(n.side * 1.36, -0.94, z - 1);
        v.set(0, 0, 0.1);
        if (cut) v.copy(trace.position);
        pulse.position.lerpVectors(start, v, 0.5);
        pulse.scale.set(cut ? 0.13 : 0.075, cut ? 0.13 : 0.075, start.distanceTo(v));
        pulse.quaternion.setFromUnitVectors(forward, v.sub(start).normalize());
      }
      burst.visible = hit && age < 0.42;
      if (burst.visible) {
        burst.scale.setScalar(0.6 + age * (cut ? 9 : 6));
        burst.rotation.set(age * 4, age * 3, 0);
        burst.material.color.setHex(n.result === 'perfect' ? 0xffdf8f : cut ? 0xff5066 : 0x66edff);
        burst.material.opacity = 0.95 * (1 - ramp(age, 0.07, 0.42));
      }
    }
    for (; i < pool.length; i++) pool[i].root.visible = false;
  };
}
const forward = new T.Vector3(0, 0, 1);

export function deckFlight(scene, camera, models, bar, route, point, chart, lite) {
  scene.add(camera);
  const canopy = new T.Group();
  camera.add(canopy);
  const fins = [];
  for (const s of [-1, 1]) {
    const pane = models.Canopy.clone();
    pane.scale.x = s;
    canopy.add(pane);
    const fin = models.Fin.clone();
    fin.position.set(s * 0.49, -0.56, -0.26);
    fin.scale.set(0.55 * s, 0.55, 0.55);
    canopy.add(fin);
    fins.push(fin);
  }
  canopy.traverse(m => {
    if (!m.isMesh) return;
    m.material = m.material.clone();
    m.material.depthTest = m.material.depthWrite = false;
    m.renderOrder = 101;
    m.frustumCulled = false;
  });
  const updateStructures = architecture(scene, models, point, chart, lite);
  const updateWeapons = weapons(scene, camera, bar, chart.deck.notes);
  const wave = new T.Mesh(
    new T.TorusGeometry(1, 0.024, 6, 64),
    new T.MeshBasicMaterial({ color: 0xffe6a2, transparent: true })
  );
  scene.add(wave);
  const warp = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.6, color: 0xffcf73 }),
    lite ? 18 : 42
  );
  warp.frustumCulled = false;
  camera.add(warp);
  const matrix = new T.Matrix4();
  return (game, t, origin, aspect) => {
    const d = game.deck;
    const age = t - (d.resonance.findLast(at => at <= t) ?? -10);
    const drop = age < 1.6 ? 1 - ramp(age, 0.08, 1.6) : 0;
    const release = d.notes.findLast(n => n.hitAt != null && n.hitAt <= t && (n.kind === 'hold' || n.kind === 'flow'));
    const trail = release ? 1 - ramp(t - release.hitAt, 0, release.result === 'perfect' ? 0.82 : 0.48) : 0;
    const bass = sample(chart.mix.bass, t),
      synth = sample(chart.mix.synth, t);
    const motion = game.motion;
    const fixed = route(t),
      ahead = route(t + 0.75);
    const turn = Math.atan2(ahead.x - fixed.x, 10.5),
      climb = Math.atan2(ahead.y - fixed.y, 10.5);
    d.roll = motion * (-turn * 0.28 - game.bank * 0.55);
    d.route = fixed;
    d.speed =
      Math.hypot(ahead.x - fixed.x, ahead.y - fixed.y, 10.5) * 4.8 * (d.dual ? 1 + 0.64 * d.power + 0.33 * trail : 1);
    camera.position.copy(origin);
    camera.rotation.set(
      climb * 0.74 - 0.075 - game.pitch * motion * (d.dual ? 0.58 : 0.22),
      -turn * 0.71 - (d.dual ? game.bank * motion * 0.1 : 0),
      d.roll,
      'YXZ'
    );
    const fov = (aspect < 1 ? 74 : 57) + motion * (d.power * 10 + drop * 6);
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    const height = Math.tan((fov * Math.PI) / 360) * 2.5;
    canopy.position.set(0, 0, -2.5);
    canopy.scale.set(height * aspect, height, 1);
    for (const [i, m] of fins.entries())
      m.rotation.z =
        (i ? 1 : -1) * (0.08 * bass + 0.09 * synth + drop * 0.5 + (d.dual ? d.power * 0.44 : 0)) - game.bank * 0.2;
    updateStructures(t);
    updateWeapons(t, synth, aspect);
    wave.visible = age < 1.25;
    if (wave.visible) {
      wave.position.copy(point(t + 0.89 + age * 2));
      wave.scale.setScalar(0.7 + age * 45);
      wave.material.opacity = drop;
    }
    const power = Math.max(drop, d.power, trail * 0.86);
    warp.material.color.setHex(drop > 0 || release?.kind !== 'flow' || d.power > trail ? 0xffcf73 : 0xbf96ff);
    warp.visible = power > 0.04 && motion > 0;
    if (warp.visible) {
      warp.material.opacity = power * 0.78;
      for (let i = 0; i < warp.count; i++) {
        const a = i * 2.39996;
        const z = 3 + ((i * 3.13 - ((t * 25) % 11) + 11) % 11);
        matrix.makeScale(0.017, 0.017, 1.4 * power).setPosition(Math.cos(a) * 4.1 * aspect, Math.sin(a) * 4.1, -z);
        warp.setMatrixAt(i, matrix);
      }
      warp.instanceMatrix.needsUpdate = true;
    }
  };
}
function sample(values, t) {
  const f = Math.max(0, Math.min(values.length - 1, t * 20));
  return 0.01 * T.MathUtils.lerp(values[Math.floor(f)], values[Math.ceil(f)], f % 1);
}
