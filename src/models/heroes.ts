import {
  Sculpt,
  Finish as F,
  type Point,
  type Knot,
  range,
  side,
  sides,
  sin,
  cos,
  abs,
  tau,
  PI,
  mix
} from './sculpt'
import { portrait } from './portraits'
import type { ActorLook } from './index'

const gold = 0xeea741,
  light = 0xffdb80,
  wine = 0x892431,
  red = 0xcc2934
const leather = 0x65332c,
  saddle = 0x985138,
  seam = 0xc3774b,
  skin = 0xf6a576
const navy = 0x234368,
  ink = 0x302130,
  cream = 0xffe4b9
function sun(m: Sculpt, [x, y, z]: Point, r: number, dir = 1) {
  m.oval(gold, F.Brass, [x, y, z], [r * 0.45, r * 0.45, r * 0.117])
  m.ring(light, F.Brass, [x, y, z + r * 0.06 * dir], r * 0.435, r * 0.435, r * 0.049)
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4
    const ray = (d: number, w: number): Knot => [x + r * sin(a) * d, y + r * cos(a) * d, z, w * r]
    m.sweep(
      i % 2 ? gold : light,
      F.Brass,
      [ray(0.5, 0.06), ray(0.627, 0.127), ray(i % 2 ? 0.849 : 1, 0.002)],
      m.res(8, 5),
      1,
      0.65,
      [cos(a), -sin(a), 0]
    )
  }
}

function cape(m: Sculpt, look: ActorLook, base: number) {
  const warrior = look.kind === 'hero',
    ranger = look.kind === 'ranger'
  const color =
    look.armor === 'cape' ? 0x37295d : look.armor === 'groveCape' ? 0x256253 : warrior ? red : base
  m.bone = 'Cape'
  const hem = (u: number, v: number, d = 0): Point => {
    const t = u * 2 - 1,
      w = sin(2.5 * PI * t + v * 0.52)
    return [
      t * (0.219 + v * 0.165),
      1.055 - (ranger ? 0.524 : 0.728) * v + (0.097 * t * t + 0.022 * w) * v,
      -0.155 - 0.269 * v + 0.084 * t * t + (0.013 + 0.025 * v) * w - d
    ]
  }
  m.surface(
    color,
    F.Wool,
    m.res(42, 24),
    m.res(17, 8),
    (u, v) => ({
      p: hem(u, v),
      light: 0.75 + 0.176 * v - 0.15 * sin(u * 5 * PI + v * 0.52)
    }),
    false
  )
  for (const v of [1, 0.928]) {
    m.line(
      v === 1 ? wine : gold,
      v === 1 ? F.Wool : F.Silk,
      range(35).map((i) => hem(i / 34, v, 0.004)),
      v === 1 ? 0.013 : 0.007
    )
  }
  for (const s of [0, 1]) {
    const trim = (x: number, t: number, d = 0.006) => hem(s ? 1 - x : x, t, d)
    m.line(
      wine,
      F.Wool,
      range(14).map((i) => trim(0, i / 13)),
      0.012
    )
    m.line(
      gold,
      F.Silk,
      range(14).map((i) => trim(0.042, (i * 0.93) / 13)),
      0.006
    )
    if (!m.near) continue
    for (let i = 0; i < 23; i++)
      m.line(light, F.Silk, [trim(0.065, 0.197 + i * 0.029), trim(0.065, 0.208 + i * 0.029)], 0.0019, 1, 4)
    m.line(
      light,
      F.Silk,
      [
        [0.043, 0.766],
        [0.067, 0.835],
        [0.137, 0.885],
        [0.168, 0.852],
        [0.153, 0.828],
        [0.128, 0.839],
        [0.137, 0.857]
      ].map(([x, v]) => trim(x, v, 0.009)),
      0.0045,
      3
    )
    m.line(
      gold,
      F.Silk,
      [
        [0.045, 0.925],
        [0.13, 0.904],
        [0.194, 0.917],
        [0.24, 0.89],
        [0.266, 0.901]
      ].map(([x, v]) => trim(x, v, 0.008)),
      0.005,
      3
    )
  }
  // 太阳绣线逐针贴着褶面走，背向镜头仍能从剪影辨别主角。
  if (look.lead || warrior) {
    const panel = (x: number, y: number) => hem(0.5 + x * 0.22, 0.405 - y * 0.182, 0.011)
    m.surface(look.lead ? red : color, F.Wool, 18, 10, (u, v) => {
      const a = tau * u,
        r = (1 - v) * 1.23
      return { p: hem(0.5 + 0.22 * r * sin(a), 0.405 - 0.182 * r * cos(a), 0.006) }
    })
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4
      m.sweep(
        light,
        F.Silk,
        [0.56, 0.68, i % 2 ? 0.87 : 1].map((r, k) => [
          ...panel(sin(a) * r, cos(a) * r),
          [0.006, 0.016, 0.001][k]
        ]),
        m.res(9, 5),
        2
      )
    }
    m.line(
      light,
      F.Silk,
      range(32).map((i) => panel(0.49 * sin((tau * i) / 31), 0.49 * cos((tau * i) / 31))),
      0.006
    )
    m.surface(gold, F.Silk, 20, 7, (u, v) => ({
      p: panel(0.47 * (1 - v) * sin(tau * u), 0.47 * (1 - v) * cos(tau * u))
    }))
  }
  m.bone = 'Torso'
  const scarf = look.lead ? red : color
  m.loft(
    scarf,
    F.Wool,
    [
      [0, 0.97, -0.012, 0.295, 0.163, 0.6],
      [0, 1.012, -0.02, 0.269, 0.183],
      [0, 1.08, -0.02, 0.201, 0.163],
      [0, 1.11, -0.015, 0.175, 0.15]
    ],
    0.034
  )
  for (let i = 0; i < 2; i++) {
    const path = range(29).map((k) => {
      const a = (k * tau) / 28
      return [
        0.199 * sin(a),
        1.039 + 0.052 * i - 0.028 * cos(a) + 0.019 * sin(a * 2 + 0.5 * i),
        0.162 * cos(a) - 0.037,
        0.042 + 0.012 * (1 - cos(a))
      ] as Knot
    })
    m.sweep(scarf, F.Wool, path, m.res(14, 7), 1, 0.72, [0, 1, 0])
  }
  if (warrior || ranger) sun(m, [-0.081, 0.999, 0.171], 0.072)
}

