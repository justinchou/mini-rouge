import * as T from 'three'
import { Clay, Splat, TAU, type V } from '../clay'
import { type Garden, shot } from '../land'
import {
  brass,
  bronze,
  rimGold,
  iron,
  ink,
  oak,
  paper,
  envelope,
  gear,
  cable,
  motion,
  part
} from '../workshop'

export function sack(b: Clay, at: V, scale: number) {
  b.at(at, 0, scale, () => {
    b.ball(0xdcb380, [0, 0.36, 0], [0.38, 0.419, 0.31], [0, 0.21, 0.11], 0.34)
    b.cylinder(0xdcb380, [-0.036, 0.7, 0], 0.136, 0.256, 0.158)
    b.cylinder(0xedca91, [-0.044, 0.803, 0], 0.232, 0.132, 0.151)
    for (const y of [0.706, 0.754]) b.ring(0x874736, [-0.036, y, 0], 0.163, 0.026, [1.57, 0, 0], 10)
    b.box(paper, [0.127, 0.604, 0.208], [0.17, 0.231, 0.032], [0.42, 0, 0.39])
    b.bud(0xaa332c, [0.114, 0.643, 0.248], [0.05, 0.057, 0.033])
    for (let i = -3; i <= 3; i++) b.box(ink, [i * 0.061, 0.171 + i * i * 0.009, 0.265], [0.036, 0.012, 0.012])
  })
}

