import { target } from './orbs.js';

export const ribbonLook = (n, now) => Math.min(1.12, n.end - now);
// Sample absolute chart positions, independently of contact and frame rate.
// The raised chevron is a direction cue, never a second touch target.
export function ribbon(w, h, n, t) {
  const now = Math.min(n.end, Math.max(n.time, t));
  const at = s => target(w, h, n, Math.min(n.end, Math.max(n.time, s)));
  const head = at(now);
  const look = ribbonLook(n, now);
  const future = Array.from({ length: 25 }, (_, i) => at(now + (i / 24) * look));
  const past = Array.from({ length: 13 }, (_, i) => at(now - i * 0.04));
  let tip = future.find(p => Math.hypot(p.x - head.x, p.y - head.y) > 0.62 * head.r) ?? future.at(-1);
  const length = Math.hypot(tip.x - head.x, tip.y - head.y);
  const angle = Math.atan2(tip.y - head.y, tip.x - head.x);
  const side = head.y > h * 0.43 ? -1 : 1;
  const cue = {
    x: Math.min(w - head.r * 0.5, Math.max(head.r * 0.5, head.x + Math.cos(angle) * head.r * 0.56)),
    y: head.y + side * head.r * 1.38,
    angle,
  };
  return { head, future, past, cue: look > 0.14 && length > head.r * 0.055 ? cue : null, look };
}

export function turning(w, h, n, t) {
  if (t < n.time + 0.15 || t > n.end - 0.15) return false;
  const a = target(w, h, n, t - 0.18),
    b = target(w, h, n, t),
    c = target(w, h, n, t + 0.18);
  const ax = b.x - a.x,
    ay = b.y - a.y,
    bx = c.x - b.x,
    by = c.y - b.y;
  const u = Math.hypot(ax, ay),
    v = Math.hypot(bx, by);
  return Math.min(u, v) > 0.09 * b.r && ax * bx + ay * by < u * v * 0.61;
}

// Read the rendered direction after any one-hand mirroring. The camera
// rotates the city only, so the glyph stays in screen space.
export function ribbonAngle(w,h,n) {
  const start = target(w,h,n,n.time);
  const end = target(w,h,n,n.end);
  const dx = end.x-start.x, dy = end.y-start.y;
  return Math.abs(dx)>Math.abs(dy) ? (dx<0?Math.PI:0) : Math.sign(dy)*Math.PI/2;
}