function hand(m: Sculpt, s: number, grip: boolean, isSword: boolean) {
  const k = side(s)
  m.bone = 'Grip' + k
  const p = (x: number, y: number, z: number): Point => [s * (0.329 + x), 0.664 + y, 0.17 + z]
  m.oval(leather, F.Hide, p(-0.023, 0.001, -0.025), [0.059, 0.078, 0.068])
  m.sweep(
    saddle,
    F.Hide,
    [
      [...p(-0.021, 0.051, -0.047), 0.049],
      [...p(-0.026, 0.021, 0.003), 0.046],
      [...p(-0.025, -0.064, -0.018), 0.041]
    ],
    m.res(13),
    2,
    0.86
  )
  // 指根在手背，指腹在握柄外缘。空掌保留关节间隙。
  for (let i = 0; i < 4; i++) {
    const y = 0.047 - i * 0.031,
      h = (1 - i * 0.059) * (i === 1 ? 1.13 : 1)
    const start = p(-0.013, y, 0.011),
      mid = grip ? p(0.017 * h, y, 0.034) : p(-0.012, y, 0.052)
    const end = grip ? p(0.042 * h, y - 0.007, -0.004) : p(-0.037 * h, y * 1.092, 0.139 * h)
    const fold = grip ? p(0.043 * h, y - 0.004, 0.024) : p(-0.017 * h, y * 1.052, 0.097 * h)
    const knuckle = 'Finger' + (i + 1) + k,
      tip = 'Tip' + (i + 1) + k
    m.joint(knuckle, 'Grip' + k, start)
    m.joint(tip, knuckle, mid)
    m.bone = knuckle
    m.sweep(
      saddle,
      F.Hide,
      [
        [...p(-0.027, y, 0.007), 0.02],
        [...start, 0.019],
        [...mid, 0.017]
      ],
      m.res(9, 6),
      2
    )
    m.bone = tip
    m.oval(saddle, F.Hide, mid, [0.018, 0.018, 0.015], m.res(10, 6))
    m.sweep(
      skin,
      F.Skin,
      [
        [...p(grip ? 0.012 : -0.012, y, grip ? 0.033 : 0.049), 0.015],
        [...mid, 0.016],
        [...fold, 0.016],
        [...end, 0.012],
        [end[0], end[1] - 0.004, end[2] + (grip ? -0.008 : 0.008), 0.002]
      ],
      m.res(9, 6),
      2
    )
    if (m.near)
      m.oval(
        0xffca93,
        F.Skin,
        [fold[0] + s * 0.013, fold[1], fold[2] + (grip ? 0 : 0.017)],
        [0.005, 0.008, 0.008],
        8
      )
  }
  const a = p(-0.038, 0.049, -0.017),
    b = p(-0.041, 0.068, 0.024),
    c = grip ? p(-0.002, 0.029, 0.054) : p(-0.084, 0.067, 0.069)
  m.joint('Finger0' + k, 'Grip' + k, a)
  m.joint('Tip0' + k, 'Finger0' + k, b)
  m.bone = 'Finger0' + k
  m.sweep(
    saddle,
    F.Hide,
    [
      [...a, 0.034],
      [...b, 0.025]
    ],
    m.res(10)
  )
  m.bone = 'Tip0' + k
  m.sweep(
    skin,
    F.Skin,
    [
      [...b, 0.023],
      [...c, 0.019],
      [c[0] + 0.005 * s, c[1] - 0.007, c[2] + 0.01, 0.003]
    ],
    m.res(11),
    2
  )
  m.bone = 'Grip' + k
  if (isSword)
    m.sweep(
      leather,
      F.Hide,
      [
        [...p(-0.059, -0.008, -0.033), 0.026],
        [...p(-0.049, -0.022, 0.003), 0.022]
      ],
      7
    )
}

