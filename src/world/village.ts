import { Clay, Splat, TAU, type V } from './clay'
import { Garden, ground, patch, path, pine, rim, boulder } from './land'
import { part, motion, brass, iron, rimGold } from './workshop'

const log = 0x683e30,
  oak = 0x995934,
  stone = 0x80868b,
  glow = 0xffdd84
const pi = Math.PI

export function lamp(g: Garden, x: number, z: number, h = 2.3, side = 1, quest = false) {
  const b = g.land,
    l = quest ? new Clay() : g.lit,
    light = quest ? new Splat() : g.light
  b.at([x, 0, z], 0, 1, () => {
    b.bar(log, [0, 0, 0], [0, h + 0.42, 0], 0.135, 0.102, 8)
    b.cylinder(0xcb884d, [0, h + 0.48, 0], 0.02, 0.17, 0.25, 8)
    b.cylinder(0x47333a, [0, 0.36, 0], 0.17, 0.19, 0.46)
    b.beam(oak, [0, h - 0.29, 0], [side * 0.48, h + 0.26, 0], 0.097, 0.126)
    b.box(oak, [side * 0.32, h + 0.24, 0], [0.97, 0.124, 0.13])
    b.bar(0x382c2c, [side * 0.67, h + 0.18, 0], [side * 0.67, h - 0.03, 0], 0.02)
    l.at([x, 0, z], 0, 1, () => lantern(b, l, [side * 0.67, h - 0.31, 0]))
  })
  const wx = x + side * 0.67
  g.shade.put(x, z, 0.62, 0.58)
  g.block(x, z, 0.31)
  const halo = g.glow([wx, h - 0.3, z + 0.165], 2.2, 0.84, quest ? 0x67fdec : 0xff8b2b)
  light.put(wx, z, 3.7, 3.7, quest ? 0x82e8d9 : 0xff9d40, 0.42)
  if (quest) {
    const glass = l.mesh(true),
      pool = light.mesh(true)
    g.scene.add(glass, pool)
    const bloom = Array.from({ length: 6 }, (_, i) => {
      const a = (i * TAU) / 6
      const petal = part(g, 'Petal' + i, [wx + Math.sin(a) * 0.196, 1.052, z + Math.cos(a) * 0.196], (b) => {
        b.bud(i % 2 ? 0xc27a37 : 0x8e5742, [0, 0.238, 0], [0.143, 0.326, 0.053])
        b.bar(rimGold, [0, 0.054, 0.056], [0, 0.526, 0.022], 0.016)
        b.bud(0x4c9690, [0, 0.306, 0.039], [0.052, 0.114, 0.036])
      })
      petal.rotation.order = 'YXZ'
      petal.rotation.y = a
      return petal
    })
    const unlock = motion(g, 0.71, (v) =>
      bloom.forEach((m, i) => (m.rotation.x = Math.min(1, Math.max(0, v - i * 0.331)) * 1.116))
    )
    const seal = part(g, 'SunToken', [wx, 1.247, z + 0.161], (b) => {
      b.cylinder(brass, [0, 0, 0], 0.211, 0.196, 0.072, 3, [1.571, 0, 0])
      b.bud(iron, [0, -0.03, 0.056], [0.042, 0.043, 0.021])
      for (let i = -2; i <= 2; i++)
        b.bud(iron, [0.03 * i, 0.019 - 0.027 * Math.abs(i), 0.057], [0.012, 0.028, 0.012])
    })
    b.bar(log, [wx, 0.048, z], [wx, 1.097, z], 0.12, 0.06)
    b.cylinder(brass, [wx, 1.053, z], 0.326, 0.145, 0.163, 8)
    b.cylinder(iron, [wx, 1.152, z], 0.269, 0.313, 0.071, 8)
    g.sync.push((s, before) => {
      const solved = s.flags.seal || s.puzzle.seal === 3
      unlock(solved ? 3 : s.puzzle.seal || 0, !!before)
      seal.visible = !solved
    })
    g.states.lamp = (s) => {
      halo.visible = pool.visible = s === 'done'
      glass.material.color.set(s === 'done' ? 0x9cffff : 0x493f62)
    }
    g.states.lamp('inactive')
  }
}

