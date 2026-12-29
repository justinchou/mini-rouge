import type { GameState } from '../../../shared/game'
import { Clay, TAU } from '../clay'
import { ground, path, patch, shot, type Garden, type Landscape } from '../land'
import {
  bench,
  part,
  gear,
  cable,
  envelope,
  brass,
  bronze,
  rimGold,
  iron,
  oak,
  ink,
  paper
} from '../workshop'
import {
  arch,
  deck,
  drive,
  fire,
  flat,
  foot,
  lamp,
  light,
  planks,
  post,
  reveal,
  sail,
  scarlet,
  sides,
  teal,
  wagon
} from './regions/craft'
import { basket, bell, canopy, elder, glen, lift, margins, roadside } from './regions/woods'

function mark(b: Clay, x: number, y: number, z: number, n: number, c = paper) {
  b.box(ink, [x, y, z], [0.57, 0.5, 0.11], [0, 0, -0.055])
  for (let j = 0; j < n; j++) {
    const p = x + (j - (n - 1) / 2) * 0.139
    b.box(c, [p, y, z + 0.06], [n === 1 ? 0.098 : 0.061, 0.326, 0.032], [0, 0, -0.151])
    b.box(0xe78d49, [p + 0.048, y, z + 0.067], [0.019, 0.31, 0.014], [0, 0, -0.151])
  }
}

function hut(g: Garden, x: number, z: number, c: number, n: number) {
  const b = g.land
  foot(g, x, z, 1.284, 0.95)
  b.at([x, 0, z], 0, 1, () => {
    for (let j = 0; j < 9; j++)
      b.cylinder(
        j % 2 ? 0xac6637 : 0x944631,
        [0, 0.124 + 0.232 * j, 0],
        1.265,
        1.29,
        0.23,
        12,
        undefined,
        0.26
      )
    for (let j = 0; j < 3; j++) {
      const y = 2.21 + j * 0.349,
        r = 1.759 - j * 0.409
      b.cylinder(c, [0, y, 0], r - 0.71, r, 0.562, 12, undefined, 0.467)
      b.cylinder(0xe6a04a, [0, y - 0.282, 0], r, r * 0.96, 0.047, 12)
      for (let i = 0; i < 12; i++) {
        const a = (i * TAU) / 12
        b.bar(
          0x572b21,
          [r * Math.cos(a), y - 0.281, r * Math.sin(a)],
          [(r - 0.681) * Math.cos(a), y + 0.282, (r - 0.681) * Math.sin(a)],
          0.041
        )
      }
    }
    b.box(ink, [0, 1, 1.157], [1.055, 1.988, 0.319])
    if (n) mark(b, 0, 1.88, 1.431, n)
    for (const d of sides) {
      b.at([d * 0.879, 1.187, 0.904], d * 0.743, 1, () => {
        b.cylinder(ink, [0, 0, 0], 0.414, 0.404, 0.17, 10, flat)
        b.cylinder(0xffab4f, [0, 0, 0.107], 0.321, 0.329, 0.109, 10, flat)
        b.box(oak, [0, 0, 0.177], [0.636, 0.055, 0.046])
        b.box(oak, [0, 0, 0.177], [0.055, 0.636, 0.046])
      })
      g.glow([x + d * 0.979, 1.134, z + 1.041], 1.671, 0.457)
    }
  })
  const door = part(g, '木门' + x + '/' + z, [x - 0.458, 0.843, z + 1.39], (v) => {
    for (let j = 0; j < 5; j++)
      v.box(j % 2 ? 0x6c3527 : oak, [0.094 + 0.178 * j, 0, 0], [0.174, 1.658, 0.078])
    for (const d of sides) v.box(iron, [0.443, d * 0.53, 0.071], [0.914, 0.116, 0.065])
    v.ring(rimGold, [0.731, 0.122, 0.096], 0.099, 0.026)
  })
  if (n === 1)
    drive(
      g,
      (s) => !!s.flags.groveKey,
      (t) => {
        door.rotation.y = -1.281 * t
      }
    )
  if (n) {
    const key = ['', 'Water', 'Wheel', 'Stove'][n]
    reveal(
      g,
      '投递' + key,
      [x + 0.523, 0.734, z + 1.514],
      (v) => {
        v.box(paper, [0.053, 0, 0], [0.458, 0.326, 0.072], [0, 0, 0.239])
        v.cylinder(scarlet, [0.053, 0, 0.034], 0.061, 0.07, 0.031, 8, flat)
      },
      (s) => s.flags['grove' + key + 'Mail']
    )
  }
}