function limbs(m: Sculpt, look: ActorLook, base: number) {
  const warrior = look.kind === 'hero',
    mage = look.kind === 'mage',
    healer = look.kind === 'healer'
  for (const s of sides) {
    const k = side(s)
    m.bone = 'Leg' + k
    m.sweep(
      0x47303a,
      F.Wool,
      [
        [s * 0.108, 0.626, 0, 0.092],
        [s * 0.121, 0.474, 0.006, 0.11],
        [s * 0.139, 0.375, -0.009, 0.088],
        [s * 0.136, 0.339, 0.011, 0.095],
        [s * 0.136, 0.273, 0.018, 0.078]
      ],
      m.res(17),
      2
    )
    m.bone = 'Boot' + k
    m.joint('Ankle' + k, 'Boot' + k, [s * 0.136, 0.146, 0.012])
    const x = s * 0.139
    m.loft(
      leather,
      F.Hide,
      [
        [x, 0.086, 0.016, 0.081, 0.094],
        [x, 0.139, 0, 0.09, 0.099],
        [x, 0.164, 0.001, 0.095, 0.104],
        [x, 0.194, -0.003, 0.084, 0.089],
        [x, 0.277, 0.007, 0.095, 0.098],
        [x, 0.302, 0.012, 0.077, 0.083]
      ],
      0.018,
      m.res(19)
    )
    m.loft(
      saddle,
      F.Hide,
      [
        [x, 0.249, 0.005, 0.108, 0.114],
        [x, 0.267, 0.005, 0.11, 0.112],
        [x, 0.31, 0.01, 0.1, 0.107],
        [x, 0.311, 0.01, 0.085, 0.085]
      ],
      0.014,
      m.res(19)
    )
    m.oval(gold, F.Brass, [x, 0.278, 0.117], [0.024, 0.023, 0.009], m.res(11, 6))
    m.bone = 'Ankle' + k
    m.loft(
      ink,
      F.Hide,
      [
        [x, 0.002, 0.059, 0.092, 0.152, 0.57],
        [x, 0.014, 0.059, 0.109, 0.17],
        [x, 0.047, 0.059, 0.11, 0.171],
        [x, 0.052, 0.059, 0.102, 0.156]
      ],
      0,
      m.res(24, 12)
    )
    m.loft(
      saddle,
      F.Hide,
      [
        [x, 0.04, 0.059, 0.104, 0.166],
        [x, 0.076, 0.069, 0.105, 0.157],
        [x, 0.121, 0.074, 0.097, 0.141],
        [x, 0.146, 0.047, 0.09, 0.113],
        [x, 0.175, 0.006, 0.077, 0.079]
      ],
      0.01,
      m.res(21),
      2
    )
    m.line(
      seam,
      F.Hide,
      [
        [x - 0.1, 0.074, 0.129],
        [x - 0.064, 0.127, 0.147],
        [x, 0.14, 0.151],
        [x + 0.068, 0.123, 0.141],
        [x + 0.095, 0.071, 0.129]
      ],
      0.005,
      2
    )
    m.bone = 'Arm' + k
    const cloth = warrior ? cream : base
    m.sweep(
      0x693727,
      F.Wool,
      [
        [0.276 * s, 0.846, 0.034, 0.096],
        [0.286 * s, 0.79, 0.064, 0.086]
      ],
      m.res(16)
    )
    m.sweep(
      cloth,
      F.Wool,
      [
        [0.159 * s, 1.002, -0.008, 0.055],
        [0.221 * s, 0.977, 0.001, 0.111],
        [0.251 * s, 0.922, 0.01, 0.116],
        [0.27 * s, 0.868, 0.033, 0.096],
        [0.272 * s, 0.85, 0.036, 0.1],
        [0.282 * s, 0.821, 0.044, 0.097],
        [0.286 * s, 0.786, 0.061, 0.085]
      ],
      m.res(22),
      2
    )
    m.sweep(
      mage ? gold : healer ? cream : cloth,
      F.Wool,
      [
        [0.268 * s, 0.851, 0.034, 0.089],
        [0.278 * s, 0.821, 0.044, 0.106],
        [0.285 * s, 0.799, 0.059, 0.106],
        [0.292 * s, 0.784, 0.069, 0.092],
        [0.29 * s, 0.783, 0.068, 0.068]
      ],
      m.res(17),
      2
    )
    m.joint('Elbow' + k, 'Arm' + k, [0.284 * s, 0.806, 0.05], 'Grip' + k)
    m.bone = 'Elbow' + k
    m.oval(skin, F.Skin, [0.284 * s, 0.795, 0.06], [0.072, 0.072, 0.077], m.res(14, 8))
    m.sweep(
      skin,
      F.Skin,
      [
        [0.283 * s, 0.824, 0.041, 0.064],
        [0.294 * s, 0.767, 0.082, 0.074],
        [0.316 * s, 0.703, 0.136, 0.06]
      ],
      m.res(15),
      2
    )
    const cuff = look.armor === 'capitalCuff' ? 0x3a697c : saddle
    m.sweep(
      cuff,
      F.Hide,
      [
        [0.3 * s, 0.767, 0.091, 0.083],
        [0.304 * s, 0.747, 0.104, 0.086],
        [0.319 * s, 0.716, 0.135, 0.079],
        [0.326 * s, 0.692, 0.156, 0.065]
      ],
      m.res(16),
      2
    )
    for (let i = 0; i < 2; i++) {
      const t = i * 0.045
      m.sweep(
        mage ? cream : leather,
        F.Hide,
        [
          [s * (0.3 + t * 0.36), 0.766 - t, 0.09 + t * 0.975, 0.086 - i * 0.004],
          [s * (0.307 + t * 0.33), 0.749 - t, 0.104 + t * 0.967, 0.087 - i * 0.005]
        ],
        m.res(16)
      )
    }
    m.ring(gold, F.Brass, [0.36 * s, 0.747, 0.18], 0.022, 0.018, 0.006, 0, tau, m.res(17, 9))
    m.line(
      light,
      F.Brass,
      [
        [0.36 * s, 0.742, 0.181],
        [0.384 * s, 0.754, 0.181]
      ],
      0.0037
    )
    if (m.near) {
      for (let i = 0; i < 8; i++) {
        const a = i * 0.239
        const stitch = (t: number): Point => [
          s * (0.312 + 0.084 * sin(t)),
          0.726 + 0.048 * cos(t),
          0.123 + 0.069 * cos(t)
        ]
        m.line(seam, F.Hide, [stitch(a), stitch(a + 0.111)], 0.0026)
      }
    }
    const grip = !look.emptyHand && (warrior || s === 1)
    hand(m, s, grip, warrior && s < 0)
  }
}

