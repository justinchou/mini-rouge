import { Clay, TAU } from './clay'
import { Garden, ground, path, patch, pine, boulder, river } from './land'
import { chest, lantern, lamp, cottage } from './village'
import { part, brass, rimGold, ink, iron, cable, gear } from './workshop'
import { wheel } from './mill'
import * as T from 'three'

const copper = 0xbf8040,
  sun = 0xfbc476,
  slate = 0x65637b,
  wood = 0x773b27
const pi = Math.PI
function mosaic(g: Garden, x: number, z: number, r: number, y = 0.011) {
  const b = g.land
  b.at([x, y, z], 0, r, () => {
    for (let i = 0; i < 16; i++) {
      const a = (TAU * i) / 16
      b.at([0, 0, 0], a, 1, () => {
        b.tri(
          i % 2 === 0 ? 0xd49843 : 0xdaae65,
          [-0.058, 0.002, 0.419],
          [0, 0.002, i % 2 ? 0.723 : 0.875],
          [0.063, 0.002, 0.419]
        )
      })
    }
    b.cylinder(0xecbb69, [0, 0.002, 0], 0.283, 0.283, 0.003, 26)
    for (const q of [0.346, 0.963, 1.031]) b.ring(0xeeae49, [0, 0, 0], q, 0.013, [pi / 2, 0, 0], 40)
  })
}

function columns(g: Garden, x: number, z: number, step: number, n: number, church: boolean, angle = 0) {
  const b = g.land
  const block = church ? 0x9b897f : 0x7e7a87,
    r = step / 2
  const h = 3.32
  const at = (i: number): [number, number] => [x + step * i * Math.cos(angle), z - step * i * Math.sin(angle)]
  for (let i = 0; i <= n; i++) {
    const [a, c] = at(i)
    b.at([a, 0, c], angle, 1, () => {
      b.cylinder(block, [0, 3.31, 0], 0.437, 0.5, 6.7, 8)
      b.box(slate, [0, 0.369, 0], [1.16, 0.78, 1.16])
      for (const k of [0.065, 0.821, 3.22, 3.47, 6.29]) {
        b.box(k === 3.47 || k === 0.821 ? copper : slate, [0, k, 0], [1.28, 0.127, 1.28])
      }
      b.box(slate, [0, 6.59, 0], [1.252, 0.69, 1.252])
      if (i === n) return
      for (let j = 0; j < 13; j++) {
        const rad = (pi * (j + 0.5)) / 13
        b.box(
          j % 2 === 0 ? block : slate,
          [r + r * Math.cos(rad), h + r * Math.sin(rad), 0],
          [0.76, r * 0.254, 0.86],
          [0, 0, rad]
        )
      }
      b.box(slate, [r, h + 1.29 + r, 0], [step, 1.841, 0.85])
      b.box(block, [r, h + 0.47 + r, 0], [step, 0.18, 1.14])
      b.box(slate, [r, 0.46, 0], [step, 0.92, 0.874])
      b.box(block, [r, 0.968, 0], [step, 0.167, 1.02])
      for (let j = 0; j < 4; j++) {
        const dx = ((j + 0.5) * step) / 4
        b.box(j % 2 ? block : slate, [dx, 0.473, 0.461], [step * 0.247, 0.687, 0.081], undefined, 0.392)
        b.box(copper, [dx, 0.811, 0.509], [step * 0.223, 0.051, 0.038])
      }
      for (const d of [-1, 1]) {
        b.bar(copper, [d * 0.282, 0.923, 0.264], [d * 0.281, 3.188, 0.263], 0.058)
        b.box(0x633f45, [d * 0.231, 1.34, 0.451], [0.214, 0.643, 0.082])
        b.bud(copper, [d * 0.231, 1.36, 0.496], [0.082, 0.242, 0.056])
      }
      if (church) {
        b.box(0x243054, [r, h * 0.71, -0.363], [step, h + 2.5, 0.27])
        b.cylinder(0x374668, [r, h, -0.357], r, r, 0.35, 24, [1.57, 0, 0])
      }
    })
    g.block(a, c, 0.89)
    g.shade.put(a, c, 2.17, 2.17)
    const hx = a + Math.sin(angle) * 0.646,
      hz = c + Math.cos(angle) * 0.646
    lantern(b, g.lit, [hx, 2.642, hz])
    g.glow([hx, 2.642, hz + 0.21], 2.84, 0.81)
    g.light.put(hx, hz, 3.31, 3.62, 0xfda650, 0.34)
  }
}

