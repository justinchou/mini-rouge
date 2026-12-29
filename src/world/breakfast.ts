import * as T from 'three'
import { type Garden, shot } from './land'
import { TAU } from './clay'
import { part, bench, wheat, envelope, motion, ink, oak, brass, paper, rimGold } from './workshop'
import { sack } from './lands/ridgeCart'

export function breakfast(g: Garden, withSack = true) {
  const b = g.land
  bench(g, 5.663, 3.408, 2.637, 1.239, 0.796)
  b.box(0x9f3633, [5.69, 0.804, 3.41], [2.58, 0.028, 1.224])
  for (let i = 0; i < 42; i++) {
    const x = 4.482 + i * 0.059
    b.box(i % 2 ? paper : 0xe79e64, [x, 0.783, 4.031], [0.036, 0.099, 0.018])
  }
  for (const z of [3.009, 3.842]) b.box(paper, [5.69, 0.827, z], [2.596, 0.014, 0.034])
  for (let i = 0; i < 4; i++) {
    const x = 4.837 + i * 0.423,
      z = 3.023
    const c = [0x267d84, 0xb85938, 0x6e608a, 0x49698a][i]
    b.cylinder(c, [x, 0.964, z], 0.137, 0.093, 0.263, 16)
    b.ring(rimGold, [x, 1.093, z], 0.132, 0.015, [1.571, 0, 0], 16)
    b.cylinder(0x82402a, [x, 1.09, z], 0.117, 0.119, 0.012, 16)
    b.ring(c, [x + 0.132, 0.975, z], 0.061, 0.016)
    b.cylinder(paper, [x, 0.849, z], 0.185, 0.14, 0.027, 16)
  }
  b.cylinder(0x88684a, [6.437, 0.913, 3.518], 0.35, 0.323, 0.142, 20)
  for (let j = 0; j < 4; j++) {
    b.cylinder(j % 2 ? 0xf0bd75 : 0xd89443, [6.439, 0.991 + j * 0.048, 3.515], 0.306, 0.301, 0.056, 20)
    for (let k = 0; k < 6; k++)
      b.bud(
        0xa85328,
        [6.432 + g.rand() * 0.352 - 0.176, 1.016 + j * 0.048, 3.39 + g.rand() * 0.248],
        [0.039, 0.006, 0.027]
      )
  }
  b.cylinder(0xe1c18a, [4.774, 0.952, 3.571], 0.166, 0.16, 0.24, 16)
  b.cylinder(0xb52649, [4.774, 1.078, 3.571], 0.163, 0.161, 0.016, 16)
  b.ring(paper, [4.774, 1.084, 3.571], 0.174, 0.018, [1.57, 0, 0])
  b.bar(brass, [4.784, 1.059, 3.587], [4.491, 1.399, 3.317], 0.019)
  b.bud(rimGold, [4.491, 1.389, 3.317], [0.038, 0.066, 0.036])
  for (let j = 0; j < 3; j++) envelope(b, [5.46 + 0.072 * j, 0.851 + j * 0.042, 3.514], 1.02)
  if (withSack) {
    sack(b, [7.599, 0, 2.243], 1.928)
    wheat(b, [7.579, 0.827, 2.85], 1.367)
  }
  const vat = part(g, 'WashBasin', [6.851, 0, 5.022], (b) => {
    b.cylinder(0xab7448, [0, 0.256, 0], 0.667, 0.561, 0.512, 16)
    for (let i = 0; i < 16; i++) {
      const t = (i * TAU) / 16
      b.box(
        0x794533,
        [Math.sin(t) * 0.618, 0.253, Math.cos(t) * 0.618],
        [0.016, 0.495, 0.016],
        [-0.192, t, 0]
      )
    }
    for (let j = 0; j < 2; j++)
      b.ring(ink, [0, 0.12 + j * 0.297, 0], 0.593 + j * 0.067, 0.033, [1.571, 0, 0], 16)
    b.ring(0xebb87c, [0, 0.519, 0], 0.641, 0.046, [1.571, 0, 0], 16)
    b.cylinder(0x57aabb, [0, 0.523, 0], 0.623, 0.603, 0.024, 24)
    b.ring(0xa3f4ed, [0.084, 0.543, -0.13], 0.284, 0.011, [1.571, 0, 0])
  })
  const push = motion(g, 0.84, (v) => {
    vat.position.x = 6.751 + v * 0.565
  })
  g.block(7.01, 5.02, 0.894, 0.673)
  g.shade.put(7.072, 5.12, 1.2, 1.11)
  const paw = part(g, 'JamPaw', [5.542, 0.972, 3.553], (b) => {
    b.ball(0xaf2741, [0, 0, 0.042], [0.092, 0.006, 0.057])
    for (const d of [-1, 0, 1])
      b.ball(0xbf2e41, [d * 0.095, 0.004, -0.07 + d * d * 0.037], [0.032, 0.006, 0.046])
  })
  b.cylinder(oak, [7.925, 1.264, 2.149], 0.072, 0.131, 2.531)
  const sign = part(g, 'DoubleWheat', [7.471, 2.193, 2.16], (b) => {
    b.box(0x673934, [0, 0, 0], [1.098, 0.847, 0.105])
    b.box(0xd8954a, [0, 0, 0.061], [0.957, 0.699, 0.021])
    wheat(b, [0, 0, 0.088], 1.25)
  })
  const flip = motion(g, 0.574, (value) => {
    sign.rotation.y = -1.161 + value * 0.847
  })
  const bell = part(g, 'BellSign', [-8.711, 2.128, 2.47], (b) => {
    b.box(0x246369, [0, 0, 0], [0.96, 0.952, 0.109])
    b.cylinder(brass, [0, 0.043, 0.143], 0.143, 0.251, 0.385)
    b.ball(rimGold, [0, -0.198, 0.196], [0.072, 0.08, 0.072])
    b.ring(brass, [0, 0.236, 0.147], 0.094, 0.029)
  })
  const lamp = new T.PointLight(0xffb369, 2.43, 3.698)
  lamp.position.set(5.71, 2.584, 4.162)
  g.scene.add(lamp)
  g.light.put(5.9, 3.87, 2.66, 1.549, 0xffc862, 0.342)
  const path = part(g, 'MountainPath', [3.66, 0, -7.513], (b) => {
    b.cylinder(ink, [0, 1.15, 0], 0.091, 0.138, 2.322)
    b.box(0x2c536d, [0, 1.754, 0], [1.392, 0.71, 0.133])
    for (const d of [-1, 1]) b.beam(paper, [d * 0.448, 1.519, 0.108], [0, 2.001, 0.108], 0.071)
  })
  let viewing = '',
    detail = false
  g.sync.push((s, previous, action) => {
    const f = s.flags
    if (!s.panel) viewing = ''
    else if (s.panel.point !== 'ridgeAside') viewing = s.panel.point
    if (action?.type === 'choose') detail = action.id === 'sack'
    else detail = false
    bell.visible = !!f.ridgeChimeSign
    path.visible = !!f.ridgeBreakfast && !f.summitVillage
    paw.visible = !!f.ridgePaw
    push(Number(viewing === 'ridgeBreakfast' || !!f.ridgeBreakfast), !!previous)
    const wrong = action?.type === 'choose' && (action.id === 'bell' || action.id === 'dove')
    flip(Number(!!wrong || !!f.ridgeBreadSign || !!f.ridgeBreakfast), !!previous)
  })
  return () => {
    if (detail) return shot([6.38, 1.696, 4.394], [7.633, 1.087, 2.377], 48)
    if (viewing === 'ridgeBreakfast' || viewing === 'summitMeal')
      return shot([4.196, 2.536, 8.062], [5.304, 0.963, 3.74], 39)
  }
}