function roots(g: Garden) {
  const b = g.land
  ground(
    g,
    [
      path(1.048, [-11, 14], [2, 14], [8, 14], [9, 4], [9, 1]),
      path(1.18, [-8, 14], [-8, 6], [-5, 3], [-1, 2]),
      path(1.07, [-10, 10], [8, 10]),
      path(1.173, [-11, 4], [-1, 6], [11, 5])
    ],
    'grass',
    [-15, 15, 1.032, 19]
  )
  hut(g, 3, 11.86, 0x5c873c, 0)
  wagon(b, 8.3, 15.68, 0xa74431)
  foot(g, 8.3, 15.68, 1.388, 0.73)
  b.bar(0x66412b, [-11.46, 0.628, 13.467], [-8.39, 0.348, 13.41], 0.666, 0.441)
  b.bar(0xf3bc76, [-8.49, 0.36, 13.411], [-8.361, 0.348, 13.409], 0.408, 0.356)
  for (let i = 0; i < 8; i++)
    b.bar(
      oak,
      [-11.11, 0.65, 13.51],
      [-11.136 + g.rand() * 0.776, g.rand() * 2.123, 12.56 + g.rand() * 1.874],
      0.259,
      0.051
    )
  foot(g, -10, 13.46, 1.62, 0.6)
  mark(b, -9.6, 0.677, 14.1, 2)
  for (const [x, z, h] of [
    [-5, 14, 2.461],
    [-10, 10, 3.834],
    [-6, 10, 3.306],
    [-7, 6, 4.451],
    [-4.43, 4.95, 3.41]
  ]) {
    elder(g, x, z, h, 0.525, x === -7)
    foot(g, x, z, 0.562)
  }
  mark(b, -5, 0.871, 14.52, 1)
  mark(b, -7, 1.016, 6.574, 2)
  for (const [x, n] of [
    [-10, 1],
    [-6, 2]
  ]) {
    for (let j = 0; j < 3; j++)
      b.beam(
        paper,
        [x - 0.24 + j * 0.146, 0.51, 10.58],
        [x - 0.21 + j * 0.14 + n * 0.072, 0.62 + n * 0.351, 10.553],
        0.044
      )
    if (n === 2) cable(b, [-6, 1.31, 10.561], [-5.57, 0.119, 10.75], 0.022, 0.257)
    else b.ball(0xf18917, [-10.14, 0.404, 10.583], [0.062, 0.164, 0.075])
  }
  bench(g, -1, 11, 1.621, 0.842)
  for (let j = 0; j < 2; j++) {
    b.box(0xb16e3e, [-1.372 + j * 0.731, 1.051, 11], [0.627, 0.635, 0.154])
    reveal(
      g,
      '练刻' + j,
      [-1.372 + j * 0.731, 1.128, 11.114],
      (v) => mark(v, 0, 0, 0, 2 - j),
      (s) => s.flags[j ? 'groveBark' : 'groveIn']
    )
  }
  for (const [key, x, z] of [
    ['Root', -10, 14.144],
    ['Inn', 1.51, 13],
    ['Floor', -9.1, -1.39]
  ] as const) {
    reveal(
      g,
      '低路牌' + key,
      [x, 0.536, z],
      (v) => {
        post(v, 0, 0, 0.15)
        v.box(oak, [0, -0.233, 0], [0.081, 0.61, 0.107])
        mark(v, 0, 0, 0.073, key === 'Root' ? 2 : 1)
      },
      (s) => s.flags['grove' + key + 'Sign']
    )
  }
  b.bar(ink, [-4.22, 2.11, 5.18], [-1, 2.468, 5.339], 0.245, 0.081)
  const snare = part(g, '猎套', [-1.66, 2.337, 5.39], (v) => {
    cable(v, [0, 0, 0], [0.14, -1.17, 0.41], 0.04)
    v.ring(iron, [0.14, -1.47, 0.41], 0.301, 0.031)
    bell(v, [0.39, -1.598, 0.412], 0.487)
  })
  drive(
    g,
    (s) => !!s.flags.grovePounce,
    (t) => {
      snare.scale.y = 1 - 0.97 * t
    }
  )
  reveal(
    g,
    '食篓',
    [-3.19, 0.01, 7.337],
    (v) => v.at([0, 0, 0], 0, 0.6, () => basket(v, [0, 0, 0])),
    (s) => s.flags.groveBait
  )
  for (let j = 0; j < 6; j++) {
    const x = -3.03 + j * 0.26,
      z = 6.22 - 0.19 * j + 0.161 * (j % 2)
    b.bud(ink, [x, 0.018, z], [0.094, 0.021, 0.133])
    for (let i = -1; i <= 1; i++) b.bud(ink, [x + 0.079 * i, 0.023, z - 0.137], [0.049, 0.02, 0.054])
  }
  b.cylinder(iron, [-11, 0.367, 3], 0.693, 0.886, 0.78)
  b.ring(brass, [-11, 0.78, 3], 0.644, 0.074, flat)
  b.cylinder(ink, [-11, 0.778, 3], 0.581, 0.48, 0.04)
  b.bar(bronze, [-11, 0.54, 3], [-11, 1.48, 3.14], 0.116, 0.163)
  b.bar(brass, [-11, 1.45, 3.12], [-11, 1.564, 3.51], 0.151, 0.468)
  b.cylinder(ink, [-11, 1.582, 3.53], 0.383, 0.39, 0.04, 12, flat)
  mark(b, -11, 0.448, 3.804, 2, 0xb76032)
  foot(g, -11, 3, 0.892)
  b.rock(0x554246, [2, 0.24, 5.664], [1.157, 1.21, 0.861])
  foot(g, 2, 5.664, 1.134, 0.874)
  b.ball(ink, [2, 0.343, 6.24], [0.57, 0.674, 0.374])
  for (let j = 0; j < 12; j++) b.bud(0xfe7520, [1.719 + g.rand() * 0.533, 0.04, 6.64], [0.124, 0.146, 0.167])
  mark(b, 2.62, 0.952, 6.342, 1)
  for (const [x, z, i] of [
    [5.3, 5, 0],
    [6.673, 5, 0],
    [6, 5.873, 1]
  ]) {
    b.cylinder(ink, [x, 0.011, z], 0.188, 0.166, 0.027, i ? 4 : 12)
  }
  arch(g, 6, 4.79, 1.384, 2.09)
  foot(g, 6, 4.79, 0.832, 0.122)
  reveal(
    g,
    '方脚凳',
    [6, 0, 5.873],
    (v) => {
      v.box(bronze, [0, 0.44, 0], [0.612, 0.084, 0.616])
      v.box(ink, [0, 0.21, 0], [0.212, 0.421, 0.211])
    },
    (s) => s.flags.groveSquare
  )
  foot(g, 10, 6, 0.872, 0.623)
  b.box(ink, [10, 0.047, 6], [1.785, 0.129, 1.271])
  const cover = part(g, '积叶暗门', [10, 0.109, 5.39], (v) => {
    planks(v, 0, 0.62, 1.813, 1.24, 0.128)
    for (let j = 0; j < 22; j++)
      v.bud(
        j % 2 ? 0xd89524 : 0x919330,
        [(g.rand() - 0.5) * 1.55, 0.16, g.rand() * 1.15],
        [0.157, 0.034, 0.226],
        [0.21, g.rand() * 2, 0]
      )
    v.ring(brass, [0, 0.21, 1.092], 0.149, 0.028, flat)
  })
  drive(
    g,
    (s) => !!s.flags.groveTunnel,
    (t) => {
      cover.rotation.x = -1.25 * t
    }
  )
  for (let j = 0; j < 31; j++)
    patch(g, (j % 2 ? 1 : -1) * (12.44 + g.rand()), g.rand() * 15 + 2, 0.459 + g.rand() * 0.64)
}