function rose(g: Garden, x: number, z: number, r: number, h = 2.71) {
  const b = g.land,
    l = g.lit
  b.at([x, h, z], 0, r, () =>
    l.at([x, h, z], 0, r, () => {
      b.ring(copper, [0, 0, 0], 1, 0.061, undefined, 28)
      l.cylinder(0x436799, [0, 0, -0.052], 0.994, 0.994, 0.069, 24, [pi / 2, 0, 0])
      for (let i = 0; i < 12; i++) {
        const a = (TAU * i) / 12
        l.ball(
          i % 2 === 0 ? 0xf89957 : 0xa598de,
          [0.615 * Math.sin(a), 0.615 * Math.cos(a), 0],
          [0.128, 0.299, 0.071],
          [0, 0, -a]
        )
        b.bar(
          0xd29447,
          [0.232 * Math.sin(a + 0.26), 0.232 * Math.cos(a + 0.26), 0.009],
          [Math.sin(a + 0.26), Math.cos(a + 0.26), 0.009],
          0.02
        )
      }
      b.ring(0x875543, [0, 0, 0.03], 0.236, 0.035)
      l.cylinder(0xffcc79, [0, 0, 0.026], 0.224, 0.224, 0.041, 16, [pi / 2, 0, 0])
    })
  )
  g.glow([x, h, z + 0.12], r * 3, 0.45, 0xfdb76d)
}

function brassBell(g: Garden, x: number, y: number, z: number, r: number) {
  const b = g.land
  b.at([x, y, z], 0, r, () => {
    b.cylinder(copper, [0, 0.13, 0], 0.543, 0.786, 0.243, 18)
    b.cylinder(copper, [0, 0.584, 0], 0.429, 0.56, 0.723, 18)
    b.ball(copper, [0, 0.892, 0], [0.441, 0.291, 0.441])
    b.ring(sun, [0, 0.046, 0], 0.75, 0.043, [pi / 2, 0, 0])
    b.ring(sun, [0, 0.229, 0], 0.548, 0.031, [pi / 2, 0, 0])
    b.ring(copper, [0, 1.24, 0], 0.144, 0.054)
    b.ball(0x704029, [0, -0.029, 0], [0.147, 0.227, 0.148])
  })
}

function candle(g: Garden, x: number, z: number, h = 1.6) {
  g.land.cylinder(copper, [x, h * 0.4, z], 0.049, 0.086, h * 0.8)
  g.land.cylinder(copper, [x, 0.064, z], 0.177, 0.284, 0.125)
  g.land.cylinder(copper, [x, h * 0.8, z], 0.273, 0.069, 0.147)
  g.land.cylinder(0xf8cf91, [x, h * 0.9, z], 0.119, 0.127, h * 0.2)
  g.lit.ball(0xffe68e, [x, h + 0.127, z], [0.076, 0.154, 0.071], [0.22, 0, 0.05])
  g.glow([x, h + 0.108, z], 1.52)
  g.light.put(x, z, 2, 2, 0xefa04a, 0.23)
}

function floor(g: Garden, r: number, carpet: boolean) {
  const b = g.land
  const n = Math.ceil(r)
  b.box(0x4c485e, [0, -0.19, 0], [r * 2, 0.31, r * 2])
  for (let i = -n; i < n; i++)
    for (let j = -n; j < n; j++)
      b.box(
        g.pick([0x787489, 0x706c82, 0x7a7384, 0x767282]),
        [i + 0.5, -0.081, j + 0.5],
        [0.989, 0.16, 0.989]
      )
  if (carpet) {
    b.box(0x993b41, [0, 0.002, 0], [3.05, 0.009, 2 * r])
    for (let d of [-1, 1])
      for (const k of [1.31, 1.388]) b.box(0xeab06c, [d * k, 0.012, 0], [0.035, 0.002, r * 2])
  }
  for (let i = 0; i < 104; i++) {
    const x = Math.floor((g.rand() - 0.5) * r * 1.84)
    const z = Math.floor((g.rand() - 0.5) * r * 1.84)
    if (!carpet || Math.abs(x) > 2) {
      b.tri(0x514c64, [x, 0.001, z], [x + 0.054, 0.001, z], [x, 0.001, z + 0.117])
      b.tri(0xa09bae, [x + 0.033, 0.002, z], [x + 0.277, 0.002, z], [x + 0.131, 0.002, z + 0.011])
    }
  }
}

