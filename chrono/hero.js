import { shapes, relief } from './sculpt.js'
import * as T from '../three.js'
const night = 0x14182b,
  cloth = 0x224466,
  metal = 0x70869b,
  gold = 0xf5b655,
  bronze = 0xab572d,
  leather = 0x613727,
  cyan = 0x26fff8,
  teal = 0x089694,
  ice = 0xd4ffff
const { cos, sin, PI } = Math
const clamp = (x) => Math.min(1, Math.max(0, x))
shapes.edge = relief(
  [
    [-0.046, 0],
    [-0.086, 0.1],
    [0.001, 1],
    [0.086, 0.1],
    [0.046, 0],
  ],
  0.04,
)
shapes.guard = relief([
  [-0.22, 0.13],
  [-0.15, 0.016],
  [0, -0.05],
  [0.15, 0.016],
  [0.22, 0.13],
  [0.12, 0.08],
  [0, 0.06],
  [-0.12, 0.08],
])

// Taper both ends so the sweep follows the tip of the sword.
const sweep = new T.RingGeometry(0.85, 1, 25, 1, -1.2, 2.4)
const ringPositions = sweep.getAttribute('position')
for (let i = 0; i < 26; i++) {
  const a = -1.2 + (2.4 * i) / 25
  const radius = 0.99 - 0.129 * sin((PI * i) / 25)
  ringPositions.setXY(i, radius * cos(a), radius * sin(a))
}
shapes.sweep = sweep
function sword(b, flow) {
  b.push(0, 0.15, 0)
  b.draw('tube', leather, 0, -0.16, 0, 0.066, 0.32, 0.066)
  b.draw('gem', gold, 0, -0.32, 0, 0.12, 0.17, 0.1)
  b.draw('guard', gold, 0, 0, 0)
  b.draw('edge', ice, 0, 0.045, 0)
  b.draw('edge', 0x207da3, 0, 0.04, 0.021, 0.67, 0.9, 0.42)
  b.draw('gem', flow > 0.7 ? 0xffbe5b : cyan, 0, 0.43, 0.037, 0.045, 0.69, 0.022, 0, 0, 0, 1)
  b.draw('gem', cyan, 0, 0.036, 0.05, 0.1, 0.14, 0.08, 0, 0, 0, 1)
  b.pop()
}
function leg(b, s, hip, knee, ankle) {
  b.push(0, 0, s * 0.139, hip)
  b.draw('plate', night, 0, -0.172, 0, 0.215, 0.38, 0.213)
  b.draw('tube', leather, 0, -0.228, 0, 0.207, 0.072, 0.211)
  b.draw('box', gold, 0.02, -0.227, s * 0.105, 0.056, 0.055, 0.022)
  b.push(0, -0.35, 0, knee)
  b.draw('plate', leather, 0, -0.16, 0, 0.18, 0.38, 0.18)
  b.draw('taper', 0x3c465e, 0.036, -0.151, 0, 0.174, 0.26, 0.192)
  b.draw('plate', gold, 0.018, -0.044, 0, 0.206, 0.07, 0.208)
  b.draw('gem', metal, 0.084, -0.009, 0, 0.16, 0.22, 0.21)
  b.draw('tube', bronze, 0.01, -0.27, 0, 0.18, 0.05, 0.19)
  b.push(0, -0.33, 0, ankle)
  b.draw('plate', 0x42241d, 0.045, -0.012, 0, 0.316, 0.172, 0.192, -0.12)
  b.draw('plate', night, 0.055, -0.075, 0, 0.33, 0.06, 0.194)
  b.draw('plate', metal, 0.153, -0.031, 0, 0.14, 0.109, 0.195, -0.14)
  b.pop()
  b.pop()
  b.pop()
}
function head(b, t, menu, hurt) {
  b.push(0, 0.705, 0, 0, menu ? 0.857 + 0.08 * sin(t) : 1.17, hurt * 0.39)
  b.draw('hood', 0x12304d, 0, 0, 0, 0.57, 0.53, 0.586)
  b.draw('hood', 0x116078, 0, 0.017, 0.041, 0.556, 0.509, 0.588)
  b.draw('hood', gold, 0, 0.02, 0.093, 0.51, 0.477, 0.583)
  b.draw('hood', night, 0, 0.019, 0.115, 0.484, 0.459, 0.586)
  b.draw('hood', 0x060b16, 0, -0.012, 0.154, 0.443, 0.39, 0.538)
  b.draw('plate', 0x102536, 0, -0.143, 0.311, 0.31, 0.14, 0.126)
  for (const s of [-1, 1]) {
    b.draw('gem', cyan, 0.076 * s, 0.001, 0.411, 0.109, 0.046, 0.054, 0.21 * s, 0.31 * s, 0, 1)
    b.draw('gem', ice, 0.075 * s, 0.003, 0.43, 0.071, 0.019, 0.018, 0.21 * s, 0.31 * s, 0, 1)
    b.draw('box', gold, 0.188 * s, -0.119, 0.281, 0.036, 0.136, 0.039, 0.18 * s, 0.21 * s)
    b.draw('gem', cyan, 0.197 * s, -0.162, 0.29, 0.047, 0.094, 0.035, 0, 0, 0, 1)
    b.draw('box', 0x078a98, 0.155 * s, 0.171, 0.29, 0.015, 0.15, 0.058, 0.55 * s, 0, 0.68)
  }
  b.draw('gem', gold, 0, 0.171, 0.371, 0.095, 0.15, 0.051)
  b.draw('gem', cyan, 0, 0.17, 0.393, 0.05, 0.09, 0.024, 0, 0, 0, 1)
  b.pop()
}
function scarf(b, t, run, vy, dash, flow, menu, lean) {
  // Two independently fluttering ribbons, edged with embroidered bands.
  for (const s of [-1, 1]) {
    let x = -0.13,
      y = 0.57,
      z = s * 0.096
    const len = 0.102 + run * 0.036 + (s > 0 ? 0 : 0.036)
    for (let i = 0; i < 10; i++) {
      const u = i * 0.1
      const a =
        -lean * 0.84 +
        (menu ? 0.858 : 1.1) * (1 - run) * (1 - dash) +
        0.2 +
        0.26 * sin(5 * t - 6 * u + s * 0.8) -
        0.05 * vy -
        0.46 * u * (1 - run) +
        s * 0.1
      const dy = -len * sin(a),
        dx = -len * cos(a)
      const width = (s > 0 ? 0.18 : 0.26) * (1 - 0.16 * u) * (i === 9 ? 0.6 : 1)
      b.push(x + dx * 0.5, y + dy * 0.5, z, a, 0.09 * sin(t + u * 5))
      b.draw('box', s > 0 ? 0x12babc : 0x075678, 0, 0, 0, len * 1.16, width, 0.032)
      b.draw(
        'box',
        i === 8 ? gold : flow > 0.6 ? ice : cyan,
        0,
        width * 0.34,
        0.02,
        len * 1.08,
        0.017,
        0.014,
        0,
        0,
        0,
        1,
      )
      if (i === 7 || i === 8) b.draw('box', gold, 0, 0, 0.02, 0.024, width, 0.014, -0.23)
      b.pop()
      x += dx
      y += dy
      z += 0.009 * sin(t + u * 5)
    }
  }
}
function arm(b, s, angle, bend, blade, flow) {
  b.push(0, 0.444, 0.265 * s, angle)
  b.draw('plate', leather, 0, -0.11, 0, 0.174, 0.286, 0.149)
  b.draw('plate', gold, 0, -0.045, 0, 0.287, 0.125, 0.23)
  b.draw('plate', 0x50617d, 0, -0.018, 0.012 * s, 0.31, 0.17, 0.244)
  b.draw('plate', metal, 0, 0.038, 0.013 * s, 0.257, 0.117, 0.211)
  b.draw('gem', gold, 0, -0.036, 0.136 * s, 0.107, 0.166, 0.035)
  b.draw('gem', cyan, 0, -0.036, 0.151 * s, 0.058, 0.091, 0.022, 0, 0, 0, 1)
  b.push(0, -0.244, 0, bend)
  b.draw('taper', metal, 0, -0.111, 0, 0.173, 0.221, 0.153)
  b.draw('tube', bronze, 0, -0.058, 0, 0.173, 0.057, 0.168)
  b.draw('tube', gold, 0, -0.198, 0, 0.146, 0.035, 0.15)
  b.draw('stone', night, 0, -0.254, 0, 0.153, 0.177, 0.153)
  if (s > 0) {
    b.push(0, -0.254, 0, blade - angle - bend)
    sword(b, flow)
    b.pop()
  }
  b.pop()
  b.pop()
}
export function hero(b, g, menu) {
  const p = g.p,
    t = g.time,
    cycle = (p.anim || 0) * 13
  const sprint = clamp((p.vx - 6) / 3.2)
  const run = menu ? 0 : clamp(p.vx / 6),
    air = !menu && !p.ground,
    up = air ? clamp(0.5 + p.vy * 0.08) : 0,
    slide = p.crouch,
    dash = +(p.dash > 0 || p.ghost > 0),
    hurt = clamp(p.hurt / 0.3),
    land = clamp(p.land / 0.135) || 0,
    dead =
      g.status === 'dying' ? clamp((1.25 - g.dying) * 4) : g.status === 'dead' ? clamp(g.deathAge * 4) : 0,
    flow = g.flow / 100,
    swing = p.attack > 0 ? sin(PI * clamp((0.35 - p.attack) / 0.35) ** 0.73) : 0
  const cast = g.cast
  const roll = p.slide && p.dash > 0
  const stride = air || dash ? 0 : sin(cycle) * run * (1 - slide)
  const breath = sin(t * 2.7) * 0.016
  const bob = air ? 0 : run * (0.044 * cos(2 * cycle + PI) + 0.015)
  b.push(
    p.x,
    p.y +
      (roll
        ? 0.58
        : dash
          ? 0.57
          : 0.795 + 0.017 * run + bob - 0.145 * land - Math.max(dead, slide) * 0.606),
    0.05,
    roll ? PI * 2 * (p.dash / 0.22) : dead * 1.54 + slide * 0.53 * (1 - dead),
    menu ? -0.23 : 0,
  )
  for (const s of [-1, 1]) {
    const beat = cos(cycle) * s
    let hip = 0.28 * -s * (1 - run) + stride * s * (0.87 + 0.081 * sprint) + run * 0.23 + land * 0.6,
      knee = -0.13 - run * (0.2 + 0.98 * Math.max(0, beat)) - land,
      ankle = -0.14 * s
    if (air) {
      hip = 0.28 + s * (0.41 + up * 0.86)
      knee = s > 0 ? -0.88 : -1.25
    }
    if (slide) {
      hip += ((s > 0 ? 0.99 : 1.41) - hip) * slide
      knee += ((s > 0 ? -0.05 : -0.83) - knee) * slide
    }
    if (dash) {
      hip = s > 0 ? 1.08 : -0.86
      knee = s > 0 ? -1.26 : -0.57
    }
    if (roll) {
      hip = 1.69
      knee = -1.98
    }
    leg(b, s, hip, knee, ankle)
  }
  const lean = roll
    ? -1.31
    : -0.275 * run -
      0.119 * sprint -
      p.lean +
      hurt * 0.42 -
      land * 0.38 +
      (slide ? 0.83 * slide : dash ? -0.62 : air ? -0.18 * up : 0) -
      swing * 0.22
  b.push(0, breath, 0, lean)
  scarf(b, t, run, p.vy, dash, flow, menu, lean + (slide ? 0.86 * slide : 0))
  b.push(0, 0, 0, 0, menu ? 0.85 : 1.12 - stride * 0.24 - swing * 0.49)
  b.draw('taper', cloth, 0, 0.246, 0, 0.5, 0.518, 0.35)
  b.draw('plate', metal, 0, 0.346, 0.048, 0.523, 0.249, 0.341)
  b.draw('plate', 0x263552, 0, 0.334, 0.064, 0.502, 0.207, 0.334)
  b.draw('plate', leather, 0, 0.096, 0, 0.454, 0.127, 0.369)
  b.draw('box', gold, 0, 0.092, 0.183, 0.137, 0.096, 0.028)
  b.draw('box', night, 0, 0.092, 0.202, 0.084, 0.057, 0.017)
  for (const s of [-1, 1]) {
    b.draw('box', bronze, s * 0.12, 0.304, 0.205, 0.048, 0.302, 0.038, s * -0.61)
    b.draw('banner', cloth, s * 0.166, -0.05, 0.118, 0.211, 0.338, 2.2, s * 0.235)
    b.draw('box', gold, s * 0.184, -0.14, 0.131, 0.163, 0.024, 0.237, s * 0.235)
    b.draw('plate', teal, 0, 0.529 + s * 0.043, 0.035, 0.602, 0.149, 0.521, 0.18 * s)
  }
  b.draw('disc', gold, 0, 0.374, 0.249, 0.202, 0.202, 0.054)
  b.draw('disc', night, 0, 0.374, 0.28, 0.159, 0.159, 0.03)
  b.draw('thin', cyan, 0, 0.374, 0.3, 0.144, 0.144, 0.03, 0, 0, 0, 1)
  b.draw('gem', ice, 0, 0.374, 0.306, 0.075, 0.132, 0.034, 0, 0, 0, 1)
  b.pop()
  head(b, t, menu, hurt)
  arm(
    b,
    -1,
    slide ? 0.46 : dash ? 1.28 : cast ? 1.6 : stride * 0.96 - 0.06 + swing * 0.43,
    0.48 + 0.68 * run,
    0,
    flow,
  )
  const hand = roll ? 0.38 : slide ? 0.112 : dash ? -1.19 : -0.4 - stride * 0.65 - 0.11 * run
  arm(
    b,
    1,
    hand + swing * 1.94,
    0.37 + 0.25 * run + swing * 0.3,
    slide ? -2.371 : p.plunge ? -2.94 : 2.13 + swing * 2.82,
    flow,
  )
  b.pop()
  b.pop()
  if (swing > 0.16) {
    b.draw(
      'sweep',
      g.levels.flame ? 0xff8a30 : flow > 0.7 ? 0xffd260 : cyan,
      p.x + 0.23,
      p.y + 0.88,
      0.57,
      1.66,
      1.45,
      0.1,
      p.plunge ? -1.25 : 1 - swing * 1.45,
      0,
      0,
      1,
    )
  }
}
