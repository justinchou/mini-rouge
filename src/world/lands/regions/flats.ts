import * as T from 'three'
import { roaming } from '../../../../shared/lands/salt'
import { Clay, TAU, type V } from '../../clay'
import type { Garden } from '../../land'
import { part, brass, bronze, cable, ink, iron, oak, paper, rimGold } from '../../workshop'
import { drive, flat, light, post, sail, scarlet, sides, teal } from './craft'

export const cloth = 0x5f88a2,
  sandstone = 0xc98c68

export function crystal(b: Clay, p: V, size: number) {
  b.at(p, 0, size, () => {
    for (let i = -2; i <= 2; i++) {
      const c = i % 2 ? 0xaff3ed : 0x7edcdd
      const tip: V = [i * 0.271, 1.038 - Math.abs(i) * 0.224, (i % 2) * 0.17]
      b.bar(c, [i * 0.117, -0.059, 0], tip, 0.193, 0.173, 6)
      b.bar(0xfafbd7, tip, [i * 0.316, tip[1] + 0.206, tip[2]], 0.176, 0.003, 6)
    }
  })
}

export function flats(g: Garden, battle: boolean) {
  light(g, 0xcecaea, 0xffc882, 0xe79398, 0xc27d73, 0.017, 0.85)
  const sky = g.scene.getObjectByName('Sky') as T.HemisphereLight
  const sun = g.scene.getObjectByName('Key') as T.DirectionalLight
  const rim = g.scene.getObjectByName('Rim') as T.DirectionalLight
  const horizon = g.scene.getObjectByName('Horizon') as T.Mesh<T.BufferGeometry, T.ShaderMaterial>
  const wash = [0xffc97e, 0xf28d86, 0xa9b4ff].map((c) => new T.Color(c))
  const clouds = [0xffb48b, 0xc48099, 0x55568e].map((c) => new T.Color(c))
  const sheen = [0xdff2ff, 0xc9bbea, 0x7c86dd].map((c) => new T.Color(c))
  drive(
    g,
    (s) => (s.flags.saltShade || s.battle?.id === 'saltWind' ? 2 : s.flags.saltFoot ? 1 : 0),
    (t) => {
      const step = t >= 1 ? 1 : 0
      sun.color.copy(wash[step]).lerp(wash[step + 1], t - step)
      sun.intensity = 1.97 - 0.488 * t
      sky.color.copy(sheen[step]).lerp(sheen[step + 1], t - step)
      sky.intensity = 1.18 - 0.138 * t
      rim.color.setHex(0xffac82).lerp(new T.Color(0xc777ac), t * 0.5)
      g.scene.fog!.color.copy(clouds[step]).lerp(clouds[step + 1], t - step)
      horizon.material.uniforms.morning.value = 1 - t * 0.5
    },
    1.79
  )
  // 六边盐壳同一顶点共用偏移量，每块内圈抬高形成结晶边缘。
  const b = g.land
  b.box(0xb1978e, [0, -0.19, 0], [68, 0.29, 65])
  const amplitude = battle ? 12 : 18
  for (let j = -amplitude; j <= amplitude; j++)
    for (let i = -amplitude; i <= amplitude; i++) {
      const x = 1.27 * i,
        z = 1.466 * (j + (i % 2) * 0.5)
      if (Math.abs(x) > 21 || Math.abs(z) > 23) continue
      const center: V = [x, 0.009, z]
      const c = g.pick([0xc9c4c4, 0xe9e3d7, 0xc8babb, 0xe4dace, 0xede1d7])
      function corner(q: number, s: number, y: number): V {
        const a = (TAU * q) / 6,
          u = x + 0.847 * Math.cos(a),
          v = z + 0.847 * Math.sin(a)
        return [
          x + (u - x + 0.256 * Math.sin(u * 4.2 + v * 7.9) + 0.197 * Math.cos(1.63 * v)) * s,
          y,
          z + (v - z + 0.254 * Math.sin(v * 4.1 + u * 3.2) + 0.271 * Math.cos(0.91 * u)) * s
        ]
      }
      for (let k = 0; k < 6; k++) {
        const p = corner(k, 1, -0.026),
          q = corner(k + 1, 1, -0.026)
        const r = corner(k, 0.963, 0.012),
          s = corner(k + 1, 0.963, 0.012)
        b.tri(c, center, s, r, [1, 1.06, 0.969])
        b.tri(c, r, s, p, [1.15, 1.153, 0.758])
        b.tri(c, s, q, p, [1.154, 0.69, 0.777])
      }
    }
  for (let i = 0; i < 53; i++) {
    const north = i < 21
    const x = north ? (i - 10) * 2.76 : (i % 2 ? 1 : -1) * (15.34 + g.rand() * 5.73)
    const z = north ? -21.64 - g.rand() * 6.82 : i - 37
    const h = g.rand() * 5 + 1.12
    for (let j = 0; j < 5; j++) {
      const r = 3.06 - j * 0.349 + (j % 2 ? 0 : 0.19)
      b.cylinder(
        [0xb67668, 0xc68b71, 0xa45646, 0xc48268, 0xd8b397][j],
        [x, h * 0.218 * (j + 0.49), z],
        r - 0.227,
        r,
        h * 0.246,
        8,
        [0.076, g.rand() * 0.17, 0.113]
      )
    }
    if (i % 2 === 0) crystal(b, [x * 0.856, 0, z], 0.63 + g.rand() * 1.628)
  }
  const gusts = part(g, '盐尘', [0, 0.095, 0], (v) => {
    for (let i = 0; i < 136; i++)
      v.bud(
        0xf8d8ba,
        [(g.rand() - 0.5) * 43, g.rand() * 0.395, g.rand() * 36 - 18],
        [g.rand() * 0.749, 0.014, 0.033]
      )
  })
  g.sync.push((s) => {
    gusts.visible = s.entry !== 'saltLan'
  })
  g.ticks.push((t) => {
    gusts.position.x = 6 * Math.sin(t * 0.724) + Math.sin(t * 2.184)
  })
}