function stairs(g: Garden, r: number) {
  const b = g.land
  for (const d of [-1, 1]) {
    b.box(slate, [d * (r + 2.125) * 0.5, 0.32, r - 0.52], [r - 2.125, 0.64, 0.62])
    b.box(copper, [d * (r + 2.125) * 0.5, 0.651, r - 0.52], [r - 2.125, 0.065, 0.74])
    for (let i = 0; i < 5; i++) {
      const x = d * (2.4 + i * 2.36)
      b.box(slate, [x, 0.61, r - 0.52], [0.74, 1.22, 0.86])
      b.box(copper, [x, 1.21, r - 0.52], [0.83, 0.084, 0.98])
    }
    candle(g, d * 2.4, r - 0.52, 1.84)
  }
  for (let i = 0; i < 19; i++) {
    const z = r + 0.24 + i * 0.48
    b.box(slate, [0, -0.16 - i * 0.186, z], [4.16, 0.295, 0.49])
    b.box(0x9b91a2, [0, -0.052 - i * 0.186, z + 0.188], [4.19, 0.083, 0.131])
  }
}

export function church(g: Garden) {
  floor(g, 13, true)
  stairs(g, 13)
  columns(g, -12, -11.71, 4, 6, true)
  for (let i = -2; i < 4; i++) rose(g, -2 + 4 * i, -11.53, 1.28, 3.44)
  for (const d of [-1, 1]) columns(g, d * 11.4, d * 12, 4, 6, true, (d * pi) / 2)
  const b = g.land
  for (const d of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      const x = d * 4.32,
        z = 1.01 + j * 2.46
      b.box(wood, [x, 0.527, z], [3.91, 0.17, 0.735])
      b.box(wood, [x, 0.813, z + 0.317], [3.91, 0.678, 0.124])
      for (const side of [-1, 1]) b.box(0x522c25, [x + side * 1.71, 0.461, z], [0.19, 0.873, 0.763])
      g.block(x, z, 2.19, 0.68)
      g.shade.put(x, z, 3.279, 1.056)
      if (j % 2 === 0) candle(g, x - d * 2.04, z, 1.31)
    }
  }
  for (let i = -8; i <= 8; i++) {
    const h = 2.49 + 1.28 * Math.cos(i * 0.866) + Math.abs(i) * 0.216
    b.cylinder(i % 2 ? 0xc5935c : 0xdbaf75, [i * 0.293, h * 0.5 + 0.68, -9.73], 0.13, 0.149, h, 10)
    b.cylinder(0x68525a, [i * 0.293, h + 0.706, -9.73], 0.106, 0.108, 0.017, 10)
    b.box(0x392b36, [i * 0.293, 1.436, -9.58], [0.119, 0.333, 0.041])
  }
  b.box(wood, [0, 0.501, -9.416], [5.36, 1.01, 1.68])
  b.box(0x461e1b, [0, 0.876, -8.4], [3.6, 0.145, 0.69])
  for (let i = -13; i <= 13; i++) {
    b.box(0xf7d691, [i * 0.128, 0.957, -8.4], [0.122, 0.051, 0.517])
    if (i % 3 !== 0) b.box(0x251e29, [0.063 + i * 0.128, 1.014, -8.512], [0.079, 0.056, 0.284])
  }
  g.block(0, -9.416, 2.81, 1.46)
  const tune = new Clay()
  for (const i of [-6, -3, 3, 6]) {
    tune.box(0xffdc7e, [i * 0.128, 0.99, -8.25], [0.119, 0.031, 0.223])
    tune.rock(0xfbe27c, [i * 0.128, 1.397, -9.473], [0.11, 0.159, 0.059])
  }
  const keys = tune.mesh(true),
    light = g.glow([0, 1.2, -8.36], 3.72, 0.68, 0xffba3f)
  g.scene.add(keys)
  g.states.organ = (s) => {
    light.visible = keys.visible = s === 'done'
  }
  g.states.organ('inactive')
  const bellows = part(g, 'Bellows', [0, 1.097, -9.193], (b) => {
    for (let k = 0; k < 8; k++)
      b.box(k % 2 ? ink : 0xa85938, [0, 0.054 * k, 0], [2.774, 0.059, k % 2 ? 0.376 : 0.303])
  })
  const wind = part(g, 'Valve', [0, 1.073, -8.31], (b) => b.box(rimGold, [0, 0, 0], [0.171, 0.061, 0.57]))
  let pulse = 1
  g.sync.push((s, before, action) => {
    if (before?.panel?.point === 'organ' && action?.type === 'choose') {
      pulse = 0
      wind.position.x = (Number(action.id) - 1) * 0.768
    }
  })
  g.ticks.push((_, dt) => {
    pulse = Math.min(1, pulse + dt * 1.922)
    bellows.scale.y = 1 - 0.521 * Math.sin(pulse * Math.PI)
    wind.visible = pulse < 1
    wind.position.y = 1.074 - 0.069 * Math.sin(pulse * Math.PI)
  })
  for (let j = 0; j < 3; j++) {
    const x = (j - 1) * 0.768
    b.cylinder(iron, [x, 1.841, -9.035], 0.331, 0.308, 0.165, 12, [1.571, 0, 0])
    b.ring(brass, [x, 1.841, -8.941], 0.312, 0.029)
    if (j === 0)
      for (let k = 0; k < 4; k++) {
        const t = k * pi * 0.5
        b.bud(
          rimGold,
          [x + 0.12 * Math.sin(t), 1.841 + 0.12 * Math.cos(t), -8.896],
          [0.057, 0.152, 0.037],
          [0, 0, -t]
        )
      }
    if (j === 1 || j === 2) {
      b.cylinder(rimGold, [x, 1.84, -8.906], 0.2, 0.195, 0.047, 18, [1.571, 0, 0])
      if (j === 1) b.cylinder(iron, [x + 0.084, 1.879, -8.855], 0.168, 0.168, 0.047, 18, [1.571, 0, 0])
      else
        for (let k = 0; k < 8; k++)
          b.bud(
            brass,
            [x + 0.246 * Math.cos(k * 0.785), 1.841 + 0.246 * Math.sin(k * 0.785), -8.888],
            [0.036, 0.036, 0.039]
          )
    }
  }
  const sunNote = part(g, 'RestNote', [-7.421, 1.523, -1.456], (b) => {
    for (let i = -2; i <= 2; i++) {
      if (i !== 1) b.bud(ink, [i * 0.084, 0, 0], [0.039, 0.021, 0.027])
      else b.ring(brass, [0.084, 0, 0], 0.032, 0.012, [1.571, 0, 0])
    }
  })
  sunNote.rotation.x = 0.31
  g.sync.push((s) => {
    sunNote.visible = !!s.journey?.story
  })
  for (const d of [-1, 1]) candle(g, d * 2.14, -8.72, 1.612)
  b.cylinder(wood, [-7.73, 0.67, -1.44], 0.077, 0.186, 1.322, 8)
  b.box(wood, [-7.73, 1.27, -1.44], [1.53, 0.19, 1.013], [0.34, 0, 0])
  for (const d of [-1, 1]) {
    b.box(0xd5b476, [-7.73 + d * 0.34, 1.396, -1.433], [0.677, 0.101, 0.92], [0.34, 0, d * 0.051])
    for (let i = 0; i < 5; i++)
      b.box(
        0x623828,
        [-7.73 + d * 0.35, 1.552 - i * 0.037, -1.667 + i * 0.104],
        [0.459, 0.022, 0.011],
        [0.34, 0, 0]
      )
  }
  g.block(-7.73, -1.44, 0.85)
  for (const d of [-1, 1]) b.box(wood, [8.25 + d, 1.36, 3.21], [0.187, 2.692, 0.212])
  b.box(wood, [8.25, 2.651, 3.21], [2.77, 0.256, 0.269])
  brassBell(g, 8.25, 1.364, 3.21, 0.96)
  g.block(8.25, 3.21, 1.24, 0.49)
  for (let i = 0; i < 5; i++)
    candle(g, -8.06 + Math.sin(i) * 0.52, 6.31 + Math.cos(i) * 0.41, 1.33 + 0.23 * Math.cos(i))
  chest(g, 'cChest', 8.21, -7.76)
  mosaic(g, 0, -3.5, 1.98)
  return (x: number, z: number) => Math.abs(x) < 10.43 && z < 11.74 && z > -10.65 && g.free(x, z)
}

