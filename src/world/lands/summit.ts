import * as T from 'three'
import type { GameState } from '../../../shared/game'
import { support } from '../../../shared/combat'
import { guides, posts } from '../../../shared/lands/summit'
import type { Ending } from '../../../shared/journey'
import { TAU } from '../clay'
import { shot, type Garden, type Landscape, type Shot, patch, pine, path, ground } from '../land'
import { brass, iron, ink, oak, paper, part, cable, bench } from '../workshop'
import {
  drive,
  sides,
  scarlet,
  teal,
  post,
  lamp,
  foot,
  planks,
  reveal,
  deck,
  sail,
  light,
  arch,
  fire,
  pennant
} from './regions/craft'
import { bell, elder } from './regions/woods'
import { beam, lens } from './regions/sea'
import { flask } from './regions/flats'
import { contact, beacon, book, compass, frames, night, pave, pool, spire } from './royal/court'
import { watch, road, tide } from './royal/crossings'
import { chorus, relic } from './royal/chorus'
import { home } from './royal/home'

const finishes = {
  watch: 'summitRelease',
  road: 'summitReceipt',
  tide: 'summitCalendar',
  chorus: 'chorusAnswered'
}

function mountain(g: Garden, end: Ending, battle: boolean, ferry: boolean) {
  const b = g.land
  if (end === 'watch') light(g, 0xb8b1eb, 0xffc57a, 0x9375ff, 0x534978, 0.032, 0.86)
  if (end === 'road') light(g, 0xffdbaf, 0xffce8f, 0xff9564, 0xd48b68, 0.031, 1.01)
  if (end === 'tide') light(g, 0x89ebf1, 0xffdc9d, 0x57dce9, 0x3c778a, 0.038, 0.94)
  if (end === 'chorus') light(g, 0xcdb0ff, 0xffdaaf, 0x92e8ff, 0x675890, 0.017, 0.93)
  const sky = g.scene.getObjectByName('Horizon') as T.Mesh<T.SphereGeometry, T.ShaderMaterial>
  sky.material.uniforms.morning.value =
    end === 'road' ? 0.94 : end === 'watch' ? 0.08 : end === 'tide' ? 0.45 : 0.23
  for (const d of sides) {
    for (let i = 0; i < 17; i++) {
      const x = d * (12.7 + g.rand() * 2.36),
        z = 16.3 - i * 2.11
      const size = 0.61 + g.rand() * 2.16
      if (end === 'watch' && ferry && d < 0 && Math.abs(z) < 5) continue
      b.rock(
        g.pick([0x556476, 0x524657, 0x505977]),
        [x, -0.41, z],
        [size, 1.41 * size, size * 1.33],
        [0.31, g.rand(), 0.1]
      )
      if (i % 2 === 0) pine(g, x, z, 4 + g.rand() * 4, -0.37)
      else patch(g, x - d * 1.81, z, 0.64)
    }
    for (let i = 0; i < 21; i++) {
      const x = d * (14 + g.rand() * 13),
        z = g.rand() * 31 - 23
      b.rock(0x2d3454, [x, -4, z], [4, 5 + g.rand() * 11, 4], [0, 1, 0.26])
    }
    if (end === 'road') elder(g, d * 12, -4.6, 6.49, 0.44)
    if (end === 'tide')
      for (let k = 0; k < 3; k++) spire(b, d * 12.614, -5.823 + k * 4.56, 4.4 + 1.4 * k, 0.74)
  }
  if (end !== 'chorus') {
    for (let i = -11; i <= 11; i++) {
      const x = i * 2.15,
        z = -20.41 - g.rand() * 5.16
      b.rock(0x404762, [x, -3, z], [2.6, 3.61 + g.rand() * 3.42, 2.73])
      pine(g, x, z, 2.52 + g.rand() * 3.62)
    }
  }
  if (battle) {
    pave(g, 0, 3.05, 21, 11.94, end === 'road' ? 0x917361 : 0x55647d)
    if (end === 'watch' && ferry) pave(g, 3.31, -6.34, 14.4, 6.82)
    else if (end !== 'road' && end !== 'tide') pave(g, 0, -6.34, 21, 6.82)
    if (end === 'watch') compass(g, 0, 0.32, 2.72)
    return
  }
  ground(
    g,
    [path(1.54, [0, 17], [0, 5]), path(1.52, [-9, 13], [0, 8], [9, 13]), path(1.37, [-10, 7], [9, 7])],
    'dusk',
    [-13, 13, 4.74, 18]
  )
  ground(
    g,
    [path(1.37, [gateX, -6], [-3, -8], [2, -9], [-1, -10], [-6, -12], [0, -13], [5, -12], [10, -16])],
    'dusk',
    [-13, 13, -18, -6.41]
  )
  const tint = end === 'road' ? 0x9e7956 : end === 'tide' ? 0x476b7b : 0x525775
  const floor = (x1: number, x2: number, z1: number, z2: number) =>
    pave(g, (x1 + x2) / 2, (z1 + z2) / 2, x2 - x1, z2 - z1, tint)
  if (end === 'road') {
    floor(-12, -2.43, -6.41, 0)
    floor(2.43, 12, -6.41, 0)
    floor(-12, 12, 0, 4.74)
  } else if (end === 'tide') {
    floor(-12, -2.155, -6.41, -3.375)
    floor(2.155, 12, -6.41, -3.375)
    floor(-12, 12, -3.375, 4.74)
  } else if (end === 'watch' && ferry) {
    floor(-12, -7.46, -6.41, -3.31)
    floor(-7.46, 12, -6.41, 4.74)
    planks(b, -8.17, -0.31, 1.447, 5.97)
  } else floor(-12, 12, -6.41, 4.74)
}

