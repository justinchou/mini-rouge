import { eye } from '../portraits'
import {
  Sculpt,
  Finish as F,
  type Point,
  type Knot,
  range,
  sides,
  side,
  sin,
  cos,
  tau,
  spline,
  clamp,
  abs,
  sqrt
} from '../sculpt'
import { type Profile, type Persona } from './cast'

const skull = [
  [1.136, 0.006, 0.015, 0.108],
  [1.153, 0.088, 0.111, 0.072],
  [1.193, 0.173, 0.17, 0.045],
  [1.237, 0.222, 0.202, 0.029],
  [1.3, 0.254, 0.229, 0.011],
  [1.37, 0.267, 0.247, -0.002],
  [1.47, 0.267, 0.245, -0.009],
  [1.562, 0.238, 0.217, -0.018],
  [1.65, 0.147, 0.129, -0.02],
  [1.678, 0.004, 0.005, -0.026]
]
const iris = [0x2a8484, 0x965633, 0xb16b24, 0x5577a3, 0x73924a, 0x985f4c]
const skin = [0xfbc08e, 0xffb782, 0xec9865, 0xf9a772, 0xf7b690, 0xe59871]
export function complexion(id: Persona, index: number) {
  return id === 'groveCoal'
    ? 0xc87b55
    : id === 'saltShuo' || id === 'harborDock'
      ? 0xd88351
      : skin[index % skin.length]
}
export function face(m: Sculpt, id: Persona, p: Profile, i: number) {
  const old = p.age === '老',
    child = p.age === '幼',
    warm = p.face === '慈' || p.face === '笑'
  const complexionColor = complexion(id, i),
    hair = p.hair,
    ink = old ? 0x665452 : hair
  const wide = child
    ? 1.062
    : old
      ? 1 + (p.waist - 1) * 0.35
      : p.face === '毅'
        ? 0.881
        : p.face === '静'
          ? 0.93
          : 1.059
  const nose = old ? 0.068 : child ? 0.023 : p.age === '少' ? 0.034 : p.face === '笑' ? 0.06 : 0.043
  const gauss = (x: number, y: number) => Math.exp(-x * x - y * y)
  m.bone = 'Head'
  m.surface(complexionColor, F.Skin, m.res(76, 33), m.res(51, 21), (u, v) => {
    const [y, rx, rz, z] = spline(skull, v),
      a = tau * u
    const x = rx * sin(a) * (1 + (wide - 1) * clamp((1.42 - y) / 0.14))
    const rosy = gauss((abs(x) - 0.145) / 0.064, (y - 1.284) / 0.045),
      tip = gauss(x / (old ? 0.041 : 0.029), (y - 1.305) / 0.024)
    const l = 0.61 + 0.405 * clamp((y - 1.142) / 0.148) - 0.34 * clamp((y - 1.414) / 0.129)
    const d =
      cos(a) > 0
        ? 0.021 * rosy +
          tip * nose +
          0.016 * gauss(x / 0.029, (y - 1.341) / 0.037) +
          0.016 * gauss(x / 0.088, (y - 1.231) / 0.036) -
          0.012 * gauss((abs(x) - 0.109) / 0.064, (y - 1.362) / 0.055) +
          0.007 * gauss((abs(x) - 0.107) / 0.094, (y - 1.458) / 0.023)
        : 0
    const red = cos(a) > 0 ? rosy * 0.93 + tip * 0.52 : 0
    return {
      p: [x, y, z + rz * cos(a) + d],
      color: complexionColor - 256 * Math.round(32 * red) - Math.round(16 * red),
      light: l
    }
  })
  const smile = warm ? 0.016 : p.face === '愁' ? -0.009 : p.face === '毅' ? 0.003 : 0.008
  const width = child ? 0.043 : p.face === '笑' ? 0.073 : old ? 0.061 : 0.054
  m.joint('Jaw', 'Head', [0, 1.228, 0.222])
  m.bone = 'Jaw'
  const lip = (t: number): Knot => [
    width * t,
    1.232 + smile * t * t + 0.003 * t,
    0.245 - 0.009 * t * t,
    0.0017 + 0.003 * (1 - t * t)
  ]
  m.sweep(
    0x7d342d,
    F.Clay,
    range(13).map((k) => lip(k / 6 - 1)),
    6
  )
  if (m.near)
    m.sweep(
      0xe58a62,
      F.Skin,
      [
        [-0.031, 1.225, 0.241, 0.001],
        [0, 1.222, 0.243, 0.005],
        [0.033, 1.226, 0.24, 0.001]
      ],
      8,
      2
    )
  for (const s of sides) {
    m.bone = 'Head'
    const h = old
      ? 0.045 + (i % 3) * 0.005
      : child
        ? 0.081
        : p.face === '毅'
          ? 0.055
          : p.face === '奇'
            ? 0.078
            : 0.064
    const x = child ? 0.115 : old ? 0.105 : 0.111,
      y = child ? 1.346 : 1.36
    const tint = id === 'harborLan' || id === 'harborKwai' ? 0x29969a : iris[i % iris.length]
    eye(
      m,
      s,
      [x * s, y, 0.22],
      0.46,
      old ? 0.059 + (i % 3) * 0.003 : child ? 0.077 : p.face === '毅' ? 0.067 : 0.073,
      h,
      0.023,
      tint,
      p.face === '毅' ? 0.127 : p.face === '愁' ? -0.142 : 0.026
    )
    const closed = 'Shut' + side(s)
    m.joint(closed, 'Head', [x * s, y, 0.22])
    m.bone = closed
    m.sweep(
      0x361520,
      F.Clay,
      [
        [s * 0.052, y, 0.247, 0.001],
        [s * x, y - 0.009, 0.233, 0.006],
        [s * 0.155, y - 0.005, 0.209, 0.005],
        [s * 0.182, y + 0.006, 0.187, 0.001]
      ],
      8,
      3
    )
    m.bone = 'Head'
    if (
      id === 'harborLan' ||
      id === 'saltJi' ||
      id === 'capitalMoon' ||
      id === 'groveQing' ||
      id === 'outpostYu'
    ) {
      m.bone = 'Lid' + side(s)
      for (let k = 0; k < 3; k++)
        m.sweep(
          ink,
          F.Hair,
          [
            [s * (0.152 + 0.011 * k), y + h * (0.61 - 0.121 * k), 0.221 - 0.008 * k, 0.006],
            [s * (0.18 + 0.012 * k), y + h * (0.726 - 0.1 * k), 0.229 - 0.008 * k, 0.001]
          ],
          6
        )
    }
    const brow = 'Brow' + side(s)
    const angle = p.face === '毅' ? 0.025 : p.face === '愁' ? -0.016 : p.face === '奇' ? -0.01 : 0.008
    const by = y + h + 0.022 + (p.face === '奇' ? 0.009 : 0)
    m.joint(brow, 'Head', [s * x, by, 0.219])
    m.bone = brow
    m.sweep(
      ink,
      F.Hair,
      [
        [s * 0.042, by - angle, 0.252, 0.003],
        [s * 0.091, by + 0.009, 0.242, old ? 0.021 : 0.013],
        [s * 0.147, by + angle + 0.006, 0.213, 0.012],
        [s * 0.189, by + angle - 0.006, 0.174, 0.001]
      ],
      m.res(12, 6),
      m.res(4, 2),
      0.57,
      [0, 1, 0]
    )
    m.bone = 'Head'
    if (m.near) {
      if (old)
        for (const k of [0, 1])
          m.sweep(
            0xca7555,
            F.Skin,
            [
              [s * 0.146, 1.305 - k * 0.014, 0.213, 0.001],
              [s * 0.18, 1.318 - k * 0.016, 0.189, 0.0028],
              [s * 0.202, 1.327 - k * 0.014, 0.163, 0.0003]
            ],
            6,
            3
          )
      if (!old && i % 3 !== 2)
        for (const [j, k] of [
          [0.145, 0.007],
          [0.16, 0.001],
          [0.132, -0.003]
        ])
          m.oval(
            0xc87656,
            F.Skin,
            [j * s, 1.276 + k, 0.036 + 0.224 * sqrt(1 - (j / 0.25) ** 2)],
            [0.004, 0.004, 0.005],
            6
          )
    }
    m.surface(complexionColor, F.Skin, m.res(24, 12), m.res(15, 7), (u, v) => {
      const [r, d] = spline(
          [
            [0, 0.018],
            [0.47, 0.024],
            [0.68, 0.049],
            [0.91, 0.044],
            [1, 0.013],
            [0.76, -0.023],
            [0, -0.046]
          ],
          v
        ),
        a = u * tau
      return {
        p: [
          s * (0.269 + 0.037 * r * cos(a) + 0.79 * d),
          1.315 + 0.068 * r * sin(a),
          0.044 - 0.033 * r * cos(a) + 0.73 * d
        ],
        color: v < 0.29 ? 0xcc674b : complexionColor,
        light: 0.66 + 0.42 * sin(v * Math.PI)
      }
    })
    if (['harborLan', 'capitalMoon', 'harborDock', 'seabedMan', 'saltLan', 'groveQing'].includes(id))
      m.ring(0xffc569, F.Brass, [s * 0.292, 1.245, 0.069], 0.022, 0.033, 0.005)
  }
  locks(m, p, i, id)
  if (
    [
      'elder',
      'ridgeLetter',
      'groveCen',
      'groveTao',
      'gate',
      'baker',
      'capitalKeeper',
      'saltLiang',
      'summitReceipt'
    ].includes(id)
  ) {
    for (const s of sides) {
      const curl = id === 'elder' || id === 'baker' || id === 'summitReceipt'
      for (let j = 0; j < (m.near ? 4 : 2); j++) {
        m.sweep(
          hair,
          F.Hair,
          [
            [s * 0.003, 1.262, 0.247, 0.013],
            [s * 0.044, 1.266 - j * 0.005, 0.268, 0.024],
            [s * 0.088, 1.249 - j * 0.006, 0.248, 0.026],
            [s * 0.133, 1.241 - j * 0.005, 0.206, 0.017],
            [s * 0.159, 1.257 + (curl ? 0.02 : -0.037) - j * 0.006, 0.177, 0.0004]
          ],
          m.res(12, 6),
          m.res(4, 2),
          0.85,
          [0, 1, 0]
        )
      }
    }
    if (['elder', 'groveCen', 'ridgeLetter', 'groveTao'].includes(id)) {
      const level = id === 'elder' ? 0.94 : id === 'groveCen' ? 1.01 : 1.094
      for (let j = -4; j <= 4; j++) {
        const a = j / 4,
          x = a * 0.167
        m.sweep(
          hair,
          F.Hair,
          [
            [x, 1.209, 0.183 - a * a * 0.065, 0.022],
            [x * 0.962, 1.171, 0.215 - a * a * 0.061, 0.042],
            [x * 0.814, 1.135, 0.232 - a * a * 0.041, 0.039],
            [x * 0.69, level + 0.073 * a * a + 0.046, 0.259 - a * a * 0.038, 0.03],
            [x * 0.583 + 0.012, level + 0.087 * a * a + 0.019 * cos(j * 3), 0.295 - a * a * 0.061, 0.001]
          ],
          m.res(12, 6),
          m.res(3, 1),
          0.91
        )
      }
    }
  }
}

