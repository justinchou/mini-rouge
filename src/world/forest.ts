import { Clay, TAU } from './clay'
import { Garden, ground, path, patch, boulder, pine, rim, river } from './land'
import { cottage, chest, lamp, gate, fence, towerSpire } from './village'
import { wheel } from './mill'
import { fullSpeed, wheels, wheelSpeed } from '../waterwheel'
import { gear, brass, ink, oak, part, motion, cable, rimGold } from './workshop'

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
      bridge.box(0x634035, [d * 1.409, 0.005, -0.218 - i * 0.438], [0.214, 0.013, 0.399])
      bridge.box(0x48332e, [d * 1.24, 0.009, -0.207 - i * 0.438], [0.085, 0.016, 0.081])
      bridge.bud(brass, [d * 1.24, 0.026, -0.208 - i * 0.438], [0.031, 0.016, 0.029])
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
      cable(bridge, [a, 0.836, z], [a, 0.836, z - 1.318], 0.042, 0.148, 9)
    }
  }
  const planks = bridge.mesh()
  planks.name = 'Drawbridge'
  planks.position.set(0, 0, 0.1)
  planks.rotation.x = 1.25
  g.scene.add(planks)
  const hoist = part(g, 'Chain', [-1.51, 0.77, 0.604], (b) => gear(b, 0, 0, 0, 0.588))
  g.land.bar(ink, [-1.489, 0.013, 0.426], [-1.489, 1.99, 0.426], 0.126)
  const loop = part(g, 'Release', [-1.469, 1.815, 0.592], (b) => {
    b.ring(brass, [0, 0, 0], 0.228, 0.041)
    b.bar(ink, [0, -0.231, 0], [0, -0.656, 0], 0.036)
  })
  const dart = part(g, 'RedFletching', [-1.469, 1.815, 0.592], (b) => {
    b.bar(oak, [0, 0, -0.313], [0, 0, 0.726], 0.021)
    b.bar(rimGold, [0, 0, -0.149], [0, 0, -0.369], 0.083, 0)
    b.bud(0xee3232, [0.068, 0.048, 0.739], [0.091, 0.073, 0.276], [0, 0.461, 0])
  })
  const bird = part(g, 'Dove', [0, 1, -6], (b) => {
    b.ball(0xffeee0, [0, 0, 0], [0.135, 0.114, 0.253])
    b.ball(0xfff8d6, [0, 0.083, 0.19], [0.095, 0.088, 0.099])
    b.bud(0xd87732, [0, 0.07, 0.326], [0.042, 0.037, 0.087])
    for (const d of [-1, 1]) {
      b.ball(ink, [d * 0.062, 0.109, 0.251], [0.017, 0.019, 0.018])
      b.cylinder(oak, [d * 0.077, -0.129, 0], 0.042, 0.042, 0.231, 8, [1.571, 0, 0])
    }
  })
  bird.visible = false
  dart.visible = false
  const wings = [-1, 1].map((d) => {
    const wing = part(g, 'DoveWing', [d * 0.084, 0.063, 0], (b) => {
      for (let i = 0; i < 6; i++)
        b.bud(
          0xfff9de,
          [d * (0.201 - i * 0.011), 0, 0.123 - i * 0.051],
          [0.235, 0.041, 0.064],
          [0, d * i * 0.119, 0]
        )
    })
    bird.add(wing)
    return wing
  })
  let down = false,
    midScene = false,
    flight = 2.4
  const release = motion(g, 1.32, (t) => {
    const descent = Math.max(0, Math.min(1, (t - 0.139) * 1.38))
    const bounce = t > 0.864 && t < 1 ? 0.056 * Math.sin((t - 0.864) * 23) : 0
    planks.rotation.x = 1.25 * (1 - descent * descent) + bounce
    hoist.rotation.z = descent * 6.74
    loop.rotation.x = Math.min(1, t * 3.66) * -1.32
    dart.visible = t > 0 && t < 0.4
    dart.position.z = 0.44 + Math.max(0, 1 - 7 * t) * 3.84
  })
  const set = (want: boolean, animate: boolean) => {
    if (!down && want && animate) flight = 0
    if (!animate) flight = 2.4
    down = want
    release(Number(want), animate)
  }
  g.sync.push((s, before) => {
    midScene = s.panel?.point === 'bridge' && s.panel.step >= 1
    set(midScene || !!s.flags.bridge, !!before)
  })
  g.states.bridge = (state) => set(midScene || state === 'done', true)
  g.ticks.push((_, dt) => {
    flight += dt
    const f = flight - 1.01
    bird.visible = f > 0 && f < 1.38
    bird.position.set(f * 3 - 1, 1.24 + f * 4, -6 + f * 4.1)
    wings.forEach((wing, i) => (wing.rotation.z = (i ? 1 : -1) * Math.sin(f * 23)))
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
    for (let i = 0; i < 12; i++) {
      const angle = (i * TAU) / 12
      if (i < 6) b.box(0x79594b, [0, 4.16, 3.681], [0.044, 1.23, 0.043], [0, 0, angle])
      g.lit.bud(
        i % 2 ? 0x9556cd : 0xf48453,
        [x + 0.419 * Math.sin(angle + 0.2618), 4.16 + 0.419 * Math.cos(angle + 0.2618), z + 3.685],
        [0.083, 0.14, 0.026],
        [0, 0, -angle - 0.2618]
      )
    }
    b.ring(brass, [0, 4.16, 3.693], 0.237, 0.034)
    for (const d of [-1, 1]) b.box(slate, [d * 1.23, 4.469, 0], [3.584, 0.29, 5.94], [0, 0, -d * 0.785])
  })
  g.glow([x, 4.16, z + 3.71], 4.78)
}