function coat(m: Sculpt, look: ActorLook, base: number) {
  const robe = look.kind === 'mage' || look.kind === 'healer'
  m.bone = 'Torso'
  m.loft(skin, F.Skin, [
    [0, 1.018, 0, 0.109, 0.096, 0.59],
    [0, 1.14, 0, 0.095, 0.097, 0.78],
    [0, 1.21, 0, 0.108, 0.107]
  ])
  m.loft(
    base,
    F.Wool,
    [
      [0, 0.458, 0.006, 0.243, 0.175, 0.8],
      [0, 0.504, 0.002, 0.237, 0.169],
      [0, 0.626, 0, 0.202, 0.156],
      [0, 0.717, 0, 0.174, 0.14, 0.74],
      [0, 0.75, 0, 0.192, 0.152],
      [0, 0.897, 0, 0.218, 0.151],
      [0, 0.975, 0, 0.204, 0.133, 0.75],
      [0, 1.042, 0, 0.131, 0.097, 0.49]
    ],
    0.032,
    m.res(36),
    2
  )
  if (!robe)
    m.loft(
      gold,
      F.Silk,
      [
        [0, 0.458, 0.006, 0.248, 0.182],
        [0, 0.478, 0.004, 0.246, 0.179]
      ],
      0.033
    )
  m.loft(leather, F.Hide, [
    [0, 0.634, 0.001, 0.214, 0.169],
    [0, 0.637, 0.002, 0.216, 0.172],
    [0, 0.716, 0.002, 0.201, 0.164],
    [0, 0.728, 0.002, 0.196, 0.162]
  ])
  m.ring(gold, F.Brass, [0, 0.68, 0.174], 0.056, 0.04, 0.011)
  m.line(
    light,
    F.Brass,
    [
      [0.002, 0.677, 0.185],
      [0.061, 0.684, 0.18]
    ],
    0.006
  )
  m.sweep(
    saddle,
    F.Hide,
    [
      [-0.183, 1.008, 0.075, 0.042],
      [-0.149, 0.934, 0.141, 0.048],
      [-0.067, 0.854, 0.152, 0.044],
      [0.064, 0.773, 0.147, 0.044],
      [0.17, 0.693, 0.089, 0.041]
    ],
    m.res(10),
    3,
    0.246,
    [1, 1, 0]
  )
  m.ring(gold, F.Brass, [-0.069, 0.85, 0.168], 0.035, 0.035, 0.008)
  m.oval(saddle, F.Hide, [-0.196, 0.611, 0.075], [0.084, 0.09, 0.082], m.res(17))
  m.oval(leather, F.Hide, [-0.196, 0.644, 0.13], [0.079, 0.054, 0.043])
  m.oval(gold, F.Brass, [-0.196, 0.629, 0.17], [0.014, 0.015, 0.009], m.res(10, 6))
}

function sword(m: Sculpt, look: ActorLook) {
  m.object('WeaponR', 'GripR')
  const blade = look.weapon === 'blade',
    star = look.weapon === 'sword'
  const p = (t: number, a = 0, b = 0): Point => [
    -0.33 - 0.37 * t + 0.94 * a,
    0.664 + 0.64 * t + b,
    0.17 + 0.916 * t + 0.37 * a - 0.64 * b
  ]
  m.joint('WeaponTip', 'GripR', p(0.732))
  m.line(ink, F.Hide, [p(-0.132), p(0.119)], 0.024, 1, m.res(12))
  for (let i = 0; i < 8; i++) m.line(saddle, F.Hide, [p(-0.11 + i * 0.028), p(-0.1 + i * 0.028)], 0.026)
  m.oval(gold, F.Brass, p(-0.136), [0.034, 0.039, 0.034])
  const profile = [0.111, 0.177, 0.256, 0.613, 0.734]
  const width = [0.036, 0.065, 0.061, 0.041, 0.001]
  m.surface(0xc4e2fa, F.Enamel, 12, 4, (u, v) => {
    const i = v * 4,
      a = u * tau
    return {
      p: p(profile[i], sin(a) * width[i], cos(a) * width[i] * 0.32),
      light: 0.68 + 0.68 * abs(sin(a)) + 0.35 * cos(4 * a)
    }
  })
  for (const s of sides) {
    m.line(
      0xedfbff,
      F.Enamel,
      profile.map((t, i) => p(t, s * width[i])),
      0.0032
    )
    m.line(
      blade ? gold : 0x789bbe,
      F.Brass,
      [p(0.197, 0.014 * s, 0.017), p(0.437, 0.009 * s, 0.015), p(0.643, 0.004 * s, 0.012)],
      0.004
    )
    m.sweep(
      gold,
      F.Brass,
      [
        [...p(0.127), 0.035],
        [...p(0.132, 0.078 * s), 0.022],
        [...p(0.162, 0.144 * s), 0.016],
        [...p(0.185, 0.158 * s), 0.002]
      ],
      m.res(12),
      2
    )
    if (blade) m.ring(light, F.Brass, p(0.136, 0, 0.036 * s), 0.079, 0.068, 0.013)
  }
  m.oval(0x38538b, F.Enamel, p(0.133), [0.049, 0.048, 0.049])
  if (star) sun(m, p(0.144, 0, 0.046), 0.08)
  m.object('WeaponL', 'GripL')
  m.joint('ShieldFace', 'GripL', [0.347, 0.733, 0.344])
  m.line(
    leather,
    F.Hide,
    [
      [0.329, 0.59, 0.226],
      [0.329, 0.569, 0.167],
      [0.329, 0.747, 0.167],
      [0.329, 0.78, 0.226]
    ],
    0.024
  )
  const plate = (r: number, z: number, d: number, c: number, f: F) =>
    m.oval(c, f, [0.351, 0.728, z], [r, r * 1.056, d], m.res(32, 18))
  plate(0.249, 0.27, 0.072, leather, F.Hide)
  plate(0.227, 0.286, 0.066, navy, F.Enamel)
  m.ring(gold, F.Brass, [0.351, 0.728, 0.29], 0.24, 0.254, 0.021)
  m.ring(light, F.Brass, [0.351, 0.728, 0.316], 0.198, 0.209, 0.007)
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12
    m.oval(
      gold,
      F.Brass,
      [0.351 + 0.22 * sin(a), 0.728 + 0.23 * cos(a), 0.313],
      [0.011, 0.011, 0.009],
      m.res(9, 5)
    )
  }
  sun(m, [0.351, 0.728, 0.352], 0.166)
  if (!look.lead)
    m.line(
      ink,
      F.Hide,
      [
        [0.17, 0.916, 0.31],
        [0.205, 0.852, 0.327],
        [0.235, 0.861, 0.334],
        [0.262, 0.797, 0.347]
      ],
      0.008
    )
}