export function lantern(b: Clay, l: Clay, p: V) {
  b.at(p, 0, 1, () => {
    b.cylinder(0x553733, [0, 0.285, 0], 0.05, 0.28, 0.21, 6)
    b.cylinder(0x463036, [0, -0.212, 0], 0.207, 0.14, 0.11, 6)
    b.cylinder(0x664126, [0, 0.021, 0], 0.193, 0.186, 0.046, 6)
    for (let j = 0; j < 6; j++) {
      const a = (j * TAU) / 6
      b.cylinder(0x45262d, [Math.sin(a) * 0.175, 0, Math.cos(a) * 0.175], 0.018, 0.018, 0.41, 5)
    }
  })
  l.cylinder(0xffe498, p, 0.181, 0.159, 0.389, 6)
}

function windowPane(b: Clay, l: Clay, x: number, y: number, z: number, w: number, h: number, arch = false) {
  b.box(log, [x, y, z], [w + 0.18, h + 0.17, 0.16])
  l.box(glow, [x, y, z + 0.09], [w, h, 0.044])
  if (arch) {
    b.cylinder(log, [x, y + h / 2, z], w * 0.5 + 0.09, w * 0.5 + 0.09, 0.16, 12, [pi / 2, 0, 0])
    l.cylinder(glow, [x, y + h / 2, z + 0.086], w * 0.5, w * 0.5, 0.044, 12, [pi / 2, 0, 0])
  }
  b.box(oak, [x, y - h * 0.5 - 0.092, z], [w + 0.36, 0.128, 0.31])
  b.box(oak, [x, y + 0.1, z + 0.14], [w, 0.054, 0.049])
  b.box(log, [x, y + (arch ? 0.11 : 0), z + 0.14], [0.047, h + (arch ? 0.25 : 0), 0.044])
}

