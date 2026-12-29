import {
  Sculpt,
  Finish as F,
  type Point,
  type Knot,
  sides,
  side,
  sin,
  cos,
  tau,
  range,
  spline
} from '../sculpt'
import type { Profile, Persona } from './cast'

const steel = 0x7892a8
export const gold = 0xffc261,
  bronze = 0xa5602a,
  leather = 0x6f3729,
  dark = 0x362330,
  linen = 0xffdfae
export const wrist = (p: Profile, s: number): Point => [(0.207 * p.shoulder + 0.108) * s, 0.779, 0.224]
export function arms(m: Sculpt, id: Persona, p: Profile, skin: number) {
  const rolled = ['baker', 'ridgeHe', 'groveCoal', 'groveTao', 'harborCook', 'saltLan'].includes(id)
  const armored = ['gate', 'capitalWen', 'capitalKeeper', 'groveQing'].includes(id)
  for (const s of sides) {
    const suffix = side(s),
      arm = 'Arm' + suffix,
      elbow = 'Elbow' + suffix,
      grip = 'Grip' + suffix
    const a = 0.207 * p.shoulder * s,
      b = a + 0.109 * s
    const [x, y, z] = wrist(p, s)
    m.joint(arm, 'Torso', [a, 1.011, 0])
    m.joint(elbow, arm, [b, 0.81, 0.009])
    m.joint(grip, elbow, [x, y, z])
    m.bone = arm
    const fabric = rolled
      ? linen
      : id === 'gate' || id === 'capitalBoatman' || id === 'capitalDeck' || id === 'harborDock'
        ? p.scarf
        : p.coat
    m.oval(fabric, F.Wool, [a * 0.939, 1.004, 0], [0.108, 0.081, 0.086], m.res(16, 9))
    m.sweep(
      fabric,
      F.Wool,
      [
        [a, 1.044, 0, 0.062],
        [a + 0.038 * s, 1.011, 0, 0.096],
        [a + 0.077 * s, 0.945, -0.004, 0.086],
        [b, 0.839, 0, 0.073],
        [b, 0.805, 0.015, 0.067]
      ],
      m.res(18, 9),
      m.res(3, 1),
      1,
      [1, 0, 0],
      (t) => [arm, elbow, Math.max(0, (t - 0.747) * 2)]
    )
    if (armored || id === 'ridgeCourier') {
      m.loft(
        armored && id === 'gate' ? 0x627b90 : leather,
        armored && id === 'gate' ? F.Enamel : F.Hide,
        [
          [a + 0.046 * s, 0.959, 0, 0.126, 0.117, 0.68],
          [a + 0.043 * s, 0.984, 0, 0.125, 0.12],
          [a + 0.012 * s, 1.071, 0, 0.108, 0.116],
          [a, 1.106, 0, 0.08, 0.073],
          [a, 1.126, 0, 0.002, 0.003]
        ],
        0.01,
        m.res(23, 11)
      )
      m.oval(gold, F.Brass, [a + 0.07 * s, 0.999, 0.114], [0.014, 0.014, 0.01], m.res(11, 6))
    }
    m.bone = elbow
    m.sweep(
      rolled ? skin : p.coat,
      rolled ? F.Skin : F.Wool,
      [
        [b, 0.821, -0.018, 0.058],
        [b, 0.805, 0.049, 0.08],
        [b, 0.786, 0.146, 0.064],
        [x, y, 0.223, 0.058]
      ],
      m.res(17, 9),
      m.res(3, 1)
    )
    const cuff = rolled ? 0.053 : 0.17,
      c = rolled ? 0.805 : 0.784
    m.sweep(
      rolled ? linen : armored ? leather : p.trim,
      rolled ? F.Wool : F.Hide,
      [
        [b, c + 0.007, cuff - 0.044, 0.081],
        [b, c + 0.006, cuff - 0.032, 0.089],
        [b, c, cuff, 0.083],
        [b, c - 0.006, cuff + 0.029, 0.072]
      ],
      m.res(17, 9)
    )
    if (armored || !rolled)
      for (const v of [cuff - 0.027, cuff + 0.019])
        m.ring(
          armored ? gold : p.trim,
          F.Brass,
          [b, c, v],
          v < cuff ? 0.086 : 0.076,
          v < cuff ? 0.086 : 0.076,
          0.004,
          0,
          tau,
          m.res(19, 9)
        )
    if (id === 'capitalWen')
      for (const j of [-1, 0, 1])
        m.sweep(
          0xf9d3a2,
          F.Enamel,
          [
            [x + 0.078 * s, c + j * 0.027, 0.131, 0.011],
            [x + 0.076 * s, c + j * 0.027, 0.18, 0.011]
          ],
          6
        )
    if (id === 'ridgeCourier')
      for (let j = 0; j < 3; j++)
        m.sweep(
          0x567341,
          F.Wool,
          [
            [x, c + 0.081, 0.107, 0.004],
            [x + 0.038 + j * 0.021, c + 0.099, 0.083 - j * 0.024, 0.0001]
          ],
          5
        )
    const glove = [
      'gate',
      'ridgeLetter',
      'outpostYu',
      'harborDock',
      'harborKwai',
      'groveQing',
      'saltShuo',
      'capitalBoatman',
      'capitalDeck'
    ].includes(id)
    const hand = glove ? (id === 'outpostYu' ? 0xad582e : leather) : skin,
      finish = glove ? F.Hide : F.Skin
    m.bone = grip
    m.sweep(
      hand,
      finish,
      [
        [x, y, z - 0.034, 0.055],
        [x + s * 0.013, y, z + 0.013, 0.061],
        [x + s * 0.026, y, z + 0.064, 0.057],
        [x + s * 0.026, y, z + 0.087, 0.032]
      ],
      m.res(16, 10),
      m.res(2, 1),
      0.674,
      [0, 1, 0]
    )
    const closed = s === 1 && !['花', '饼', '铜片', '杯', '空', '鸟', '药'].includes(p.tool)
    for (let j = 0; j < 5; j++) {
      const thumb = j === 0
      const yy = y + (thumb ? 0.03 : 0.037 - (j - 1) * 0.024)
      const finger = 'Finger' + j + suffix,
        tip = 'Tip' + j + suffix
      const start: Point = [x + (thumb ? -0.008 : 0.018) * s, yy, z + (thumb ? 0.006 : 0.062)]
      const mid: Point = thumb ? [x - 0.024 * s, yy + 0.006, z + 0.045] : [x + 0.025 * s, yy, z + 0.1]
      const len = j === 4 ? 0.102 : j === 3 ? 0.13 : j === 2 ? 0.148 : 0.14
      const end: Point = thumb
        ? [x - 0.036 * s, yy + 0.003, z + 0.079]
        : closed
          ? [x - 0.028 * s, yy, z + 0.101]
          : [x + 0.006 * s, yy + 0.009 * (2 - j), z + len]
      m.joint(finger, grip, start)
      m.joint(tip, finger, mid)
      const r = thumb ? 0.018 : j === 4 ? 0.011 : 0.014
      const joints: Knot[] = [
        [...start, r * 1.1],
        [...mid, r],
        [...end, r * 0.835],
        [end[0] - 0.007 * s, end[1], end[2] + (closed ? -0.008 : 0.003), 0.003]
      ]
      m.sweep(hand, finish, joints, m.res(9, 5), m.res(3, 1), 1, [0, 1, 0], (t) => [
        finger,
        tip,
        (t - 0.26) * 3.74
      ])
      if (id === 'chime' && j === 2) {
        m.bone = tip
        m.oval(gold, F.Brass, end, [0.021, 0.018, 0.022], m.res(13, 7))
      }
    }
    if (glove) {
      m.bone = grip
      m.sweep(
        id === 'ridgeLetter' || id === 'outpostYu' ? linen : bronze,
        F.Hide,
        [
          [x + 0.053 * s, y + 0.032, z + 0.004, 0.009],
          [x + 0.062 * s, y + 0.017, z + 0.033, 0.023],
          [x + 0.061 * s, y - 0.023, z + 0.062, 0.012]
        ],
        9
      )
    }
  }
}
export function legs(m: Sculpt, id: Persona, p: Profile) {
  for (const s of sides) {
    const k = side(s),
      thigh = 'Leg' + k,
      knee = 'Knee' + k,
      boot = 'Boot' + k
    const x = s * 0.123 * p.shoulder,
      d = s * (0.144 * p.shoulder + 0.012)
    m.joint(thigh, 'Root', [x, 0.537, 0])
    m.joint(knee, thigh, [d, 0.318, 0])
    m.joint(boot, knee, [d, 0.121, 0])
    m.bone = thigh
    m.sweep(
      0x393342,
      F.Wool,
      [
        [x, 0.557, 0, 0.055],
        [x, 0.481, 0, 0.081],
        [d, 0.371, 0.01, 0.088],
        [d, 0.311, 0.003, 0.083],
        [d, 0.247, 0, 0.075]
      ],
      m.res(17, 9),
      m.res(2, 1),
      1,
      [1, 0, 0],
      (t) => [thigh, knee, (t - 0.585) * 3.3]
    )
    m.bone = knee
    const binding = id === 'groveCoal' && s === 1
    const felt = ['ridgeCourier', 'ridgeHe', 'ridgeLetter', 'outpostYu'].includes(id)
    const polished = [
      'gate',
      'capitalWen',
      'capitalMoon',
      'capitalMedic',
      'saltShuo',
      'harborLan',
      'harborKwai',
      'harborDock',
      'capitalBoatman',
      'groveQing',
      'capitalDeck'
    ].includes(id)
    const shoe = polished ? dark : felt ? 0x844125 : leather
    m.loft(
      binding ? linen : shoe,
      binding ? F.Wool : F.Hide,
      [
        [d, 0.08, 0.02, 0.072, 0.071],
        [d, 0.142, 0, 0.076, 0.077],
        [d, 0.193, 0, 0.071, 0.083],
        [d, 0.239, 0, 0.091, 0.092],
        [d, 0.263, 0, 0.093, 0.097]
      ],
      0.02,
      m.res(20, 10)
    )
    if (felt)
      m.loft(
        linen,
        F.Wool,
        [
          [d, 0.214, 0, 0.092, 0.091],
          [d, 0.246, 0, 0.108, 0.113],
          [d, 0.288, 0, 0.105, 0.106],
          [d, 0.302, 0, 0.085, 0.091]
        ],
        0.031,
        m.res(24, 12)
      )
    else if (polished)
      m.line(
        gold,
        F.Brass,
        [
          [d - 0.076, 0.167, 0.033],
          [d, 0.202, 0.09],
          [d + 0.076, 0.237, 0.064]
        ],
        0.012,
        2
      )
    else
      for (const h of [0, 0.051])
        m.loft(
          binding ? 0xf6cb95 : p.trim,
          F.Hide,
          [
            [d, 0.205 + h, 0, 0.09, 0.098],
            [d, 0.217 + h, 0, 0.095, 0.098],
            [d, 0.226 + h, 0, 0.088, 0.097]
          ],
          0.006,
          m.res(18, 10)
        )
    if (['gate', 'groveQing', 'groveCoal', 'saltShuo'].includes(id)) {
      m.oval(
        id === 'gate' ? 0x5c748c : binding ? linen : leather,
        F.Hide,
        [d, 0.312, 0.083],
        [0.074, 0.072, 0.033],
        m.res(15, 9)
      )
      for (const j of [-1, 1])
        m.line(
          binding ? 0xbb6750 : gold,
          F.Brass,
          [
            [d + 0.031 * j, 0.343, 0.111],
            [d + 0.043 * j, 0.315, 0.112],
            [d + 0.018 * j, 0.289, 0.115]
          ],
          0.004
        )
    }
    m.bone = boot
    m.loft(
      dark,
      F.Hide,
      [
        [d, 0.001, 0.072, 0, 0],
        [d, 0.001, 0.072, 0.061, 0.12],
        [d, 0.008, 0.072, 0.104, 0.162],
        [d, 0.034, 0.072, 0.106, 0.166],
        [d, 0.042, 0.072, 0.098, 0.149]
      ],
      0,
      m.res(24, 13)
    )
    m.loft(
      id === 'seabedMan' ? 0xbc7a39 : shoe,
      F.Hide,
      [
        [d, 0.029, 0.073, 0.098, 0.158],
        [d, 0.07, 0.073, 0.105, 0.161],
        [d, 0.108, 0.079, 0.095, 0.137],
        [d, 0.137, 0.026, 0.088, 0.098],
        [d, 0.156, 0.004, 0.075, 0.071],
        [d, 0.157, 0.004, 0.001, 0.001]
      ],
      0,
      m.res(24, 13),
      m.res(2, 1)
    )
    if (polished || p.age === '幼') {
      m.sweep(
        id === 'gate' ? steel : polished ? 0x55352e : p.scarf,
        F.Hide,
        [
          [d - 0.086, 0.064, 0.179, 0.015],
          [d, 0.094, 0.208, 0.022],
          [d + 0.086, 0.064, 0.179, 0.015]
        ],
        m.res(13, 7),
        3,
        1.314,
        [0, 1, 0]
      )
      if (p.age === '幼')
        for (const l of sides) m.ring(p.trim, F.Silk, [d + l * 0.029, 0.121, 0.166], 0.031, 0.017, 0.007)
    }
    if (m.near) {
      for (const j of [-1, 0, 1])
        m.line(
          0xd29768,
          F.Hide,
          [
            [d - 0.055, 0.131, 0.101 + j * 0.024],
            [d, 0.142, 0.115 + j * 0.024],
            [d + 0.054, 0.123, 0.12 + j * 0.024]
          ],
          0.005
        )
      m.oval(gold, F.Brass, [d + s * 0.088, 0.096, 0.093], [0.013, 0.016, 0.017], 9)
    }
  }
}

