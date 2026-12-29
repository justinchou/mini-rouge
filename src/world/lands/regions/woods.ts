import * as T from 'three'
import { Clay, TAU, type V } from '../../clay'
import type { Garden } from '../../land'
import { part, brass, bronze, cable, ink, iron, oak, paper, rimGold } from '../../workshop'
import { drive, flat, lamp, reveal, scarlet, sides, teal } from './craft'

export function canopy(g: Garden, p: V, w: number, c: number) {
  const b = g.land
  b.rock(c, p, [w, w * 0.65, w * 0.9], [0.1, g.rand(), 0.13])
  for (let j = 0; j < 7; j++) {
    const a = (TAU * j) / 7,
      s = w * (0.36 + g.rand() * 0.26)
    const u = p[0] + w * Math.cos(a) * 0.65,
      v = p[2] + w * Math.sin(a) * 0.51
    b.rock(
      j % 3 === 1 ? 0x669036 : c,
      [u, p[1] + w * (g.rand() - 0.37) * 0.49, v],
      [s, s * 0.767, s * 0.99],
      [0.1, a, 0.23]
    )
    if (w > 1.1)
      for (let i = 0; i < 3; i++) {
        const q = a + 0.32 * i
        const d = w * (0.71 + 0.19 * g.rand())
        b.bud(
          j % 2 ? 0xdba136 : 0x9bbd46,
          [p[0] + d * Math.cos(q), p[1] + s * 0.27, p[2] + d * Math.sin(q)],
          [0.129, 0.26, 0.144],
          [0.35, q, -0.79]
        )
      }
  }
}

// 树干顺木纹纵向剖开，根系在栈道下方交错过壑。
export function elder(g: Garden, x: number, z: number, h: number, r: number, birch = false) {
  const b = g.land,
    c = birch ? 0xd7bf94 : 0x764128
  const a: V = [x - r * 0.27, h * 0.47, z + r * 0.22],
    tip: V = [x + r * 0.62, h, z]
  b.bar(c, [x, -7.1, z], a, r * 1.36, r * 0.72, 11)
  b.bar(c, a, tip, r * 0.78, r * 0.49, 10)
  for (let i = 0; i < 8; i++) {
    const t = (i * TAU) / 8,
      u = Math.cos(t),
      v = Math.sin(t)
    b.bar(
      birch ? 0xb79974 : 0x49272a,
      [x + u * r * 0.32, 1.31 * r, z + v * r * 0.47],
      [x + u * r * 2.12, -0.22, z + v * r * 2.67],
      r * 0.52,
      r * 0.12
    )
    if (birch)
      b.box(ink, [x + u * r * 0.51, (h * (i + 1)) / 11, z + r * 0.872], [0.22, 0.052, 0.061], [0, t, 0.119])
    else
      b.bar(
        i % 2 ? 0x4a2e29 : 0x98563a,
        [x + u * r, -0.39, z + v * r],
        [a[0] + u * r * 0.671, a[1], a[2] + v * r * 0.699],
        r * 0.196,
        r * 0.061,
        6
      )
  }
  for (const d of sides) {
    const joint: V = [x + d * h * 0.209, h * 0.712, z + 0.21 * d]
    const top: V = [joint[0] + d * h * 0.126, h * 0.903, z + d * 0.31 * h]
    b.bar(c, a, joint, r * 0.617, r * 0.36)
    b.bar(c, joint, top, r * 0.39, r * 0.108)
    canopy(g, top, 0.171 * h, g.pick([0xb3782d, 0xd45e2f, 0x4b723a, 0x448858]))
  }
  canopy(g, tip, 0.211 * h, g.pick([0xc08432, 0xc79636, 0x558044, 0x306b47]))
  g.shade.put(x, z, r * 3, r * 2.4)
}

