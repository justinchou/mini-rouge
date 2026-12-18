import { Clay, TAU } from './clay'
import { Garden, ground, path, patch, boulder, pine, rim, river } from './land'
import { cottage, chest, lamp, gate, fence, towerSpire } from './village'

export function sign(g: Garden, x: number, z: number) {
  const b = g.land
  lamp(g, x, z, 2.57, 1)
  for (const d of [-1, 1]) {
    const y = d === 1 ? 1.34 : 1.76
    b.box(0xbd7741, [x + 0.57 * d, y, z + 0.114], [1.39, 0.36, 0.111], [0, 0, d * 0.062])
    b.tri(
      0xe0a765,
      [x + 1.2 * d, y + 0.25, z + 0.182],
      [x + 1.2 * d, y - 0.11, z + 0.182],
      [x + 1.46 * d, y + 0.09, z + 0.182]
    )
    for (let i = -1; i < 2; i++)
      b.box(0x825032, [x + (0.615 + i * 0.213) * d, y + 0.028, z + 0.174], [0.125, 0.061, 0.021])
    patch(g, x + 0.28 * d, z + 0.25, 0.47)
  }
  g.block(x, z, 0.48)
}

function drawbridge(g: Garden) {
  const bridge = new Clay()
  const post = 0x764432,
    twine = 0xb18b54
  for (let i = 0; i < 12; i++) {
    const color = g.pick([0xbc7f48, 0xb08252, 0x936343])
    bridge.box(color, [0, -0.067, -0.219 - i * 0.438], [3.03, 0.14, 0.415], [0, 0.01 * (g.rand() - 0.5), 0])
    for (const d of [-1, 1]) {
      bridge.box(0x48332e, [d * 1.24, 0.009, -0.207 - i * 0.438], [0.085, 0.016, 0.081])
    }
  }
  for (const d of [-1, 1]) {
    const a = d * 1.52
    bridge.box(post, [a, -0.218, -2.63], [0.236, 0.22, 5.26])
    for (let i = 0; i < 5; i++) {
      const z = -1.318 * i
      bridge.bar(post, [a, -0.45, z], [a, 1.092, z], 0.125, 0.125, 8)
      bridge.bar(twine, [a, 0.762, z], [a, 0.91, z], 0.143, 0.143)
      if (i === 4) continue
      bridge.bar(twine, [a, 0.836, z], [a, 0.686, z - 0.65], 0.035)
      bridge.bar(twine, [a, 0.686, z - 0.65], [a, 0.836, z - 1.318], 0.035)
    }
  }
  const planks = bridge.mesh()
  planks.position.set(0, 0, 0.1)
  planks.rotation.x = 1.25
  g.scene.add(planks)
  let down = false
  g.states.bridge = (state) => {
    down = state === 'done'
  }
  let last: number | undefined
  g.ticks.push((t) => {
    planks.rotation.x =
      down && last !== undefined ? Math.max(0, planks.rotation.x - 2.25 * (t - last)) : down ? 0 : 1.25
    last = t
  })
  return () => down
}

function churchExterior(g: Garden, x: number, z: number) {
  const b = g.land
  b.at([x, 0, z], 0, 1, () => {
    const slate = 0x456390,
      wall = 0xb8aa91
    b.box(wall, [0, 1.77, 0], [4.34, 3.54, 5.21])
    b.tri(wall, [-2.17, 3.53, 2.604], [2.17, 3.53, 2.604], [0, 5.74, 2.604])
    b.box(wall, [0, 2.87, 2.75], [2.12, 5.74, 1.64])
    b.cylinder(slate, [0, 7.37, 2.75], 0.065, 1.925, 3.87, 4, [0, 0.785, 0])
    b.cylinder(0xd38b42, [0, 9.32, 2.75], 0.064, 0.079, 1.18)
    b.box(0xfcbb66, [0, 9.57, 2.75], [0.74, 0.101, 0.094])
    b.box(0x64473a, [0, 1.01, 3.606], [1.254, 1.99, 0.2])
    b.cylinder(0x64473a, [0, 2, 3.606], 0.627, 0.627, 0.2, 18, [1.571, 0, 0])
    b.ring(0x97805f, [0, 4.16, 3.62], 0.659, 0.084)
    g.lit.cylinder(0xffc466, [x, 4.16, z + 3.62], 0.641, 0.641, 0.05, 24, [1.571, 0, 0])
    for (let i = 0; i < 6; i++) b.box(0x79594b, [0, 4.16, 3.681], [0.044, 1.23, 0.043], [0, 0, i * 0.5236])
    for (const d of [-1, 1]) b.box(slate, [d * 1.23, 4.469, 0], [3.584, 0.29, 5.94], [0, 0, -d * 0.785])
  })
  g.glow([x, 4.16, z + 3.71], 4.78)
}

