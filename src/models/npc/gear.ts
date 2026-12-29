import {
  Sculpt,
  Finish as F,
  type Point,
  type Knot,
  sin,
  cos,
  side,
  sides,
  range,
  tau,
  spline
} from '../sculpt'
import type { Persona, Profile } from './cast'
import { gold, bronze, dark, leather, linen, wrist } from './tailor'

const steel = 0x7892a8,
  sage = 0x647d3b
function brim(m: Sculpt, id: Persona, p: Profile) {
  const broad = ['ridgeCourier', 'summitReceipt', 'harborFisher'].includes(id)
  const snow = id === 'ridgeCourier' || id === 'outpostYu'
  const helmet = id === 'gate',
    straw = id === 'harborFisher' || id === 'summitReceipt'
  const c = helmet
    ? steel
    : straw
      ? 0xe3a450
      : id === 'baker'
        ? 0xffebc9
        : id === 'groveCoal'
          ? 0x71514b
          : p.coat
  const material = helmet ? F.Enamel : straw ? F.Hide : F.Wool
  const r = broad ? 0.506 : helmet ? 0.379 : 0.366
  const tilt = id === 'ridgeCourier' ? 0.096 : id === 'baker' ? -0.043 : id === 'postroadQing' ? 0.073 : 0.025
  m.surface(c, material, m.res(50, 24), m.res(20, 11), (u, v) => {
    const a = u * tau,
      high = id === 'baker' || straw || id === 'outpostYu'
    const [radius, y] = spline(
      [
        [0.221, 1.519],
        [r, 1.527],
        [r, 1.554],
        [0.347, 1.578],
        [0.329, 1.666],
        [high ? 0.304 : 0.249, 1.763],
        [0.141, high ? 1.85 : 1.806],
        [0, high ? 1.886 : 1.828]
      ],
      v
    )
    const vol = (id === 'baker' ? 0.041 * Math.min(1, Math.max(0, (v - 0.412) * 4)) : 0.009) * sin(a * 9 + v)
    return {
      p: [
        sin(a) * (radius + vol) + tilt * v * 0.469,
        y + tilt * sin(a) * (1 - v) + vol,
        cos(a) * (radius + vol) - 0.022
      ],
      light: 0.76 + 0.26 * v + vol * 2
    }
  })
  const strip = (y: number, r: number, c: number, w: number, offset = 0) => {
    m.sweep(
      c,
      c === gold ? F.Brass : F.Wool,
      range(24).map((j) => {
        const a = (tau * j) / 23
        return [r * sin(a) + offset, y + tilt * sin(a) * 0.64, cos(a) * r - 0.022, w] as Knot
      }),
      m.res(9, 5),
      1,
      1,
      [0, 1, 0]
    )
  }
  strip(1.606, 0.346, helmet ? gold : p.scarf, 0.028, tilt * 0.42)
  if (broad) strip(1.523, r, p.trim, 0.012)
  if (helmet) {
    for (const s of sides) {
      m.sweep(
        steel,
        F.Enamel,
        [
          [s * 0.31, 1.58, 0, 0.079],
          [s * 0.321, 1.393, 0, 0.089],
          [s * 0.304, 1.29, 0.026, 0.071],
          [s * 0.283, 1.241, 0.079, 0.019]
        ],
        m.res(16, 8),
        2,
        1.65,
        [1, 0, 0]
      )
      m.oval(gold, F.Brass, [0.371 * s, 1.52, 0.041], [0.032, 0.064, 0.061])
    }
    for (const h of [0, 0.092])
      m.line(
        0x405772,
        F.Enamel,
        [
          [-0.339, 1.51, 0.084],
          [-0.252, 1.609 + h, 0.244],
          [0, 1.676 + h, 0.329],
          [0.252, 1.609 + h, 0.244],
          [0.339, 1.51, 0.084]
        ],
        0.023,
        4
      )
    for (let j = -3; j <= 3; j++)
      m.line(
        gold,
        F.Brass,
        [
          [j * 0.068, 1.666 - 0.005 * j * j, 0.326 - j * j * 0.006],
          [j * 0.068, 1.757 - 0.005 * j * j, 0.326 - j * j * 0.006]
        ],
        0.012
      )
    for (let j = -1; j <= 1; j++)
      m.sweep(
        0xb73c30,
        F.Silk,
        [
          [0, 1.767, 0, 0.036],
          [0.023 * j, 1.887, 0.032, 0.052],
          [0.073 * j, 1.943, -0.099, 0.061],
          [0.07 * j, 1.897, -0.25, 0.046],
          [0.073 * j, 1.75, -0.364, 0.001]
        ],
        m.res(14, 7),
        3,
        0.58
      )
  } else {
    if (snow)
      for (let j = 0; j < 7; j++) {
        const a = 4.097 + j * 0.246
        m.oval(
          0xf1eee4,
          F.Wool,
          [sin(a) * (r - 0.064), 1.551 + tilt * sin(a) * 0.91, cos(a) * (r - 0.064) - 0.014],
          [0.069, 0.024, 0.075],
          m.res(12, 7)
        )
      }
    m.ring(gold, F.Brass, [0.038, 1.604, 0.356], 0.044, 0.044, 0.009)
    m.oval(p.scarf, F.Enamel, [0.037, 1.603, 0.353], [0.037, 0.038, 0.011])
    if (id === 'outpostYu') {
      m.oval(linen, F.Wool, [0, 1.897, 0], [0.1, 0.088, 0.091], m.res(18, 10))
      for (const s of sides)
        m.sweep(
          linen,
          F.Wool,
          [
            [s * 0.264, 1.581, 0, 0.053],
            [s * 0.315, 1.391, 0.052, 0.078],
            [s * 0.296, 1.251, 0.106, 0.057],
            [s * 0.254, 1.191, 0.12, 0.018]
          ],
          m.res(13, 8),
          2,
          1.31
        )
    }
  }
}