function hood(m: Sculpt, healer: boolean) {
  m.bone = 'Head'
  const cloth = healer ? 0xffedc9 : 0x407649
  m.loft(
    cloth,
    F.Wool,
    [
      [0, 1.121, -0.134, 0.218, 0.153],
      [0, 1.252, -0.151, 0.338, 0.183],
      [0, 1.482, -0.141, 0.377, 0.226],
      [0, 1.636, -0.124, 0.341, 0.247],
      [0, 1.738, -0.079, 0.229, 0.177],
      [0, 1.784, -0.057, 0.018, 0.023]
    ],
    0.013,
    m.res(36),
    3
  )
  m.surface(
    cloth,
    F.Wool,
    m.res(34, 20),
    m.res(18, 10),
    (u, v) => {
      const a = u * PI,
        t = v * PI * 0.55
      const r = 0.36 - 0.044 * v
      return {
        p: [cos(a) * r, 1.361 + r * sin(a) + 0.039 * cos(t), 0.18 * cos(t) - 0.212 * v - 0.04 * cos(a) ** 2]
      }
    },
    false
  )
  for (const s of sides) {
    const wrap: Knot[] = [
      [-0.047 * s, 1.728, 0.231, 0.061],
      [0.138 * s, 1.706, 0.206, 0.067],
      [0.254 * s, 1.618, 0.167, 0.074],
      [0.325 * s, 1.451, 0.112, 0.064],
      [0.302 * s, 1.301, 0.078, 0.072],
      [0.265 * s, 1.124, 0.049, 0.084],
      [0.21 * s, 1.045, 0.014, 0.045]
    ]
    m.sweep(cloth, F.Wool, wrap, m.res(16), 3)
    m.sweep(
      gold,
      F.Silk,
      wrap.map(([x, y, z, r]) => [x, y, z + r - 0.003, 0.009]),
      m.res(8),
      3
    )
  }
  if (healer) {
    sun(m, [0, 1.704, 0.305], 0.082)
    for (const s of sides) {
      m.line(
        gold,
        F.Brass,
        [
          [0.306 * s, 1.487, 0.17],
          [0.303 * s, 1.363, 0.169],
          [0.303 * s, 1.257, 0.17]
        ],
        0.005
      )
      m.oval(0x407db6, F.Enamel, [0.303 * s, 1.268, 0.174], [0.023, 0.046, 0.023])
    }
  } else {
    m.sweep(
      cloth,
      F.Wool,
      [
        [0.008, 1.657, -0.12, 0.174],
        [0.104, 1.716, -0.265, 0.128],
        [0.195, 1.618, -0.41, 0.081],
        [0.188, 1.49, -0.448, 0.016]
      ],
      m.res(19),
      4
    )
    m.oval(gold, F.Brass, [0.188, 1.48, -0.453], [0.037, 0.044, 0.037])
    for (let i = 0; i < 3; i++)
      m.sweep(
        i % 2 ? 0x71a348 : 0xc4d383,
        F.Silk,
        [
          [-0.254, 1.581, 0.245, 0.017],
          [-0.305, 1.617 + 0.041 * i, 0.251, 0.046],
          [-0.462 + 0.055 * i, 1.665 + 0.076 * i, 0.211, 0.001]
        ],
        m.res(11),
        3,
        0.27,
        [0, 1, 0]
      )
    m.oval(gold, F.Brass, [-0.247, 1.586, 0.246], [0.036, 0.037, 0.022])
  }
}

function witch(m: Sculpt) {
  m.bone = 'Head'
  const edge = (r: number, y: number, a: number): Point => [
    r * sin(a),
    y + (0.068 * sin(2 * a + 0.253) * r) / 0.48,
    0.907 * r * cos(a)
  ]
  m.surface(0x572f78, F.Wool, m.res(57, 30), 7, (u, v) => {
    const [r, y] = [
      [0.23, 1.562],
      [0.374, 1.565],
      [0.471, 1.582],
      [0.515, 1.607],
      [0.511, 1.623],
      [0.431, 1.599],
      [0.343, 1.602],
      [0.253, 1.612]
    ][Math.round(v * 7)]
    return { p: edge(r, y, u * tau), light: 0.68 + 0.43 * v }
  })
  m.line(
    gold,
    F.Silk,
    range(51).map((i) => edge(0.514, 1.616, (i * tau) / 50)),
    0.009
  )
  m.sweep(
    0x60367d,
    F.Wool,
    [
      [0, 1.59, 0, 0.313],
      [-0.008, 1.691, -0.015, 0.296],
      [-0.052, 1.824, -0.038, 0.218],
      [-0.027, 1.925, -0.071, 0.148],
      [0.076, 1.984, -0.098, 0.107],
      [0.182, 1.978, -0.11, 0.062],
      [0.268, 1.925, -0.155, 0.034],
      [0.335, 1.941, -0.146, 0.001]
    ],
    m.res(32),
    3,
    0.93
  )
  m.loft(
    0x993c4f,
    F.Wool,
    [
      [0, 1.608, 0, 0.338, 0.316],
      [-0.019, 1.74, -0.019, 0.297, 0.28]
    ],
    0.006
  )
  m.loft(
    gold,
    F.Silk,
    [
      [-0.014, 1.71, -0.012, 0.318, 0.299],
      [-0.016, 1.727, -0.013, 0.311, 0.291]
    ],
    0.009
  )
  m.ring(light, F.Brass, [0.053, 1.769, 0.269], 0.058, 0.06, 0.014, 0.249, 4.721)
  sun(m, [0.039, 1.769, 0.277], 0.038)
  m.joint('Tassel', 'Head', [0.318, 1.944, -0.146])
  m.bone = 'Tassel'
  m.line(
    gold,
    F.Brass,
    [
      [0.318, 1.944, -0.146],
      [0.331, 1.838, -0.146]
    ],
    0.006
  )
  m.oval(light, F.Brass, [0.331, 1.837, -0.146], [0.034, 0.046, 0.034])
}

