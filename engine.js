// Absolute song seconds throughout. The chart stays immutable across repeats.
const defaults = { Accessible: 0.18, Normal: 0.12, Expert: 0.1 };
const direction = { left: -1, right: 1 };
const epsilon = 1e-8;

export class Run {
  constructor(chart, start = 0, end = Infinity, practice = false) {
    this.practice = practice;
    const window = defaults[chart.difficulty] ?? defaults.Normal;
    this.events = chart.events
      .filter(e => e.time >= start && e.time < end)
      .map(e => ({ ...e, window: e.window || window, lead: e.lead || 2, done: false }))
      .sort((a, b) => a.time - b.time);
    // A rehearsal may begin mid-phrase. Infer the incoming lane from its first cue.
    const first = this.events[0];
    this.lane = this.destination = this.origin = first ? first.lane - (direction[first.type] || 0) : 1;
    this.moveTime = this.actionTime = start - 10;
    this.action = '';
    this.age = 10;
    this.duration = 0.44;
    this.hit = this.fever = this.failed = false;
    this.life = this.accuracy = 100;
    this.score = this.combo = this.best = this.streak = this.index = 0;
    this.credit = this.judged = 0;
    this.feedback = null;
  }

  get grade() {
    const a = this.accuracy;
    return !this.judged || this.failed ? 'C' : a >= 98 ? 'S+' : a >= 92 ? 'S' : a >= 83 ? 'A' : a >= 70 ? 'B' : 'C';
  }

  tick(time) {
    while (!this.failed && this.index < this.events.length) {
      const e = this.events[this.index];
      if (time <= e.time + e.window + epsilon) break;
      this.judge(e, e.time + e.window, 0);
    }
    const p = Math.min(1, Math.max(0, (time - this.moveTime) / 0.18));
    this.lane = this.origin + (this.destination - this.origin) * p * p * (3 - 2 * p);
    this.age = Math.max(0, time - this.actionTime);
  }

  gesture(type, time) {
    if (this.failed) return false;
    this.tick(time);
    const e = this.events[this.index];
    if (!e || this.failed) return false;
    this.action = type;
    this.actionTime = time;
    this.age = 0;
    const delta = Math.abs(time - e.time);
    const near = delta <= e.window + epsilon;
    const correct = near && type === e.type && this.destination + (direction[type] || 0) === e.lane;
    this.hit = correct;
    this.duration = (correct && e.duration) || 0.44;
    const error = delta / e.window;
    const value = !correct ? 0 : error <= 1 / 3 + epsilon ? 100 : error <= 2 / 3 + epsilon ? 85 : 60;
    // Unscheduled gestures cannot score or consume a future note.
    // Do not debit twice for one slightly late gesture after an expired cue.
    if (!near && this.feedback?.points === 0 && time - this.feedback.time < 0.11) return false;
    this.judge(near ? e : null, time, value);
    return correct;
  }

  judge(e, time, value) {
    if (e) {
      this.index++;
      e.done = true;
      // Recover the intended line even on a collision so a missed turn costs only once.
      if (this.destination !== e.lane) {
        this.origin = this.destination;
        this.destination = e.lane;
        this.moveTime = time;
      }
    }
    this.judged++;
    this.credit += value;
    this.accuracy = this.credit / this.judged;
    this.streak = value === 100 ? this.streak + 1 : 0;
    this.fever = this.streak >= 8;
    this.combo = value ? this.combo + 1 : 0;
    this.best = Math.max(this.combo, this.best);
    this.life = Math.min(100, Math.max(0, this.life + (value ? 2 : e ? -14 : -6)));
    this.failed = !this.practice && this.life === 0;
    const points = Math.round(value * (10 + Math.min(this.combo - 1, 20) / 2 + (this.fever ? 3 : 0)));
    this.score += points;
    const label = { 100: 'Parfait', 85: 'Excellent', 60: 'Correct', 0: 'Manqué' }[value];
    this.feedback = { time, label, points, type: e?.type || this.action, duration: e?.duration || 0.44, perfect: value === 100 };
  }
}
