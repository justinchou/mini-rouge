import * as T from 'three'
import { Clay, TAU, type V } from './clay'
import type { Garden } from './land'
import { brass, iron, part, rimGold } from './workshop'

const silver = 0xe5ebf2

// 四芒星的每个面都有独立的亮度，灯芯熄灭时仍保留玻璃本色。
function star(b: Clay, color: number, x: number, y: number, z: number, r: number) {
  const tip = (i: number): V => {
    const a = (i * TAU) / 8
    const size = i % 2 ? r * 0.43 : r
    return [x + size * Math.cos(a), y + size * Math.sin(a), z]
  }
  for (let i = 0; i < 8; i++)
    b.tri(color, tip(i), tip(i + 1), [x, y, z + r * 0.52], i % 2 ? [0.52, 0.65, 1] : [1, 0.93, 1.32])
}

export function starLamps(g: Garden, x: number, z: number) {
  const b = g.land
  b.cylinder(0x667695, [x, 0.484, z], 0.633, 0.977, 0.956, 8)
  b.cylinder(brass, [x, 0.941, z], 0.738, 0.777, 0.19, 8)
  b.cylinder(iron, [x, 1.051, z], 0.63, 0.669, 0.064, 16)
  const lamps = [0xffb328, silver, 0x379eff].map((color, i) => {
    const dx = x + 0.72 * (i - 1)
    const y = i === 1 ? 2.26 : 1.73
    const mount = i === 1 ? silver : brass
    b.bar(mount, [x + 0.39 * (i - 1), 1, z], [dx, y - 0.35, z], 0.082, 0.05)
    b.cylinder(mount, [x + 0.44 * (i - 1), 1.103, z], 0.111, 0.139, 0.086, 12)
    b.cylinder(mount, [dx, y - 0.37, z], 0.144, 0.077, 0.124)
    b.ring(iron, [dx, y, z], 0.365, 0.057, undefined, 32)
    b.ring(mount, [dx, y, z + 0.047], 0.365, 0.027, undefined, 32)
    for (let j = 0; j < 4; j++)
      b.bud(
        mount,
        [dx + 0.36 * Math.cos((j * TAU) / 4), y + 0.36 * Math.sin((j * TAU) / 4), z + 0.07],
        [0.052, 0.052, 0.041]
      )
    const lens = part(
      g,
      ['GoldLamp', 'SilverLamp', 'BlueLamp'][i],
      [dx, y, z],
      (b) => {
        star(b, color, 0, 0, 0.071, 0.334)
        b.ring(color, [0, 0, 0.054], 0.304, 0.014, undefined, 32)
      },
      true
    )
    const glow = g.glow([dx, y, z + 0.04], 1.54, 0.66, color)
    const pool = new T.PointLight(color, 0, 3.18)
    pool.position.set(dx, y - 0.32, z + 0.45)
    g.scene.add(pool)
    return (on: boolean) => {
      lens.material.color.setScalar(on ? 1.24 : 0.72)
      glow.visible = on
      pool.intensity = on ? 1.76 : 0
    }
  })
  g.sync.push((s) => {
    const count = s.flags.star ? lamps.length : (s.puzzle.star ?? 0)
    lamps.forEach((light, i) => light(i < count))
  })
  g.shade.put(x, z, 1.54, 1.4)
  g.block(x, z, 1.08)
}

// 以同一条龙的轮廓镜雕出相向的母子，额角、鳍和眼窝分层嵌入石面。
function relief(b: Clay) {
  const dragon = new T.Shape()
  dragon.moveTo(-0.32, 0)
  dragon.quadraticCurveTo(-0.18, 0.01, -0.17, 0.1)
  dragon.quadraticCurveTo(-0.12, 0.18, -0.065, 0.18)
  dragon.lineTo(-0.055, 0.324)
  dragon.lineTo(0.014, 0.209)
  dragon.quadraticCurveTo(0.119, 0.235, 0.192, 0.373)
  dragon.quadraticCurveTo(0.226, 0.246, 0.151, 0.144)
  dragon.lineTo(0.286, 0.194)
  dragon.quadraticCurveTo(0.271, 0.064, 0.209, 0.036)
  dragon.lineTo(0.303, 0.012)
  dragon.lineTo(0.19, -0.071)
  dragon.bezierCurveTo(0.196, -0.18, 0.314, -0.251, 0.151, -0.414)
  dragon.bezierCurveTo(0.032, -0.294, 0.044, -0.107, -0.095, -0.15)
  dragon.quadraticCurveTo(-0.366, -0.204, -0.32, 0)
  const carving = new T.ExtrudeGeometry(dragon, {
    depth: 0.054,
    bevelSegments: 2,
    bevelThickness: 0.022,
    bevelSize: 0.015,
    curveSegments: 7
  })
  for (const d of [-1, 1]) {
    const small = d < 0
    b.at([d * 0.346, small ? 0 : 0.125, 0.196], 0, small ? 0.77 : 1, () => {
      b.shape(carving, small ? 0x92f2df : 0xc0ccff, [0, 0, 0], [d, 1, 1])
      b.ball(0x183857, [-0.082 * d, 0.051, 0.08], [0.043, 0.052, 0.025])
      b.ball(0xffffff, [-0.095 * d, 0.07, 0.105], [0.012, 0.012, 0.012])
      b.bud(0x335569, [-0.278 * d, -0.04, 0.081], [0.021, 0.015, 0.014])
      b.bud(rimGold, [d * 0.116, 0.113, 0.089], [0.03, 0.125, 0.034], [0, 0, -0.67 * d])
      for (let i = 0; i < 3; i++)
        b.bud(
          small ? 0x359f9e : 0x637bb8,
          [(0.078 + i * 0.037) * d, -0.04 - i * 0.084, 0.083],
          [0.079 - i * 0.01, 0.025, 0.015],
          [0, 0, 0.46 * d]
        )
    })
  }
  carving.dispose()
}