function camp(g: Garden) {
  const b = g.land
  bench(g, 0, 12, 1.91, 0.97)
  book(b, 0, 12)
  arch(g, 0, 11.31, 3.13, 2.38)
  for (const d of sides) {
    sail(
      b,
      [-1.91, 2.31, 11.32 + d * 1.37],
      [1.91, 2.31, 11.32 + d * 1.37],
      [-1.91, 3.13, 11.32],
      [1.91, 3.13, 11.32],
      0x934233,
      0.076
    )
    foot(g, d * 1.58, 11.31, 0.162)
    lamp(b, [d * 1.56, 1.76, 11.52])
    g.glow([d * 1.56, 1.76, 11.677], 2.73)
  }
  for (let i = 0; i < 3; i++) {
    reveal(
      g,
      '签到' + i,
      [-0.361 + 0.39 * i, 0.991, 11.98],
      (b) => b.cylinder(scarlet, [0, 0, 0], 0.099, 0.099, 0.02),
      (s) => !!s.journey?.choices[(['harbor', 'grove', 'salt'] as const)[i]]
    )
  }
  fire(g, 4, 6)
  pool(g, -12.14, 11.97, 2.72, 7.1, 0.062)
  // 来路分别保留船镜与岸镜、车钟与哨钟、搭棚与迁徙留下的实物。
  const mirror = part(g, '接应镜', [-10.08, 1.41, 13], (b) => {
    lens(b, 1)
    b.bar(iron, [0, -1.337, 0], [0, -0.34, 0], 0.079)
  })
  const ray = beam(g, [-10.08, 1.41, 13], 4.39, 0.873)
  drive(
    g,
    (s) => !!s.flags.summitLan,
    (t) => {
      mirror.rotation.y = 1.41 + t * 1.44
      ray.visible = t > 0.04
      ray.rotation.set(-0.281, mirror.rotation.y - Math.PI, 0, 'YXZ')
    }
  )
  const skiff = reveal(
    g,
    '船镜座',
    [-10.69, 0.221, 13],
    (b) => {
      b.bud(oak, [0, 0, 0], [0.796, 0.297, 1.641])
      b.box(teal, [0, 0.28, 0], [1.11, 0.091, 1.62])
    },
    (s) => s.journey?.choices.harbor === 'ship'
  )
  g.sync.push((s) => {
    mirror.position.x = skiff.visible ? -10.69 : -10.08
    ray.position.x = mirror.position.x
  })
  post(b, -10.08, 13, 1.11)
  foot(g, -10.08, 13, 0.58, 0.39)
  b.bud(0x278b92, [-9, 0.034, 9], [0.82, 0.044, 0.78])
  reveal(
    g,
    '引缆',
    [-9, 0, 9],
    (b) => cable(b, [0, 0.116, 0], [-1.38, 0.43, 0.86], 0.043, 0.092),
    (s) => !!s.flags.summitBeam && s.journey?.choices.harbor === 'ship'
  )
  reveal(
    g,
    '路钉',
    [-9, 0, 9],
    (b) => post(b, 0, 0, 0.57),
    (s) => !!s.flags.summitBeam && s.journey?.choices.harbor === 'shore'
  )
  elder(g, -5.79, 10.01, 3.68, 0.34)
  foot(g, -5.79, 10.01, 0.489)
  for (let i = 0; i < 2; i++)
    beacon(g, -4.91 + i * 1.86, 9.71, (s) => s.puzzle.summitQing > i || !!s.flags.summitQing, 1.21 + 1.04 * i)
  arch(g, -4, 6, 2.47, 2.46)
  const chime = part(g, '低铃', [-4, 2.11, 6], (b) => bell(b, [0, 0, 0], 1.27))
  drive(
    g,
    (s) => !!s.flags.summitQing,
    (t) => (chime.position.y = 1.737 - 0.47 * t)
  )
  reveal(
    g,
    '旧铃线',
    [-4, 2.04, 6],
    (b) => cable(b, [0, 0, 0], [1.29, -1.28, 0.09], 0.037, 0.3),
    (s) => !s.flags.summitBell
  )
  const benchSeat = reveal(
    g,
    '长凳',
    [-4, 0.56, 6.06],
    (b) => b.box(oak, [0, 0, 0], [2.18, 0.17, 0.62]),
    (s) => s.journey?.choices.grove === 'cart'
  )
  drive(
    g,
    (s) => !!s.flags.summitBell,
    (t) => (benchSeat.rotation.x = 1.48 * (1 - t))
  )
  foot(g, -4, 6, 1.27, 0.329)
  pennant(g, 10.34, 13, 2.091, scarlet)
  for (const d of sides) post(b, 9 + d * 1.32, 9, 2.239)
  sail(b, [7.54, 2.059, 10.2], [10.47, 2.059, 10.2], [7.54, 2.437, 8.4], [10.47, 2.437, 8.4], 0x306779)
  const flap = part(g, '风墙', [7.67, 2.21, 9], (b) =>
    sail(b, [0, -1.61, 0], [2.69, -1.61, 0], [0, 0, 0], [2.69, 0, 0], 0xb34f38)
  )
  drive(
    g,
    (s) => s.journey?.choices.salt === 'roam' && !!s.flags.summitShuo,
    (t) => (flap.rotation.y = 0.72 * t)
  )
  reveal(
    g,
    '低杆水壶',
    [7.65, 0.616, 9.21],
    (b) => flask(b, [0, 0, 0]),
    (s) => s.puzzle.summitTent > 0 && s.journey?.choices.salt === 'station'
  )
  foot(g, 9, 9, 1.31, 0.21)
  // 中央路口可见两组的信物，接错时连接落到地面。
  for (let i = 0; i < 2; i++) {
    const x = i ? 0.65 : -0.65
    post(b, x, 8, 1.14)
    for (const id of ['harbor', 'grove', 'salt'] as const) {
      reveal(
        g,
        '接应' + id + i,
        [x, 1.39, 8],
        (b) => relic(b, id, [0, 0, 0], 1.26),
        (s) => support(s)[i]?.id === id && (i ? !!s.flags.summitJoint : !!s.flags[posts[id][1]])
      )
    }
  }
  const knot = part(g, '交接绳', [-0.62, 1.16, 8], (b) => cable(b, [0, 0, 0], [1.24, 0, 0], 0.044, 0.132))
  drive(
    g,
    (s) => (s.flags.summitJoint ? 1 : s.flags.summitDisconnected ? 0 : 0.37),
    (t) => (knot.rotation.z = (t - 1) * 0.914)
  )
  foot(g, 0, 8, 0.71, 0.18)
}

