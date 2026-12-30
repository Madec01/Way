import { arrange } from './arrange.js';

self.onmessage = ({ data: { notes, context } }) => {
  const finals = {};
  for (const difficulty of ['accessible', 'normal', 'expert', 'rift']) {
    for (const solo of [false, true]) {
      const result = arrange(notes, { ...context, difficulty, solo });
      finals[difficulty + (solo ? ' · Solo' : '')] = { ...result, difficulty, arrangement: solo ? 'solo' : 'duo' };
      self.postMessage({ progress: Object.keys(finals).length });
    }
  }
  self.postMessage({ finals });
};