function pack(m: Sculpt, p: Profile, id: Persona) {
  const tall = id === 'summitReceipt',
    d = 0.155 * p.waist
  const h = tall ? 1.38 : id === 'ridgeCourier' ? 1.084 : 0.926
  m.loft(
    leather,
    F.Hide,
    [
      [0, 0.52, -d - 0.085, 0.094, 0.048],
      [0, 0.555, -d - 0.085, 0.195, 0.097],
      [0, 0.666, -d - 0.104, 0.246, 0.12],
      [0, h, -d - 0.104, 0.225, 0.123],
      [0, h + 0.051, -d - 0.105, 0.153, 0.068],
      [0, h + 0.051, -d - 0.105, 0, 0]
    ],
    0.01,
    m.res(24, 13)
  )
  for (const s of sides)
    m.line(
      bronze,
      F.Hide,
      [
        [0.103 * s, 0.694, d + 0.016],
        [0.181 * s, 1.045, 0.089],
        [0.149 * s, 1.084, -0.075],
        [0.122 * s, 1.023, -d - 0.208],
        [0.122 * s, 0.701, -d - 0.217],
        [0.105 * s, 0.593, -d - 0.175]
      ],
      0.023,
      3
    )
  m.sweep(
    p.trim,
    F.Hide,
    [
      [-0.213, h - 0.032, -d - 0.148, 0.031],
      [-0.112, h - 0.073, -d - 0.215, 0.056],
      [0, h - 0.095, -d - 0.222, 0.064],
      [0.122, h - 0.073, -d - 0.215, 0.056],
      [0.213, h - 0.032, -d - 0.148, 0.031]
    ],
    m.res(14, 8),
    2,
    0.45,
    [0, 1, 0]
  )
  m.oval(gold, F.Brass, [0, h - 0.124, -d - 0.249], [0.029, 0.034, 0.019])
  if (tall)
    for (let j = 0; j < 3; j++) {
      const y = 1.115 + j * 0.126
      m.sweep(
        [p.scarf, p.trim, p.coat][j],
        F.Wool,
        [
          [-0.394, y, -0.37, 0.062],
          [0, y, -0.363, 0.073],
          [0.396, y, -0.37, 0.062]
        ],
        m.res(17, 9)
      )
      m.line(
        linen,
        F.Wool,
        [
          [0.276, y - 0.068, -0.4],
          [0.286, y, -0.443],
          [0.276, y + 0.067, -0.396]
        ],
        0.006,
        2
      )
    }
}

