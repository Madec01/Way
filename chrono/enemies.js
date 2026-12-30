import { shapes, relief } from './sculpt.js'
const { sin, cos, PI } = Math
const black = 0x100b1e,
  dark = 0x211c36,
  metal = 0x514f67,
  iron = 0x2a2338,
  silver = 0x9293ac,
  red = 0xff4a21,
  amber = 0xffbb4e,
  rust = 0xa36538,
  bone = 0xeed4a8,
  gold = 0xeaaa52,
  violet = 0xe666ff,
  white = 0xfffacb
shapes.wing = relief([
  [0, 0],
  [0.28, 0.4],
  [0.88, 0.18],
  [0.69, 0.062],
  [0.54, -0.185],
  [0.41, -0.09],
  [0.32, -0.24],
  [0.2, -0.146],
  [0.1, -0.3],
])
function bat(b, o) {
  const t = o.phase
  b.push(0, 0.35, 0, o.state === 'attack' ? 0.65 : 0)
  b.draw('stone', 0x542551, 0, 0, 0, 0.4, 0.55, 0.49)
  for (const s of [-1, 1]) {
    b.push(0.09 * s, 0, 0, s * (o.warn ? 0.86 : 0.8 * cos(t * 18)))
    b.draw('wing', 0x612961, 0, 0, 0, s, 1, 0.65)
    b.draw('box', 0xac4573, s * 0.165, 0.165, 0.047, 0.068, 0.459, 0.07, -s * 0.69)
    b.draw('box', 0x963671, s * 0.536, 0.292, 0.047, 0.562, 0.058, 0.07, -s * 0.327)
    b.draw('spike', amber, s * 0.826, 0.16, 0.047, 0.059, 0.127, 0.067, s * 0.94)
    b.pop()
    b.draw('spike', 0x862958, s * 0.136, 0.215, 0, 0.184, 0.307, 0.127, -s * 0.293)
    b.draw('gem', amber, s * 0.084, 0.061, 0.215, 0.126, 0.099, 0.063, s * 0.28, 0, 0, 1)
    b.draw('spike', white, s * 0.063, -0.103, 0.199, 0.051, 0.169, 0.071, PI)
  }
  b.pop()
}
function wraith(b, o) {
  const a = o.phase,
    t = o.warn ? 1 : 0
  b.push(0, 1, -0.321)
  b.draw('thin', violet, 0, 0, 0, 1.26, 1.86, 0.26, sin(a * 4) * 0.26, 0, 0, 1)
  b.draw('thin', 0x7925db, 0, 0, 0, 1.24, 2.1, 0.4, -sin(a * 4) * 0.26, 0, 0, 1)
  b.pop()
  b.draw('hood', 0x79339b, 0, 1.46, 0, 0.63, 0.792, 0.674, 0, -0.8)
  b.draw('hood', black, -0.138, 1.4, 0.15, 0.462, 0.609, 0.514, 0, -0.8)
  b.draw('gem', violet, -0.307, 1.439, 0.382, 0.246, 0.089, 0.061, 0, -0.8, 0, 1)
  b.draw('taper', 0x5c2583, 0, 0.92, 0, 0.627, 0.866, 0.438)
  for (let s of [-1, 1]) {
    b.draw('plate', 0x9358aa, 0, 1.132, s * 0.254, 0.371, 0.244, 0.232)
    b.draw('gem', violet, -0.181 - t * 0.3, 0.891 + t * 0.196, s * 0.365, 0.151, 0.263, 0.166, a * 2, 0, 0, 1)
  }
  for (let i = 0; i < 5; i++) {
    b.draw(
      'gem',
      i % 2 ? 0xa35ac9 : 0x673087,
      (i - 2) * 0.116,
      0.49 + 0.131 * sin(a * 4 + i),
      0.217,
      0.206,
      0.899,
      0.206,
      0.3 * cos(a * 3 + i),
    )
  }
  b.draw('gem', white, -0.202, 1, 0.198, 0.155, 0.274, 0.13, 0, 0, 0, 1)
  if (o.warn) b.draw('gem', violet, -0.65, 1.05, 0, 0.333, 0.421, 0.19, a * 7, 0, 0, 1)
}
function helm(b, knight, archer) {
  if (archer) b.draw('hood', 0x932838, 0, 0.014, -0.102, 0.584, 0.621, 0.586)
  b.draw('plate', knight ? metal : bone, 0, 0.019, 0.019, 0.461, 0.383, 0.438)
  b.draw('plate', knight ? iron : bone, 0, -0.121, 0.037, 0.353, 0.236, 0.315)
  for (const s of [-1, 1]) {
    b.draw('gem', black, s * 0.087, 0.006, 0.228, 0.186, 0.139, 0.118, 0.24 * s)
    b.draw('gem', red, s * 0.087, 0.006, 0.274, 0.111, 0.063, 0.05, 0.22 * s, 0, 0, 1)
    if (!knight) b.draw('box', black, s * 0.046, -0.2, 0.195, 0.026, 0.076, 0.031)
    else {
      b.draw('spike', gold, 0.257 * s, 0.21, 0, 0.172, 0.364, 0.152, -0.32 * s)
      b.draw('box', silver, s * 0.183, -0.122, 0.181, 0.076, 0.28, 0.078, -0.15 * s)
    }
  }
  if (archer) b.draw('gem', red, 0.108, 0.011, 0.293, 0.156, 0.072, 0.062, 0.28, 0, 0, 1)
  if (!archer) {
    b.draw('plate', knight ? iron : metal, 0, 0.184, 0, 0.538, 0.173, 0.536)
    b.draw('tube', rust, 0, 0.113, 0, 0.536, 0.053, 0.54)
    b.draw('gem', knight ? gold : rust, 0, 0.129, 0.256, 0.1, 0.184, 0.1)
  }
  if (!knight) b.draw('gem', black, 0, -0.098, 0.214, 0.068, 0.097, 0.077)
}
function skeleton(b, o) {
  const t = o.phase,
    k = o.type === 'shield',
    a = o.type === 'archer',
    wind = o.warn ? 1 : 0,
    attack = o.state === 'attack' ? 1 : 0,
    step = o.type === 'sword' ? sin(t * 7) : 0,
    recoil = o.hurt > 0 ? 0.49 : 0
  const c = k ? metal : bone
  b.push(0, 0.69, 0, 0, 0, 0, 1)
  for (const s of [-1, 1]) {
    b.push(0, 0, 0.126 * s, -0.233 * s + 0.37 * s * step)
    b.draw('plate', c, 0, -0.152, 0, k ? 0.211 : 0.106, 0.321, k ? 0.221 : 0.106)
    b.push(0, -0.303, 0, 0.216)
    b.draw('plate', rust, 0, 0, 0, 0.17, 0.138, 0.166)
    b.draw('taper', c, 0, -0.146, 0, k ? 0.224 : 0.093, 0.341, k ? 0.203 : 0.096)
    b.draw('plate', iron, -0.055, -0.318, 0, 0.286, 0.138, 0.153)
    b.pop()
    b.pop()
  }
  b.push(0, 0, 0, 0.114 - recoil - wind * 0.224 + attack * 0.29 + 0.05 * sin(t * 5))
  b.draw('tube', c, 0, 0.262, 0, 0.118, 0.628, 0.117)
  b.draw('plate', iron, 0, 0.032, 0, 0.336, 0.192, 0.456)
  b.draw('banner', 0xb4262a, -0.138, -0.085, 0.134, 0.172, 0.383, 0.437, -0.18, 0.39)
  if (k) b.draw('plate', metal, 0, 0.296, 0, 0.413, 0.48, 0.536)
  else
    for (let j = 0; j < 3; j++)
      b.draw('plate', bone, 0, 0.198 + 0.093 * j, 0, 0.299 + j * 0.048, 0.053, 0.43 + j * 0.042)
  b.draw('plate', 0x8c1f37, 0, 0.463, 0, 0.444, 0.157, 0.581, -0.09)
  b.push(0, 0.719 + 0.022 * cos(t * 4), 0, 0, -0.853)
  helm(b, k, a)
  b.pop()
  for (let s of [-1, 1]) {
    const near = s === 1
    const angle = a
      ? near
        ? -0.87 + wind * 0.44
        : -1.45
      : near
        ? k
          ? -0.92
          : -0.44 + wind * 1.16 - attack * 0.91
        : -0.33 + 0.37 * step
    b.push(0, 0.417, s * 0.282, angle)
    b.draw('plate', k ? metal : rust, 0, 0, 0, k ? 0.39 : 0.248, 0.202, 0.227)
    b.draw('plate', c, 0, -0.14, 0, 0.108, 0.286, 0.117)
    b.push(0, -0.276, 0, a ? (near ? -0.92 : -0.24) : -0.523)
    b.draw('taper', c, 0, -0.121, 0, 0.134, 0.24, 0.137)
    b.draw('stone', c, 0, -0.242, 0, 0.144, 0.146, 0.141)
    if (near && !a) {
      b.push(0, -0.242, 0, -angle + 0.523)
      if (k) {
        b.push(-0.024, 0.11, 0, 0, -0.65)
        b.draw('banner', rust, 0, 0, 0, 0.652, 1.032, 1.77)
        b.draw('banner', iron, 0, 0.025, 0.089, 0.568, 0.894, 0.446)
        b.draw('gem', gold, 0, 0.022, 0.119, 0.342, 0.488, 0.128)
        b.draw('gem', red, 0, 0.022, 0.193, 0.153, 0.351, 0.081, 0, 0, 0, 1)
        b.pop()
      } else {
        b.push(0, 0, 0, 0.654 - wind * 1.326 + attack * 1.446)
        b.draw('box', rust, 0, 0, 0, 0.072, 0.399, 0.081)
        b.draw('box', gold, 0, 0.165, 0, 0.327, 0.072, 0.077)
        b.draw('edge', wind ? amber : silver, 0, 0.179, 0, 1, 0.742, 0.774)
        b.draw('gem', red, 0, 0.459, 0.028, 0.041, 0.556, 0.024, 0, 0, 0, 1)
        b.pop()
      }
      b.pop()
    }
    b.pop()
    b.pop()
  }
  if (a) {
    b.draw('arc', gold, -0.458, 0.457, 0.133, 0.456, 0.645, 0.123, PI)
    for (const s of [-1, 1]) {
      b.draw(
        'box',
        bone,
        -0.507 + wind * 0.184,
        0.457 + s * 0.276,
        0.148,
        0.019,
        0.572 + wind * 0.093,
        0.032,
        s * (0.184 + wind * 0.557),
      )
    }
    if (wind) b.draw('box', red, -0.56, 0.457, 0.164, 0.891, 0.049, 0.043, 0, 0, 0, 1)
  } else if (attack) b.draw('arc', red, 0, 0.263, 0.463, 0.916, 0.889, 0.14, PI, 0, 0, 1)
  b.pop()
  b.pop()
}
export function enemy(b, o) {
  b.push(o.x, o.y, 0, 0, 0, 0, o.type === 'shield' ? 1.164 : 1)
  if (o.type === 'bat') bat(b, o)
  else if (o.type === 'specter') wraith(b, o)
  else skeleton(b, o)
  b.pop()
}
