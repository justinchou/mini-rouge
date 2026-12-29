import * as T from 'three'
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import type { GameState } from '../../shared/game'
import type { RoomId } from '../../shared/rooms'
import { Clay, TAU } from './clay'
import { Garden, patch } from './land'
import { lantern } from './village'
import { part, envelope, motion, gear } from './workshop'

const wood = 0x965233,
  beam = 0x543035,
  edge = 0xc78b50,
  gold = 0xeeb855,
  paper = 0xf2dab1

// 八个陈设从同一 Blender 文件导出，共享一次请求。迟到的资源只附到仍然活跃的房间。
let props: Promise<GLTF> | undefined
function furniture(g: Garden, room: RoomId, x: number, z: number, y = 0) {
  const anchor = new T.Group()
  anchor.position.set(x, y, z)
  g.scene.add(anchor)
  if (typeof window !== 'undefined') {
    props ??= new GLTFLoader().loadAsync('/models/rooms.glb')
    props
      .then(({ scene }) => {
        if (anchor.parent !== g.scene) return
        const model = scene.getObjectByName(room)!.clone()
        model.position.set(0, 0, 0)
        anchor.add(model)
      })
      .catch((error) => {
        props = undefined
        console.error('房间陈设未能加载', error)
      })
  }
  return anchor
}

const palette: Record<RoomId, [number, number]> = {
  shop: [0x5d8984, 0x9a3347],
  baker: [0xd99157, 0xb34234],
  elder: [0xa39370, 0x427c67],
  chime: [0x535784, 0x4e8395],
  inn: [0xbd8055, 0x385969],
  post: [0x6f969b, 0xb94133],
  machine: [0x517b75, 0x584754],
  grain: [0x956036, 0x906341]
}

