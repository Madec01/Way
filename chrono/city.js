import {instruments} from '../accents.js';
import * as T from '../three.js';
import { Batch } from './sculpt.js';
import { hero } from './hero.js';
import { enemy } from './enemies.js';
import { cues } from './run.js';
const tau = Math.PI * 2,
  clamp = x => Math.max(0, Math.min(1, x));
const gold = 0xffc674,
  aqua = 0x5dfaff,
  purple = 0xdc81ff;
function skyline(after) {
  const c = document.createElement('canvas');
  c.width = 2048;
  c.height = 1024;
  const a = c.getContext('2d');
  let seed = 42;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const sky = a.createLinearGradient(0, 0, 0, 1024);
  (after ? ['#211445', '#ce415c', '#ffbe65', '#47205e'] : ['#09092b', '#3e2865', '#fb6380', '#1b285f']).forEach((col, i) =>
    sky.addColorStop([0, 0.31, 0.59, 1][i], col)
  );
  a.fillStyle = sky;
  a.fillRect(0, 0, 2048, 1024);
  for (let i = 0; i < 850; i++) {
    a.fillStyle = '#ffdeea99';
    a.fillRect(rand() * 2048, rand() * 510, rand() * 3, 2);
  }
  for (let i = 0; i < 80; i++) {
    a.fillStyle = '#ffc1b817';
    a.fillRect(rand() * 2048, rand() * 420 + 120, rand() * 410, rand() * 13);
  }
  for (let layer = 0; layer < 3; layer++) {
    for (let x = -15; x < 2048; ) {
      const w = 24 + rand() * 72,
        y = 310 + layer * 115 + rand() * 290;
      a.fillStyle = ['#773568', '#3b285e', '#191638'][layer];
      a.fillRect(x, y, w, 1024);
      a.fillRect(x + w * 0.2, y - 22, w * 0.6, 25);
      a.fillRect(x + w * 0.43, y - 100, 2, 100);
      a.fillStyle = '#ffbc98';
      a.fillRect(x + w * 0.43, y - 101, 4, 4);
      for (let i = x + 4; i < x + w - 5; i += 8)
        for (let j = y + 10; j < 1024; j += 13) {
          if (rand() < 0.52) continue;
          a.fillStyle = rand() < 0.25 ? '#ffd18d99' : '#96caff77';
          a.fillRect(i, j, 4, 6);
        }
      x += w + rand() * 18;
    }
  }
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}
export function chronoWorld(surface, ctx, beats) {
  const canvas = document.createElement('canvas');
  const lite = localStorage.riftGraphics === 'lite';
  const renderer = new T.WebGLRenderer({ canvas, antialias: !lite });
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
  surface.before(canvas);
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-8, 8, 4, -4, 0.1, 80),
    b = new Batch(scene);
  const skies = [skyline(false), skyline(true)];
  const light = new T.DirectionalLight(0xffe6be, 2.1);
  light.position.set(-4, 8, 5);
  scene.add(light, new T.HemisphereLight(0xddeaff, 0x9278ad, 1.65));
  const effects = new T.PointLight(0x5affff, 5, 6);
  scene.add(effects);
  const box = (x, y, z, w, h, d, c, lit = 0, r = 0) => b.draw('box', c, x, y, z, w, h, d, r, 0, 0, lit);
  function draw(game, t, w, h) {
    const width = Math.max(11, Math.min(21, (8.7 * w) / h)),
      unit = w / width;
    const y0 = h * (w > h ? 0.687 : 0.59),
      origin = w * 0.255;
    const ratio = Math.min(devicePixelRatio, lite ? 1 : 1.55, 1680 / Math.max(w, h));
    if (canvas.width !== Math.floor(w * ratio) || canvas.height !== Math.floor(h * ratio))
      renderer.setSize(w * ratio, h * ratio, false);
    camera.left = -origin / unit;
    camera.right = (w - origin) / unit;
    camera.top = y0 / unit;
    camera.bottom = (y0 - h) / unit;
    camera.position.set(0, 2, 25);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    const drop = t >= 22.49,
      parts = instruments(t), beat = Math.max(...parts, .36*Math.exp(-7 * (t - (beats.findLast(v => v <= t) ?? -10)))),
      sun = drop ? gold : 0xff86ab;
    const sky = skies[+drop];
    scene.background = sky;
    sky.repeat.set(Math.min(0.86, (w / h) * 0.39), Math.min(1, (h / w) * 2));
    sky.offset.set(0.12 - 0.003 * t, 0);
    b.reset();
    const speed = 7.6,
      scroll = t * speed;
    // The clock opens above the skyline at the first drop.
    const cx = width * 0.32,
      cy = 2.9 + clamp((t - 16) / 7) * 0.8;
    b.push(cx, cy, -10, t * 0.19 + parts[2]*.035, 0, 0, 1.02 + beat * 0.014);
    b.draw('disc', drop ? 0xffe5a5 : 0x241439, 0, 0, 0, 3.8, 3.8, 0.12, 0, 0, 0, 1);
    for (const r of [3.95, 4.35, 5.25]) b.draw('thin', sun, 0, 0, 0.1, r, r, 0.1, 0, 0, 0, 1);
    for (let j = 0; j < 48; j++) {
      const u = (j * tau) / 48;
      box(Math.cos(u) * 2.34, Math.sin(u) * 2.34, 0, 0.025, j % 4 ? 0.13 : 0.39, 0.1, sun, 1, u + Math.PI / 2);
    }
    for (const [angle, len] of [
      [t * 0.57, 1.66],
      [-t * 0.2, 0.99],
    ]) {
      box(
        (-Math.sin(angle) * len) / 2,
        (Math.cos(angle) * len) / 2,
        0.12,
        0.064,
        len,
        0.04,
        drop ? 0xb14342 : gold,
        1,
        angle
      );
    }
    b.draw('gem', drop ? 0xe05447 : gold, 0, 0, 0.2, 0.46, 0.74, 0.1, 0, t * 0.4, 0, 1);
    b.pop();
    for (let i = -3; i < 6; i++) {
      const ix = i + Math.floor((scroll * 0.37) / 4.2),
        x = ix * 4.2 - scroll * 0.37;
      const y = Math.sin(ix * 8.6) * 1.25 + 0.8;
      box(x, y - 3, -6, 2.7, 6, 2.3, 0x1e1b40);
      for (let j = 0; j < 3; j++) {
        box(x, y + j * 0.4, -6, 2 - j * 0.57, 0.39, 1.9, 0x392655);
        box(x, y + j * 0.4 + 0.2, -6, 2.65 - j * 0.62, 0.055, 2.1, ix % 2 ? purple : sun, 1);
      }
      box(x, y + 1.6, -6, 0.04, 1.2, 0.04, 0xd66a98);
      for (let j = 0; j < 7; j++) box(x - 1 + j * 0.31, y - 0.9, -4.8, 0.063, 1.48, 0.06, j % 3 ? 0x584168 : 0xff8476, 1);
    }
    for (let i = -4; i < 9; i++) {
      const x = i * 2.7 - (scroll % 2.7);
      box(x, -0.25, 0, 2.68, 0.46, 2.4, 0x32304e);
      box(x, -1.7, -0.1, 2.64, 2.63, 2.4, 0x100f27);
      box(x, -0.19, 1.23, 2.55, 0.035, 0.02, drop ? gold : aqua, 1);
      box(x, -1.25, 1.18, 0.19, 2, 0.22, 0x514061);
      for (let j = 0; j < 2; j++) box(x - 0.63 + j * 1.26, -1.04, 1.15, 0.095, 1.78, 0.14, 0x362b4f, 0, j ? -0.72 : 0.72);
      b.draw('gem', gold, x, -0.62, 1.36, 0.135, 0.24, 0.14, 0, 0, 0, 1);
      // Ribbed pylons framing the approach to the glass.
      if (t > 9 && t < 22.49 && i % 2 === 0) {
        const px = x + (Math.floor(scroll / 2.7) % 2) * 2.7;
        box(px, 3.55, -2.5, 0.51, 8, 0.52, 0x18152c);
        box(px, 3.55, -2.21, 0.06, 7, 0.06, purple, 1);
        for (const s of [-1, 1]) box(px + s, 4.9, -2.5, 0.36, 3.2, 0.48, 0x39314d, 0, -s * 0.75);
        box(px, 5.9, -2.5, 5.42, 0.25, 0.6, 0x51446a);
      }
    }
    const age = k => t - (game.action[k] ?? -20),
      last = game.last,
      dt = t - (last?.at ?? -30);
    const held = game.notes.find(n => n.started != null && n.started === game.action.jump);
    const duration = held && held.result !== 'Manqué' ? held.hold : 0.7;
    const u = clamp(age('jump') / duration);
    const slide = clamp(Math.min(age('slide') * 14, (0.58 - age('slide')) * 10));
    const y = Math.sin(Math.PI * u) * (duration > 1 ? 2.16 : 1.48) * (1 - slide);
    const dash = Math.sin(Math.PI * clamp(age('dash') / 0.42)),
      burst = clamp(1 - age('rift') / 1.2);
    const p = {
      x: dash * 1.24,
      y,
      vx: 6.2,
      vy: Math.cos(u * Math.PI) * 6,
      anim: t,
      ground: y < 0.025,
      lean: 0,
      hurt: last?.result === 'Manqué' ? 0.3 - dt : 0,
      land: 0.135 - (age('jump') - duration),
      attack: 0.35 - age('blade'),
      crouch: slide,
      dash: dash * 0.2,
      plunge: slide > 0 && u < 1,
    };
    if (age('jump') < duration) p.land = 0;
    effects.position.set(p.x, 1, 1.8);
    effects.intensity = 3 + beat * 2 + burst * 34;
    b.draw('disc', 0x090719, 0, 0.02, 0, 1.58, 0.85, 0.05, 0, 0, Math.PI / 2, 2);
    const pose = { p, time: t, levels: {}, flow: Math.min(100, game.combo * 15), cast: burst > 0.62 };
    if (dash > 0.1 || burst > 0.01 || game.combo >= 4) {
      b.echo = true;
      for (let i = 2; i >= 1; i--) {
        b.push(-i * (0.5 + burst * 0.68 + dash * 0.35), 0.05 * i, -0.28 * i, 0, 0, 0, 0.95);
        hero(b, { ...pose, time: t - i * 0.07, p: { ...p, anim: t - i * 0.07 } }, false);
        b.pop();
      }
    }
    b.echo = false;
    hero(b, pose, false);
    ctx.clearRect(0, 0, w, h);
    for (const n of game.notes) {
      const left = n.time - t;
      if (left > 3 || left < -1.6) continue;
      const x = left * speed,
        good = n.result && n.result !== 'Manqué';
      if (n.kind === 'jump') {
        for (let j = 0; j < 3; j++) b.draw('spike', 0xff544b, x + 1.52 + j * 0.46, 0.34, 0, 0.45, 0.72, 0.44, 0, 0, 0, 1);
        for (let j = 1; j <= 7; j++) {
          const f = j / 8;
          if (x + f * speed * (n.hold || 0.7) < -0.2) continue;
          b.draw(
            'gem',
            aqua,
            x + f * speed * (n.hold || 0.7),
            0.65 + Math.sin(f * Math.PI) * (n.hold ? 2.16 : 1.48),
            0,
            0.19,
            0.3,
            0.2,
            0,
            t * 4,
            0,
            1
          );
        }
      } else if (!good || n.kind === 'slide') {
        if (n.kind === 'blade')
          enemy(b, { x: x + 0.86, y: 0, type: drop ? 'specter' : 'sword', phase: t, warn: left < 0.45 });
        if (n.kind === 'slide') {
          box(x + 1.24, 2.35, 0, 1.64, 2.74, 0.64, 0x351938);
          for (let j = 0; j < 4; j++) box(x + 1.24, 1.08 + j * 0.31, 0.38, 1.69, 0.062, 0.1, 0x63ffc2, 1);
        }
        if (n.kind === 'dash' || n.kind === 'rift') {
          const c = n.kind === 'rift' ? gold : purple;
          for (let j = 0; j < 7; j++) b.draw('gem', c, x + 0.94, j * 0.55, 0, 0.34, 0.97, 0.56, 0, t, 0, 1);
          box(x + 0.94, 2, -0.4, 0.62, 5, 0.3, 0x4c2854);
        }
      }
      if (!n.result && left >= -0.235 && !n.started) {
        const px = origin + Math.max(0, x) * unit,
          py = y0 - unit * 2.53;
        const [icon, , color] = cues[n.kind];
        ctx.save();
        ctx.translate(px, py);
        ctx.fillStyle = '#100d26ef';
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 17, 0, tau);
        ctx.fill();
        ctx.stroke();
        ctx.font = 'bold 22px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = color;
        ctx.fillText(icon, 0, 7);
        ctx.restore();
      }
    }
    if (dt >= 0 && dt < 0.65) {
      const c = last.result === 'Manqué' ? 0xff4060 : burst ? gold : aqua;
      b.draw('thin', c, 0, 1, 0.85, dt * 8 + 0.4, dt * 8 + 0.4, 0.1, 0, 0, 0, 1);
      for (let j = 0; j < (burst ? 64 : 16); j++) {
        const a = j * 2.4,
          r = dt * (4 + (j % 7));
        b.draw(
          'gem',
          j % 3 ? c : gold,
          0.7 + r * Math.cos(a) - dt,
          1 + r * Math.sin(a) - dt * dt * 3,
          0.5,
          0.1,
          0.33,
          0.13,
          a + t * 5,
          0,
          0,
          1
        );
      }
    }
    // Fractured hourglass, then a final arch at the end of the run.
    if (t >= 22.49 && t < 23.55) {
      const a = t - 22.49;
      for (let j = 0; j < (lite ? 34 : 66); j++) {
        const s = j * 2.39;
        b.draw(
          'gem',
          j % 3 ? 0xffdc92 : 0x9ceeff,
          Math.cos(s) * a * (6 + (j % 11)) + 0.4,
          1.7 + Math.sin(s) * a * 7 - a * a * 3,
          -0.6 - (j % 4),
          0.21 * (1 - a * 0.85),
          0.71 * (1 - a * 0.85),
          0.08,
          s + t * 4,
          t * 2,
          0,
          1
        );
      }
    }
    if (t > 26.6) {
      const x = (29.83 - t) * speed;
      for (let j = 0; j < 3; j++)
        b.draw('ring', j === 1 ? gold : aqua, x + j * 0.33, 1.03, -0.52, 4.7, 5.3, 0.73, 0, 1.15, 0, 1);
    }
    b.flush();
    renderer.render(scene, camera);
    hud(ctx, w, h, game, t, origin, y0, dt);
  }
  return {
    draw,
    dispose() {
      for (const m of Object.values(b.buckets)) {
        m.dispose();
        m.geometry.dispose();
        m.material.dispose();
      }
      for (const s of skies) s.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
function hud(c, w, h, g, t, x, y, dt) {
  const n = g.next(),
    r = Math.max(22, Math.min(32, h * 0.068));
  c.save();
  c.textAlign = 'center';
  c.shadowColor = '#08041f';
  c.shadowBlur = 6;
  const target = g.next();
  if (target && target.time - t < 1.6 && !target.started) {
    const left = clamp((target.time - t) / 1.6);
    c.lineWidth = 2;
    c.strokeStyle = cues[target.kind][2];
    c.beginPath();
    c.arc(x, y - 2.53 * (w / Math.max(11, Math.min(21, (8.7 * w) / h))), 20 + left * 8, 0, tau);
    c.stroke();
  }
  c.strokeStyle = '#ffeca599';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(x - 9, y + 8);
  c.lineTo(x, y + 15);
  c.lineTo(x + 9, y + 8);
  c.stroke();
  for (const s of [-1, 1]) {
    const near =
      n && n.time - t < 1.6 && (n.kind === 'rift' || (s < 0 ? ['jump', 'slide'] : ['blade', 'dash']).includes(n.kind));
    const [icon, name, color] = cues[near ? n.kind : s < 0 ? 'jump' : 'blade'];
    const px = s < 0 ? Math.max(47, w * 0.105) : w - Math.max(47, w * 0.105),
      py = h - r - 17;
    c.globalAlpha = near ? 1 : 0.47;
    c.strokeStyle = color;
    c.fillStyle = '#0a0927ee';
    c.beginPath();
    c.arc(px, py, r, 0, tau);
    c.fill();
    c.stroke();
    if (near) {
      const k = n.started != null ? 1 - clamp((t - n.started) / n.hold) : clamp((n.time - t) / 1.6);
      c.beginPath();
      c.arc(px, py, r + 4 + k * 14, -Math.PI / 2, tau * (1 - k) - Math.PI / 2);
      c.strokeStyle = '#fff';
      c.lineWidth = 3;
      c.stroke();
    }
    c.font = 'bold 27px sans-serif';
    c.fillStyle = color;
    c.fillText(icon, px, py + 8);
    c.font = 'bold italic 15px Barlow,sans-serif';
    c.fillStyle = '#fff';
    c.fillText((near && n.hold ? 'Maintiens' : name).toUpperCase(), px, py - r - 12);
  }
  c.globalAlpha = 1;
  c.fillStyle = '#fff';
  c.font = 'bold italic 18px Barlow,sans-serif';
  if (n?.started != null) {
    if (n.regrip) {
      c.fillStyle = '#fff';
      c.fillText('REPRENDS À GAUCHE', w / 2, h - 48);
    }
    c.fillStyle = '#061127';
    c.fillRect(w * 0.35, h - 39, w * 0.3, 7);
    c.fillStyle = '#63ffee';
    c.fillRect(w * 0.35, h - 39, w * 0.3 * clamp((t - n.started) / n.hold), 7);
  } else if (dt >= 0 && dt < 0.55) c.fillText(g.last.result.toUpperCase(), w / 2, h - 32);
  else if (t < 0) c.fillText('BOSS 1   /   ' + Math.ceil(-t), w / 2, h - 32);
  else if (n?.kind === 'rift' && n.time - t < 1.2) c.fillText('FRAPPE DES DEUX CÔTÉS', w / 2, h - 32);
  c.restore();
}
