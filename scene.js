import { actionsUI, paths } from './symbols.js';
import { runner } from './runner.js';
import { journey } from './journey.js';
import * as T from './three.js';

const { sin, cos, PI } = Math,
  tau = 2 * PI;
const white = 0xffffff,
  red = 0xff291c,
  glow = 0x63efd9;
function add(p, m, x = 0, y = 0, z = 0) {
  p.add(m);
  m.position.set(x, y, z);
  return m;
}
const group = (...args) => {
  let [p, ...xyz] = args;
  return add(p, new T.Group(), ...xyz);
};
const mats = new Map();
function mat(color, lit = true) {
  const k = color + (lit ? 0 : 16777216);
  if (!mats.has(k))
    mats.set(k, lit ? new T.MeshPhongMaterial({ color, specular: 0x27323a, flatShading: true }) : new T.MeshBasicMaterial({ color }));
  return mats.get(k);
}
const cube = new T.BoxGeometry();
function box(p, c, x, y, z, w, h, d, r = 0, lit = true) {
  const b = add(p, new T.Mesh(cube, mat(c, lit)), x, y, z);
  b.rotation.z = r;
  b.scale.set(w, h, d);
  return b;
}
// Lathed sections for the carved lantern bases, caps and crystal.
function shape(p, c, rings, n = 10, lit = true) {
  const v = [],
    idx = [];
  rings.forEach(([y, w, d = w, x = 0, z = 0], j) => {
    for (let i = 0; i < n; i++) {
      const a = (tau * (i + 0.5)) / n;
      v.push(x + w * cos(a), y, z + d * sin(a));
      const q = j * n + i,
        b = j * n + ((i + 1) % n);
      if (j) idx.push(q - n, q, b, b, b - n, q - n);
      if (i >= 2 && j === 0) idx.push(0, i - 1, i);
      if (i >= 2 && j === rings.length - 1) idx.push(j * n, q, q - 1);
    }
  });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
  g.setIndex(idx);
  return add(p, new T.Mesh(g, mat(c, lit)));
}
// Batch rigid parts into a single draw per lighting model.
function batch(p) {
  const bins = [[], []];
  for (const m of p.children.slice())
    if (m.isMesh) {
      m.updateMatrix();
      bins[+!!m.material.isMeshBasicMaterial].push(m);
      p.remove(m);
    }
  bins.forEach((items, i) => {
    if (!items.length) return;
    const xyz = [],
      rgb = [],
      v = new T.Vector3();
    for (const m of items) {
      const g = m.geometry;
      for (const j of g.index.array) {
        xyz.push(...v.fromBufferAttribute(g.attributes.position, j).applyMatrix4(m.matrix).toArray());
        rgb.push(...m.material.color.toArray());
      }
    }
    const g = new T.BufferGeometry();
    for (const [k, a] of [
      ['position', xyz],
      ['color', rgb],
    ])
      g.setAttribute(k, new T.Float32BufferAttribute(a, 3));
    g.computeVertexNormals();
    const M = i ? T.MeshBasicMaterial : T.MeshPhongMaterial;
    add(p, new T.Mesh(g, new M({ vertexColors: true })));
  });
}
function texture(w, h, paint) {
  const c = typeof document === 'undefined' ? new OffscreenCanvas(w, h) : document.createElement('canvas');
  c.width = w;
  c.height = h;
  paint(c.getContext('2d'));
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  return t;
}
const pitch = 2.2;
function highway(scene) {
  // Ink-washed hinoki planks with inlaid wave bands. The tiled span is
  // exactly six world units, shared by the runner's planted-foot cycle.
  const map = texture(1024, 384, c => {
    const rect = (color, ...args) => {
      c.fillStyle = color;
      c.fillRect(...args);
    };
    let seed = 127;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    rect('#0b1922', 0, 0, 1024, 384);
    for (let i = 0; i < 12; i++) {
      const x = (i * 1024) / 12;
      const gradient = c.createLinearGradient(0, 0, 0, 384);
      ['#0f2330', '#214353', '#385866', '#274659', '#152d3c', '#0c2032'].forEach((col, j) => gradient.addColorStop(j / 5, col));
      rect(gradient, x, 0, 83, 384);
      rect('#051525', x, 0, 2, 384);
      rect('#ffc48544', x + 2, 0, 2, 384);
      rect('rgba(1,11,26,' + random() * 0.23 + ')', x, 0, 83, 384);
      for (let j = 0; j < 90; j++) {
        const a = x + random() * 80,
          y = random() * 384;
        c.strokeStyle = random() < 0.42 ? '#ffc27120' : '#02091831';
        c.beginPath();
        c.moveTo(a, y);
        c.quadraticCurveTo(a + random() * 6, y + 45, a, y + random() * 140);
        c.stroke();
      }
    }
    for (const dir of [-1, 1]) {
      c.save();
      if (dir < 0) {
        c.translate(0, 384);
        c.scale(1, -1);
      }
      rect('#081925', 0, 0, 1024, 39);
      rect('#bc6736', 0, 0, 1024, 6);
      rect('#ffe5a0', 0, 2, 1024, 3);
      rect('#dda354', 0, 35, 1024, 2);
      c.strokeStyle = '#bd9854';
      c.lineWidth = 1.6;
      for (let x = 0; x <= 1024; x += 32) {
        for (const r of [6, 10, 14]) {
          c.beginPath();
          c.arc(x, 26, r, PI, tau);
          c.stroke();
        }
      }
      for (let x = 0; x < 1024; x += 128) {
        rect('#07141f', x + 12, 6, 30, 27);
        c.fillStyle = '#ffcd75';
        c.beginPath();
        c.moveTo(x + 15, 19);
        c.lineTo(x + 27, 10);
        c.lineTo(x + 39, 19);
        c.lineTo(x + 27, 29);
        c.fill();
      }
      c.restore();
    }
    for (let x = 128; x < 1024; x += 512) {
      c.save();
      c.translate(x, 192);
      c.strokeStyle = '#92c6b952';
      c.lineWidth = 4;
      for (let n = 0; n < 6; n++) {
        c.rotate(PI / 3);
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(22, -12);
        c.lineTo(46, 0);
        c.lineTo(22, 12);
        c.closePath();
        c.stroke();
      }
      c.restore();
    }
  });
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(16, 3);
  map.anisotropy = 2;
  const road = add(scene, new T.Mesh(new T.PlaneGeometry(96, pitch * 3), new T.MeshBasicMaterial({ map })));
  road.rotation.x = -PI / 2;
  const rail = group(scene);
  for (const z of [-3.4, 3.4]) {
    box(rail, 0x231928, 0, -0.52, z, 86, 1, 0.22);
    box(rail, 0x922b24, 0, -0.12, z, 86, 0.18, 0.27);
    box(rail, 0xe29d5e, 0, -0.025, z, 86, 0.035, 0.28, 0, false);
    box(rail, 0xe48b3a, 0, -0.31, z, 86, 0.029, 0.27, 0, false);
    for (let x = -36; x <= 36; x += 1.5) {
      box(rail, 0x171727, x, -0.36, z, 0.16, 0.71, 0.37);
      box(rail, 0xc18246, x, -0.29, z, 0.158, 0.155, 0.39, PI / 4, false);
      for (const s of [-1, 1]) box(rail, 0x7d2824, x + 0.19 * s, -0.55, z, 0.12, 0.67, 0.29, -0.65 * s);
    }
  }
  batch(rail);
  const base = add(scene, new T.Mesh(new T.PlaneGeometry(88, 40), new T.MeshBasicMaterial({ color: 0x050d18 })), 0, -0.84, 23.5);
  base.rotation.x = -PI / 2;
  const shadow = add(
    scene,
    new T.Mesh(
      new T.PlaneGeometry(2.44, 1.08),
      new T.MeshBasicMaterial({
        transparent: true,
        map: texture(128, 128, c => {
          const g = c.createRadialGradient(64, 64, 5, 64, 64, 64);
          g.addColorStop(0, '#00020afa');
          g.addColorStop(1, '#00020a00');
          c.fillStyle = g;
          c.fillRect(0, 0, 128, 128);
        }),
      })
    ),
    0,
    0.012,
    0
  );
  shadow.rotation.x = -PI / 2;
  return (time, x, z, altitude) => {
    map.offset.x = time % 1;
    rail.position.x = -6 * (time % 1);
    shadow.position.set(x, 0.012, z);
    shadow.material.opacity = Math.min(1, 1.55 - altitude * 0.55);
  };
}
let halo;
function lightSpot(parent, color, x, y, z, size, strength) {
  if (!halo)
    halo = texture(64, 64, c => {
      const g = c.createRadialGradient(32, 32, 1, 32, 32, 32);
      g.addColorStop(0, '#fff');
      g.addColorStop(0.28, '#ffffff8e');
      g.addColorStop(1, '#ffffff00');
      c.fillStyle = g;
      c.fillRect(0, 0, 64, 64);
    });
  const sprite = add(
    parent,
    new T.Sprite(
      new T.SpriteMaterial({
        map: halo,
        color,
        opacity: strength,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
      })
    ),
    x,
    y,
    z
  );
  sprite.scale.setScalar(size);
  return sprite;
}
// Composite the seal in the same GPU pass as the gate. The drawing path
// and ink are shared with the buttons, including in an OffscreenCanvas.
const seals = new Map();
function stamp(type, style) {
  const key = type + style;
  if (!seals.has(key)) {
    const map = texture(128, 128, c => {
      const ink = actionsUI[type][1];
      c.lineWidth = 7;
      c.beginPath();
      c.arc(64, 64, 56, 0, tau);
      if (style !== 'ring') {
        c.fillStyle = style === 'hit' ? ink : '#071727';
        c.fill();
        c.strokeStyle = '#04121e';
        c.lineWidth = 14;
        c.stroke();
        c.lineWidth = 6;
      }
      c.strokeStyle = ink;
      c.stroke();
      if (style === 'ring') return;
      c.translate(64, 64);
      c.scale(3.35, 3.35);
      c.translate(-12, -12);
      c.lineWidth = 2.45;
      c.lineCap = c.lineJoin = 'round';
      c.strokeStyle = style === 'hit' ? '#061824' : ink;
      c.stroke(new Path2D(paths[type]));
    });
    seals.set(key, map);
  }
  return seals.get(key);
}
function seal(type, o, crest) {
  const sprite = style => {
    const m = add(
      o,
      new T.Sprite(new T.SpriteMaterial({ map: stamp(type, style), depthTest: false, depthWrite: false, transparent: true })),
      0,
      crest,
      0
    );
    m.renderOrder = style === 'ring' ? 10 : 11;
    return m;
  };
  const glyph = sprite('base'),
    outline = sprite('ring');
  stamp(type, 'hit');
  return (dt, e, face, size, portrait) => {
    glyph.visible = !e.done;
    outline.visible = !e.done && dt < 0.58;
    if (e.done) return;
    glyph.position.z = outline.position.z = face;
    glyph.scale.set(size * (portrait ? 1.25 : 1), size, 1);
    glyph.material.map = stamp(type, Math.abs(dt) <= e.window ? 'hit' : 'base');
    if (outline.visible) {
      outline.material.opacity = Math.min(1, 1.3 - dt * 2.2);
      outline.scale.copy(glyph.scale).multiplyScalar(1 + Math.max(0, dt) * 0.95);
    }
  };
}