function robe(m: Sculpt, base: number, healer: boolean) {
  m.bone = 'Torso'
  const dress = (a: number, t: number, d = 0): Point => {
    const f = 1 + 0.046 * sin(9 * a + t) + 0.027 * sin(15 * a - 0.7 * t)
    const rx = 0.174 + 0.157 * t ** 1.36 + d,
      rz = 0.144 + 0.101 * t + d
    return [
      rx * sin(a) * f,
      0.679 - 0.511 * t + 0.043 * t ** 2 * (cos(2 * a) + 0.43 * sin(9 * a + t)),
      rz * cos(a) * f
    ]
  }
  m.surface(base, F.Wool, m.res(72, 36), m.res(30, 14), (u, v) => {
    const a = tau * u
    const end = v > 0.97 || abs(v - 0.891) < 0.021
    return {
      p: dress(a, v),
      light: 0.777 + 0.183 * sin(9 * a + v) + 0.117 * v,
      color: end ? gold : cos(a) > 0.92 && healer ? cream : base
    }
  })
  for (const s of sides) {
    m.line(
      gold,
      F.Silk,
      range(13).map((i) => dress((0.283 + (0.13 * i) / 12) * s, i / 12, 0.004)),
      0.008
    )
  }
  if (m.near)
    for (let i = 0; i < 18; i++) {
      const a = (tau * i) / 18
      m.sweep(
        light,
        F.Silk,
        [
          [...dress(a, 0.88, 0.006), 0.003],
          [...dress(a, 0.824, 0.005), 0.012],
          [...dress(a, 0.762, 0.005), 0.001]
        ],
        6
      )
    }
  const silk = healer ? 0xffecd1 : 0x562a6a
  m.loft(
    silk,
    F.Wool,
    [
      [0, 0.888, 0, 0.375, 0.211],
      [0, 0.942, 0, 0.349, 0.197],
      [0, 1.031, 0, 0.268, 0.181],
      [0, 1.114, 0, 0.157, 0.126]
    ],
    0.027,
    m.res(41),
    3
  )
  m.loft(
    gold,
    F.Silk,
    [
      [0, 0.881, 0, 0.384, 0.217],
      [0, 0.904, 0, 0.377, 0.213]
    ],
    0.027,
    m.res(41)
  )
  sun(m, [0, 0.96, 0.207], 0.077)
}

function bow(m: Sculpt, look: ActorLook) {
  m.bone = 'Torso'
  const birch = look.weapon === 'bow'
  // 背着的箭袋绕开披风折线，羽毛与箭杆独立成形。
  m.sweep(
    leather,
    F.Hide,
    [
      [-0.127, 0.456, -0.433, 0.07],
      [0.085, 0.739, -0.374, 0.074],
      [0.284, 1.038, -0.295, 0.094]
    ],
    m.res(17),
    2
  )
  m.sweep(
    gold,
    F.Brass,
    [
      [0.231, 0.953, -0.315, 0.091],
      [0.267, 1.007, -0.301, 0.098]
    ],
    m.res(17)
  )
  for (let i = 0; i < 5; i++) {
    const dx = (i - 2) * 0.035,
      dy = 0.029 * sin(i * 2.5),
      dz = 0.032 * cos(i * 2)
    const start: Point = [0.239 + dx, 0.987, -0.311 + dz],
      end: Point = [0.428 + dx * 1.61, 1.265 + dy, -0.275 + dz]
    m.line(seam, F.Hide, [start, end], 0.009)
    for (const s of sides) {
      const [x, y, z] = end
      m.sweep(
        i % 2 ? cream : 0xd66b49,
        F.Silk,
        [
          [x - 0.079, y - 0.102, z, 0.005],
          [x - 0.037 + s * 0.019, y - 0.053 - s * 0.013, z, 0.024],
          [x + s * 0.018, y - 0.012 * s, z, 0.014],
          [x + 0.009, y + 0.016, z, 0.001]
        ],
        m.res(7, 4),
        2,
        0.21,
        [1, -1, 0]
      )
    }
  }
  m.object('WeaponL', 'GripL')
  m.joint('WeaponTip', 'GripL', [0.335, 0.669, 0.214])
  m.joint('Reel', 'GripL', [0.388, 0.529, 0.168])
  m.bone = 'Reel'
  m.oval(leather, F.Hide, [0.391, 0.529, 0.164], [0.049, 0.052, 0.039])
  m.ring(gold, F.Brass, [0.391, 0.529, 0.2], 0.047, 0.046, 0.009)
  m.ring(cream, F.Wool, [0.391, 0.529, 0.201], 0.027, 0.026, 0.008)
  m.bone = 'GripL'
  for (const s of sides) {
    const point = (x: number, y: number, z: number, r: number): Knot => [x, 0.664 + y * s, z, r]
    const path = [
      point(0.329, 0, 0.17, 0.021),
      point(0.348, 0.153, 0.184, 0.033),
      point(0.402, 0.33, 0.147, 0.03),
      point(0.422, 0.435, 0.035, 0.022),
      point(0.42, 0.488, -0.061, 0.012),
      point(0.415, 0.548, -0.106, 0.023),
      point(0.417, 0.601, -0.064, 0.003)
    ]
    m.sweep(birch ? cream : saddle, F.Hide, path, m.res(13), 3)
    m.sweep(
      birch ? gold : seam,
      F.Silk,
      path.map(([x, y, z, r]) => [x, y, z + r, r * 0.246]),
      m.res(7, 4),
      3
    )
    m.sweep(gold, F.Brass, [point(0.344, 0.137, 0.185, 0.035), point(0.349, 0.167, 0.184, 0.037)], m.res(13))
    m.sweep(gold, F.Brass, [point(0.416, 0.471, -0.04, 0.021), point(0.416, 0.495, -0.063, 0.02)], m.res(11))
  }
  m.sweep(
    0xffe9c9,
    F.Silk,
    [
      [0.42, 0.176, -0.061, 0.004],
      [0.42, 0.664, -0.061, 0.004],
      [0.42, 1.152, -0.061, 0.004]
    ],
    m.res(7, 4),
    1,
    1,
    [1, 0, 0],
    (t) => (t === 0.5 ? 'String' : 'GripL')
  )
}