function rig(g: Garden) {
  const b = g.land
  for (let j = -4; j <= 4; j++) planks(b, j * 2.77, -3.61, 2.75, 6.847, 0, j % 2 ? 0x946045 : 0x80543b)
  for (let j = -3; j <= 3; j++) planks(b, j * 3.572, -11.91, 3.55, 8.21, 0, 0x825738)
  for (let i = 0; i < 14; i++)
    b.bar(0x573e28, [-12 + 0.85 * i, -3.91, 0.7], [-11 + i * 1.52, -0.692, 1.2], 0.809, 0.26)
  planks(b, 9.472, 0.49, 4.85, 2.376)
  for (const d of sides) {
    post(b, -6 + d * 0.633, 1.91, 1.798)
    mark(b, -6 + d * 0.633, 1.262, 2.08, 2)
    post(b, -2 + d * 0.623, 1.85, d < 0 ? 2.49 : 1.72)
  }
  foot(g, -6, 1.911, 0.784, 0.163)
  foot(g, -2, 1.85, 0.717, 0.155)
  b.bar(ink, [-7, 1.01, 1.97], [-5.21, 1.01, 1.97], 0.075)
  b.box(0x231e26, [-5.512, 0.723, 2.102], [0.231, 0.187, 0.045], [0, 0, 0.31])
  for (let j = -2; j <= 2; j++)
    b.bar(
      ink,
      [-5.52 + j * 0.044, 0.78, 2.152],
      [-5.57 + j * 0.048, 0.951 - 0.03 * Math.abs(j), 2.159],
      0.018
    )
  for (let i = 0; i < 2; i++) {
    const rope = part(g, '轻绳' + i, [-2.624 + i * 1.252, 2.25 - i * 0.733, 1.85], (v) => {
      cable(v, [0, 0, 0], [0, -1.33 + i * 0.447, 0.31], 0.045, 0.05)
      v.bud(brass, [0, -1.33 + i * 0.447, 0.31], [0.116, 0.127, 0.104])
    })
    drive(
      g,
      (s) => !!s.flags.groveLight,
      (t) => {
        rope.scale.y = 0.051 + 0.94 * t
      }
    )
    g.ticks.push((t) => {
      rope.rotation.z = Math.sin(t * 4.107 + i) * 0.073
    })
  }
  reveal(
    g,
    '下栏近道',
    [-10, 0, 0.432],
    (v) => {
      planks(v, 0, 0, 2.44, 1.96)
      for (const d of sides) cable(v, [d * 1.17, 1.092, -0.96], [d * 1.17, 1.048, 0.98], 0.062, 0.19)
    },
    (s) => s.flags.groveRope
  )
  const winch = part(g, '下栏垂绳', [-11.265, 2.51, -1.249], (v) => {
    cable(v, [0, 0, 0], [0.23, -4.583, 0.371], 0.063)
    v.ring(brass, [0.219, -4.698, 0.38], 0.224, 0.048)
  })
  drive(
    g,
    (s) => !!s.flags.groveRope,
    (t) => {
      winch.scale.y = 0.21 + t * 0.79
    }
  )
  arch(g, -10.367, -1.377, 1.803, 2.741)
  foot(g, -10.36, -1.386, 1.013, 0.228)
  mark(b, -10.91, 1.25, -1.181, 1)
  lift(g, false, false)
  lift(g, true, false)
  for (const [x, z] of [
    [-7, -5],
    [-3, -3],
    [5.79, -5],
    [5.79, -3]
  ])
    foot(g, x, z + 0.17, 0.783, 0.52)
  const cam = part(g, '偏心轮', [1, 1.1, -5], (v) => {
    gear(v, 0, 0, 0, 1.025)
    v.cylinder(scarlet, [0, 0.686, 0.182], 0.115, 0.118, 0.23, 8, flat)
  })
  drive(
    g,
    (s) => s.puzzle.groveDrill || 0,
    (t) => {
      cam.rotation.z = (-t * TAU) / 3
    }
  )
  foot(g, 1, -5, 1.07, 0.312)
  bench(g, 1, -1, 2.07, 0.711)
  for (let i = 0; i < 4; i++) {
    const x = 0.322 + i * 0.46
    b.box(0xad652e, [x, 0.974, -1], [0.392, 0.325, 0.131])
    mark(b, x, 1.131, -0.886, [1, 1, 3, 2][i])
  }
  arch(g, 5, 0.53, 2.11, 3.35)
  foot(g, 5, 0.53, 1.12, 0.326)
  const lever = part(g, '倒悬架', [5, 2.717, 0.673], (v) => {
    gear(v, 0, 0, 0, 0.546)
    v.box(0x943521, [0, -0.99, 0], [0.351, 1.887, 0.133])
    v.cylinder(iron, [0, -1.88, 0], 0.384, 0.345, 0.356, 12, flat)
  })
  let stopped = false
  g.sync.push((s) => {
    stopped = !!s.flags.groveRescue
  })
  g.ticks.push((t, dt) => {
    lever.rotation.z = stopped ? lever.rotation.z * Math.exp(-dt * 4) : 1.09 * Math.sin(t * 1.631)
  })
  // 北坡与出城的车道分离，救援后落下整排踏板。
  const gate = part(g, '北坡踏板', [0, 0, -7.823], (v) => {
    for (let i = -3; i <= 3; i++) planks(v, i * 3.57, 0.406, 3.563, 0.83)
    for (let i = -12; i <= 12; i += 2)
      v.box(i % 4 ? scarlet : 0xc1863e, [i, -0.128, 0.42], [1.98, 0.159, 0.754])
  })
  drive(
    g,
    (s) => !!s.flags.groveRescue,
    (t) => {
      gate.rotation.x = (t - 1) * 1.5
    }
  )
  fire(g, 10, 0.787)
  for (const d of sides) basket(b, [10 + 0.658 * d, 0.014, -3])
  foot(g, 10, -3, 1.314, 0.635)
  arch(g, 10, -6.47, 2.161, 2.221)
  foot(g, 10, -6.47, 1.204, 0.253)
  for (let j = 0; j < 4; j++)
    b.box(rimGold, [9.724 + j * 0.17, 1.403, -6.465], [0.101, 0.446, 0.052], [0, 0, -0.332])
}