function capAccessories(m: Sculpt, id: Persona, p: Profile) {
  if (
    [
      'gate',
      'ridgeCourier',
      'postroadQing',
      'baker',
      'harborDock',
      'harborFisher',
      'groveCoal',
      'capitalBoatman',
      'saltLiang',
      'summitReceipt',
      'outpostYu'
    ].includes(id)
  )
    brim(m, id, p)
  if (['harborKwai', 'saltShuo', 'seabedMan', 'saltWell'].includes(id)) {
    const c = id === 'saltShuo' ? p.scarf : p.coat
    m.surface(
      c,
      F.Wool,
      m.res(43, 21),
      m.res(21, 11),
      (u, v) => {
        const gap = 1.112 * Math.min(1, v * 2.226)
        const a = gap + (tau - gap * 2) * u,
          [radius, y] = spline(
            [
              [0, 1.82],
              [0.36, 1.739],
              [0.377, 1.543],
              [0.364, 1.334],
              [0.31, 1.125],
              [0.199, 1.049]
            ],
            v
          )
        return {
          p: [sin(a) * radius, y + 0.005 * sin(7 * a + v), cos(a) * radius - 0.048],
          light: 0.73 + 0.29 * cos(v)
        }
      },
      false
    )
    for (const s of sides)
      m.sweep(
        p.trim,
        F.Wool,
        [
          [s * 0.239, 1.083, 0.052, 0.029],
          [s * 0.329, 1.345, 0.11, 0.044],
          [s * 0.298, 1.508, 0.154, 0.038],
          [s * 0.183, 1.586, 0.228, 0.036],
          [0, 1.617, 0.266, 0.041]
        ],
        m.res(14, 8),
        3
      )
    m.oval(c, F.Wool, [0, 1.63, -0.072], [0.352, 0.193, 0.331], m.res(25, 14))
    if (id === 'saltShuo') {
      for (let j = 0; j < 2; j++)
        m.sweep(
          p.scarf,
          F.Wool,
          [
            [-0.302, 1.383 - j * 0.069, 0, 0.051],
            [-0.191, 1.252 - j * 0.071, 0.205, 0.074],
            [0.031, 1.216 - j * 0.072, 0.235, 0.068],
            [0.224, 1.29 - j * 0.069, 0.181, 0.069],
            [0.276, 1.404 - j * 0.069, 0.05, 0.043]
          ],
          m.res(15, 7),
          2,
          0.64,
          [0, 1, 0]
        )
      for (let j = 0; j < 7; j++)
        m.oval(
          linen,
          F.Enamel,
          [0.175 + 0.017 * j, 1.226 + 0.022 * j, 0.267 - 0.017 * j],
          [0.011, 0.016, 0.009],
          6
        )
    }
  }
  if (id === 'elder' || id === 'chime' || id === 'seabedMan') {
    const top = id === 'seabedMan'
    for (const s of sides) {
      if (id === 'chime' && s < 0) continue
      const y = top ? 1.621 : 1.359
      const x = s * 0.117
      m.ring(
        bronze,
        F.Brass,
        [x, y, top ? 0.342 : 0.287],
        0.096,
        0.087,
        id === 'chime' ? 0.022 : top ? 0.026 : 0.009
      )
      m.ring(gold, F.Brass, [x, y, top ? 0.361 : 0.298], 0.093, 0.086, 0.005)
      m.line(
        leather,
        F.Hide,
        [
          [x + s * 0.093, y, 0.284],
          [s * 0.257, y + 0.021, 0.171],
          [s * 0.305, 1.389, 0.05]
        ],
        0.012,
        2
      )
      if (s === -1)
        for (let j = 0; j < 4; j++)
          m.line(
            linen,
            F.Wool,
            [
              [-0.224 - j * 0.006, y + 0.015, 0.267 - j * 0.01],
              [-0.224 - j * 0.006, y - 0.012, 0.267 - j * 0.01]
            ],
            0.008
          )
      if (id === 'chime') {
        m.line(
          gold,
          F.Brass,
          [
            [x + 0.027, y - 0.095, 0.278],
            [0.192, 1.23, 0.246],
            [0.235, 1.125, 0.1]
          ],
          0.006,
          3
        )
        m.ring(0x74b7b4, F.Enamel, [x, y, 0.302], 0.076, 0.073, 0.006, -1.51, -0.38)
      }
    }
    if (id !== 'chime')
      m.line(
        gold,
        F.Brass,
        [
          [-0.03, top ? 1.62 : 1.364, 0.285],
          [0, top ? 1.662 : 1.382, 0.3],
          [0.03, top ? 1.62 : 1.364, 0.285]
        ],
        0.008
      )
  }
  if (['shop', 'ridgeHe', 'chime', 'saltLan', 'capitalMedic', 'capitalMoon', 'harborCook'].includes(id)) {
    const h = p.style === '髻' ? 1.746 : 1.565
    m.line(
      id === 'ridgeHe' ? leather : gold,
      F.Brass,
      [
        [-0.223, h - 0.136, -0.123],
        [0.22, h + 0.09, -0.062]
      ],
      0.016
    )
    m.oval(
      id === 'capitalMedic' ? 0x579451 : p.scarf,
      F.Enamel,
      [0.218, h + 0.091, -0.062],
      [0.051, 0.051, 0.051]
    )
    m.line(
      gold,
      F.Brass,
      [
        [0.224, h + 0.091, -0.062],
        [0.299, h + 0.07, -0.042],
        [0.32, h - 0.015, -0.011]
      ],
      0.008,
      3
    )
    m.oval(gold, F.Brass, [0.32, h - 0.031, -0.011], [0.017, 0.03, 0.017])
  }
  if (id === 'groveTao') {
    m.sweep(
      linen,
      F.Wool,
      range(40).map((j) => {
        const a = (j * tau) / 39
        return [0.29 * sin(a), 1.508 + 0.02 * cos(a), 0.247 * cos(a) - 0.043, 0.048] as Knot
      }),
      m.res(13, 8),
      1,
      0.67,
      [0, 1, 0]
    )
    for (const s of sides)
      m.sweep(
        linen,
        F.Wool,
        [
          [0.235, 1.5, -0.217, 0.035],
          [0.304, 1.526 + 0.069 * s, -0.199, 0.059],
          [0.387, 1.496 + 0.075 * s, -0.184, 0.005]
        ],
        10,
        3,
        0.36
      )
  }
  if (id === 'capitalKeeper') {
    m.sweep(
      leather,
      F.Hide,
      [
        [0.315, 1.336, 0.128, 0.017],
        [0.331, 1.409, 0.037, 0.021],
        [0.374, 1.478, -0.111, 0.022],
        [0.398, 1.527, -0.159, 0.008]
      ],
      10,
      3
    )
    m.line(
      p.trim,
      F.Wool,
      [
        [0.334, 1.423, 0.018],
        [0.347, 1.445, -0.03]
      ],
      0.022
    )
  }
  if (
    [
      'groveElder',
      'groveYounger',
      'groveOak',
      'groveQing',
      'saltJi',
      'capitalChild',
      'capitalDeck',
      'childhood',
      'summitWalker'
    ].includes(id)
  ) {
    const acorn = id === 'groveOak' || id === 'capitalChild'
    for (let j = 0; j < (acorn ? 2 : 4); j++) {
      const c = acorn ? sage : j % 2 ? p.trim : p.scarf
      m.sweep(
        c,
        F.Silk,
        [
          [0.227, 1.527, 0.211, 0.012],
          [0.283 + 0.026 * cos(j * 2), 1.556 + 0.066 * sin(j * 2), 0.222, 0.046],
          [0.298 + 0.091 * cos(j * 2), 1.58 + 0.11 * sin(j * 2), 0.196, 0.001]
        ],
        m.res(12, 6),
        2,
        0.46
      )
    }
    m.oval(acorn ? bronze : gold, F.Brass, [0.234, 1.525, 0.239], [0.041, 0.048, 0.028])
  }
}
export function gear(m: Sculpt, id: Persona, p: Profile) {
  if (id === 'groveCoal') {
    m.object('Padding', 'Root')
    m.loft(
      0x776689,
      F.Wool,
      [
        [0, 0.008, -0.218, 0.126, 0.066],
        [0, 0.052, -0.218, 0.329, 0.096],
        [0, 0.788, -0.218, 0.348, 0.109],
        [0, 1.017, -0.218, 0.294, 0.105],
        [0, 1.115, -0.218, 0.264, 0.066],
        [0, 1.132, -0.218, 0.082, 0.061]
      ],
      0.019,
      m.res(23, 13)
    )
  }
  m.object('Headgear', 'Head')
  capAccessories(m, id, p)
  m.object('Body', 'Torso')
  if (['ridgeCourier', 'postroadQing', 'summitReceipt', 'saltCarrier', 'summitWalker'].includes(id))
    pack(m, p, id)
  if (
    [
      'harborLan',
      'groveQing',
      'capitalKeeper',
      'groveCen',
      'capitalBoatman',
      'capitalDeck',
      'harborFisher',
      'saltShuo',
      'capitalMedic',
      'groveElder',
      'groveYounger'
    ].includes(id)
  ) {
    const q = id === 'groveQing' || id === 'groveCen'
    const d = 0.156 * p.waist
    m.sweep(
      q ? 0xe2af66 : leather,
      q ? F.Wool : F.Hide,
      [
        [0.193, 0.673, d * 0.84, 0.031],
        [-0.018, 0.839, d + 0.021, 0.033],
        [-0.162, 1.056, 0.116, 0.032],
        [-0.179, 1.073, -0.025, 0.032],
        [-0.127, 1.011, -0.141, 0.035],
        [0.142, 0.719, -d, 0.034],
        [0.232, 0.691, 0, 0.033],
        [0.193, 0.673, d * 0.84, 0.03]
      ],
      m.res(13, 7),
      3,
      0.6
    )
    if (q)
      for (let j = 0; j < 2; j++)
        m.line(
          p.trim,
          F.Wool,
          [
            [0.193, 0.673, d * 0.84],
            [-0.018, 0.839 + j * 0.013, d + 0.054],
            [-0.162, 1.056 + j * 0.012, 0.15]
          ],
          0.005,
          4
        )
    m.ring(gold, F.Brass, [-0.12, 0.996, 0.167], 0.032, 0.03, 0.008)
  }
  if (id === 'groveCen' || id === 'capitalRelief' || id === 'summitWalker') {
    for (let j = 0; j < 29; j++) {
      const a = 0.752 + j * 0.171
      m.sweep(
        id === 'groveCen' ? (j % 3 ? 0xaf8145 : 0xcd9f57) : p.coat,
        F.Wool,
        [
          [sin(a) * 0.125, 1.074, 0.117 * cos(a), 0.032],
          [sin(a) * 0.317, 1.011, 0.235 * cos(a), 0.042],
          [sin(a) * 0.354, 0.901, 0.245 * cos(a), 0.046],
          [sin(a) * 0.381, 0.801 + 0.048 * sin(j * 4), 0.294 * cos(a), 0.011]
        ],
        m.res(8, 5),
        2,
        0.61,
        [cos(a), 0, -sin(a)]
      )
    }
  }
  if (id === 'capitalRelief') {
    m.sweep(
      linen,
      F.Wool,
      [
        [-0.188, 0.972, 0.177, 0.048],
        [-0.124, 0.957, 0.204, 0.056],
        [-0.049, 0.944, 0.229, 0.059]
      ],
      m.res(17, 8),
      2,
      0.23,
      [0, 1, 0]
    )
    for (let i = 0; i < 3; i++)
      m.line(
        dark,
        F.Clay,
        [
          [-0.15 + i * 0.024, 0.974, 0.222 + i * 0.005],
          [-0.151 + i * 0.024, 0.936, 0.223 + i * 0.004]
        ],
        0.006
      )
    m.oval(bronze, F.Brass, [-0.182, 0.999, 0.193], [0.014, 0.016, 0.011])
  }
  if (id === 'saltShuo') {
    for (const s of sides) {
      const x = 0.194 * s,
        h = s > 0 ? 1.944 : 1.589
      m.line(
        leather,
        F.Hide,
        [
          [x, 0.385, -0.27],
          [x * 1.556, h, -0.474]
        ],
        0.034
      )
      for (const y of [0, 0.042, 0.112])
        m.oval(gold, F.Brass, [x * (1.556 - 0.407 * y), h - y, -0.474 + 0.14 * y], [0.042, 0.023, 0.041])
    }
  }
  if (id === 'harborLan') {
    m.oval(bronze, F.Bronze, [0, 0.835, -0.208], [0.211, 0.207, 0.059], m.res(29, 14))
    for (let j = 0; j < 2; j++)
      m.ring(gold, F.Brass, [0, 0.835, -0.258], 0.161 - j * 0.056, 0.161 - j * 0.056, 0.011)
    for (const s of sides) m.oval(gold, F.Brass, [-0.12 + 0.033 * s, 0.879, 0.193], [0.016, 0.035, 0.013])
  }
  if (id === 'capitalBoatman' || id === 'capitalDeck') {
    for (const s of sides)
      m.sweep(
        p.coat,
        F.Wool,
        [
          [s * 0.133, 0.758, 0.146, 0.054],
          [s * 0.137, 0.951, 0.113, 0.072],
          [s * 0.176, 1.046, 0, 0.065],
          [s * 0.137, 0.978, -0.117, 0.067],
          [s * 0.133, 0.756, -0.127, 0.065]
        ],
        m.res(16, 8),
        2
      )
    for (const y of [0.796, 0.889, 0.973])
      m.line(
        p.trim,
        F.Hide,
        [
          [-0.15, y, 0.195],
          [0.144, y, 0.195]
        ],
        0.012
      )
  }
  if (id === 'shop') {
    for (let j = 0; j < 3; j++) {
      const x = -0.276 + j * 0.039
      m.ring(gold, F.Brass, [x, 0.656, 0.066 + j * 0.035], 0.026, 0.033, 0.007)
      m.line(
        gold,
        F.Brass,
        [
          [x, 0.63, 0.066 + j * 0.035],
          [x, 0.522 - j * 0.024, 0.084 + j * 0.035],
          [x + 0.026, 0.522 - j * 0.024, 0.084 + j * 0.035]
        ],
        0.01
      )
    }
  }
  if (id === 'groveQing' || id === 'capitalWen') {
    m.line(
      gold,
      F.Brass,
      [
        [-0.127, 1.041, 0.17],
        [-0.182, 0.954, 0.167],
        [-0.131, 0.886, 0.187]
      ],
      0.005,
      3
    )
    m.sweep(
      id === 'groveQing' ? bronze : linen,
      F.Hide,
      [
        [-0.128, 0.91, 0.188, 0.026],
        [-0.128, 0.862, 0.197, id === 'groveQing' ? 0.026 : 0.055],
        [-0.128, 0.821, 0.198, 0.026]
      ],
      m.res(12, 7),
      2,
      0.44
    )
    m.line(
      dark,
      F.Hide,
      [
        [-0.146, 0.879, 0.217],
        [-0.113, 0.88, 0.217]
      ],
      0.005
    )
  }
}

