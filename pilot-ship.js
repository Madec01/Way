// ALION • rear three-quarter view. Low-poly hull in body coordinates
// (starboard, up, forward). Both the preview and the race use this mesh.
const vertices = [],
  panels = [];
function point(x, y, z) {
  vertices.push({ x, y, z, screenX: 0, screenY: 0, depth: 0 });
  return vertices.at(-1);
}
function face(paint, ...corners) {
  panels.push({ paint, corners, depth: 0 });
}
const engines = [];
for (const s of [-1, 1]) {
  const p = (x, y, z) => point(s * x, y, z);
  const nose = p(0, 0.035, 1.66),
    root = p(0.13, 0.04, 0.57),
    ridge = p(0, 0.21, 0.23),
    plate = p(0.215, 0.12, -0.16),
    tail = p(0.12, 0.09, -0.86),
    vent = p(0, 0.18, -0.72),
    keel = p(0, -0.12, -0.65);
  face('#bcd4f0', nose, root, plate, tail, keel);
  face('#6175a1', root, plate, tail, vent);
  face('#f7fbff', nose, root, ridge);
  face('#101735', root, plate, ridge);
  face('#162252', plate, tail, vent, ridge);
  face('#334984', tail, vent, keel);
  // Swept blade and underwing stabilizer.
  const spar = p(0.24, 0.02, 0.58),
    inner = p(0.3, 0.02, -0.48),
    joint = p(0.59, -0.025, -0.67),
    tip = p(1, 0.125, -1.13),
    fin = p(0.955, 0.23, -0.81);
  face('#25284f', spar, inner, joint, tip);
  face('#aabede', spar, p(0.34, 0.055, -0.24), tip);
  face('#f6f7fa', spar, p(0.61, 0.085, -0.33), tip);
  face('#52608c', inner, p(0.34, 0.055, -0.24), tip, joint);
  face('trim', p(0.42, 0.055, -0.245), p(0.48, 0.068, -0.24), p(0.88, 0.16, -0.905));
  face('#1c2358', joint, fin, tip);
  face('trim', tip, fin, p(0.927, 0.16, -0.83));
  face('#f27667', joint, p(0.33, 0.04, -0.48), p(0.38, 0.035, -0.55));
  // Engine nacelles and vertical tail.
  const front = p(0.286, 0.09, 0.87),
    l = p(0.18, 0.115, -0.64),
    r = p(0.408, 0.063, -0.67),
    roof = p(0.275, 0.194, -0.45),
    base = p(0.266, -0.117, -0.64),
    sail = p(0.42, 0.48, -0.89);
  face('#cbd3e8', front, roof, l);
  face('#536490', front, roof, r);
  face('#293055', l, roof, r, base);
  face('#273464', p(0.327, 0.11, 0.08), r, sail);
  face('#e4faff', p(0.327, 0.11, 0.08), sail, p(0.46, 0.456, -0.72));
  face('trim', p(0.385, 0.334, -0.707), p(0.46, 0.456, -0.72), sail);
  const rim = [];
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    rim.push(p(0.285 + 0.127 * Math.cos(a), 0.012 + 0.124 * Math.sin(a), -0.72));
  }
  face('#0a0e20', ...rim);
  engines.push(p(0.285, 0.012, -0.74));
  // Faceted blue canopy, lightning spine and shield.
  face('#3f89b0', p(0.008, 0.142, 0.91), p(0.122, 0.139, 0.24), p(0, 0.298, 0.05));
  face('#171f40', p(0, 0.298, 0.05), p(0.122, 0.139, 0.24), p(0.133, 0.194, -0.306), p(0, 0.257, -0.41));
  face('trim', p(0.012, 0.28, -0.43), p(0.125, 0.22, -0.315), p(0, 0.239, -0.536));
  face('#b7c8e5', p(0.16, 0.18, -0.34), p(0.12, 0.11, -0.86), p(0.037, 0.193, -0.54));
  face('trim', p(0.12, 0.11, -0.86), p(0.024, 0.185, -0.74), p(0, 0.14, -1.03));
}

export function paintShip(ctx, x, y, width, color, t, bank, pitch, pulse, heat, hit = 0) {
  const cb = Math.cos(bank),
    sb = Math.sin(bank);
  const a = 0.43 - pitch,
    ca = Math.cos(a),
    sa = Math.sin(a);
  for (const p of vertices) {
    const u = p.x * cb + p.y * sb,
      v = p.y * cb - p.x * sb;
    p.depth = p.z * ca - v * sa;
    const k = (width * 0.44) / (1 + p.depth * 0.107);
    p.screenX = k * u;
    p.screenY = -k * (v * ca + p.z * sa) + 0.06 * width;
  }
  for (const f of panels) {
    let z = 0;
    for (const p of f.corners) z += p.depth;
    f.depth = z / f.corners.length;
  }
  panels.sort((a, b) => b.depth - a.depth);
  ctx.save();
  ctx.translate(x, y);
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(0.35, 0.006 * width);
  ctx.strokeStyle = '#0a1634aa';
  for (const f of panels) {
    ctx.fillStyle = f.paint === 'trim' ? color : f.paint;
    ctx.beginPath();
    for (const p of f.corners) ctx.lineTo(p.screenX, p.screenY);
    ctx.closePath();
    ctx.fill();
    if (f.paint !== 'trim') ctx.stroke();
  }
  for (const p of engines) {
    ctx.save();
    ctx.translate(p.screenX, p.screenY);
    const r = width * 0.051;
    ctx.fillStyle = '#060924';
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#a5bae1';
    ctx.lineWidth = r * 0.17;
    ctx.stroke();
    ctx.rotate(bank * 0.32);
    ctx.globalCompositeOperation = 'lighter';
    const ink = hit ? '#ff424e' : color;
    const length = r * (4.2 + pulse * 2.7 + heat * 2.3 + 0.3 * Math.sin(t * 35));
    const trail = ctx.createLinearGradient(0, 0, 0, length);
    trail.addColorStop(0, '#ffffff');
    trail.addColorStop(0.24, ink);
    trail.addColorStop(1, ink + '00');
    ctx.fillStyle = trail;
    ctx.beginPath();
    ctx.moveTo(-r * 0.76, 0);
    ctx.lineTo(r * 0.76, 0);
    ctx.lineTo(0, length);
    ctx.fill();
    const g = ctx.createRadialGradient(0, 0, r * 0.3, 0, 0, r * 2.4);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.22, ink);
    g.addColorStop(1, ink + '00');
    ctx.fillStyle = g;
    ctx.fillRect(-3 * r, -3 * r, 6 * r, 6 * r);
    ctx.restore();
  }
  ctx.restore();
}

export function shipPreview(ctx, x, y, width, color = '#50f7ff', t = 0) {
  paintShip(ctx, x, y, width, color, t, 0.19 * Math.sin(t * 1.35), 0.035 * Math.cos(t * 1.35), 0.42, 0);
}