function scepter(m: Sculpt, look: ActorLook, healer: boolean) {
  m.object('WeaponL', 'GripL')
  const x = 0.461,
    z = 0.239,
    y = 1.465
  const staff = look.weapon === 'staff',
    lily = look.weapon === 'wand'
  const socket = (h: number, r: number): Knot => [0.329 + 0.164 * h, 0.664 + h, 0.17 + 0.086 * h, r]
  m.joint('WeaponTip', 'GripL', [x, y, z])
  m.sweep(
    saddle,
    F.Hide,
    [
      socket(-0.538, 0.018),
      socket(-0.331, 0.022),
      socket(0.008, 0.021),
      socket(0.498, 0.019),
      socket(0.629, 0.033)
    ],
    m.res(15),
    3
  )
  for (const h of [-0.535, -0.487, -0.093, 0.095, 0.532, 0.582, 0.615])
    m.sweep(
      gold,
      F.Brass,
      [socket(h - 0.016, 0.025), socket(h, 0.038), socket(h + 0.016, 0.024)],
      m.res(12),
      2
    )
  // 杖首的金箍沿握柄轴线包进日轮或晶托，近看也保留榫接。
  m.sweep(
    gold,
    F.Brass,
    [
      socket(0.595, 0.021),
      socket(0.632, 0.031),
      [x - 0.021, 1.317, z - 0.005, 0.035],
      [x - 0.01, 1.35, z, 0.019]
    ],
    m.res(14),
    3
  )
  if (healer) {
    m.ring(light, F.Brass, [x, y, z], 0.12, 0.125, 0.019)
    sun(m, [x, y, z], 0.105)
    if (lily) {
      for (let j = 0; j < 8; j++) {
        const a = (tau * j) / 8
        const petal = (r: number, d: number, w: number): Knot => [x + r * sin(a), y + r * cos(a), z + d, w]
        m.sweep(
          j % 2 ? 0xffedcf : 0xfff9ea,
          F.Silk,
          [petal(0.105, 0, 0.015), petal(0.138, 0.022, 0.031), petal(j % 2 ? 0.174 : 0.207, 0, 0.001)],
          m.res(11),
          3,
          0.43,
          [cos(a), -sin(a), 0]
        )
      }
    }
  } else {
    for (let j = 0; j < (staff ? 5 : 2); j++) {
      const a = (staff ? tau / 5 : PI) * j
      const claw = (r: number, h: number, t: number): Knot => [
        x - 0.025 + r * cos(a),
        y + h,
        z + r * sin(a),
        t
      ]
      m.sweep(
        gold,
        F.Brass,
        [
          claw(0.015, -0.193, 0.027),
          claw(0.101, -0.139, 0.024),
          claw(0.134, -0.044, 0.018),
          claw(0.116, 0.01, 0.001)
        ],
        m.res(11),
        3
      )
    }
    m.joint('Crystal', 'GripL', [x, y, z])
    m.bone = 'Crystal'
    m.surface(0xdc8af5, F.Enamel, 8, 5, (u, v) => {
      const a = tau * u,
        [r, h] = [
          [0.001, -0.138],
          [0.079, -0.017],
          [0.086, 0.012],
          [0.072, 0.067],
          [0.027, 0.115],
          [0.001, 0.14]
        ][Math.round(v * 5)]
      return {
        p: [x + r * sin(a) - h * 0.354, y + h, z + r * cos(a)],
        color: v < 0.4 ? 0x8b3ac8 : 0xeb9aff,
        light: 0.7 + 0.56 * v + 0.32 * cos(4 * a)
      }
    })
    m.line(
      0xffdaff,
      F.Glow,
      [
        [x - 0.066, y + 0.001, z + 0.061],
        [x - 0.086, y + 0.071, z + 0.045],
        [x - 0.056, y + 0.118, z + 0.021]
      ],
      0.005
    )
  }
}

export function token(m: Sculpt, center: Point, full: boolean, socket = true) {
  const [x, y, z] = center
  const edge = (r: number, depth: number): Point[] => [
    [x - r, y + r * 0.58, z + depth],
    [x + r * 0.31, y + r * 0.58, z + depth],
    [x + r * 0.5, y + r * 0.38, z + depth],
    [x + r * 0.82, y + r * 0.58, z + depth],
    [x + r, y + r * 0.58, z + depth],
    [x + r * 0.09, y - r, z + depth],
    [x - r, y + r * 0.58, z + depth]
  ]
  m.bone = 'Torso'
  if (socket) m.line(gold, F.Brass, edge(0.103, -0.011), 0.01)
  if (!full) return
  m.joint('Token', 'Torso', center)
  m.bone = 'Token'
  // 翻片时能看到铜边的厚度。太阳与手印分别贴在两面，随掌心一同移动。
  const pts = edge(0.094, 0)
  m.line(light, F.Brass, pts, 0.009)
  m.surface(0xcf7238, F.Brass, pts.length - 1, 3, (u, v) => {
    const [a, b] = pts[Math.round(u * (pts.length - 1))]
    const d = v < 0.5 ? 0.009 : -0.009
    return { p: v === 0 || v === 1 ? [x, y, z + d] : [a, b, z + d] }
  })
  sun(m, [x, y + 0.003, z + 0.013], 0.043)
  m.oval(ink, F.Enamel, [x, y - 0.009, z - 0.01], [0.022, 0.024, 0.004])
  for (let i = 0; i < 4; i++) {
    const dx = (i - 1.5) * 0.012
    m.oval(ink, F.Enamel, [x + dx, y + 0.017, z - 0.01], [0.005, 0.02 - 0.32 * abs(dx), 0.004], 8)
  }
  m.line(
    ink,
    F.Enamel,
    [
      [x + 0.015, y - 0.012, z - 0.01],
      [x + 0.034, y + 0.006, z - 0.01]
    ],
    0.006
  )
  m.bone = 'Torso'
}