// 北碑和河谷都占据中央通道，东北岸留出一处所有路线都可到达的关口。
const gateX = 5.64
function descent(g: Garden, end: Ending) {
  for (let i = -6; i <= 6; i++) {
    const x = gateX + 2.032 * i
    if (i && x < 12) g.land.rock(stoneColor(i), [x, 0.221, -6.432], [1.046, 0.756, 0.217])
  }
  for (let i = 0; i < 3; i++)
    g.land.rock(stoneColor(i), [-8.61 - i * 1.81, 0.22, -6.432], [1.042, 0.721, 0.212])

  const b = g.land
  for (const d of sides) {
    post(b, gateX + d * 1.22, -6.43, 1.214)
    lamp(b, [gateX + d * 1.22, 1.434, -6.43])
  }
  const arm = part(g, '山路横杆', [gateX - 1.21, 0.92, -6.43], (b) => {
    b.box(oak, [1.21, 0, 0], [2.463, 0.136, 0.184])
    for (let j = 0; j < 4; j++) b.box(paper, [0.359 + j * 0.54, 0, 0], [0.17, 0.147, 0.198])
  })
  drive(
    g,
    (s) => !!s.flags[finishes[end]],
    (t) => (arm.rotation.z = t * 1.55),
    0.86
  )
  post(b, -3, -8, 1.63)
  b.box(oak, [-3, 1.437, -8], [1.427, 0.68, 0.158])
  for (const d of sides) b.bud(brass, [-3 + 0.567 * d, 1.424, -7.898], [0.051, 0.051, 0.039])
  foot(g, -3, -8, 0.69, 0.173)
  reveal(
    g,
    '布条',
    [-3, 1.627, -7.9],
    (b) => {
      b.ring(scarlet, [0, 0, 0], 0.141, 0.061)
      sail(b, [0, -0.17, 0], [1.13, -0.34, 0], [0, 0, 0], [1.1, -0.19, 0], scarlet, 0.17)
    },
    (s) => s.puzzle.summitMark === 1
  )
  reveal(
    g,
    '车印',
    [-3, 0, -7.46],
    (b) => {
      for (const d of sides)
        for (let i = 0; i < 10; i++)
          b.box(ink, [d * 0.423, 0.014, 0.083 * i], [0.14, 0.024, 0.043], [0, -0.26, 0])
    },
    (s) => s.puzzle.summitMark === 2
  )
  reveal(
    g,
    '粉笔眉毛',
    [-3, 1.464, -7.907],
    (b) => {
      for (const d of sides) b.box(paper, [d * 0.272, 0, 0], [0.376, 0.077, 0.04], [0, 0, d * 0.36])
    },
    (s) => s.puzzle.summitMark === 3
  )
  for (let i = 0; i < 8; i++)
    b.bud(0x845736, [1.82 + 0.183 * Math.sin(i * 1.73), 0.023, -7.82 - i * 0.336], [0.107, 0.016, 0.164])
  const empty = part(g, '空灯座', [-1, 1.174, -10], (b) => {
    lamp(b, [0, 0, 0], 1.76)
    for (let i = 0; i < 3; i++) {
      const a = (i * TAU) / 3
      b.box(brass, [0.222 * Math.sin(a), -0.222 * Math.cos(a), 0.447], [0.817, 0.116, 0.094], [0, 0, a])
    }
    b.tri(night, [0, 0.397, 0.398], [-0.355, -0.194, 0.398], [0.355, -0.194, 0.398])
  })
  drive(
    g,
    (s) => !!s.puzzle.summitLamp,
    (t) => (empty.position.y = 0.626 + t * 1.52)
  )
  const halo = g.glow([-1, 2.17, -10], 2.58, 0.63)
  g.sync.push((s) => (halo.visible = !!s.flags.summitLamp))
  for (const [i, [x, z]] of [
    [-6, -12],
    [0, -13],
    [5, -12]
  ].entries()) {
    const id = 'summitGuide' + (i + 1)
    const which = (s: GameState) => s.journey && guides(s)[i]
    const on = (s: GameState) => (i === 0 ? s.flags.summitLamp : s.flags['summitGuide' + i])
    for (const region of ['harbor', 'grove', 'salt'] as const) {
      const mark = reveal(
        g,
        '引路' + region + i,
        [x, 0, z],
        (b) => {
          post(b, 0, 0, 1.58)
          if (region === 'harbor') b.at([0, 1.56, 0], 0, 1, () => lens(b, 0.82))
          if (region === 'grove') {
            b.box(oak, [0.24, 1.96, 0], [0.76, 0.128, 0.14])
            bell(b, [0.49, 1.482, 0.021], 1.19)
          }
          if (region === 'salt')
            sail(b, [0, 0.47, 0], [0.97, 0.71, 0], [0, 1.72, 0], [1.041, 1.87, 0], scarlet)
        },
        (s) => which(s) === region
      )
      drive(
        g,
        (s) => !!s.flags[id],
        (t) => (mark.rotation.y = t * 0.59)
      )
    }
    reveal(
      g,
      '邮车轮印' + i,
      [x, 0, z + 0.8],
      (b) => {
        for (const d of sides)
          for (let j = 0; j < 8; j++) b.box(ink, [0.214 * j, 0.027, 0.321 * d], [0.144, 0.02, 0.091])
      },
      (s) => which(s) === 'grove' && s.journey?.choices.grove === 'cart'
    )
    const glow = g.glow([x, 1.29, z + 0.16], 2.73, 0.76)
    g.sync.push((s) => (glow.visible = !!which(s) && !!on(s)))
    foot(g, x, z, 0.271)
  }
  arch(g, 9, -15.78, 2.63, 2.65)
  for (const d of sides) beacon(g, 9 + d * 1.315, -15.81, (s) => !!s.flags.summitGuide2, 2.28)
  for (let i = 0; i < 4; i++) patch(g, 7.4 + i, -16.73, 0.687)
}

