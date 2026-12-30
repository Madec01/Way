import * as T from './three.js';
// Three displays share a dynamic texture. The bezel, breakers, grips, shaft
// and buttons are solid Blender meshes with a separate depth pass.
export function instruments(models) {
  const scene = new T.Scene(),
    lens = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
  lens.position.z = 4;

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
  // Twin throttle levers are passive mechanical indicators of the bass envelope.
  const lever = new T.Group();
  const arm = new T.Mesh(new T.BoxGeometry(0.021, 0.19, 0.021), new T.MeshPhongMaterial({ color: 0x7087aa }));
  const grip = new T.Mesh(new T.BoxGeometry(0.055, 0.058, 0.047), new T.MeshPhongMaterial({ color: 0xffae51 }));
  grip.position.y = 0.095;
  lever.add(arm, grip);
  const levers = [lever, lever.clone()];
  levers.forEach((m, i) => {
    m.position.set(i ? 0.298 : -0.298, -0.86, 0.52);
    root.add(m);
  });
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
    white = '#eaffff';
  function text(s, x, y, size, color = white) {
    c.font = 'bold ' + size + 'px monospace';
    c.fillStyle = color;
    c.fillText(s, x, y);
  }
  function rect(x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  let last = -1;
  function paint(game, t, path, portrait) {
    rect(0, 0, 960, 160, '#02101b');
    for (let i = 0; i < 960; i += 20) rect(i, 0, 1, 160, '#103041');
    for (let j = 0; j < 160; j += 20) rect(0, j, 960, 1, '#103041');
    const stats = game.feedback;
    const percent = x => Math.round(x * 100) + '%';
    text(game.settings?.zen ? 'ALTITUDE' : 'PRÉCISION', 14, 30, 22, blue);
    text(game.settings?.zen ? Math.round(128 + path.y) + ' m' : percent(stats.accuracy), 180, 32, 28, white);
    for (const [j, id] of ['bass', 'synth'].entries()) {
      const amp = game.chart.mix[id][Math.max(0, Math.floor(t * 20))] ?? 0;
      text(j ? 'SYN' : 'BAS', 12, 78 + 49 * j, 23);
      for (let i = 0; i < 18; i++)
        rect(69 + i * 13, 55 + 49 * j, 10, 26, i <= 2 + amp * 0.15 ? (i > 13 ? amber : blue) : '#1b3945');
    }
    c.save();
    c.beginPath();
    c.rect(325, 4, 310, 152);
    c.clip();
    c.translate(480, 79);
    c.rotate(path.roll - game.bank * 0.35);
    c.translate(0, game.pitch * 105 + Math.sin(path.pitch) * 30);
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

    if (portrait) c.restore();
    text('RÉSONANCE', 653, 33, 23, amber);
    text(percent(stats.power), 835, 33, 25);
    for (let i = 0; i < 20; i++) rect(653 + i * 14, 49, 11, 26, i < stats.power * 20 ? amber : '#41323a');
    text('VOL', 653, 112, 25, blue);
    text(percent(stats.progress), 835, 112, 26);
    rect(653, 128, 280, 8, '#1b3945');
    rect(653, 128, 280 * stats.progress, 8, blue);
    atlas.needsUpdate = true;
  }
  separateVisor();
  return {
    draw(renderer, game, t, aspect, path, light) {
      if (!game.cockpit) return;
      for (const frame of visor) {
        frame.scale.y = Math.min(1, aspect * 0.67);
        frame.position.y = 1 - frame.scale.y;
      }

      const narrow = Math.min(1, aspect / 1.45);
      root.scale.set(1, 0.46 + 0.38 * narrow, 1);
      root.position.y = -1 + root.scale.y;
      yoke.scale.set(1, Math.min(1.23, aspect / 2 / root.scale.y), 1);
      pivot.scale.x = 1 / Math.max(1, aspect / 1.8);
      pivot.rotation.z = -game.bank * 0.91;
      pivot.position.y = -0.934 - game.pitch * 0.26;
      pivot.position.x = game.bank * 0.046;

      flash.position.set(0, -0.32, 1.3);
      flash.color.copy(light.color);
      flash.intensity = light.intensity * 0.012;
      fill.intensity = 1.2 + game.feedback.power;
      for (const lever of levers)
        lever.rotation.x = 0.8 - 0.015 * (game.chart.mix.bass[Math.floor(t * 20)] ?? 0) - game.feedback.power * 0.22;
      if (Math.abs(t - last) > 0.05) {
        paint(game, t, path, aspect < 1);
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