function homes(g: Garden) {
  const b = g.land
  hut(g, 1, -16.346, 0x2e735e, 1)
  hut(g, 10, -15.36, 0xb84526, 2)
  hut(g, 10, -11.39, 0x795248, 3)
  hut(g, -3, -9.19, 0x3f7768, 0)
  for (let j = 0; j < 3; j++)
    reveal(
      g,
      '晾信' + j,
      [-4 + j * 0.63, 1.24, -7.696],
      (v) => envelope(v, [0, 0, 0], 0.821),
      (s) => s.flags.groveDry && !s.flags[['groveWaterMail', 'groveWheelMail', 'groveStoveMail'][j]]
    ).rotation.x = 1.54
  b.cylinder(0x2d7285, [-1.226, 0.014, -14.563], 1.267, 1.3, 0.027, 12)
  for (let j = 0; j < 10; j++)
    b.rock(
      0x647879,
      [-1.226 + Math.cos((TAU * j) / 10) * 1.207, 0.069, -14.563 + Math.sin((TAU * j) / 10) * 1.187],
      [0.325, 0.184, 0.368]
    )
  foot(g, -1.23, -14.563, 1.147)
  const bird = part(g, '陶轮', [8.621, 0.419, -13.869], (v) => {
    v.cylinder(0xb86b36, [0, 0, 0], 0.49, 0.447, 0.136, 16)
    for (let i = 0; i < 3; i++) {
      const u = 0.342 * Math.sin(i * 2.094),
        w = 0.342 * Math.cos(i * 2.094)
      v.ball(0xee8945, [u, 0.18, w], [0.148, 0.109, 0.113])
      v.ball(paper, [u + 0.069, 0.277, w], [0.099, 0.086, 0.097])
      v.bud(brass, [u + 0.169, 0.268, w], [0.065, 0.049, 0.042])
    }
  })
  b.cylinder(ink, [8.621, 0.188, -13.869], 0.292, 0.409, 0.37)
  foot(g, 8.62, -13.869, 0.43)
  let repaired = false
  g.sync.push((s) => {
    repaired = !!s.flags.groveStone
  })
  g.ticks.push((_, dt) => {
    if (repaired) bird.rotation.y += dt * 2.283
  })
  for (let j = 0; j < 5; j++)
    b.rock(0x2e3035, [8.344 + g.rand() * 0.337, 0.26 + 0.149 * j, -10.559], [0.45, 0.245, 0.29])
  foot(g, 8.57, -10.61, 0.416)
  b.bar(oak, [5.324, -0.38, -14.667], [4.881, 2.45, -14.414], 0.364, 0.163)
  canopy(g, [4.987, 2.691, -14.578], 1.076, 0x668328)
  foot(g, 5.21, -14.518, 0.524)
  const branch = part(g, '梨枝', [4.949, 1.621, -14.298], (v) => {
    v.bar(oak, [0, 0, 0], [-1.843, -0.28, 0.274], 0.161, 0.052)
    for (let j = 0; j < 8; j++)
      v.bud(
        j % 2 ? 0x87af31 : 0x639037,
        [-0.356 - 0.189 * j, 0.018 - 0.033 * j, 0.217],
        [0.295, 0.192, 0.183],
        [0, 0, 0.471]
      )
  })
  const fruit = reveal(
    g,
    '梨',
    [0, 0, 0],
    (v) => {
      for (let j = 0; j < 3; j++) {
        v.ball(0xffb932, [-0.732 - 0.469 * j, -0.328 - j * 0.066, 0.312], [0.147, 0.184, 0.159])
        v.bar(
          oak,
          [-0.732 - 0.469 * j, -0.19 - j * 0.059, 0.306],
          [-0.73 - 0.469 * j, -0.087 - j * 0.062, 0.309],
          0.021
        )
      }
    },
    (s) => !s.flags.groveFruit || s.flags.grovePear
  )
  branch.add(fruit)
  drive(
    g,
    (s) => !!s.flags.groveBranch,
    (t) => {
      branch.rotation.z = -0.51 * t - 0.126 * Math.sin(Math.PI * t * 3.27) * Math.sin(Math.PI * t)
    },
    1.072
  )
  reveal(
    g,
    '压枝绳',
    [3.461, 1.394, -14.094],
    (v) => cable(v, [0, 0, 0], [-0.33, -1.36, 0.156], 0.042),
    (s) => !s.flags.groveBranch
  )
  reveal(
    g,
    '低枝圈',
    [5.178, 1.421, -14.122],
    (v) => {
      v.bar(oak, [0, 0, 0], [1.36, -0.317, 0.439], 0.117, 0.053)
      v.ring(brass, [1.07, -0.349, 0.4], 0.186, 0.028)
    },
    (s) => s.flags.grovePear
  )
}

