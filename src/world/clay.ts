import * as T from 'three'

export type V = [number, number, number]
export const TAU = Math.PI * 2
type Paint = T.ColorRepresentation

// Seeded scenery keeps individual flowers, stones and boards in place across visits.
export function stream(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

const cache = new Map<string, T.BufferGeometry>()
function primitive(key: string, fn: () => T.BufferGeometry) {
  let geo = cache.get(key)
  if (!geo) {
    geo = fn()
    cache.set(key, geo)
  }
  return geo
}
const up = new T.Vector3(0, 1, 0)
const cube = new T.BoxGeometry()
const round = new T.SphereGeometry(1, 12, 8)
const stone = new T.DodecahedronGeometry(1, 0)
const leaf = new T.IcosahedronGeometry(1, 0)
const local = new T.Matrix4(),
  normal = new T.Matrix3(),
  vertex = new T.Vector3()
const base = new T.Color(),
  rot = new T.Quaternion()
const xyz = new T.Vector3(),
  size = new T.Vector3()
const euler = new T.Euler()
const flat = new T.Vector3()
type Rotation = V | T.Quaternion

// Pack static props into a single vertex-coloured mesh per moving part.
// The source primitives never enter a scene or require GPU-side allocations.
export class Clay {
  private positions: number[] = []
  private normals: number[] = []
  private colors: number[] = []
  private indices: number[] = []
  private matrix = new T.Matrix4()

  at(p: V, angle: number, scale: number, draw: () => void) {
    const previous = this.matrix
    this.matrix = previous.clone().multiply(
      new T.Matrix4()
        .makeRotationY(angle)
        .scale(size.setScalar(scale))
        .setPosition(...p)
    )
    draw()
    this.matrix = previous
  }

  shape(g: T.BufferGeometry, c: Paint, p: V, s: V, r?: Rotation, darken = 0) {
    local.compose(
      xyz.set(...p),
      r instanceof T.Quaternion ? r : r ? rot.setFromEuler(euler.set(...r)) : rot.identity(),
      size.set(...s)
    )
    local.premultiply(this.matrix)
    normal.getNormalMatrix(local)
    base.set(c)
    const off = this.positions.length / 3
    const pos = g.getAttribute('position'),
      n = g.getAttribute('normal')
    for (let i = 0; i < pos.count; i++) {
      vertex.fromBufferAttribute(pos, i).applyMatrix4(local)
      this.positions.push(vertex.x, vertex.y, vertex.z)
      vertex.fromBufferAttribute(n, i).applyNormalMatrix(normal)
      this.normals.push(vertex.x, vertex.y, vertex.z)
      const k = 1 - darken * Math.max(0, 0.55 - pos.getY(i) * 0.75)
      this.colors.push(base.r * k, base.g * k, base.b * k)
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.indices.push(off + g.index.getX(i))
    else for (let i = 0; i < pos.count; i++) this.indices.push(off + i)
  }

  tri(c: Paint, p: V, q: V, t: V, shades: V = [1, 1, 1]) {
    const index = this.positions.length / 3
    flat
      .set(q[0] - p[0], q[1] - p[1], q[2] - p[2])
      .cross(xyz.set(t[0] - p[0], t[1] - p[1], t[2] - p[2]))
      .normalize()
      .transformDirection(this.matrix)
    base.set(c)
    let corner = 0
    for (const v of [p, q, t]) {
      vertex.set(...v).applyMatrix4(this.matrix)
      this.positions.push(vertex.x, vertex.y, vertex.z)
      this.normals.push(flat.x, flat.y, flat.z)
      const k = shades[corner++]
      this.colors.push(base.r * k, base.g * k, base.b * k)
    }
    this.indices.push(index, index + 1, index + 2)
  }

  box(c: Paint, p: V, s: V, r?: Rotation, darken = 0) {
    this.shape(cube, c, p, s, r, darken)
  }
  ball(c: Paint, p: V, s: V, r?: Rotation, darken = 0.12) {
    this.shape(round, c, p, s, r, darken)
  }
  rock(c: Paint, p: V, s: V, r?: Rotation, darken = 0.24) {
    this.shape(stone, c, p, s, r, darken)
  }
  bud(c: Paint, p: V, s: V, r?: Rotation, darken = 0.23) {
    this.shape(leaf, c, p, s, r, darken)
  }
  cylinder(c: Paint, p: V, a: number, b: number, h: number, n = 10, r?: Rotation, darken = 0) {
    const radius = Math.max(a, b)
    const k = Math.round((a / radius) * 50),
      j = Math.round((b / radius) * 50)
    const g = primitive('c' + k + '_' + j + '_' + n, () => new T.CylinderGeometry(k / 50, j / 50, 1, n))
    this.shape(g, c, p, [radius, h, radius], r, darken)
  }
  bar(c: Paint, p: V, q: V, radius: number, r2 = radius, n = 7) {
    vertex.set(q[0] - p[0], q[1] - p[1], q[2] - p[2])
    const h = vertex.length()
    rot.setFromUnitVectors(up, vertex.normalize())
    this.cylinder(c, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], r2, radius, h, n, rot)
  }
  beam(c: Paint, p: V, q: V, width: number, depth = width) {
    vertex.set(q[0] - p[0], q[1] - p[1], q[2] - p[2])
    const h = vertex.length()
    rot.setFromUnitVectors(up, vertex.normalize())
    this.box(c, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], [width, h, depth], rot)
  }
  ring(c: Paint, p: V, radius: number, thickness: number, r?: V, n = 20) {
    const k = Math.round((thickness / radius) * 50)
    const g = primitive('r' + k + '_' + n, () => new T.TorusGeometry(1, k / 50, 6, n))
    this.shape(g, c, p, [radius, radius, radius], r)
  }
  mesh(unlit = false) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(this.normals, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3))
    g.setIndex(this.indices)
    const mat = unlit
      ? new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
      : new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
    const mesh = new T.Mesh(g, mat)
    this.positions = []
    this.normals = []
    this.colors = []
    this.indices = []
    return mesh
  }
}

let radial: T.CanvasTexture
export function softTexture() {
  if (!radial) {
    const can = document.createElement('canvas')
    can.width = can.height = 128
    const ctx = can.getContext('2d')!
    const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
    for (const [d, a] of [
      [0, 1],
      [0.22, 0.76],
      [0.55, 0.3],
      [0.82, 0.06],
      [1, 0]
    ])
      grad.addColorStop(d, 'rgba(255,255,255,' + a + ')')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 128, 128)
    radial = new T.CanvasTexture(can)
  }
  return radial
}

export class Splat {
  private pos: number[] = []
  private color: number[] = []
  private uv: number[] = []
  private indices: number[] = []
  put(x: number, z: number, w: number, h: number, c: Paint = 0x191221, a = 0.67, y = 0.022) {
    const i = this.pos.length / 3
    this.pos.push(x - w, y, z - h, x - w, y, z + h, x + w, y, z + h, x + w, y, z - h)
    base.set(c)
    for (let j = 0; j < 4; j++) this.color.push(base.r, base.g, base.b, a)
    this.uv.push(0, 1, 0, 0, 1, 0, 1, 1)
    this.indices.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  mesh(lit = false) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.color, 4))
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    g.setIndex(this.indices)
    const mesh = new T.Mesh(
      g,
      new T.MeshBasicMaterial({
        vertexColors: true,
        map: softTexture(),
        transparent: true,
        depthWrite: false,
        blending: lit ? T.AdditiveBlending : T.NormalBlending
      })
    )
    mesh.renderOrder = lit ? 2 : 1
    return mesh
  }
}
