import { Clay, TAU } from './clay'
import { Garden, ground, boulder, path, rim, river, patch } from './land'
import { cottage, lamp, chest, fence } from './village'

function crate(g: Garden, x: number, z: number, s: number) {
  const b = g.land
  b.at([x, 0, z], 0, s, () => {
    b.box(0x975933, [0, 0.56, 0], [1.19, 1.12, 1.09])
    for (const d of [-1, 1]) {
      b.box(0xc69152, [d * 0.564, 0.56, 0], [0.134, 1.16, 1.19])
      b.box(0xc69152, [0, 0.56 + d * 0.504, 0], [1.24, 0.137, 1.23])
      b.box(0x764624, [d * 0.325, 0.56, 0], [0.036, 0.94, 1.106])
      b.beam(0xd89448, [-0.535, 0.12, d * 0.583], [0.535, 0.98, d * 0.583], 0.14, 0.089)
    }
    b.box(0xe3b261, [0, 1.12, 0], [1.09, 0.097, 0.142], [0, 0.768, 0])
  })
  g.block(x, z, 0.77 * s)
  g.shade.put(x, z, s * 1.2, s * 1.25)
}

function wheel(g: Garden, x: number, z: number) {
  const b = g.land,
    w = new Clay()
  const wood = 0x874f30,
    bands = 0x503733
  b.bar(bands, [x, 1.97, z - 2], [x, 1.97, z + 1.12], 0.172)
  for (const d of [-1, 1]) {
    b.beam(wood, [x + d * 1.16, -0.29, z + 1.06], [x, 1.96, z + 1.06], 0.205)
    w.ring(wood, [0, 0, d * 0.684], 1.96, 0.162, undefined, 24)
    w.ring(bands, [0, 0, d * 0.779], 2.01, 0.063, undefined, 24)
    w.cylinder(wood, [0, 0, d * 0.679], 0.48, 0.48, 0.275, 12, [1.57, 0, 0])
    for (let i = 0; i < 12; i++) {
      const a = (TAU * i) / 12,
        u = Math.cos(a),
        v = Math.sin(a)
      if (d > 0) w.box(0xa96838, [u * 2, v * 2, 0], [0.496, 0.133, 1.52], [0, 0, a])
      w.beam(
        i === 3 ? 0xfff6cf : wood,
        [0.25 * u, 0.25 * v, d * 0.663],
        [1.96 * u, 1.96 * v, d * 0.663],
        0.157,
        0.174
      )
      w.ball(0xf6b65a, [u * 1.878, v * 1.878, d * 0.832], [0.055, 0.055, 0.037])
    }
  }
  b.cylinder(0xd89949, [x, 1.96, z + 1.18], 0.256, 0.256, 0.285, 8, [1.57, 0, 0])
  const mesh = w.mesh()
  mesh.position.set(x, 1.96, z)
  g.scene.add(mesh)
  const staff = new Clay()
  staff.bar(0xd19a54, [0, 0.447, 0.925], [0, 1.71, 0.925], 0.034, 0.056)
  staff.rock(0x92f0ff, [0, 1.87, 0.925], [0.17, 0.251, 0.17])
  const wand = staff.mesh(true)
  mesh.add(wand)
  let speed = 0.87
  g.states.wheel = (s) => {
    wand.visible = s !== 'done'
  }
  let last = 0
  g.ticks.push((t) => {
    mesh.rotation.z = wand.visible ? mesh.rotation.z - Math.min(0.05, t - last) * speed : 0
    last = t
  })
  g.block(x, z, 2.39, 1.42)
  for (let i = 0; i < 12; i++) boulder(g, x + g.rand() * 5.6 - 2.8, z + 1.59, 0.21 + g.rand() * 0.33, -0.24)
  return (slow: boolean) => {
    speed = slow ? 0.22 : 0.87
  }
}

function sluice(g: Garden, x: number, z: number) {
  const b = g.land
  for (const d of [-1, 1]) {
    b.box(0x744335, [x + d * 1.28, 1, z], [0.279, 3.35, 0.41])
    b.box(0x9d8672, [x + d * 1.28, 0.07, z], [0.62, 0.75, 0.62])
    b.box(0xbb8351, [x + d * 1.28, 2.46, z], [0.597, 0.156, 0.573])
    lamp(g, x + d * 1.75, z, 2.14, d)
  }
  b.box(0x8b5631, [x, 2.37, z], [3.02, 0.19, 0.366])
  const slats = new Clay()
  for (let i = 0; i < 6; i++)
    slats.box(i % 2 === 0 ? 0xaf7342 : 0xa86438, [0, 0.3 * i - 0.073, 0], [2.349, 0.283, 0.221])
  for (const d of [-1, 1]) slats.box(0x674f3b, [d * 0.71, 0.721, 0.137], [0.121, 1.93, 0.15])
  const gate = slats.mesh()
  gate.position.set(x, 0, z)
  g.scene.add(gate)
  b.ring(0xc87937, [x, 1.36, z + 0.48], 0.456, 0.067)
  for (let i = 0; i < 4; i++) b.box(0xb67032, [x, 1.36, z + 0.48], [0.067, 1.17, 0.069], [0, 0, i * 0.785])
  b.cylinder(0xf2b95f, [x, 1.36, z + 0.48], 0.14, 0.14, 0.19, 8, [1.57, 0, 0])
  g.block(x, z, 1.68, 0.63)
  return gate
}

