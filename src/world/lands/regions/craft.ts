import * as T from 'three'
import type { GameState } from '../../../../shared/game'
import { Clay, type V, TAU } from '../../clay'
import type { Garden, Terrain } from '../../land'
import { part, motion, brass, bronze, rimGold, iron, oak, ink, paper, cable } from '../../workshop'

export const flat: V = [Math.PI / 2, 0, 0],
  sides = [-1, 1],
  teal = 0x23787e,
  scarlet = 0xca4536
export const deck: Terrain = { spawn: { x: 0, z: 0 }, entries: {}, canWalk: () => false }

// 角色与布景共用主光、天光和轮廓光。固定主光方向，静态投影不会在换天色时偏移。
export function light(
  g: Garden,
  tint: number,
  sun: number,
  rim: number,
  mist: number,
  density: number,
  power = 1
) {
  const scene = g.scene
  const sky = scene.getObjectByName('Sky') as T.HemisphereLight
  const key = scene.getObjectByName('Key') as T.DirectionalLight
  const back = scene.getObjectByName('Rim') as T.DirectionalLight
  sky.color.setHex(tint)
  sky.groundColor.setHex(0xd08476)
  key.color.setHex(sun)
  back.color.setHex(rim)
  sky.intensity = 1.38 * power
  key.intensity = 2.27 * power
  back.intensity = 1.59 * power
  scene.fog = new T.FogExp2(mist, density)
  const hills = scene.getObjectByName('Mountains') as T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>
  hills.material.fog = true
}

export function drive(
  g: Garden,
  select: (s: GameState) => number | boolean,
  update: (t: number) => void,
  duration = 0.56
) {
  const set = motion(g, duration, update)
  g.sync.push((s, old) => set(+select(s), !!old))
}

export function reveal(
  g: Garden,
  name: string,
  p: V,
  draw: (b: Clay) => void,
  when: (s: GameState) => boolean,
  unlit = false
) {
  const mesh = part(g, name, p, draw, unlit)
  mesh.visible = false
  g.sync.push((s) => {
    mesh.visible = !!when(s)
  })
  return mesh
}

export function foot(g: Garden, x: number, z: number, w: number, d = w) {
  g.shade.put(x, z, w * 1.75, d * 1.7, 0x1a1020, 0.73)
  g.block(x, z, w + 0.19, d + 0.19)
}

export function post(b: Clay, x: number, z: number, h: number, r = 0.135) {
  b.cylinder(oak, [x, h / 2, z], r * 0.87, r, h, 9, undefined, 0.32)
  for (const y of [h * 0.13, h * 0.87]) b.cylinder(iron, [x, y, z], r * 1.1, r * 1.12, 0.077, 10)
  b.cylinder(0xde9d60, [x, h, z], r * 0.78, r * 0.92, 0.05, 9)
  b.bud(rimGold, [x, h * 0.87, z + r], [0.028, 0.028, 0.027])
}

export function lamp(b: Clay, p: V, size = 1, tint = 0xffb33e) {
  b.at(p, 0, size, () => {
    b.cylinder(tint, [0, 0, 0], 0.172, 0.19, 0.37, 8)
    b.cylinder(bronze, [0, 0.243, 0], 0.087, 0.247, 0.15, 8)
    b.cylinder(iron, [0, -0.21, 0], 0.22, 0.11, 0.1, 8)
    b.ring(brass, [0, 0.375, 0], 0.085, 0.02, undefined, 10)
    for (const d of sides) b.bar(iron, [d * 0.17, -0.185, 0.075], [d * 0.165, 0.188, 0.066], 0.022)
    b.box(rimGold, [0, 0, 0.188], [0.052, 0.35, 0.028])
  })
}

export function arch(g: Garden, x: number, z: number, w: number, h: number) {
  const b = g.land
  for (const side of sides) {
    post(b, x + (side * w) / 2, z, h)
    b.beam(oak, [x + (side * w) / 2, h - 0.77, z], [x + side * (w / 2 - 0.61), h - 0.24, z], 0.124)
    b.bar(brass, [x + (side * w) / 2, h - 0.32, z + 0.16], [x + (side * w) / 2, h - 0.32, z - 0.16], 0.054)
  }
  b.box(ink, [x, h - 0.24, z], [w + 0.65, 0.24, 0.25])
  b.box(0xc68751, [x, h - 0.127, z], [w + 0.7, 0.07, 0.29])
}

// 让布面在两端缝边之间呈弧形，浅色纬线勾边。
export function sail(b: Clay, bl: V, br: V, tl: V, tr: V, c: number, bow = 0.16) {
  function uv(u: number, v: number): V {
    const p = bl.map((_, i) =>
      T.MathUtils.lerp(T.MathUtils.lerp(bl[i], br[i], u), T.MathUtils.lerp(tl[i], tr[i], u), v)
    ) as V
    p[2] += bow * Math.sin(u * Math.PI) * (1 + Math.sin(v * Math.PI)) + 0.026 * Math.sin(17 * u + v)
    p[1] -= Math.abs(bow) * Math.sin(u * Math.PI) * (1 - v)
    return p
  }
  for (let i = 0; i < 10; i++) {
    const q = i / 10,
      end = (i + 1) / 10
    for (const [a, t, shade] of [
      [0, 0.056, rimGold],
      [0.056, 0.38, c],
      [0.38, 0.75, c],
      [0.75, 0.947, c],
      [0.947, 1, bronze]
    ]) {
      const p = uv(q, a),
        r = uv(end, a),
        s = uv(end, t),
        v = uv(q, t)
      b.tri(shade, p, r, v, [0.8, 0.93, 1])
      b.tri(shade, v, r, s, [1, 0.93, 1.08])
    }
  }
}

