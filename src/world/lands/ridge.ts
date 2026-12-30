import * as T from 'three'
import { type Garden, type Landscape, shot, type Shot } from '../land'
import { brass, bronze, rimGold, iron, ink, oak, paper, part, gear, motion } from '../workshop'
import { chest } from '../village'
import { cart, escort, flag, sack } from './ridgeCart'
import { chasm, lodge, snowpack, valley, settlement } from './ridgeValley'
import { station, tools, mail } from './ridgeStation'

function loop(g: Garden) {
  const b = g.land
  const coach = cart(g)
  for (const d of [-1, 1]) {
    const rut = (x: number, z: number, u: number, v: number) => {
      b.beam(0x6f7485, [x, 0.003, z + d * 0.714], [u, 0.003, v + d * 0.714], 0.076, 0.017)
      b.beam(0xe3e9f2, [x, 0.003, z + d * 0.714 + 0.064], [u, 0.003, v + d * 0.714 + 0.064], 0.042, 0.021)
    }
    rut(-2, 12.36, 8, 11.39)
    rut(0.34, 12.22, -5, 10.54)
    for (let j = 0; j < 9; j++)
      b.bud(
        0x8a9aac,
        [-4.21 + j * 0.427, 0.022, 10.825 + j * 0.139 + 0.166 * d],
        [0.17, 0.023, 0.067],
        [0, -0.37, 0]
      )
  }
  for (let i = 0; i < 3; i++) {
    const u = i * 0.17
    b.box(0x7b889a, [8, 0.316 + i * 0.625, 11.5], [1.28 - u, 0.609, 0.791 - u], undefined, 0.39)
    b.box(i === 2 ? 0xe1eaf3 : brass, [8, 0.63 + i * 0.625, 11.5], [1.31 - u, 0.055, 0.822 - u])
  }
  b.ring(brass, [8, 1.571, 11.77], 0.192, 0.041)
  b.bud(0xffd289, [8, 1.592, 11.799], [0.077, 0.122, 0.062])
  g.block(8, 11.5, 0.69, 0.539)
  b.bar(0x564236, [0, 0, 11.5], [-0.99, 2.67, 11.5], 0.307, 0.127)
  for (let i = 0; i < 4; i++) {
    const p = 1.38 + i * 0.61
    b.cylinder(0x285a59, [-0.36 * p, p + 0.49, 11.5], 0.138, 1.258 - i * 0.226, 1.39, 9, [0, 0.68 * i, 0.24])
    b.cylinder(0xbbd1d6, [-0.36 * p, p + 0.731, 11.5], 0.109, 0.986 - i * 0.17, 1.134, 9, [0, 0.68 * i, 0.24])
  }
  g.block(0, 11.5, 0.49)
  const marks = [
    part(g, 'Ribbon', [-0.292, 0.756, 11.71], (b) => {
      b.ring(0xd53528, [0, 0, 0], 0.276, 0.074, [1.57, 0, 0.317])
      b.beam(0xf7422c, [0.209, 0, 0.121], [1.384, -0.32, 0.226], 0.16, 0.037)
      b.beam(0xdc3014, [0.209, 0, 0.113], [0.803, -0.516, 0.23], 0.137, 0.039)
    }),
    part(g, 'Rut', [0.67, 0, 12.41], (b) => {
      for (const d of [-1, 1])
        for (let k = 0; k < 10; k++)
          b.box(0x405b76, [k * 0.157, 0.028, d * 0.216], [0.084, 0.02, 0.16], [0, 0.371, 0])
    }),
    part(g, 'Eyebrows', [8, 1.838, 11.8], (b) => {
      for (const d of [-1, 1]) b.box(0xfff9db, [d * 0.223, 0, 0], [0.339, 0.063, 0.034], [0, 0, d * 0.39])
    })
  ]
  const sign = part(g, 'RoadSign', [-5, 0, 13], (b) => {
    b.cylinder(oak, [0, 1, 0], 0.091, 0.114, 2)
    b.box(0xa73932, [-0.194, 1.612, 0], [1.538, 0.59, 0.151])
    b.tri(0xb3402e, [-0.948, 1.121, 0.083], [-1.42, 1.579, 0.083], [-0.948, 2.042, 0.083])
    for (let i = 0; i < 3; i++) b.box(rimGold, [-0.613 + i * 0.292, 1.633, 0.081], [0.151, 0.114, 0.026])
  })
  const raise = motion(g, 0.636, (t) => {
    sign.rotation.z = 1.424 * (1 - t)
  })
  const ladder = part(g, 'Shortcut', [-5, 0.026, 9.731], (b) => {
    for (const d of [-1, 1]) b.box(oak, [d * 0.658, 1.162, 0], [0.126, 2.326, 0.134])
    for (let j = 0; j < 7; j++) b.box(0xd59966, [0, 0.116 + j * 0.334, 0], [1.28, 0.115, 0.102])
  })
  const unfold = motion(g, 0.72, (t) => {
    ladder.rotation.x = -1.571 * t
  })
  for (const d of [-1, 1])
    for (let j = 0; j < 12; j++) {
      const x = -5 + d * (1.62 + 1.287 * j)
      b.rock(0x697e93, [x, -0.092, 8.748], [0.996, 0.683, 0.448])
      b.bud(0xf2f7fc, [x, 0.395, 8.748], [0.98, 0.279, 0.433])
    }
  b.box(iron, [-10, 0.494, 14], [1.688, 0.901, 0.064], [0.19, 0, 0])
  b.box(brass, [-10, 0.098, 13.948], [1.712, 0.137, 0.075])
  b.bar(oak, [-10, 0.516, 14.088], [-10, 2.644, 14.451], 0.069)
  b.ring(ink, [-10, 2.846, 14.456], 0.197, 0.053)
  const miniature = part(g, 'SnowToy', [-9, 0.321, 14.544], (b) => {
    b.box(0xf5fafe, [0, 0, 0], [0.923, 0.383, 0.68])
    for (const d of [-1, 1]) b.ball(0xadcadf, [d * 0.316, -0.112, 0.296], [0.207, 0.205, 0.15])
    sack(b, [0, 0.171, 0], 0.45)
  })
  chest(g, 'ridgeSlopeChest', -8, 10)
  chest(g, 'ridgeGearChest', 10, 1)
  const returnTrip = motion(g, 1.28, (t) => {
    coach.body.position.set(6.82 - t * 2.08, 0.014, 12.816)
    for (const w of coach.wheels) w.rotation.z = t * 5.375
  })
  g.sync.push((s, before) => {
    const f = s.flags
    marks.forEach((m, i) => (m.visible = s.puzzle.ridgeMark === i + 1))
    miniature.visible = !!f.ridgeEscort
    raise(Number(!!f.ridgeSign), !!before)
    unfold(Number(!!f.ridgeLadder), !!before)
    coach.letter.visible = !f.ridgeLetter
    if (f.ridgeEscort) coach.body.position.set(-9, 0, -6.514)
    else if (f.ridgeLadder) coach.body.position.set(3.232, 0, 1.325)
    else if (before && (before.flags.ridgeLoop !== f.ridgeLoop || before.flags.ridgeProof !== f.ridgeProof)) {
      returnTrip(0)
      returnTrip(1, true)
    } else returnTrip(1)
  })
}

