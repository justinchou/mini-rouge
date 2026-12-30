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
  sqrt,
  tau,
  PI,
  spline,
  clamp
} from './sculpt'

const ink = 0x2e1421
const ivory = 0xfff4df
const exp = Math.exp

// 眼球前半面有独立弧度的巩膜、虹膜、角膜高光，上眼线沿眶缘收细。
export function eye(
  m: Sculpt,
  s: number,
  center: Point,
  yaw: number,
  w: number,
  h: number,
  depth: number,
  iris: number,
  tilt: number,
  dragon = false
) {
  const suffix = side(s)
  const lid = 'Lid' + suffix,
    eye = 'Eye' + suffix
  m.joint(lid, 'Head', center)
  m.joint(eye, lid, center)
  const pos = (x: number, y: number, d: number): Point => [
    center[0] + s * (w * x * cos(yaw) + d * sin(yaw)),
    center[1] + h * (y + tilt * x),
    center[2] + d * cos(yaw) - w * x * sin(yaw)
  ]
  const dome = (x: number, y: number) => depth * (1 - x * x * 0.79 - y * y * 0.73)
  m.bone = lid
  const upper = (x: number) => sqrt(Math.max(0, 1 - x * x)) * (dragon ? 0.722 : 0.805)
  const lower = (x: number) => -sqrt(Math.max(0, 1 - x * x)) * (dragon ? 0.9 : 0.879)
  const socket = dragon ? 0x337d8f : 0xf7b182
  // 眼睑压住虹膜上缘。边缘向内折进眼窝，转到侧面也能看见眼角。
  m.surface(
    ivory,
    F.Enamel,
    m.res(42, 21),
    m.res(13, 7),
    (u, v) => {
      const a = PI * (u - 0.5),
        x = sin(a),
        y = lower(x) * (1 - v) + upper(x) * v
      return { p: pos(x, y, dome(x, y)), light: 0.99 - 0.14 * x * x - 0.37 * v ** 3 }
    },
    false
  )
  for (const high of [false, true]) {
    const edge = (x: number) => (high ? upper(x) : lower(x))
    m.surface(
      socket,
      dragon ? F.Scale : F.Skin,
      m.res(32, 16),
      m.res(6, 3),
      (u, v) => {
        const x = sin((u - 0.5) * PI),
          y = edge(x)
        return {
          p: pos(
            x * (1 + 0.242 * v),
            y * (1 + 0.315 * v),
            dome(x, y) + depth * (0.043 * sin(v * PI) - 1.41 * v ** 2)
          ),
          light: (high ? 0.67 : 0.879) + 0.14 * v
        }
      },
      false
    )
    const path = range(25).map((i) => {
      const a = (i / 24 - 0.5) * PI,
        x = sin(a),
        y = edge(x)
      return [...pos(x, y, dome(x, y) + 0.001), h * (high ? 0.033 + 0.059 * cos(a) : 0.019)] as Knot
    })
    if (high || dragon) m.sweep(high ? ink : 0x276075, F.Clay, path, m.res(9, 5))
  }
  m.bone = eye
  const irisX = dragon ? -0.215 : -0.079
  const irisY = dragon ? 0.035 : 0.081
  const ax = dragon ? 0.582 : 0.643
  const ay = dragon ? 0.783 : 0.792
  m.surface(ink, F.Iris, m.res(38, 16), m.res(15, 9), (u, v) => {
    const r = 1 - v,
      a = u * tau,
      x = irisX + ax * sin(a) * r,
      y = Math.min(upper(x) - 0.068, irisY + ay * cos(a) * r)
    const band = clamp((r - 0.53) * 7) * clamp((1 - r) * 9)
    const shine = 1.22 - 0.77 * cos(a) + 0.15 * sin(17 * a + 1.5 * v)
    return {
      p: pos(x, y, dome(x, y) + depth * (0.064 + 0.132 * v)),
      color: band > 0 ? iris : 0x231420,
      light: band > 0 ? (0.14 + band * 0.77) * shine : 1.04
    }
  })
  for (const [x, y, r] of [
    [-0.293, 0.347, 0.121],
    [0.133, -0.347, 0.043],
    [-0.47, 0.203, 0.033]
  ]) {
    const p = pos(x * s + irisX * 0.58, y, dome(x * s + irisX * 0.58, y) + depth * 0.148)
    m.oval(0xfffdee, F.Glow, p, [w * r, h * r * 0.91, depth * r * 0.59], m.res(11, 6), yaw * s)
  }
}