function listen(g: Garden) {
  const b = g.land
  foot(g, -5, -14, 0.885, 0.48)
  post(b, -5, -14, 1.11, 0.214)
  const ear = part(g, '听音架', [-5, 1.17, -14], (v) => {
    v.cylinder(bronze, [0, 0, 0], 0.761, 0.662, 0.144)
    for (let j = -1; j <= 1; j++) {
      v.bar(oak, [0, 0.05, 0], [j * 0.724, 0.621, 0.016], 0.082)
      v.bar(brass, [j * 0.724, 0.621, 0], [j * 0.756, 0.744, 0.464], 0.119, 0.361)
      v.ring(rimGold, [j * 0.756, 0.75, 0.464], 0.369, 0.027, [0, j * 0.081, 0])
    }
    v.tri(scarlet, [0, 0.11, 1.034], [-0.139, 0.11, 0.418], [0.14, 0.11, 0.418])
  })
  drive(
    g,
    (s) => (s.flags.groveAligned ? -0.785 : s.flags.groveCalibrated ? 0.39 : 1.532),
    (t) => {
      ear.rotation.y = t
    }
  )
  arch(g, -10, -14, 2.691, 3.42)
  foot(g, -10, -14, 1.36, 0.31)
  let state: GameState['flags'] = {}
  g.sync.push((s) => {
    state = s.flags
  })
  for (let j = 0; j < 3; j++) {
    const chime = part(g, ['扁叶', '长果', '鸟尾'][j], [-11 + j, 3.097, -13.847], (v) => {
      const y = -1.982 + j * 0.549
      cable(v, [0, 0, 0], [0, y + 0.351, 0], 0.046)
      bell(v, [0, y, 0], 0.777)
      if (j === 2)
        for (const d of sides)
          v.bud(scarlet, [d * 0.106, y - 0.408, 0], [0.084, 0.246, 0.066], [0, 0, -d * 0.465])
      else v.bud(j ? 0xff9f27 : 0xadce37, [0, y - 0.418, 0], [j ? 0.096 : 0.229, j ? 0.304 : 0.146, 0.087])
    })
    g.ticks.push((t) => {
      const amp =
        j === 0
          ? state.relayGroveLink || state.relayGroveTest
            ? 0
            : 0.053
          : j === 1
            ? state.relayGroveGrip
              ? 0.089
              : 0
            : state.relayGroveScreen && !state.relayGroveTest
              ? 0
              : 0.32
      chime.rotation.z = Math.sin(t * [9, 4, 2.38][j]) * amp
    })
  }
  reveal(
    g,
    '硬连杆',
    [-11, 0.5, -13.872],
    (v) => v.bar(iron, [-0.41, -0.49, 0], [0, 0.38, 0], 0.047),
    (s) => !s.flags.relayGroveLink
  )
  const curtain = part(g, '风帘', [-6, 2.578, -10], (v) =>
    sail(v, [-1.106, -2, 0], [1.106, -2, 0], [-1.106, 0, 0], [1.106, 0, 0], teal)
  )
  arch(g, -6, -10, 2.37, 2.81)
  foot(g, -6, -10, 1.246, 0.323)
  drive(
    g,
    (s) => (s.flags.relayGroveScreen && !s.flags.relayGroveTest ? 1 : 0.217),
    (t) => {
      curtain.scale.y = t
    }
  )
  wagon(b, 2, -9.454, teal)
  foot(g, 2, -9.454, 1.453, 0.809)
  for (const [x, z] of [
    [-10, -8.64],
    [6, -9.42]
  ]) {
    arch(g, x, z, 2.2, 2.849)
    foot(g, x, z, 1.221, 0.255)
  }
  const main = part(g, '引路钟', [6, 1.949, -9.378], (v) => bell(v, [0, 0, 0], 1.43))
  drive(
    g,
    (s) => (s.journey?.choices.grove === 'post' ? -1 : s.journey?.choices.grove === 'cart' ? 1 : 0),
    (t) => {
      main.position.set(
        6 + (t < 0 ? 16 : -2.819) * t,
        1.949 - 0.307 * Math.max(0, t),
        -9.378 + Math.abs(t) * 0.752
      )
    },
    1.039
  )
  for (let i = 0; i < 5; i++) {
    const p: [number, number, number] = [-12.091 + 0.198 * i, 3.912 - 0.546 * i, -10.641 + 0.533 * i]
    b.bar(ink, [p[0], 0, p[2]], p, 0.053)
    lamp(b, p, 0.893, 0x665040)
    const glow = g.glow(p, 1.491, 0.479)
    g.sync.push((s) => {
      glow.visible =
        s.journey?.choices.grove === 'post' || (!!s.flags.grovePostTrial && !s.journey?.choices.grove)
    })
  }
  reveal(
    g,
    '车次板',
    [3.12, 1.19, -8.53],
    (v) => mark(v, 0, 0, 0, 2),
    (s) => s.journey?.choices.grove === 'cart'
  )
}