export function cottage(
  g: Garden,
  x: number,
  z: number,
  angle: number,
  s: number,
  palette = 0,
  awning = false,
  door?: string
) {
  const b = g.land,
    l = g.lit
  const tiles = [
    [0x9a4132, 0xc45632, 0xb1492e, 0xcc6938],
    [0x34496c, 0x3b567c, 0x46638f, 0x405375],
    [0x356569, 0x387979, 0x3c8383, 0x396674]
  ][palette % 3]
  const floor = 0xdcb47f
  const world = (px: number, pz: number): [number, number] => [
    x + s * (px * Math.cos(angle) + pz * Math.sin(angle)),
    z + s * (pz * Math.cos(angle) - px * Math.sin(angle))
  ]
  const roof = (r: Clay) => {
    const pitch = Math.atan2(1.85, 2.94)
    for (const dir of [-1, 1]) {
      r.box(tiles[0], [0, 3.5, 1.47 * dir], [6.37, 0.23, 3.48], [pitch * dir, 0, 0])
      for (let row = 0; row < 8; row++)
        for (let col = 0; col < 14; col++) {
          const dz = 0.198 + 0.37 * row
          r.box(
            g.pick(tiles),
            [(col - 6.5) * 0.46, 4.55 - dz * 0.63 + g.rand() * 0.045, dz * dir],
            [0.451, 0.142, 0.52],
            [pitch * dir, 0.012 * (g.rand() - 0.5), 0]
          )
        }
      r.box(oak, [0, 2.61, 2.87 * dir], [6.5, 0.22, 0.24])
      for (let k = -5; k <= 5; k++) r.box(log, [k * 0.56, 2.46, 2.71 * dir], [0.134, 0.21, 0.656])
      for (const sign of [-1, 1])
        r.beam(log, [sign * 3.19, 2.53, dir * 3.09], [sign * 3.19, 4.54, 0], 0.17, 0.16)
    }
    r.bar(tiles[3], [-3.27, 4.6, 0], [3.27, 4.6, 0], 0.171, 0.171, 8)
  }
  b.at([x, 0, z], angle, s, () => {
    b.box(floor, [0, 1.39, 0], [5.5, 2.78, 4.8], undefined, 0.25)
    for (const dir of [-1, 1]) {
      b.tri(floor, [dir * 2.75, 2.68, dir * 2.5], [dir * 2.75, 4.48, 0], [dir * 2.75, 2.68, -dir * 2.5])
      b.box(log, [0, 2.64, dir * 2.4], [5.74, 0.21, 0.22])
      b.box(stone, [0, 0.21, dir * 2.41], [5.61, 0.42, 0.23])
      b.box(stone, [dir * 2.76, 0.21, 0], [0.22, 0.42, 4.94])
      for (let i = -3; i <= 3; i++)
        b.box(g.pick([0x747884, 0x868592, 0x858589]), [i * 0.82, 0.22, dir * 2.52], [0.785, 0.4, 0.18])
      for (const px of [-2.67, -0.96, 0.96, 2.67]) {
        b.box(log, [px, 1.51, dir * 2.42], [0.18, 2.31, 0.172])
        b.beam(oak, [px, 2.14, dir * 2.425], [px - Math.sign(px) * 0.46, 2.64, dir * 2.425], 0.115, 0.171)
      }
      b.box(log, [dir * 2.76, 2.64, 0], [0.15, 0.21, 4.85])
      b.box(log, [dir * 2.76, 2.3, 0], [0.15, 3.92, 0.16])
    }
    b.box(log, [0, 1.03, 2.419], [1.28, 2.05, 0.22])
    if (!door) {
      for (let i = -2; i <= 2; i++)
        b.box(i % 2 ? oak : 0x8c5131, [i * 0.211, 1.02, 2.556], [0.201, 1.9, 0.085])
      b.ball(0xe19c3b, [0.34, 0.92, 2.64], [0.068, 0.068, 0.068])
    } else {
      const [hx, hz] = world(-0.527, 2.614)
      const panel = part(g, door, [hx, 0, hz], (b) => {
        for (let i = 0; i < 5; i++)
          b.box(i % 2 ? oak : 0x8c5131, [i * 0.211 + 0.106, 1.02, 0], [0.208, 1.911, 0.106], undefined, 0.42)
        for (const y of [0.356, 1.592]) {
          b.box(iron, [0.234, y, 0.067], [0.532, 0.079, 0.044])
          b.cylinder(brass, [-0.013, y, 0.064], 0.042, 0.042, 0.207)
          for (const x of [0.12, 0.41]) b.bud(rimGold, [x, y, 0.103], [0.023, 0.022, 0.016])
        }
        b.box(iron, [0.882, 0.946, 0.071], [0.131, 0.297, 0.059])
        b.cylinder(brass, [0.882, 0.97, 0.106], 0.079, 0.081, 0.176, 8, [1.571, 0, 0])
      })
      const latch = part(g, door + 'Latch', [0.882, 0.97, 0.187], (b) => {
        b.bar(rimGold, [0, 0, 0], [-0.188, 0, 0], 0.034)
        b.ball(brass, [-0.188, 0, 0], [0.036, 0.053, 0.052])
      })
      panel.add(latch)
      panel.scale.setScalar(s)
      const [cx, cz] = world(0, 2.552)
      const crack = part(
        g,
        door + 'Light',
        [cx, 1.02 * s, cz],
        (b) => {
          b.at([0, 0, 0], 0, s, () => {
            b.box(0x904e32, [0, 0, 0], [1.031, 1.88, 0.016], undefined, 0.58)
            b.box(0xdb8445, [0, -0.692, 0.011], [1.036, 0.496, 0.012])
            for (let j = 0; j < 4; j++) b.box(0x9c542a, [0, -0.51 - j * 0.136, 0.017], [1.021, 0.014, 0.011])
            b.box(0x5c3631, [0.084, -0.317, 0.019], [0.896, 0.164, 0.016])
            b.box(0x603627, [0.149, 0.347, 0.016], [0.543, 0.726, 0.016])
            for (const i of [-1, 1])
              for (const j of [-1, 1])
                b.box(0xffcd7d, [0.15 + i * 0.114, 0.36 + j * 0.152, 0.03], [0.173, 0.254, 0.012])
          })
        },
        true
      )
      crack.rotation.y = angle
      const [lx, lz] = world(0.316, 2.873)
      const beam = g.glow([lx, 1.04 * s, lz], s * 3.432, 0.38)
      const swing = motion(g, 0.41, (t) => {
        const v = Math.max(0, (t - 0.21) / 0.79)
        panel.rotation.y = angle - 1.37 * v
        latch.rotation.z = Math.min(1, t * 4) * 0.551
        crack.visible = beam.visible = v > 0.011
        beam.scale.setScalar(s * 3.43 * v)
      })
      swing(0)
      g.doors[door] = (opening) => {
        swing(opening ? 0 : 1)
        swing(opening ? 1 : 0, true)
      }
    }
    b.box(0xa29684, [0, 0.095, 2.84], [1.74, 0.19, 0.67])
    roof(b)
    // Dormer facing the square.
    b.box(floor, [0, 3.25, 1.97], [1.55, 0.98, 1.27])
    b.tri(floor, [-0.776, 3.735, 2.603], [0.776, 3.735, 2.603], [0, 4.44, 2.603])
    for (const dir of [-1, 1]) {
      b.box(tiles[1], [dir * 0.47, 4, 2.09], [1.48, 0.177, 1.59], [0, 0, -0.753 * dir])
      b.box(log, [dir * 0.47, 4, 2.9], [1.48, 0.17, 0.101], [0, 0, -0.753 * dir])
      b.box(log, [dir * 0.76, 3.23, 2.6], [0.104, 1.01, 0.15])
    }
    b.box(stone, [1.94, 4.32, -0.85], [0.6, 2.12, 0.58])
    for (let i = 0; i < 4; i++)
      b.box(i % 2 ? 0x676572 : 0x837e84, [1.94, 4.51 + 0.315 * i, -0.85], [0.622, 0.295, 0.611])
    b.box(0xa4978c, [1.94, 5.5, -0.85], [0.771, 0.18, 0.771])
    b.box(0x45363d, [1.94, 5.594, -0.85], [0.582, 0.034, 0.584])
    for (const d of [-1, 1]) {
      // Lintel under the window and a shallow flower box.
      b.box(oak, [d * 1.81, 0.855, 2.63], [0.984, 0.251, 0.439])
      for (const side of [-1, 1]) b.box(log, [d * 1.81 + 0.348 * side, 0.83, 2.645], [0.048, 0.33, 0.47])
      for (let i = -3; i <= 3; i++) {
        b.bud(0x3b7132, [d * 1.81 + i * 0.125, 1.014, 2.63], [0.122, 0.183, 0.151])
        b.bud(i % 2 === 0 ? 0xffc142 : 0xdd5644, [d * 1.81 + i * 0.125, 1.104, 2.713], [0.067, 0.088, 0.081])
      }
      for (const i of [-1, 1]) {
        const sx = d * 1.81 + i * 0.583
        b.box(oak, [sx, 1.673, 2.518], [0.208, 1.21, 0.097])
        for (const y of [1.299, 2.081]) b.box(log, [sx, y, 2.562], [0.243, 0.088, 0.054])
      }
    }
    if (awning) {
      for (let i = -5; i <= 5; i++) {
        const color = i % 2 === 0 ? 0xeabb76 : 0xbd4240
        b.box(color, [i * 0.45, 2.36, 3.35], [0.449, 0.096, 1.72], [0.235, 0, 0])
        b.cylinder(color, [i * 0.45, 2.13, 4.18], 0.224, 0.224, 0.079, 12, [pi / 2, 0, 0])
      }
      for (const a of [-1, 1]) b.cylinder(log, [a * 2.35, 1.08, 4.03], 0.07, 0.089, 2.16)
    }
    l.at([x, 0, z], angle, s, () => {
      windowPane(b, l, 0, 3.32, 2.639, 0.65, 0.68, true)
      for (const dir of [-1, 1]) {
        windowPane(b, l, dir * 1.81, 1.54, 2.43, 0.68, 0.935, true)
        b.at([dir * 2.77, 0, 0], (pi / 2) * dir, 1, () =>
          l.at([dir * 2.77, 0, 0], (pi / 2) * dir, 1, () => {
            for (const dot of [-1, 1]) windowPane(b, l, dot * 1.24, 1.54, 0, 0.59, 0.876, true)
          })
        )
      }
    })
  })
  const [ax, az] = world(0, 3.15)
  g.light.put(ax, az, s * 4.4, s * 2.9, 0xff9437, 0.38)
  g.shade.put(x, z, s * 5.23, s * 4.7)
  for (const sign of [-1, 1]) {
    const [hx, hz] = world(1.81 * sign, 2.69)
    g.glow([hx, 1.57 * s, hz], 3.28 * s, 0.69)
    const [cx, cz] = world(2.26 * sign, 2.84)
    patch(g, cx, cz, 0.5 * s)
  }
}

