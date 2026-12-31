// First audible beat of each finale, in absolute master time.
// Four beats of musical lead-in before the first eligible gesture.
export const finales = {
  roboticdancebattle: {intro:110.068,first:111.928,duration:78.732},
  myboy:      { intro: 139.22, first: 140.568, duration: 63.34 },
  boss1:       { intro: 80.612, first: 82.4541, duration: 66.84 },
  attraction2: { intro: 97.864, first: 99.702, duration: 68.39 },
  finalbattle: { intro: 177.9345, first: 179.698, duration: 69.825 }
};
export const shortSelected = () => localStorage.riftLength === 'short';
export const stamp = seconds => Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0');