// Lacquered portable gates, temple lanterns and a gilded prayer wheel.
// The inner seal shares its SVG with the corresponding thumb pad.
function hazard(scene, type) {
  const o = group(scene),
    c = { jump: 0xff6235, slide: 0xb9a6ff, shoot: 0x42eed0, left: 0xffc054, right: 0xffc054 }[type];
  const gold = 0xf6b95d,
    ink = 0x081723,
    wood = 0xb4321d;
  const cut = (color, x, y, z, w, h, d, r = 0) => box(o, color, x, y, z, w, h, d, r, false);
  const crest = type === 'jump' ? 0.49 : type === 'slide' ? 1.72 : 1.26;
  const ring = (radius, tone, tube, z = 0.76) =>
    add(o, new T.Mesh(new T.TorusGeometry(radius, tube, 5, 36), mat(tone, false)), 0, crest, z);
  let core;
  if (type === 'shoot') {
    core = group(o, 0, crest);
    for (let i = 0; i < 12; i++) {
      const a = (i * PI) / 6;
      box(core, i % 3 ? gold : c, 0.497 * cos(a), 0.497 * sin(a), 0.08, i % 3 ? 0.13 : 0.31, 0.077, 0.082, a, false);
      box(core, ink, 0.54 * cos(a), 0.54 * sin(a), -0.02, 0.16, 0.13, 0.06, a + PI / 4, false);
    }
    batch(core);
    ring(0.47, ink, 0.076, 0.01);
    ring(0.5, gold, 0.024, 0.08);
    ring(0.42, c, 0.04, 0.12);
    shape(
      o,
      c,
      [
        [crest - 0.46, 0],
        [crest, 0.42],
        [crest + 0.46, 0],
      ],
      8,
      false
    );
    cut(gold, 0, 0.446, 0, 0.023, 0.47, 0.03);
    cut(c, 0, 0.265, 0, 0.12, 0.12, 0.06, PI / 4);
    cut(ink, 0, 0.04, 0, 0.5, 0.068, 0.62);
    cut(gold, 0, 0.079, 0, 0.34, 0.02, 0.46);
  } else if (type === 'jump') {
    // A ridge of glazed tiles with a red central boss and gilded end caps.
    for (const z of [-0.78, 0.78]) {
      cut(ink, 0, 0.15, z, 1.05, 0.25, 0.26);
      cut(wood, 0, 0.28, z, 0.98, 0.18, 0.245);
      for (const s of [-1, 1]) {
        cut(ink, s * 0.43, 0.39, z, 0.33, 0.23, 0.26, s * 0.55);
        cut(gold, s * 0.44, 0.485, z, 0.36, 0.038, 0.29, s * 0.55);
      }
    }
    for (let i = -3; i <= 3; i++) {
      const x = i * 0.14,
        y = 0.59 - Math.abs(i) * 0.08;
      cut(ink, x, y, 0, 0.18, 0.18, 1.7);
      cut(i % 2 ? wood : c, x, y + 0.095, 0, 0.13, 0.042, 1.78);
    }
    ring(0.355, gold, 0.054, 0.91);
  } else if (type === 'slide') {
    // Suspended eave with shide and hanging cords.
    cut(wood, 0, 1.64, 0, 1.43, 0.34, 1.72);
    cut(ink, 0, 1.97, 0, 1.7, 0.24, 1.85);
    cut(c, 0, 1.39, 0, 1.49, 0.082, 1.76);
    for (const s of [-1, 1]) {
      for (let j = 0; j < 4; j++) {
        const x = s * (0.11 + j * 0.19);
        cut(0x14404a, x, 2.1, 0, 0.165, 0.03, 1.78);
        cut(gold, x, 1.95, 0.94, 0.062, 0.062, 0.023, PI / 4);
      }
      cut(ink, 0.77 * s, 2.1, 0, 0.52, 0.21, 1.86, s * 0.48);
      cut(gold, 0.79 * s, 2.19, 0, 0.48, 0.039, 1.89, s * 0.48);
      cut(gold, 0.52 * s, 1.7, 0.9, 0.064, 0.49, 0.065);
      cut(c, 0.58 * s, 1.32, 0.83, 0.08, 0.28, 0.05, 0.22);
      cut(white, 0.61 * s, 1.24, 0.84, 0.069, 0.151, 0.02, -0.48);
    }
    ring(0.356, gold, 0.057, 0.92);
  } else {
    // Carved stone tōrō with a luminous paper chamber.
    shape(
      o,
      0x193344,
      [
        [0, 0.54, 0.79],
        [0.18, 0.54, 0.79],
        [0.27, 0.36, 0.63],
        [0.39, 0.31, 0.51],
        [0.86, 0.24, 0.46],
        [0.96, 0.44, 0.63],
      ],
      8
    );
    shape(
      o,
      c,
      [
        [0.92, 0.397, 0.51],
        [1.68, 0.37, 0.45],
      ],
      8,
      false
    );
    for (const s of [-1, 1]) {
      cut(ink, 0.37 * s, 1.27, 0, 0.09, 0.82, 0.83);
      cut(gold, 0.35 * s, 1.27, 0.43, 0.028, 0.79, 0.06);
      cut(ink, 0.43 * s, 1.796, 0, 0.48, 0.176, 1.1, s * 0.31);
      cut(gold, 0.435 * s, 1.89, 0, 0.49, 0.044, 1.12, s * 0.31);
      cut(wood, 0.51 * s, 1.54, 0, 0.048, 0.29, 0.05);
      for (let k = 0; k < 3; k++) cut(gold, 0.51 * s, 1.52 - k * 0.084, 0, 0.093, 0.05, 0.083);
      cut(gold, 0.21 * s, 0.57, 0.45, 0.029, 0.31, 0.054, 0.13 * s);
      cut(0x2d6466, 0.24 * s, 1.925, 0, 0.32, 0.068, 0.92, -s * 0.44);
    }
    cut(gold, 0, 0.89, 0, 1, 0.067, 1.19);
    shape(
      o,
      0x102930,
      [
        [1.65, 0.58, 0.72],
        [1.79, 0.65, 0.79],
        [2, 0.19, 0.3],
      ],
      8
    );
    shape(
      o,
      gold,
      [
        [1.98, 0.11],
        [2.12, 0.148],
        [2.33, 0],
      ],
      8,
      false
    );
    ring(0.39, ink, 0.065, 0.51);
    ring(0.41, gold, 0.024, 0.56);
  }
  batch(o);
  const aura = lightSpot(o, c, 0, crest, 0.99, 1.7, 0.33);
  return { o, core, aura, emboss: seal(type, o, crest) };
}
function particles(scene) {
  const sparks = new T.InstancedMesh(cube, mat(white, false), 64);
  const d = new T.Object3D(),
    color = new T.Color();
  sparks.frustumCulled = false;
  scene.add(sparks);
  const ring = add(
    scene,
    new T.Mesh(new T.RingGeometry(0.94, 1, 44), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide }))
  );
  return (time, p, burst, fever, low, menu, action, duration, dim) => {
    const shoot = action === 'shoot';
    const landing = action === 'jump' && burst >= duration;
    const sliding = action === 'slide' && burst < duration;
    ring.visible = !dim && !menu && burst < 0.23;
    if (ring.visible) {
      const size = 0.27 + burst * (shoot ? 5.4 : 3.7);
      ring.rotation.x = shoot ? 0 : -PI / 2;
      ring.position.set(p.x + (shoot ? 1.14 : 0), shoot ? 1.26 : 0.046, p.z);
      ring.scale.setScalar(size);
      ring.material.color.setHex(shoot ? glow : 0xffd782);
      ring.material.opacity = 1 - burst / 0.23;
    }
    if (landing) burst = (burst - duration) * 1.6;
    let n = 0;
    const put = (x, y, z, w, h, r, c) => {
      d.position.set(x, y, z);
      d.rotation.z = r;
      d.scale.set(w, h, h);
      d.updateMatrix();
      sparks.setMatrixAt(n, d.matrix);
      sparks.setColorAt(n++, color.setHex(c));
    };
    for (let i = 0; i < (low ? 9 : 22); i++) {
      const u = T.MathUtils.euclideanModulo(time * 1.72 + i * 0.618, 1);
      put(
        p.x - u * (fever ? 5 : 3),
        0.05 + (sliding ? 0.17 : 0.47) * u * (1 + sin(493 * i)) + 0.15 * cos(i),
        p.z + 0.27 * cos(i * 788),
        ((sliding ? 0.47 : 0.095) + 0.16 * u) * (1 - u),
        0.02 * (1 - u),
        -0.18,
        sliding ? 0xffb93c : i % 2 ? white : fever ? glow : red
      );
    }
    if (menu || fever)
      for (let i = 0; i < 12; i++) {
        const u = (time * 0.32 + i * 0.618) % 1;
        put(p.x + 3 - u * 8, 1.43 + 1.23 * sin(i * 223.87 + time * 1.78), p.z + 1.2 * sin(i * 214), 0.072, 0.026, 0.29 + cos(u * 16), red);
      }
    if (burst >= 0 && burst < 0.41) {
      const u = burst / 0.41;
      for (let i = 0; i < (low ? 13 : 30); i++) {
        const a = i * 13.444,
          r = (0.17 + Math.sqrt(u) * 1.58) * (0.81 + 0.2 * cos(i * 23));
        put(
          p.x + (shoot ? 1.13 : 0.37) + r * cos(a),
          shoot ? 1.26 + r * sin(a) - u * u * 0.82 : 0.075 + Math.abs(r * sin(a)) * (landing ? 0.25 : 0.46),
          p.z + sin(i) * u * 1.64,
          0.27 * (1 - u),
          (shoot ? 0.097 : 0.042) * (1 - u),
          a,
          i % 2 ? white : shoot ? glow : 0xff6d00
        );
      }
    }
    sparks.count = n;
    sparks.instanceMatrix.needsUpdate = true;
    sparks.instanceColor.needsUpdate = true;
  };
}
export function createScene(canvas, lightweight = false, initialDpr = 1) {
  const gl = new T.WebGLRenderer({ canvas, alpha: true, antialias: !lightweight && initialDpr < 1.5, powerPreference: 'high-performance' });
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 80);
  const sun = add(scene, new T.DirectionalLight(0xfff0de, 2.38), 3, 5, 3);
  add(scene, new T.HemisphereLight(0xcbf7ff, 0xa7bbe9, 1.82));
  add(scene, new T.DirectionalLight(0x96edff, 2.85), -2, 3, -4);
  const hero = runner(scene),
    road = highway(scene),
    travel = journey(scene),
    spark = particles(scene),
    pool = new Map();
  const flash = lightSpot(scene, glow, 0, 0, 0, 1.92, 0.8);
  const ray = box(scene, glow, 0, 0, 0, 1, 0.082, 0.08, 0, false);
  const blaze = lightSpot(scene, red, 0, 0, 0, 2, 0.56);
  // Build each obstacle once before the first beat. The pool grows only for
  // simultaneous appearances of the same kind.
  for (const kind of ['jump', 'slide', 'shoot', 'left', 'right']) {
    const item = hazard(scene, kind);
    item.o.visible = false;
    pool.set(kind, [item]);
  }
  const pad = group(scene);
  for (const side of [-1, 1]) {
    box(pad, glow, 0, 0, 0.94 * side, 0.59, 0.012, 0.046, 0, false);
    box(pad, white, 0, 0, 0.86 * side, 0.054, 0.014, 0.21, 0, false);
  }
  batch(pad);
  // Do not queue more geometry on a GPU that has yet to finish the last
  // frame. Pointer events keep their audio timestamps even on a missed draw.
  const gpu = gl.getContext();
  let fence, submitted, W, H, R;
  return function draw({
    w,
    h,
    dpr,
    time = 0,
    route = time,
    environment = 0,
    swipes = false,
    events = [],
    lane = 1,
    action = '',
    age = 1,
    pulse = 0,
    fever = false,
    low = false,
    reduced = false,
    dim = false,
    hit = false,
    menu = false,
    camera: lift = 0,
    light = 1,
    speed = 1,
    roadTime = time * speed,
    duration = 0.48,
  } = {}) {
    if (fence) {
      const result = gpu.clientWaitSync(fence, 0, 0);
      if (result === gpu.TIMEOUT_EXPIRED && performance.now() - submitted < 150) return null;
      gpu.deleteSync(fence);
      fence = null;
    }

    // Keep fragment workload bounded on high-DPI Android screens.
    const r = Math.min(dpr, low ? 0.8 : 1.6, Math.sqrt((low ? 180000 : 1500000) / (w * h)));
    if (!w || !h) return [];
    if (w !== W || h !== H || R !== r) {
      W = w;
      H = h;
      R = r;
      gl.setPixelRatio(r);
      gl.setSize(w, h, false);
    }
    const aspect = w / h;
    const vertical = menu && aspect <= 1;
    const mobilePortrait = !menu && aspect <= 1;
    const motion = reduced ? 0 : 1;
    // Keep the frame of the hero steady while the horizon opens on the bridge.
    const bridge = Math.max(0, 1 - Math.abs(route - 14) / 3);
    const height = vertical
      ? Math.max(7.5, 3.78 / aspect)
      : menu
        ? Math.max(3.71, 3.78 / aspect)
        : Math.max(6.48 + 0.42 * bridge * motion, 6.7 / aspect);
    const width = height * aspect,
      playerX = width * (vertical ? 0.07 : menu ? 0.18 : mobilePortrait ? -0.315 : -0.263);
    const alpha = menu ? 0.135 : Math.min(0.5, 0.27 + 0.026 * lift * motion + 0.018 * bridge * motion + 0.03 * Math.max(0, height - 7)),
      beta = menu ? 0.065 : Math.min(0.059, 0.63 / width);
    camera.left = -width / 2;
    camera.right = width / 2;
    camera.top = height / 2;
    camera.bottom = -height / 2;
    camera.updateProjectionMatrix();
    const cy = (height * (vertical ? 0.075 : menu ? 0.308 : mobilePortrait ? 0.055 : 0.202)) / cos(alpha);
    camera.position.set(-sin(beta) * 25, cy + Math.tan(alpha) * 25, cos(beta) * 25);
    camera.lookAt(0, cy, 0);
    camera.updateMatrixWorld();
    const p = hero.root.position;
    hero.root.scale.setScalar(menu ? 1 : 1.085);
    p.set(playerX, 0, (lane - 1) * pitch);
    pad.visible = !menu;
    pad.position.set(p.x, 0.02, p.z);
    const travelTime = roadTime * (menu ? 0.73 : reduced ? 0.79 : 1);
    hero.pose(time, action, age, Math.max(duration || 0, 0.28), menu, travelTime / hero.root.scale.x, lane);
    const hip = hero.root.userData.height * hero.root.scale.y;
    road(travelTime, playerX, p.z, hip);
    travel({ time: route, roadTime: travelTime, width, height, alpha, pulse, dim, low, reduced, menu });
    spark(time, p, hit && !reduced ? age : Infinity, fever && !dim, low, menu, action, duration, dim);
    flash.visible = hit && action === 'shoot' && age < 0.2 && !dim;
    flash.position.set(p.x + 1.09, hip + 0.46, p.z + 0.22);
    flash.material.opacity = Math.max(0, 1 - age * 5);
    ray.visible = hit && action === 'shoot' && age < 0.126;
    ray.position.set(p.x + 1.26, hip + 0.42, p.z + 0.22);
    ray.scale.y = Math.max(0.012, 0.097 - age * 0.6);
    blaze.visible = fever && !dim && !low;
    blaze.position.set(p.x - 0.64, hip + 0.31, p.z - 0.41);
    sun.intensity = 2.14 + Math.min(1.42, 0.38 * light + (!dim ? pulse * 0.46 : 0));
    sun.color.setRGB(1, 0.92 - 0.17 * environment, 0.83 - 0.24 * environment);

    // In orthographic screen coordinates all three crests cross the same line
    // at dt = 0, independently of camera pitch, lane, lead or animation phase.
    const strike = playerX * cos(beta) + Math.min(1.25, width * 0.089);
    const impactX = (0.5 + strike / width) * w;
    const entrance = width * (swipes || mobilePortrait ? 0.53 : 0.32);

    pool.forEach(bin => bin.forEach(({ o }) => (o.visible = false)));
    for (const e of menu ? [] : events) {
      const dt = e.time - time;
      const lead = e.lead || 2;
      if (dt > lead || dt < -0.8 || (e.done && e.type === 'shoot')) continue;
      if (!pool.has(e.type)) continue;
      const bin = pool.get(e.type);
      let item = bin.find(m => !m.o.visible);
      if (!item) {
        item = hazard(scene, e.type);
        bin.push(item);
      }
      const { o, core, aura, emboss } = item;
      aura.visible = !low && !dim;
      aura.material.opacity = 0.24 + 0.11 * pulse;
      const layer = e.lane + (e.type === 'left' ? 1 : e.type === 'right' ? -1 : 0);
      const z = (layer - 1) * pitch;
      const x = strike + (dt < 0 ? dt * Math.max(5, (entrance - strike) / lead) : (dt * (entrance - strike)) / lead);
      const face = e.type === 'shoot' ? 0.1 : e.type === 'left' || e.type === 'right' ? 0.56 : 0.91;
      o.visible = true;
      o.position.set((x - (z + face) * sin(beta)) / cos(beta), 0, z);
      const spawn = T.MathUtils.smoothstep(lead - dt, 0, 0.12);
      const exit = 1 - T.MathUtils.smoothstep(-dt, 0.4, 0.8);
      const gate = e.type === 'left' || e.type === 'right';
      const retract = gate && e.done ? 1 - T.MathUtils.smoothstep(-dt, 0, 0.14) : 1;
      const scale = spawn * exit;
      o.scale.set(scale * (mobilePortrait ? 0.8 : 1), scale * retract, scale);
      if (retract === 0) {
        o.visible = false;
        continue;
      }
      if (core) {
        core.rotation.z = reduced ? 0 : time * 1.35;
        core.scale.setScalar(1 + (dim ? 0 : pulse * 0.08));
      }
      emboss(dt, e, face, Math.max(0.69, (32 * height) / h), mobilePortrait);
    }
    gl.render(scene, camera);
    fence = gpu.fenceSync(gpu.SYNC_GPU_COMMANDS_COMPLETE, 0);
    submitted = performance.now();
    return impactX;
  };
}