const stoneColor = (i: number) => (i % 2 ? 0x595f6b : 0x626072)

const shots: Record<string, Shot> = {
  Lan: shot([-7.686, 1.872, 15.884], [-9, 1.039, 13], 43),
  Qing: shot([-2.91, 1.934, 12.973], [-4, 1.097, 10], 43),
  Shuo: shot([7.851, 1.927, 15.947], [9, 1.017, 13], 43),
  High: shot([-7.943, 3.24, 3.61], [-9, 2.582, 0], 44),
  Low: shot([8.17, 2.417, 3.12], [9, 1.532, 0], 44),
  Flag: shot([6.134, 2.931, 0.256], [7.382, 1.866, -3], 44),
  Post: shot([-4.783, 2.388, 4.373], [-5, 1.138, 2]),
  Mud: shot([-8.763, 2.27, 1.183], [-10, 0.674, -1], 49),
  Span: shot([1.174, 3.421, 2.472], [0, 0.218, -3.249], 48),
  Rise: shot([8.24, 2.348, 1.428], [10, 1.063, -1], 49),
  Cargo: shot([7.13, 2.789, 5.68], [8, 0.558, 3], 42),
  Up: shot([-7.629, 2.228, 5.81], [-9, 1.088, 3], 46),
  Down: shot([7.72, 2.067, 5.86], [9, 1.084, 3], 46),
  West: shot([-9.687, 2.104, 0.675], [-10, 1.524, -1.558], 42),
  North: shot([0.31, 2.101, -2.294], [0, 1.524, -4.548], 42),
  East: shot([9.727, 2.119, 0.684], [10, 1.524, -1.57], 42),
  Roll: shot([1.12, 2.254, 14.48], [0, 1.012, 12]),
  Fire: shot([5.72, 2.584, 9.48], [4, 0.62, 6]),
  Beam: shot([-6.48, 3.02, 11.62], [-9.24, 0.73, 9]),
  Bell: shot([-3.09, 2.23, 9.76], [-4, 1.137, 6]),
  Tent: shot([7.84, 2.68, 12.48], [9, 1.174, 9]),
  Joint: shot([0.22, 2.17, 10.78], [0, 1.147, 8]),
  Book: shot([0.43, 2.67, 5.713], [0, 0.97, 4]),
  Drill: shot([4.06, 2.13, 4.46], [4, 1.09, 2], 43),
  Hull: shot([-4, 5.421, 5.76], [-9, 0.39, 1.46], 48),
  Rings: shot([-6, 2.184, 1.51], [-10, 0.438, -1.32], 43),
  Turn: shot([-0.13, 2.81, 4.28], [-2, 1, 2]),
  Release: shot([-3.97, 1.956, 0.64], [-4, 1.73, -4.75], 46),
  Watch: shot([1.62, 3.39, 3.65], [-1.45, 1.69, -3], 51),
  Stone: shot([-6.7, 2.174, 6.55], [-9, 1.19, 4]),
  Model: shot([4.64, 2.25, 2.74], [4, 0.986, 1]),
  Signs: shot([4.29, 2.14, -0.46], [4, 1.147, -2.71]),
  Road: shot([0.24, 5.18, 2.33], [0, 0.326, -3.04], 52),
  Pass: shot([-6.23, 2.35, -0.49], [-7, 0.833, -3]),
  Pedlar: shot([-0.13, 3.92, 1.04], [0, 0.7, -4], 52),
  Receipt: shot([6.046, 2.29, -1.14], [8, 1.127, -4]),
  Tides: shot([0.137, 1.94, 6.01], [0, 0.82, 3]),
  Tide: shot([1.271, 3.18, 2.49], [0, 1.51, -3.68], 51),
  Ask: shot([-6.947, 2.546, 2.32], [-7, 1.421, 0]),
  Reply: shot([7.144, 2.163, 2.52], [7, 1.318, 0]),
  Chart: shot([3.971, 2.703, -0.037], [3.357, 0.932, -2], 46),
  Dates: shot([7.75, 2.42, -2.27], [8, 1.04, -4]),
  Calendar: shot([-5.48, 2.45, -2.52], [-6, 0.89, -4]),
  Drum: shot([3.9, 2.23, 4.4], [0, 3.352, -6.18], 54),
  Records: shot([0.25, 2.133, 6.621], [0, 1.169, 3.88]),
  Mirrors: shot([-4.74, 2.595, 5.53], [-5.5, 1.19, 2.02], 46),
  Heads: shot([6.32, 2.232, 4.782], [6, 1.079, 2]),
  Safety: shot([1.15, 2.19, 2.64], [0, 0.548, 0.4]),
  Answer: shot([5.809, 1.85, -0.547], [4.931, 0.688, -3.94], 42),
  Sign: shot([-2.43, 2.12, -5.765], [-3, 1.18, -8]),
  Loop: shot([0.73, 2.557, -5.812], [2, 0.58, -9]),
  Lamp: shot([-0.27, 2.65, -6.521], [-1, 1.561, -10], 47),
  Descent: shot([6.521, 2.136, -11.437], [8.511, 1.24, -15.197], 47)
}