function battle(g: Garden, id?: string) {
  const b = g.land
  for (let i = 0; i < 12; i++) elder(g, (g.rand() - 0.5) * 23, -11 + g.rand() * 3, 5 + g.rand() * 7, 0.681)
  if (id === 'grovePounce') {
    ground(g, [path(2.81, [-8, 0], [8, -0.613])], 'dusk', [-13, 13, -11, 8])
    elder(g, 5.71, -2.219, 7.62, 1.124)
    elder(g, -6.83, -3.497, 7.19, 0.968)
    const limb = part(g, '悬枝', [5.62, 3, -2.862], (v) => {
      v.bar(oak, [0, 0, 0], [-4.77, 0.051, 0], 0.33, 0.182)
      cable(v, [-2, 0, 0], [-2, -1, 0], 0.042)
      v.ring(iron, [-2, -1.22, 0], 0.311, 0.036)
    })
    drive(
      g,
      (s) => !!s.battle?.field?.interrupted,
      (t) => {
        limb.rotation.z = 0.391 * t
      }
    )
    return
  }
  margins(g, true)
  for (let i = -2; i <= 2; i++) planks(b, i * 2.81, -0.861, 2.79, 9.37)
  if (id === 'relayGroveBattle') {
    arch(g, 0, -3.89, 9.5, 4)
    cable(b, [-4.686, 2.91, -3.713], [4.668, 2.91, -3.713], 0.061, 0.418, 25)
    const ring = part(g, '接力软环', [-4, 2.511, -3.618], (v) => {
      v.ring(rimGold, [0, -0.283, 0], 0.45, 0.071)
      bell(v, [0, -1.021, 0])
    })
    drive(
      g,
      (s) => s.battle?.field?.stage ?? 0,
      (t) => {
        ring.position.x = -4 + 2 * t
        ring.position.y = 2.98 - 0.417 * Math.sin((t * Math.PI) / 4)
      }
    )
  } else {
    lift(g, false, true)
    lift(g, true, true)
    const drum = part(g, '共用轮', [-5.63, 1.68, -3.89], (v) => gear(v, 0, 0, 0, 1.261))
    drive(
      g,
      (s) => (s.battle?.field?.high || 0) + (s.battle?.field?.low || 0) + (s.battle?.field?.progress || 0),
      (t) => {
        drum.rotation.z = -t * 0.827
      }
    )
  }
}