export function cart(g: Garden) {
  const body = part(g, 'MailCoach', [0, 0, 0], (b) => {
    b.box(ink, [0, 0.527, 0], [2.24, 0.21, 1.22])
    for (let i = 0; i < 7; i++)
      b.box(i % 2 ? 0xc9854b : 0xb56532, [-0.96 + i * 0.32, 0.68, 0], [0.312, 0.105, 1.37])
    for (const d of [-1, 1]) {
      const z = d * 0.657
      b.bar(iron, [d * 0.749, 0.48, -0.85], [d * 0.749, 0.48, 0.85], 0.088)
      for (let k = 0; k < 2; k++) {
        b.box(k ? 0x992e32 : 0xb94831, [-0.395, 0.806 + 0.196 * k, z], [1.495, 0.187, 0.081], undefined, 0.35)
        b.box(iron, [-1.055 + k * 1.36, 0.912, z + 0.042 * d], [0.108, 0.588, 0.058])
        for (let j = 0; j < 3; j++)
          b.bud(rimGold, [-1.055 + k * 1.36, 0.744 + j * 0.159, z + 0.076 * d], [0.042, 0.04, 0.034])
      }
      b.box(brass, [-0.395, 1.119, z], [1.52, 0.063, 0.102])
      b.box(oak, [1.46, 0.679, z * 0.71], [1.42, 0.125, 0.112], [0, 0, 0.066])
      for (let i = 0; i < 3; i++) {
        const at: V = [1.54 + i * 0.068, 0.69, z * 0.71 + 0.056]
        b.box(ink, at, [0.027, 0.131, 0.02], [0, 0, -0.23])
        b.box(rimGold, [at[0] - 0.018, 0.689, at[2] + 0.01], [0.01, 0.126, 0.01], [0, 0, -0.23])
      }
      b.cylinder(brass, [2.19, 0.732, z * 0.71], 0.101, 0.097, 0.24, 10, [0, 0, 1.57])
      b.box(ink, [0.684, 0.783, 0.422 * d], [0.665, 0.126, 0.423])
      b.box(0x28656d, [0.701, 0.921, 0.422 * d], [0.61, 0.164, 0.422], undefined, 0.3)
      b.box(0x275364, [0.401, 1.103, 0.422 * d], [0.104, 0.554, 0.426], [0, 0, 0.136])
    }
    b.box(oak, [-1.116, 0.914, 0], [0.083, 0.439, 1.29])
    for (const d of [-1, 1]) {
      sack(b, [-0.735, 0.725, d * 0.306], 1.16)
      sack(b, [-0.026, 0.715, d * 0.313], 0.847)
    }
    b.bar(bronze, [-0.182, 0.665, -0.582], [-0.182, 1.885, -0.582], 0.051)
    b.beam(bronze, [-0.763, 1.812, -0.582], [0.207, 1.812, -0.582], 0.071)
    for (let i = 0; i < 3; i++) {
      const x = -0.623 + i * 0.326
      b.cylinder(0xe39c40, [x, 1.648, -0.582], 0.072, 0.127, 0.212)
      b.ball(iron, [x, 1.502, -0.582], [0.051, 0.051, 0.051])
    }
    b.ring(brass, [-0.395, 0.933, 0.719], 0.142, 0.026)
    for (let i = 0; i < 8; i++)
      b.bud(
        rimGold,
        [-0.395 + Math.cos(i * 0.785) * 0.11, 0.933 + Math.sin(i * 0.785) * 0.11, 0.732],
        [0.024, 0.024, 0.014]
      )
    cable(b, [-0.43, 1.07, 0.667], [-0.43, 1.695, 0.331], 0.036, 0.015, 7)
    cable(b, [-0.43, 1.695, 0.331], [-0.43, 1.09, -0.654], 0.036, 0.143, 9)
  })
  const wheels: T.Mesh[] = []
  for (const d of [-1, 1]) {
    const axle = part(g, 'Spokes', [d * 0.749, 0.48, 0], (b) => {
      for (const side of [-1, 1]) {
        const z = side * 0.782
        b.ring(ink, [0, 0, z], 0.415, 0.071, undefined, 24)
        b.ring(brass, [0, 0, z + side * 0.034], 0.382, 0.026)
        for (let i = 0; i < 8; i++) {
          const x = Math.cos((i * TAU) / 8),
            y = Math.sin((i * TAU) / 8)
          b.bar(0xbf8047, [x * 0.084, y * 0.084, z], [x * 0.389, y * 0.389, z], 0.036, 0.028, 6)
          b.bud(rimGold, [x * 0.405, y * 0.405, z + side * 0.072], [0.025, 0.025, 0.023])
        }
        b.cylinder(bronze, [0, 0, z], 0.135, 0.135, 0.264, 12, [1.571, 0, 0])
        b.cylinder(rimGold, [0, 0, side * 0.916], 0.073, 0.073, 0.114, 6, [1.571, 0, 0])
      }
    })
    body.add(axle)
    wheels.push(axle)
  }
  const letter = part(g, 'FirstLetter', [0.726, 1.016, 0.425], (b) => {
    envelope(b, [0, 0, 0], 0.803)
    b.bar(0x8c3934, [0, 0.033, -0.245], [0, 0.033, 0.232], 0.016)
  })
  body.add(letter)
  const repair = part(g, 'CarriageDamage', [0, 0, 0.748], (b) => {
    for (const x of [-0.17, 0.224]) b.box(0xf7d199, [x, 0.925, 0], [0.153, 0.529, 0.037], [0, 0, 0.58])
  })
  repair.visible = false
  body.add(repair)
  const drop = new Splat()
  drop.put(0, 0, 2.081, 1.54, 0x151624, 0.95, 0.045)
  for (const d of [-1, 1])
    for (const side of [-1, 1]) drop.put(0.749 * d, 0.782 * side, 0.43, 0.281, 0x111119, 0.96, 0.047)
  body.add(drop.mesh())
  return { body, letter, repair, wheels }
}

