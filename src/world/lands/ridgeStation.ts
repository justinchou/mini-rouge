import * as T from 'three'
import { type Garden } from '../land'
import { Clay, TAU, type V } from '../clay'
import {
  brass,
  bronze,
  rimGold,
  iron,
  ink,
  oak,
  paper,
  bench,
  wheat,
  gear,
  envelope,
  motion,
  part
} from '../workshop'
import { sack } from './ridgeCart'

// 盘面上两份记录各四拍。我方、松枝、麦穗和羽毛由上至下排列。
export function board(g: Garden) {
  const b = g.land
  bench(g, -4, 0.98, 3.48, 0.99, 0.745)
  b.box(ink, [-4, 1.583, 0.82], [3.518, 1.64, 0.152])
  b.box(0x31424c, [-4, 1.598, 0.916], [3.34, 1.492, 0.039])
  for (const sign of [-1, 1]) {
    b.box(brass, [-4 + sign * 1.648, 1.603, 0.961], [0.066, 1.507, 0.052])
    b.box(brass, [-4, 1.603 + sign * 0.746, 0.961], [3.33, 0.06, 0.052])
    for (let j = 0; j < 3; j++)
      b.bud(rimGold, [-4 + sign * 1.645, 0.917 + j * 0.672, 1], [0.044, 0.044, 0.022])
  }
  const touched = part(
    g,
    'SignalLine',
    [-4, 1.403, 1.012],
    (b) => b.box(0x79edcd, [0, 0, 0], [3.22, 0.039, 0.047]),
    true
  )
  const records = [2, 3].map((gap, i) => {
    const base = -5.268 + 1.534 * i
    const plate = new Clay()
    for (let j = 0; j < 4; j++) {
      const y = 2.131 - j * 0.356
      const x = base - 0.169
      if (!j) b.ring(rimGold, [x, y, 0.997], 0.078, 0.019)
      if (j === 1)
        for (let k = 0; k < 3; k++)
          b.cylinder(0x90c16f, [x, y + (k - 1) * 0.065, 0.984], 0, 0.114 - k * 0.02, 0.151, 6)
      if (j === 2) wheat(b, [x, y, 0.985], 0.521)
      if (j === 3)
        for (let k = -2; k <= 2; k++)
          b.bud(paper, [x + k * 0.027, y + k * 0.044, 0.988], [0.062, 0.071, 0.027], [0, 0, -0.318])
      for (let k = 1; k <= 4; k++) {
        const u = base + 0.279 * k - 0.116
        b.box(0x926240, [u, y, 0.955], [0.239, 0.245, 0.063])
        b.box(0x172431, [u, y, 0.987], [0.186, 0.186, 0.018])
        if (j === 0 ? k !== gap : k === [0, 2, gap, 3][j]) {
          plate.box(j ? 0xffc259 : 0xffecd6, [u, y, 1.018], [0.177, 0.177, 0.039])
        }
      }
    }
    const record = plate.mesh(true)
    record.name = 'Record' + gap
    g.scene.add(record)
    return record
  })
  const hand = part(g, 'Handbell', [-5.82, 1.167, 1.238], (b) => {
    b.cylinder(0x7f4227, [0, 0, 0], 0.047, 0.031, 0.426)
    b.cylinder(brass, [0, -0.326, 0], 0.083, 0.216, 0.282)
    b.ring(rimGold, [0, -0.484, 0], 0.216, 0.021, [1.571, 0, 0])
    b.ball(iron, [0, -0.491, 0], [0.049, 0.083, 0.046])
  })
  let pulse = 0
  g.ticks.push((_, dt) => {
    pulse = Math.max(0, pulse - dt)
    hand.rotation.z = Math.sin(pulse * 24) * pulse + (touched.visible ? 0.341 : 0)
  })
  g.sync.push((s, before, action) => {
    records[0].visible = !!s.flags.ridgeTest2
    records[1].visible = !!s.flags.ridgeTest3
    touched.visible = !!s.flags.ridgeWire
    if (before?.panel?.point === 'ridgeBell' && action?.type === 'choose') pulse = 0.82
  })
}

