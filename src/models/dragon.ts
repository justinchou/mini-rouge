import {
  Sculpt,
  Finish as F,
  type Point,
  type Knot,
  type Weight,
  range,
  side,
  sides,
  sin,
  cos,
  abs,
  tau,
  PI,
  mix,
  sqrt,
  spline,
  vec,
  point,
  clamp
} from './sculpt'
import type { ActorLook } from './index'
import { eye } from './portraits'
import { token } from './heroes'

const sea = 0x378999,
  blue = 0x226476,
  bright = 0x62afb4,
  deep = 0x164360,
  cream = 0xffd699
const horn = 0xffe7bc,
  gold = 0xf1aa45,
  copper = 0xc87a34,
  brass = 0xf7bc52,
  leather = 0x75382f

function face(m: Sculpt, mother: boolean) {
  m.bone = 'Head'
  const dy = mother ? 0.424 : 0
  const shape = [
    [0.71, 0.142, 0.891, 0.178, 0.5],
    [0.806, 0.421, 0.762, 0.379, 0.78],
    [0.941, 0.565, 0.73, 0.47, 0.96],
    [1.095, 0.615, 0.699, 0.514, 1],
    [1.27, 0.588, 0.691, 0.534, 0.89],
    [1.4, 0.548, 0.637, 0.504, 0.68],
    [1.523, 0.439, 0.62, 0.411, 0.56],
    [1.616, 0.184, 0.64, 0.21, 0.74],
    [1.637, 0.015, 0.63, 0.012, 0.8]
  ]
  m.surface(mother ? blue : sea, F.Scale, m.res(56, 30), m.res(32, 15), (u, v) => {
    const [y, w, z, d, l] = spline(shape, v),
      a = tau * u
    const x = w * sin(a),
      cheek = 0.069 * abs(sin(2 * a)) * sin(v * PI)
    const shadow = mother ? 0 : 0.49 * clamp((y - 1.209) / 0.18)
    const mask = Math.exp(-((y - 1.243) ** 2) / 0.015 - (abs(x) - 0.316) ** 2 / 0.034)
    return {
      p: [x, y + dy, z + d * cos(a) + cheek],
      light: l * (1 - shadow) * (1 - (cos(a) > 0 ? 0.4 * mask : 0))
    }
  })
  const extra = mother ? 0.17 : 0
  // 吻部与颌面共用同一条口缝。嘴角高低和鼻尖弧度在相同参数面上联动。
  const muzzle = (u: number, v: number): Point => {
    const a = u * tau,
      t = sin(a),
      front = cos(a)
    const w = 0.303 + 0.083 * (1 - front) + 0.011 * sin(PI * v) - 0.097 * v ** 3
    const y = 0.912 - 0.044 * t * t - 0.019 * (1 - front) + 0.011 * cos(3 * a) + dy
    return [w * t, y + 0.231 * v, 1.126 + (0.337 + extra) * front + 0.066 * sin(PI * v) - 0.285 * v ** 2]
  }
  m.bone = 'Head'
  m.surface(0x65b4b3, F.Scale, m.res(52, 26), m.res(16, 8), (u, v) => ({
    p: muzzle(u, v),
    light: 0.71 + 0.367 * sin(v * PI) - 0.248 * v ** 4
  }))
  m.joint('Jaw', 'Head', [0, 0.91 + dy, 0.965])
  m.bone = 'Jaw'
  m.surface(cream, F.Clay, m.res(60, 30), m.res(12, 7), (u, v) => {
    const [x, y, z] = muzzle(u, 0),
      t = cos(PI * 0.5 * v)
    return {
      p: [x * t * (1 + 0.117 * v), y - 0.181 * sin(PI * 0.5 * v), 1.051 + (z - 1.051) * t + 0.092 * v],
      light: 0.99 - 0.24 * v - 0.29 * (1 - v) ** 4
    }
  })
  m.bone = 'Head'
  m.sweep(
    0x623636,
    F.Hide,
    range(37).map((i) => [...muzzle((i / 36 - 0.5) * 0.465, 0), 0.001 + 0.009 * sin((i / 36) * PI)]),
    m.res(8, 5)
  )
  for (const s of sides) {
    const k = side(s)
    const p = (x: number, y: number, z: number): Point => [x * s, y + dy, z]
    const knot = (x: number, y: number, z: number, r: number): Knot => [...p(x, y, z), r]
    const tooth = muzzle(0.093 * s, 0)
    m.sweep(
      horn,
      F.Enamel,
      [
        [...tooth, 0.04],
        [s * 0.179, 0.87 + dy, tooth[2] + 0.014, 0.029],
        [s * 0.186, 0.819 + dy, tooth[2] - 0.003, 0.002]
      ],
      m.res(13),
      3
    )
    const nose = muzzle(0.051 * s, 0.44)
    const rim = (a: number, r: number, d: number): Point => [
      nose[0] + s * 0.039 * cos(a) * r,
      nose[1] + 0.023 * sin(a) * r,
      nose[2] - 0.014 * cos(a) * r - 0.009 * sin(a) * r + d
    ]
    m.surface(0x2a6169, F.Scale, m.res(18, 10), m.res(7, 4), (u, v) => ({
      p: rim(u * tau, v, 0.004 + 0.007 * sin(PI * v * v)),
      color: v < 0.66 ? 0x1b353b : 0x5ba5a9,
      light: 0.66 + 0.37 * v
    }))
    m.line(
      0x89bcbc,
      F.Scale,
      range(14).map((i) => rim(i * 0.209 + 0.1, 0.89, 0.008)),
      0.004
    )
    // 奶油色下颌在耳后收窄，顺着眼窝铺三道错叠的颊鳞。
    m.sweep(
      cream,
      F.Clay,
      [
        knot(0.218, 0.819, 1.19, 0.059),
        knot(0.316, 0.828, 1.106, 0.087),
        knot(0.383, 0.862, 1.033, 0.074),
        knot(0.446, 0.888, 0.944, 0.054),
        knot(0.538, 0.962, 0.844, 0.001)
      ],
      m.res(18),
      3,
      0.69,
      [0, 1, 0]
    )
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 5 - j; i++) {
        const a = 0.708 + i * 0.162 + j * 0.069
        const y = 0.899 + 0.045 * j + 0.024 * i
        const r = 0.584 + 0.012 * j
        const shell = (da: number, h: number, d: number, w: number): Knot => {
          const t = a + da
          return knot((r + d) * sin(t), y + h, 0.738 + (r * 0.89 + d) * cos(t), w)
        }
        m.sweep(
          [0x6eb1ab, 0x509aa1, 0x408394][j],
          F.Scale,
          [
            shell(-0.192, 0.006, -0.036, 0.018),
            shell(-0.048, 0.016, 0.002, 0.046),
            shell(0.068, 0.021, 0.001, 0.041),
            shell(0.16, 0.036, 0.002, 0.004)
          ],
          m.res(10),
          2,
          0.53,
          [0, 1, 0]
        )
        if (j === 1 && i < 3)
          m.oval(
            0xf5b379,
            F.Skin,
            p((r + 0.023) * sin(a), y + 0.022, 0.74 + (r * 0.89 + 0.025) * cos(a)),
            [0.018, 0.012, 0.01],
            m.res(11, 6),
            a * s
          )
      }
    eye(
      m,
      s,
      p(0.312, 1.175, 1.16),
      0.563,
      0.183,
      mother ? 0.107 : 0.163,
      0.07,
      0xff9c21,
      mother ? 0.198 : -0.273,
      true
    )
    m.joint('Ear' + k, 'Head', p(0.615, 1.158, 0.758))
    // 合眼时眼球退回眼眶，闭合线要贴着面颊的弧度。
    m.joint('Shut' + k, 'Head', p(0.312, 1.175, 1.16))
    m.bone = 'Shut' + k
    m.sweep(
      0x16363c,
      F.Clay,
      range(11).map((i) => {
        const u = i / 5 - 1
        const x = 0.307 + 0.131 * u
        const w = x / 0.607
        const z = 0.696 + (0.523 + 0.109 * w) * sqrt(1 - w * w)
        return knot(x, 1.146 + 0.036 * u * u, z + 0.009 - 0.072, 0.013 - 0.01 * u * u)
      }),
      6
    )
    m.joint('Brow' + k, 'Head', p(0.316, 1.343, 1.158))
    m.bone = 'Brow' + k
    m.sweep(
      blue,
      F.Scale,
      [
        knot(0.084, 1.369, 1.23, 0.006),
        knot(0.171, mother ? 1.286 : 1.337, 1.224, 0.051),
        knot(0.317, 1.302, 1.189, 0.058),
        knot(0.464, mother ? 1.374 : 1.253, 1.082, 0.047),
        knot(0.567, 1.278, 0.991, 0.003)
      ],
      m.res(16, 8),
      m.res(4, 2)
    )
    m.bone = 'Head'
    for (let i = 0; i < 3; i++) {
      m.sweep(
        i % 2 ? blue : sea,
        F.Scale,
        [
          knot(0.448, 1.227 - 0.103 * i, 0.622, 0.11),
          knot(0.621, 1.187 - 0.11 * i, 0.477, 0.1),
          knot(0.706, 1.212 - 0.145 * i, 0.364, 0.058),
          knot(0.768, 1.288 - 0.172 * i, 0.152, 0.003)
        ],
        m.res(12),
        3,
        0.6,
        [0, 1, 0]
      )
    }
    const length = mother ? 1 : 0.215
    m.sweep(
      horn,
      F.Hide,
      [
        knot(0.315, 1.44, 0.533, 0.14),
        knot(0.427, 1.546, 0.482, 0.109),
        knot(0.453 + 0.127 * length, 1.591 + 0.256 * length, 0.443 - 0.338 * length, 0.074),
        knot(0.395 + 0.262 * length, 1.579 + 0.424 * length, 0.406 - 0.581 * length, 0.003)
      ],
      m.res(18),
      4
    )
    if (mother) {
      m.sweep(gold, F.Brass, [knot(0.42, 1.549, 0.46, 0.119), knot(0.444, 1.592, 0.42, 0.108)], m.res(18))
      m.sweep(
        bright,
        F.Scale,
        [
          knot(0.184, 1.476, 1.037, 0.095),
          knot(0.171, 1.624, 0.867, 0.113),
          knot(0.256, 1.91, 0.444, 0.074),
          knot(0.459, 2.071, 0.173, 0.003)
        ],
        m.res(12),
        3,
        0.55
      )
      m.sweep(
        horn,
        F.Hide,
        [knot(0.422, 1.33, 0.466, 0.096), knot(0.64, 1.55, 0.267, 0.084), knot(0.798, 1.655, -0.253, 0.001)],
        m.res(14),
        3
      )
    }
  }
}