// 圆顶织物按母线拼缝，折边下露出一圈蓝绳。门帘垂到地面，桩脚露在下摆外。
export function canopy(b: Clay, x: number, z: number, c: number, spin = 0, size = 1) {
  b.at([x, 0, z], spin, size, () => {
    const n = 16
    function polar(i: number, r: number, y: number): V {
      return [Math.sin((i * TAU) / n) * r, y, Math.cos((i * TAU) / n) * r]
    }
    const row = (j: number, i: number) =>
      polar(i, [1.406, 1.131, 0.794, 0.364][j], [0, 1.316, 1.709, 1.985][j])
    b.cylinder(ink, [0, 0.79, 0], 0.906, 1.294, 1.573, 16)
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 3; k++) {
        if (k === 0 && (i === 0 || i === 15)) continue
        const p = row(k, i),
          q = row(k, i + 1),
          r = row(k + 1, i),
          s = row(k + 1, i + 1)
        const color = k === 0 ? 0xebc88c : i % 2 ? c : 0xecd8ad
        b.tri(color, p, q, r, [0.733, 0.791, 1.092])
        b.tri(color, r, q, s, [1.092, 0.791, 0.963])
        if (i % 2 === 1) b.bar(bronze, p, r, 0.023)
      }
      b.bar(c, row(1, i), row(1, i + 1), 0.087)
      if (i === 0 || i === 15) continue
      b.bar(c, polar(i, 1.373, 0.212), polar(i + 1, 1.373, 0.212), 0.079)
      b.tri(c, polar(i, 1.157, 1.318), polar(i + 1, 1.157, 1.318), polar(i + 0.5, 1.22, 0.918))
      b.bud(brass, polar(i + 0.5, 1.227, 0.916), [0.065, 0.117, 0.061])
    }
    b.cylinder(bronze, [0, 2.037, 0], 0.169, 0.392, 0.166, 12)
    b.cylinder(ink, [0, 2.196, 0], 0.081, 0.146, 0.196)
    for (const d of sides) {
      sail(
        b,
        [d * 0.396, 0.017, 1.391],
        [d * 0.597, 0.017, 1.35],
        [d * 0.049, 1.288, 1.091],
        [d * 0.464, 1.288, 1.111],
        c,
        0.064
      )
      for (const e of sides) {
        cable(b, [d * 0.771, 1.281, e * 0.789], [d * 1.265, 0.179, e * 1.064], 0.029, 0.052, 7)
        post(b, d * 1.265, e * 1.064, 0.264, 0.069)
      }
    }
  })
}