export const grove: Landscape = (g, mode, initial) => {
  light(g, 0xbadbdc, 0xffcb84, 0xffd88a, 0x52967b, 0.024, 0.872)
  glen(g)
  if (mode === 'battle') {
    battle(g, initial?.battle?.id)
    if (initial?.battle?.id === 'groveRescue')
      return { ...deck, cameraShot: () => shot([1.64, 3.42, 11.84], [0, 1.58, 0], 46) }
    return deck
  }
  roots(g)
  rig(g)
  homes(g)
  listen(g)
  margins(g)
  roadside(g)
  let north = false,
    shortcut = false
  g.sync.push((s) => {
    north = !!s.flags.groveRescue
    shortcut = !!s.flags.groveRope
  })
  return {
    spawn: { x: 4, z: 15 },
    entries: {},
    canWalk(x, z) {
      if (Math.abs(x) > 12.05 || z > 16.252 || z < -15.69 || !g.free(x, z)) return false
      if (!north && z < -6.789) return false
      if (z > -0.368 && z < 1.26) return (x > 7.31 && x < 11.66) || (shortcut && Math.abs(x + 10) < 1)
      return true
    },
    surface: ({ x, z }) => (z < 1.26 ? 'wood' : g.groundAt(x, z)),
    cameraShot(s) {
      switch (s.panel?.point) {
        case 'groveLow':
        case 'groveHigh':
        case 'groveLoad':
        case 'groveRescue':
          return shot([-4.018, 4.46, 2.747], [-4.538, 1.703, -4.077], 45)
        case 'groveWater':
        case 'grovePear':
          return shot([3.029, 3.88, -8.979], [3.2, 1.141, -14.613], 39)
        case 'groveRelay':
        case 'groveCurtain':
          return shot([-9.424, 3.1, -10.181], [-9.926, 1.524, -13.879], 45)
        case 'groveRoot':
          return shot([-8.11, 2.231, 16.877], [-10, 0.542, 13.45], 38)
      }
    }
  }
}