export function mill(g: Garden) {
  ground(
    g,
    [
      path(1.53, [0, 14], [1, 5], [-1, 1], [-0.84, -5.8]),
      path(1.48, [-9, 3], [0, 1], [6, -3]),
      path(1.16, [-8, 8], [2, 7], [8, 5])
    ],
    'grass',
    [-21, 22, -5.8, 21]
  )
  ground(
    g,
    [path(1.05, [-5.08, -12.7], [-0.84, -11.96], [5.5, -12.71]), path(0.9, [-0.84, -12], [-0.84, -10.62])],
    'dusk',
    [-21, 22, -22, -10.6]
  )
  river(g, 0, -8.2, 42, 4.94)
  cottage(g, -5.47, -16.85, 0.12, 1.14, 0)
  cottage(g, 6.07, -16.55, -0.17, 1.02, 2)
  lamp(g, -2.87, -13.32, 2.36, 1)
  lamp(g, 3.4, -13.31, 2.36, -1)
  for (let i = 0; i < 49; i++) {
    const x = -16 + i * 0.666
    if (Math.abs(x + 0.84) < 1.54) continue
    const crack = Math.abs(x - 5) > 1.58 && Math.abs(x + 4) > 2.32
    if (crack) {
      boulder(g, x, -5.98 + g.rand() * 0.18, 0.46 + g.rand() * 0.47, -0.28)
      patch(g, x, -5.43, 0.41)
    }
    boulder(g, x, -10.5, 0.8 + g.rand() * 0.5, -0.29)
  }
  const slowWheel = wheel(g, -4.66, -7.38)
  const gate = sluice(g, 5.09, -5.78)
  g.states.sluice = (s) => {
    slowWheel(s === 'done')
    gate.position.y = s === 'done' ? 0.79 : 0
  }
  for (const d of [-1, 1]) {
    g.land.box(0xab774a, [-0.84 + d * 1.15, -0.09, -8.25], [0.146, 0.27, 5.62])
    fence(g, -0.84 + d * 1.15, -5.75, -0.84 + d * 1.15, -10.72, 4)
  }
  for (let i = 0; i < 16; i++) g.land.box(0xa87442, [-0.84, -0.078, -5.55 - i * 0.35], [2.42, 0.18, 0.341])
  lamp(g, -3.28, -4.84, 2.63, 1)
  lamp(g, 4.63, 4.7, 2.53, -1)
  lamp(g, -6.62, 6.84)
  lamp(g, 1.65, 10.03, 2.4, -1)
  chest(g, 'mChest', -9.57, -3.76)
  crate(g, -8.13, 6.35, 1.15)
  crate(g, -9.32, 6.58, 0.756)
  crate(g, 6.82, 4.43, 0.891)
  crate(g, 8.03, 4.67, 0.95)
  const bags = new Clay()
  for (const [x, z] of [
    [7.71, 5.76],
    [6.96, 6.17],
    [8.72, 5.61]
  ]) {
    bags.ball(0xe5c998, [x, 0.475, z], [0.418, 0.504, 0.441])
    bags.cylinder(0x8c5737, [x, 0.884, z], 0.173, 0.172, 0.093)
    bags.cylinder(0xd7b68c, [x, 0.967, z], 0.266, 0.122, 0.178)
    bags.ball(0xffe9be, [x, 1.035, z], [0.206, 0.053, 0.196])
  }
  const flour = bags.mesh()
  g.scene.add(flour)
  g.states.flour = (s) => {
    flour.visible = s !== 'done'
  }
  for (const [x, z] of [
    [-6.12, -1.16],
    [-5.95, 8.27],
    [7.8, -2.44],
    [5.04, 7.92],
    [1.84, -0.5]
  ]) {
    boulder(g, x, z, 0.88)
    patch(g, x + 0.37, z + 0.42, 0.75)
    g.block(x, z, 1.02)
  }
  for (let i = 0; i < 220; i++) {
    const x = (g.rand() > 0.5 ? 1 : -1) * (10.98 + g.rand() * 4.16),
      z = g.rand() * 16 - 4.32
    const h = 0.63 + g.rand() * 0.77
    g.land.bar(0xb48746, [x, 0, z], [x + 0.12, h, z], 0.022)
    g.land.bud(0xffbf52, [x + 0.123, h, z], [0.09, 0.22, 0.087], [0, 0, -0.29])
  }
  rim(g, 14, 18, -2)
  return (x: number, z: number) => {
    if (!g.free(x, z)) return false
    if (z > -5.45) return Math.abs(x) < 10.64 && z < 11.93
    if (z > -11.09) return Math.abs(x + 0.84) < 0.79
    return Math.abs(x) < 8 && z > -13.19
  }
}