export const summit: Landscape = (g, mode, initial) => {
  if (initial?.flags.summitVillage) return home(g)
  const end = initial?.journey?.finale || 'watch'
  const battle = mode === 'battle',
    ferry = initial?.journey?.core === 'ferry'
  mountain(g, end, battle, ferry)
  switch (end) {
    case 'watch':
      watch(g, battle, ferry)
      break
    case 'road':
      road(g, battle)
      break
    case 'tide':
      tide(g, battle)
      break
    case 'chorus':
      chorus(g, battle, ferry, initial?.journey?.relays || [])
      break
  }
  if (battle) {
    contact(g)
    return { ...deck, surface: () => 'stone' }
  }
  camp(g)
  descent(g, end)
  const frame = frames(g, shots, 'summit')
  let north = false,
    bridge = false,
    wait = 0
  g.ticks.push((_, dt) => (wait = Math.max(0, wait - dt)))
  return {
    spawn: { x: 0, z: 13.5 },
    entries: { summitSign: { x: -2.17, z: -8.73 } },
    canWalk(x, z) {
      if (Math.abs(x) > 11.72 || z > 15.62 || z < -16.55 || !g.free(x, z)) return false
      if (z < -5.91 && (!north || (z > -6.95 && Math.abs(x - gateX) > 0.89))) return false
      if (end === 'road' && z < 0.13 && z > -6.46 && Math.abs(x) < 2.57)
        return (bridge && Math.abs(z + 4) < 0.684) || (z > -1.69 && Math.abs(x) < 0.79)
      if (end === 'tide' && z < -3.24 && z > -6.43 && Math.abs(x) < 2.48) return false
      if (end === 'watch' && ferry && x < -7.34 && z < 4.82 && z > -3.67)
        return x >= -8.75 && z < 2.34 && z > -3.15
      return true
    },
    surface: ({ x, z }) =>
      (end === 'road' && Math.abs(x) < 2.49 && z < 0.12 && z > -6.42) ||
      (end === 'watch' && ferry && x < -7.46 && z < 2.34 && z > -3.16)
        ? 'wood'
        : z > 4.72 || z < -6.41
          ? g.groundAt(x, z)
          : 'stone',
    syncState(s, old) {
      north = !!s.flags[finishes[end]]
      bridge = !!s.flags.summitRoad
      if (old && !old.flags.chorusAnswered && s.flags.chorusAnswered) wait = 4.38
    },
    cameraShot(s) {
      const point = s.panel?.point
      if (point === 'summitAside' && s.flags.summitLoop && !s.flags.summitLamp) return shots.Sign
      if ((wait > 0 || (s.flags.chorusAnswered && !s.flags.summitSign)) && s.panel?.point === 'summitAside')
        return wait > 3.78 ? shots.Answer : shot([3.39, 3.178, -7.52], [7.23, 7.549, -23.86], 61)
      if (point?.startsWith('summitGuide')) {
        const i = Number(point.at(-1)) - 1
        const x = [-6, 0, 5][i],
          z = i === 1 ? -13 : -12
        return shot([x + 0.91, 2.48, z + 3.39], [x, 1.21, z])
      }
      return frame(s)
    }
  }
}
