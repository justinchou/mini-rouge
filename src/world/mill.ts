import { Clay, TAU } from './clay'
import { Garden, ground, boulder, path, rim, river, patch, waterline } from './land'
import { blades, fullSpeed, wheels, wheelSpeed } from '../waterwheel'
import { cottage, lamp, chest, fence } from './village'
import { motion, spray, part, brass, rimGold, ink, iron } from './workshop'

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

export function wheel(g: Garden, x: number, z: number, distant = false) {
  const b = g.land,
    w = new Clay()
  const wood = 0x874f30,
    bands = 0x503733
  const hub = waterline + 1.77
  b.bar(bands, [x, hub, z - 1.28], [x, hub, z + 1.28], 0.172)
  for (const d of [-1, 1]) {
    const support = z + d * 1.23
    // 斜撑位于相邻辐条的夹角中间，八个停位都能看清白色指针。
    for (const side of [-1, 1]) {
      const foot = x + side * 0.71
      b.box(0x63788b, [foot, -0.22, support], [0.54, 0.69, 0.46])
      b.box(0xc4b59a, [foot, 0.12, support], [0.58, 0.12, 0.51])
      b.beam(iron, [foot, 0.11, support], [x, hub, support], 0.255)
      const front = support + d * 0.144
      b.beam(0xd69451, [foot, 0.15, front], [x, hub, front], 0.152, 0.044)
      for (const t of [0.16, 0.7])
        b.bud(
          rimGold,
          [foot + (x - foot) * t, 0.15 + (hub - 0.15) * t, front + d * 0.035],
          [0.063, 0.063, 0.045]
        )
    }
    b.cylinder(iron, [x, hub, support], 0.336, 0.336, 0.36, 12, [1.57, 0, 0])
    b.ring(brass, [x, hub, support + d * 0.18], 0.277, 0.051)
    b.cylinder(rimGold, [x, hub, support + d * 0.222], 0.141, 0.141, 0.116, 6, [1.57, 0, 0])
    w.ring(wood, [0, 0, d * 0.684], 1.96, 0.162, undefined, 24)
    w.ring(bands, [0, 0, d * 0.779], 2.01, 0.063, undefined, 24)
    w.cylinder(wood, [0, 0, d * 0.679], 0.48, 0.48, 0.275, 12, [1.57, 0, 0])
    for (let i = 0; i < blades; i++) {
      const a = (TAU * i) / blades,
        u = Math.cos(a),
        v = Math.sin(a)
      if (d > 0) {
        w.box(0xa96838, [u * 2, v * 2, 0], [0.496, 0.133, 1.52], [0, 0, a])
        w.box(0x425453, [u * 2.19, v * 2.19, 0], [0.044, 0.147, 1.518], [0, 0, a])
      }
      w.beam(
        i === blades / 4 ? 0xfff6cf : wood,
        [0.25 * u, 0.25 * v, d * 0.663],
        [1.96 * u, 1.96 * v, d * 0.663],
        0.157,
        0.174
      )
      w.bud(0xf6b65a, [u * 1.878, v * 1.878, d * 0.832], [0.055, 0.055, 0.037])
    }
  }
  const mesh = w.mesh()
  mesh.name = 'Waterwheel'
  mesh.position.set(x, hub, z)
  g.scene.add(mesh)
  g.block(x, z, 2.39, 1.42)
  const mist = spray(g, x, z)
  const wake = part(g, 'Wake', [x, waterline + 0.032, z], (b) => {
    for (let i = 0; i < 42; i++) {
      const u = i % 3 ? -1 : 1
      b.bud(
        i % 4 ? 0x58c9d7 : 0xc2fcff,
        [u * (0.83 + g.rand() * (u < 0 ? 2.19 : 1.24)), 0.012 * g.rand(), (g.rand() - 0.5) * 2.28],
        [0.19 + g.rand() * 0.42, 0.036, 0.048 + g.rand() * 0.11]
      )
    }
  })
  let speed = fullSpeed,
    rpm = speed,
    angle = 0
  g.sync.push((s, before) => {
    speed = wheelSpeed(s)
    angle = (-(s.puzzle.wheel ?? 4) * TAU) / blades
    if (!before) {
      rpm = speed
      if (!speed) mesh.rotation.z = angle
    }
  })
  g.ticks.push((_, dt) => {
    rpm += (speed - rpm) * (1 - Math.exp(-4 * dt))
    const diff = angle - mesh.rotation.z
    mesh.rotation.z += speed
      ? -dt * rpm
      : Math.atan2(Math.sin(diff), Math.cos(diff)) * (1 - Math.exp(-7 * dt))
    const phase = (-mesh.rotation.z * blades) / TAU
    mist(phase, rpm / fullSpeed)
    wake.visible = rpm > 0.01
    wake.scale.z = (0.92 + 0.09 * Math.cos(phase * TAU)) * Math.sqrt(rpm / fullSpeed)
    wake.position.x = x - 0.12 * Math.sin(phase * TAU)
  })
  if (distant) return
  const wand = part(g, 'Staff', [0, 0, 0], (b) => {
    b.bar(0xd19a54, [0, 0.447, 0.925], [0, 1.36, 0.925], 0.034, 0.048)
    b.ring(rimGold, [0, 1.54, 0.916], 0.216, 0.034)
  })
  const gem = part(
    g,
    'Thunder',
    [0, 0, 0],
    (b) => b.rock(0x83dfff, [0, 1.54, 0.925], [0.153, 0.21, 0.143]),
    true
  )
  mesh.add(wand, gem)
  const shield = part(g, 'Brace', [5.944, 0.312, -5.327], (b) => {
    b.cylinder(0x33547a, [0, 0, 0], 0.629, 0.657, 0.128, 14, [1.571, 0, 0])
    b.ring(brass, [0, 0, 0.05], 0.599, 0.049)
    b.bud(rimGold, [0, 0, 0.103], [0.172, 0.182, 0.095])
  })
  shield.rotation.y = -0.41
  g.sync.push((s) => {
    const f = s.flags
    const removed = !!(f.wheel || s.puzzle.wheel === 0)
    gem.visible = !removed
    shield.visible = s.party[0]?.id === 'mage' && !removed
    wand.visible = !shield.visible && !removed
  })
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
  gate.name = 'Sluice'
  gate.position.set(x, 0, z)
  g.scene.add(gate)
  const handle = part(g, 'SluiceHandle', [x, 1.36, z + 0.48], (b) => {
    b.ring(0xc87937, [0, 0, 0], 0.456, 0.067)
    for (let i = 0; i < 4; i++) b.box(0xb67032, [0, 0, 0], [0.067, 1.17, 0.069], [0, 0, i * 0.785])
    b.bar(ink, [0, 0.461, 0], [0, 0.461, 0.284], 0.058)
    b.bud(rimGold, [0, 0.461, 0.29], [0.075, 0.075, 0.075])
  })
  b.box(iron, [x - 1.118, 1.221, z + 0.334], [0.429, 2.414, 0.136])
  for (let i = 0; i <= 6; i++)
    b.box(
      i === 4 ? brass : 0xbbcfd7,
      [x - 1.118, 0.21 + i * 0.327, z + 0.424],
      [i === 4 ? 0.527 : 0.262, 0.045, 0.043]
    )
  const float = part(
    g,
    'WaterGauge',
    [x - 1.118, 0.193, z + 0.481],
    (b) => b.box(0x66fbff, [0, 0, 0], [0.354, 0.086, 0.061]),
    true
  )
  const move = motion(g, 0.554, (v) => {
    handle.rotation.z = v * 1.393
    gate.position.y = v * 0.197
    float.position.y = 0.21 + v * 0.327
  })
  g.sync.push((s, before) => move(s.puzzle.sluice ?? (s.flags.sluice ? 4 : 0), !!before))
  b.cylinder(0xf2b95f, [x, 1.36, z + 0.48], 0.14, 0.14, 0.19, 8, [1.57, 0, 0])
  g.block(x, z, 1.68, 0.63)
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
  cottage(g, -5.47, -16.85, 0.12, 1.14, 0, false, 'machineDoor')
  cottage(g, 6.07, -16.55, -0.17, 1.02, 2, false, 'grainDoor')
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
  wheel(g, wheels.mill.x, wheels.mill.z)
  sluice(g, 5.09, -5.78)
  for (const d of [-1, 1]) {
    g.land.box(0xab774a, [-0.84 + d * 1.15, -0.09, -8.25], [0.146, 0.27, 5.62])
    fence(g, -0.84 + d * 1.15, -5.75, -0.84 + d * 1.15, -10.72, 4)
  }
  for (let i = 0; i < 16; i++) g.land.box(0xa87442, [-0.84, -0.078, -5.55 - i * 0.35], [2.42, 0.18, 0.341])
  lamp(g, -2.27, -5.25, 2.53, 1)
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
  rim(g, 14, 18, -2, (_, z) => Math.abs(z + 8.2) < 3.9)
  return (x: number, z: number) => {
    if (!g.free(x, z)) return false
    if (z > -5.45) return Math.abs(x) < 10.64 && z < 11.93
    if (z > -11.09) return Math.abs(x + 0.84) < 0.79
    return Math.abs(x) < 8 && z > -13.19
  }
}
