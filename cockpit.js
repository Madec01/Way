import * as T from './three.js';
import { rollAt, flightLine } from './aviation.js';
import { pilotTarget } from './pilot-chart.js';
import { pods } from './deck-pods.js';
import { pods as dualPods } from './dual-pods.js';

const accents = { tap: 0x379bff, flow: 0xb467ff, cut: 0xff393e, hold: 0xffb335 };
// Solid portions and status lights are batched per mechanical joint, sharing
// geometry between stations. Only the phosphor color is different per thumb.
function makeStations(scene, dual) {
  const geometry = dual ? dualPods : pods;
  const metals = [0x23293d, 0x596685, 0x9cb3c8, 0x0d1020, 0xbc7348, 0xffffff, 0xffc570].map(c => new T.Color(c));
  const hull = new T.MeshPhongMaterial({ vertexColors: true, specular: 0x575560, shininess: 27 });
  const template = new T.Group();
  for (const [name, [vertices, indices, mat]] of Object.entries(geometry)) {
    const joint = new T.Group();
    joint.name = name;
    for (const glow of [false, true]) {
      const pos = [],
        tints = [];
      for (let i = 0; i < indices.length; i++) {
        const color = mat[Math.floor(i / 3)];
        if ((color === 5) !== glow) continue;
        const j = indices[i] * 3;
        pos.push(vertices[j] * 0.001, vertices[j + 1] * 0.001, vertices[j + 2] * 0.001);
        metals[color].toArray(tints, tints.length);
      }
      if (!pos.length) continue;
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      geo.setAttribute('color', new T.Float32BufferAttribute(tints, 3));
      geo.computeVertexNormals();
      joint.add(new T.Mesh(geo, hull));
      joint.children.at(-1).userData.glow = glow;
    }
    template.add(joint);
  }
  const both = [-1, 1].map(side => {
    const station = template.clone();
    const light = new T.MeshBasicMaterial();
    station.traverse(o => {
      if (o.userData.glow) o.material = light;
    });
    scene.add(station);
    const color = new T.Color();
    const white = new T.Color(0xffffff);
    const [, key, iris, power, grip] = station.children;
    const stick = new T.Group();
    const violet = new T.MeshBasicMaterial();
    if (dual) {
      stick.add(power, grip);
      scene.add(stick);
      stick.traverse(o => {
        if (o.userData.glow) o.material = violet;
      });
    }
    function animate(child, f) {
      const samples = geometry[child.name][3];
      const at = Math.min(24, Math.max(0, f * 24));
      const i = Math.floor(at),
        a = samples[i],
        b = samples[Math.min(i + 1, 24)],
        u = at - i;
      child.position.z = a[0] + u * (b[0] - a[0]);
      child.position.y = a[1] + u * (b[1] - a[1]);
      child.rotation.z = a[2] + u * (b[2] - a[2]);
      child.scale.x = child.scale.y = a[3] + u * (b[3] - a[3]);
    }
    return d => {
      const p = d?.pads[side];
      station.visible = !!p;
      if (!p) return;
      station.position.set((2 * p.x) / d.w - 1, 1 - (2 * p.y) / d.h, 1.48);
      station.scale.set((-side * 2 * p.r) / d.w, (2 * p.r) / d.h, 0.21);
      const depth = Math.max(p.lit, p.press);
      color.set(dual ? accents[p.bank ? 'tap' : 'hold'] : (accents[p.kind] ?? accents.tap));
      if (dual) {
        stick.position.set((2 * p.cx) / d.w - 1, 1 - (2 * p.cy) / d.h, 1.48);
        stick.scale.set((2 * p.r) / d.w, (2 * p.r) / d.h, 0.29);
        violet.color.set(p.note?.kind === 'flow' && p.lit > 0 ? 0xc892ff : 0x7771ac);
        animate(grip, (1 - p.dy) / 2);
        grip.position.x = p.dx * 0.56;
        grip.rotation.y = p.dx * 0.35;
        grip.rotation.x = p.dy * 0.28;
        if (p.bank) grip.rotation.z = -Math.PI / 2 - p.dx * 0.29;
        const active = p.note?.kind !== 'flow';
        light.color.set(0x465269).lerp(color, active ? 0.52 + 0.48 * depth : 0.38);
        animate(key, active ? p.press : 0);
        animate(iris, p.bank ? p.press : p.charge);
        return;
      }
      light.color
        .set(0x374051)
        .lerp(color, depth)
        .lerp(white, 0.45 * p.press);
      animate(key, p.press);
      animate(iris, 0.67 * p.lit + 0.33 * p.press);
      animate(power, 0.5 + 0.5 * (p.brake ? -1 : 1) * p.charge);
      key.rotation.x = p.dy * 0.23;
      key.rotation.y = side * p.dx * 0.23;
    };
  });
  return d => {
    for (const update of both) update(d);
  };
}