function drum(g: Garden, x: number, z: number, trace: boolean) {
  bench(g, x, z, 2.14, 0.95)
  const spindle = part(g, trace ? 'RecordDrum' : 'EchoDrum', [x, 1.341, z], (b) => {
    b.cylinder(bronze, [0, 0, 0], 0.473, 0.473, 1.504, 24, [0, 0, 1.571])
    for (let j = -3; j <= 3; j++) {
      b.ring(brass, [j * 0.221, 0, 0], 0.484, 0.019, [0, 1.571, 0])
      for (let i = 0; i < 12; i++) {
        const r = (i * TAU) / 12
        if ((i + j) % 4)
          b.box(
            j === 3 ? 0xffc478 : ink,
            [j * 0.221, 0.469 * Math.cos(r), 0.469 * Math.sin(r)],
            [0.115, 0.081, 0.043],
            [r, 0, 0]
          )
      }
    }
    for (const d of [-1, 1]) b.cylinder(iron, [d * 0.739, 0, 0], 0.504, 0.504, 0.085, 16, [0, 0, 1.571])
  })
  const stop = part(g, 'Catch', [x + 0.89, 1.108, z], (b) => {
    b.bar(brass, [0, 0, 0], [0, 0.71, 0], 0.048)
    b.ball(0xb3482c, [0, 0.71, 0], [0.098, 0.108, 0.096])
  })
  const rubbing = part(g, 'Imprint', [x, 1.324, z + 0.486], (b) => {
    b.box(paper, [0, 0, 0], [1.24, 0.62, 0.018])
    for (let i = -4; i <= 4; i++)
      b.box(ink, [i * 0.12, 0.039, 0.019], [0.038, 0.303 + (i === 4 ? 0.134 : 0), 0.021], [0, 0, 0.213])
  })
  let active = !trace
  g.sync.push((s) => {
    active = !trace && !s.flags.ridgeDrum
    rubbing.visible = trace && !!s.flags.ridgeTrace
    stop.rotation.x = active ? -0.38 : 0.85
    if (!active) spindle.rotation.x = 0.55
  })
  g.ticks.push((_, dt) => {
    if (active) spindle.rotation.x += dt * 0.925
  })
}