export function tower(g: Garden) {
  floor(g, 14, false)
  stairs(g, 14)
  columns(g, -13, -12.99, 5.2, 5, false)
  for (const d of [-1, 1]) {
    columns(g, d * 12.8, d * 12, 4.8, 5, false, (d * pi) / 2)
    for (let j = -1; j < 2; j++) {
      const x = 6.17 * d,
        z = j * 6.97
      const b = g.land
      b.cylinder(0x725d70, [x, 0.385, z], 0.892, 1.086, 0.731, 8)
      b.cylinder(slate, [x, 2.64, z], 0.46, 0.674, 4.22, 8)
      b.cylinder(copper, [x, 0.746, z], 0.762, 0.867, 0.16, 8)
      b.cylinder(copper, [x, 4.61, z], 0.684, 0.594, 0.24, 8)
      b.cylinder(slate, [x, 5.02, z], 1.032, 0.772, 0.688, 8)
      g.block(x, z, 1.19)
      lantern(b, g.lit, [x, 2.31, z + 0.626])
      g.glow([x, 2.31, z + 0.786], 2.41)
      g.shade.put(x, z, 2.4, 2.4)
    }
  }
  for (let i = 0; i < 24; i++) {
    const rad = (i * TAU) / 24
    g.land.box(0xb38d58, [Math.cos(rad) * 10, 0.013, Math.sin(rad) * 10], [0.64, 0.031, 0.118], [0, -rad, 0])
  }
  mosaic(g, 0, 0, 3.852)
  for (let i = 0; i < 8; i++) {
    const z = -12.2 + i * 0.69
    for (const x of [-3.46, 3.46]) {
      g.land.box(copper, [x, 0.046, z], [0.573, 0.101, 0.493])
      candle(g, x, z, 1.01 + 0.167 * i)
    }
  }
  for (const [x, z] of [
    [-9, 2],
    [9, -3.3]
  ]) {
    g.land.cylinder(0x667695, [x, 0.484, z], 0.633, 0.977, 0.956, 8)
    g.land.cylinder(copper, [x, 0.941, z], 0.738, 0.777, 0.19, 8)
    const crystal = new Clay()
    const lights: ReturnType<Garden['glow']>[] = []
    const star = x < 0
    if (star) {
      for (let i = 0; i < 3; i++) {
        const color = [0xffbb4b, 0xf8eeff, 0x62ceff][i]
        const dx = x + 0.626 * (i - 1),
          y = i === 1 ? 2.26 : 1.79
        g.land.bar(copper, [x + 0.37 * (i - 1), 1, z], [dx, y - 0.257, z], 0.072)
        g.land.ring(copper, [dx, y, z], 0.306, 0.034)
        crystal.rock(color, [dx, y, z], [0.206, 0.223, 0.185])
        lights.push(g.glow([dx, y, z + 0.193], 1.81, 0.82, color))
      }
    } else {
      crystal.rock(0xfcb960, [x, 1.776, z], [0.41, 0.659, 0.411])
      lights.push(g.glow([x, 1.79, z + 0.328], 2.38, 0.69, 0xffc473))
    }
    const gem = crystal.mesh(true),
      id = star ? 'star' : 'echo'
    g.scene.add(gem)
    g.states[id] = (s) => {
      for (const light of lights) light.visible = s === 'done'
      gem.material.color.set(s === 'done' ? 0xffffff : 0x6c74bc)
    }
    g.states[id]('inactive')
    if (star) {
      const pools = lights.map((_, i) => {
        const pool = new T.PointLight([0xffad36, 0xdacfff, 0x53cbff][i], 0, 3.183)
        pool.position.set(x + 0.643 * (i - 1), 1.341, z + 0.631)
        g.scene.add(pool)
        return pool
      })
      g.sync.push((s) => {
        const n = s.flags.star ? 3 : s.puzzle.star || 0
        pools.forEach((lamp, i) => {
          lamp.intensity = i < n ? 2.11 : 0
          lights[i].visible = i < n
        })
      })
    }
    g.block(x, z, 1.08)
  }
  chest(g, 'tChest', -9.75, -9.92)
  const straps = part(g, 'DroppedRestraints', [0.044, 0.061, -9.211], (b) => {
    b.ring(0x953325, [0, 0, 0], 0.554, 0.036, [1.571, 0, 0])
    b.ring(brass, [0.654, 0, 0.391], 0.174, 0.043, [1.571, 0, 0])
    b.box(iron, [0.843, 0, 0.376], [0.192, 0.079, 0.138])
  })
  g.sync.push((s) => {
    straps.visible = !!s.flags.dawn
  })
  return (x: number, z: number) => Math.abs(x) <= 11.73 && Math.abs(z) < 11.97 && g.free(x, z)
}

