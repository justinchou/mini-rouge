import * as T from 'three'
import type { Action, GameState, MapId, Pos } from '../../shared/game'
import { Clay, Splat, TAU, type V, stream } from './clay'
import { halo } from './sky'
import { brush, relief } from './pigment'

export type Coord = [number, number]
export type Path = { width: number; points: Coord[] }
export type State = 'active' | 'done' | 'inactive'

export type Shot = { position: T.Vector3; target: T.Vector3; fov: number }
export function shot(position: V, target: V, fov = 38): Shot {
  return { position: new T.Vector3(...position), target: new T.Vector3(...target), fov }
}

export type Terrain = {
  spawn: Pos
  entries: Record<string, Pos>
  arrivals?: Partial<Record<MapId, Pos>>
  canWalk(x: number, z: number): boolean
  syncState?(s: GameState, before?: GameState, action?: Action): void
  cameraShot?(s: GameState, hero?: Pos): Shot | undefined
  surface?(p: Pos): string
}
export type Landscape = (g: Garden, mode: 'explore' | 'battle', initial?: GameState) => Terrain

export class Garden {
  scene = new T.Scene()
  land = new Clay()
  lit = new Clay()
  shade = new Splat()
  light = new Splat()
  rand = stream(37)
  groundAt = (x: number, z: number) => 'grass'
  sync: NonNullable<Terrain['syncState']>[] = []
  doors: Record<string, (opening: boolean) => void> = {}
  ticks: Array<(t: number, dt: number) => void> = []
  states: Record<string, (s: State) => void> = {}
  private obstacles: Array<[number, number, number, number]> = []
  pick<T>(a: T[]): T {
    return a[Math.floor(this.rand() * a.length)]
  }
  block(x: number, z: number, rx: number, rz = rx) {
    this.obstacles.push([x, z, rx, rz])
  }
  free(x: number, z: number, pad = 0) {
    return this.obstacles.every(([a, b, c, d]) => Math.abs(x - a) > c + pad || Math.abs(z - b) > d + pad)
  }
  glow(p: V, w = 2, strength = 0.64, color = 0xff8b2b) {
    const s = halo(this.scene, p, w, color, strength)
    const phase = this.rand() * TAU
    this.ticks.push((t) => {
      s.material.opacity = strength * (0.95 + 0.05 * Math.sin(4 * t + phase))
    })
    return s
  }
  finish() {
    const mesh = this.land.mesh()
    this.scene.add(mesh, this.lit.mesh(true), this.shade.mesh(), this.light.mesh(true))
    const key = this.scene.getObjectByName('Key')
    const cast = key instanceof T.DirectionalLight ? relief(mesh, key) : undefined
    this.scene.traverse((obj) => {
      if (
        obj instanceof T.Mesh &&
        obj.material instanceof T.MeshLambertMaterial &&
        (obj === mesh || obj.name === 'Terrain')
      )
        brush(obj.material, cast)
    })
  }
}

export function pine(g: Garden, x: number, z: number, h: number, y = 0, party = 0) {
  const b = g.land,
    rng = g.rand
  const tone = party || g.pick([0x185453, 0x235b53, 0x1a5354, 0x205965, 0x145055, 0x30694e])
  if (y === 0) g.shade.put(x, z, h * 0.46, h * 0.43)
  b.at([x, y, z], rng() * 2, h, () => {
    b.cylinder(0x58382f, [0, 0.25, 0], 0.022, 0.053, 0.65, 7)
    // Uneven bough tips and a bright upper rim on each whorl.
    const n = h > 4 ? 13 : 10
    for (let j = 0; j < 4; j++) {
      const r = 0.282 - j * 0.042
      const a = 0.17 + j * 0.165
      const color = new T.Color(tone).multiplyScalar(0.86 + j * 0.15)
      const point = (i: number, rx: number, dy: number): V => [
        Math.cos((i * TAU) / n + j * 0.7) * rx,
        dy,
        Math.sin((i * TAU) / n + j * 0.7) * rx
      ]
      let p = point(0, r, a)
      for (let i = 0; i < n; i++) {
        const q = point(i + 1, r * (0.86 + rng() * 0.24), a + (rng() - 0.5) * 0.054)
        const u = point(i, r * 0.43, a + 0.15)
        const v = point(i + 1, r * 0.43, a + 0.15)
        const tip = point(i + 0.55, r * 1.11, a - rng() * 0.07)
        b.tri(color, p, u, tip, [0.54, 1.04, 0.63])
        b.tri(color, tip, u, v, [0.77, 0.95, 1.04])
        b.tri(color, tip, v, q, [0.76, 1.12, 0.73])
        b.tri(color, u, [0, a + 0.33, 0], v, [1, 1.47, 0.95])
        p = q
      }
    }
  })
}