const shape = [
  [1.139, 0.021, 0.044, 0.091],
  [1.152, 0.086, 0.102, 0.073],
  [1.193, 0.174, 0.171, 0.043],
  [1.237, 0.224, 0.204, 0.027],
  [1.294, 0.254, 0.226, 0.013],
  [1.367, 0.264, 0.249, -0.002],
  [1.468, 0.265, 0.24, -0.006],
  [1.559, 0.239, 0.209, -0.015],
  [1.641, 0.153, 0.145, -0.018],
  [1.677, 0.01, 0.008, -0.026]
]
function depth(x: number, y: number, front: number) {
  const a = abs(x)
  return (
    front +
    0.024 * exp(-(((a - 0.13) / 0.073) ** 2) - (y - 1.283) ** 2 / 0.0018) +
    0.015 * exp(-((x / 0.09) ** 2) - (y - 1.228) ** 2 / 0.0016) +
    0.046 * exp(-((x / 0.028) ** 2) - (y - 1.303) ** 2 / 0.00045) +
    0.013 * exp(-((x / 0.032) ** 2) - (y - 1.337) ** 2 / 0.0016) -
    0.01 * exp(-(((a - 0.11) / 0.065) ** 2) - (y - 1.363) ** 2 / 0.0033)
  )
}