export function pennant(g: Garden, x: number, z: number, h: number, c = scarlet) {
  post(g.land, x, z, h, 0.074)
  const mesh = part(g, '风带', [x, h - 0.12, z], (b) => {
    sail(b, [0, -0.42, 0], [1.19, -0.35, 0], [0, 0, 0], [1.4, 0.06, 0], c, 0.095)
    b.box(paper, [0.23, -0.18, 0.108], [0.165, 0.17, 0.06], [0, 0, 0.785])
  })
  g.ticks.push((t) => {
    mesh.rotation.z = Math.sin(t * 5 + x) * 0.045
    mesh.rotation.x = Math.sin(t * 3 + z) * 0.19
  })
  return mesh
}

export function fire(g: Garden, x: number, z: number) {
  const b = g.land
  for (let n = 0; n < 9; n++) {
    const a = (TAU * n) / 9
    b.rock(
      n % 2 ? 0x795457 : 0x503b49,
      [x + 0.54 * Math.cos(a), 0.128, z + 0.54 * Math.sin(a)],
      [0.275, 0.235, 0.234],
      [0.24, a, 0.1]
    )
    if (n < 5)
      b.bar(ink, [x + 0.44 * Math.cos(a * 2), 0.14, z + 0.32 * Math.sin(a * 2)], [x, 0.47, z], 0.079, 0.106)
  }
  const embers = part(
    g,
    '灶火',
    [x, 0.23, z],
    (b) => {
      for (let i = -2; i <= 2; i++)
        b.bud(
          i % 2 ? 0xff9737 : 0xffd753,
          [i * 0.108, 0.23, (i % 2) * 0.124],
          [0.18, 0.56 - 0.12 * Math.abs(i), 0.171],
          [0, 0, -i * 0.17]
        )
    },
    true
  )
  g.ticks.push((t) => {
    embers.scale.y = 1 + 0.14 * Math.sin(13 * t) + 0.12 * Math.sin(8 * t)
    embers.rotation.y = t * 0.68
  })
  g.glow([x, 0.52, z], 2.9, 0.75)
  g.light.put(x, z, 2, 2, 0xff8936, 0.44)
  foot(g, x, z, 0.65)
}

export function wheel(b: Clay, p: V, r: number) {
  b.at(p, 0, r, () => {
    b.ring(ink, [0, 0, 0], 0.92, 0.113)
    b.ring(0xd89956, [0, 0, 0.04], 0.87, 0.071)
    for (let j = 0; j < 5; j++) b.box(oak, [0, 0, 0], [0.117, 1.78, 0.11], [0, 0, (j * TAU) / 10])
    b.cylinder(iron, [0, 0, 0], 0.24, 0.26, 0.35, 10, flat)
    b.cylinder(brass, [0, 0, 0.19], 0.116, 0.131, 0.125, 6, flat)
  })
}

export function wagon(b: Clay, x: number, z: number, c: number) {
  b.at([x, 0, z], 0, 1, () => {
    b.box(ink, [0, 0.63, 0], [2.47, 0.2, 1.19])
    for (let j = 0; j < 4; j++) b.box(j % 2 ? 0xb36f3b : oak, [0, 0.8 + j * 0.136, 0], [2.48, 0.13, 1.28])
    for (const s of sides) {
      for (const end of sides) {
        wheel(b, [s * 0.78, 0.5, end * 0.73], 0.51)
        b.box(brass, [s * 1.14, 0.94, end * 0.65], [0.074, 0.735, 0.054])
      }
      b.beam(oak, [0.65, 0.65, s * 0.44], [2.17, 0.29, s * 0.44], 0.099)
      for (let i = 0; i < 7; i++) {
        const a = (TAU * i) / 14
        b.box(
          c,
          [0, 1.41 + 0.72 * Math.sin(a + 0.224), 0.72 * Math.cos(a + 0.224)],
          [2.38, 0.346, 0.068],
          [-a - 0.224, 0, 0]
        )
      }
      b.ring(brass, [s * 1.15, 1.419, 0], 0.72, 0.048, [0, 1.57, 0], 14)
    }
    sail(b, [-1.19, 1.12, 0.721], [1.19, 1.12, 0.721], [-1.19, 1.51, 0.721], [1.19, 1.51, 0.721], c, 0.036)
    cable(b, [-1.17, 1.4, 0.85], [1.17, 1.4, 0.85], 0.042, 0.26)
    lamp(b, [1.21, 1.19, 0.76], 0.84)
  })
}

export function planks(b: Clay, x: number, z: number, w: number, d: number, y = 0, c = 0x996247) {
  const n = Math.ceil(d / 0.37)
  b.box(ink, [x, y - 0.185, z], [w, 0.21, d])
  for (let i = 0; i < n; i++) {
    const row = z - d * 0.5 + ((i + 0.5) * d) / n
    b.box(i % 4 === 1 ? oak : c, [x, y - 0.059, row], [w, 0.118, d / n - 0.016], undefined, 0.13)
    if (i % 2)
      for (const s of sides) b.box(iron, [x + s * (w * 0.5 - 0.137), y + 0.004, row], [0.048, 0.011, 0.05])
  }
}