function shell(g: Garden, room: RoomId) {
  const b = g.land,
    l = g.lit,
    [wall, rug] = palette[room]
  g.scene.background = new T.Color(0x151326)
  const sun = new T.DirectionalLight(0xffdeb3, 2.05)
  sun.name = 'Key'
  sun.position.set(-3, 7, 4)
  const moon = new T.DirectionalLight(0x8ecfff, 1.06)
  moon.position.set(3, 4, -4)
  g.scene.add(sun, moon, new T.HemisphereLight(0xffdfc6, 0xc48179, 1.34))
  b.box(beam, [0, -0.28, 0], [11.8, 0.47, 8.7])
  for (let i = -9; i <= 9; i++) {
    for (const d of [-1, 1]) {
      const split = (i % 3) * 0.94
      const length = 5.68 - split * d
      b.box(
        g.pick([0xb97442, 0xae6941, 0xc98550, 0xb9784a]),
        [split + length * 0.5 * d, -0.05, i * 0.44],
        [length - 0.015, 0.097, 0.425]
      )
    }
  }
  b.box(wall, [0, 1.76, -4.27], [11.75, 3.63, 0.25])
  for (const y of [0.24, 1.04, 3.61]) b.box(beam, [0, y, -4.08], [11.7, 0.22, 0.22])
  for (const x of [-5.66, -2.47, 2.47, 5.66]) {
    b.box(beam, [x, 1.78, -4.07], [0.32, 3.8, 0.32])
    b.beam(wood, [x, 2.68, -4.05], [x - Math.sign(x) * 0.9, 3.58, -4.05], 0.19)
  }
  for (const d of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const top = i < 4 ? 3.56 : 3.56 - 0.67 * (i - 3)
      b.box(wall, [d * 5.7, top / 2, i * 1.05 - 3.68], [0.21, top, 1.05])
      b.box(beam, [d * 5.7, top, i * 1.05 - 3.68], [0.32, 0.15, 1.05])
    }
    b.box(beam, [d * 5.68, 0.19, 0], [0.32, 0.33, 8.52])
    b.box(beam, [d * 3.47, 0.15, 4.14], [4.65, 0.34, 0.23])
    b.box(edge, [d * 3.47, 0.34, 4.14], [4.7, 0.069, 0.27])
    const x = d * 3.89
    const boarded =
      (room === 'post' && d === -1) || (room === 'grain' && d === 1) || (room === 'machine' && d === 1)
    if (boarded) {
      for (let k = -2; k <= 2; k++)
        b.box(k % 2 ? wood : beam, [x + 0.371 * k, 2.316, -4.004], [0.361, 1.904, 0.191])
      for (const y of [1.58, 2.91]) b.box(edge, [x, y, -3.82], [2.094, 0.119, 0.248])
      if (room === 'machine') gear(b, x, 2.29, -3.821, 0.538)
      if (room === 'post')
        for (let k = -1; k <= 1; k++) {
          b.box(paper, [x + 0.436 * k, 2.276, -3.841], [0.414, 0.614, 0.055], [0, 0, k * 0.14])
          b.bud(0x9d3935, [x + 0.436 * k, 2.47, -3.771], [0.072, 0.067, 0.046])
        }
      if (room === 'grain') herbBunch(g, x, 2.817, true)
    } else {
      b.box(beam, [x, 2.28, -4.06], [1.86, 1.93, 0.21])
      l.box(0x456095, [x, 2.26, -3.94], [1.64, 1.68, 0.042])
      if (d === 1) l.ball(0xffefb4, [x + 0.34, 2.73, -3.9], [0.213, 0.213, 0.019])
      for (let i = 0; i < 21; i++)
        l.bud(paper, [x + 1.54 * (g.rand() - 0.5), 1.58 + g.rand() * 1.43, -3.9], [0.018, 0.018, 0.02])
      b.box(wood, [x, 2.24, -3.87], [1.69, 0.072, 0.16])
      b.box(wood, [x, 2.26, -3.87], [0.072, 1.69, 0.16])
      b.box(edge, [x, 1.29, -3.85], [1.99, 0.15, 0.44])
      if (room === 'machine' || room === 'grain') {
        for (const side of [-1, 1]) b.box(beam, [x + side * 0.42, 2.26, -3.84], [0.09, 1.84, 0.1])
      } else
        for (const side of [-1, 1]) {
          b.box(rug, [x + side * 0.814, 2.73, -3.79], [0.41, 1.27, 0.17], [0, 0, -side * 0.24])
          b.box(rug, [x + side * 0.85, 1.63, -3.79], [0.31, 0.98, 0.17], [0, 0, side * 0.22])
          b.box(gold, [x + side * 0.95, 2.07, -3.76], [0.304, 0.107, 0.211])
        }
    }
    const lx = 4.96 * d
    lantern(b, l, [lx, 2.25, -0.48])
    b.bar(beam, [lx, 2.56, -0.48], [d * 5.68, 2.72, -0.48], 0.07)
    g.glow([lx, 2.25, -0.32], 2.56, 0.62)
    g.light.put(lx, 0, 2.48, 2.7, 0xf5912e, 0.46)
    g.shade.put(d * 5.53, 0, 1.46, 7)
    b.box(wood, [1.16 * d, 0.29, 4.06], [0.25, 0.62, 0.32])
    l.box(gold, [1.16 * d, 0.57, 4.06], [0.28, 0.12, 0.35])
    const sx = d * 4.84,
      sz = 3
    if (room === 'grain' || room === 'machine') {
      for (let i = 0; i < (d === (room === 'grain' ? 1 : -1) ? 3 : 1); i++) {
        const x = sx - (i === 1 ? 1.09 : 0.549 * i) * d,
          z = sz - (i === 2 ? 1.13 : 0)
        b.box(wood, [x, 0.47, z], [1, 0.94, 1])
        for (const y of [0.09, 0.88]) b.box(edge, [x, y, z], [1.055, 0.141, 1.055])
        b.beam(edge, [x - 0.467, 0.98, z + 0.48], [x + 0.467, 0.98, z - 0.48], 0.121)
        g.block(x, z, 0.69)
      }
    } else if (d === (['post', 'baker', 'chime'].includes(room) ? -1 : 1)) {
      g.block(sx, sz, 0.61)
      g.shade.put(sx, sz, 1.094, 0.914)
      if (room === 'post' || room === 'inn') {
        b.cylinder(beam, [sx, 1.016, sz], 0.078, 0.112, 2.052)
        b.cylinder(wood, [sx, 0.128, sz], 0.252, 0.403, 0.23)
        b.bar(wood, [sx - 0.414, 1.73, sz], [sx + 0.346, 1.73, sz], 0.059)
        b.cylinder(0x593437, [sx, 2.031, sz], 0.563, 0.594, 0.071, 14)
        b.cylinder(0x86523a, [sx, 2.222, sz], 0.271, 0.393, 0.311, 14)
        b.cylinder(rug, [sx, 2.124, sz], 0.37, 0.392, 0.101, 14)
        b.box(rug, [sx + 0.209, 1.01, sz], [0.335, 1.44, 0.193], [0, 0, 0.17])
        if (room === 'post') envelope(b, [sx - 0.642, 0.016, sz - 0.431], 1.06)
      } else if (room === 'baker') {
        for (let k = 0; k < 3; k++) {
          b.bar(wood, [sx + k * 0.139, 0, sz], [sx + k * 0.139 - 0.171, 1.842, sz - 0.443], 0.052)
          b.ball(edge, [sx + k * 0.139 - 0.171, 1.842, sz - 0.443], [0.146, 0.264, 0.061])
        }
        b.cylinder(wood, [sx, 0.41, sz], 0.411, 0.29, 0.806, 9)
        b.ring(beam, [sx, 0.697, sz], 0.394, 0.046, [1.57, 0, 0])
      } else {
        b.box(wood, [sx, 0.316, sz], [1.144, 0.616, 0.754])
        for (const y of [0.19, 0.506]) b.box(edge, [sx, y, sz], [1.193, 0.104, 0.807])
        if (room === 'elder') books(g, sx - 0.4, sz, 0.623)
        if (room === 'chime') gear(b, sx, 0.967, sz, 0.391)
        if (room === 'shop')
          for (let j = -1; j <= 1; j++)
            b.ball(j % 2 ? 0x397258 : 0xab3434, [sx + j * 0.252, 0.817, sz], [0.144, 0.213, 0.14])
      }
    } else {
      b.cylinder(rug, [sx, 0.319, sz], 0.405, 0.257, 0.574, 9)
      b.cylinder(gold, [sx, 0.593, sz], 0.426, 0.428, 0.092, 9)
      patch(g, sx, sz, 0.677, 0.624)
      g.block(sx, sz, 0.61)
      g.shade.put(sx, sz, 1.06, 0.85)
    }
  }
  b.box(wood, [0, -0.01, 4.43], [2.45, 0.12, 0.71])
  for (const d of [-1, 1]) l.beam(gold, [0, 0.087, 4.42], [0.35 * d, 0.087, 4.09], 0.09)
  if (room !== 'machine' && room !== 'grain') {
    b.box(rug, [0, 0.003, 0.87], [5.61, 0.009, 4.43])
    for (const d of [-1, 1]) {
      b.box(edge, [d * 2.62, 0.009, 0.87], [0.067, 0.007, 4.15])
      b.box(edge, [0, 0.009, 0.87 + 2.03 * d], [5.25, 0.007, 0.067])
      for (let i = -5; i <= 5; i++)
        b.box(gold, [i * 0.446, 0.011, 0.87 + 1.8 * d], [0.134, 0.007, 0.134], [0, 0.785, 0])
    }
    for (let i = 0; i < 8; i++) {
      const a = (i * TAU) / 8
      b.box(edge, [0.539 * Math.sin(a), 0.011, 0.87 + 0.539 * Math.cos(a)], [0.2, 0.008, 0.493], [0, a, 0])
    }
  }
  g.shade.put(0, -4, 8, 2.4)
}

