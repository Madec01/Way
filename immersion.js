import * as T from './three.js';
import { ramp, rollAt } from './aviation.js';

export function immersion(scene, camera, models, bar, route, point, chart, lite) {
  scene.add(camera);
  const deck = new T.Group();
  camera.add(deck);
  const fins = [],
    arches = [],
    trains = [];
  const mirror = (root, id, s, x, y, z) => {
    const m = models[id].clone();
    m.scale.x = s;
    m.position.set(s * x, y, z);
    root.add(m);
    return m;
  };
  const boss = new T.Group();
  scene.add(boss);
  boss.add(models.Crown.clone());
  const shield = new T.Mesh(
    new T.IcosahedronGeometry(4, 1),
    new T.MeshBasicMaterial({ color: 0x50cfff, transparent: true, opacity: 0.2, wireframe: true })
  );
  boss.add(shield);
  const wings = [],
    guns = [];
  for (const s of [-1, 1]) {
    mirror(deck, 'Canopy', s, 0, 0, 0);
    const fin = mirror(deck, 'Fin', s, 0.43, -0.54, -0.26);
    fin.scale.multiplyScalar(0.67);
    fins.push(fin);
    bar(deck, s * 0.021, 0, 0.01, 0.011, 0.003, 0.004, 0xfffcab);
    const wing = mirror(boss, 'Blade', s, 2, 0, 0);
    wings.push(wing);
    guns.push(mirror(wing, 'Cannon', 1, 3.8, 0.17, 1.3));
    for (let j = 0; j < 5; j++) {
      const car = mirror(scene, 'Express', s, 0, 0, 0);
      trains.push({ car, s, j });
    }
  }
  for (let j = 0; j < 10; j++) {
    const t = 8.75 + 1.4 * j,
      m = models.Iris.clone();
    m.position.copy(point(t));
    m.scale.set(0.98, 0.58, 1);
    scene.add(m);
    arches.push({ m, t });
  }
  // The canopy is nearer than every crossing, including at the beat.
  deck.traverse(m => {
    if (!m.isMesh) return;
    m.material = m.material.clone();
    m.material.depthTest = m.material.depthWrite = false;
    m.renderOrder = 101;
    m.frustumCulled = false;
  });
  const spindle = new T.Group();
  scene.add(spindle);
  spindle.position.copy(point(46.4581));
  spindle.position.y += 12.33;
  for (let j = -2; j <= 2; j++) {
    const m = models.Iris.clone();
    m.rotation.y = Math.PI / 2;
    m.position.x = j * 3.4;
    m.scale.setScalar(0.78);
    spindle.add(m);
  }
  // The red warning line and the projectile use the very same blocked
  // boundary as Pilot.precision. Destroyed wing cannons stop firing.
  const bolts = [-1, 1].map(s => bar(scene, 0, 0, 0, 0.03, 0.03, 1, 0xff264b));
  const link = bar(scene, 0, 0, 0, 0.05, 0.05, 1, 0xffc96a);
  const from = new T.Vector3(),
    to = new T.Vector3();
  const connect = (m, a, b, r) => {
    m.position.lerpVectors(a, b, 0.5);
    m.lookAt(b);
    m.scale.set(r, r, a.distanceTo(b));
    m.visible = true;
  };
  const dust = new T.Group();
  scene.add(dust);
  const fragments = Array.from({ length: lite ? 16 : 42 }, (_, i) =>
    bar(dust, 0, 0, 0, 0.1, 0.12, 0.65, i % 3 ? 0xff973e : 0xfffedd)
  );
  const warp = new T.Group();
  camera.add(warp);
  for (let i = 0; i < (lite ? 14 : 32); i++) {
    const a = i * 2.4;
    bar(warp, Math.sin(a) * 8, Math.cos(a) * 6, -8 - (i % 8), 0.018, 0.018, 2 + (i % 4), i % 4 ? 0x76ecff : 0xffc475);
  }
  const wave = new T.Mesh(
    new T.TorusGeometry(1, 0.03, 5, 48),
    new T.MeshBasicMaterial({ color: 0xffe491, transparent: true })
  );
  scene.add(wave);
  let lastBroken = 0,
    burst = -10;
  const sound = (id, t) => {
    const a = chart.mix[id],
      f = Math.max(0, Math.min(1199, t * 20)),
      i = Math.floor(f);
    return (a[i] + (a[i + 1] - a[i]) * (f - i)) * 0.01;
  };
  return function update(game, t, origin, aspect) {
    const pitch = route(t).pitch;
    const bass = sound('bass', t),
      synth = sound('synth', t),
      drums = sound('drums', t),
      strings = sound('strings', t),
      brass = sound('brass', t);
    const roll = rollAt(t, game.motion);
    const fov = T.MathUtils.degToRad(camera.fov);
    const height = Math.tan(fov / 2) * 2.5;
    deck.visible = game.cockpit;
    deck.position.set(0, 0, -2.5);
    deck.scale.set(height * aspect, height, 1);
    deck.rotation.z = -game.bank * 0.044;
    for (const [i, m] of fins.entries()) m.rotation.z = (i ? 1 : -1) * (0.08 * bass + 0.09 * synth) - game.bank * 0.19;
    const bank = game.bank * game.motion;
    const fixed = route(t),
      ahead = route(t + 0.45);
    const turn = Math.atan2(ahead.x - fixed.x, 6.3);
    const climb = Math.atan2(ahead.y - fixed.y, 6.3);
    const loop = t >= 46.4581 && t <= 51.9942 && game.motion === 1;
    camera.rotation.order = 'XYZ';
    camera.rotation.set(
      loop ? pitch : climb * 0.63 - (game.cockpit ? 0 : 0.052) - game.pitch * 0.2 * game.motion,
      -turn * 0.62,
      roll - bank * 0.22
    );
    const up = new T.Vector3(0, Math.cos(pitch), Math.sin(pitch)),
      back = new T.Vector3(0, -Math.sin(pitch), Math.cos(pitch));
    const dist = game.cockpit ? 0.5 : 9;
    camera.position.copy(origin).addScaledVector(back, dist);
    if (!game.cockpit) {
      camera.position.x -= game.vx * (aspect < 1 ? 1.4 : 3);
      camera.position.addScaledVector(up, 1.45 + game.vy * 1.25);
    }
    for (const { m, t: at } of arches) {
      m.visible = Math.abs(at - t) < 4;
      m.rotation.z = (t - at) * 0.45 * game.motion;
    }
    spindle.visible = game.motion === 1 && t > 43 && t < 53;
    spindle.rotation.x = t * 0.52;
    for (const { car, s, j } of trains) {
      const u = 32.614 + (32.614 - t) * 1.25 + j * 0.78 + s * 0.18;
      car.visible = Math.abs(t - u) < 6;
      if (car.visible) {
        car.position.copy(point(u, s * 1.48, 0.2));
        car.rotation.y = Math.PI;
      }
    }
    warp.visible = game.motion > 0 && (t > 53.38 || (t > 22.49 && t < 24) || loop);
    warp.rotation.z = t * 0.15;
    warp.position.z = -((t * 26) % 4);
    const strike = chart.events.find(e => e.weapon === 'wave');
    const age = t - (game.shots.get(strike)?.t ?? -4);
    wave.visible = age >= 0 && age < 0.85;
    if (wave.visible) {
      wave.position.copy(point(t + 0.36));
      wave.scale.setScalar(0.1 + age * 18);
      wave.material.opacity = 1 - age / 0.85;
    }
    const destroyed = game.bossDown;
    for (const b of bolts) b.visible = false;
    link.visible = false;
    boss.visible = chart.events.length > 0 && ((t > 35.67 && t < 46.58) || (t > 51.99 && t < 58.9));
    if (t < 0) {
      lastBroken = 0;
      burst = -10;
    }
    if (boss.visible) {
      const entrance = ramp(t, 35.67, 39.075),
        retreat = ramp(t, 45.075, 46.55);
      const final = t > 51;
      const escape = destroyed ? 0 : ramp(t, 56.15, 58.88);
      boss.position.copy(origin);
      boss.position.z += final ? -26 - escape * 60 : 9 - entrance * 32 - retreat * 44;
      boss.position.x += final ? -3 + Math.sin(t) * 3 : 10 * (1 - entrance) + Math.cos(t * 1.7) * 3;
      boss.position.y += final ? 5 + escape * 22 : 6 + retreat * 19;
      boss.rotation.y = final ? 0 : Math.PI * (1 - entrance);
      boss.rotation.z = 0.14 * Math.sin(t * 2.24);
      shield.visible = !game.broken.has('shield');
      shield.scale.setScalar(0.95 + bass * 0.24);
      shield.rotation.y = t;
      wings.forEach((m, i) => {
        m.visible = !game.broken.has(i ? 'right' : 'left');
        m.rotation.z = (i ? 1 : -1) * (0.18 * Math.sin(t * 3) + strings * 0.36);
        guns[i].position.z = 1.5 - drums * 0.72;
        guns[i].scale.setScalar(1 + brass * 0.31);
      });
      const event = game.chart.events[game.index];
      const dt = event?.time - t;
      if (event && dt > -0.18 && dt < 1.36 && ['fence', 'lock', 'bridge'].includes(event.action)) {
        guns.forEach((gun, i) => {
          if (!wings[i].visible) return;
          const side = event.action === 'fence' ? -Math.sign(event.x) : i ? 1 : -1;
          gun.getWorldPosition(from);
          to.copy(
            point(
              event.time,
              event.x + (event.action === 'bridge' ? side * 0.45 : side * (event.r + 0.07)),
              event.y - (event.action === 'bridge' ? event.r + 0.08 : 0)
            )
          );
          const fire = ramp(t, event.time - 0.3, event.time);
          if (fire > 0) from.lerp(to, Math.max(0, fire - 0.32));
          connect(bolts[i], from, to, fire > 0 ? 0.085 + brass * 0.11 : 0.014 + synth * 0.024);
        });
      }
      const relay = chart.events.find(
        e => e.system && e.time <= t && t - e.time < 0.38 && game.shots.get(e)?.quality >= 0.36
      );
      if (relay) {
        from.copy(point(relay.time, relay.x, relay.y));
        from.z -= 6;
        const i = relay.system === 'left' ? 0 : relay.system === 'right' ? 1 : -1;
        if (i < 0) to.copy(boss.position);
        else guns[i].getWorldPosition(to);
        connect(link, from, to, 0.085);
      }
      if (lastBroken !== game.broken.size) {
        lastBroken = game.broken.size;
        burst = t;
        dust.position.copy(boss.position);
      }
      boss.scale.setScalar(destroyed ? 1 - ramp(t, burst, burst + 0.58) : 1);
    }
    dust.visible = t - burst >= 0 && t - burst < 1.3;
    if (dust.visible)
      fragments.forEach((m, i) => {
        const r = (t - burst) * (6 + (i % 13));
        m.position.set(Math.sin(2.4 * i) * r, Math.cos(2.4 * i) * r, r * 0.66);
        m.rotation.z = i + r;
      });
  };
}