export function boulder(g: Garden, x: number, z: number, r: number, y = 0) {
  const c = g.pick([0x657481, 0x56616e, 0x757989, 0x5b6573, 0x747987])
  const a = g.rand() * 0.8 - 0.4
  g.land.rock(c, [x, y + 0.19 * r, z], [1.08 * r, r, r], [a, a * 0.64, 0])
  if (g.rand() < 0.6)
    g.land.bud(0x598142, [x, y + 0.87 * r, z], [0.73 * r, 0.36 * r, 0.86 * r], [a * 0.6, a * 0.64, 0])
  if (y === 0) g.shade.put(x, z, 1.42 * r, 1.26 * r)
}

export function patch(g: Garden, x: number, z: number, r: number, y = 0) {
  const b = g.land,
    rng = g.rand
  if (y === 0) g.shade.put(x, z, r * 1.43, r * 1.44, 0x0c2926, 0.72)
  const c = g.pick([0x377351, 0x42773c, 0x316950, 0x456b36])
  const bloom = g.pick([0xffcf47, 0xffb332, 0xed9067, 0xffeabd, 0x9e97e1, 0xffd553])
  for (let i = 0; i < 8; i++) {
    const s = r * (0.21 + rng() * 0.58),
      a = (TAU * i) / 8
    const dx = Math.sin(a),
      dz = Math.cos(a)
    b.bud(
      c,
      [x + dx * r * 0.48, y + s * 0.46, z + dz * r * 0.48],
      [s * 0.54, s * 0.99, s * 0.54],
      [0, a, -0.72]
    )
    if (rng() > 0.48)
      b.bud(bloom, [x + dx * r * 0.68, y + s * 1.2, z + dz * r * 0.68], [0.095, 0.115, 0.095], undefined, 0.1)
  }
}

export function wild(g: Garden, x: number, z: number, s: number, y = 0) {
  const c = g.pick([0x749544, 0x537e46, 0x458560, 0x3b784a, 0x8a9d46])
  for (let i = 0; i < 5; i++) {
    const a = g.rand() * TAU
    let dx = Math.cos(a) * s,
      dz = Math.sin(a) * s
    const h = y + s * (g.rand() * 0.32 + 0.21)
    g.land.tri(
      c,
      [x + dx * 0.1, y, z + dz * 0.1],
      [x + dx * 0.26, h, z + dz * 0.26],
      [x + dx * 0.1 + dz * 0.12, y, z + dz * 0.1 - dx * 0.12],
      [0.6, 1.56, 0.63]
    )
    if (i === 0 && g.rand() > 0.42) {
      const p = g.pick([0xffbe3b, 0xffcd42, 0xffe7cc, 0xe09061])
      for (let j = 0; j < 3; j++) {
        const f = s * 0.046
        g.land.bud(p, [x + dx * j * 0.1, h + 0.026 * j, z + dz * 0.14 * j], [f * 1.3, f, f * 1.4])
      }
    }
  }
}

export const path = (width: number, ...points: Coord[]): Path => ({ width, points })
export function distance(x: number, z: number, paths: Path[]) {
  let d = 1000
  for (const road of paths) {
    const v = road.points
    for (let i = 1; i < v.length; i++) {
      const a = x - v[i - 1][0],
        b = z - v[i - 1][1]
      const dx = v[i][0] - v[i - 1][0],
        dz = v[i][1] - v[i - 1][1]
      const f = T.MathUtils.clamp((a * dx + b * dz) / (dx * dx + dz * dz), 0, 1)
      const norm = ((a - f * dx) ** 2 + (b - f * dz) ** 2) / (road.width * road.width)
      if (norm < d) d = norm
    }
  }
  return Math.sqrt(d)
}