export function gate(g: Garden, x: number, z: number, angle = 0) {
  const b = g.land
  b.at([x, 0, z], angle, 1, () => {
    for (const d of [-1, 1]) {
      b.box(log, [d * 1.93, 1.95, 0], [0.37, 3.9, 0.44])
      b.beam(oak, [d * 1.93, 2.31, 0], [d * 0.88, 3.47, 0], 0.22, 0.25)
      for (let j = 0; j < 3; j++)
        b.box(stone, [d * 1.93, j * 0.34 + 0.17, 0], [0.65 - j * 0.04, 0.32, 0.64 - j * 0.04])
      b.box(0xd39f4a, [d * 1.93, 1.05, 0], [0.5, 0.126, 0.51])
      b.beam(log, [d * 2.63, 3.6, 0], [0, 4.51, 0], 0.26, 0.44)
      b.box(0x553a31, [d * 1.36, 4.17, 0], [2.94, 0.18, 1.09], [0, 0, -d * 0.34])
      for (let i = 0; i < 8; i++)
        b.box(
          i % 2 ? 0x995036 : 0xb56340,
          [d * (0.19 + i * 0.36), 4.75 - 0.13 * i, 0],
          [0.355, 0.147, 1.22],
          [0, 0, -d * 0.34]
        )
    }
    b.box(log, [0, 3.52, 0], [5.05, 0.26, 0.39])
    b.box(oak, [0, 3.8, 0.06], [2.17, 0.75, 0.34])
    b.cylinder(0xfcc15a, [0, 3.84, 0.25], 0.246, 0.246, 0.092, 8, [pi / 2, 0, 0])
  })
  for (const d of [-1, 1]) {
    const a = x + Math.cos(angle) * d * 1.93,
      c = z - Math.sin(angle) * d * 1.93
    g.block(a, c, 0.54)
    patch(g, a, c + 0.33, 0.53)
  }
}