function locks(m: Sculpt, p: Profile, i: number, id: Persona) {
  const cap = [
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
  const hood = ['harborKwai', 'saltShuo', 'seabedMan', 'saltWell'].includes(id)
  const covered = cap || hood
  const { style, hair } = p
  m.bone = 'Head'
  const shine = hair > 0xcfcfcf ? 0xfff3d0 : hair + 0x180e06
  const strand = (path: Knot[], j: number, axis: Point = [1, 0, 0], aspect = 0.72) =>
    m.sweep(j % 4 === 1 ? shine : hair, F.Hair, path, m.res(13, 7), m.res(4, 1), aspect, axis)
  const bare = style === '秃',
    down = style === '披',
    long = style === '辫' || style === '双'
  m.oval(
    hair,
    F.Hair,
    [0, bare ? 1.393 : covered ? 1.417 : 1.484, bare ? -0.156 : -0.077],
    [0.278, bare ? 0.193 : covered ? 0.174 : 0.272, bare ? 0.171 : 0.245],
    m.res(30, 15)
  )
  if (cap)
    m.oval(
      hair,
      F.Hair,
      [0, 1.491, -0.025],
      [0.285, id === 'saltLiang' ? 0.232 : 0.158, 0.249],
      m.res(32, 17)
    )
  const n = style === '卷' ? 14 : 11
  for (let j = 0; j < n && !hood; j++) {
    const a = 1.233 + (3.818 * j) / (n - 1),
      tail = style === '卷' ? 0.098 : style === '蓬' ? 0.116 : down ? 0.037 : bare ? 0.055 : 0.009
    const q = (r: number, y: number, w: number, d = 0): Knot => [r * sin(a + d), y, r * cos(a + d) - 0.043, w]
    const length = down ? 1.003 : style === '卷' ? 1.147 : bare ? 1.286 : 1.216 + 0.035 * cos(j * 2)
    const wave = style === '卷' ? 0.274 : style === '蓬' ? 0.173 : style === '束' ? -0.134 : 0.08
    strand(
      [
        q(0.176, covered ? 1.549 : bare ? 1.511 : 1.697, 0.057, -0.25),
        q(covered ? 0.272 : 0.264, covered ? 1.484 : bare ? 1.446 : 1.56, 0.08, -0.09),
        q(0.284, 1.376, 0.084),
        q(0.282 + tail * 0.38, (length + 1.336) / 2, 0.073, wave),
        q(0.277 + tail, length + 0.033, 0.038, wave * 1.5),
        q(0.267 + tail * 1.32, length + tail * 0.53, 0.001, wave * 2)
      ],
      j,
      [cos(a), 0, -sin(a)],
      0.74
    )
    if (!covered && style === '卷')
      strand(
        [
          q(0.276, 1.383, 0.048),
          q(0.36, 1.312, 0.063, 0.179),
          q(0.389, 1.218, 0.052, 0.237),
          q(0.419, 1.26, 0.031, 0.176),
          q(0.427, 1.283, 0.001, 0.101)
        ],
        j + 1,
        [cos(a), 0, -sin(a)]
      )
  }
  if (bare) return
  const part = ((i % 3) - 1) * 0.103
  const ends = style === '短' || style === '蓬' ? 7 : style === '披' ? 3 : style === '翘' ? 4 : 5
  for (let j = 0; j < ends; j++) {
    const a = (j / (ends - 1)) * 2 - 1
    const x = a * 0.221,
      dx =
        (style === '束' || style === '辫' ? -1 : style === '髻' ? 1 : x > part ? 1 : -1) *
        (0.061 + 0.028 * cos(j * 5))
    const y =
      1.441 +
      (style === '短'
        ? 0.046
        : style === '蓬'
          ? 0.067
          : style === '束'
            ? 0.039
            : style === '披'
              ? 0.083
              : 0) +
      0.032 * cos(j * 5 + i)
    const front = (v: number) => 0.274 - v * v * 1.454
    if (covered) {
      const end = Math.min(1.464, y)
      const v = 0.222 - 1.17 * x * x
      strand(
        [
          [x * 0.67, 1.552, v - 0.024, 0.031],
          [x * 0.747, 1.513, v + 0.01, 0.056],
          [x, end + 0.031, v + 0.047, 0.053],
          [x + dx * 0.36, end, v + 0.044, 0.018],
          [x + dx * 0.57, end + 0.011, v + 0.033, 0.001]
        ],
        i + j
      )
      continue
    }
    strand(
      [
        [part * 0.55 + 0.091 * a, 1.687, 0.063, 0.048],
        [part * 0.38 + x * 0.63, 1.686, 0.172 - 0.05 * a * a, 0.089],
        [x * 0.85, Math.max(1.576, y + 0.115), front(x * 0.85), 0.082],
        [x, y + 0.049, front(x) + 0.015, 0.052],
        [x + dx * 0.6, y + 0.017, front(x + dx * 0.5) + 0.011, 0.025],
        [x + dx, y, front(x + dx) - 0.029, 0.001]
      ],
      i + j
    )
    if (m.near && y < 1.484)
      strand(
        [
          [x * 0.715, 1.626, front(x * 0.73), 0.013],
          [x + 0.016, 1.566, front(x + 0.02) + 0.052, 0.016],
          [x + dx, y + 0.013, front(x + dx) - 0.012, 0.001]
        ],
        j * 4 + 1
      )
  }
  for (const s of sides)
    strand(
      [
        [s * 0.189, covered ? 1.519 : 1.598, 0.116, 0.035],
        [s * 0.242, covered ? 1.46 : 1.5, 0.117, 0.063],
        [s * 0.255, 1.393, 0.12, 0.052],
        [s * 0.221, 1.307, 0.151, 0.001]
      ],
      3,
      [0, 0, 1]
    )
  if (style === '髻' || (style === '双' && !covered)) {
    for (const s of style === '髻' ? [0] : sides) {
      const x = 0.301 * s,
        y = s ? 1.45 : 1.746,
        z = s ? -0.131 : -0.151
      m.oval(hair, F.Hair, [x, y, z], [0.141, 0.129, 0.134], m.res(22, 12))
      for (let k = -2; k <= 2; k++)
        strand(
          range(14).map((j) => {
            const a = j * 0.53 + k * 0.24,
              r = 0.134 * sqrt(1 - (k * 0.305) ** 2)
            return [
              x + r * sin(a),
              y + 0.035 * k + 0.051 * cos(a) + 0.014 * sin(2 * a + k),
              z + r * 0.914 * cos(a),
              0.011 + 0.027 * sin((Math.PI * j) / 13)
            ]
          }),
          k + 2,
          [0, 1, 0]
        )
      if (s) m.ring(p.scarf, F.Silk, [x, y + 0.098, z + 0.06], 0.081, 0.053, 0.028)
    }
  }
  if (!covered && (style === '束' || style === '翘')) {
    const top = style === '翘'
    for (let j = -2; j <= 2; j++) {
      const x = j * 0.037
      strand(
        top
          ? [
              [x, 1.679, 0.037, 0.029],
              [x + 0.032, 1.755, 0.01, 0.042],
              [x - 0.026, 1.817, 0.031, 0.022],
              [x - 0.096, 1.819 + 0.023 * j, 0.066, 0.001]
            ]
          : [
              [x, 1.642, -0.17, 0.046],
              [x, 1.636, -0.336, 0.048],
              [x * 1.4, 1.493, -0.456, 0.061],
              [x * 1.43, 1.261, -0.465, 0.053],
              [x + 0.067, 1.174 + j * 0.052, -0.522, 0.001]
            ],
        j
      )
    }
  }
  if (style === '辫' || (style === '披' && id === 'saltLan')) {
    const count = style === '辫' ? 9 : 5
    for (const s of style === '辫' ? [1] : sides) {
      for (let j = 0; j < count; j++) {
        const x = s * (0.264 + 0.012 * sin(j * 1.6)),
          y = 1.36 - 0.058 * j,
          z = -0.14 + 0.306 * clamp(j / 4)
        strand(
          [
            [x - 0.037, y + 0.043, z - 0.035, 0.023],
            [x + 0.015, y, z, 0.057],
            [x + 0.054, y - 0.042, z + 0.031, 0.018]
          ],
          j
        )
      }
      m.oval(p.scarf, F.Silk, [s * 0.282, 1.373 - 0.058 * count, 0.19], [0.056, 0.031, 0.052], m.res(17, 9))
    }
  }
}
