import * as T from './three.js';
import { createScore } from './score100.js';
import { createVolcano } from './magma100.js';
import { calderaCue, frameCamera, landscape, smooth } from './caldera100.js';

export async function makeWorld(film, lite, query = new URLSearchParams()) {
  const web = new T.WebGLRenderer({ canvas: film, antialias: !lite, powerPreference: 'high-performance' });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(48, 1, 0.08, 165);
  scene.background = new T.Color(0x151d34);
  scene.fog = new T.FogExp2(0x29304d, 0.013);
  const [data, divas, volcano, terrain] = await Promise.all([
    fetch('tracks/myboy/sync.json').then(r => r.json()),
    query.has('mountainOnly') ? null : import('./divas100.js').then(m => m.createDivas(lite)),
    createVolcano(lite),
    landscape(scene, lite),
  ]);
  const score = createScore(data);
  volcano.mountain.position.set(3, -6, -38);
  volcano.mountain.scale.setScalar(1.4);
  scene.add(volcano.mountain);
  const hemi = new T.HemisphereLight(0xb4cdff, 0xfb6454, 1.3);
  const light = (color, x, y, z) => {
    const l = new T.DirectionalLight(color);
    l.position.set(x, y, z);
    scene.add(l);
    return l;
  };
  const key = light(0xffd9c3, 5, 8, 7),
    rim = light(0xff9560, 1, 3, -6),
    edge = light(0x87baff, -7, 4, 0);
  const core = new T.PointLight(0xff491b, 46, 22);
  core.position.set(0, 2, 2);
  scene.add(hemi, core);
  if (divas)
    divas.actors.forEach((a, i) => {
      a.position.set(
        ...[
          [-6, 0, 0],
          [6, 0.1, -2],
          [-1.85, 1.3, -10],
        ][i]
      );
      a.rotation.y = [0.66, -0.75, 0.24][i];
      scene.add(a);
    });
  const glint = new T.PointLight(0xff9a68, 0, 4);
  scene.add(glint);
  function paint(t, mode, gain, aspect, turn=0) {
    const s = score(t);
    s.fire = !query.has('noFire');
    film.style.filter = gain === 1 ? 'none' : 'brightness(' + (0.5 + 0.5 * gain) + ')';
    frameCamera(camera, Number(query.get('camera') ?? t), aspect, mode);
    camera.rotateZ(turn);
    const cue = calderaCue(t);
    const { blast, front, aurora } = cue;
    const awake = 0.05 + 0.95 * smooth(8, 12, t),
      flare = blast*1.6 + front*.48 + smooth(162.6, 164, t) * (1 - smooth(185, 196, t));
    edge.color.setRGB(.24+.27*aurora, .49-.29*aurora, 1);
    rim.color.setRGB(1,.31+.19*blast,.11+.12*front);
    key.intensity = awake * (1.44 + s.lead * 0.45);
    hemi.intensity = 0.18 + 0.87 * awake + 0.24 * s.strings;
    edge.intensity = 0.28 + 0.95 * awake + 0.41 * s.synth + aurora*.77;
    rim.intensity = (0.3 + 1.1 * awake + 3 * s.pressure + 3 * flare) * gain;
    core.intensity = gain * (3 + 12 * awake + 42 * s.pressure + 22 * s.bass + 14 * s.kick + 45 * flare);
    scene.fog.density = 0.01 + 0.002 * s.air - .004*blast;
    const tear = smooth(196.5, 198.03, t);
    glint.position.set(-4.83, 8.52 - tear * 3.65, 0.43);
    glint.intensity = 0.52 * Math.sin(Math.PI * tear);
    terrain(t, s, cue);
    volcano.update(t, s);
    if (divas) {
      divas.actors[1].position.y = 0.1 - 11 * (1 - smooth(42.7, 45.1, t));
      divas.actors[2].position.y = 1.3 - 12 * (1 - smooth(65, 70, t));
      divas.actors[1].visible = t > 42.7;
      divas.actors[2].visible = t > 65;
      divas.update(t, s);
    }
    web.render(scene, camera);
    return s;
  }
  return { web, scene, camera, score, paint };
}

// The game owns playback. Only draw the background here, at the same
// absolute timestamp as the orbs, including practice and short excerpts.
export async function backdrop(lite) {
  const film = document.getElementById('calderaScene');
  const { web, paint } = await makeWorld(film, lite);
  let last = -Infinity;
  return (ctx, w, h, t, mode, limited, monitor, turn) => {
    const scale = Math.min(1.45, Math.sqrt((lite || limited ? 175000 : 500000) / (w * h)));
    const width = Math.round(w * scale),
      height = Math.round(h * scale);
    ctx.clearRect(0, 0, w, h);
    if (film.width !== width || film.height !== height) web.setSize(width, height, false);
    else if (!monitor && t >= last && t - last < (limited || lite ? 0.031 : 0.015)) return;
    last = t;
    paint(Math.max(0, Math.min(202.56, t)), mode, Number(localStorage.riftGlow100 || 85) / 85, w / h, turn);
    if (monitor) ctx.drawImage(film, 0, 0, w, h);
  };
}