export function portrait(m: Sculpt, role: string) {
  const hero = role === 'hero',
    priest = role === 'healer',
    mage = role === 'mage',
    ranger = role === 'ranger'
  const hair = hero ? 0x542520 : mage ? 0x462545 : ranger ? 0x82391d : 0xbe642d
  const shine = hero ? 0x753224 : mage ? 0x703a67 : ranger ? 0xaa5325 : 0xe09343
  const skin = ranger ? 0xf3a269 : mage ? 0xffc69e : priest ? 0xffb882 : 0xffb988
  m.bone = 'Head'
  m.surface(skin, F.Skin, m.res(80, 38), m.res(45, 21), (u, v) => {
    const [y, rx, rz, cz] = spline(shape, v)
    const z = cz + rz * cos(tau * u),
      x = rx * sin(tau * u) * (ranger ? 1.05 : mage ? 0.948 + 0.041 * v : 1)
    const blush = exp(-(((abs(x) - 0.142) / 0.049) ** 2) - (y - 1.279) ** 2 / 0.0007)
    const warm = z > 0 ? blush * 0.89 + 0.34 * exp(-((x / 0.028) ** 2) - (y - 1.306) ** 2 / 0.00038) : 0
    const shade =
      0.59 +
      0.435 * clamp((y - 1.142) / 0.145) -
      0.39 * clamp((y - 1.385 + 0.021 * sin(26 * x)) / 0.144) -
      0.17 * exp(-(((abs(x) - 0.117) / 0.096) ** 2) - (y - 1.376) ** 2 / 0.0039) -
      0.13 * exp(-((x / 0.041) ** 2) - (y - 1.273) ** 2 / 0.00041)
    return {
      p: [x, y, z > 0 ? depth(x, y, z) : z],
      light: shade,
      color: skin - 256 * Math.round(31 * warm) - Math.round(17 * warm)
    }
  })
  m.joint('Jaw', 'Head', [0, 1.221, 0.195])
  m.bone = 'Jaw'
  const mouth = range(17).map((i) => {
    const t = i / 8 - 1,
      x = t * (mage ? 0.042 : ranger ? 0.067 : 0.056),
      y = 1.231 + (mage ? 0.008 : 0.015) * t * t + (ranger ? 0.007 : 0.002) * t
    const z = depth(x, y, 0.23 - 0.002 * t * t - 0.005 * (1 - t * t))
    return [x, y, z + 0.002, 0.0014 + 0.0027 * (1 - t * t)] as Knot
  })
  // 嘴角与唇中分别着权，静态线条仍按各职业原本的笑意。
  m.joint('Lip', 'Jaw', [0, 1.231, 0.241])
  for (const s of sides) {
    const [x, y, z] = mouth[s < 0 ? 0 : 16]
    m.joint('Lip' + side(s), 'Jaw', [x, y, z])
  }
  m.sweep(0x883b36, F.Clay, mouth, 6, 1, 1, [1, 0, 0], (t) => [
    'Lip',
    t < 0.5 ? 'LipR' : 'LipL',
    (2 * t - 1) ** 2
  ])
  m.sweep(
    0xef9263,
    F.Skin,
    [
      [-0.031, 1.225, 0.238, 0.001],
      [0.002, 1.223, 0.241, 0.004],
      [0.03, 1.228, 0.238, 0.001]
    ],
    7,
    2
  )
  for (const s of sides) {
    m.bone = 'Head'
    const suffix = side(s)
    const ear = (a: number, r: number, d: number): Point => [
      s * (0.276 + 0.029 * r * cos(a) + 0.86 * d),
      1.316 + 0.067 * r * sin(a),
      0.068 - 0.039 * r * cos(a) + 0.54 * d
    ]
    m.surface(0xffad7a, F.Skin, m.res(31, 15), m.res(16, 8), (u, v) => {
      const a = u * tau
      const [r, d] = spline(
        [
          [0, 0.028],
          [0.38, 0.029],
          [0.646, 0.052],
          [0.868, 0.047],
          [1, 0.018],
          [0.771, -0.023],
          [0, -0.044]
        ],
        v
      )
      return { p: ear(a, r, d), light: 0.66 + 0.38 * sin(v * PI), color: v < 0.25 ? 0xd86e52 : 0xffac79 }
    })
    m.sweep(
      0xffab79,
      F.Skin,
      [
        [0.305 * s, 1.298, 0.108, 0.009],
        [0.308 * s, 1.312, 0.096, 0.01],
        [0.31 * s, 1.324, 0.093, 0.006],
        [0.315 * s, 1.33, 0.079, 0.002]
      ],
      m.res(10, 6),
      2
    )
    eye(
      m,
      s,
      [(ranger ? 0.117 : mage ? 0.107 : 0.112) * s, mage ? 1.369 : 1.359, 0.219],
      0.454,
      mage ? 0.074 : priest ? 0.069 : 0.071,
      ranger ? 0.061 : priest ? 0.078 : 0.073,
      0.022,
      mage ? 0xac4ec0 : ranger ? 0x319677 : priest ? 0x4097ce : 0xa85922,
      mage ? 0.154 : ranger ? 0.011 : priest ? -0.084 : 0.025
    )
    // 闭目时用沿眼窝的睑线替代角膜与虹膜。睁眼时收进脸内。
    const yEye = mage ? 1.369 : 1.359
    m.joint('Shut' + suffix, 'Head', [s * 0.112, yEye, 0.219])
    m.bone = 'Shut' + suffix
    m.sweep(
      ink,
      F.Clay,
      range(15).map((i) => {
        const u = i / 7 - 1
        const x = s * ((ranger ? 0.117 : mage ? 0.107 : 0.112) + u * 0.062)
        const y = yEye + 0.011 * (1 - u * u)
        const z = depth(x, y, -0.002 + 0.249 * sqrt(1 - (x / 0.264) ** 2))
        return [x, y, z - 0.068, 0.001 + 0.005 * (1 - u * u)] as Knot
      }),
      m.res(9, 5)
    )
    m.joint('Brow' + suffix, 'Head', [0.112 * s, 1.461, 0.224])
    m.bone = 'Brow' + suffix
    m.sweep(
      hair,
      F.Hair,
      [
        [0.045 * s, mage ? 1.447 : ranger ? 1.426 : 1.45, 0.247, 0.004],
        [0.089 * s, mage ? 1.453 : ranger ? 1.443 : 1.466, 0.236, ranger ? 0.019 : hero ? 0.016 : 0.012],
        [0.133 * s, ranger ? 1.454 : 1.474, 0.217, mage ? 0.009 : 0.013],
        [0.163 * s, ranger ? 1.452 : 1.469, 0.195, 0.01],
        [0.191 * s, ranger ? 1.444 : 1.457, 0.177, 0.002]
      ],
      m.res(11),
      m.res(4, 2),
      0.66,
      [0, 1, 0]
    )
    m.bone = 'Head'
    if (m.near && (hero || ranger))
      for (const [x, y, r] of [
        [0.133, 1.275, 0.0031],
        [0.15, 1.283, 0.004],
        [0.167, 1.279, 0.0028],
        [0.158, 1.26, 0.0028]
      ]) {
        m.oval(
          0xc9724d,
          F.Skin,
          [s * x, y, depth(x, y, 0.015 + 0.222 * sqrt(1 - (x / 0.249) ** 2)) + 0.003],
          [r, r, r],
          7
        )
      }
  }
  // 发根从发旋出发，先压实后脑、再逆卷鬓角和刘海。细股随主束一同受光。
  const hooded = priest || ranger
  const crown: Point = hooded ? [0.262, 0.219, 0.206] : [0.295, 0.271, 0.245]
  m.oval(hair, F.Hair, [0, 1.49, -0.083], crown, m.res(28))
  if (hero) {
    m.oval(hair, F.Hair, [0, 1.598, 0.036], [0.287, 0.177, 0.201], m.res(31))
    for (const s of sides)
      lock(
        [
          [0.09 * s, 1.676, 0.018, 0.022],
          [0.25 * s, 1.606, 0.052, 0.107],
          [0.27 * s, 1.493, 0.076, 0.084],
          [0.251 * s, 1.407, 0.123, 0.041],
          [0.24 * s, 1.338, 0.142, 0.001]
        ],
        1,
        [0, 0, 1]
      )
  }
  function lock(path: Knot[], i: number, axis: Point = [1, 0, 0], aspect = 0.74) {
    m.sweep(i % 3 ? hair : shine, F.Hair, path, m.res(16, 8), m.res(4, 2), aspect, axis)
  }
  if (hero) {
    for (let row = 0; row < 3; row++) {
      const count = 8 - row
      for (let i = 0; i < count; i++) {
        const a = ((i + 0.21 * (row % 2)) / (count - 0.888)) * (3.06 + 0.524 * row) + 1.639 - 0.284 * row
        const spiral = 0.41 * sin(a + row * 1.87) - 0.075
        const h = 1.246 + 0.141 * row + 0.044 * sin(3 * i + row)
        const r = 0.266 + 0.039 * row + 0.023 * cos(3 * i + row)
        const ring = (theta: number, y: number, d: number, w: number): Knot => [
          sin(theta) * d,
          y,
          cos(theta) * d - 0.043,
          w
        ]
        const axis: Point = [cos(a), 0, -sin(a)]
        const path = [
          ring(a - 0.25, h + 0.245, 0.112, 0.051),
          ring(a - 0.053, h + 0.189, 0.216, 0.106),
          ring(a, h + 0.122, r - 0.012, 0.097 + 0.01 * cos(5 * i)),
          ring(a + spiral * 0.54, h + 0.037, r, 0.052),
          ring(a + spiral, h + 0.049 * row, r + 0.075, 0.001)
        ]
        lock(path, i + row, axis, 0.71)
        if (m.near && row !== 0)
          lock(
            [
              ring(a - 0.195, h + 0.176, 0.169, 0.011),
              ring(a - 0.094, h + 0.169, r + 0.039, 0.031),
              ring(a - 0.158 + spiral * 0.45, h + 0.067, r + 0.06, 0.027),
              ring(a - 0.233 + spiral * 0.74, h + 0.064 * row, r + 0.099, 0.001)
            ],
            i * 3 + row,
            axis,
            0.51
          )
      }
    }
    lock(
      [
        [0.094, 1.687, 0.065, 0.067],
        [0.016, 1.764, 0.055, 0.087],
        [-0.118, 1.774, 0.044, 0.057],
        [-0.211, 1.816, 0.026, 0.001]
      ],
      1,
      [0, 0, 1]
    )
    lock(
      [
        [0.057, 1.684, 0.023, 0.084],
        [0.088, 1.768, -0.024, 0.073],
        [0.045, 1.835, -0.068, 0.038],
        [-0.059, 1.845, -0.098, 0.001]
      ],
      3
    )
    lock(
      [
        [0.04, 1.701, 0.09, 0.058],
        [-0.064, 1.731, 0.132, 0.063],
        [-0.18, 1.707, 0.127, 0.038],
        [-0.268, 1.736, 0.093, 0.001]
      ],
      2,
      [0, 0, 1]
    )
  } else if (!ranger) {
    for (let i = 0; i < 13; i++) {
      const a = 1.1 + i * 0.343,
        curl = (priest ? 0.104 : 0.067) * sin(i * 1.506),
        length = 0.04 * cos(i * 2.164)
      lock(
        [
          [0.2 * sin(a), 1.58, 0.22 * cos(a), 0.045],
          // 牧师的卷发收在兜帽里，过后颈的帽沿才向外翻。
          priest
            ? [0.238 * sin(a), 1.394, 0.184 * cos(a) - 0.078, 0.057]
            : [0.28 * sin(a), 1.394, 0.245 * cos(a) - 0.049, 0.072],
          priest
            ? [0.202 * sin(a + curl), 1.253, 0.156 * cos(a + curl) - 0.086, 0.056]
            : [0.271 * sin(a + curl), 1.253, 0.269 * cos(a + curl) - 0.039, 0.073],
          priest
            ? [0.18 * sin(a + 0.1 - curl), 1.151, 0.139 * cos(a + 0.1 - curl) - 0.109, 0.064]
            : [0.26 * sin(a + 0.1 - curl), 1.151, 0.29 * cos(a + 0.1 - curl) - 0.02, 0.081],
          [0.309 * sin(a + 0.15), 1.04 + length, 0.318 * cos(a + 0.15) - 0.024, 0.054],
          [
            0.353 * sin(a + 0.22 + curl),
            1.035 + length + 0.034 * sin(i),
            0.349 * cos(a + 0.22 + curl) - 0.012,
            0.002
          ]
        ],
        i,
        [cos(a), 0, -sin(a)]
      )
    }
  }
  for (const s of sides) {
    lock(
      [
        [0.08 * s, 1.657, 0.064, 0.044],
        [0.216 * s, 1.576, 0.111, hooded ? 0.062 : 0.088],
        [0.246 * s, 1.495, 0.106, 0.061],
        [0.238 * s, 1.403, 0.127, 0.047],
        [0.231 * s, 1.333, 0.15, 0.003]
      ],
      2
    )
    if (priest || mage)
      lock(
        [
          [0.207 * s, 1.503, 0.151, 0.035],
          [0.246 * s, 1.403, 0.136, 0.042],
          [0.24 * s, 1.287, 0.14, 0.037],
          [0.223 * s, 1.213, 0.164, 0.041],
          [0.248 * s, 1.148, 0.174, 0.039],
          [0.292 * s, 1.135, 0.171, 0.022],
          [0.303 * s, 1.173, 0.143, 0.001]
        ],
        0
      )
  }
  const top = hero ? 1.71 : mage ? 1.608 : 1.654
  const fringe = mage
    ? [
        [-0.16, -0.228, 1.39],
        [-0.126, -0.134, 1.454],
        [-0.118, 0.028, 1.432],
        [-0.07, 0.124, 1.453],
        [0.095, 0.254, 1.384]
      ]
    : ranger
      ? [
          [-0.108, -0.202, 1.447],
          [-0.051, -0.126, 1.487],
          [0.075, -0.041, 1.409],
          [0.124, 0.201, 1.528],
          [0.112, 0.242, 1.411]
        ]
      : priest
        ? [
            [-0.176, -0.188, 1.457],
            [-0.121, -0.085, 1.481],
            [-0.104, 0.062, 1.509],
            [0.107, 0.117, 1.462],
            [0.092, 0.227, 1.443]
          ]
        : [
            [-0.081, -0.295, 1.506],
            [-0.012, -0.197, 1.446],
            [0.126, -0.043, 1.494],
            [0.124, 0.137, 1.457],
            [0.087, 0.253, 1.48]
          ]
  for (const [i, [x, end, y]] of fringe.entries()) {
    const dx = end * (hero ? 1 : 0.937)
    const drift = (i < (mage ? 1 : 3) ? -1 : 1) * (mage ? 0.052 : [0.085, 0.064, 0.076, 0.034, 0.071][i])
    const a = (k: number) => k - 1.14 * dx * dx + 0.018 * sin(i * 4)
    lock(
      [
        [x, top - 0.013, 0.107, 0.05],
        [(x + dx) * 0.5, top - 0.041, a(0.206), 0.081],
        [dx * 0.61, 1.577, a(0.259), 0.076 + 0.016 * cos(i * 3)],
        [dx * 0.862, y + 0.057, a(0.28), 0.056],
        [dx + drift * 0.43, y + 0.014, a(0.275), 0.023],
        [dx + drift, y + 0.018 * (i % 2) - 0.003, a(0.229), 0.001]
      ],
      i,
      [1, 0.16 * i, 0]
    )
    if (m.near && i % 2 && hero)
      lock(
        [
          [x, top - 0.066, 0.092, 0.011],
          [dx * 0.57, 1.593, a(0.278), 0.02],
          [dx * 0.96, 1.525, a(0.303), 0.014],
          [dx + drift * 1.17, 1.514, a(0.269), 0.001]
        ],
        0
      )
  }
}