function herbBunch(g: Garden, x: number, y: number, wheat = false) {
  const b = g.land
  b.bar(beam, [x, y, -3.79], [x, 3.67, -3.79], 0.021)
  for (let i = -3; i <= 3; i++) {
    const u = x + i * 0.139
    b.bar(edge, [x, y, -3.79], [u, y - 0.686, -3.73], 0.024)
    b.bud(
      wheat ? gold : g.pick([0x56834e, 0x89aa52, 0x487f56]),
      [u, y - 0.562 - Math.abs(i) * 0.051, -3.73],
      [0.128, 0.374, 0.143],
      [0, 0, i * 0.206]
    )
  }
  b.box(0xa5342b, [x, y - 0.115, -3.75], [0.285, 0.113, 0.144])
}

function table(g: Garden, x: number, z: number, w: number, depth: number, h = 0.88) {
  const b = g.land
  for (const dx of [-1, 1])
    for (const dz of [-1, 1])
      b.box(beam, [x + dx * (w / 2 - 0.17), h * 0.5, z + dz * (depth / 2 - 0.15)], [0.145, h, 0.145])
  b.box(wood, [x, h - 0.108, z], [w, 0.147, depth])
  b.box(edge, [x, h - 0.045, z], [w + 0.051, 0.09, depth + 0.051])
  g.block(x, z, w / 2 + 0.23, depth / 2 + 0.23)
  g.shade.put(x, z, w * 0.91, depth * 1.28)
}