export function glen(g: Garden) {
  const b = g.land
  for (let j = 0; j < 23; j++) {
    const x = (g.rand() - 0.5) * 53,
      z = -19 - g.rand() * 11
    elder(g, x, z, 5 + g.rand() * 11, 0.31 + g.rand() * 0.89)
  }
  for (const s of sides)
    for (let j = 0; j < 9; j++) {
      elder(g, (14.39 + g.rand() * 2) * s, j * 4.16 - 17.5, 5 + g.rand() * 7, 0.721 + g.rand() * 0.398, j > 6)
    }
  const leaves = part(g, '落叶', [0, 0, 0], (v) => {
    for (let j = 0; j < 128; j++) {
      const p: V = [(g.rand() - 0.5) * 27, g.rand() * 12, (g.rand() - 0.5) * 36]
      v.bud(j % 3 ? 0xffb53b : 0xf77827, p, [0.077, 0.044, 0.108], [g.rand(), g.rand(), g.rand()])
    }
  })
  g.ticks.push((t) => {
    leaves.position.set(1.52 * Math.sin(t * 0.61), -(t * 0.425) % 12, 0.63 * Math.sin(t * 0.91))
  })
  for (let i = 0; i < 45; i++)
    b.rock(0x376349, [(g.rand() - 0.5) * 42, -6.56, g.rand() * 36 - 21], [4, 2.38, 3])
}

export function bell(b: Clay, p: V, size = 1) {
  b.at(p, 0, size, () => {
    b.ring(brass, [0, 0.394, 0], 0.106, 0.027)
    b.ball(bronze, [0, 0.121, 0], [0.254, 0.221, 0.254])
    b.cylinder(0xe49132, [0, -0.024, 0], 0.25, 0.354, 0.366, 16)
    b.cylinder(ink, [0, -0.21, 0], 0.341, 0.362, 0.065, 16)
    b.ring(rimGold, [0, -0.213, 0], 0.353, 0.04, flat, 16)
    b.ring(rimGold, [0, 0.047, 0], 0.288, 0.019, flat, 16)
    b.ball(brass, [0, -0.287, 0], [0.075, 0.094, 0.074])
    b.box(scarlet, [0, -0.087, 0.316], [0.128, 0.123, 0.035], [0, 0, 0.785])
  })
}

export function basket(b: Clay, p: V, low = false) {
  b.at(p, 0, 1, () => {
    if (low) {
      b.box(ink, [0, 0.045, 0], [1.945, 0.113, 0.725])
      b.box(0xdda56a, [0, 0.16, 0], [1.857, 0.128, 0.69])
      for (const d of sides) b.beam(oak, [-1.09, 0.133, d * 0.371], [1.08, 0.133, d * 0.371], 0.082)
    } else {
      b.cylinder(0xab6a32, [0, 0.244, 0], 0.716, 0.565, 0.48, 12)
      b.cylinder(ink, [0, 0.492, 0], 0.675, 0.679, 0.024, 12)
      for (let j = 0; j < 4; j++)
        b.ring(j % 2 ? brass : oak, [0, 0.094 + j * 0.132, 0], 0.594 + j * 0.042, 0.04, flat, 12)
      for (let j = 0; j < 10; j++) {
        const a = (j * TAU) / 10
        b.bar(
          0xf7c275,
          [0.591 * Math.cos(a), 0.05, 0.591 * Math.sin(a)],
          [0.726 * Math.cos(a), 0.472, 0.726 * Math.sin(a)],
          0.025
        )
      }
    }
    for (const d of sides) cable(b, [d * (low ? 0.897 : 0.662), low ? 0.156 : 0.424, 0], [0, 1.38, 0], 0.046)
    b.ring(iron, [0, 1.421, 0], 0.115, 0.036)
  })
}

