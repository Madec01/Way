import * as T from './three.js';
import { rollAt, flightLine } from './aviation.js';
import { pilotTarget } from './pilot-chart.js';

// Three displays share a dynamic texture. The bezel, breakers, grips, shaft
// and buttons are solid Blender meshes with a separate depth pass.
export function instruments(models) {
  const scene = new T.Scene(),
    lens = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
  lens.position.z = 4;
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
    const speed = Math.hypot(...['x', 'y', 'z'].map(k => path[k] - flightLine(t - 0.05, game.motion)[k])) * 72;
    text('THRUST', 14, 31, 24, blue);
    text(Math.round(speed) + ' KM/H', 160, 31, 24, amber);
    for (const [j, id] of ['bass', 'synth'].entries()) {
      const amp = game.chart.mix[id][Math.max(0, Math.min(1200, Math.floor(t * 20)))];
      text(j ? 'SYN' : 'BAS', 12, 78 + 49 * j, 23);
      for (let i = 0; i < 18; i++)
        rect(69 + i * 13, 55 + 49 * j, 10, 26, i <= 2 + amp * 0.15 ? (i > 13 ? amber : blue) : '#1b3945');
    }
    c.save();
    c.beginPath();
    c.rect(325, 4, 310, 152);
    c.clip();
    c.translate(480, 79);
    c.rotate(rollAt(t, game.motion) - game.bank * 0.35);
    c.translate(0, game.pitch * 105 + Math.sin(path.pitch) * 30);
    rect(-210, -210, 420, 210, '#064269');
    rect(-210, 0, 420, 210, '#482621');
    rect(-210, -1, 420, 3, white);
    for (let i = -5; i <= 5; i++) if (i) rect(i % 2 ? -21 : -40, i * 18, i % 2 ? 42 : 80, 2, blue);
    c.restore();
    rect(402, 76, 58, 5, amber);
    rect(500, 76, 58, 5, amber);
    rect(476, 75, 8, 8, amber);
    text('ALT ' + Math.round(128 + path.y), 338, 31, 22);
    text(Math.round(game.bank * 57) + '°', 545, 31, 22, amber);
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
    atlas.needsUpdate = true;
  }
  return {
    draw(renderer, game, t, aspect) {
      if (!game.cockpit) return;
      const narrow = Math.min(1, aspect / 1.45);
      root.scale.set(1, 0.48 + 0.52 * narrow, 1);
      root.position.y = -1 + root.scale.y;
      yoke.scale.set(1, Math.min(1.23, aspect / 2 / root.scale.y), 1);
      pivot.scale.x = 1 / Math.max(1, aspect / 1.8);
      pivot.rotation.z = -game.bank * 0.91;
      pivot.position.y = -0.934 - game.pitch * 0.26;
      pivot.position.x = game.bank * 0.046;
      flash.intensity = game.weaponDown ? 0.26 : 0;
      if (Math.abs(t - last) > 0.05) {
        paint(game, t, flightLine(t, game.motion));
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