function battle(g: Garden, id: string) {
  const spawn = { x: 0, z: 0 }
  if (id === 'ridgeEscort')
    return { spawn, entries: {}, canWalk: () => false, cameraShot: escort(g), surface: () => 'wood' }
  snowpack(g, -20, 15)
  const b = g.land
  const birds = id === 'ridgeBirds'
  lodge(g, [-4.892, 0, -8.6], 0.286, 1.31)
  lodge(g, [5.732, 0, -9.48], -0.262, 1.06)
  flag(g, [6.053, 0, -3])
  if (birds) {
    for (let i = 0; i < 9; i++) sack(b, [-3 + i * 0.66, 0, -4.372 + (i % 2) * 0.284], 0.89 + g.rand() * 0.36)
    const coach = cart(g)
    coach.body.position.set(-5.441, 0, -3.478)
    coach.body.rotation.y = 0.317
    return { spawn, entries: {}, canWalk: () => false, surface: () => 'snow' }
  }
  for (let i = -18; i < 18; i++) {
    const x = 0.441 * i
    b.box(i % 2 ? oak : 0x935439, [x, -0.072, 0], [0.434, 0.16, 8.367])
    for (const z of [-3.814, 3.841]) b.cylinder(brass, [x, 0.019, z], 0.044, 0.044, 0.024, 6)
  }
  for (const d of [-1, 1]) {
    b.box(iron, [d * 4.72, 1.34, -4.42], [0.371, 2.68, 0.417])
    gear(b, d * 4.72, 2.38, -4.172, 0.88)
    b.bar(0x543d36, [d * 4.72, 2.66, -4.17], [0, 2.66, -4.17], 0.092)
  }
  const boards = Array.from({ length: 3 }, (_, i) =>
    part(g, 'Fixed' + i, [-2.512 + i * 2.51, 1.056, -3.602], (b) => {
      b.box(0xab5f37, [0, 0, 0], [2.452, 1.71, 0.212])
      for (const d of [-1, 1]) b.box(0x974022, [0, d * 0.521, 0.121], [2.255, 0.15, 0.044])
      for (const d of [-1, 1])
        b.cylinder(rimGold, [d * 0.814, 0, 0.158], 0.178, 0.201, 0.091, 8, [1.571, 0, 0])
    })
  )
  g.sync.push((s) =>
    boards.forEach((board, i) => {
      const done = i < (s.battle?.field?.progress || 0)
      board.position.y = done ? 1.03 : 0.31
      board.rotation.x = done ? 0 : -1.19
    })
  )
  return { spawn, entries: {}, canWalk: () => false, surface: () => 'wood' }
}

