import { flightDistance } from './flight-physics.js';
import * as T from './three.js';

const ramp = T.MathUtils.smoothstep;
export const scale = 3;
import { route } from './flight-physics.js';
export { route };
export function point(t, x = 0, y = 0, table) {
  const p = route(t, table);
  return new T.Vector3(p.x + scale * x, p.y - scale * y, p.z);
}
export function tunnels(scenes) {
  return scenes.flatMap(({ time, kind }, i) =>
    kind === 'tunnel' ? [[time, scenes[i + 1].time, time < 30 ? 0x52efff : time < 100 ? 0xff8844 : 0xfc63c1]] : []
  );
}
export function architecture(scene, chart, lite) {
  // Octagonal tunnel liners and ribs, built in static instanced batches.
  for (const [a, b, color] of tunnels(chart.scenes)) {
    const plates = [],
      lanterns = [];
    const count = Math.ceil((b - a) * 4);
    for (let i = 0; i < count; i++) {
      const t = a + ((b - a) * i) / count,
        dt = (b - a) / count;
      const p = point(t + dt * 0.5, 0, 0, chart.distance);
      const span = flightDistance(chart.distance, t + dt) - flightDistance(chart.distance, t);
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
    const p = point(50 + i * 0.24, 0, 0, chart.distance),
      height = 14 + 23 * Math.sin(i * 3.47) ** 2;
    const m = new T.Matrix4().makeRotationY(i).scale(new T.Vector3(5, height, 7));
    m.setPosition(p.x + (i % 2 ? 1 : -1) * 13, -2, p.z);
    stone.setMatrixAt(i, m);
    stone.setColorAt(i, new T.Color(i % 3 ? 0x392745 : 0x3e4766));
  }
  scene.add(stone);
  return t => {
    stone.visible = t > 38 && t < 71;
  };
}

// A pair of tapering, in-world bank lights. No target is attached to
// the HUD. Fade before the near plane and at the anticipation horizon.
export function guidance(scene, chart, sample) {
  const count = 78,
    dt = chart.lookahead / count;
  const geometry = new T.BufferGeometry();
  const vertices = new T.BufferAttribute(new Float32Array((count + 1) * 4 * 3), 3);
  const colors = new T.BufferAttribute(new Float32Array((count + 1) * 4 * 4), 4);
  const indices = [];
  for (let i = 0; i < count; i++)
    for (let j of [0, 2]) {
      const k = i * 4 + j;
      indices.push(k, k + 1, k + 4, k + 1, k + 5, k + 4);
    }
  geometry.setIndex(indices);
  geometry.setAttribute('position', vertices);
  geometry.setAttribute('color', colors);
  const mat = new T.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  const mesh = new T.Mesh(geometry, mat);
  mesh.frustumCulled = false;
  scene.add(mesh);
  return t => {
    const next = chart.gates.find(g => g.time >= t);
    const glide = next?.move === 'glide';
    for (let i = 0; i <= count; i++) {
      const u = i * dt,
        at = t + u;
      const q = sample(chart.path, Math.max(0, Math.min(chart.duration, at)));
      const p = route(at, chart.distance),
        w = 0.026 + 0.028 * u;
      const fade =
        ramp(u, 0.08, 0.54) * (1 - ramp(i / count, 0.67, 1)) * (1 - ramp(at, chart.duration - 0.1, chart.duration));
      const pulse = 0.47 + 0.47 * Math.pow(Math.max(0, Math.sin(18 * at + 6 * t)), 6);
      for (let j = 0; j < 4; j++) {
        const k = 4 * i + j;
        vertices.setXYZ(
          k,
          p.x + q.x * scale + (j < 2 ? -1 : 1) * chart.radius * scale * 0.72 + (j % 2 ? 1 : -1) * w,
          p.y - scale * (q.y + chart.radius * 0.44) + (j % 2 ? 1 : -1) * w * (j < 2 ? -1 : 1),
          p.z
        );
        colors.setXYZW(k, 0.21, 0.97, 1, pulse * fade * (glide ? 1 : 0.42));
      }
    }
    vertices.needsUpdate = colors.needsUpdate = true;
  };
}

// Both cameras see the same burst in world coordinates. Leave the centre
// clear as soon as the impulse has fired, especially on close arrivals.
export function wake(scene, camera, lite, table) {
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

  const rays = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({ transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }),
    lite ? 18 : 38
  );
  rays.frustumCulled = false;
  scene.add(rays);
  // A peripheral shield on contact and a gold sweep on a sustained streak.
  const shield = new T.Mesh(
    new T.RingGeometry(0.9, 1, 48),
    new T.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: T.AdditiveBlending })
  );
  shield.renderOrder = 5;
  camera.add(shield);
  const streak = document.createElement('canvas');
  streak.width = 256;
  streak.height = 64;
  const ctx = streak.getContext('2d');
  ctx.scale(4, 1);
  const light = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  light.addColorStop(0, 'white');
  light.addColorStop(0.15, '#fffa');
  light.addColorStop(0.6, '#fff2');
  light.addColorStop(1, '#fff0');
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, 64, 64);
  const map = new T.CanvasTexture(streak);
  const flare = new T.Sprite(new T.SpriteMaterial({ map, blending: T.AdditiveBlending, depthWrite: false }));
  scene.add(flare);
  function animate(t, age, drop, power, motion, aspect, hit, dt, aim) {
    wave.visible = age < 1.25 && motion > 0;
    if (wave.visible) {
      wave.position.copy(point(t + 0.89 + age * 2, 0, 0, table));
      wave.scale.setScalar(0.7 + age * 45);
      wave.material.opacity = drop;
    }

    warp.material.color.setHex(drop > 0 ? 0xffd786 : 0x9fe5ff);
    warp.visible = power > 0.04 && motion > 0;
    if (warp.visible) {
      warp.material.opacity = power * 0.83 * motion;
      for (let i = 0; i < warp.count; i++) {
        const a = i * 2.39996;
        const z = 3 + ((i * 3.13 - ((flightDistance(table, t) * 1.6) % 11) + 11) % 11);
        matrix.makeScale(0.017, 0.017, 2.35 * power).setPosition(Math.cos(a) * 4.1 * aspect, Math.sin(a) * 4.1, -z);
        warp.setMatrixAt(i, matrix);
      }
      warp.instanceMatrix.needsUpdate = true;
    }

    shield.visible =
      !!hit && dt < 0.33 && (!hit.safe || (hit.perfect && (hit.gate.move === 'thread' || hit.combo % 8 === 0)));
    if (shield.visible) {
      shield.position.z = -1;
      const extent = Math.tan((camera.fov * Math.PI) / 360) * (0.79 + dt * 1.65);
      shield.scale.set(extent * aspect, extent, 1);
      shield.material.color.setHex(hit.pass ? 0xffce73 : 0xff3858);
      shield.material.opacity = (1 - dt / 0.33) * (hit.pass ? 0.28 : 0.49);
    }
    const duration = hit?.pass ? 0.44 : 0.26;
    flare.visible = rays.visible = !!hit && dt < duration;
    if (!rays.visible) return;
    const k = dt / duration;
    const tint = hit.perfect
      ? ({
          slalom: hit.gate.dx > 0 ? 0xff94d8 : 0x5dfcff,
          dive: 0x978aff,
          glide: 0x74ffce,
          dash: 0xffbb42,
          thread: 0xffffff,
        }[hit.gate.move] ?? 0xffda84)
      : hit.pass
        ? 0x80f6ff
        : 0xff354a;
    rays.material.color.setHex(tint);
    rays.material.opacity = (1 - k) ** 1.25;
    rays.position.copy(aim);
    flare.position.copy(aim);
    flare.material.color.setHex(tint);
    flare.material.opacity = (1 - k) ** 3;
    flare.scale.set(7 + 5 * k, 1.1, 1);
    const strength = hit.perfect ? 1 : hit.pass ? 0.45 : 0.76;
    for (let i = 0; i < rays.count; i++) {
      const a = i * 2.39996;
      const r = (0.14 + (1 - (1 - k) ** 2) * (1.55 + 1.3 * Math.sin(i * 1.8) ** 2)) * strength;
      matrix.makeRotationZ(a);
      matrix.elements[0] *= 0.36 * (1 - k);
      matrix.elements[1] *= 0.36 * (1 - k);
      matrix.elements[4] *= 0.027;
      matrix.elements[5] *= 0.027;
      const trail = hit.gate.move === 'slalom' || hit.gate.move === 'dash';
      matrix.setPosition(
        r * Math.cos(a) - (trail ? hit.gate.dx * k * 4 : 0),
        r * Math.sin(a) + (hit.gate.move === 'dive' ? hit.gate.dy * k * 4 : 0),
        0
      );
      rays.setMatrixAt(i, matrix);
    }
    rays.instanceMatrix.needsUpdate = true;
  }
  return { animate, dispose: () => map.dispose() };
}
