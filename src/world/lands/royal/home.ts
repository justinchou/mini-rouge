import * as T from 'three'
import { breakfast } from '../../breakfast'
import { village } from '../../village'
import { shot, type Garden, type Terrain } from '../../land'
import { bench, brass, ink, rimGold, part, motion } from '../../workshop'
import { drive, reveal, sides, teal, scarlet } from '../regions/craft'
import { frames } from './court'

// 把两枚邮戳做在信封背面。纸张转向时，字和图案都跟着转动。
function stamp(parent: T.Object3D, text: string, y: number, color: string) {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 152
  const ctx = c.getContext('2d')!
  ctx.strokeStyle = ctx.fillStyle = color
  ctx.lineWidth = 9
  ctx.strokeRect(8, 9, 496, 134)
  ctx.font = 'bold 101px sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, 256, 78)
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  const mat = new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
  mat.addEventListener('dispose', () => tex.dispose())
  const mesh = new T.Mesh(new T.PlaneGeometry(0.814, 0.24), mat)
  mesh.name = text
  mesh.position.set(0.031, 0.034, -y)
  mesh.rotation.x = -Math.PI / 2
  mesh.rotation.z = text === '送达' ? 0.063 : -0.045
  parent.add(mesh)
  return mesh
}

function letter(g: Garden) {
  // 晨曦村井台前新搭的窄门楣，后面仍留井绳和旧屋瓦。
  const b = g.land
  for (const d of sides) {
    b.box(ink, [5.05 + d * 1.42, 1.28, 1.277], [0.142, 2.56, 0.17])
    b.box(brass, [5.05 + d * 1.42, 2.21, 1.277], [0.183, 0.28, 0.186])
    b.beam(ink, [5.05 + d * 1.42, 1.92, 1.277], [5.05 + d * 0.914, 2.43, 1.277], 0.111)
  }
  b.box(0x9c543a, [5.05, 2.531, 1.277], [3.26, 0.17, 0.28])
  b.box(brass, [5.05, 2.617, 1.277], [3.26, 0.043, 0.29])
  bench(g, 5.28, 2.064, 1.88, 0.862, 0.94)
  bench(g, 6.897, 2.159, 1.344, 1.039, 0.756)
  for (const d of sides) b.box(brass, [6.897 + d * 0.535, 0.683, 2.687], [0.091, 0.151, 0.043])
  const note = part(g, '北岭退信', [5.25, 1.031, 2.082], (b) => {
    b.box(0xffe6ad, [0, 0, 0], [1.33, 0.054, 0.731])
    b.tri(0xeec18a, [-0.657, -0.033, 0.349], [0, -0.039, -0.142], [0.657, -0.033, 0.349])
    b.cylinder(scarlet, [0, -0.047, -0.119], 0.121, 0.121, 0.036, 14)
    for (let i = 0; i < 4; i++) {
      const p = 0.684 - i * 0.046
      b.tri(
        teal,
        [-0.387, -0.038, 0.2 - i * 0.09],
        [-p, -0.038, 0.2 - i * 0.09],
        [-0.387, -0.038, 0.025 - i * 0.09]
      )
    }
    for (let i = 0; i < 11; i++) {
      const a = i * 0.29
      b.box(brass, [-0.5 + 0.114 * Math.sin(a), 0.032, 0.114 * Math.cos(a)], [0.021, 0.012, 0.047], [0, a, 0])
    }
  })
  stamp(note, '查无此村', -0.147, '#875448')
  const print = stamp(note, '送达', 0.129, '#c21b15')
  const jam = reveal(
    g,
    '果酱爪印',
    [0, 0, 0],
    (b) => {
      b.ball(0xa32c3b, [0.407, -0.047, -0.011], [0.094, 0.014, 0.072])
      for (const i of [-1, 0, 1])
        b.ball(0xb92c4a, [0.407 + i * 0.093, -0.047, 0.107 - 0.029 * i * i], [0.033, 0.014, 0.056])
    },
    (s) => !!s.flags.ridgePaw
  )
  note.add(jam)
  const seal = part(g, '送达邮戳', [5.281, 1.102, 1.957], (b) => {
    b.box(ink, [0, 0.061, 0], [0.82, 0.113, 0.244])
    b.box(brass, [0, 0.144, 0], [0.768, 0.073, 0.201])
    b.cylinder(0x9a2d27, [0, 0.267, 0], 0.074, 0.117, 0.237)
    b.ball(scarlet, [0, 0.413, 0], [0.131, 0.137, 0.122])
  })
  drive(
    g,
    (s) => Math.min(s.puzzle.summitDoor || 0, 2),
    (t) => {
      note.position.x = 5.25 - 0.25 * Math.max(0, 1 - t) + 0.252 * (1 - Math.abs(t - 1))
      note.rotation.x = Math.PI * Math.min(0, Math.max(-1, t - 2))
      note.position.y = 1.031 + 0.433 * Math.max(0, Math.sin((t - 1) * Math.PI)) + 0.19 * Math.max(0, 1 - t)
    },
    0.72
  )
  const press = motion(g, 0.82, (t) => {
    seal.position.y = 1.083 + 0.56 * Math.abs(2 * t - 1)
    seal.visible = t < 0.97
    print.visible = t >= 0.485
  })
  g.sync.push((s, old) => {
    if (!s.flags.summitDoor) {
      print.visible = false
      seal.visible = false
    } else if (old && !old.flags.summitDoor) {
      press(0)
      press(1, true)
    } else if (!old) press(1)
  })
}