export function chest(g: Garden, id: string, x: number, z: number) {
  const b = g.land,
    c = new Clay()
  b.at([x, 0, z], 0, 1, () => {
    b.box(log, [0, 0.32, 0], [1.19, 0.55, 0.72])
    for (const sign of [-1, 1]) {
      b.box(0xb4652d, [0, 0.33 + 0.12 * sign, 0], [1.23, 0.19, 0.76])
      b.box(0xe4ae51, [0.443 * sign, 0.33, 0], [0.104, 0.61, 0.801])
      c.box(0xedb85d, [0.443 * sign, 0.118, 0.372], [0.106, 0.32, 0.799])
    }
    b.box(0xffc967, [0, 0.461, 0.4], [0.27, 0.215, 0.096])
    b.box(log, [0, 0.478, 0.451], [0.064, 0.101, 0.022])
    b.box(0x392634, [0, 0.6, 0], [0.991, 0.033, 0.57])
    c.box(0x9a5130, [0, 0.079, 0.37], [1.274, 0.21, 0.77])
    c.cylinder(0xb65b2c, [0, 0.062, 0.37], 0.38, 0.38, 1.19, 12, [0, 0, pi / 2])
  })
  const lid = c.mesh()
  lid.position.set(x, 0.57, z - 0.368)
  g.scene.add(lid)
  g.block(x, z, 0.83, 0.65)
  g.shade.put(x, z, 1.26, 1)
  g.states[id] = (s) => {
    lid.rotation.x = s === 'done' ? -1.48 : 0
  }
}

export function fence(g: Garden, x1: number, z1: number, x2: number, z2: number, n: number) {
  const b = g.land
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const x = x1 + t * (x2 - x1),
      z = z1 + t * (z2 - z1)
    b.bar(log, [x, 0, z], [x, 0.92 + g.rand() * 0.16, z], 0.094, 0.077)
    if (i % 2 === 0) patch(g, x, z + 0.14, 0.43)
  }
  for (const y of [0.39, 0.77]) b.beam(oak, [x1, y, z1], [x2, y, z2], 0.12, 0.1)
  g.block((x1 + x2) * 0.5, (z1 + z2) * 0.5, Math.abs(x2 - x1) * 0.5 + 0.34, Math.abs(z2 - z1) * 0.5 + 0.34)
}