// 鳞片从圆背表面向后错层。一排的尖端遮着下一排的根部。
function scales(m: Sculpt, center: Point, [rx, ry, rz]: Point, angle: number, count: number, rows: number) {
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < count; i++) {
      const t0 = (i - (count - 1) * 0.5 + (j % 2) * 0.44) * 0.306 + angle
      const y0 = 0.83 - j * 0.26
      m.surface(
        [sea, bright, 0x4495a3, 0x397f92][(i * 11 + j * 7) % 4],
        F.Scale,
        m.res(7, 4),
        m.res(6, 3),
        (u, v) => {
          const w = (u - 0.5) * 2,
            t = t0 + 0.156 * w * (1 - v ** 4)
          const b = y0 - 0.31 * v - 0.039 * (1 - w * w) * v
          const r = 1 + 0.046 * (1 - w * w) * sin(PI * v) + 0.023 * v
          return {
            p: [
              center[0] + r * rx * cos(b) * sin(t),
              center[1] + r * ry * sin(b),
              center[2] + r * rz * cos(b) * cos(t)
            ],
            light: 0.71 + 0.36 * sin(PI * v) - 0.21 * w * w
          }
        },
        false
      )
    }
}
function body(m: Sculpt, mother: boolean) {
  m.bone = 'Torso'
  m.oval(sea, F.Scale, [0, 0.62, -0.17], [0.612, 0.56, 0.881], m.res(36, 22))
  m.sweep(
    sea,
    F.Scale,
    [
      [0, 0.571, -0.136, 0.47],
      [0, 0.672, 0.291, 0.443],
      [0, 0.871, 0.399, 0.37],
      [0, mother ? 1.5 : 1.047, 0.505, 0.34]
    ],
    m.res(26),
    3
  )
  for (let j = 0; j < (mother ? 8 : 5); j++) {
    const y = 0.178 + j * 0.135
    const z = 0.573 + 0.191 * sin((j + 1) * 0.415) + 0.021 * j + (mother ? 0.139 * clamp((j - 4) / 3) : 0)
    const w = 0.363 - 0.014 * j
    m.sweep(
      cream,
      F.Clay,
      [
        [-w, y + 0.12, z - 0.291, 0.071],
        [-w * 0.723, y + 0.038, z - 0.098, 0.089],
        [0, y, z, 0.1],
        [w * 0.723, y + 0.038, z - 0.098, 0.089],
        [w, y + 0.12, z - 0.291, 0.071]
      ],
      m.res(11, 7),
      m.res(4, 2),
      0.58,
      [0, 1, 0]
    )
  }
  for (const s of sides) {
    const k = side(s)
    scales(m, [0, 0.62, -0.17], [0.612, 0.56, 0.881], s * 2.18, m.near ? 7 : 4, m.near ? 5 : 3)
    m.bone = 'Hind' + k
    const hip: Point = [s * 0.548, 0.385, -0.548]
    const size: Point = [0.317, 0.377, 0.403]
    m.oval(sea, F.Scale, hip, size, m.res(27, 16))
    scales(m, hip, size, s * 1.522, m.res(8, 5), m.res(6, 4))
    m.bone = 'Foot' + k
    m.oval(sea, F.Scale, [0.49 * s, 0.509, 0.359], [0.25, 0.323, 0.274], m.res(24, 15))
    scales(m, [0.49 * s, 0.509, 0.359], [0.25, 0.323, 0.274], s * 0.918, m.res(7, 4), m.res(5, 3))
    m.sweep(
      sea,
      F.Scale,
      [
        [0.49 * s, 0.547, 0.338, 0.204],
        [0.561 * s, 0.327, 0.464, 0.193],
        [0.566 * s, 0.171, 0.628, 0.15]
      ],
      m.res(20),
      3
    )
    for (const hind of [false, true]) {
      const parent = (hind ? 'Hind' : 'Foot') + k
      const z = hind ? -0.451 : 0.664
      const x = (hind ? 0.629 : 0.568) * s
      m.bone = parent
      m.oval(0x307b8b, F.Scale, [x, 0.135, z], [0.225, 0.134, 0.241], m.res(22))
      for (let i = 0; i < 3; i++) {
        const a = x + (i - 1) * 0.13,
          b = z + 0.151 - 0.034 * abs(i - 1)
        const toe = (hind ? 'HindToe' : 'Toe') + i + k
        m.joint(toe, parent, [a, 0.12, b])
        m.bone = toe
        m.oval(sea, F.Scale, [a, 0.097, b], [0.091, 0.094, 0.13], m.res(17, 9))
        m.sweep(
          horn,
          F.Enamel,
          [
            [a, 0.079, b + 0.044, 0.051],
            [a, 0.082, b + 0.093, 0.069],
            [a, 0.072, b + 0.158, 0.053],
            [a + 0.026 * (i - 1), 0.048, b + 0.209, 0.031],
            [a + 0.029 * (i - 1), 0.034, b + 0.238, 0.002]
          ],
          m.res(15, 8),
          m.res(3, 1)
        )
      }
    }
    m.bone = 'Torso'
  }
  m.joint('TailMid', 'Tail', [0.616, 0.31, -1.166])
  m.joint('TailTip', 'TailMid', [1.278, 0.347, -1.15])
  m.bone = 'Tail'
  const tail: Knot[] = [
    [0, 0.479, -0.702, 0.389],
    [0.228, 0.339, -1.012, 0.317],
    [0.654, 0.292, -1.181, 0.249],
    [1.084, 0.247, -1.23, 0.201],
    [1.394, 0.316, -1.131, 0.146],
    [1.549, 0.51, -0.934, 0.111],
    [1.543, 0.727, -0.788, 0.078],
    [1.404, 0.87, -0.769, 0.043],
    [1.326, 0.907, -0.728, 0.003]
  ]
  const skin = (t: number): Weight =>
    t < 0.5 ? ['Tail', 'TailMid', (t - 0.21) * 5] : ['TailMid', 'TailTip', (t - 0.5) * 5]
  m.sweep(sea, F.Scale, tail, m.res(25), m.res(5, 3), 1, [1, 0, 0], skin)
  for (let i = 0; i < 13; i++) {
    const t = 0.077 + i * 0.065
    const p = vec(spline(tail, t)),
      axis = vec(spline(tail, t + 0.01))
        .sub(p)
        .normalize()
    const up = vec([0, 1, 0]).cross(axis).normalize(),
      out = axis.clone().cross(up)
    const radius = spline(tail, t)[3]
    const n = m.near ? 7 : 4
    for (let j = 0; j < n; j++) {
      const a = (j - (n - 1) * 0.5 + 0.396 * (i % 2)) * 0.53
      m.surface(
        j % 2 ? sea : 0x4193a2,
        F.Scale,
        m.res(7, 4),
        m.res(6, 3),
        (u, v) => {
          const angle = a + (u - 0.5) * 0.555 * (1 - v ** 4)
          const r = radius * (1.024 + 0.041 * sin(PI * v) - 0.06 * v)
          const d = p
            .clone()
            .addScaledVector(up, r * sin(angle))
            .addScaledVector(out, r * cos(angle))
            .addScaledVector(axis, 0.67 * radius * (v - 0.45))
          return { p: point(d), light: 0.711 + 0.329 * sin(PI * v), bone: skin(t) }
        },
        false
      )
    }
  }
  for (let i = 0; i < 9; i++) {
    const t = i * 0.091 + 0.052
    m.bone = skin(t)
    const [x, y, z, r] = spline(tail, t)
    m.sweep(
      blue,
      F.Scale,
      [
        [x - 0.016, y + r * 0.59, z, r * 0.42],
        [x, y + r, z, r * 0.36],
        [x + 0.031, y + r * 1.52, z - 0.107, 0.002]
      ],
      m.res(10),
      2
    )
  }
}
function wing(m: Sculpt, s: number, mother: boolean) {
  const k = side(s),
    arm = 'Wing' + k,
    tip = 'WingTip' + k
  const size = mother ? 1.73 : 1
  const pos = (x: number, y: number, z: number): Point => [
    s * (0.394 + x * size),
    0.925 + y * size,
    -0.166 + z * size
  ]
  const elbow = pos(0.397, 0.694, -0.048)
  m.joint(tip, arm, elbow)
  m.bone = arm
  m.sweep(
    blue,
    F.Scale,
    [
      [...pos(0, 0, 0), 0.125],
      [...pos(0.211, 0.247, -0.056), 0.101],
      [...pos(0.282, 0.53, -0.066), 0.082],
      [...elbow, 0.068]
    ],
    m.res(17),
    4
  )
  m.bone = tip
  m.sweep(
    horn,
    F.Enamel,
    [
      [...elbow, 0.059],
      [...pos(0.439, 0.767, -0.055), 0.031],
      [...pos(0.513, 0.812, -0.094), 0.002]
    ],
    m.res(11),
    3
  )
  for (let i = 0; i < 4; i++) m.joint('Ray' + i + k, tip, elbow)
  const rays = [
    pos(0.069, -0.078, -0.135),
    pos(0.464, -0.089, -0.271),
    pos(0.87, 0.018, -0.483),
    pos(1.147, 0.258, -0.636)
  ]
  const span = (i: number, v: number) => {
    const p = vec(elbow).lerp(vec(rays[i]), v)
    p.y += sin(PI * v) * i * 0.027 * size
    p.z += sin(PI * v) * 0.051 * size
    p.x += s * sin(PI * v) * i * 0.028 * size
    return p
  }
  for (let i = 0; i < 4; i++) {
    const ray = 'Ray' + i + k

    m.bone = ray
    m.sweep(
      i === 3 ? blue : sea,
      F.Scale,
      range(12).map((j) => [
        ...point(span(i, j / 11)),
        (1 - j / 13) * (i === 3 ? 0.068 : 0.043) * sqrt(size)
      ]),
      m.res(12)
    )
    if (i < 3) {
      const panel = (u: number, v: number): Point => {
        const p = span(i, v).lerp(span(i + 1, v), u)
        const wave = sin(PI * u)
        p.y += wave * 0.13 * v ** 2 * size
        p.z -= 0.084 * wave * sin(PI * v) * size
        if (s > 0 && i === 1 && !mother) p.z += 0.024 * wave * sin(v * 17 + u * 4)
        return point(p)
      }
      const next = 'Ray' + (i + 1) + k
      m.surface(
        0xf8c087,
        F.Silk,
        m.res(14, 8),
        m.res(19, 10),
        (u, v) => ({
          p: panel(u, v),
          light: 0.59 + 0.46 * sin(PI * u) * v + 0.18 * v,
          bone: [ray, next, u]
        }),
        false
      )
      if (m.near)
        for (let j = 0; j < 3; j++) {
          const f = (v: number) => 0.206 + 0.29 * j + 0.037 * sin(v * 6 + j)
          m.sweep(
            0xc98867,
            F.Skin,
            range(9).map((l) => {
              const v = 0.19 + 0.097 * l,
                u = f(v),
                p = panel(u, v)
              return [p[0], p[1], p[2] + 0.002, 0.006 - 0.004 * v]
            }),
            5,
            1,
            1,
            [1, 0, 0],
            (t) => [ray, next, f(0.19 + 0.776 * t)]
          )
        }
    }
  }
}

