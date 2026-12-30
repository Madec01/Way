// Store points by authored gesture, not by contact order. A Hold can be
// judged after several taps and chord fingers can land in either order.
export class Ghost {
  constructor(notes, key, storage = localStorage) {
    this.storage = storage;
    this.key = 'ghost37.' + key;
    this.index = new Map(notes.map((n, i) => [n, i]));
    this.scores = new Array(notes.length).fill(0);
    this.previous = 0;
    this.delta = 0;
    this.signature = notes.reduce(
      (s, n) => (Math.imul(s, 31) + Math.round(n.time * 1000) + n.side + n.kind.charCodeAt(0)) >>> 0,
      1
    );
    try {
      const best = JSON.parse(storage.getItem(this.key));
      if (best?.signature === this.signature && best.scores?.length === notes.length) this.best = best;
    } catch {}
  }
  compare(note, total) {
    const i = this.index.get(note);
    if (i == null) return;
    this.scores[i] = total - this.previous;
    this.previous = total;
    if (this.best) {
      this.delta += this.scores[i] - this.best.scores[i];
      return this.delta;
    }
  }
  finish() {
    if (!this.previous || this.previous <= (this.best?.points ?? 0)) return;
    try {
      this.storage.setItem(
        this.key,
        JSON.stringify({ signature: this.signature, points: this.previous, scores: this.scores })
      );
    } catch {} // A full cache must never prevent results from opening.
  }
}