export function flag(g: Garden, at: V) {
  const [x, y, z] = at
  g.land.cylinder(ink, [x, y + 1.59, z], 0.047, 0.084, 3.32)
  g.land.bud(brass, [x, y + 3.34, z], [0.133, 0.224, 0.133])
  const banner = part(g, 'Pennant', [x, y + 3.12, z], (b) => {
    for (let i = 0; i < 6; i++) {
      const u = i * 0.181,
        v = u + 0.184
      const a = 0.119 * Math.sin(i * 1.258),
        c = 0.119 * Math.sin((i + 1) * 1.258)
      const p: V = [u, -u * 0.112, a],
        q: V = [u, -0.74 + u * 0.322, a],
        r: V = [v, -0.74 + v * 0.322, c],
        s: V = [v, -v * 0.112, c]
      const tone = i === 1 || i === 4 ? rimGold : 0xc03939
      b.tri(tone, p, q, r, [1, 0.6, 0.82])
      b.tri(tone, p, r, s)
    }
  })
  g.ticks.push((t) => {
    banner.rotation.y = 0.191 * Math.sin(t * 4 + x) + 0.119 * Math.cos(t * 6.1)
  })
  return banner
}

export function escort(g: Garden) {
  const b = g.land
  for (let i = -30; i < 30; i++) {
    const x = i * 0.368
    b.box(
      g.pick([0x824333, 0x995334, 0xa26943, 0x916044]),
      [x, -0.13, -0.49],
      [0.356, 0.25, 8.34],
      undefined,
      0.37
    )
    for (const z of [-4.34, -1.95, 2.84]) b.cylinder(iron, [x, 0.006, z], 0.051, 0.043, 0.026, 6)
  }
  for (const d of [-1, 1]) {
    b.box(iron, [0, -0.4, -0.49 + d * 4.03], [22, 0.51, 0.266])
    for (const x of [-8, -5, -2, 1, 4, 7]) {
      const z = d < 0 ? -4.56 : 3.55
      b.cylinder(oak, [x, d < 0 ? 0.541 : -0.394, z], 0.113, 0.166, d < 0 ? 2 : 1.02)
      if (d < 0) {
        cable(b, [x, 1.38, z], [x + 3, 1.38, z], 0.071, 0.357)
        b.cylinder(brass, [x, 1.28, z], 0.154, 0.174, 0.33)
      }
    }
    b.box(0x676b83, [8 * d, -3.65, -1], [4.83, 7.25, 12])
    for (let j = 0; j < 15; j++)
      b.rock(
        0xaab6c5,
        [d * (6.93 + g.rand() * 5), g.rand() * 2 - 1.48, -5.62 - g.rand() * 3],
        [2.65, 2.25, 1.43]
      )
    for (let j = 0; j < 3; j++) {
      const x = d * (5.76 + j * 0.24)
      b.bar(ink, [x, 0, -4.72], [x, 4.85, -4.72], 0.174)
      for (const h of [1, 3.77, 4.6]) b.cylinder(brass, [x, h, -4.72], 0.19, 0.217, 0.159)
    }
    cable(b, [d * 6.1, 4.68, -4.73], [0, 2.66, -4.73], 0.103, 0.54, 23)
  }
  const signal = flag(g, [5.06, 0, -3.21])
  const river = part(g, 'Rapids', [0, -6.75, 0], (b) => {
    b.box(0x366389, [0, 0, 0], [19, 0.23, 86])
    for (let i = 0; i < 260; i++)
      b.bud(
        i % 4 ? 0x5f94ab : 0xbce5ea,
        [(g.rand() - 0.5) * 14, 0.143, (g.rand() - 0.5) * 55],
        [0.226, 0.067, g.rand() * 1.67 + 0.423]
      )
  })
  for (const d of [-1, 1]) {
    for (let k = 0; k < 12; k++) {
      const h = 0.836 + g.rand() * 2.342
      b.rock(0x59677d, [d * (5.46 + g.rand() * 2.281), -6.274, k * 1.92 - 11], [1.547, h, 2.34])
    }
    for (let k = 0; k < 14; k++) {
      const x = d * (4.24 + g.rand() * 3.54)
      b.bar(0xa6c7e0, [x, -0.23, 3.61], [x, -0.52 - g.rand() * 1.08, 3.643], 0.098, 0.007)
    }
    b.beam(bronze, [d * 5.831, -3.81, 3.231], [d * 1.89, -0.249, 3.611], 0.394)
    for (const z of [3.34, -4.19]) {
      b.box(iron, [d * 4.283, -0.114, z], [0.576, 0.536, 0.533])
      b.box(brass, [d * 4.283, -0.066, z], [0.629, 0.116, 0.586])
    }
    const lamp = g.glow([d * 5.79, 2.806, -4.401], 3.291, 0.713)
    b.cylinder(ink, [d * 5.798, 3.273, -4.436], 0.069, 0.344, 0.441, 6)
    g.lit.cylinder(0xffda8c, [d * 5.798, 2.846, -4.469], 0.223, 0.174, 0.449, 6)
    lamp.renderOrder = 4
  }
  g.ticks.push((t) => (river.position.z = Math.sin(t * 0.414) * 4.671))
  const wheel = part(g, 'Ratchet', [-5.95, 1.22, -2.91], (b) => gear(b, 0, 0, 0, 1.23))
  b.bar(iron, [-6, 1.22, -3], [-6, 1.22, -4.77], 0.21)
  const latch = part(g, 'Pawl', [-5.36, 2.71, -2.94], (b) => {
    b.beam(iron, [0, 0, 0], [-0.614, -0.367, 0.072], 0.191)
    b.cylinder(brass, [0, 0, 0], 0.148, 0.148, 0.328, 8, [1.571, 0, 0])
  })
  const carriage = cart(g)
  const studs = Array.from({ length: 4 }, (_, i) =>
    part(
      g,
      'Milepost' + i,
      [-3.3 + i * 2.2, 0.033, -1.91],
      (b) => {
        b.cylinder(rimGold, [0, 0, 0], 0.172, 0.172, 0.042, 12)
        b.ring(brass, [0, 0.018, 0], 0.247, 0.042, [1.571, 0, 0])
      },
      true
    )
  )
  const line = part(g, 'Trace', [0, 0, 0], (b) => cable(b, [0, 0, 0], [1, 0, 0], 0.026, 0.036, 17))
  let travel = 0,
    target = 0,
    slack = 0,
    engage = 0
  const draw = () => {
    const x = -1.151 + travel * 1.311
    carriage.body.position.set(x, 0, -3.538)
    for (const wheel of carriage.wheels) wheel.rotation.z = (-travel * 1.311) / 0.48
    studs.forEach((m, i) => m.material.color.set(i < travel - 0.4 ? 0xffffff : 0x54485d))
    wheel.rotation.z = travel * 2.17 + 0.211 * Math.sin(engage * TAU)
    latch.rotation.z = -0.36 * Math.sin(engage * Math.PI)
    line.position.set(x + 2.1, 0.736, -3.189)
    line.scale.set(Math.max(0.02, 6.92 - x - 2.1), 1 + slack * 8, 1)
  }
  draw()
  g.ticks.push((_, dt) => {
    engage = Math.min(1, engage + dt * 3.2)
    slack = 1 - engage
    if (engage === 1) travel = Math.min(target, travel + dt * 1.7)
    draw()
  })
  const advance = (n: number, animate: boolean) => {
    if (target !== n && animate) engage = 0
    if (!animate || n < travel) {
      travel = n
      engage = 1
      slack = 0
    }
    target = n
    draw()
  }
  g.scene.userData.contact = (skill: string) => {
    if (skill === 'clamp' || skill === 'ratchet') engage = 0
    if (skill === 'advance') advance(Math.min(4, target + 1), true)
  }
  g.sync.push((s, before) => {
    const field = s.battle?.field
    if (!field) return
    carriage.repair.visible = !!field.misses
    signal.material.color.set(field.ally ? 0x80ffac : 0xffffff)
    signal.rotation.z = field.ally ? 0.41 : field.seen ? 0 : -0.81
    carriage.body.rotation.x = 0.057 * Math.min(2, field.misses)
    advance(field.progress, !!before)
  })
  return () => shot([0.22, 4.65, 12.65], [0, 0.53, -0.68], 39)
}