export function home(g: Garden): Terrain {
  village(g)
  breakfast(g, false)
  letter(g)
  const b = g.land
  b.bud(0x975f40, [-3.685, 0.023, -1.531], [0.666, 0.039, 0.453])
  const mark = reveal(
    g,
    '新爪印',
    [-3.685, 0.052, -1.531],
    (b) => {
      b.ball(0x603e35, [0, 0, 0], [0.146, 0.012, 0.18])
      b.bud(0x412621, [0, 0, 0.149], [0.093, 0.014, 0.144])
      b.bud(0xbe8959, [0.028, 0.009, 0.293], [0.144, 0.027, 0.032])
    },
    (s) => s.puzzle.summitPalm > 0 || !!s.flags.summitPalm
  )
  drive(
    g,
    (s) => !!s.puzzle.summitPalm || !!s.flags.summitPalm,
    (t) => mark.scale.setScalar(0.11 + 0.89 * t)
  )
  b.bar(brass, [7.921, 0.584, 5.11], [7.376, 0.612, 5.571], 0.029)
  b.ball(rimGold, [7.316, 0.616, 5.625], [0.106, 0.039, 0.148], [0, -0.79, 0])
  b.ball(0xb51e38, [7.316, 0.641, 5.625], [0.091, 0.035, 0.112], [0, -0.79, 0])
  g.block(-3.08, -0.511, 1.73, 1.04)
  const delivery = shot([4.887, 2.782, 2.816], [5.214, 1.026, 2.075], 39)
  const shots = frames(
    g,
    {
      Gate: shot([1.27, 2.23, -3.76], [-1, 1.07, -6.82], 46),
      Palm: shot([-2.56, 1.64, 4.43], [-2.98, 1.118, 0], 39),
      Door: shot([5.059, 2.871, 2.827], [5.381, 1.026, 2.075], 41)
    },
    'summit'
  )
  let meal = 0,
    paw = 0
  g.sync.push((s, old) => {
    if (
      s.panel?.point === 'summitDoor' &&
      s.puzzle.summitDoor === 1 &&
      s.flags.ridgePaw &&
      !old?.puzzle.summitDoor
    )
      paw = 1.63
    if (s.panel?.point === 'summitMeal' && old?.panel?.point !== 'summitMeal') meal = 1.82
  })
  g.ticks.push((_, dt) => {
    meal = Math.max(0, meal - dt)
    paw = Math.max(0, paw - dt)
  })
  const spawn = { x: 0, z: -8 }
  return {
    spawn,
    entries: { summitGate: spawn },
    canWalk: (x, z) => Math.abs(x) < 10.68 && z >= -8.87 && z < 8.51 && g.free(x, z),
    surface: ({ x, z }) => (Math.abs(Math.hypot(x, z) - 2.6) < 0.34 ? 'stone' : g.groundAt(x, z)),
    cameraShot(s) {
      if (s.panel?.point === 'summitDoor' && s.puzzle.summitDoor === 1 && s.flags.ridgePaw && paw > 0)
        return shot([5.831, 2.571, 4.671], [6.048, 1.359, 2.11], 38)
      if (s.panel?.point === 'summitMeal')
        return meal > 0
          ? shot([6.841, 1.59, 7.299], [7.64, 0.735, 5.295], 37)
          : shot([5.19, 3.789, 10.71], [5.7, 0.984, 4.18], 40)
      if (s.panel?.point === 'summitPalm' && s.puzzle.summitPalm)
        return shot([-2.812, 0.773, 2.48], [-3.079, 0.815, 0.425], 33)
      if (s.panel?.point === 'summitAside' && s.flags.summitDoor) return delivery
      if (s.panel?.point === 'summitAside' && s.flags.summitPalm && !s.puzzle.summitDoor)
        return shot([-4.261, 1.37, 0.019], [-3.682, 0.096, -1.516], 34)
      if (s.panel?.point === 'summitDoor' && !s.puzzle.summitDoor)
        return shot([3.028, 2.38, 3.51], [4.677, 1.192, 1.829], 46)
      return shots(s)
    }
  }
}
