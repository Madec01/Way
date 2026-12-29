import * as T from './three.js';

const { sin, cos, PI } = Math,
  tau = 2 * PI;
const navy = 0x101c2a,
  carbon = 0x253444,
  ice = 0xeaffff,
  white = 0xffffff,
  red = 0xff291c,
  glow = 0x54faff;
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
// Elliptical sections sculpt the segmented shell around the articulated suit.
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
function scarf(parent, width, color, length, offset) {
  const g = new T.BufferGeometry(),
    pts = new T.Float32BufferAttribute(new Float32Array(33 * 6), 3),
    ids = [];
  for (let i = 0; i < 64; i++) ids.push(i, i + 1, i + 2);
  g.setIndex(ids);
  g.setAttribute('position', pts);
  const m = add(parent, new T.Mesh(g, new T.MeshBasicMaterial({ color, side: T.DoubleSide })));
  m.frustumCulled = false;
  return t => {
    for (let i = 0; i <= 32; i++) {
      const u = i / 32,
        w = width * (1 - u ** 6);
      const y = u * (0.4 + offset) + 0.12 * sin(10 * u - 9 * t + offset) * Math.min(u * 4, 1) + 0.04 * sin(20 * u - 11 * t) * u;
      for (let j = 0; j < 2; j++)
        pts.setXYZ(2 * i + j, -u * length + j * 0.1, y + j * w, u * (0.35 + 0.14 * sin(16 * u - t * 13)) + j * 0.04);
    }
    pts.needsUpdate = true;
  };
}
function runner(scene) {
  const root = group(scene),
    body = group(root),
    head = group(body, 0.02, 0.72),
    tie = group(root);
  const ribbons = [scarf(tie, 0.115, 0xff2615, 2.38, 0.05), scarf(tie, 0.07, 0xbe0a16, 1.78, -0.18)];
  shape(body, navy, [
    [-0.14, 0.11, 0.14],
    [0.04, 0.17, 0.19],
    [0.24, 0.13, 0.14],
    [0.5, 0.19, 0.24],
    [0.69, 0.06, 0.085],
  ]);
  shape(body, ice, [
    [0.27, 0.1, 0.1, 0.06],
    [0.42, 0.206, 0.218],
    [0.55, 0.178, 0.234],
    [0.62, 0.12, 0.135],
  ]);
  shape(body, carbon, [
    [0.01, 0.188, 0.207],
    [0.1, 0.176, 0.19],
  ]);
  box(body, red, 0.02, 0.061, 0.2, 0.125, 0.061, 0.026, 0, false);
  for (let i = 0; i < 3; i++) box(body, carbon, -0.07, 0.145 + 0.047 * i, 0.126, 0.18, 0.033, 0.041, -0.34);
  box(body, navy, -0.18, 0.43, 0, 0.115, 0.39, 0.255, -0.17);
  box(body, red, -0.243, 0.43, 0.105, 0.021, 0.27, 0.031, -0.17, false);
  // Ceramic helmet, smoked face shield, illuminated ear and swept fins.
  shape(head, navy, [
    [-0.126, 0.077, 0.089, 0.092],
    [-0.04, 0.164, 0.14, 0.046],
    [0.098, 0.193, 0.165, 0.029],
    [0.17, 0.145, 0.143],
  ]);
  shape(head, white, [
    [-0.065, 0.079, 0.153, -0.086],
    [0.058, 0.169, 0.188, -0.037],
    [0.115, 0.232, 0.183, 0.007],
    [0.201, 0.142, 0.135, -0.024],
    [0.227, 0.079, 0.082, -0.025],
  ]);
  shape(
    head,
    red,
    [
      [0.018, 0.133, 0.155, 0.091],
      [0.053, 0.146, 0.155, 0.088],
    ],
    12,
    false
  );
  box(head, white, 0.169, 0.037, 0.13, 0.094, 0.012, 0.014, 0.08, false);
  for (const s of [-1, 1]) {
    shape(head, ice, [
      [-0.127, 0.074, 0.025, 0.089, s * 0.1],
      [-0.076, 0.105, 0.046, 0.09, s * 0.097],
      [-0.025, 0.052, 0.04, 0.05, s * 0.119],
    ]);
    box(head, navy, -0.037, 0.041, s * 0.181, 0.144, 0.139, 0.04, 0.13);
    box(head, white, -0.066, 0.062, s * 0.208, 0.15, 0.112, 0.036, 0.13);
    box(head, red, -0.076, 0.067, s * 0.23, 0.078, 0.025, 0.014, 0.13, false);
    box(head, white, -0.206, 0.128, s * 0.174, 0.252, 0.037, 0.033, -0.31);
    box(head, carbon, -0.18, 0.064, s * 0.174, 0.183, 0.028, 0.031, -0.27);
  }
  shape(
    body,
    0xf21312,
    [
      [0.562, 0.14, 0.164],
      [0.614, 0.21, 0.205],
      [0.7, 0.16, 0.192, 0.03],
    ],
    12,
    false
  );
  shape(
    body,
    0xb2101b,
    [
      [0.57, 0.14, 0.16],
      [0.616, 0.213, 0.206],
    ],
    12,
    false
  );
  batch(body);
  batch(head);
  const limbs = [-1, 1].map(s => {
    const thigh = group(root, 0, 0, s * 0.104),
      shin = group(thigh, 0, -0.52),
      foot = group(shin, 0, -0.52);
    shape(thigh, navy, [
      [-0.57, 0.074],
      [-0.32, 0.1],
      [-0.12, 0.13],
      [-0.034, 0.112],
    ]);
    shape(thigh, ice, [
      [-0.426, 0.052, 0.087, 0.05],
      [-0.31, 0.102, 0.107, 0.026],
      [-0.135, 0.121, 0.113, 0.025],
      [-0.094, 0.088, 0.096, 0.033],
    ]);
    box(thigh, carbon, 0.053, -0.284, s * 0.102, 0.079, 0.156, 0.016, 0.16);
    box(thigh, red, 0.066, -0.268, s * 0.116, 0.033, 0.088, 0.012, 0.16, false);
    shape(shin, carbon, [
      [-0.537, 0.072],
      [-0.246, 0.092],
      [0, 0.081],
    ]);
    shape(shin, white, [
      [-0.435, 0.082, 0.091, 0.021],
      [-0.201, 0.118, 0.112, -0.021],
      [-0.112, 0.105, 0.104, -0.019],
    ]);
    box(shin, red, -0.126, -0.22, 0, 0.025, 0.138, 0.086, -0.24, false);
    box(shin, ice, 0.077, -0.036, 0, 0.089, 0.158, 0.147, -0.14);
    shape(foot, navy, [
      [-0.105, 0.195, 0.093, 0.092],
      [-0.041, 0.182, 0.095, 0.086],
      [0.064, 0.088, 0.083],
    ]);
    box(foot, white, 0.166, -0.044, 0, 0.21, 0.071, 0.172, -0.133);
    box(foot, red, 0.082, -0.106, 0, 0.36, 0.027, 0.161, 0, false);
    const arm = group(body, 0, 0.49, s * 0.225),
      fore = group(arm, 0, -0.365);
    shape(arm, navy, [
      [-0.414, 0.066],
      [-0.24, 0.079],
      [0, 0.094],
    ]);
    shape(arm, ice, [
      [-0.194, 0.098, 0.095],
      [-0.032, 0.121, 0.117],
      [0.059, 0.102, 0.092],
      [0.108, 0.063, 0.06],
    ]);
    box(arm, carbon, 0, -0.051, s * 0.109, 0.127, 0.066, 0.023, 0.24);
    box(arm, red, 0, -0.05, s * 0.123, 0.085, 0.029, 0.012, 0.24, false);
    shape(fore, navy, [
      [-0.448, 0.052],
      [-0.383, 0.074],
      [-0.307, 0.048],
      [0, 0.071],
    ]);
    shape(fore, ice, [
      [-0.298, 0.062],
      [-0.117, 0.102],
      [-0.049, 0.081],
    ]);
    box(fore, carbon, 0, -0.18, s * 0.086, 0.09, 0.16, 0.027);
    box(fore, glow, 0, -0.178, s * 0.106, 0.032, 0.124, 0.012, 0, false);
    [thigh, shin, foot, arm, fore].forEach(batch);
    return { s, thigh, shin, foot, arm, fore };
  });
  return {
    root,
    pose(t, action, age, duration, menu) {
      const a = 10.6 * t + 1.93,
        J = action === 'jump' ? sin(PI * Math.min(1, age / duration)) : 0;
      const D = action === 'slide' ? Math.min(1, age * 12, (duration - age) * 9) : 0,
        S = Math.max(0, D);
      const blend = (v, j, d) => v * (1 - J - S) + J * j + S * d;
      root.position.y = blend(1.115 - 0.046 * cos(2 * a - 0.9), 2.22, 0.257);
      body.rotation.z = blend(menu ? -0.57 : -0.45, -0.44, 1.02);
      head.rotation.z = -body.rotation.z * 0.92 - 0.076;
      tie.position.set(-sin(body.rotation.z) * 0.62, 0.61 * cos(body.rotation.z), 0.01);
      ribbons.forEach(f => f(t));
      for (const { s, thigh, shin, foot, arm, fore } of limbs) {
        const phase = a + (s === 1 ? 0 : PI),
          q = sin(phase);
        thigh.rotation.z = blend(0.476 + 1.052 * q, s === 1 ? 1.89 : -0.32, s === 1 ? 1.43 : 2.33);
        shin.rotation.z = -blend(0.27 + 1.64 * (0.5 + 0.5 * sin(phase + 1.29)) ** 1.5, s === 1 ? 1.57 : 1.04, s === 1 ? 0.073 : 1.84);
        foot.rotation.z = blend(-0.5 + 0.65 * sin(phase - 0.83), -0.55, 0.13);
        foot.rotation.z -= thigh.rotation.z + shin.rotation.z;
        const footZ = foot.rotation.z + thigh.rotation.z + shin.rotation.z;
        const toe =
          0.52 * (cos(thigh.rotation.z) + cos(thigh.rotation.z + shin.rotation.z)) +
          0.118 * cos(footZ) +
          Math.max(-0.27 * sin(footZ), 0.098 * sin(footZ));
        root.position.y = Math.max(root.position.y, toe);
        arm.rotation.z = blend(0.34 - 1.32 * q, s === 1 ? -1.42 : 1.16, s === 1 ? -1.55 : 0.36);
        fore.rotation.z = blend(1.25 + 0.04 * q, 1.66, 1.27);
        if (action === 'shoot' && age < 0.235 && s === 1) {
          arm.rotation.z = 2.08;
          fore.rotation.z = 0.024;
        }
      }
    },
  };
}
function texture(w, h, paint) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  paint(c.getContext('2d'));
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  return t;
}
const pitch = 2.2;
function highway(scene) {
  const map = texture(1024, 384, c => {
    const rect = (col, ...args) => {
      c.fillStyle = col;
      c.fillRect(...args);
    };
    const g = c.createLinearGradient(0, 0, 0, 384);
    ['#07182c', '#19334a', '#244257', '#1b354d', '#102a40', '#041325'].forEach((col, i) => g.addColorStop(i / 5, col));
    rect(g, 0, 0, 1024, 384);
    let seed = 23;
    const random = () => (seed = (16807 * seed) % 2147483647) / 2147483647;
    for (let i = 0; i < 18000; i++) rect(random() > 0.5 ? '#00000013' : '#9ae4fd0a', random() * 1024, random() * 384, random() * 27 + 1, 1);
    for (const z of [1, -1]) {
      c.save();
      if (z < 0) {
        c.translate(0, 384);
        c.scale(1, -1);
      }
      for (let x = 0; x < 1024; x += 256) {
        rect('#030718', x, 0, 5, 45);
        rect('#527090', x + 5, 0, 3, 45);
        rect('#030718', x, 46, 256, 7);
        rect('#53788d', x + 8, 54, 232, 3);
        rect('#091b2b', x + 64, 73, 4, 125);
        rect('#88a7be4d', x + 68, 73, 2, 125);
        for (let i = 0; i < 4; i++) rect('#060f23', x + 28 + i * 12, 18, 6, 16);
        rect('#549dbb', x + 188, 20, 45, 5);
        for (let i = 0; i < 2; i++) rect('#668ca2', x + 24 + i * 195, 68, 6, 6);
      }
      c.shadowColor = '#07e5ff';
      c.shadowBlur = 27;
      rect('#26ebff', 0, 0, 1024, 10);
      rect('#d9ffff', 0, 0, 1024, 6);
      rect('#96f5ff', 86, 14, 60, 8);
      c.restore();
    }
    for (let x = 0; x < 1024; x += 512) {
      rect('#7fbad051', x + 128, 190, 224, 4);
      c.fillStyle = '#aae9f88a';
      for (let i = 0; i < 2; i++) {
        c.beginPath();
        for (const [a, b] of [
          [0, -37],
          [23, -37],
          [59, 0],
          [23, 37],
          [0, 37],
          [36, 0],
        ])
          c.lineTo(x + 394 + i * 36 + a, 192 + b);
        c.fill();
      }
    }
  });
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(16, 3);
  map.anisotropy = 4;
  const road = add(scene, new T.Mesh(new T.PlaneGeometry(96, pitch * 3), new T.MeshBasicMaterial({ map })));
  road.rotation.x = -PI / 2;
  const rail = group(scene);
  for (const z of [-3.47, 3.47]) {
    box(rail, navy, 0, -0.52, z, 86, 1, 0.34);
    box(rail, carbon, 0, -0.1, z, 86, 0.23, 0.31);
    box(rail, glow, 0, -0.12, z * 1.05, 86, 0.025, 0.02, 0, false);
    for (let x = -37; x <= 37; x += 3) {
      box(rail, carbon, x, -0.35, z * 1.05, 0.26, 0.89, 0.24, 0.31);
      box(rail, navy, x, -0.42, z * 1.05, 2.52, 0.38, 0.16);
      box(rail, red, x, -0.31, z * 1.08, 1.9, 0.032, 0.02, 0, false);
    }
  }
  batch(rail);
  // Repeating lanterns on a second viaduct, behind all three playable lanes.
  const viaduct = group(scene, 0, 0, -5);
  for (let i = -3; i <= 3; i++) {
    const x = i * 12;
    box(viaduct, 0x112d3b, x, -0.74, 0, 12, 0.64, 0.41, 0, false);
    box(viaduct, 0x386170, x, -0.37, 0, 12, 0.075, 0.46, 0, false);
    box(viaduct, navy, x, 0.34, 0, 0.088, 1.66, 0.08);
    box(viaduct, navy, x + 0.17, 1.16, 0, 0.72, 0.066, 0.12);
    box(viaduct, red, x + 0.12, 1.24, 0, 0.69, 0.026, 0.13, 0, false);
    box(viaduct, carbon, x + 0.32, 1, 0, 0.028, 0.27, 0.03);
    shape(
      viaduct,
      0xfa3016,
      [
        [0.46, 0.067, 0.067, x + 0.32],
        [0.55, 0.124, 0.124, x + 0.32],
        [0.86, 0.124, 0.124, x + 0.32],
        [0.93, 0.074, 0.074, x + 0.32],
      ],
      8,
      false
    );
    for (const y of [0.48, 0.91]) box(viaduct, navy, x + 0.32, y, 0, 0.203, 0.044, 0.21);
    box(viaduct, 0xffdb94, x + 0.32, 0.71, 0.12, 0.038, 0.251, 0.012, 0, false);
    box(viaduct, red, x + 0.32, 0.36, 0, 0.019, 0.2, 0.018, 0, false);
  }
  batch(viaduct);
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
    viaduct.position.x = -12 * ((time / 5) % 1);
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
function hazard(scene, type) {
  const o = group(scene),
    color = { jump: 0xff4717, slide: 0xd43eff, shoot: 0x00e3ff, left: 0xffbf22, right: 0xffbf22 }[type];
  const line = (x, y, z, w, h, d, r = 0, c = color) => box(o, c, x, y, z, w, h, d, r, false);
  let core;
  if (type === 'shoot') {
    core = group(o, 0, 1.29);
    shape(
      core,
      glow,
      [
        [-0.39, 0],
        [0.05, 0.255],
        [0.385, 0],
      ],
      5
    );
    for (const [r, t, c] of [
      [0.5, 0.034, color],
      [0.46, 0.011, white],
    ])
      add(o, new T.Mesh(new T.TorusGeometry(r, t, 5, 32), mat(c, false)), 0, 1.29);
    for (let i = 0; i < 4; i++) line(cos((i * PI) / 2) * 0.546, 1.29 + sin((i * PI) / 2) * 0.546, 0, 0.2, 0.047, 0.05, (i * PI) / 2, white);
    line(0, 0.026, 0, 0.67, 0.04, 0.5);
  } else if (type === 'slide') {
    for (const s of [-1, 1]) {
      box(o, navy, 0, 1.71, s * 0.746, 0.61, 0.77, 0.193);
      line(-0.316, 1.68, s * 0.746, 0.04, 0.52, 0.11);
      line(0, 2.12, s * 0.746, 0.11, 0.21, 0.068);
    }
    box(o, carbon, 0, 1.76, 0, 0.28, 0.24, 1.82);
    line(0, 1.44, 0, 0.166, 0.13, 1.85);
    line(0, 1.33, 0, 0.135, 0.049, 1.85, 0, white);
    for (let j = 0; j < 2; j++) for (const s of [-1, 1]) line(s * 0.128, 1.69 + j * 0.21, 0.92, 0.35, 0.08, 0.063, s * 0.58);
  } else if (type === 'jump') {
    box(o, navy, 0, 0.252, 0, 0.59, 0.45, 1.86);
    line(0, 0.451, 0, 0.618, 0.092, 1.94);
    line(0, 0.528, 0, 0.534, 0.044, 1.88, 0, white);
    for (let i = 0; i < 6; i++) line(-0.301, 0.218, -0.74 + 0.289 * i, 0.039, 0.226, 0.138);
    for (const s of [-1, 1]) line(s * 0.117, 0.263, 0.954, 0.31, 0.069, 0.061, -s * 0.59);
  } else {
    shape(
      o,
      carbon,
      [
        [0, 0.44, 0.84],
        [0.28, 0.35, 0.76],
        [1.73, 0.27, 0.54],
        [2.25, 0.12, 0.43],
      ],
      6
    );
    for (const s of [-1, 1]) {
      line(s * 0.196, 1.09, 0.75, 0.051, 2, 0.04, s * 0.064);
      line(-0.31, 1.08, s * 0.29, 0.064, 1.98, 0.09, -0.107);
    }
    line(0, 2.27, 0, 0.18, 0.07, 0.87);
  }
  batch(o);
  const aura = lightSpot(o, color, 0, type === 'jump' ? 0.49 : type === 'slide' ? 1.56 : 1.26, type === 'shoot' ? 0.43 : 0.95, 1.94, 0.52);
  return { o, core, aura };
}
function particles(scene) {
  const sparks = new T.InstancedMesh(cube, mat(white, false), 64);
  const d = new T.Object3D(),
    color = new T.Color();
  sparks.frustumCulled = false;
  scene.add(sparks);
  return (time, p, burst, fever, low, menu, shoot) => {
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
      const u = (time * 1.72 + i * 0.618) % 1;
      put(
        p.x - u * (fever ? 5 : 3),
        0.05 + 0.47 * u * (1 + sin(493 * i)) + 0.15 * cos(i),
        p.z + 0.27 * cos(i * 788),
        (0.095 + 0.16 * u) * (1 - u),
        0.02 * (1 - u),
        -0.18,
        i % 2 ? white : fever ? glow : red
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
          0.75 + r * sin(a) + u * 0.63,
          p.z + sin(i) * u * 1.64,
          0.27 * (1 - u),
          0.076 * (1 - u),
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
export function createScene(canvas) {
  const gl = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 80);
  const sun = add(scene, new T.DirectionalLight(0xfff0de, 2.38), 3, 5, 3);
  add(scene, new T.HemisphereLight(0xcbf7ff, 0xa7bbe9, 1.82));
  add(scene, new T.DirectionalLight(0x74fffc, 3.54), -2, 3, -4);
  const hero = runner(scene),
    road = highway(scene),
    spark = particles(scene),
    pool = new Map();
  const v = new T.Vector3();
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
  let W, H, R;
  return function draw({
    time = 0,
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
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    // Keep fragment workload bounded on high-DPI Android screens.
    const r = Math.min(devicePixelRatio, low ? 0.85 : 1.6, Math.sqrt((low ? 235000 : 1500000) / (w * h)));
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
    const height = vertical ? Math.max(7.5, 3.78 / aspect) : menu ? Math.max(3.71, 3.78 / aspect) : Math.max(8.2, 6.51 / aspect);
    const width = height * aspect,
      playerX = width * (vertical ? 0.07 : menu ? 0.18 : -0.27);
    const alpha = menu ? 0.135 : Math.min(0.69, 0.04 * lift * (reduced ? 0 : 1) + 0.042 * height),
      beta = menu ? 0.065 : Math.min(0.087, 0.95 / width);
    camera.left = -width / 2;
    camera.right = width / 2;
    camera.top = height / 2;
    camera.bottom = -height / 2;
    camera.updateProjectionMatrix();
    const cy = (height * (vertical ? 0.075 : menu ? 0.308 : 0.248)) / cos(alpha);
    camera.position.set(-sin(beta) * 25, cy + Math.tan(alpha) * 25, cos(beta) * 25);
    camera.lookAt(0, cy, 0);
    camera.updateMatrixWorld();
    const p = hero.root.position;
    p.set(playerX, 0, (lane - 1) * pitch);
    pad.visible = !menu;
    pad.position.set(p.x, 0.02, p.z);
    hero.pose(time, action, age, Math.max(duration || 0, 0.28), menu);
    road(roadTime * (menu ? 0.73 : reduced ? 0.5 : 1), playerX, p.z, p.y);
    spark(time, p, hit && !reduced ? age : 1, fever && !dim, low, menu, action === 'shoot');
    flash.visible = action === 'shoot' && age < 0.2 && !dim;
    flash.position.set(p.x + 1.09, p.y + 0.51, p.z + 0.22);
    flash.material.opacity = Math.max(0, 1 - age * 5);
    ray.visible = action === 'shoot' && age < 0.126;
    ray.position.set(p.x + 1.46, p.y + 0.5, p.z + 0.22);
    ray.scale.y = Math.max(0.012, 0.097 - age * 0.6);
    blaze.visible = fever && !dim && !low;
    blaze.position.set(p.x - 0.64, p.y + 0.31, p.z - 0.41);
    sun.intensity = 2.04 + Math.min(1.42, 0.38 * light + (!dim ? pulse * 0.54 : 0));
    const marks = [];
    pool.forEach(bin => bin.forEach(({ o }) => (o.visible = false)));
    for (const e of menu ? [] : events) {
      const dt = e.time - time;
      if (e.done || dt > (e.lead || 1.8) || dt < -0.4) continue;
      if (!pool.has(e.type)) continue;
      const bin = pool.get(e.type);
      let item = bin.find(m => !m.o.visible);
      if (!item) {
        item = hazard(scene, e.type);
        bin.push(item);
      }
      const { o, core, aura } = item;
      aura.visible = !low && !dim;
      aura.material.opacity = 0.35 + 0.26 * pulse;
      const layer = e.lane + (e.type === 'left' ? 1 : e.type === 'right' ? -1 : 0);
      o.visible = true;
      o.position.set(playerX + (dt * width * 0.77) / (e.lead || 1.8), 0, (layer - 1) * pitch);
      if (core) {
        core.rotation.y = time * 4.4;
        core.scale.setScalar(1 + (dim ? 0 : pulse * 0.3));
      }
      v.copy(o.position);
      v.y = { jump: 1.55, slide: 2.41, shoot: 2.15, left: 2.53, right: 2.53 }[e.type];
      v.project(camera);
      marks.push({ event: e, x: ((1 + v.x) * w) / 2, y: ((1 - v.y) * h) / 2 });
    }
    gl.render(scene, camera);
    return marks;
  };
}