export function station(g: Garden) {
  const b = g.land
  for (let i = 0; i < 15; i++) {
    const x = -6.4 + 0.414 * i
    b.box(i % 2 ? 0x7a503d : 0x85543d, [x, -0.039, 4.206], [0.401, 0.103, 7.11])
    b.cylinder(ink, [x, 0.021, 7.55], 0.031, 0.031, 0.024, 6)
  }
  for (const x of [-6.69, -0.382])
    for (const z of [1.21, 7.224]) {
      b.cylinder(oak, [x, 1.438, z], 0.121, 0.14, 2.88)
      b.cylinder(brass, [x, 2.16, z], 0.165, 0.166, 0.16)
      g.block(x, z, 0.26)
    }
  bench(g, -5, 4, 2.358, 1.19)
  for (let i = 0; i < 8; i++) envelope(b, [-5.655, 0.844 + 0.039 * i, 3.842], 0.931)
  b.box(0x216061, [-4.651, 0.891, 4], [1.083, 0.132, 0.847])
  b.box(paper, [-4.651, 0.967, 4], [1.032, 0.042, 0.783])
  for (let i = 0; i < 5; i++) b.box(ink, [-4.653, 0.994, 3.784 + i * 0.106], [0.74, 0.009, 0.023])
  const clip = part(g, 'Binder', [-4.627, 1.017, 3.68], (b) => {
    b.box(brass, [0, 0, 0], [0.414, 0.052, 0.183])
    b.ring(rimGold, [0, 0.02, -0.088], 0.126, 0.024, [1.57, 0, 0])
  })
  board(g)
  drum(g, -2, 7.5, false)
  drum(g, 9, -9, true)
  bench(g, 2, 7.5, 2.16, 0.84)
  b.box(oak, [2, 1.508, 7.312], [1.88, 1.408, 0.126])
  b.box(paper, [2, 1.508, 7.39], [1.71, 1.26, 0.041])
  b.box(0x638198, [2, 1.513, 7.419], [1.606, 1.176, 0.022])
  for (const d of [-1, 1]) {
    b.box(ink, [2 + 0.539 * d, 1.48, 7.452], [0.397, 0.156, 0.047])
    b.box(iron, [2 + 0.583 * d, 1.24, 7.446], [0.166, 0.517, 0.056])
    b.tri(0x9fb4c3, [2 + 0.55 * d, 1.56, 7.45], [2 + 0.336 * d, 2.04, 7.45], [2 - 0.016 * d, 1.56, 7.45])
  }
  const strip = part(g, 'PhotoStair', [2, 1.321, 7.49], (b) => {
    for (let j = 0; j < 6; j++)
      b.box(brass, [-0.155 + j * 0.148, -0.235 + j * 0.078, 0], [0.206, 0.057, 0.04])
  })
  g.block(-1, 4.5, 0.843)
  g.shade.put(-1, 4.5, 1.8, 1.3)
  for (let i = 0; i < 12; i++)
    b.rock(
      0x6a5960,
      [-1 + 0.625 * Math.cos((i * TAU) / 12), 0.191, 4.5 + 0.625 * Math.sin((i * TAU) / 12)],
      [0.244, 0.25, 0.27]
    )
  for (let i = -1; i <= 1; i++)
    g.lit.bud(i ? 0xff8333 : 0xffec7e, [-1 + i * 0.251, 0.46, 4.5], [0.234, 0.465, 0.254])
  b.cylinder(iron, [-1, 0.859, 4.5], 0.613, 0.491, 0.16)
  b.bar(ink, [-0.56, 0.862, 4.5], [0.171, 0.978, 4.5], 0.061)
  for (const d of [-1, 1])
    b.cylinder(d < 0 ? 0x753825 : 0xe4a75a, [-1 + d * 0.253, 0.938, 4.5], 0.246, 0.228, 0.05, 14)
  const fire = new T.PointLight(0xff7927, 4, 5.4)
  fire.position.set(-1, 0.779, 4.93)
  g.scene.add(fire)
  g.glow([-1, 0.649, 4.873], 3.8)
  g.ticks.push((t) => {
    fire.intensity = 4.18 + 0.753 * Math.sin(7 * t)
  })
  for (const d of [-1, 1]) b.box(oak, [-11 + d * 0.973, 0.851, 2.91], [0.15, 1.76, 0.173])
  b.box(oak, [-11, 1.656, 2.91], [2.418, 0.19, 0.722])
  for (let j = 0; j < 16; j++)
    b.bar(
      0xb3884b,
      [-11.39 + g.rand() * 0.66, 1.762, 2.69 + g.rand() * 0.42],
      [-10.66 + g.rand() * 0.25, 1.792, 2.932 + g.rand() * 0.236],
      0.018
    )
  g.block(-11, 2.91, 1.136, 0.515)
  const loft = part(g, 'LoftSign', [-11, 1.176, 3.26], (b) => {
    b.box(0x32464a, [0, 0, 0], [1.056, 0.732, 0.121])
    b.bud(0xfff4d5, [0, 0, 0.081], [0.227, 0.118, 0.073])
    b.ball(paper, [0.176, 0.111, 0.071], [0.094, 0.096, 0.089])
    for (let i = 0; i < 3; i++)
      b.bud(0xfff5df, [-0.181 + i * 0.094, 0.117, 0.071], [0.071, 0.191, 0.044], [0, 0, 0.534])
  })
  sack(b, [-9.353, 0.036, 6.266], 1.12)
  const hay = part(g, 'NestGrass', [-9.357, 0.895, 6.266], (b) => {
    for (let j = 0; j < 26; j++)
      b.bud(0xe7b754, [0, 0.09, 0], [0.039, 0.573, 0.067], [g.rand() * 0.721, 0, (g.rand() - 0.5) * 2.36])
  })
  g.sync.push((s) => {
    hay.position.set(...((s.flags.ridgeBirds ? [-11, 1.789, 2.84] : [-9.357, 0.895, 6.266]) as V))
    loft.visible = !!s.flags.ridgeLoft
    clip.visible = !!s.flags.ridgeDesk
    strip.position.x = s.flags.ridgePhoto ? 2 : 1.55
  })
}

export function tools(g: Garden) {
  const b = g.land
  bench(g, 9, 7, 2.56, 0.984)
  b.box(iron, [9, 0.965, 7], [1.04, 0.32, 0.58])
  for (const d of [-1, 1]) {
    b.box(iron, [9 + d * 0.346, 1.272, 7], [0.193, 0.482, 0.586])
    b.box(brass, [9 + d * 0.346, 1.538, 7], [0.241, 0.155, 0.643])
  }
  b.bar(bronze, [8.51, 1.187, 7], [10.134, 1.187, 7], 0.058)
  b.cylinder(ink, [10.031, 1.187, 7], 0.038, 0.038, 0.671)
  const cog = part(g, 'SpareGear', [8.121, 1.275, 7], (b) => gear(b, 0, 0, 0, 0.41, 12))
  const winch = part(g, 'GuideSpool', [5, 1.068, 4.5], (b) => gear(b, 0, 0, 0, 0.619))
  bench(g, 5, 4.5, 2.338, 1.22, 0.622)
  for (let k = 0; k < 9; k++) b.ring(0xd8a872, [5, 1.079, 4.4 - k * 0.056], 0.458, 0.059)
  for (const d of [-1, 1]) b.bar(ink, [5 + d * 0.787, 0.692, 4.61], [5, 1.083, 4.61], 0.094)
  const ladder = part(g, 'FoldLadder', [10.5, 0.127, 4], (b) => {
    for (const d of [-1, 1]) b.bar(oak, [0.452 * d, 0, 0], [0.452 * d, 2.635, 0], 0.075)
    for (let j = 0; j < 8; j++) b.bar(0xc8804d, [-0.447, j * 0.337, 0], [0.447, j * 0.337, 0], 0.048)
  })
  const fold = motion(g, 0.7, (v) => (ladder.rotation.x = -0.134 - 1.391 * v))
  bench(g, 6, 1, 2.45, 0.918, 0.32)
  const planks = part(g, 'NewPlanks', [6, 0.328, 1], (b) => {
    for (let j = 0; j < 3; j++)
      b.box(0xca8550, [0, 0.064 + j * 0.128, 0], [2.31, 0.106, 0.421], [0, j * 0.056, 0])
  })
  g.sync.push((s, before) => {
    fold(Number(!!s.flags.ridgeRack), !!before)
    if (s.flags.ridgeRatchet) cog.position.set(5, 1.138, 4.856)
    else cog.position.set(8.121, 1.275, 7)
    winch.rotation.z = s.flags.ridgeAnchor ? 2.26 : s.flags.ridgeArrow ? 0.64 : 0
    planks.visible = !s.flags.ridgeRivets
  })
}