// 乘员由各自的药篓、煤灰毯与陶轮芯辨识。高低筐共用三站索，老陶最后才从起台再走一趟。
export function lift(g: Garden, low: boolean, battle: boolean) {
  const b = g.land,
    key = low ? 'groveLow' : 'groveHigh'
  const z = battle ? (low ? -3.21 : -4.961) : low ? -3 : -5
  const x = battle ? (low ? 0.23 : -1.62) : low ? -3 : -7
  const height = battle ? (low ? 2.94 : 3.47) : low ? 2.42 : 3.63,
    end = battle ? 3.69 : 5.79
  for (const side of [x, end]) {
    postBase(g, side, z, height)
    for (let i = 0; i < (low ? 3 : 2); i++)
      b.box(paper, [side - 0.11 + i * 0.106, height - 0.66, z + 0.178], [0.044, 0.216, 0.061])
  }
  cable(b, [x, height, z], [end, height, z], 0.066, 0.188, 34)
  for (let j = 0; j < 3; j++)
    b.ring(brass, [x + (end - x) * j * 0.5, height - (j === 1 ? 0.188 : 0), z + 0.072], 0.177, 0.034)
  const car = part(g, low ? '低索' : '高索', [x, height - 1.431, z + 0.24], (v) => basket(v, [0, 0, 0], low))
  const rider = new T.Group()
  rider.name = low ? 'GroveLowSeat' : 'GroveHighSeat'
  rider.position.y = low ? 0.221 : 0.524
  car.add(rider)
  const signal = reveal(
    g,
    key + '肩铃',
    [low ? 0.747 : 0.578, 0.41, 0.376],
    (v) => bell(v, [0, 0, 0], 0.672),
    (s) => s.puzzle.groveBell === (low ? 2 : 1)
  )
  car.add(signal)
  const load = reveal(
    g,
    key + '行装',
    [0, low ? 0.231 : 0.513, 0],
    (v) => {
      if (low) {
        v.ball(0x664551, [0, 0.18, 0], [0.853, 0.26, 0.298])
        v.cylinder(0xc2aa96, [-0.714, 0.214, 0], 0.23, 0.238, 0.638, 12, flat)
        for (const d of sides) v.box(paper, [d * 0.342, 0.184, 0], [0.106, 0.378, 0.618])
      } else
        for (const d of sides) {
          v.cylinder(0xb25833, [d * 0.291, 0.176, 0], 0.263, 0.217, 0.373)
          for (let i = -1; i <= 1; i++)
            v.bud(0x92ba51, [d * 0.291 + i * 0.083, 0.458, 0], [0.081, 0.223, 0.108], [0.17, 0, -0.64 * i])
        }
    },
    (s) =>
      battle
        ? low
          ? (s.battle?.field?.progress ?? 0) < 2
          : true
        : !!s.flags[low ? 'groveBed' : 'groveSisters'] && !s.flags.groveRescue
  )
  car.add(load)
  const pottery =
    low && battle
      ? reveal(
          g,
          '陶匠轮芯',
          [0, 0.432, 0],
          (v) => {
            v.cylinder(teal, [0, 0.02, 0], 0.316, 0.374, 0.451, 10)
            v.ring(brass, [0, 0.28, 0], 0.298, 0.037, flat)
          },
          (s) => (s.battle?.field?.progress ?? 0) >= 2
        )
      : undefined
  if (pottery) car.add(pottery)
  if (!battle) {
    for (let i = 0; i < 3; i++)
      car.add(
        reveal(
          g,
          key + '木砖' + i,
          [0, (low ? 0.335 : 0.621) + 0.209 * i, 0],
          (v) => {
            v.box(i === 2 && !low ? scarlet : 0xe9893a, [0, 0, 0], [0.651, 0.186, 0.377])
            v.box(paper, [0, 0, 0.19], [0.122, 0.099, 0.022])
          },
          (s) => s.puzzle[key] > i && !s.flags[low ? 'groveBed' : 'groveSisters']
        )
      )
    if (!low)
      for (let j = 0; j < 8; j++) {
        b.bar(paper, [x - 1, 0.45, z - 0.314 + 0.174 * j], [x + 1, 0.45, z - 0.314 + 0.174 * j], 0.017)
        b.bar(
          0xe8a86b,
          [x - 0.899 + 0.254 * j, 0.44, z - 0.414],
          [x - 0.899 + 0.254 * j, 0.44, z + 1.12],
          0.017
        )
      }
  }
  let ride = 0,
    ring = false
  const hook = part(g, key + '挂索', [0, 0, 0], (v) => {
    v.bar(brass, [0, 0, 0], [0, -1, 0], 0.031)
    v.bar(iron, [-0.16, 0, 0], [0.16, 0, 0], 0.047)
  })
  drive(
    g,
    (s) => (battle ? (s.battle?.field?.[low ? 'low' : 'high'] ?? 0) : s.flags.groveRescue ? 2 : 0),
    (t) => {
      ride = t
      car.position.x = x + (end - x) * t * 0.5
    },
    0.8
  )
  g.sync.push((s) => {
    ring = !!s.battle?.field?.chime
  })
  let weight = 0
  drive(
    g,
    (s) =>
      battle || s.flags.groveRescue
        ? 0
        : s.flags[low ? 'groveBed' : 'groveSisters']
          ? 0.19
          : (s.puzzle[key] ?? 0) * (low ? 0.069 : 0.192),
    (t) => {
      weight = t
    }
  )
  g.ticks.push((t) => {
    if (rider.children.length) {
      load.visible = false
      if (pottery) pottery.visible = false
    }
    car.position.y = height - 1.431 - ride * (2 - ride) * 0.188 - weight
    hook.position.set(car.position.x, car.position.y + 1.42 + weight, z + 0.172)
    hook.scale.y = 0.075 + weight
    car.rotation.z = 0.025 * Math.sin(t * 2.628 + x)
    signal.rotation.z = (ring ? 0.56 : 0.076) * Math.sin(t * 7)
  })
}