export function cup(b: Clay, p: V, c: number, r = 1) {
  b.at(p, 0, r, () => {
    b.cylinder(c, [0, 0.164, 0], 0.165, 0.153, 0.315, 14)
    b.ring(brass, [0, 0.32, 0], 0.164, 0.014, flat, 14)
    b.cylinder(0x519999, [0, 0.324, 0], 0.144, 0.144, 0.008, 14)
    b.ring(0xf8ca76, [0.191, 0.184, 0], 0.096, 0.032)
    b.box(paper, [0, 0.144, 0.159], [0.107, 0.117, 0.016], [0, 0, 0.785])
  })
}

export function traces(b: Clay, x: number, z: number, flatPair: boolean) {
  for (const d of sides) {
    for (const e of sides) b.cylinder(ink, [x + d * 1.23, 0.031, z + e * 0.916], 0.119, 0.101, 0.049, 9)
    if (flatPair) b.box(ink, [x + 1.56, 0.032, z + 0.411 * d], [0.099, 0.043, 0.272])
    else b.cylinder(ink, [x + 1.56, 0.031, z + 0.411 * d], 0.119, 0.102, 0.047, 9)
  }
}

export function disappearing(g: Garden, name: string, x: number, z: number, draw: (b: Clay) => void) {
  const obj = part(g, name, [x, 0, z], draw)
  drive(
    g,
    roaming,
    (t) => {
      obj.scale.y = 1 - 0.98 * t
      obj.visible = t < 0.99
    },
    0.874
  )
  return obj
}

export function flask(b: Clay, p: V) {
  b.at(p, 0, 1, () => {
    b.ball(0xa85236, [0, 0, 0], [0.307, 0.374, 0.147])
    b.cylinder(ink, [0, 0.389, 0], 0.122, 0.11, 0.194)
    cable(b, [-0.26, 0.167, 0], [0, 0.592, 0], 0.024, 0.055, 6)
    b.ring(rimGold, [0, 0.551, 0], 0.079, 0.014)
    for (const d of sides) b.beam(paper, [d * 0.126, 0.081, 0.16], [-d * 0.095, -0.116, 0.15], 0.028)
  })
}