function travelGear(m: Sculpt, look: ActorLook) {
  m.bone = 'Torso'
  if (look.lead) {
    if (look.keepsake) token(m, [0.145, 0.625, 0.185], look.keepsake === 'full')
  } else if (look.kind === 'mage') {
    m.loft(
      0x6e373e,
      F.Hide,
      [
        [0.175, 0.506, 0.098, 0.094, 0.057],
        [0.175, 0.716, 0.098, 0.094, 0.057]
      ],
      0,
      8
    )
    m.loft(
      cream,
      F.Wool,
      [
        [0.175, 0.702, 0.098, 0.084, 0.051],
        [0.175, 0.72, 0.098, 0.084, 0.051]
      ],
      0,
      8
    )
    m.ring(seam, F.Hide, [0.179, 0.626, 0.152], 0.044, 0.042, 0.006)
    for (const s of sides)
      m.line(
        seam,
        F.Hide,
        [
          [0.179 - 0.041 * s, 0.595, 0.15],
          [0.179 + 0.041 * s, 0.653, 0.15]
        ],
        0.004
      )
  } else if (look.kind === 'healer') {
    m.ring(gold, F.Brass, [0.223, 0.657, 0.099], 0.051, 0.075, 0.008)
    m.loft(
      0xff9c46,
      F.Glow,
      [
        [0.223, 0.448, 0.099, 0.054, 0.06],
        [0.223, 0.577, 0.099, 0.063, 0.063]
      ],
      0,
      8
    )
    for (const y of [0.438, 0.583])
      m.loft(
        gold,
        F.Brass,
        [
          [0.223, y, 0.099, 0.077, 0.077],
          [0.223, y + 0.032, 0.099, 0.054, 0.054]
        ],
        0,
        8
      )
    for (const s of sides)
      m.line(
        leather,
        F.Hide,
        [
          [0.223 + s * 0.06, 0.458, 0.111],
          [0.223 + s * 0.06, 0.581, 0.111]
        ],
        0.009
      )
    for (const s of sides) {
      m.ring(gold, F.Brass, [0.108 + 0.018 * s, 0.646, 0.169], 0.015, 0.021, 0.005)
      m.line(
        gold,
        F.Brass,
        [
          [0.108 + 0.018 * s, 0.628, 0.169],
          [0.108 - 0.027 * s, 0.544, 0.169]
        ],
        0.006
      )
    }
  } else if (look.kind === 'ranger') {
    m.loft(
      0xf0cd93,
      F.Wool,
      [
        [0.192, 0.541, 0.069, 0.073, 0.061],
        [0.192, 0.647, 0.069, 0.096, 0.082],
        [0.192, 0.669, 0.069, 0.06, 0.063]
      ],
      0.044,
      7
    )
    m.ring(red, F.Wool, [0.192, 0.624, 0.14], 0.03, 0.026, 0.006)
    m.line(
      red,
      F.Wool,
      [
        [0.192, 0.542, 0.131],
        [0.192, 0.626, 0.154],
        [0.192, 0.668, 0.123]
      ],
      0.006
    )
  }
  if (look.armor === 'mail') {
    for (let row = 0; row < 3; row++)
      for (let j = 0; j < 16; j++) {
        const a = (j - 7.5 + (row % 2) * 0.5) * 0.142
        const r = 0.242 - row * 0.006
        m.ring(
          row % 2 ? 0x986132 : 0xe3aa63,
          F.Brass,
          [r * sin(a), 0.47 + 0.027 * row, 0.006 + 0.191 * cos(a)],
          0.019,
          0.022,
          0.005,
          0,
          tau,
          m.res(13, 7)
        )
      }
  } else if (look.armor === 'harborRing') {
    m.bone = 'ElbowR'
    for (let i = 0; i < 2; i++)
      m.sweep(
        i ? light : 0x29aba7,
        F.Enamel,
        [
          [-0.305, 0.747 - i * 0.017, 0.114 + i * 0.016, 0.092],
          [-0.311, 0.729 - i * 0.017, 0.129 + i * 0.016, 0.089]
        ],
        m.res(18)
      )
  } else if (look.armor === 'saltCoat') {
    for (let i = 0; i < 3; i++) {
      const y = 0.751 + i * 0.054
      m.loft(
        i % 2 ? 0xd1aaa0 : 0xf3debb,
        F.Hide,
        [
          [0, y, 0, 0.221, 0.183],
          [0, y + 0.054, 0, 0.214, 0.176]
        ],
        0.011,
        m.res(20)
      )
    }
    sun(m, [0, 0.841, 0.196], 0.059)
  } else if (look.armor === 'capitalCuff') {
    m.bone = 'ElbowR'
    m.oval(0x598898, F.Enamel, [-0.361, 0.74, 0.143], [0.084, 0.129, 0.061])
    m.ring(gold, F.Brass, [-0.36, 0.745, 0.178], 0.069, 0.111, 0.01)
    sun(m, [-0.361, 0.74, 0.208], 0.057)
  }
}

export function heroes(m: Sculpt, look: ActorLook) {
  const base = ({ hero: navy, ranger: 0x41713e, mage: 0x673b84, healer: 0x3563a1 } as Record<string, number>)[
    look.kind
  ]
  coat(m, look, base)
  limbs(m, look, base)
  cape(m, look, base)
  portrait(m, look.kind)
  const healer = look.kind === 'healer'
  if (look.kind === 'mage') witch(m)
  if (look.kind === 'ranger' || healer) hood(m, healer)
  if (look.kind === 'mage' || healer) robe(m, base, healer)
  travelGear(m, look)
  if (look.kind === 'hero') sword(m, look)
  else if (look.kind === 'ranger') bow(m, look)
  else scepter(m, look, healer)
}
