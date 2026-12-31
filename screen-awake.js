// One screen lock shared by all gameplay transports. Never block audio startup.
let playing = false, pending = false, lock = null, retry;
let delay = 1000;

function drop() {
  const previous = lock;
  lock = null;
  previous?.release().catch(() => {});
}

function retryLater() {
  if (!playing || document.hidden) return;
  clearTimeout(retry);
  retry = setTimeout(acquire, delay);
  delay = Math.min(delay * 2, 30000);
}

async function acquire() {
  if (!playing || document.hidden || pending || lock || !navigator.wakeLock) return;
  pending = true;
  try {
    const next = await navigator.wakeLock.request('screen');
    lock = next;
    // The player may have paused or switched apps during the request.
    if (!playing || document.hidden) return drop();
    const released = () => {
      if (lock !== next) return;
      lock = null;
      retryLater();
    };
    if (next.released) released();
    else next.addEventListener('release', released, { once: true });
  } catch {
    // Power saving or OS policy can temporarily deny a request.
    retryLater();
  } finally {
    pending = false;
  }
}

export function keepScreenAwake(active) {
  playing = active;
  clearTimeout(retry);
  delay = 1000;
  if (playing && !document.hidden) acquire();
  else drop();
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => keepScreenAwake(playing));
  window.addEventListener('pagehide', () => keepScreenAwake(false));
}
