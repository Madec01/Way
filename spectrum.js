// Fixed song-time taps smooth the decay equally at 30, 60 and 120 fps.
export function band(spectrum, time, channel) {
  if (!spectrum?.rgb || !(spectrum.step > 0) || time < 0) return 0;
  const { rgb, step } = spectrum;
  const f = time / step, i = Math.floor(f), blend = f - i;
  const at = k => (rgb[k * 3 + channel] || 0) / 255;
  return Math.max(at(i) * (1 - blend) + at(i + 1) * blend,
    at(i - 1) * .81, at(i - 2) * .61, at(i - 3) * .43, at(i - 4) * .23);
}

export const palette = {
  roboticdancebattle: ['#ff9442','#58eaff'],
  myboy: ['#ff8752','#a3ccff'],
  boss1: ['#1edcff', '#ff475f'],
  boss3: ['#ff9140', '#ed42ff'],
  mywork: ['#2effbd', '#ffde73'],
  desert3: ['#ffb443', '#ff7966'],
  attraction2: ['#ffe2ba', '#9c87ff'],
  finalbattle: ['#ff335e','#ffca66'],
  evi6: ['#ff705a', '#ffc987'],
  zen: ['#67ffe4', '#b69bff'],
  '28012022': ['#b490ff', '#62eaff']
};