export function mail(g: Garden) {
  const b = g.land
  bench(g, 5, -6.5, 2.08, 1.16)
  b.box(iron, [5, 1.338, -6.866], [1.27, 1.034, 0.224])
  const press = part(g, 'Postmark', [5, 1.336, -6.361], (b) => {
    b.box(bronze, [0, 0, 0], [1.52, 0.173, 0.83])
    b.cylinder(brass, [0, 0.283, 0], 0.162, 0.128, 0.465)
    b.cylinder(ink, [0, 0.55, 0], 0.059, 0.054, 1.425, 8, [0, 0, 1.571])
    b.cylinder(iron, [0, -0.156, 0], 0.27, 0.266, 0.135, 16)
  })
  const lift = motion(g, 0.47, (n) => {
    press.position.y = 1.376 - n * 0.311
  })
  const stamped = part(g, 'Verified', [5, 0.839, -6.221], (b) => envelope(b, [0, 0, 0], 1.341))
  bench(g, 3.5, -10, 2.114, 0.86)
  sack(b, [3.917, 0.826, -10], 1.227)
  const outgoing = part(g, 'SentLetter', [2.98, 0.839, -10], (b) => envelope(b, [0, 0, 0]))
  bench(g, -1.5, -10, 2.399, 1.157)
  b.box(paper, [-1.5, 0.855, -10], [1.949, 0.059, 1.026])
  const routes = [
    [-11, -11.5],
    [11, -13.5],
    [-4.5, -15],
    [3.5, -15]
  ]
  const markers = routes.map(([x, z], i) => {
    b.cylinder(ink, [x, 1.06, z], 0.081, 0.143, 2.13)
    b.box([0x286382, 0x34614b, 0x885363, 0x434156][i], [x, 1.784, z], [1.49, 0.684, 0.128])
    if (i === 0) {
      b.tri(paper, [x - 0.461, 1.78, z + 0.09], [x, 2.032, z + 0.09], [x, 1.78, z + 0.09])
      b.bud(rimGold, [x, 1.642, z + 0.088], [0.577, 0.102, 0.057])
    } else if (i === 1) {
      for (const d of [-1, 0, 1])
        b.cylinder(0xa1d999, [x + d * 0.341, 1.831, z + 0.116], 0, 0.223, d ? 0.427 : 0.627, 5)
    } else if (i === 2) {
      for (const d of [-1, 1]) b.beam(paper, [x + d * 0.452, 1.553, z + 0.111], [x, 2.064, z + 0.111], 0.057)
    } else b.ring(brass, [x, 1.78, z + 0.102], 0.227, 0.046)
    const k = -2.221 + i * 0.472
    b.bar(ink, [-1.5, 0.891, -9.59], [k, 0.891, -10.368], 0.015)
    return g.glow([x, 1.8, z + 0.23], 3, 0.86, 0xffc454)
  })
  const pin = part(g, 'RoutePin', [-1.5, 0.977, -10.363], (b) =>
    b.bud(0xf04327, [0, 0, 0], [0.093, 0.138, 0.093])
  )
  g.sync.push((s, before) => {
    stamped.visible = !!s.flags.ridgeStamp
    lift(s.flags.ridgePress ? -1 : s.flags.ridgeStamp ? 1 : 0, !!before)
    outgoing.visible = !s.flags.ridgeOpen
    const route = s.puzzle.ridgeRoute || 0
    markers.forEach((lamp, i) => (lamp.visible = i + 1 === route))
    pin.visible = !!route
    pin.position.x = -2.221 + (route - 1) * 0.472
  })
}