export function coat(m: Sculpt, id: Persona, p: Profile, skin: number) {
  const sw = p.shoulder,
    w = p.waist
  m.bone = 'Torso'
  m.loft(skin, F.Skin, [
    [0, 1.01, 0, 0.094, 0.103, 0.5],
    [0, 1.11, 0.007, 0.101, 0.101, 0.6],
    [0, 1.232, 0.035, 0.111, 0.118, 0.79]
  ])
  const long = [
    'capitalWen',
    'capitalMoon',
    'capitalMedic',
    'saltLan',
    'chime',
    'elder',
    'saltWell',
    'seabedMan'
  ].includes(id)
  const apron = [
    'shop',
    'baker',
    'groveTao',
    'groveCoal',
    'ridgeHe',
    'harborCook',
    'chime',
    'saltLiang'
  ].includes(id)
  const ocean = ['harborLan', 'harborDock', 'harborKwai', 'capitalBoatman', 'capitalDeck'].includes(id)
  const child = p.age === '幼'
  const hem = long ? 0.344 : ocean ? 0.539 : child ? 0.396 : id === 'groveQing' ? 0.511 : 0.465
  const flared = Math.max((0.263 * sw) / w, long ? 0.295 : child ? 0.272 : 0.242)
  const r = 0.155 * w
  m.loft(
    p.coat,
    id === 'harborLan' ? F.Hide : F.Wool,
    [
      [0, hem + 0.017, 0, 0.159 * w, 0.092, 0.46],
      [0, hem, 0, flared * w, 0.207 * w, 0.68],
      [0, hem + 0.042, 0, flared * w, 0.197 * w, 0.9],
      [0, 0.681, 0, 0.201 * w, 0.149 * w],
      [0, 0.766, 0, 0.204 * w, r],
      [0, 0.903, 0, 0.216 * sw, 0.154 * w],
      [0, 1.016, 0, 0.231 * sw, 0.14],
      [0, 1.07, 0, 0.183 * sw, 0.119, 0.7],
      [0, 1.105, 0, 0.084, 0.087, 0.59]
    ],
    0.015,
    m.res(50, 23)
  )
  m.loft(
    p.trim,
    F.Wool,
    [
      [0, hem, 0, flared * w + 0.003, 0.21 * w],
      [0, hem + 0.009, 0, flared * w + 0.009, 0.216 * w],
      [0, hem + 0.018, 0, flared * w + 0.006, 0.213 * w]
    ],
    0.015,
    m.res(50, 23)
  )
  if (long || child)
    for (let j = 0; j < 14; j++) {
      const a = (j * tau) / 14
      m.sweep(
        p.trim,
        F.Wool,
        [
          [0.225 * w * sin(a), 0.636, 0.17 * w * cos(a), 0.003],
          [(flared * w + 0.004) * sin(a), hem + 0.041, 0.205 * w * cos(a), 0.006],
          [(flared * w + 0.006) * sin(a), hem + 0.01, 0.21 * w * cos(a), 0.005]
        ],
        m.res(8, 4),
        2
      )
    }
  m.loft(
    leather,
    F.Hide,
    [
      [0, 0.635, 0, 0.213 * w, 0.16 * w],
      [0, 0.647, 0, 0.22 * w, 0.167 * w],
      [0, 0.71, 0, 0.216 * w, 0.167 * w],
      [0, 0.718, 0, 0.209 * w, 0.158 * w]
    ],
    0.002,
    m.res(35, 17)
  )
  if (!apron) {
    if (child) m.oval(p.trim, F.Enamel, [0, 0.675, 0.176 * w], [0.041, 0.037, 0.019])
    else if (id === 'elder' || id === 'ridgeLetter' || id === 'capitalMedic')
      m.sweep(
        p.scarf,
        F.Silk,
        [
          [-0.176, 0.677, 0.116 * w, 0.048],
          [0.004, 0.673, 0.174 * w, 0.055],
          [0.183, 0.674, 0.112 * w, 0.052]
        ],
        m.res(12, 7),
        2,
        0.39,
        [0, 1, 0]
      )
    else m.ring(gold, F.Brass, [0.076, 0.675, 0.167 * w], 0.046, 0.032, 0.009)
  }
  if (apron) {
    const c = ['ridgeHe', 'saltLiang', 'groveCoal', 'chime'].includes(id)
      ? 0x89452d
      : id === 'groveTao'
        ? 0xc48a57
        : linen
    m.surface(
      c,
      F.Hide,
      m.res(21, 10),
      m.res(12, 7),
      (u, v) => {
        const a = (u - 0.5) * 1.69
        const [y, rx, rz] = spline(
          [
            [0.368, (flared + 0.026) * w, 0.209 * w],
            [0.479, (flared + 0.023) * w, 0.21 * w],
            [0.676, 0.239 * w, 0.188 * w],
            [0.82, 0.181 * w, 0.198 * w],
            [0.995, 0.139, 0.193]
          ],
          v
        )
        return { p: [sin(a) * rx, y + 0.011 * cos(a * 5), cos(a) * rz + 0.029 + 0.003 * sin(9 * a)] }
      },
      false
    )
    for (const s of sides) {
      m.line(
        leather,
        F.Hide,
        [
          [s * 0.082, 0.966, 0.213],
          [s * 0.136, 1.043, 0.147],
          [s * 0.128, 1.077, -0.034],
          [-s * 0.019, 0.864, -r - 0.012],
          [-s * 0.182 * w, 0.686, -r * 0.62]
        ],
        0.023,
        2
      )
      m.oval(gold, F.Brass, [s * 0.078, 0.977, 0.223], [0.013, 0.014, 0.009], m.res(11, 6))
      if (id === 'ridgeHe' || s === -1) {
        const cx = id === 'ridgeHe' ? 0.109 * s : -0.048,
          radius = id === 'ridgeHe' ? 0.069 : 0.099
        const c = id === 'ridgeHe' ? 0x572e23 : id === 'baker' ? 0xf5b884 : p.trim
        const z = (u: number) => 0.055 + 0.206 * w - 0.205 * (cx + radius * u) ** 2
        m.surface(
          c,
          F.Wool,
          8,
          4,
          (u, v) => ({
            p: [
              cx + radius * (u * 2 - 1),
              0.502 + 0.099 * v + 0.019 * (u * 2 - 1) ** 2,
              z(u * 2 - 1) + 0.012 * v
            ]
          }),
          false
        )
        m.line(
          leather,
          F.Hide,
          [
            [cx - radius, 0.621, z(-1) + 0.011],
            [cx, 0.602, z(0) + 0.011],
            [cx + radius, 0.621, z(1) + 0.011]
          ],
          0.006,
          3
        )
        if (m.near)
          for (let j = -3; j <= 3; j++)
            m.line(
              linen,
              F.Wool,
              [
                [cx + (radius * (j - 0.211)) / 4, 0.528 + 0.014 * (j / 4) ** 2, z(j / 4) + 0.007],
                [cx + (radius * (j + 0.211)) / 4, 0.528 + 0.014 * (j / 4) ** 2, z(j / 4) + 0.007]
              ],
              0.0025
            )
      }
    }
  } else {
    for (const s of sides) {
      const offset = id === 'gate' || id === 'harborLan' || id === 'ridgeLetter' ? 0.102 : 0
      if (
        child ||
        id === 'capitalBoatman' ||
        id === 'capitalDeck' ||
        id === 'groveCen' ||
        id === 'summitWalker'
      )
        continue
      m.line(
        p.trim,
        F.Hide,
        [
          [s * 0.105, 1.065, 0.137],
          [s * 0.029 + offset, 0.949, 0.171 * w],
          [s * 0.016 + offset, 0.732, 0.17 * w]
        ],
        0.009,
        3
      )
      if (m.near && (!ocean || s === 1))
        for (let j = 0; j < (long ? 3 : 5); j++)
          m.oval(gold, F.Brass, [s * 0.039 + offset, 0.761 + j * 0.043, 0.165 * w], [0.009, 0.009, 0.009], 9)
    }
  }
  const deep = ['saltShuo', 'ridgeCourier', 'outpostYu'].includes(id)
  const knit = deep || ['saltLiang', 'saltLan', 'saltJi', 'groveOak', 'ridgeLetter'].includes(id)
  if (knit)
    for (let j = 0; j < 2; j++) {
      m.sweep(
        j ? p.scarf : p.trim,
        F.Wool,
        range(20).map((k) => {
          const a = (k * tau) / 19
          return [
            sin(a) * (0.173 + j * 0.008) * sw,
            1.076 + j * 0.031 + (deep ? 0.042 : 0) - 0.029 * cos(a) + 0.026 * sin(a + j * 3),
            0.014 + 0.159 * cos(a),
            deep ? 0.063 : 0.043
          ] as Knot
        }),
        m.res(12, 7),
        1,
        1,
        [0, 1, 0]
      )
    }
  else if (
    apron ||
    id === 'elder' ||
    id === 'capitalWen' ||
    id === 'capitalMoon' ||
    id === 'gate' ||
    id === 'capitalKeeper'
  ) {
    m.loft(
      id === 'gate' ? steel : apron ? linen : p.scarf,
      id === 'gate' ? F.Enamel : F.Silk,
      [
        [0, 1.026, 0, 0.197 * sw, 0.15],
        [0, 1.073, 0, 0.154, 0.138],
        [0, 1.121, 0, 0.123, 0.117],
        [0, 1.129, 0, 0.105, 0.103]
      ],
      0.013,
      m.res(30, 14)
    )
  } else {
    for (const s of sides)
      m.sweep(
        ocean ? p.trim : p.scarf,
        F.Wool,
        [
          [s * 0.154, 1.037, -0.031, 0.042],
          [s * 0.171, 1.046, 0.087, 0.066],
          [s * 0.112, 0.984, 0.161, 0.063],
          [0, 0.911, 0.18 * w, 0.005]
        ],
        m.res(13, 7),
        2,
        0.44
      )
    m.oval(gold, F.Enamel, [0, 0.919, 0.187 * w], [0.032, 0.031, 0.021])
  }
  if (['saltLiang', 'saltLan', 'saltJi'].includes(id)) {
    const x = -0.146
    m.sweep(
      p.scarf,
      F.Wool,
      [
        [x, 1.086, 0.15, 0.046],
        [x - 0.006, 0.983, 0.168, 0.065],
        [x + 0.035, 0.878, 0.189, 0.059],
        [x + 0.028, 0.797, 0.204, 0.059]
      ],
      m.res(13, 7),
      2,
      0.41
    )
    for (const y of [0.814, 0.838])
      m.line(
        linen,
        F.Wool,
        [
          [x - 0.024, y, 0.212],
          [x + 0.032, y - 0.007, 0.232],
          [x + 0.084, y + 0.009, 0.211]
        ],
        0.005,
        2
      )
    for (let j = 0; j < 6; j++)
      m.line(
        linen,
        F.Wool,
        [
          [x - 0.013 + 0.016 * j, 0.804, 0.213],
          [x - 0.011 + 0.018 * j, 0.769, 0.218]
        ],
        0.004
      )
  }
}