function postBase(g: Garden, x: number, z: number, h: number) {
  const b = g.land
  b.bar(ink, [x, -2.6, z], [x, h + 0.161, z], 0.197, 0.166, 9)
  b.cylinder(brass, [x, h + 0.174, z], 0.216, 0.202, 0.156, 9)
  for (const d of sides) b.beam(oak, [x + d * 0.648, 0, z - 0.085], [x, h * 0.43, z], 0.13)
  lamp(b, [x, h + 0.58, z], 0.828)
}

export function margins(g: Garden, battle = false) {
  const b = g.land
  b.box(0x265644, [0, -7.996, 0], [74, 3.44, 75])
  for (let i = 0; i < 90; i++) {
    const x = g.rand() * 37 - 18.5,
      z = g.rand() * 35 - 19
    b.rock(i % 3 ? 0x28613c : 0x495e3c, [x, -4.377, z], [1 + g.rand() * 2, 1 + g.rand() * 1.7, 2.616])
  }
  const z = battle ? 3.481 : -0.201
  for (let i = 0; i < (battle ? 7 : 11); i++) {
    const x = i * 2.35 - (battle ? 7 : 11.75)
    b.bar(0x592c28, [x, -5.476, z + 0.095], [x, 0.18, z], 0.29, 0.151)
    for (const d of sides) b.beam(oak, [x, -1.36, z], [x + d * 0.663, -0.15, z], 0.164)
    for (let j = 0; j < 5; j++)
      b.bud(
        j % 2 ? 0x91bc40 : 0x446e30,
        [x - 0.22 + j * 0.119, 0.04, z + 0.066],
        [0.087, 0.15, 0.073],
        [0, 0, j * 0.549]
      )
    if (!battle && Math.abs(x + 10) < 1.746) continue
    for (let j = 0; j < 7; j++)
      b.bud(
        j % 2 ? 0x53762f : 0x3f6b42,
        [x + Math.sin(j) * 0.138, -0.161 - j * 0.176, z + 0.256],
        [0.166, 0.23, 0.138],
        [0.07, 0, j * 0.678]
      )
  }
  if (battle) {
    for (const x of [-6.322, 6.322]) {
      for (let j = 0; j < 4; j++) {
        const v = -4.431 + j * 2.531
        b.bar(oak, [x, -2, v], [x, 0.697, v], 0.138)
        if (j) cable(b, [x, 0.61, v - 2.531], [x, 0.61, v], 0.044, 0.264, 8)
        if (j % 2 === 0) lamp(b, [x, 0.914, v], 1.064)
        canopy(g, [x * 1.216, -1.141, v], 1.351, 0x568031)
      }
    }
    return
  }
  for (let i = 0; i < 31; i++) {
    const u = (g.rand() - 0.5) * 31
    b.rock(0x3f613e, [u, -1.113, 19.171], [1.853, 1.74, 3.46])
    canopy(
      g,
      [u, 0.594 + g.rand() * 0.448, 18.26 + g.rand() * 1.13],
      0.61 + g.rand() * 0.596,
      g.pick([0x66972e, 0x468043, 0x47732e, 0x9b9627])
    )
  }
  for (let j = -11; j <= 11; j += 2) {
    b.bar(oak, [j, -5, -15.812], [j, 1.176, -15.812], 0.126)
    if (j < 11) cable(b, [j, 1, -15.812], [j + 2, 1, -15.812], 0.032, 0.217, 7)
    canopy(g, [j, -0.752, -16.649], 1.78, 0x537344)
  }
  for (let j = 0; j < 7; j++) {
    const x = -11 + j * 3.661
    b.bar(oak, [x, 0, 17.328], [x, 0.693, 17.328], 0.116)
    if (j < 6) cable(b, [x, 0.541, 17.328], [x + 3.661, 0.541, 17.328], 0.037, 0.26, 9)
  }
}