export const ridge: Landscape = (g, mode, initial) => {
  valley(g)
  if (mode === 'battle') return battle(g, initial?.battle?.id || 'ridgeEscort')
  snowpack(g, -21, -5)
  snowpack(g, 0, 19)
  loop(g)
  chasm(g)
  station(g)
  tools(g)
  mail(g)
  settlement(g)
  lodge(g, [-14.27, 0, 2.674], 1.207, 1.074)
  lodge(g, [14.47, 0, 4.31], -1.14, 1.09)
  lodge(g, [8.44, 0, -16.661], -0.375, 0.992)
  const entries = {
    ridgeHome: { x: 0, z: 14.474 },
    ridgeCourier: { x: 2.68, z: 14.25 },
    ridgeLadder: { x: -5, z: 7.27 },
    ridgeFire: { x: -2.29, z: 4.684 },
    ridgeNorth: { x: -4.242, z: -7.464 },
    ridgeFork: { x: -1.482, z: -8.709 }
  }
  let crossed = false,
    shortcut = false,
    point = ''
  const shots: Record<string, Shot> = {
    ridgePine: shot([2.67, 2.72, 15.31], [0.391, 0.788, 11.721]),
    ridgePass: shot([7.12, 2.15, 14.913], [8, 1.21, 11.534]),
    ridgeCourier: shot([6.401, 2.21, 17.313], [5.11, 1.054, 12.916]),
    ridgeSign: shot([-3.56, 4.84, 17.575], [-4.783, 0.86, 10.71], 47),
    ridgeLadder: shot([-2.53, 4.066, 12.11], [-5, 0.221, 8.781]),
    ridgeBirds: shot([-6.91, 2.46, 10.72], [-8.8, 0.636, 6.278]),
    ridgeDesk: shot([-4, 2.391, 6.119], [-5, 0.778, 4]),
    ridgePhoto: shot([2.177, 1.94, 9.69], [2, 1.29, 7.384]),
    ridgeDrum: shot([-1.17, 2.482, 10.04], [-2, 1.087, 7.488]),
    ridgeBell: shot([-3.95, 2.152, 4.364], [-4, 1.284, 0.984], 43),
    ridgeCable: shot([6.4, 4.18, 3.56], [1.5, 1.479, -2], 47),
    ridgeVise: shot([7.798, 2.417, 9.74], [9, 1.054, 7]),
    ridgeEscort: shot([4.368, 4.436, 5.814], [0, 0.843, -1.474], 46),
    ridgeLetter: shot([-3.86, 2.06, -4.61], [0, 0.793, -6.55]),
    ridgeSeat: shot([-8.52, 2, -4.21], [-8.54, 0.76, -6.46]),
    ridgePress: shot([6.641, 2.126, -4.618], [5, 1.048, -6.481]),
    ridgeTrace: shot([9.81, 2.146, -6.527], [9, 1.128, -9]),
    ridgePost: shot([2.45, 2.343, -7.94], [3.5, 0.944, -10]),
    ridgeFork: shot([-1.481, 2.523, -8.534], [-1.5, 0.631, -10])
  }
  let peek = 0
  g.ticks.push((_, dt) => (peek = Math.max(0, peek - dt)))
  return {
    spawn: entries.ridgeHome,
    entries,
    arrivals: {
      village: entries.ridgeHome,
      harbor: entries.ridgeFork,
      grove: entries.ridgeFork,
      salt: entries.ridgeFork,
      capital: entries.ridgeFork
    },
    canWalk(x, z) {
      if (Math.abs(x) > 11.98 || Math.abs(z) > 15.85 || !g.free(x, z)) return false
      if (z > 8.24 && z < 9.246) return shortcut && Math.abs(x + 5) < 0.668
      if (z < 0.38 && z > -5.36) return crossed && Math.abs(x) < 1.031
      if (z < -8.594 && z > -12.84 && Math.abs(x + 7.81) < 2.13) return false
      return true
    },
    surface({ x, z }) {
      return (z < 0.26 && z > -5.3) ||
        (z > 7.42 && z < 9.671 && Math.abs(x + 5) < 0.768) ||
        (x > -6.6 && x < -0.4 && z > 0.6 && z < 7.82)
        ? 'wood'
        : 'snow'
    },
    syncState(s, before, action) {
      crossed = !!s.flags.ridgeEscort
      shortcut = !!s.flags.ridgeLadder
      if (s.panel?.point !== 'ridgeAside') point = s.panel?.point || ''
      else if (action?.type === 'interact') point = action.id
      else if (before?.panel && before.panel.point !== 'ridgeAside') point = before.panel.point
      if (before && s.flags.ridgeBridge !== before.flags.ridgeBridge) peek = 1.37
      if (before && s.flags.ridgeArrow !== before.flags.ridgeArrow) peek = 1.65
    },
    cameraShot(s) {
      if (point === 'ridgePass' && s.flags.ridgeProof && s.puzzle.ridgeMark !== 3) return shots.ridgePine
      if (point === 'ridgeBell' && s.flags.ridgeWire) {
        // 镜头越过竖起的桥板，从北岸两柱之间看手势。接通后拉远，把北岸灯也收入画面。
        if (!s.flags.ridgeBell) return shot([-0.08, 1.63, -4.11], [-0.79, 1.19, -6.09], 35)
        if (!s.flags.ridgeEscort) return shot([-0.26, 2.12, -2.13], [-0.45, 1.98, -5.65], 66)
        return shot([-3.2, 3.394, -0.55], [-3, 1.146, -6.687], 47)
      }
      if (point === 'ridgeEscort' && s.flags.ridgeEscort) return shots.ridgeLetter
      if (point === 'ridgeEscort' && s.flags.ridgeBridge && !peek)
        return shot([2.56, 1.37, 3.966], [3.318, 0.934, 1.372], 44)
      return shots[point]
    }
  }
}