export function ground(
  g: Garden,
  paths: Path[],
  type: 'grass' | 'stone' | 'dusk' = 'grass',
  bounds: [number, number, number, number] = [-23, 23, -22, 22]
) {
  const [x1, x2, z1, z2] = bounds
  const previous = g.groundAt
  g.groundAt = (x, z) =>
    x < x1 || x > x2 || z < z1 || z > z2
      ? previous(x, z)
      : type === 'stone'
        ? 'stone'
        : distance(x, z, paths) < 1
          ? 'dirt'
          : 'grass'
  const rng = g.rand
  const colors: number[] = [],
    pos: number[] = [],
    ix: number[] = []
  const step = 0.42,
    nx = Math.ceil((x2 - x1) / step),
    nz = Math.ceil((z2 - z1) / step)
  const turf = new T.Color(type === 'stone' ? 0x596478 : type === 'dusk' ? 0x386355 : 0x3c6b46)
  const earth = new T.Color(type === 'stone' ? 0x837c82 : type === 'dusk' ? 0xa97c57 : 0xb4875e)
  const col = turf.clone()
  for (let j = 0; j <= nz; j++)
    for (let i = 0; i <= nx; i++) {
      const x = x1 + (i * (x2 - x1)) / nx,
        z = z1 + (j * (z2 - z1)) / nz
      const sx = Math.sin(x * 1.31 + z) * 0.054 + Math.sin(z * 0.47 + x * 0.75) * 0.095
      const d = distance(x, z, paths) + sx + rng() * 0.14
      col
        .copy(earth)
        .lerp(turf, T.MathUtils.smoothstep(d, 0.77, 1.29))
        .multiplyScalar(
          0.89 + rng() * 0.18 + sx + 0.12 * Math.sin(z * 2 - x * 0.12) + Math.cos(x * 3 + z) * 0.036
        )
      colors.push(col.r, col.g, col.b)
      pos.push(x, 0, z)
      if (i < nx && j < nz) {
        const k = j * (nx + 1) + i
        ix.push(k, k + nx + 1, k + 1, k + 1, k + nx + 1, k + nx + 2)
      }
    }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(ix)
  geo.computeVertexNormals()
  const mat = new T.MeshLambertMaterial({ vertexColors: true })
  const mesh = new T.Mesh(geo, mat)
  mesh.name = 'Terrain'
  g.scene.add(mesh)
  const amount = (x2 - x1) * (z2 - z1) * 1.85
  for (let i = 0; i < amount; i++) {
    const x = x1 + rng() * (x2 - x1),
      z = z1 + rng() * (z2 - z1)
    const d = distance(x, z, paths)
    if (type === 'stone' || d < 0.99) {
      if (rng() < 0.29) {
        const pebble = type === 'stone' ? 0x8f929b : g.pick([0xa78065, 0xc99b71, 0xb19072])
        const r = 0.09 + rng() * 0.25
        g.land.bud(pebble, [x, 0.004, z], [r, 0.018, r * 0.72], [0, rng() * 3, 0])
      }
    } else if (rng() > 0.39) wild(g, x, z, rng() * 0.7 + 0.36)
  }
}

export function rim(
  g: Garden,
  rx: number,
  rz: number,
  center = 0,
  clear?: (x: number, z: number) => boolean
) {
  for (let i = 0; i < 104; i++) {
    const a = (i * TAU) / 104
    const m = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)))
    const x = Math.cos(a) * m * (rx + g.rand() * 4)
    const z = Math.sin(a) * m * (rz + g.rand() * 4) + center
    if (clear?.(x, z)) continue
    const f = z > rz * 0.45 + center && Math.abs(x) < rx + 1
    if (f) {
      patch(g, x, z, 0.45 + g.rand())
      continue
    }
    pine(g, x, z, 3 + g.rand() * 5)
    boulder(g, x * 0.97, z * 0.97, 0.5 + g.rand())
  }
  for (let i = 0; i < 56; i++) {
    const x = (g.rand() - 0.5) * 56
    pine(g, x, -rz - 5 - g.rand() * 10, 4.5 + g.rand() * 7)
  }
}

export const waterline = -0.22
export function river(g: Garden, x: number, z: number, width: number, depth: number) {
  const color = 0x257f96
  g.land.box(color, [x, waterline - 0.13, z], [width, 0.26, depth])
  const waves = new Clay()
  for (let i = 0; i < width * depth * 1.4; i++) {
    const a = x + (g.rand() - 0.5) * width * 0.99,
      b = z + (g.rand() - 0.5) * depth * 0.99
    const white = g.rand() < 0.24
    waves.bud(
      white ? 0x9fdedc : 0x3599a9,
      [a, waterline + 0.025, b],
      [0.07 + g.rand() * 0.5, 0.027 + g.rand() * 0.015, 0.04 + g.rand() * 0.07],
      [0, g.rand() * 0.34, 0]
    )
  }
  const surf = waves.mesh()
  g.scene.add(surf)
  g.ticks.push((t) => {
    surf.position.z = Math.sin(t * 0.95) * 0.18
    surf.position.y = 0.01 * Math.sin(t * 2)
  })
}
