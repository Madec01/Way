import { choices } from './score.js';
import * as T from '../three.js';
const tau = 2 * Math.PI,
  clamp = x => Math.max(0, Math.min(1, x)),
  ease = x => clamp(x) ** 2 * (3 - 2 * clamp(x));
export async function workshop(canvas, mix) {
  const [{ geometry, motion }, back] = await Promise.all([
    fetch('forge/titan.json').then(r => r.json()),
    new T.TextureLoader().loadAsync('forge/vault.jpg'),
  ]);
  // Bake the authored transforms by audio phase, never by frame count.
  const sample = (name, u) => {
    const keys = motion[name],
      f = clamp(u) * (keys.length - 1),
      k = Math.floor(f);
    return keys[k] + (f - k) * ((keys[k + 1] ?? keys[k]) - keys[k]);
  };
  const spin = u => sample('spin', u % 1) + Math.floor(u) * tau;
  const wave = u => sample('breathe', u % 1);
  const shapes = {};
  for (const [name, [positions, triangles]] of Object.entries(geometry)) {
    const src = new T.BufferGeometry();
    src.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    src.setIndex(triangles);
    const m = src.toNonIndexed();
    m.computeVertexNormals();
    shapes[name] = m;
    src.dispose();
  }
  const lite = localStorage.riftGraphics === 'lite';
  const renderer = new T.WebGLRenderer({ canvas, antialias: !lite, preserveDrawingBuffer: true });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(36, 1, 0.1, 90);
  scene.background = back;
  back.colorSpace = T.SRGBColorSpace;
  scene.add(new T.HemisphereLight(0xfffaff, 0x899bea, 1.42));
  for (const [x, y, z, c, p] of [
    [-4, 7, 5, 0xffefcf, 3],
    [6, -4, 3, 0x88ccff, 2],
    [-1, 3, -4, 0xff9642, 4],
  ]) {
    const light = new T.DirectionalLight(c, p);
    light.position.set(x, y, z);
    scene.add(light);
  }
  const root = new T.Group();
  scene.add(root);
  const coreLight = new T.PointLight(0x59deff, 6, 6);
  root.add(coreLight);
  coreLight.position.z = 1.35;
  const mats = [
    new T.MeshStandardMaterial({ roughness: 0.29, metalness: 0.52, side: T.DoubleSide }),
    new T.MeshBasicMaterial(),
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.32, depthWrite: false, wireframe: true }),
  ];
  const batches = {},
    matrix = new T.Matrix4(),
    v = new T.Vector3(),
    quat = new T.Quaternion(),
    euler = new T.Euler(),
    scale = new T.Vector3(),
    tint = new T.Color();
  function put(key, color, x, y, z, w, h = w, d = w, angle = 0, mode = 0, tilt = 0) {
    const k = key + mode;
    let mesh = batches[k];
    if (!mesh) {
      mesh = batches[k] = new T.InstancedMesh(shapes[key], mats[mode], key === 'rod' || key === 'crystal' ? 480 : 120);
      mesh.frustumCulled = false;
      mesh.count = 0;
      root.add(mesh);
    }
    matrix.compose(v.set(x, y, z), quat.setFromEuler(euler.set(0, tilt, angle, 'ZYX')), scale.set(w, h, d));
    mesh.setMatrixAt(mesh.count, matrix);
    mesh.setColorAt(mesh.count++, tint.set(color));
  }
  let yaw = 0,
    pitch = 0,
    zoom = 1;
  function draw(run, t, inspect = false, other = null) {
    const wide = canvas.clientWidth > canvas.clientHeight;
    renderer.setScissorTest(!!other);
    renderPiece(run, t, inspect, other ? (wide ? 'left' : 'top') : 'all');
    if (other) renderPiece(other, t, inspect, wide ? 'right' : 'bottom');
    renderer.setScissorTest(false);
  }
  function renderPiece(run, t, inspect, position) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight,
      ratio = Math.min(devicePixelRatio, lite ? 1 : 1.55, 1600 / Math.max(w, h));
    if (canvas.width !== Math.floor(w * ratio) || canvas.height !== Math.floor(h * ratio))
      renderer.setSize(w * ratio, h * ratio, false);
    const horizontal = position === 'left' || position === 'right',
      vertical = position === 'top' || position === 'bottom';
    const width = canvas.width / (horizontal ? 2 : 1),
      height = canvas.height / (vertical ? 2 : 1);
    const left = position === 'right' ? width : 0,
      bottom = position === 'top' ? height : 0;
    renderer.setViewport(left, bottom, width, height);
    renderer.setScissor(left, bottom, width, height);
    camera.aspect = width / height;
    const reveal = sample('unfold', (t - 122.15) / 1.82),
      end = ease((t - 141.5) / 4);
    camera.position.z =
      Math.max(
        7.45 + ease((t - 8) / 14) * 3.95 + reveal * 0.45 + end * 1.5,
        (7.5 + ease(t / 16) * 1.5 + reveal * 7.6 + end * 1.2) / camera.aspect
      ) / zoom;
    camera.updateProjectionMatrix();
    const bg = scene.background,
      ar = camera.aspect / 1.6;
    bg.repeat.set(Math.min(1, ar), Math.min(1, 1 / ar));
    bg.offset.set((1 - bg.repeat.x) / 2, (1 - bg.repeat.y) / 2);
    root.rotation.set(
      inspect ? pitch : 0.09 * Math.sin(t * 0.57),
      inspect ? yaw : 0.28 * Math.sin(t * 0.41) + 0.31 * (1 - end) + tau * end,
      0.035 * Math.sin(t * 0.39)
    );
    for (const m of Object.values(batches)) m.count = 0;
    const band = k => (mix[k]?.[Math.floor(t * 20)] || 0) * 0.01;
    const alloys = [0xffbc58, 0xd4e5ff, 0xff9086],
      stones = [0x42f6ff, 0xd381ff, 0x68ffaf];
    const gold = alloys[t >= 36.7343 ? run.prefs.metal : 0];
    const gem = stones[t >= 88.935 ? run.prefs.gem : 0],
      iron = 0x465679,
      dark = 0x182338;
    const pulse = band('bass'),
      spark = band('drums'),
      song = band('strings'),
      power = band('synth');
    const turn = spin(
      (Math.max(0, t - 2.235) * 0.26 + Math.max(0, t - 22.49) * 0.23 + Math.max(0, t - 122.15) * 0.21) / tau
    );
    const flash = Math.max(
      ...run.notes
        .filter(n => n.kind === 'ignite')
        .map(n => (t < n.time ? 0 : (n.quality ? 1 : 0.15) * Math.exp(-(t - n.time) * 2.1)))
    );
    coreLight.color.set(gem);
    coreLight.intensity = 2 + pulse * 4 + flash * 18;
    const r = 0.21 + ease((t - 22.49) / 1.3) * 0.125 + pulse * 0.044 + flash * 0.17;
    put('jewel', gem, 0, 0, 0.7, r, r, r, t, 0, t * 0.84);
    put('jewel', 0xfff9d6, 0, 0, 0.95, 0.12, 0.19, 0.12, t * 0.65, 1);
    for (let i = 0; i < 3; i++)
      put('ring', i === 1 ? gem : gold, 0, 0, 0.63, 0.54, 0.54, 0.54, i * 1.05 + t * 0.7, i === 1 ? 1 : 0, 0.93);
    put('sun', gold, 0, 0, 0.14, 0.6125, 0.6125, 0.67, -turn);
    // The five radial locks uncover a second, deeper reactor.
    const trigger = run.notes.find(n => n.part === 'halo');
    const accent = trigger.quality > 0 ? 1 : 0.22;
    for (let j = 0; j < 5; j++) {
      const a = (j * tau) / 5 + Math.PI / 2,
        u = Math.cos(a),
        b = Math.sin(a);
      const dt = t - 22.49 - j * 0.17,
        travel = sample('unlock', dt / 0.62);
      const hot = dt > 0 && dt < 1.1 && accent === 1;
      const radial = (key, c, l, z, w, h, d, m = 0) => put(key, c, l * u, l * b, z, w, h, d, a, m);
      radial('rod', dark, 0.62, -0.13, 1.14, 0.28, 0.22);
      if (t > run.notes[j].time - 1.55) {
        radial('hub', iron, 1.0143, 0.11, 0.14, 0.14, 0.55);
        radial('ring', t < run.notes[j].time ? 0xffeca3 : gold, 1.0143, 0.28, 0.148, 0.148, 0.27, 1);
      }
      radial('shutter', hot ? gold : iron, 0.5 * travel, 0.46, 1, 1, 1);
      radial('piston', hot ? gold : dark, 0.58 + 0.23 * travel, 0.51, 0.36, 0.078, 0.073);
      radial('rod', hot ? 0xfffdcc : gold, 0.34 + 0.21 * travel, 0.51, 0.35, 0.04, 0.05, hot ? 1 : 0);
      if (hot) radial('crystal', gem, 0.5 + dt * 1.7, 0.66, 0.29, 0.041, 0.046, 1);
    }
    const open = sample('unlock', (t - 23.1) / 0.8);
    if (open > 0) put('jewel', 0xffe6aa, 0, 0, 0.48, 0.43 * open, 0.43 * open, 0.17, t, 1);
    // Motorized turntable, radial feeds and articulated jaws.
    function arm(a, l, z, grip) {
      const u = Math.cos(a),
        b = Math.sin(a);
      const place = (key, c, r, offset, w, h, d, angle = a, m = 0) =>
        put(key, c, u * r - b * offset, b * r + u * offset, z, w, h, d, angle, m);
      place('rod', iron, l + 3.1, 0, 5.25, 0.25, 0.3);
      place('piston', dark, l + 2, 0, 2.38, 0.35, 0.32);
      place('rod', gold, l + 0.72, 0, 1.12, 0.14, 0.15);
      place('hub', iron, l + 0.32, 0, 0.22, 0.22, 0.38);
      put('hub', gold, u * (l + 0.32), b * (l + 0.32), z + 0.21, 0.13, 0.13, 0.12);
      for (const s of [-1, 1]) {
        place('rod', gem, l + 1.65, s * 0.195, 1.25, 0.026, 0.045, a, 1);
        place('claw', iron, l, s * (0.19 + grip), 0.77, 0.16, 0.33, a - s * (0.58 + grip));
        place('crystal', gold, l - 0.23, s * (0.28 + grip), 0.125, 0.056, 0.12, a - s * 0.56);
      }
    }
    if (!inspect && t < 145.5) {
      for (const side of [-1, 1]) {
        const rad = 2.28 + ease(t / 12) * 0.63 + reveal * 2.7 + end * 7;
        arm(side === 1 ? -0.38 : Math.PI + 0.38, rad + wave(t / 4) * 0.24, -1.7, 0.12);
      }
      put('vault', iron, 0, 0, -2.62 - end * 80, 3.8, 3.8, 1.2, t * 0.12);
      for (let j = 0; j < 6; j++) {
        const a = (j * tau) / 6 + t * 0.12;
        put('arc', j % 4 ? iron : gold, 0, 0, -2.4 - end * 80, 3.6, 3.6, 0.68, a, 0);
      }
    }
    for (const c of choices) {
      const next = c.key === 'metal' ? 36.7343 : 88.935;
      if (t < c.time) continue;
      if (t > next) {
        const i = run.prefs[c.key],
          color = (c.key === 'metal' ? alloys : stones)[i],
          metal = c.key === 'metal';
        const radius = metal ? 1.74 : 2.17,
          angle = turn * (metal ? 0.38 : -0.33),
          depth = metal ? -0.74 : -0.65;
        put(i === 0 && metal ? 'gear' : 'ring', color, 0, 0, depth, radius, radius, 0.58, angle);
        const count = [8, 12, 16][i];
        for (let j = 0; j < count; j++) {
          const a = (j * tau) / count + angle;
          put(
            i === 0 ? 'crystal' : i === 1 ? 'feather' : 'jewel',
            color,
            Math.cos(a) * radius,
            Math.sin(a) * radius,
            depth + 0.12,
            metal ? 0.18 : 0.36,
            0.089,
            0.092,
            a + (i === 1 ? 0.71 : 0),
            metal ? 0 : 1
          );
        }
        continue;
      }
      for (const s of [-1, 1, ...(run.unlocked ? [0] : [])]) {
        const i = s === 0 ? 2 : +(s > 0),
          selected = run.prefs[c.key] === i;
        const merge = ease((t - c.end) / (next - c.end)),
          size = 0.51 + (selected ? 0.11 : 0) + merge * (selected ? 1.12 : -0.51);
        const l = 2.18 + merge * (selected ? -2.18 : 4);
        const x = s * l,
          y = s === 0 ? l : 0,
          color = (c.key === 'metal' ? alloys : stones)[i];
        put(i === 0 ? 'gear' : 'ring', color, x, y, 1.06 - merge * 1.78, size, size, 0.82, t, 0, 0.36);
        for (let j = 0; j < 8; j++) {
          const a = (j * tau) / 8 + t;
          put(
            'crystal',
            color,
            x + Math.cos(a) * size,
            y + Math.sin(a) * size,
            1.18 - merge * 1.78,
            0.12,
            0.064,
            0.06,
            a,
            1
          );
        }
      }
    }

    if (flash > 0.012) put('ring', gem, 0, 0, -1.7, 1 + 6 * (1 - flash), 1 + 6 * (1 - flash), 0.12, 0, 2);
    for (let i = 0; i < 42; i++) {
      const a = i * 2.4 + t * 0.12,
        l = 2.6 + (i % 9) * 0.35;
      put('crystal', i % 3 ? gold : gem, l * Math.cos(a), l * Math.sin(a), -2, 0.01, 0.015 + spark * 0.018, 0.01, a, 1);
    }
    for (const n of run.notes) {
      const start = n.time,
        dt = t - start;
      if (dt < -1.55) continue;
      const i = n.i,
        quality = n.quality ?? 0;
      const active = n.quality == null || dt < 0 || (t < n.end && n.end > start);
      const moving = active && n.held == null && !(dt >= 0 && n.quality != null && n.end > start);
      const weld = n.kind === 'weld' && active && !moving && t >= start;
      const drift = moving ? sample('dock', 1 + dt / 1.55) : 0;
      const lock = active ? 0 : Math.max(0, t - Math.max(n.at ?? start, start));
      const energy = active || !quality ? 0 : Math.exp(-lock * 8);
      const metal = active ? 0xffdf96 : quality === 2 ? gold : quality ? (gold === 0xffbc58 ? 0xb87743 : 0x9ca5c3) : iron;
      const glow = weld ? 0xff8832 : energy > 0.45 ? 0xfff3c1 : quality ? gem : 0x77809b;
      let a = (i * tau) / 5 + Math.PI / 2,
        x = 0,
        y = 0,
        z = 0.15;
      function mount(rad, angle = a, height = 0.15) {
        a = angle;
        z = height;
        const u = Math.cos(a),
          v = Math.sin(a);
        x = rad * u;
        y = rad * v;
        if (moving) {
          const c = 0xffdb94;
          if (n.part === 'case') put('arc', c, 0, 0, z, 1.54, 1.54, 1.3, a, 2);
          else if (n.part === 'gear' || n.part === 'satellite') {
            const width = n.part === 'gear' ? 0.49 : 0.32;
            put('gear', c, x, y, z, width, width, 0.5, 0, 2);
          } else if (rad) put('crystal', c, x, y, z, 0.48, 0.17, 0.12, a, 2);
          else put('ring', c, 0, 0, z, 1.82, 1.82, 0.4, 0, 2);
          for (let j of [-1, 1]) put('rod', c, x - v * j * 0.27, y + u * j * 0.27, z + 0.14, 0.26, 0.026, 0.034, a, 1);
        }
        if (moving && (n.kind === 'turn' || n.kind === 'open')) {
          const way = n.kind === 'open' ? Math.PI / 2 : n.dir > 0 ? 0 : Math.PI;
          for (let j = 0; j < 3; j++) {
            const l = 0.34 + 0.18 * j;
            put(
              'pointer',
              j === Math.floor(t * 6) % 3 ? 0xffffff : 0xffae41,
              x + l * Math.cos(way),
              y + l * Math.sin(way),
              1.25,
              0.28,
              0.13,
              0.08,
              way,
              1
            );
          }
        }
        const gap = drift * (n.part === 'gear' ? 4.8 : 2.55) + (active ? 0 : sample('recoil', lock / 0.38));
        x += gap * u;
        y += gap * v;
        z += drift * 0.85;
      }
      const unfold = n.kind === 'open' ? (active ? 0 : sample('unfold', lock / 0.6)) : 1;
      const twist = n.kind === 'turn' ? -n.dir * 0.87 * (active ? 1 : sample('orient', lock / 0.33)) : (1 - unfold) * 0.76;
      switch (n.part) {
        case 'gear':
          mount(1.0143, a, 0.14);
          z += 0.36 * (active ? 1 : sample('insert', lock / 0.26));
          if (dt < 1.22)
            arm(a, 1.0143 + drift * 4.8 + 0.54 + ease((lock - 0.16) / 0.68) * 6, z, 0.04 + 0.27 * ease(lock / 0.27));
          put(
            'gear',
            quality === 2 ? 0xa66940 : metal,
            x,
            y,
            z,
            0.49,
            0.49,
            0.67,
            (36 * a + 20 * turn - tau / 6) / 16 + twist
          );
          put('ring', metal, x, y, z + 0.09, 0.34, 0.34, 0.34);
          put('hub', dark, x, y, z, 0.29, 0.29, 0.21);
          put('hub', metal, x, y, z + 0.14, 0.19, 0.19, 0.16);
          put('crystal', glow, x, y, z + 0.27, 0.077, 0.14, 0.08, turn, 1);
          break;
        case 'case':
          mount(1.54, (i * tau) / 6, -0.16);
          put('arc', metal, x - 1.54 * Math.cos(a + twist), y - 1.54 * Math.sin(a + twist), z, 1.54, 1.54, 1.3, a + twist);
          put('rod', metal, x * 0.82, y * 0.82, z, 0.64, 0.13, 0.14, a + twist);
          break;
        case 'halo':
          mount(0, Math.PI / 2, -0.37);
          for (let j = 0; j < 3; j++) {
            const deploy = sample('unfold', (dt - j * 0.21) / 1.08);
            const r = 1.48 + deploy * (0.28 + j * 0.15);
            put(
              'ring',
              j ? metal : glow,
              x,
              y,
              z - j * 0.2,
              r,
              r,
              0.75,
              0,
              j ? 0 : 1,
              (1 - deploy) * 1.13 + Math.sin(turn + j) * 0.31
            );
          }
          break;
        case 'rib':
          mount(1.82, (i * tau) / 4 + Math.PI / 4, -0.54);
          put('crystal', metal, x, y, z, 0.38 + 0.4 * unfold, 0.26, 0.22, a + twist);
          break;
        case 'stud':
          mount(1.0143, a, 0.41);
          put('ring', metal, x, y, z, 0.235, 0.235, 0.96);
          break;
        case 'crystal':
        case 'crown':
        case 'lens':
        case 'veil':
        case 'solar':
        case 'aura':
        case 'hinge':
        case 'keystone': {
          const size = n.part === 'crystal' ? 1.91 : n.part === 'hinge' ? 1.56 : 0;
          const grow = weld ? 0.42 + 0.58 * sample('grow', (t - start) / (n.end - start)) : moving ? 0.42 : 1;
          mount(size, n.part === 'hinge' ? i * Math.PI : (i * tau) / 9 + Math.PI * 0.5, -0.4);
          if (size) {
            put('crystal', metal, x, y, z, 0.8 * grow + 0.07, 0.23, 0.26, a + twist);
            put('crystal', glow, x * 1.13, y * 1.13, z + 0.16, (0.43 + song * 0.19) * grow, 0.11, 0.13, a + twist, 1);
          } else {
            const radius = { crown: 1.77, lens: 0.66, veil: 2.06, solar: 1.26, aura: 2.47, keystone: 0.84 }[n.part];
            put(
              'ring',
              weld ? glow : metal,
              x,
              y,
              z + 0.28,
              radius * grow,
              radius * grow,
              0.85,
              a,
              weld ? 1 : 0,
              Math.sin(t * 0.8) * 0.21
            );
            for (let j = 0; j < 12; j++) {
              const u = (j * tau) / 12 + turn * (i % 2 ? -1 : 1);
              put(
                'crystal',
                glow,
                x + radius * grow * Math.cos(u),
                y + radius * grow * Math.sin(u),
                z + 0.34,
                0.06,
                0.026,
                0.05,
                u,
                1
              );
            }
          }
          break;
        }
        case 'satellite':
          mount(1.59, a - turn * 0.28, 0.2);
          put('gear', metal, x, y, z, 0.32, 0.32, 0.53, -turn * 3 + twist);
          put('hub', glow, x, y, z, 0.15, 0.15, 0.2, 0, 1);
          break;
        case 'plume':
          for (const side of [-1, 1]) {
            const fan = 0.62 - i * 0.164 + wave(t / 4.2) * 0.08 * reveal;
            const angle = (side === 1 ? 0 : Math.PI) + side * (fan + (1 - reveal) * 1.13);
            const length = (0.52 + 0.48 * unfold) * (1.03 + (7 - i) * 0.112) * (0.5 + 0.5 * reveal);
            const base = 1.2 + 0.67 * reveal;
            x = base * side + Math.cos(angle) * (length + drift * 1.25);
            y = Math.sin(angle) * (length + drift * 1.25) - 0.5 * (1 - reveal);
            z = -1.24 + i * 0.085;
            if (moving && n.kind === 'open')
              put('pointer', 0xffda92, x, y + 0.55, z + 0.6, 0.41, 0.19, 0.12, Math.PI / 2, 1);
            if (moving)
              put(
                'feather',
                0xffda92,
                x - Math.cos(angle) * drift * 1.25,
                y - Math.sin(angle) * drift * 1.25,
                z,
                length,
                0.25,
                0.19,
                angle,
                2
              );
            put('feather', metal, x, y, z, length, 0.25, 0.19, angle + twist);
            put('feather', dark, x, y, z + 0.08, length * 0.94, 0.155, 0.14, angle + twist);
            put('crystal', glow, x, y, z + 0.19, length * 0.88, 0.055 + power * 0.047, 0.06, angle + twist, 1);
            if (quality === 2)
              put(
                'crystal',
                gold,
                x + Math.cos(angle) * length,
                y + Math.sin(angle) * length,
                z,
                length * 0.22,
                0.068,
                0.1,
                angle
              );
          }
          break;
        case 'wings':
          mount(0, Math.PI / 2, -1);
          for (const s of [-1, 1]) put('gear', metal, x + s * 1.88, y, z, 0.53, 0.53, 0.72, s * t);
          break;
        case 'seal':
        case 'filigree':
        case 'inlay':
          mount(
            n.part === 'seal' ? 1.95 : n.part === 'inlay' ? 1.29 : 1.73,
            n.part === 'seal' ? a : (i * tau) / (n.part === 'inlay' ? 14 : 34) + turn,
            0.32
          );
          put('crystal', metal, x, y, z, n.part === 'seal' ? 0.39 : 0.16, 0.072, 0.11, a + twist);
          break;
      }
      if (n.kind === 'weld' && dt > -0.6 && t < n.end + 0.75) {
        const fraction = clamp(dt / (n.end - start)),
          off = ease((t - n.end) / 0.7) + 1 - ease((dt + 0.6) / 0.6);
        for (const s of [-1, 1]) arm(s === 1 ? 0.37 : Math.PI - 0.37, 2.28 + off * 5, 0.36, 0.13 + off * 0.18);
        if ((n.held != null || quality || inspect) && t >= start) {
          for (let j = 0; j < 32 * fraction; j++) {
            const a = (j * tau) / 32;
            put(
              'crystal',
              j > fraction * 32 - 4 ? 0xff9239 : gem,
              1.49 * Math.cos(a),
              1.49 * Math.sin(a),
              0.62,
              0.145,
              0.041,
              0.05,
              a + Math.PI / 2,
              1
            );
          }
          x = 1.49 * Math.cos(fraction * tau);
          y = 1.49 * Math.sin(fraction * tau);
          z = 0.52;
        }
      }
      if (quality === 2 && dt >= 0) {
        if (energy > 0.038) put('ring', 0xffeda1, x, y, z + 0.45, 0.82 - energy * 0.69, 0.82 - energy * 0.69, 0.14, 0, 1);

        for (const side of [-1, 1])
          put(
            'crystal',
            0xffecac,
            x + 0.14 * side * Math.cos(a),
            y + 0.14 * side * Math.sin(a),
            z + 0.25,
            0.052,
            0.025,
            0.044,
            a,
            1
          );
      }
      if ((energy > 0.025 || (weld && (quality || n.held != null))) && !inspect) {
        for (let j = 0; j < 14; j++) {
          const l = weld ? ((t * 2 + j * 0.37) % 1) * 0.52 : lock * 2.6;
          put(
            'crystal',
            j % 3 ? glow : gold,
            x + l * Math.cos(j * 2.4),
            y + l * Math.sin(j * 2.4),
            z + 0.35,
            0.014,
            0.078,
            0.018,
            j * 2.4,
            1
          );
        }
      }
    }
    for (const m of Object.values(batches)) {
      m.visible = m.count > 0;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
    renderer.render(scene, camera);
  }
  return {
    draw,
    reset() {
      zoom = 1;
      yaw = pitch = 0;
    },
    rotate(dx, dy) {
      yaw += dx;
      pitch += dy;
    },
    zoom(d) {
      zoom = Math.max(0.65, Math.min(2.2, zoom * d));
    },
    dispose() {
      for (const m of Object.values(batches)) m.dispose();
      for (const m of mats) m.dispose();
      for (const g of Object.values(shapes)) g.dispose();
      scene.background.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