function books(g: Garden, x: number, z: number, h: number) {
  for (let i = 0; i < 6; i++) {
    const y = 0.38 + g.rand() * 0.22
    g.land.box(
      g.pick([0x568674, 0xcb5140, 0x344661, 0x885e53]),
      [x + i * 0.161, h + y / 2, z],
      [0.155, y, 0.32]
    )
    g.land.box(gold, [x + i * 0.161, h + 0.11, z], [0.156, 0.046, 0.326])
  }
}

function barrel(g: Garden, x: number, z: number) {
  g.land.cylinder(wood, [x, 0.51, z], 0.46, 0.43, 1, 11)
  for (const y of [0.18, 0.78, 0.99]) g.land.cylinder(beam, [x, y, z], 0.473, 0.473, 0.07, 11)
  g.block(x, z, 0.57)
  g.shade.put(x, z, 0.93, 0.88)
}

function warmth(g: Garden, x: number, z: number) {
  const light = new T.PointLight(0xff8834, 3, 5)
  light.position.set(x, 1.12, z + 1.13)
  g.scene.add(light)
  g.glow([x, 0.76, z + 1.01], 3.75, 0.63, 0xff7029)
  g.light.put(x, z + 1.53, 3.1, 2.6, 0xff9028, 0.68)
  g.ticks.push((t) => {
    light.intensity = 4 + 0.344 * Math.sin(t * 8) + 0.26 * Math.cos(t * 5)
  })
}

function book(b: Clay, x: number, z: number, h: number) {
  b.box(0x932933, [x, h + 0.042, z], [0.97, 0.081, 0.68])
  for (const d of [-1, 1]) {
    b.box(paper, [x + 0.24 * d, h + 0.127, z], [0.465, 0.094, 0.631], [0, 0, 0.087 * d])
    for (let i = -2; i <= 2; i++) b.box(beam, [x + 0.24 * d, h + 0.188, z + 0.096 * i], [0.269, 0.02, 0.019])
  }
}

// 镜中样品不挂到角色骨骼，也不改动队员的实际装备。
function fitting(g: Garden) {
  const samples = new Map<string, T.Mesh>()
  for (const id of ['sword', 'staff', 'bow', 'wand', 'cape']) {
    const sample = new Clay()
    if (id === 'cape') {
      sample.cylinder(0x33468f, [0, 1.28, 0], 0.165, 0.461, 1.09, 8)
      sample.ring(gold, [0, 1.81, 0.2], 0.11, 0.032)
    } else if (id === 'sword') {
      sample.box(0xbddded, [0, 1.54, 0], [0.175, 1, 0.117])
      sample.box(0xfff6cc, [0, 1.54, 0.06], [0.038, 1, 0.013])
      sample.box(0x62486b, [0, 0.847, 0], [0.097, 0.415, 0.094])
      sample.box(gold, [0, 1.047, 0], [0.596, 0.121, 0.159])
      sample.bud(gold, [0, 0.606, 0], [0.114, 0.127, 0.116])
    } else if (id === 'bow') {
      sample.bar(paper, [-0.25, 0.65, 0], [-0.25, 2.09, 0], 0.016)
      for (let i = -5; i < 5; i++) {
        const point = (n: number): [number, number, number] => [0.26 - n * n * 0.02, 1.37 + n * 0.144, 0]
        sample.bar(Math.abs(i) > 3 ? gold : wood, point(i), point(i + 1), 0.054)
      }
    } else {
      sample.bar(id === 'staff' ? wood : paper, [0, 0.62, 0], [0, 1.76, 0], 0.064)
      sample.ring(gold, [0, 1.855, 0], 0.21, 0.049)
      sample.rock(id === 'staff' ? 0x228bd1 : 0xe577aa, [0, 1.9, 0], [0.147, 0.231, 0.133])
    }
    const mesh = sample.mesh()
    mesh.position.set(3.38, 0, -2.12)
    mesh.visible = false
    samples.set(id, mesh)
    g.scene.add(mesh)
  }
  return (s: GameState) => {
    for (const [id, mesh] of samples) mesh.visible = s.panel?.preview === id
  }
}

