import * as T from 'three'
import { Clay, TAU, type V } from './clay'
import { brush } from './pigment'
import { waterline, type Garden } from './land'

export const brass = 0xd9984b,
  bronze = 0x975936,
  rimGold = 0xffd383,
  iron = 0x384458,
  oak = 0x884a31,
  ink = 0x482c33,
  paper = 0xffe1a4

export function part(g: Garden, name: string, p: V, draw: (clay: Clay) => void, unlit = false) {
  const clay = new Clay()
  draw(clay)
  const mesh = clay.mesh(unlit)
  mesh.name = name
  mesh.position.set(...p)
  if (mesh.material instanceof T.MeshLambertMaterial) brush(mesh.material)
  g.scene.add(mesh)
  return mesh
}

// 从本次已经到达的位置继续运动，换档时立即复位。
export function motion(g: Garden, seconds: number, draw: (value: number) => void) {
  let from = 0,
    to = 0,
    value = 0,
    t = 1
  g.ticks.push((_, dt) => {
    if (t >= 1) return
    t = Math.min(1, t + dt / seconds)
    value = T.MathUtils.lerp(from, to, t * t * (3 - 2 * t))
    draw(value)
  })
  return (next: number, animate = false) => {
    if (animate && next === to && t < 1) return
    if (next === value) animate = false
    from = value
    to = next
    t = animate ? 0 : 1
    if (!animate) draw((value = to))
  }
}

export function gear(b: Clay, x: number, y: number, z: number, r: number, teeth = 16) {
  const p: V = [x, y, z]
  b.at(p, 0, r, () => {
    b.ring(iron, [0, 0, 0], 0.81, 0.14, undefined, teeth)
    b.ring(brass, [0, 0, 0.08], 0.838, 0.058, undefined, teeth)
    b.cylinder(bronze, [0, 0, 0], 0.32, 0.32, 0.35, 12, [1.571, 0, 0])
    b.cylinder(rimGold, [0, 0, 0.19], 0.158, 0.158, 0.092, 6, [1.571, 0, 0])
    for (let i = 0; i < teeth; i++) {
      const t = (i * TAU) / teeth,
        u = Math.cos(t),
        v = Math.sin(t)
      b.box(i % 4 ? brass : 0xb37641, [u * 0.94, v * 0.94, 0], [0.232, 3 / teeth, 0.21], [0, 0, t], 0.28)
      if (i % 2) b.beam(bronze, [u * 0.24, v * 0.24, 0], [u * 0.78, v * 0.78, 0], 0.125)
    }
  })
}

export function cable(b: Clay, a: V, z: V, r: number, sag = 0, n = 12) {
  const vec = new T.Vector3(...z).sub(new T.Vector3(...a)).normalize()
  const u = new T.Vector3(0, 0, 1)
  if (Math.abs(vec.z) > 0.8) u.set(1, 0, 0)
  u.cross(vec).normalize()
  const v = u.clone().cross(vec)
  for (let k = 0; k < 3; k++) {
    const point = (i: number): V => {
      const t = i / n,
        angle = i * 1.3 + (k * TAU) / 3
      const d = Math.cos(angle) * r * 0.42,
        e = Math.sin(angle) * r * 0.42
      return [
        a[0] + (z[0] - a[0]) * t + u.x * d + v.x * e,
        a[1] + (z[1] - a[1]) * t + u.y * d + v.y * e - 4 * t * (1 - t) * sag,
        a[2] + (z[2] - a[2]) * t + u.z * d + v.z * e
      ]
    }
    for (let i = 0; i < n; i++)
      b.bar([0xd9a764, 0xba8150, 0x91603e][k], point(i), point(i + 1), r * 0.63, r * 0.63, 5)
  }
}