export function forest(g: Garden) {
  const paths = [
    path(1.64, [0, 18], [-1, 12], [-6, 8], [-2, 4], [0, 2], [0, -6.21]),
    path(1.38, [0, -6.36], [0, -10], [0, -18]),
    path(1.66, [-13, -12], [-9, -11], [-4, -9], [0, -7], [4, -9], [10, -11], [13, -12]),
    path(1.2, [-1, 12], [5, 9], [8, 3], [0, 2])
  ]
  ground(g, paths, 'dusk', [-24, 24, 0, 23])
  ground(g, paths, 'dusk', [-24, 24, -23, -5])
  river(g, 0, -2.5, 48, 5.4)
  for (const bank of [0, -5]) {
    for (let i = -31; i < 32; i++) {
      if (Math.abs(i) < 3) continue
      const x = i * 0.656,
        z = bank + (g.rand() - 0.5) * 0.44
      boulder(g, x, z, 0.43 + g.rand() * 0.44, -0.32)
      if (i % 2) patch(g, x, z + (bank ? -0.6 : 0.6), 0.67)
    }
  }
  const open = drawbridge(g)
  sign(g, 0, -9.43)
  gate(g, 0, -14.42)
  towerSpire(g, -0.045, 0, -19, 0.79)
  cottage(g, -10, -17, 0.27, 1, 0)
  churchExterior(g, 10, -17)
  lamp(g, -2.47, 0.97, 2.27)
  lamp(g, 2.43, -6.45, 2.34, -1)
  lamp(g, -3.82, 11.53, 2.17)
  lamp(g, -8.84, -11.57, 2.25)
  lamp(g, 8.51, -11.41, 2.31, -1)
  fence(g, -2.67, -5.32, -5.86, -5.35, 3)
  fence(g, 2.67, -5.32, 5.86, -5.35, 3)
  chest(g, 'fChest', 9.76, 2.45)
  for (const [x, z] of [
    [-7.91, 12.78],
    [-10.27, 7.45],
    [-9.45, 2.21],
    [-4.96, -12.5],
    [4.68, -12.81],
    [9.86, 13.54],
    [11.96, 9.64],
    [3.6, 7.74],
    [0.23, 6.91],
    [5.39, 5.71]
  ]) {
    g.block(x, z, 0.9, 0.67)
    boulder(g, x + 0.27, z, 0.784)
    patch(g, x - 0.51, z + 0.47, 0.596)
    if (Math.abs(x) > 6 || z < 0) pine(g, x, z, 4.48)
  }
  const b = g.land
  // The trap hangs beside the alley, leaving the rescue spot unobscured.
  pine(g, -9, 6, 6.1)
  g.block(-9, 6, 0.6)
  b.bar(0x65422b, [-9, 2.59, 6], [-6.41, 2.8, 5.92], 0.21, 0.112)
  const net = new Clay()
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6,
      u = Math.cos(a) * 0.644,
      v = Math.sin(a) * 0.524
    net.bar(0xbb9259, [u, 0.38, v], [u, 0.95, v], 0.023)
    net.bar(0xbb9259, [u, 0.95, v], [-0.293, 2.74, -0.191], 0.024)
    net.bar(0xbb9259, [u, 0.38, v], [0, 0.142, 0], 0.019)
  }
  net.ring(0xc5955d, [0, 0.38, 0], 0.605, 0.036, [1.57, 0, 0], 9)
  net.ring(0xc5955d, [0, 0.88, 0], 0.605, 0.034, [1.57, 0, 0], 9)
  const trap = net.mesh()
  trap.position.set(-6.67, 0, 6.21)
  g.scene.add(trap)
  g.states.net = (s) => {
    trap.visible = s !== 'done'
  }
  for (let j = 0; j < 5; j++) {
    const x = -4.85 + 0.54 * j,
      z = 4.3 - 0.42 * j + (j % 2 === 0 ? 0.22 : 0)
    b.bud(0x523d36, [x, 0.029, z], [0.16, 0.014, 0.114])
    for (let i = 0; i < 3; i++)
      b.bud(0x523d36, [x - 0.021 + i * 0.094, 0.028, z - 0.183 + i * 0.06], [0.046, 0.014, 0.057])
  }
  b.cylinder(0x74452c, [5.33, 0.46, 10.75], 0.426, 0.549, 0.92, 9)
  b.cylinder(0xc99455, [5.33, 0.918, 10.75], 0.369, 0.366, 0.048, 9)
  b.ring(0x965931, [5.33, 0.949, 10.75], 0.249, 0.019, [1.57, 0, 0])
  g.block(5.33, 10.75, 0.62)
  const fungus = new Clay()
  for (let i = 0; i < 5; i++) {
    const x = 7.56 + 0.71 * Math.cos(i),
      z = 6.4 + 0.46 * Math.sin(i),
      h = 0.28 + 0.08 * i
    fungus.cylinder(0xaad7dc, [x, h / 2, z], 0.044, 0.103, h)
    fungus.ball(0x51e0dd, [x, h, z], [0.4 * h, 0.27 * h, 0.41 * h])
  }
  const mushrooms = fungus.mesh(true)
  g.scene.add(mushrooms)
  const gleam = g.glow([7.43, 0.49, 6.42], 2.26, 0.76, 0x40ffdc)
  g.states.mushroom = (s) => {
    mushrooms.visible = gleam.visible = s !== 'done'
  }
  rim(g, 13, 17)
  return (x: number, z: number) =>
    Math.abs(x) <= 11.44 &&
    Math.abs(z) <= 15.61 &&
    (z >= 0.34 || z <= -5.34 || (open() && Math.abs(x) < 1.19)) &&
    g.free(x, z)
}