export function arena(g: Garden, map: string) {
  if (map === 'tower' || map === 'church') {
    floor(g, 12, false)
    mosaic(g, 0, 0, 2.25)
    const chapel = map === 'church'
    const light = new T.PointLight(chapel ? 0xffbd7f : 0xff9a47, 4.34, 6)
    light.position.set(-0.432, 2.672, 2.395)
    g.scene.add(light)
    if (!chapel) {
      for (const d of [-1, 1]) {
        gear(g.land, 5.92 * d, 1.74, -5.154, 0.662)
        cable(g.land, [d * 5.844, 2.231, -5.261], [d * 3.147, 5.362, -5.641], 0.041, 0.287)
        for (let j = 0; j < 4; j++) {
          g.land.box(
            j % 2 ? 0x852d34 : 0x9c3938,
            [d * (3.152 + j * 0.231), 3.514, -5.471 + (j % 2) * 0.04],
            [0.23, 2.138, 0.069]
          )
          g.land.box(brass, [d * (3.152 + j * 0.231), 2.578, -5.381], [0.239, 0.086, 0.056])
        }
      }
    }
    columns(g, -10, -5.7, 4, 5, chapel)
    if (chapel) for (let i = -2; i < 3; i++) rose(g, 4 * i, -5.61, 1.25, 3.341)
    for (const d of [-1, 1]) {
      columns(g, d * 8.14, d * 5.47, 3.65, 3, chapel, (d * pi) / 2)
      for (let j = 0; j < 4; j++) candle(g, d * (4.24 + 0.43 * j), -4.12 + 0.26 * j, 1.34 + 0.11 * j)
    }
  } else {
    const race = map === 'mill'
    ground(g, [path(5.15, [-2, 0], [2, 0.001])], 'grass', [-16, 16, race ? -5.85 : -15, 14])
    if (map === 'village') cottage(g, -4.49, -9.29, 0.33, 1.24, 0)
    if (race) {
      ground(g, [], 'grass', [-16, 16, -17, -9.75])
      river(g, 0, -7.8, 32, 4.03)
      cottage(g, -4.49, -13.41, 0.12, 1.07, 0)
      wheel(g, 3.61, -7.8, true)
    }
    for (const d of [-1, 1]) {
      lamp(g, race && d > 0 ? 5.89 : d * 5, -3.721, 2.62, -d)
      for (let i = 0; i < 12; i++) {
        const x = d * (i * 0.77 + 1.61),
          z = -5.68 + Math.abs(x) * 0.112
        const height = race && x > 0 && x < 5.78 ? 0.11 : 1
        if (i % 3 === 1) boulder(g, x, z, (0.48 + g.rand()) * height)
        patch(g, x + 0.2, z + 0.18, (g.rand() + 0.58) * height)
      }
      for (let i = 0; i < 22; i++) {
        const x = d * (5.78 + g.rand() * 7.2),
          z = g.rand() * 12 - 9
        if (!race || z > -5.2) pine(g, x, z, 3.12 + g.rand() * 4.86)
      }
    }
    for (let i = 0; i < 34; i++)
      pine(g, (g.rand() - 0.5) * 25, (race ? -14 : -6.84) - g.rand() * 7, 2.65 + g.rand() * 5.43)
  }
}