export function dragon(m: Sculpt, look: ActorLook, withBell = true) {
  const mother = look.id === 'mother'
  if (look.id !== 'bell') {
    body(m, mother)
    for (const s of sides) wing(m, s, mother)
    face(m, mother)
    if (!mother && look.keepsake === 'full') {
      m.bone = 'Torso'
      for (const s of sides)
        m.line(
          0x974734,
          F.Hide,
          [
            [s * 0.321, 0.812, 0.544],
            [s * 0.289, 0.72, 0.807],
            [s * 0.176, 0.646, 0.899],
            [s * 0.067, 0.617, 0.952]
          ],
          0.016
        )
      token(m, [0, 0.56, 0.954], true, false)
    }
  }
  if (!mother && withBell) bell(m, look.id === 'bell', look.id === 'baby')
}

function cable(m: Sculpt, path: Point[], twists: number, r: number, skin?: (t: number) => Weight) {
  const n = Math.ceil(twists * m.res(11, 6))
  const centers = range(n + 1).map((i) => vec(spline(path, i / n)))
  const strands: Knot[][] = [[], [], []]
  let axis = vec([0, 1, 0])
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const forward = centers[Math.min(n, i + 1)]
      .clone()
      .sub(centers[Math.max(i - 1, 0)])
      .normalize()
    if (abs(axis.dot(forward)) > 0.98) axis.set(1, 0, 0)
    const normal = forward.clone().cross(axis).normalize()
    axis = normal.clone().cross(forward)
    for (let j = 0; j < 3; j++) {
      const a = tau * (t * twists + j / 3)
      const p = centers[i]
        .clone()
        .addScaledVector(axis, r * cos(a) * 0.495)
        .addScaledVector(normal, r * sin(a) * 0.495)
      strands[j].push([...point(p), r * 0.53])
    }
  }
  strands.forEach((strand, i) =>
    m.sweep([0xd83222, 0xbd231b, 0xe14729][i], F.Wool, strand, m.res(9, 5), 1, 1, [1, 0, 0], skin)
  )
}