export function drift(g: Garden, battle: boolean) {
  const b = g.land
  // 壳缘被风拆散，砂脊在木桩和车轮的背面变浅。
  const edge = battle ? 5.91 : 12.175
  for (let j = 0; j < (battle ? 86 : 225); j++) {
    const x = g.rand() * 2 * edge - edge
    const z = g.rand() * (battle ? 13 : 35) - (battle ? 7 : 17)
    if (!battle && x < -2 && z < -9) continue
    const r = 0.311 + 0.713 * g.rand()
    const c = g.pick([0xf2d8b9, 0xecd6c7, 0xefd5c3, 0xf9efda, 0xdcd5db])
    if (
      Math.abs(x) > edge - 1.379 ||
      Math.abs(z) > edge * 1.3 ||
      (!battle && Math.abs(Math.abs(x) - 5.349) < 0.61)
    ) {
      b.rock(c, [x, 0.021, z], [1.671 * r, 0.131 * r, 0.548 * r], [0.039, 0.271 * g.rand(), 0.048])
      for (let i = 0; i < 6; i++)
        b.bud(c, [x - r + g.rand() * 2 * r, 0.091, z + g.rand() * 0.721], [r * 0.244, r * 0.092, r * 0.166])
      if (j % 3 === 1) crystal(b, [x, 0.071, z], 0.237 + g.rand() * 0.362)
    }
    for (let i = 0; i < 6; i++) {
      const h = 0.037 + g.rand() * 0.071
      b.bud(
        c,
        [x + (g.rand() - 0.5) * 1.471, 0.027, z + (g.rand() - 0.5) * 0.53],
        [h * 1.59, h * 0.543, h],
        [0, g.rand() * 0.7, 0.151]
      )
    }
  }
  if (battle) return
  for (let k = 0; k < 9; k++) {
    const x = (k % 2 ? 1 : -1) * (1 + g.rand() * 10),
      z = g.rand() * 14 - 1
    let u = x,
      v = z
    for (let j = 0; j < 11; j++) {
      const next = u + 0.19 + g.rand() * 0.384,
        nz = v + (g.rand() - 0.5) * 0.482
      b.beam(0x886951, [u, 0.022, v], [next, 0.017, nz], 0.031, 0.034)
      const s = 0.094 + g.rand() * 0.093
      b.rock(0xf3e1c8, [next, 0.023, nz + 0.102], [s, 0.048, s * 0.513], [g.rand() * 0.313, 0.17, 0.18])
      u = next
      v = nz
    }
  }
  for (const s of sides) {
    for (let j = 0; j < 65; j++) {
      const x = -3.371 - j * 0.101 - 0.334 * Math.sin(0.115 * j),
        z = 15.201 + 0.645 * s + 0.077 * Math.cos(j * 0.12)
      b.box(j % 3 ? 0xc39e83 : 0x967670, [x, 0.036, z], [0.083, 0.024, 0.141], [0, -0.044, 0.135])
    }
    for (let j = 0; j < 25; j++) {
      const x = s * (0.937 + Math.sin(j * 0.42) * 0.389) + (j % 2) * 0.24,
        z = 16.487 - 0.573 * j
      b.bud(0xc39278, [x, 0.037, z], [0.098, 0.016, 0.202], [0, 0.186 * s, 0])
      b.bud(0x92695e, [x + 0.042, 0.042, z + 0.116], [0.057, 0.019, 0.046])
    }
  }
}

export function market(g: Garden, x: number, z: number, right: boolean) {
  const b = g.land
  b.at([x, 0, z], right ? -0.761 : 0.428, 1, () => {
    for (let j = 0; j < 3; j++) {
      b.rock(0xbc8052, [0.138 + j * 0.324, 0.196, (j % 2) * 0.297], [0.247, 0.266, 0.291])
      b.cylinder(ink, [0.119 + j * 0.324, 0.381, (j % 2) * 0.299], 0.129, 0.069, 0.11, 8)
    }
    b.box(cloth, [-0.631, 0.088, 0], [0.843, 0.092, 0.68])
    for (let j = 0; j < 5; j++)
      b.box(j % 2 ? paper : scarlet, [-0.973 + j * 0.168, 0.14, 0], [0.05, 0.03, 0.677])
    b.cylinder(0xdfa565, [-0.639, 0.28, -0.264], 0.142, 0.153, 0.898, 10, [0, 0, 1.571])
    for (const s of sides) b.ring(ink, [-0.639 + s * 0.27, 0.28, -0.264], 0.154, 0.026, [0, 1.571, 0], 10)
    if (right) flask(b, [-0.318, 0.416, 0.285])
  })
  g.shade.put(x, z, 1.721, 1.168)
  g.block(x, z, 0.995, 0.603)
}