function flower(m: Sculpt, x: number, y: number, z: number, r: number, c: number) {
  const sun = c === 0xffb829
  const petals = sun ? 8 : 7
  for (let j = 0; j < petals; j++) {
    const a = (tau * j) / petals
    m.sweep(
      c,
      F.Silk,
      [
        [x, y, z, 0.002],
        [x + r * 0.59 * sin(a), y + r * 0.59 * cos(a), z - 0.009, 0.41 * r],
        [x + r * sin(a), y + r * cos(a), z, 0.003]
      ],
      m.res(9, 5),
      1,
      0.56
    )
  }
  m.oval(
    sun ? 0x8e4224 : gold,
    sun ? F.Wool : F.Brass,
    [x, y, z],
    [0.38 * r, 0.38 * r, 0.31 * r],
    m.res(11, 6)
  )
}
function note(m: Sculpt, x: number, y: number, z: number, seal: boolean) {
  m.sweep(
    linen,
    F.Wool,
    [
      [x - 0.129, y, z, 0.064],
      [x, y, z, 0.076],
      [x + 0.126, y, z, 0.064]
    ],
    m.res(12, 8),
    2,
    0.113,
    [0, 1, 0]
  )
  m.line(
    bronze,
    F.Hide,
    [
      [x - 0.12, y + 0.061, z + 0.008],
      [x, y - 0.016, z + 0.013],
      [x + 0.12, y + 0.061, z + 0.008]
    ],
    0.003
  )
  if (seal) m.oval(0xb12a2c, F.Enamel, [x, y - 0.009, z + 0.014], [0.031, 0.03, 0.012], m.res(13, 7))
}
function carriedPot(m: Sculpt) {
  m.object('Pot', 'Torso')
  m.loft(0xbc572d, F.Wool, [
    [0, 0.723, 0.312, 0.079, 0.078],
    [0, 0.756, 0.312, 0.129, 0.124],
    [0, 0.916, 0.312, 0.165, 0.156],
    [0, 0.933, 0.312, 0.178, 0.172],
    [0, 0.978, 0.312, 0.174, 0.172],
    [0, 0.978, 0.312, 0.146, 0.133],
    [0, 0.957, 0.312, 0.001, 0.001]
  ])
  m.loft(0xea9452, F.Wool, [
    [0, 0.925, 0.312, 0.163, 0.156],
    [0, 0.933, 0.312, 0.181, 0.175],
    [0, 0.98, 0.312, 0.178, 0.174],
    [0, 0.981, 0.312, 0.14, 0.13]
  ])
  m.oval(0x422b27, F.Wool, [0, 0.979, 0.312], [0.143, 0.009, 0.133], m.res(16, 9))
  m.line(
    0x448450,
    F.Wool,
    [
      [0, 0.96, 0.32],
      [0.027, 1.121, 0.347]
    ],
    0.012
  )
  for (let j = 0; j < 6; j++) {
    const a = (tau * j) / 6
    m.sweep(
      j % 2 ? 0x4e9443 : 0x87ae52,
      F.Wool,
      [
        [0, 0.954, 0.312, 0.008],
        [0.089 * sin(a), 1.038, 0.312 + 0.093 * cos(a), 0.047],
        [0.143 * sin(a), 1.069, 0.312 + 0.144 * cos(a), 0.001]
      ],
      m.res(9, 6),
      2,
      0.6
    )
  }
  flower(m, 0.027, 1.121, 0.347, 0.097, 0xffb829)
}
export function tools(m: Sculpt, id: Persona, p: Profile) {
  const [sx, sy, sz] = wrist(p, 1),
    x = sx - 0.006,
    y = sy,
    z = sz + 0.068
  m.joint('Tool', 'GripL', [x, y, z])
  if (id === 'capitalChild') carriedPot(m)
  if (id === 'ridgeCourier') {
    m.object('RouteFlag', 'GripL')
    m.line(
      leather,
      F.Hide,
      [
        [x, 0.653, z],
        [x, 1.232, z]
      ],
      0.014
    )
    m.oval(gold, F.Brass, [x, 1.235, z], [0.025, 0.029, 0.024])
    m.joint('Pennant', 'GripL', [x, 1.122, z])
    m.bone = 'Pennant'
    m.surface(
      0xd14226,
      F.Silk,
      m.res(15, 8),
      m.res(8, 4),
      (u, v) => ({
        p: [x + 0.269 * u, 1.087 + v * 0.142 - 0.041 * u * u, z + 0.038 * sin(7 * u + v)],
        color: v < 0.15 || v > 0.87 ? gold : p.scarf
      }),
      false
    )
  }
  m.object('Prop', 'Tool')
  const rod = (c: number, a: number, b: number, r = 0.017) =>
    m.line(
      c,
      F.Hide,
      [
        [x, a, z],
        [x, b, z]
      ],
      r
    )
  switch (p.tool) {
    case '杖':
    case '矛': {
      const pole = p.tool === '矛',
        h = pole ? 1.545 : 1.036
      rod(leather, 0.035, h, 0.024)
      for (const a of [0.043, 0.225, 0.668, 0.897, h])
        m.oval(gold, F.Brass, [x, a, z], [0.032, 0.027, 0.031], m.res(13, 7))
      if (pole) {
        m.loft(
          steel,
          F.Enamel,
          [
            [x, h, z, 0.021, 0.023],
            [x, h + 0.101, z, 0.079, 0.046],
            [x, h + 0.143, z, 0.071, 0.034],
            [x, h + 0.426, z, 0.001, 0.001]
          ],
          0,
          8
        )
        m.line(
          gold,
          F.Brass,
          [
            [x, h, z + 0.025],
            [x, h + 0.114, z + 0.044],
            [x, h + 0.344, z + 0.012]
          ],
          0.007
        )
      } else {
        m.line(
          leather,
          F.Hide,
          [
            [x, h, z],
            [x + 0.044, h + 0.058, z],
            [x + 0.116, h + 0.023, z],
            [x + 0.116, h - 0.039, z],
            [x + 0.082, h - 0.063, z]
          ],
          0.026,
          4
        )
        m.oval(p.scarf, F.Enamel, [x + 0.076, h - 0.044, z], [0.016, 0.018, 0.026])
      }
      break
    }
    case '秤': {
      rod(bronze, 0.674, 1.189)
      m.ring(gold, F.Brass, [x, 1.211, z], 0.029, 0.032, 0.007)
      m.line(
        gold,
        F.Brass,
        [
          [x - 0.203, 1.117, z],
          [x, 1.153, z],
          [x + 0.203, 1.132, z]
        ],
        0.014
      )
      for (const s of sides) {
        const d = x + 0.194 * s,
          h = 0.935 + s * 0.008
        for (let i = 0; i < 3; i++)
          m.line(
            bronze,
            F.Brass,
            [
              [d, 1.124, z],
              [d + 0.083 * sin((i * tau) / 3), h, z + 0.083 * cos((i * tau) / 3)]
            ],
            0.003
          )
        m.loft(
          gold,
          F.Brass,
          [
            [d, h - 0.031, z, 0, 0],
            [d, h - 0.017, z, 0.067, 0.067],
            [d, h, z, 0.086, 0.086],
            [d, h, z, 0.074, 0.074],
            [d, h - 0.019, z, 0, 0]
          ],
          0,
          m.res(17, 9)
        )
      }
      break
    }
    case '饼': {
      m.oval(id === 'baker' ? linen : steel, F.Enamel, [x, y + 0.068, z], [0.17, 0.024, 0.151])
      const flat = id === 'ridgeHe'
      m.oval(0xde8432, F.Wool, [x, y + 0.095, z], [0.155, flat ? 0.024 : 0.081, 0.115], m.res(23, 11))
      for (let j = -1; j <= 1; j++)
        m.sweep(
          flat ? 0x9a4b22 : 0xffcd78,
          F.Wool,
          [
            [x + j * 0.068 - 0.041, y + (flat ? 0.114 : 0.147), z - 0.057, 0.003],
            [x + j * 0.067, y + (flat ? 0.117 : 0.174) - j * j * 0.008, z, 0.012],
            [x + j * 0.068 + 0.028, y + (flat ? 0.115 : 0.153), z + 0.058, 0.003]
          ],
          6,
          2
        )
      break
    }
    case '铜片': {
      const triangle: Point[] = [
        [x - 0.089, y + 0.066, z],
        [x + 0.092, y + 0.066, z],
        [x, y + 0.216, z],
        [x - 0.089, y + 0.066, z]
      ]
      m.line(gold, F.Brass, triangle, 0.011)
      m.surface(
        bronze,
        F.Bronze,
        6,
        6,
        (u, v) => ({ p: [x + (0.17 * u - 0.085) * (1 - v), y + 0.067 + v * 0.146, z] }),
        false
      )
      m.ring(gold, F.Brass, [x, y + 0.119, z + 0.007], 0.027, 0.027, 0.006)
      for (let j = 0; j < 8; j++) {
        const a = (tau * j) / 8
        m.line(
          gold,
          F.Brass,
          [
            [x + 0.037 * sin(a), y + 0.119 + 0.037 * cos(a), z],
            [x + 0.047 * sin(a), y + 0.119 + 0.047 * cos(a), z]
          ],
          0.004
        )
      }
      break
    }
    case '信':
    case '纸':
    case '交班牌':
    case '药': {
      if (p.tool === '纸' && id === 'capitalChild') {
        m.oval(linen, F.Wool, [x, y + 0.071, z], [0.066, 0.071, 0.064], 8)
        m.oval(bronze, F.Hide, [x + 0.036, y + 0.106, z + 0.049], [0.016, 0.025, 0.015], 8)
      } else if (p.tool === '信' || p.tool === '纸') note(m, x, y + 0.092, z, p.tool === '信')
      else {
        m.sweep(
          p.tool === '药' ? linen : bronze,
          F.Hide,
          [
            [x, y + 0.02, z, 0.072],
            [x, y + 0.091, z, 0.089],
            [x, y + 0.202, z, 0.077]
          ],
          m.res(17, 8),
          1,
          0.36
        )
        for (let j = 0; j < 2; j++)
          m.line(
            p.scarf,
            F.Silk,
            [
              [x - 0.062 * j, y + 0.116 - 0.059 * (1 - j), z + 0.034],
              [x + 0.062 * j, y + 0.116 + 0.059 * (1 - j), z + 0.034]
            ],
            0.013
          )
      }
      break
    }
    case '旗': {
      rod(bronze, 0.617, 1.452)
      m.oval(gold, F.Brass, [x, 1.459, z], [0.031, 0.047, 0.03])
      m.joint('Pennant', 'Tool', [x, 1.33, z])
      m.bone = 'Pennant'
      m.surface(
        0xd14226,
        F.Silk,
        m.res(24, 12),
        m.res(8, 4),
        (u, v) => ({
          p: [x + 0.395 * u, 1.221 + v * 0.191 + 0.062 * u * u, z + 0.038 * sin(8 * u + v)],
          color: v < 0.13 || v > 0.87 ? gold : 0xe25427
        }),
        false
      )
      break
    }
    case '灯':
    case '钟': {
      const bell = p.tool === '钟'
      m.ring(gold, F.Brass, [x, y - 0.07, z], 0.069, 0.078, 0.009)
      m.loft(bronze, F.Bronze, [
        [x, 0.391, z, 0.092, 0.088],
        [x, 0.412, z, 0.119, 0.098],
        [x, 0.436, z, 0.111, 0.095],
        [x, 0.564, z, 0.085, 0.081],
        [x, 0.603, z, 0.107, 0.103],
        [x, 0.646, z, 0.037, 0.035],
        [x, 0.648, z, 0.004, 0.004]
      ])
      if (!bell) m.oval(0xffb32f, F.Glow, [x, 0.522, z], [0.119, 0.104, 0.115])
      else m.oval(gold, F.Brass, [x, 0.367, z], [0.034, 0.042, 0.03])
      for (let j = 0; j < 6; j++) {
        const a = (tau * j) / 6
        m.line(
          gold,
          F.Brass,
          [
            [x + 0.09 * sin(a), 0.416, z + 0.087 * cos(a)],
            [x + 0.12 * sin(a), 0.513, z + 0.113 * cos(a)],
            [x + 0.101 * sin(a), 0.61, z + 0.104 * cos(a)]
          ],
          0.006,
          2
        )
      }
      break
    }
    case '绳':
    case '钩':
    case '哨': {
      if (p.tool === '钩') {
        rod(steel, 0.45, 1.091, 0.024)
        m.sweep(
          steel,
          F.Enamel,
          [
            [x, 1.08, z, 0.024],
            [x + 0.021, 1.142, z, 0.022],
            [x + 0.093, 1.151, z, 0.022],
            [x + 0.123, 1.091, z, 0.016],
            [x + 0.105, 1.051, z, 0.001]
          ],
          m.res(13, 8),
          3
        )
      } else {
        for (let i = -1; i <= 1; i++)
          m.ring(
            i ? 0xc18b4d : 0xe2b871,
            F.Hide,
            [x + i * 0.012, y - 0.133, z + i * 0.021],
            0.128,
            0.146,
            0.015
          )
        m.line(
          linen,
          F.Hide,
          [
            [x + 0.132, y - 0.12, z],
            [x + 0.175, 0.522, z],
            [x + 0.114, 0.413, z]
          ],
          0.014,
          3
        )
      }
      break
    }
    case '竹片':
    case '匙': {
      rod(id === 'seabedMan' ? 0xce9958 : bronze, 0.659, 1.086, 0.016)
      if (p.tool === '匙') m.oval(gold, F.Brass, [x, 1.127, z], [0.06, 0.08, 0.028])
      else
        m.sweep(
          0xe4bd6d,
          F.Hide,
          [
            [x, 1.062, z, 0.013],
            [x, 1.179, z, 0.047],
            [x, 1.308, z, 0.041]
          ],
          m.res(14, 7),
          2,
          0.213
        )
      break
    }
    case '草': {
      for (let j = -1; j <= 1; j++) {
        const a = x + j * 0.071,
          b = y + 0.178 + j * 0.046
        m.line(
          sage,
          F.Hide,
          [
            [x, y - 0.082, z],
            [x, y, z],
            [a, b, z]
          ],
          0.006,
          2
        )
        flower(m, a, b, z, 0.065, id === 'groveElder' ? linen : 0xe96538)
      }
      break
    }
    case '鸟': {
      m.oval(0xcd773c, F.Wool, [x, y + 0.104, z], [0.087, 0.059, 0.051])
      m.oval(0xde9550, F.Wool, [x - 0.057, y + 0.151, z], [0.054, 0.056, 0.045])
      m.sweep(
        gold,
        F.Hide,
        [
          [x - 0.085, y + 0.148, z, 0.023],
          [x - 0.148, y + 0.143, z, 0.001]
        ],
        7
      )
      m.oval(dark, F.Iris, [x - 0.084, y + 0.161, z + 0.038], [0.009, 0.009, 0.007])
      m.sweep(
        0xb55b2e,
        F.Hide,
        [
          [x + 0.051, y + 0.101, z, 0.032],
          [x + 0.139, y + 0.144, z, 0.014]
        ],
        10
      )
      break
    }
    case '杯':
    case '水袋': {
      const cup = p.tool === '杯'
      const h = y + (cup ? 0.044 : -0.303)
      if (!cup) m.ring(gold, F.Brass, [x, y - 0.071, z], 0.058, 0.077, 0.008)
      m.loft(cup ? 0xad5d2e : 0x5d3a29, F.Hide, [
        [x, h, z, 0.049, 0.049],
        [x, h + 0.018, z, 0.079, 0.079],
        [x, h + 0.101, z, 0.088, 0.088],
        [x, h + 0.148, z, cup ? 0.093 : 0.033, cup ? 0.093 : 0.033],
        [x, h + 0.156, z, cup ? 0.076 : 0.03, cup ? 0.076 : 0.03],
        [x, h + 0.071, z, 0.001, 0.001]
      ])
      if (cup) m.ring(bronze, F.Hide, [x + 0.089, h + 0.083, z], 0.063, 0.048, 0.012)
      break
    }
    case '花': {
      carriedPot(m)
      m.object('Pliers', 'Tool')
      for (const s of sides) {
        m.bone = 'Blade' + side(s)
        m.joint(m.bone, 'Tool', [x, 0.918, z])
        m.line(
          leather,
          F.Hide,
          [
            [x + 0.045 * s, 0.627 + 0.051 * s, z],
            [x + 0.014 * s, y, z],
            [x, 0.918, z]
          ],
          0.015
        )
        m.sweep(
          steel,
          F.Enamel,
          [
            [x, 0.904, z, 0.026],
            [x - 0.044 * s, 0.987, z, 0.018],
            [x - 0.031 * s, 1.052, z, 0.024],
            [x - (s < 0 ? 0.026 : 0.002), 1.064, z, 0.013]
          ],
          8
        )
      }
      m.bone = 'Tool'
      m.oval(gold, F.Brass, [x, 0.919, z + 0.015], [0.021, 0.021, 0.009])
      m.object('Weld', 'BladeR')
      m.line(
        gold,
        F.Brass,
        [
          [x + 0.036, 1.045, z + 0.008],
          [x + 0.002, 1.068, z + 0.011]
        ],
        0.016
      )
      break
    }
  }
}