function well(g: Garden, x: number, z: number) {
  const b = g.land
  for (let i = 0; i < 14; i++) {
    const a = (i * TAU) / 14
    for (let j = 0; j < 3; j++) {
      const t = a + j * 0.225
      b.box(
        j === 2 ? 0xb9ab92 : g.pick([0x827a6d, 0x8c897d, stone]),
        [x + Math.sin(t), j * 0.28 + 0.14, z + Math.cos(t)],
        [0.445, 0.268, j === 2 ? 0.34 : 0.28],
        [0, t, 0]
      )
    }
  }
  g.lit.cylinder(0x57d5d7, [x, 0.58, z], 0.96, 0.96, 0.03, 32)
  for (const d of [-1, 1]) {
    b.box(log, [x + d, 1.26, z], [0.143, 2.52, 0.178])
    for (let i = 0; i < 4; i++)
      for (let k = -4; k <= 4; k++) {
        b.box(
          i % 2 === 0 ? 0x374f74 : 0x445a7b,
          [x + k * 0.311, 2.76 - i * 0.183, z + d * (0.15 + i * 0.312)],
          [0.297, 0.134, 0.426],
          [d * 0.55, 0, 0]
        )
      }
    b.box(oak, [x, 2.06, z + d * 1.27], [2.96, 0.16, 0.15])
  }
  b.bar(oak, [x - 1.19, 1.8, z], [x + 1.19, 1.8, z], 0.071)
  b.bar(oak, [x, 1.87, z], [x, 0.36, z], 0.026)
  g.glow([x, 1, z], 2.1, 0.51, 0x43f6ed)
  g.block(x, z, 1.27, 1.27)
  g.shade.put(x, z, 2.31, 2.31)
}

export function towerSpire(g: Garden, x: number, y: number, z: number, s: number) {
  const b = g.land
  b.at([x, y, z], 0, s, () => {
    b.cylinder(0x9899a7, [0, 2.5, 0], 1.43, 1.77, 7, 8)
    for (let i = 0; i < 8; i++) {
      const a = (TAU * i) / 8,
        u = 1.52 * Math.cos(a),
        v = 1.52 * Math.sin(a)
      b.cylinder(0x9f9ca7, [u, 7, v], 0.23, 0.28, 2.5, 7)
      b.cylinder(0xc78c4a, [u, 6.23, v], 0.33, 0.33, 0.21, 7)
      b.cylinder(0xa28a8a, [u, 8.38, v], 0.21, 0.33, 1.29, 7)
    }
    b.cylinder(0x595d78, [0, 5.96, 0], 2.09, 2.01, 0.34, 8)
    b.cylinder(0x6c6474, [0, 8.29, 0], 1.93, 2.12, 0.39, 8)
    b.cylinder(0x394371, [0, 9.96, 0], 0.11, 2.32, 3.36, 8)
    b.cylinder(0xe3ab58, [0, 11.67, 0], 0.028, 0.225, 1.92, 8)
    g.lit.at([x, y, z], 0, s, () => {
      g.lit.cylinder(0xffb749, [0, 7, 0], 1.12, 1.28, 2.21, 8)
      for (let i = 0; i < 8; i++)
        g.lit.box(
          0xffc579,
          [Math.cos((i * TAU) / 8) * 1.66, 4, Math.sin((i * TAU) / 8) * 1.66],
          [0.27, 1.14, 0.27]
        )
    })
  })
  g.glow([x, y + 7 * s, z + 1.27 * s], 6 * s, 0.77)
}