function bell(m: Sculpt, only: boolean, listening: boolean) {
  const z = 0.649
  // 听铜片时钟随头转动。救援时钟绕提环独立摇摆，绳结和卡扣随钟移动。
  m.joint('BellRing', listening || only ? 'Head' : 'Root', [0, 2.318, z])
  m.object('Bell', 'BellRing')
  // 同一个罄面绕过卷边、内唇与内胆，底下能直接望进钟腔。
  const shell = [
    [0.02, 2.184, 0.94],
    [0.19, 2.178, 0.93],
    [0.356, 2.151, 1.1],
    [0.478, 2.104, 1.07],
    [0.563, 2.021, 1.05],
    [0.617, 1.917, 1.06],
    [0.666, 1.737, 1.03],
    [0.737, 1.565, 0.98],
    [0.801, 1.472, 1],
    [0.821, 1.436, 0.94],
    [0.812, 1.411, 0.69],
    [0.782, 1.405, 0.59],
    [0.749, 1.419, 0.5],
    [0.704, 1.512, 0.42],
    [0.633, 1.66, 0.394],
    [0.561, 1.886, 0.353],
    [0.493, 2, 0.325],
    [0.327, 2.093, 0.3],
    [0.177, 2.112, 0.27],
    [0.009, 2.124, 0.24]
  ]
  m.surface(copper, F.Bronze, m.res(72, 38), m.res(76, 38), (u, v) => {
    const [w, y, light] = spline(shell, v)
    return {
      p: [sin(u * tau) * w, y, z + w * cos(u * tau) * 1.013],
      light,
      color: v < 0.405 ? copper : v < 0.601 ? gold : 0x84431e
    }
  })
  const hoop = (y: number, w: number, r: number, c: number) => {
    m.line(
      c,
      F.Brass,
      range(m.res(60, 33) + 1).map((i) => {
        const a = (tau * i) / m.res(60, 33)
        return [w * sin(a), y, z + w * 1.013 * cos(a)] as Point
      }),
      r
    )
  }
  hoop(1.447, 0.81, 0.018, brass)
  hoop(1.561, 0.743, 0.011, 0x98511e)
  hoop(1.574, 0.741, 0.01, gold)
  hoop(2.067, 0.526, 0.017, gold)
  hoop(2.151, 0.347, 0.012, brass)
  m.ring(copper, F.Brass, [0, 2.322, z], 0.168, 0.164, 0.065, 0, tau, m.res(40, 24))
  m.ring(brass, F.Brass, [0, 2.322, z + 0.059], 0.169, 0.165, 0.009, 0, tau, m.res(40, 24))
  m.oval(gold, F.Brass, [0, 2.168, z], [0.209, 0.071, 0.136])
  // 浮雕从钟腹外沿起拱，七枚交错长短的光芒沿锥面放射。
  const face = (x: number, h: number, d: number): Point => [
    x,
    1.595 + h,
    z + sqrt((0.744 - 0.422 * h) ** 2 - x * x) + d
  ]
  for (let i = 0; i < 7; i++) {
    const a = (i - 3) * 0.456
    m.sweep(
      i % 2 ? brass : gold,
      F.Brass,
      [0.171, 0.21, i % 2 ? 0.326 : 0.281].map((r, j) => [
        ...face(sin(a) * r, cos(a) * r, 0.006),
        [0.018, 0.044, 0.001][j]
      ]),
      m.res(9, 6),
      2,
      0.45,
      [cos(a), -sin(a), 0]
    )
  }
  m.surface(
    gold,
    F.Brass,
    m.res(32, 18),
    m.res(12, 6),
    (u, v) => {
      const a = PI * (u - 0.5),
        r = 0.161 * (1 - v)
      return { p: face(sin(a) * r, cos(a) * r, 0.017 + 0.035 * sin(v * PI * 0.5)), light: 0.81 + 0.34 * v }
    },
    false
  )
  m.line(
    brass,
    F.Brass,
    range(25).map((i) => {
      const a = PI * (i / 24 - 0.5)
      return face(sin(a) * 0.16, cos(a) * 0.16, 0.024)
    }),
    0.014
  )
  m.line(
    brass,
    F.Brass,
    range(13).map((i) => face(i * 0.05 - 0.3, 0, 0.024)),
    0.019
  )
  for (let i = 2; i < 19; i++) {
    const a = (tau * i) / 20
    m.oval(gold, F.Brass, [0.779 * sin(a), 1.509, z + 0.794 * cos(a)], [0.013, 0.013, 0.014], m.res(9, 5))
  }
  // 外悬钟槌从钟肩的铜轴垂到卷边，接触点与声波原点共用同一挂点。
  const axle: Point = [0, 2.039, 1.527]
  const hammer: Point = [0, 1.538, 1.527]
  m.sweep(
    copper,
    F.Bronze,
    [
      [0, 2.081, 1.108, 0.071],
      [0, 2.127, 1.306, 0.05],
      [0, 2.113, 1.474, 0.043],
      [...axle, 0.052]
    ],
    m.res(12, 7),
    3
  )
  m.oval(brass, F.Brass, axle, [0.104, 0.055, 0.056], m.res(14, 8))
  m.joint('BellRim', 'BellRing', [0, 1.538, 1.421])
  m.joint('BellStriker', 'BellRing', axle)
  m.joint('BellHammer', 'BellStriker', hammer)
  m.bone = 'BellStriker'
  m.line(leather, F.Hide, [axle, hammer], 0.033)
  m.oval(0x79452d, F.Bronze, hammer, [0.116, 0.113, 0.106], m.res(20, 10))
  m.ring(gold, F.Brass, hammer, 0.105, 0.104, 0.019, 0, tau, m.res(18, 10))
  if (only) return
  m.object('Knot', 'BellRing')
  const bow: Point = [0.478, 1.983, 1.128]
  cable(
    m,
    range(37).map((i) => {
      const a = (tau * i) / 36
      return [0.618 * sin(a), 1.966 - 0.029 * cos(a * 2 + 0.39), z + 0.626 * cos(a)]
    }),
    18,
    0.048
  )
  for (const s of sides) {
    cable(
      m,
      [
        bow,
        [0.49 + 0.051 * s, 2.117, 1.145 - 0.075 * s],
        [0.46 + 0.125 * s, 2.169 + 0.013 * s, 1.101 - 0.126 * s],
        [0.46 + 0.179 * s, 2.133, 1.094 - 0.166 * s],
        [0.44 + 0.185 * s, 2.046, 1.104 - 0.178 * s],
        [0.431 + 0.13 * s, 1.991, 1.121 - 0.154 * s],
        bow
      ],
      3.6,
      0.041
    )
  }
  m.joint('KnotEnd', 'BellRing', bow)
  for (const s of sides) {
    const x = 0.526 + 0.143 * s,
      h = 1.66 - 0.059 * s,
      d = 1.161 - 0.069 * s
    cable(
      m,
      [bow, [0.493 + 0.054 * s, 1.899, 1.171 - 0.032 * s], [x - 0.025 * s, h + 0.068, d], [x, h, d]],
      2.25,
      0.039,
      (t) => ['BellRing', 'KnotEnd', t]
    )
    m.bone = 'KnotEnd'
    m.sweep(
      gold,
      F.Brass,
      [
        [x - 0.007 * s, h + 0.029, d, 0.043],
        [x, h - 0.009, d, 0.041]
      ],
      m.res(13)
    )
    for (let j = 0; j < 6; j++) {
      const a = (j * tau) / 6
      m.sweep(
        0xc53321,
        F.Wool,
        [
          [x + 0.018 * sin(a), h, d + 0.018 * cos(a), 0.013],
          [x + 0.029 * sin(a), h - 0.053 - 0.007 * sin(2 * a), d + 0.029 * cos(a), 0.009]
        ],
        m.res(7, 4)
      )
    }
  }
  m.bone = 'BellRing'
  cable(
    m,
    [
      [0.427, 1.939, 1.102],
      [0.414, 1.995, 1.192],
      [0.48, 2.056, 1.203],
      [0.56, 1.987, 1.151],
      [0.511, 1.904, 1.169],
      [0.453, 1.96, 1.219],
      [0.492, 2.038, 1.125]
    ],
    3,
    0.057
  )
  m.object('Clasp', 'BellRing')
  m.sweep(
    leather,
    F.Hide,
    [
      [-0.425, 2.04, 1.071, 0.064],
      [-0.485, 1.882, 1.111, 0.071],
      [-0.501, 1.705, 1.185, 0.071],
      [-0.55, 1.428, 1.28, 0.059]
    ],
    m.res(14),
    3,
    0.49
  )
  const center: Point = [-0.51, 1.729, 1.229]
  m.ring(brass, F.Brass, center, 0.115, 0.13, 0.027)
  m.oval(0x163146, F.Enamel, center, [0.105, 0.119, 0.036])
  m.ring(copper, F.Brass, [-0.51, 1.729, 1.258], 0.084, 0.085, 0.014)
  m.joint('ClaspTongue', 'BellRing', center)
  m.bone = 'ClaspTongue'
  m.line(
    gold,
    F.Brass,
    [
      [-0.619, 1.724, 1.269],
      [-0.396, 1.724, 1.269]
    ],
    0.019
  )
  m.oval(0x51dfc3, F.Enamel, [-0.509, 1.728, 1.282], [0.058, 0.064, 0.044])
  m.oval(0xe7fff4, F.Glow, [-0.533, 1.749, 1.323], [0.014, 0.016, 0.006], m.res(9, 5))
}
