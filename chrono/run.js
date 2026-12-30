// Hand-arranged from Boss 1 brass, string and bass stems and master transients.
// Seconds are absolute master timestamps. A hold follows the crystal arc.
export const score = [
  [2.2299, 'jump', 'impact'],
  [4.067, 'jump', 'brass'],
  [5.899, 'blade', 'brass'],
  [7.303, 'blade', 'strings'],
  [8.123, 'dash', 'strings'],
  [11.431, 'jump', 'brass'],
  [12.619, 'blade', 'strings'],
  [13.869, 'slide', 'strings'],
  [15.367, 'dash', 'brass'],
  [16.991, 'jump', 'strings', 1.42],
  [18.839, 'blade', 'strings'],
  [19.741, 'jump', 'strings'],
  [20.687, 'blade', 'strings'],
  [21.605, 'blade', 'strings'],
  [22.49, 'rift', 'drop'],
  [23.625, 'slide', 'synth'],
  [24.247, 'blade', 'backing-vocals'],
  [25.001, 'dash', 'synth'],
  [25.923, 'jump', 'synth'],
  [26.383, 'blade', 'bass'],
  [27.305, 'jump', 'backing-vocals'],
  [28.463, 'blade', 'percussion'],
  [29.149, 'dash', 'bass'],
].map(([time, kind, source, hold = 0]) => ({ time, kind, source, hold }));
export const cues = {
  jump: ['↑', 'Saut', '#61fcff'],
  blade: ['✦', 'Épée', '#ffb977'],
  slide: ['↓', 'Glisse', '#86fcbe'],
  dash: ['»', 'Dash', '#dc9eff'],
  rift: ['◆', 'Deux pouces', '#fff2ad'],
};
export class Run {
  constructor(pulse) {
    this.notes = score.map(n => ({ ...n }));
    this.pulse = pulse;
    this.fingers = new Map();
    this.combo = this.peak = this.points = this.hits = this.perfect = 0;
    this.action = {};
    this.stats = {};
    this.resetInputs();
  }
  resetInputs() {
    this.fingers.clear();
    this.pair = null;
    // A pause or rotation releases pointer capture. Allow the player to re-grip.
    const n = this.next();
    if (n?.started != null) {
      n.regrip = true;
      n.deadline = null;
    }
  }
  next() {
    return this.notes.find(n => !n.result);
  }
  finish(n, q, t) {
    n.result = q;
    n.at = t;
    this.last = n;
    if (q === 'Manqué') {
      this.combo = 0;
      this.pulse?.(14);
      return;
    }
    this.hits++;
    this.peak = Math.max(this.peak, ++this.combo);
    this.perfect += Number(q === 'Parfait');
    this.points += Math.round((q === 'Parfait' ? 1000 : 650) * (1 + Math.min(15, this.combo) * 0.03));
    this.pulse?.(n.kind === 'rift' ? [20, 50, 24] : 9);
  }
  frame(t) {
    for (const n of this.notes) {
      if (n.result) continue;
      if (n.started != null) {
        if (n.regrip) {
          if (n.deadline == null) n.deadline = t + 0.34;
          if (t > n.deadline) this.finish(n, 'Manqué', t);
        } else if (t >= n.started + n.hold - 0.16) this.finish(n, n.grade, t);
      } else if (t > n.time + 0.235) this.finish(n, 'Manqué', n.time + 0.235);
    }
    return Object.assign(this.stats, {
      combo: this.combo,
      score: this.points,
      accuracy: (0.65 * this.hits + 0.35 * this.perfect) / Math.max(1, this.notes.filter(n => n.result).length),
    });
  }
  play(kind, t, id) {
    if (t < 0 || t >= 30) return;
    this.frame(t);
    const n = this.next();
    if (n?.started != null) return;
    this.action[kind] = t;
    if (!n || kind !== n.kind || Math.abs(n.time - t) > 0.235) return;
    n.grade = Math.abs(t - n.time) <= 0.095 ? 'Parfait' : 'Bien';
    if (n.hold) {
      n.started = t;
      n.id = id;
      return;
    }
    this.finish(n, n.grade, t);
  }
  input(op, id, x, y, t, w, h) {
    if (op === 'down') {
      const side = x < w / 2 ? 'jump' : 'blade';
      this.fingers.set(id, { side, x, y, t });
      this.frame(t);
      const n = this.next();
      if (n?.regrip && side === 'jump') {
        n.regrip = false;
        n.id = id;
        return;
      }
      if (n?.kind === 'rift' && Math.abs(n.time - t) < 0.46) {
        if (this.pair && this.pair.side !== side && Math.abs(t - this.pair.t) < 0.155) {
          this.play('rift', t, id);
          this.pair = null;
        } else this.pair = { side, t };
        return;
      }
      if (n && Math.abs(t - n.time) < 0.53 && (n.kind === 'dash' || n.kind === 'slide')) return;
      this.play(side, t, id);
      return;
    }
    const f = this.fingers.get(id);
    if (!f) return;
    if (op === 'move') {
      const dx = x - f.x,
        dy = y - f.y;
      if (!f.swiped && Math.max(dx, dy) > Math.min(26, Math.min(w, h) * 0.048)) {
        f.swiped = true;
        this.play(dx > dy ? 'dash' : 'slide', t, id);
      }
    } else {
      this.fingers.delete(id);
      this.frame(t);
      const n = this.next();
      if (n?.started != null && n.id === id) this.finish(n, 'Manqué', t);
    }
  }
  key(code, down, t) {
    const kind = { Space: 'jump', KeyJ: 'blade', ArrowDown: 'slide', ArrowRight: 'dash', KeyK: 'rift' }[code];
    if (!kind) return;
    if (down) {
      const n = this.next();
      if (n?.regrip && kind === 'jump') {
        n.regrip = false;
        n.id = code;
        return;
      }
      if (!this.fingers.has(code)) {
        this.fingers.set(code, {});
        this.play(kind, t, code);
      }
    } else this.input('up', code, 0, 0, t);
  }
}