export function interior(g: Garden, room: RoomId) {
  shell(g, room)
  const b = g.land,
    l = g.lit
  const points = [{ id: room + 'Exit', x: 0, z: 3.86 }]
  const mark = (id: string, x: number, z: number) => points.push({ id, x, z })
  const place = (x: number, z: number, rx: number, rz: number, y = 0) => {
    g.block(x, z, rx, rz)
    g.shade.put(x, z, rx * 1.25, rz * 1.48)
    return furniture(g, room, x, z, y)
  }
  let sync: (s: GameState) => void = () => {}
  switch (room) {
    case 'shop': {
      place(3.38, -2.47, 1.07, 0.73)
      mark('mirror', 3.38, -2.08)
      table(g, -2.31, -1.39, 4.17, 0.91)
      mark('shop', -2.39, -2.13)
      for (let i = 0; i < 5; i++) {
        const x = -3.89 + i * 0.372
        b.ball(i % 2 ? 0x449a92 : 0xbe3c48, [x, 1.08, -1.47], [0.18, 0.222, 0.18])
        b.cylinder(gold, [x, 1.328, -1.47], 0.09, 0.08, 0.112)
      }
      books(g, -1.49, -1.34, 0.881)
      b.box(wood, [0, 1.58, -3.76], [3.77, 0.123, 0.544])
      for (let i = -4; i <= 4; i++) {
        const x = 0.391 * i
        b.ball(g.pick([0x41796c, 0x8d335b, gold]), [x, 1.87, -3.76], [0.184, 0.235, 0.175])
        b.cylinder(paper, [x, 2.14, -3.76], 0.068, 0.091, 0.119)
      }
      for (const x of [-1.28, 0, 1.28]) herbBunch(g, x, 3.38)
      sync = fitting(g)
      barrel(g, 4.68, 0.76)
      break
    }
    case 'baker': {
      place(-2.34, -3.05, 1.62, 1.36)
      warmth(g, -2.34, -3.05)
      for (const x of [-0.69, 0.24, 1.17, 2.1]) herbBunch(g, x, 3.11, true)
      table(g, 4.39, 1.27, 1.15, 1.68, 0.54)
      for (let i = 0; i < 5; i++) {
        const x = 4.07 + i * 0.168
        b.ball(0xc57834, [x, 0.795, 1.27], [0.128, 0.251, 0.624])
        for (let j = -1; j <= 1; j++)
          b.box(paper, [x, 1.043, 1.27 + j * 0.172], [0.098, 0.021, 0.043], [0, 0.48, 0])
      }
      mark('baker', -2.11, -0.45)
      table(g, -2.54, 0.32, 3.18, 0.87)
      b.cylinder(paper, [-3.28, 0.982, 0.32], 0.36, 0.302, 0.185)
      for (let k = 0; k < 84; k++) {
        const r = 0.113 + g.rand() * 0.693
        const spill = k > 53
        b.bud(
          0xf5dcb4,
          [-3.09 + r * Math.sin(k), spill ? 0.029 : 0.908, (spill ? 1.161 : 0.341) + r * Math.cos(k) * 0.478],
          [0.038 + g.rand() * 0.084, 0.013, 0.036]
        )
      }
      b.bar(edge, [-2.74, 1.009, 0.23], [-1.56, 1.009, 0.31], 0.094)
      table(g, 3.13, -2.12, 2.96, 1.34)
      const loaves = new Clay()
      for (let i = 0; i < 3; i++) {
        b.cylinder(wood, [2.32 + i * 0.82, 0.98, -2.12], 0.398, 0.263, 0.23)
        loaves.ball(0xe0954a, [2.32 + i * 0.82, 1.17, -2.12], [0.377, 0.246, 0.378])
        for (let j = -1; j <= 1; j++)
          loaves.box(
            paper,
            [2.32 + i * 0.82 + j * 0.146, 1.41 - 0.044 * Math.abs(j), -2.12],
            [0.044, 0.02, 0.232]
          )
      }
      const bread = loaves.mesh()
      for (const side of [-1, 1]) {
        b.bud(0xd68a3f, [3.035 + side * 0.14, 0.973, -1.601], [0.129, 0.099, 0.273])
        b.bud(paper, [3.035 + side * 0.05, 0.991, -1.591], [0.044, 0.069, 0.221])
      }
      for (let k = 0; k < 13; k++)
        b.bud(0xfacc8e, [2.74 + g.rand() * 0.78, 0.902, -1.684 + g.rand() * 0.224], [0.021, 0.011, 0.016])
      g.scene.add(bread)
      sync = (s) => {
        bread.visible = !!s.flags.baker
      }
      mark('breadShelf', 3.13, -1.76)
      barrel(g, 4.61, -0.42)
      break
    }
    case 'elder':
      place(-1.86, -1.75, 1.48, 1.04)
      b.tri(paper, [-1.043, 1.017, -1.165], [-0.721, 1.03, -1.661], [-0.598, 1.265, -1.121])
      b.tri(edge, [-1.043, 1.017, -1.165], [-0.598, 1.265, -1.121], [-0.671, 1.031, -1.151])
      mark('villageMap', -1.86, -1.45)
      table(g, 3.06, -1.58, 2.88, 1.32)
      books(g, 2.05, -1.84, 0.88)
      book(b, 3.59, -1.44, 0.88)
      mark('album', 3.59, -1.24)
      for (const y of [1.66, 2.35]) {
        b.box(wood, [0, y, -3.78], [3.88, 0.129, 0.682])
        for (let i = -1; i < 2; i++) books(g, i * 1.17 - 0.41, -3.74, y + 0.064)
      }
      break
    case 'chime': {
      const clock = place(0, -3.28, 0.97, 0.78)
      for (const x of [-1.94, -1.36, 1.36, 1.94]) {
        const y = Math.abs(x) > 1.5 ? 2 : 2.48
        b.bar(edge, [x, 3.59, -3.7], [x, y, -3.7], 0.023)
        l.box(gold, [x, y, -3.7], [0.225, 0.225, 0.059], [0, 0, 0.785])
      }
      const pendulum = new Clay()
      pendulum.bar(gold, [0, 0, 0], [0, -0.804, 0], 0.043)
      pendulum.cylinder(gold, [0, -0.823, 0], 0.184, 0.184, 0.075, 16, [1.571, 0, 0])
      const bob = pendulum.mesh()
      bob.position.set(0, 1.73, 0.38)
      clock.add(bob)
      table(g, 3.11, -1.48, 2.39, 1.29)
      b.box(0x2e756b, [3.11, 1.12, -1.48], [0.94, 0.52, 0.72])
      b.box(beam, [3.11, 1.22, -1.1], [0.65, 0.115, 0.061])
      b.box(gold, [3.11, 1.39, -1.48], [1.02, 0.068, 0.79])
      mark('letterTray', 3.11, -1.25)
      const delivered = part(g, 'Delivered', [3.116, 1.279, -1.057], (b) => envelope(b, [0, 0, 0], 0.673))
      delivered.rotation.x = 0.514
      for (const [x, y, z] of [
        [-2.467, 1.518, -1.037],
        [3.11, 1.08, -1.105]
      ]) {
        b.ring(gold, [x, y, z], 0.087, 0.019)
        b.bud(beam, [x, y, z], [0.042, 0.068, 0.025])
      }
      table(g, -2.98, -1.31, 2.62, 1.21)
      mark('sampleBell', -2.98, -1.04)
      const bells = [0.75, 1.05].map((scale, i) => {
        const bell = new Clay()
        bell.cylinder(gold, [0, -0.38, 0], 0.223, 0.382, 0.648, 12)
        bell.cylinder(edge, [0, -0.72, 0], 0.47, 0.387, 0.117, 12)
        bell.ball(beam, [0, -0.842, 0], [0.138, 0.147, 0.139])
        const mesh = bell.mesh()
        mesh.position.set(-3.47 + i, 2, -1.31)
        mesh.scale.setScalar(scale)
        g.scene.add(mesh)
        return mesh
      })
      for (const x of [-4, -1.93]) b.box(beam, [x, 1.44, -1.31], [0.106, 1.23, 0.109])
      b.box(wood, [-2.97, 2.04, -1.31], [2.39, 0.148, 0.142])
      let running = false,
        swing = 0,
        cue = 0,
        time = 0
      sync = (s) => {
        running = !!s.flags.mailDelivered
        delivered.visible = running
        if (s.panel?.point === 'sampleBell' && s.panel.cue) {
          cue = s.panel.cue === 'call' ? 0 : 1
          swing = time
        }
      }
      g.ticks.push((t) => {
        time = t
        bob.rotation.z = running ? 0.31 * Math.sin(3.1 * t) : 0
        bells.forEach((bell, i) => {
          bell.rotation.z =
            i === cue && swing > 0 ? 0.48 * Math.sin((t - swing) * 13) * Math.exp(-(t - swing) * 2) : 0
        })
      })
      break
    }
    case 'inn':
      place(-1.26, -3.19, 1.58, 1.15)
      herbBunch(g, 1.11, 3.14)
      herbBunch(g, 2.08, 2.86)
      warmth(g, -1.26, -3.19)
      mark('hearth', -1.26, -2.32)
      table(g, 3.48, -1.05, 2.09, 3.63)
      book(b, 3.47, 0.094, 0.884)
      mark('guestbook', 3.47, 0.12)
      for (const d of [-1, 1]) {
        const h = 0.446 + d * 0.126
        table(g, -1.3 + d * 1.98, -0.55, 0.816, 1.94, h)
        b.box(0x823742, [-1.3 + d * 1.98, h + 0.07, -0.55], [0.812, 0.167, 1.94])
        b.cylinder(paper, [3.44 + d * 0.33, 0.988, -1.71], 0.12, 0.089, 0.213)
      }
      barrel(g, -4.64, -2.93)
      break
    case 'post': {
      place(-2.59, -2.96, 1.69, 0.98)
      b.box(beam, [0.646, 2.2, -3.96], [2.94, 1.62, 0.21])
      b.box(edge, [0.646, 2.2, -3.81], [2.68, 1.37, 0.131])
      for (let i = 0; i < 4; i++) {
        const x = i * 0.525 - 0.177,
          y = 2.288 + Math.sin(i * 3.795) * 0.165
        b.box(paper, [x, y, -3.72], [0.47, 0.671, 0.047], [0, 0, Math.sin(i * 2.1) * 0.188])
        b.bud(0xad4134, [x, y + 0.204, -3.69], [0.064, 0.064, 0.044])
      }
      mark('sorting', -2.59, -2.18)
      table(g, 2.71, -1.71, 3.25, 1.47)
      mark('mailbag', 2.71, -1.48)
      for (let i = 0; i < 9; i++)
        b.box(
          i % 2 ? paper : 0xc48a5a,
          [1.66, 0.916 + 0.057 * i, -1.71],
          [0.7, 0.049, 0.582],
          [0, i * 0.22, 0]
        )
      const letter = part(g, 'Misrouted', [2.71, 0.936, -1.71], (b) => envelope(b, [0, 0, 0], 1.187))
      sync = (s) => {
        letter.visible = !s.flags.mailbag
      }
      b.ball(wood, [3.74, 1.34, -1.77], [0.408, 0.472, 0.39])
      b.bar(gold, [3.38, 1.49, -1.63], [4, 1.49, -1.61], 0.055)
      break
    }
    case 'machine': {
      const wheel = place(-1.46, -2.38, 1.48, 0.79, 1.44)
      const pinion = furniture(g, 'machine', 0.272, -2.39, 1.44)
      pinion.scale.setScalar(0.593)
      g.block(0.29, -2.4, 0.843, 0.69)
      b.box(beam, [0.27, 0.64, -2.66], [0.174, 1.49, 0.142])
      for (const y of [0.33, 0.89]) b.bar(edge, [-5.59, y, -3.73], [5.59, y, -3.73], 0.098)
      mark('gears', -1.46, -2.16)
      for (const d of [-1, 1]) b.beam(wood, [-1.46 + d * 0.99, 0.04, -2.88], [-1.46, 1.625, -2.88], 0.216)
      b.box(gold, [-1.46, 2.91, -2.33], [0.304, 0.31, 0.102], [0, 0, 0.785])
      b.box(beam, [2.89, 1.51, -2.52], [1.23, 3, 0.48])
      const level = part(g, 'ModelLevel', [2.89, 0.16, -2.23], (b) =>
        b.box(0x59c8ce, [0, 0.2195, 0], [0.87, 0.439, 0.142])
      )
      const float = part(g, 'ModelFloat', [2.89, 0.16, -2.071], (b) =>
        b.box(gold, [0, 0, 0], [0.586, 0.078, 0.068])
      )
      const gauge = motion(g, 0.413, (n) => {
        level.scale.y = Math.max(0.01, n)
        float.position.y = 0.16 + n * 0.439
      })
      for (let i = 0; i <= 6; i++)
        l.box(i === 4 ? gold : paper, [2.89, 0.16 + i * 0.439, -2.14], [i === 4 ? 1.07 : 0.55, 0.053, 0.093])
      g.block(2.89, -2.52, 0.97, 0.61)
      mark('gauge', 2.89, -2.25)
      barrel(g, -4.62, -1.86)
      let angle = -Math.PI
      let seen = false
      wheel.rotation.z = angle
      sync = (s) => {
        const n = s.puzzle.gears ?? s.puzzle.wheel ?? 4
        angle = (-n * TAU) / 8
        gauge(s.puzzle.sluice ?? (s.flags.sluice ? 4 : 0), seen)
        if (!seen) wheel.rotation.z = angle
        seen = true
      }
      let previous = 0
      g.ticks.push((t) => {
        wheel.rotation.z +=
          Math.atan2(Math.sin(angle - wheel.rotation.z), Math.cos(angle - wheel.rotation.z)) *
          (1 - Math.exp(-8 * Math.min(0.065, t - previous)))
        previous = t
        pinion.rotation.z = -wheel.rotation.z / 0.593 + Math.PI / 16
      })
      break
    }
    case 'grain':
      place(2.84, -2.17, 1.45, 1.07)
      for (const x of [-1.92, -0.96, 0, 0.96, 1.92]) herbBunch(g, x, 3.22, true)
      for (let i = 0; i < 5; i++) {
        const x = -0.45 + 0.266 * i
        b.box(edge, [x, 0.36, -3.874], [0.209, 0.74, 0.224])
      }
      mark('gnawed', 2.84, -1.72)
      b.bud(beam, [2.723, 0.327, -1.659], [0.217, 0.11, 0.058])
      for (let i = 0; i < 7; i++)
        b.bud(paper, [2.54 + i * 0.056, 0.429 - Math.sin(i) * 0.026, -1.61], [0.022, 0.073, 0.016])
      for (const x of [-4.86, -3.91, -2.93]) {
        barrel(g, x, -3.36)
        barrel(g, x, -2.29)
      }
      for (let i = 0; i < 88; i++) {
        const n = i / 88
        b.bud(
          gold,
          [-3.39 + n * 6, 0.066, 1.37 - n * 3 + 0.38 * Math.sin(6 * n) + g.rand() * 0.41],
          [0.075, 0.057, 0.112]
        )
      }
      mark('pawMarks', -2.7, 1.18)
      for (let i = 0; i < 10; i++) {
        const x = -3.39 + 0.61 * i,
          z = 0.87 - i * 0.25 + 0.38 * Math.sin(i * 0.61)
        b.ball(beam, [x, 0.03, z], [0.118, 0.014, 0.131])
        for (const d of [-1, 0, 1]) b.ball(beam, [x + 0.153, 0.03, z + d * 0.079], [0.055, 0.018, 0.048])
      }
      break
  }
  const canWalk = (x: number, z: number) => Math.abs(x) < 5.21 && z > -3.52 && z < 3.61 && g.free(x, z)
  return { spawn: { x: 0, z: 1.85 }, points, canWalk, sync }
}
