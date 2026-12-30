// One authored score for the Titan. Boss 1 master time, in seconds.
// Sources: stem onsets in flight.json, sustained voices in polyphony.json.
export const master = '22f5de98d67af840e6a48e45cb414f5eda066918774b485cbd56726b73ab44aa';
export const modes = ['Accessible', 'Normal', 'Expert', 'RIFT'];
export const verbs = {
  lock: 'Emboîte',
  turn: 'Oriente',
  weld: 'Fusionne',
  open: 'Déploie',
  ignite: 'Active',
  twin: 'Double verrou',
};
export const choices = [
  { time: 33.9, end: 36.4, key: 'metal', options: ['Or solaire', 'Argent lunaire', 'Or rose'] },
  { time: 84, end: 87.7, key: 'gem', options: ['Azur', 'Améthyste', 'Jade'] },
];
export function blueprint(mode = 1) {
  const plan = [];
  function add(time, part, i, source, kind = 'lock', end = time) {
    if (mode === 0 && ['turn', 'open'].includes(kind)) kind = 'lock';
    plan.push({ time, part, i, source, kind, end, dir: i % 2 ? 1 : -1 });
  }
  [2.235, 4.067, 5.899, 7.801, 9.687].forEach((t, i) => add(t, 'gear', i, ['synth', 'brass', 'brass', 'brass', 'bass'][i]));
  [11.431, 13.303, 15.155, 16.991, 18.839, 20.687].forEach((t, i) =>
    add(t, 'case', i, i ? 'strings' : 'brass', i % 3 === 0 ? 'turn' : 'lock')
  );
  add(22.49, 'halo', 0, 'drop', 'ignite');
  [23.911, 25.603, 27.099, 28.945].forEach((t, i) =>
    add(t, 'rib', i, i === 1 ? 'bass' : 'strings', i % 2 ? 'lock' : 'open')
  );
  add(31.735, 'lens', 0, 'backing-vocals', 'weld', 33.5365);
  add(36.7343, 'crystal', 0, 'strings', 'weld', 39.7392);
  [41.845, 43.691, 45.537, 47.383, 49.229].forEach((t, i) => add(t, 'stud', i, 'drums'));
  [51.073, 52.919, 54.767, 56.613, 58.459, 60.767, 63.075, 65.843].forEach((t, i) =>
    add(t, 'crystal', 1 + i, 'drums', i % 2 ? 'turn' : 'lock')
  );
  [67.691, 70.461, 73.229, 75.999, 77.845].forEach((t, i) => add(t, 'satellite', i, 'drums', i % 2 ? 'open' : 'turn'));
  add(80.1351, 'crown', 0, 'strings', 'weld', 83.1559);
  [88.935, 90.791, 92.667, 94.483, 96.481].forEach((t, i) =>
    add(t, 'plume', i, i === 2 || i === 4 ? 'brass' : 'strings', i % 2 ? 'turn' : 'open')
  );
  add(98.1092, 'veil', 0, 'strings', 'weld', 103.9581);
  [105.623, 107.425, 109.277].forEach((t, i) => add(t, 'plume', i + 5, i === 1 ? 'percussion' : 'brass', 'open'));
  add(111.105, 'hinge', 0, 'backing-vocals', 'weld', 112.9264);
  add(114.219, 'hinge', 1, 'bass', 'turn');
  add(116.3387, 'solar', 0, 'synth', 'weld', 121.1508);
  add(122.15, 'wings', 0, 'drop', 'ignite');
  [124.919, 126.765, 128.611, 130.457, 132.303].forEach((t, i) => add(t, 'seal', i, 'drums', i === 4 ? 'open' : 'lock'));
  add(133.2235, 'aura', 0, 'strings', 'weld', 139.2181);
  add(141.579, 'keystone', 0, 'bass', 'ignite');
  if (mode >= 2) {
    [
      12.177, 14.255, 19.741, 24.797, 29.865, 42.765, 44.613, 46.459, 48.307, 50.151, 51.997, 53.845, 55.691, 57.537, 59.383,
      61.687, 64.459, 69.075, 71.383, 74.153, 76.921, 79.691, 89.863, 91.733, 97.397, 106.501, 108.257, 115.513, 123.101,
      125.839, 127.687, 129.533, 131.379, 140.613,
    ].forEach((t, i) =>
      add(
        t,
        'filigree',
        i,
        t < 30 || (t > 85 && t < 93) ? 'strings' : t > 97 && t < 124 ? 'percussion' : 'rhythm',
        i % 4 === 0 ? 'turn' : 'lock'
      )
    );
  }
  if (mode === 3) {
    for (const n of plan) if (n.part === 'stud' || (n.part === 'seal' && n.i % 2 === 0)) n.kind = 'twin';
    [
      37.229, 38.153, 39.073, 99.997, 101.319, 102.751, 117.323, 118.461, 119.677, 120.307, 134.149, 135.995, 137.379,
      139.225,
    ].forEach((t, i) => add(t, 'inlay', i, t < 40 || t > 130 ? 'drums' : 'accent'));
  }
  return plan.sort((a, b) => a.time - b.time);
}
export class Casting {
  constructor(mode, feedback = () => {}) {
    this.mode = mode;
    this.notes = blueprint(mode);
    this.prefs = { metal: 0, gem: 0 };
    this.feedback = feedback;
    this.fingers = new Map();
    this.window = [0.31, 0.23, 0.17, 0.14][mode];
  }
  finish(n, q, t) {
    if (n.quality != null) return;
    n.quality = q;
    n.at = t;
    this.last = n;
    if (q) this.feedback(n);
  }
  update(t) {
    for (const n of this.notes) {
      if (n.time > t) break;
      if (n.quality != null) continue;
      if (n.held != null) {
        if (n.resume) {
          n.limit ??= t + 0.42;
          if (t > n.limit) this.finish(n, 0, t);
        } else if (t >= n.end) this.finish(n, n.grade, n.end);
      } else if (t > n.time + this.window) this.finish(n, this.mode === 0 ? 1 : 0, n.time + this.window);
    }
  }
  pause() {
    this.fingers.clear();
    for (const n of this.notes)
      if (n.held != null && n.quality == null) {
        n.resume = true;
        n.limit = null;
      }
  }
  input(type, id, x, y, t) {
    this.update(t);
    const f = this.fingers.get(id);
    if (type === 'down') {
      const side = x < 0.5 ? -1 : 1;
      const choice = choices.find(c => t >= c.time && t < c.end);
      if (choice) {
        this.fingers.set(id, { x, y, choice });
        return;
      }
      const held = this.notes.find(n => n.resume && n.quality == null);
      if (held) {
        held.resume = false;
        held.held = id;
        return;
      }
      this.fingers.set(id, { x, y });
      const n = this.notes.find(n => n.quality == null && n.held == null && Math.abs(t - n.time) <= this.window);
      if (!n) return;
      if (n.kind === 'twin') {
        if (!n.first || n.first.side === side || t - n.first.t > 0.15) {
          n.first = { side, t };
          return;
        }
      }
      const q = Math.abs(n.time - t) < [0.13, 0.09, 0.07, 0.055][this.mode] ? 2 : 1;
      if (n.kind === 'weld') {
        this.fingers.get(id).used = true;
        n.held = id;
        n.grade = q;
        return;
      }
      if (!['open', 'turn'].includes(n.kind)) this.finish(n, q, t);
    } else if (type === 'move' && f && !f.used) {
      const dx = x - f.x,
        dy = f.y - y;
      if (f.choice) {
        if (t <= f.choice.end && (Math.abs(dx) > 0.05 || (this.unlocked && dy > 0.06))) {
          this.prefs[f.choice.key] = this.unlocked && dy > Math.abs(dx) ? 2 : +(dx > 0);
          f.used = true;
        }
        return;
      }
      const n = this.notes.find(
        n =>
          n.quality == null &&
          Math.abs(t - n.time) <= this.window &&
          ((n.kind === 'turn' && dx * n.dir > 0.045 && Math.abs(dx) > Math.abs(dy)) ||
            (n.kind === 'open' && dy > 0.055 && dy > Math.abs(dx)))
      );
      if (n) {
        f.used = true;
        this.finish(n, Math.abs(n.time - t) < 0.09 ? 2 : 1, t);
      }
    } else if (type === 'up' || type === 'cancel') {
      this.fingers.delete(id);
      const n = this.notes.find(n => n.quality == null && n.held === id);
      if (n) this.finish(n, type === 'up' && t >= n.end - this.window ? n.grade : this.mode === 0 ? 1 : 0, t);
    }
  }
  save() {
    return {
      version: 1,
      master,
      date: Date.now(),
      mode: this.mode,
      prefs: { ...this.prefs },
      grades: this.notes.map(n => n.quality ?? 0),
    };
  }
}