export function village(g: Garden) {
  ground(g, [
    path(2, [0, 14], [0, 2], [1, -4], [0, -7], [0, -20]),
    path(1.36, [-7, 13.54], [-4, 13], [0, 12.41], [4, 13], [7.1, 13.54]),
    path(1.56, [-10, 4], [-5, 1], [1, 1], [8, -2]),
    path(1.32, [-9, -7], [-5, -4], [2, -4], [9, 5])
  ])
  for (const [x, z, a, s, c, id] of [
    [-7.7, -8, -0.04, 1.11, 0, 'shopDoor'],
    [7.6, -8.2, -0.13, 1.04, 1, 'elderDoor'],
    [-11.7, 0.43, 1, 0.9, 1, 'chimeDoor'],
    [11.84, 2.5, -1.12, 0.92, 0, 'bakerDoor'],
    [10.74, 13.92, -1.69, 0.96, 2, 'innDoor'],
    [-10.74, 13.92, 1.69, 0.94, 0, 'postDoor']
  ] as const) {
    cottage(g, x, z, a, s, c, z === -8, id)
    g.block(x, z, 3.43 * s, 3.1 * s)
  }
  gate(g, 0, -9.31)
  fence(g, -10, -10, -2.04, -10, 6)
  fence(g, 2.04, -10, 10, -10, 6)
  for (const d of [-1, 1]) {
    fence(g, d * 2.27, 9.8, d * 6.04, 9.8, 4)
    lamp(g, d * 2.28, 9.8, 2.28, -d)
    lamp(g, d * 6.56, 11.5, 2.45, -d)
    fence(g, d * 0.04, 16.42, d * 7.89, 16.42, 8)
    for (let i = 0; i < 7; i++) patch(g, d * (i + 0.55), 15.84, 0.42)
  }
  well(g, 5.94, 0.24)
  lamp(g, 2.84, 5.69, 2.46, -1, true)
  lamp(g, -3.71, -4.62)
  lamp(g, -7.78, 3.37, 2.42, 1)
  lamp(g, 2.58, -8.11, 2.4, -1)
  chest(g, 'vChest', -7.19, 7)
  for (const [x, z] of [
    [-3.65, 5.88],
    [7.28, 6.92],
    [-6, -1.24],
    [9, -3.75],
    [2.78, -6.14],
    [-2.67, -8.18]
  ]) {
    boulder(g, x, z, 0.66)
    patch(g, x + 0.45, z + 0.76, 0.8)
    g.block(x, z, 0.69)
  }
  for (let i = 0; i < 26; i++) {
    const a = (TAU * i) / 26
    g.land.box(
      g.pick([0xaf8871, 0xa28169, 0xbd9477]),
      [Math.sin(a) * 2.58, 0.003, Math.cos(a) * 2.58],
      [0.59, 0.023, 0.43],
      [0, a, 0]
    )
  }
  rim(g, 15, 17, 2)
}

export function title(g: Garden) {
  ground(g, [path(2.45, [0, 6], [1, 2], [2.5, -3], [0.3, -7], [2, -11], [0, -15], [0, -25])])
  for (const dir of [-1, 1]) {
    for (let i = 0; i < 31; i++) {
      const x = dir * (4.9 + g.rand() * 7.8),
        z = 3.5 - i * 0.89
      if (Math.abs(z + 6) < 3 && Math.abs(x) < 9) continue
      pine(g, x, z, 2.6 + g.rand() * 5.2)
      patch(g, x * 0.94, z, 1.07)
    }
    for (let j = 0; j < 21; j++) pine(g, dir * (4.8 + g.rand() * 27), g.rand() * 6 - 28, 3 + g.rand() * 5)
  }
  for (const [x, z, a, s, c] of [
    [-4.52, -6, 0.48, 1.05, 0],
    [7.83, -6.42, -0.47, 1.04, 1],
    [4.26, -13.86, -0.21, 0.79, 0],
    [-3.69, -12.35, 0.22, 0.94, 2],
    [-3, -19, 0.31, 0.79, 0]
  ])
    cottage(g, x, z, a, s, c)
  for (let i = 0; i < 22; i++) {
    const x = g.rand() * 22 - 5
    const y = 3.12 + g.rand() * 2
    const z = -27 + g.rand() * 3
    boulder(g, x, z, y + 0.64)
    pine(g, x, z, 2 + g.rand() * 3.8, y)
  }
  towerSpire(g, 9.89, 3, -27, 0.74)
  lamp(g, 3.84, 0.83, 2.51, -1)
  lamp(g, -0.32, -2.06, 2.17)
  lamp(g, 3.41, -6.9, 1.95, -1)
  lamp(g, -1.37, -10.84, 2.41)
  fence(g, -1.15, 0.14, -1.55, 5.43, 4)
  fence(g, 4.86, 0.24, 7.41, 2.95, 3)
  for (let i = 0; i < 36; i++) {
    const z = -3.1 + g.rand() * 7.9
    const x = g.rand() > 0.5 ? 4.45 + g.rand() * 1.72 - z * 0.075 : -g.rand() * 1.9 - z * 0.23
    if (i % 4 === 0) boulder(g, x, z, g.rand() * 0.57 + 0.48)
    patch(g, x, z, g.rand() * 0.65 + 0.34)
  }
  for (let i = 0; i < 80; i++) {
    const z = g.rand() * 5 - 1.4
    patch(
      g,
      g.rand() > 0.5 ? 4.12 + g.rand() * 1.3 - 0.14 * z : -0.17 + g.rand() * 1.12 - 0.39 * z,
      z,
      0.12 + g.rand() * 0.33
    )
  }
}
