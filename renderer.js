// The render thread can take several audio beats to catch up if commands
// are queued unconditionally. Only ever submit one snapshot at a time.
export async function renderer(element, low, alignStrike) {
  let canvas = element;
  let worker,
    busy = false,
    draw;
  const size = () => ({ w: canvas.clientWidth, h: canvas.clientHeight, dpr: devicePixelRatio });
  const fallback = async () => {
    worker?.terminate();
    worker = null;
    busy = false;
    if (canvas !== element) canvas.replaceWith(element);
    canvas = element;
    const { createScene } = await import('./scene.js');
    draw = createScene(element, low, devicePixelRatio);
  };
  if (canvas.transferControlToOffscreen && typeof Worker !== 'undefined') {
    try {
      // Retain the original for browsers that support transfer but lack worker WebGL.
      canvas = element.cloneNode();
      element.replaceWith(canvas);
      const surface = canvas.transferControlToOffscreen();
      worker = new Worker(new URL('./render-worker.js', import.meta.url), { type: 'module' });
      await new Promise((resolve, reject) => {
        worker.onerror = reject;
        worker.onmessage = ({ data }) => (data.ready ? resolve() : reject(new Error(data.error)));
        worker.postMessage({ surface, low, ...size() }, [surface]);
      });
      worker.onmessage = ({ data }) => {
        busy = false;
        if (data.impactX) alignStrike(data.impactX);
      };
      worker.onerror = fallback;
    } catch {
      await fallback();
    }
  } else await fallback();

  return state => {
    if (busy) return;
    if (worker) {
      busy = true;
      worker.postMessage({ ...state, ...size() });
    } else if (draw) {
      const impactX = draw({ ...state, ...size() });
      if (impactX && !state.menu) alignStrike(impactX);
    }
  };
}