function millApproach(g: Garden) {
  const { x, z } = wheels.forest
  const b = g.land
  // 东侧石砌引水口，西侧木桥通向磨坊门廊。
  river(g, -13.33, z, 21.48, 3.92)
  b.box(0x1c3042, [-2.69, 0.17, z], [0.16, 1.14, 2.32])
  b.box(0x928782, [-2.76, 0.75, z], [0.75, 0.21, 3.93])
  const inlet = part(g, 'Inlet', [-2.8, -0.19, z], (b) => {
    b.box(0x2f9db5, [-0.41, 0.146, 0], [1.1, 0.126, 2.24], [0, 0, 0.46])
    for (let j = -5; j <= 5; j++) {
      b.bud(j % 2 ? 0x83e5ed : 0x46bdd6, [-0.43, 0.203, j * 0.2], [0.53, 0.051, 0.081], [0, 0, 0.46])
      b.bud(0xa9f6ff, [-0.96 - 0.1 * Math.cos(j), 0.023, j * 0.203], [0.29, 0.057, 0.103])
    }
  })
  let flow = 1
  g.sync.push((s) => {
    flow = wheelSpeed(s) / fullSpeed
  })
  g.ticks.push((t) => {
    inlet.visible = flow > 0
    inlet.scale.y = flow * (1 + 0.08 * Math.sin(t * 7))
  })
  for (const d of [-1, 1]) {
    b.box(0x586372, [-2.77, 0.17, z + d * 1.52], [0.63, 1.16, 0.81])
    for (let i = 0; i < 19; i++)
      b.box(i % 3 ? 0x78838a : 0x627480, [-3.43 - i * 0.85, -0.19, z + d * 1.88], [0.83, 0.41, 0.29])
    fence(g, -10.3 + d * 1.07, -12.52, -10.3 + d * 1.07, -16.19, 3)
  }
  for (let i = 0; i < 12; i++)
    b.box(i % 2 ? 0xbc814d : 0x9b693e, [-10.3, -0.065, z - 1.98 + i * 0.36], [2.22, 0.2, 0.35])
  cottage(g, -10.3, -19.48, 0, 1, 0)
  wheel(g, x, z, true)
}

export function forest(g: Garden) {
  const paths = [
    path(1.64, [0, 18], [-1, 12], [-6, 8], [-2, 4], [0, 2], [0, -6.21]),
    path(1.38, [0, -6.36], [0, -10], [0, -18]),
    path(1.66, [-13, -12], [-9, -11], [-4, -9], [0, -7], [4, -9], [10, -11], [13, -12]),
    path(1.2, [-1, 12], [5, 9], [8, 3], [0, 2])
  ]
  ground(g, paths, 'dusk', [-24, 24, 0, 23])
  ground(g, paths, 'dusk', [-24, 24, -12.5, -5])
  ground(g, paths, 'dusk', [-2.66, 24, -23, -12.5])
  ground(g, paths, 'dusk', [-24, -2.66, -23, -16.26])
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
  millApproach(g)
  churchExterior(g, 10, -17)
  const flood = part(g, 'Flood', [8.16, 0, -10.128], (b) => {
    for (let i = 0; i < 63; i++) {
      const t = i / 63
      b.bud(
        i % 4 ? 0x35768b : 0x3c839a,
        [t * 5.774 - 2.78, 0.016, 0.931 - t * 2.314 + g.rand() - 0.5],
        [0.72, 0.031, 0.489 + g.rand() * 0.815]
      )
    }
    for (let i = 0; i < 31; i++)
      b.bud(
        i % 5 ? 0x67b5c5 : 0xe4fcff,
        [g.rand() * 3.5 - 1.4, 0.049, g.rand() * 1.814 - 1.296],
        [0.307, 0.01, 0.051]
      )
  })
  flood.scale.z = 0.582
  g.sync.push(({ flags: f }) => {
    flood.visible = !(f.mage || f.metHealer || f.healer || f.churchVisited)
  })
  for (const d of [-1, 1])
    for (let i = 0; i < 25; i++) {
      const x = 4.43 + i * 0.24
      g.land.bud(
        0x705d46,
        [-x, 0.013, -8.861 - (x - 4.43) * 0.418 + d * 0.524],
        [0.176, 0.014, 0.063],
        [0, -0.394, 0]
      )
    }
  lamp(g, -2.47, 0.97, 2.27)
  lamp(g, 2.43, -6.45, 2.34, -1)
  lamp(g, -3.82, 11.53, 2.17)
  lamp(g, -11.83, -11.69, 2.25, 1)
  lamp(g, 8.51, -11.41, 2.31, -1)
  fence(g, -2.67, -5.32, -5.86, -5.35, 3)
  fence(g, 2.67, -5.32, 5.86, -5.35, 3)
  chest(g, 'fChest', 9.76, 2.45)
  for (const [x, z] of [
    [-7.91, 12.78],
    [-10.27, 7.45],
    [-9.45, 2.21],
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
  rim(g, 13, 17, 0, (x, z) => x < -2 && z < -12 && z > -21)
  return (x: number, z: number) =>
    Math.abs(x) <= 11.44 &&
    Math.abs(z) <= 15.61 &&
    (z > -12.18 || x > -2.11 || Math.abs(x + 10.3) < 0.75) &&
    (z >= 0.34 || z <= -5.34 || (open() && Math.abs(x) < 1.19)) &&
    g.free(x, z)
}