export function wheat(b: Clay, at: V, size = 1) {
  b.at(at, 0, size, () => {
    for (const d of [-1, 1]) {
      b.bar(ink, [-d * 0.08, -0.26, 0], [d * 0.18, 0.24, 0], 0.018)
      for (let j = 0; j < 5; j++) {
        const side = j % 2 ? 1 : -1
        b.bud(
          0x9b5024,
          [(0.079 + 0.025 * j) * d + side * 0.035, 0.03 + 0.049 * j, 0.013],
          [0.044, 0.078, 0.022],
          [0, 0, -side * 0.7]
        )
        b.bud(
          rimGold,
          [(0.079 + 0.025 * j) * d + side * 0.035, 0.043 + 0.049 * j, 0.026],
          [0.022, 0.056, 0.012],
          [0, 0, -side * 0.7]
        )
      }
    }
  })
}

export function envelope(b: Clay, p: V, size = 1) {
  b.at(p, 0, size, () => {
    b.box(paper, [0, 0, 0], [0.68, 0.03, 0.44])
    b.tri(0xe3ae74, [-0.34, 0.017, -0.22], [0, 0.018, 0.083], [0.34, 0.017, -0.22])
    b.cylinder(0xae282d, [0, 0.024, 0.036], 0.074, 0.078, 0.027, 10)
    b.ring(0xf97449, [0, 0.041, 0.036], 0.053, 0.007, [1.57, 0, 0], 10)
  })
}

export function bench(g: Garden, x: number, z: number, width: number, depth: number, h = 0.82) {
  const b = g.land
  for (const i of [-1, 1]) {
    for (const j of [-1, 1]) {
      b.box(ink, [x + i * (width / 2 - 0.13), h / 2, z + j * (depth / 2 - 0.11)], [0.135, h, 0.14])
      b.box(brass, [x + i * (width / 2 - 0.13), 0.17, z + j * (depth / 2 - 0.11)], [0.16, 0.076, 0.16])
      g.shade.put(x + i * (width / 2 - 0.13), z + j * (depth / 2 - 0.11), 0.318, 0.317, 0x0e1024, 0.96, 0.034)
    }
    b.box(oak, [x, h - 0.17, z + i * (depth * 0.5 - 0.112)], [width - 0.09, 0.23, 0.088])
  }
  for (let i = 0; i < 4; i++)
    b.box(
      i % 2 ? 0xbc7945 : 0xa05b39,
      [x, h - 0.065, z + depth * (i - 1.5) * 0.25],
      [width, 0.13, depth * 0.245],
      undefined,
      0.28
    )
  g.shade.put(x, z, width * 0.882, depth * 1.23, 0x141a31, 0.87, 0.028)
  g.block(x, z, width / 2 + 0.18, depth / 2 + 0.18)
}

// 喷流离轮后沿重力抛物线散开，每滴各有速度和相位。
export function spray(g: Garden, x: number, z: number) {
  const geo = new T.BufferGeometry()
  const pos = new T.BufferAttribute(new Float32Array(3 * 66), 3)
  const drops = Array.from({ length: 66 }, () => [g.rand(), g.rand(), g.rand(), g.rand()])
  geo.setAttribute('position', pos)
  const foam = new T.Points(
    geo,
    new T.PointsMaterial({ size: 0.102, color: 0xc9f8ff, transparent: true, depthWrite: false })
  )
  foam.position.set(x, waterline + 0.02, z)
  foam.name = 'Spray'
  g.scene.add(foam)
  return (phase: number, drive: number) => {
    foam.visible = drive > 0.01
    if (!foam.visible) return
    foam.material.opacity = Math.sqrt(drive)
    drops.forEach(([a, b, c, d], i) => {
      const f = phase + a * 0.78 - Math.floor(phase + a * 0.78)
      // 右侧入水溅起细沫，左侧轮叶带起水珠，沿水流抛向下游。
      const exit = i % 3 !== 0
      pos.setXYZ(
        i,
        (exit ? -1.19 : 1.19) + (b - 0.5) * 0.41 - f * (exit ? 0.5 + b : 0.52),
        f * (1 - f) * (0.81 + d * (exit ? 2.03 : 0.71)) * drive,
        (c - 0.5) * (1.52 + f * 0.86)
      )
    })
    pos.needsUpdate = true
  }
}
