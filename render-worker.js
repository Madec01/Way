let draw;
self.onmessage = async ({ data }) => {
  if (data.surface) {
    try {
      const { createScene } = await import('./scene.js');
      draw = createScene(data.surface, data.low, data.dpr);
      self.postMessage({ ready: true });
    } catch (error) {
      self.postMessage({ error: error.message });
    }
  } else {
    const impactX = draw(data);
    self.postMessage({ impactX: data.menu ? null : impactX });
  }
};