// Three displays share a dynamic texture. The bezel, breakers, grips, shaft
// and buttons are solid Blender meshes with a separate depth pass.
export function instruments(models) {
  const scene = new T.Scene(),
    lens = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
  lens.position.z = 4;
  let stations;
  const visor = [];
  // Detach the upper frame from the console for portrait. Their meshes
  // are batched together in the V50 asset, but they have opposite anchors.
  function separateVisor() {
    for (const mesh of panel.children) {
      if (!mesh.material?.vertexColors) continue;
      const src = mesh.geometry,
        pos = src.attributes.position;
      const upper = [],
        lower = [];
      for (let i = 0; i < pos.count; i += 3) (pos.getY(i) > 0 ? upper : lower).push(i, i + 1, i + 2);
      if (!upper.length) continue;
      const geo = src.clone();
      src.setIndex(lower);
      geo.setIndex(upper);
      const frame = new T.Mesh(geo, mesh.material);
      scene.add(frame);
      visor.push(frame);
    }
  }
  const root = new T.Group(),
    panel = models.Dashboard,
    yoke = models.Yoke;
  scene.add(root);
  root.add(panel);
  const pivot = new T.Group();
  pivot.add(yoke);
  root.add(pivot);
  pivot.position.set(0, -0.933, 0.87);
  const key = new T.DirectionalLight(0xffe6ce, 2.4);
  key.position.set(-2, 5, 1.3);
  const fill = new T.DirectionalLight(0x54b8ff, 1.4);
  fill.position.set(3, -1, 2);
  const flash = new T.PointLight(0xff5729, 0, 1.8);
  flash.position.set(0.56, 0.05, 1);
  scene.add(key, fill, flash, new T.HemisphereLight(0xbbd8ff, 0xa687bb, 1.55));
  const plate = document.createElement('canvas');
  plate.width = 960;
  plate.height = 160;
  const c = plate.getContext('2d');
  const atlas = new T.CanvasTexture(plate);
  atlas.colorSpace = T.SRGBColorSpace;
  atlas.generateMipmaps = false;
  atlas.minFilter = T.LinearFilter;
  const material = new T.MeshBasicMaterial({ map: atlas });
  for (const i of [-1, 0, 1]) {
    const geo = new T.PlaneGeometry(i ? 0.282 : 0.362, i ? 0.279 : 0.301);
    const a = geo.attributes.uv;
    for (let j = 0; j < a.count; j++) a.setX(j, (i + 1 + a.getX(j)) / 3);
    const m = new T.Mesh(geo, material);
    m.position.set(i * 0.502, i ? -0.695 : -0.572, 0.44);
    panel.add(m);
  }
  const blue = '#67efff',
    amber = '#ffba54',
    white = '#eaffff',
    red = '#ff5a52';
  function text(s, x, y, size, color = white) {
    c.font = 'bold ' + size + 'px monospace';
    c.fillStyle = color;
    c.fillText(s, x, y);
  }
  function rect(x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  function plot(x, y, r, color) {
    c.strokeStyle = color;
    c.lineWidth = 2;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.stroke();
  }
  let last = -1;
  function paint(game, t, path) {
    rect(0, 0, 960, 160, '#02101b');
    for (let i = 0; i < 960; i += 20) rect(i, 0, 1, 160, '#103041');
    for (let j = 0; j < 160; j += 20) rect(0, j, 960, 1, '#103041');
    const d = game.deck;
    const speed = d?.speed ?? Math.hypot(...['x', 'y', 'z'].map(k => path[k] - flightLine(t - 0.05, game.motion)[k])) * 72;
    const portrait = d && d.h > d.w;
    if (portrait) {
      c.save();
      c.translate(0, 51);
      c.scale(1, 0.63);
    }
    if (!d) text('THRUST', 14, 31, 24, blue);
    text(Math.round(speed) + ' KM/H', d && !portrait ? 171 : 160, 31, 24, amber);
    for (const [j, id] of ['bass', 'synth'].entries()) {
      const amp = game.chart.mix?.[id]?.[Math.max(0, Math.floor(t * 20))] ?? 0;
      if (!d || portrait) text(j ? 'SYN' : 'BAS', 12, 78 + 49 * j, 23);
      for (let i = 0; i < 18; i++)
        rect(
          d && !portrait ? 294 - i * 11 : 69 + i * 13,
          55 + 49 * j,
          d && !portrait ? 8 : 10,
          26,
          i <= 2 + amp * 0.15 ? (i > 13 ? amber : blue) : '#1b3945'
        );
    }
    if (portrait) c.restore();
    c.save();
    c.beginPath();
    c.rect(325, 4, 310, 152);
    c.clip();
    c.translate(480, 79);
    c.rotate((d?.roll ?? rollAt(t, game.motion)) - game.bank * 0.35);
    c.translate(0, game.pitch * 105 + Math.sin(path.pitch ?? 0) * 30);
    rect(-210, -210, 420, 210, '#064269');
    rect(-210, 0, 420, 210, '#482621');
    rect(-210, -1, 420, 3, white);
    for (let i = -5; i <= 5; i++) if (i) rect(i % 2 ? -21 : -40, i * 18, i % 2 ? 42 : 80, 2, blue);
    c.restore();
    rect(402, 76, 58, 5, amber);
    rect(500, 76, 58, 5, amber);
    rect(476, 75, 8, 8, amber);
    if (portrait) {
      c.save();
      c.scale(1, 0.6);
    }
    text('ALT ' + Math.round(128 + path.y), 338, 31, 22);
    text(Math.round(game.bank * 57) + '°', 545, 31, 22, amber);
    if (d) {
      if (portrait) {
        c.restore();
        c.save();
        c.translate(0, 49);
        c.scale(1, 0.63);
      }
      text('COMBO', 653, 34, 25, amber);
      text('×' + game.feedback.combo, 653, 93, 53);
      text(Math.max(0, game.chart.end - t).toFixed(1) + ' S', 653, 138, 25, blue);
      if (portrait) text(d.power < 0 ? 'FREIN' : 'PUSH', 819, 34, 22, white);
      const charge = Math.abs(d.power);
      for (let j = 0; j < 7; j++) {
        rect(portrait ? 827 : 804, 134 - j * 14, portrait ? 94 : 25, 10, j <= charge * 6 ? amber : '#41323a');
      }
      if (portrait) c.restore();
    } else {
      const next = game.chart.events[game.index];
      text(next?.weapon ? 'ARMED' : 'RADAR', 652, 30, 24, next?.weapon ? amber : blue);
      plot(737, 94, 49, blue);
      plot(737, 94, 26, '#247c9b');
      rect(734, 91, 7, 7, white);
      if (next) {
        const q = pilotTarget(next, t);
        const dx = q.x - game.vx,
          dy = q.y - game.vy,
          a = rollAt(t, game.motion);
        const k = 40 / Math.max(1, Math.hypot(dx, dy));
        rect(731 + (dx * Math.cos(a) - dy * Math.sin(a)) * k, 88 + (dy * Math.cos(a) + dx * Math.sin(a)) * k, 12, 12, amber);
      }
      text('HITS', 812, 40, 22, blue);
      text(String(game.hits).padStart(2, '0'), 815, 89, 44);
      text(String(Math.max(0, 60 - Math.max(t, 0)).toFixed(1)), 810, 140, 26, amber);
    }
    atlas.needsUpdate = true;
  }
  return {
    draw(renderer, game, t, aspect) {
      if (!game.cockpit) return;
      const d = game.deck;
      if (d && !stations) {
        stations = makeStations(scene, d.dual);
        yoke.visible = !d.dual;
        separateVisor();
      }
      for (const frame of visor) {
        frame.scale.y = Math.min(1, aspect * 0.67);
        frame.position.y = 1 - frame.scale.y;
      }
      stations?.(d);
      const narrow = Math.min(1, aspect / 1.45);
      root.scale.set(1, d ? (aspect < 1 ? 0.68 : 0.92) : 0.48 + 0.52 * narrow, 1);
      root.position.y = -1 + root.scale.y;
      yoke.scale.set(1, Math.min(1.23, aspect / 2 / root.scale.y), 1);
      pivot.scale.x = 1 / Math.max(1, aspect / 1.8);
      pivot.rotation.z = -game.bank * 0.91;
      pivot.position.y = -0.934 - game.pitch * 0.26;
      pivot.position.x = game.bank * 0.046;
      if (d) {
        const left = d.pads[-1],
          right = d.pads[1];
        const action = left?.press > right?.press ? left : right;
        flash.position.set(action === left ? -0.52 : 0.52, -0.65, 1.27);
        flash.color.set(accents[action?.kind] ?? accents.tap);
        flash.intensity = (action?.press ?? 0) * 0.62;
      } else flash.intensity = game.weaponDown ? 0.26 : 0;
      if (Math.abs(t - last) > 0.05) {
        paint(game, t, d?.route ?? flightLine(t, game.motion));
        last = t;
      }
      renderer.autoClear = false;
      renderer.clearDepth();
      renderer.render(scene, lens);
      renderer.autoClear = true;
    },
    dispose() {
      scene.traverse(m => {
        m.geometry?.dispose();
        m.material?.dispose();
      });
      atlas.dispose();
    },
  };
}