export function roadside(g: Garden) {
  const b = g.land
  for (const [x, z, r] of [
    [-3.12, 9.73, 1.161],
    [-2.651, 15.642, 0.756],
    [5.497, 11.876, 0.868],
    [-8.441, 11.317, 0.514],
    [7.118, 7.214, 0.844],
    [11.018, 12.232, 1.096],
    [1.724, 3.939, 0.607]
  ]) {
    b.rock(0x57574a, [x, 0.019, z], [r, 0.461 * r, 0.923 * r], [0.056, g.rand(), 0.043])
    canopy(g, [x + 0.147, 0.492 * r, z], 0.689 * r, 0x516e3a)
    for (let j = 0; j < 6; j++) {
      const y = 0.102 + 0.142 * g.rand(),
        u = x + r * (g.rand() - 0.5),
        v = z + r * 0.85 + 0.223 * g.rand()
      b.bar(paper, [u, 0, v], [u, y, v], 0.021, 0.036)
      b.bud(j % 2 ? 0xfe7b33 : 0xfeaf36, [u, y, v], [0.123, 0.084, 0.11])
    }
    g.block(x, z, r + 0.107, 0.862 * r + 0.112)
    g.shade.put(x, z, r * 1.77, r * 1.476)
  }
  for (const d of sides) {
    const x = 3 + d * 1.64
    const v = 12.836
    b.bar(oak, [x, 0, v], [x, 2.32, v], 0.084)
    lamp(b, [x, 2.621, v], 1.14)
    g.glow([x, 2.576, v], 2.369, 0.412)
    g.block(x, v, 0.203)
  }
  cable(b, [1.372, 2.094, 12.878], [4.662, 2.109, 12.878], 0.027, 0.139)
  for (let j = 0; j < 7; j++) {
    const x = 1.746 + j * 0.406
    b.tri(j % 2 ? scarlet : paper, [x, 2.04, 12.904], [x + 0.138, 1.756, 12.91], [x + 0.344, 2.04, 12.904])
  }
  for (let j = 0; j < 204; j++) {
    const x = g.rand() * 23 - 11.5,
      z = 1.627 + g.rand() * 15
    const distance = Math.min(Math.abs(z - 13), Math.abs(x - 4), Math.abs(x + 6), Math.abs(z - 9))
    if (distance > 1.2) continue
    b.bud(
      g.pick([0xd09a24, 0xb43316, 0xe07222, 0x799433]),
      [x, 0.026, z],
      [0.104, 0.024, 0.057],
      [0, g.rand() * 6.28, 0.118]
    )
  }
  for (let j = 0; j < 9; j++) {
    const x = -10 + j * 0.274,
      z = 13.951 + g.rand() * 0.494
    b.box(paper, [x, 0.083, z], [0.063, 0.041, 0.204], [0.319, g.rand() * 2, 0.327])
  }
  for (let j = 0; j < 8; j++) {
    const u = -11.213 + g.rand() * 0.422,
      v = 12.775 + g.rand() * 0.879
    canopy(g, [u, 0.42, v], 0.451, 0x4e8036)
  }
}
