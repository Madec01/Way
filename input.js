const keys = { ArrowUp: 'jump', ArrowDown: 'slide', ArrowLeft: 'left', ArrowRight: 'right', Space: 'shoot' };

export function bind(element, callback, swipeMode = () => true) {
  const events = new AbortController();
  const options = { signal: events.signal };
  const fingers = new Map();
  element.style.touchAction = 'none';
  const skip = e => e.target?.closest?.('button,input,textarea,select,a,[contenteditable]');
  element.addEventListener(
    'pointerdown',
    e => {
      if (e.button !== 0) return;
      const pad = e.target?.closest?.('[data-action]');
      if (pad) {
        e.preventDefault();
        callback(pad.dataset.action, e.timeStamp);
        return;
      }
      if (!swipeMode() || skip(e)) return;
      element.setPointerCapture(e.pointerId);
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, time: e.timeStamp, drift: 0 });
    },
    options
  );

  // Assistive technology and keyboard activation have no preceding pointerdown.
  element.addEventListener(
    'click',
    e => {
      const pad = e.target?.closest?.('[data-action]');
      if (pad && e.detail === 0 && !e.pointerType) callback(pad.dataset.action, e.timeStamp);
    },
    options
  );

  function detect(e) {
    const f = fingers.get(e.pointerId);
    if (!f) return;
    const dx = e.clientX - f.x,
      dy = e.clientY - f.y;
    const x = Math.abs(dx),
      y = Math.abs(dy);
    f.drift = Math.max(f.drift, Math.hypot(dx, dy));
    // Dead band between tap and swipe. A diagonal must become unambiguous.
    if (Math.max(x, y) >= 22 && Math.max(x, y) > 1.15 * Math.min(x, y)) {
      fingers.delete(e.pointerId);
      callback(x > y ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'jump' : 'slide', e.timeStamp);
    } else if (e.type === 'pointerup') {
      fingers.delete(e.pointerId);
      if (f.drift < 12 && e.timeStamp - f.time <= 240) callback('shoot', e.timeStamp);
    }
  }
  element.addEventListener(
    'pointermove',
    e => {
      const samples = e.getCoalescedEvents?.();
      if (samples?.length) for (const sample of samples) detect(sample);
      else detect(e);
    },
    options
  );
  element.addEventListener('pointerup', detect, options);
  for (const key of ['pointercancel', 'lostpointercapture']) element.addEventListener(key, e => fingers.delete(e.pointerId), options);
  window.addEventListener('blur', () => fingers.clear(), options);
  window.addEventListener(
    'keydown',
    e => {
      if (skip(e) || e.altKey || e.ctrlKey || e.metaKey || !keys[e.code] || e.repeat) return;
      if (callback(keys[e.code], e.timeStamp) !== false) e.preventDefault();
    },
    options
  );
  return () => events.abort();
}