export function echoStone(g: Garden, x: number, z: number) {
  const b = g.land
  b.cylinder(0x526784, [x, 0.26, z], 0.672, 1, 0.52, 12)
  b.cylinder(brass, [x, 0.52, z], 0.755, 0.722, 0.12, 12)
  b.cylinder(0x42637a, [x, 0.64, z], 0.621, 0.737, 0.18, 12)
  g.shade.put(x, z, 1.5, 1.34)
  g.block(x, z, 1.08)
  const slab = new Clay()
  const front: V = [Math.PI / 2, 0, 0]
  slab.cylinder(0x34738a, [0, 0, 0], 0.991, 0.991, 0.248, 56, front)
  slab.ring(0x679eb2, [0, 0, 0], 0.949, 0.104, undefined, 56)
  slab.cylinder(0x183955, [0, 0, 0.143], 0.817, 0.856, 0.077, 56, front)
  slab.ring(silver, [0, 0, 0.171], 0.817, 0.024, undefined, 56)
  slab.ring(brass, [0, 0, 0.12], 0.976, 0.027, undefined, 56)
  for (let i = 0; i < 32; i++) {
    const a = (i * TAU) / 32
    slab.bud(
      i % 4 ? silver : rimGold,
      [0.902 * Math.cos(a), 0.902 * Math.sin(a), 0.147],
      [i % 4 ? 0.037 : 0.092, 0.04, 0.031],
      [0, 0, a]
    )
  }
  star(slab, rimGold, 0, 0.516, 0.209, 0.185)
  relief(slab)
  const surface = slab.mesh()
  surface.material.dispose()
  const stone = new T.Mesh(
    surface.geometry,
    new T.MeshPhongMaterial({ vertexColors: true, side: T.DoubleSide, shininess: 46, specular: 0x7ea9bc })
  )
  stone.name = 'EchoStone'
  stone.position.set(x, 1.678, z)
  stone.rotation.set(-0.28, -0.18, 0, 'YXZ')
  g.scene.add(stone)
  const notes = [-0.523, -0.373, -0.118, 0.143, 0.404].map((dx, i) => {
    const note = part(
      g,
      'EchoNote' + i,
      [dx, -0.478, 0.216],
      (b) => {
        if (i < 2) b.ball(0x85ffea, [0, 0, 0], [0.06, 0.06, 0.03])
        else b.box(0xbbcfff, [0, 0, 0], [0.195, 0.078, 0.045])
      },
      true
    )
    stone.add(note)
    return note
  })
  const wave = part(g, 'EchoWave', [0, 0, 0.32], (b) => b.ring(0xffffff, [0, 0, 0], 0.35, 0.015), true)
  stone.add(wave)
  wave.visible = false
  wave.material.transparent = true
  wave.material.depthWrite = false
  const glow = g.glow([x, 1.7, z - 0.21], 3.71, 0.46, 0x68eeef)
  let age = 1,
    duration = 0.4
  g.sync.push((s, before, action) => {
    const n = s.flags.echo ? notes.length : (s.puzzle.echo ?? 0)
    glow.visible = n === notes.length
    notes.forEach((note, i) => {
      note.visible = !!s.flags.star || n > 0
      note.material.color.setScalar(i < n ? 1.48 : 0.25)
    })
    if (!before) age = 1
    if (before?.panel?.point !== 'echo' || action?.type !== 'choose') return
    const call = action.id === '0'
    age = 0
    duration = call ? 0.43 : 0.83
    wave.position.set(call ? -0.124 : 0.075, call ? -0.044 : 0.062, 0.319)
    wave.material.color.set(!n ? 0xff976f : call ? 0x85ffea : 0xbbcfff)
  })
  g.ticks.push((_, dt) => {
    age = Math.min(1, age + dt / duration)
    wave.visible = age < 1
    wave.scale.setScalar(0.12 + age * 1.98)
    wave.material.opacity = 1 - age
  })
}
