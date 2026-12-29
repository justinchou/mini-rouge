import { points, boards } from '../../../shared/lands/outpost'
import { type Clay, type V, TAU, stream } from '../clay'
import { type Garden, type Landscape, pine, shot } from '../land'
import { brass, bronze, rimGold, ink, oak, paper, iron, gear, bench, part, cable } from '../workshop'
import {
  drive,
  flat,
  sides,
  scarlet,
  teal,
  post,
  lamp,
  foot,
  sail,
  fire,
  light,
  planks,
  reveal,
  deck
} from './regions/craft'
import { book } from './royal/court'
import { lodge, snowpack } from './ridgeValley'
import { close, views, gesture, gatepost, weather, plate, boot } from './replay/fixtures'

const frost = 0xdaf2ff,
  slate = 0x536b89
const posts = ['outpostLow', 'outpostMid', 'outpostHigh']

function ridge(g: Garden, battle: boolean) {
  light(g, 0xabcaff, 0xffe4c0, 0x75cfff, 0x9cbfe1, 0.034, 0.88)
  snowpack(g, -22, 19)
  weather(g, 'snow')
  const b = g.land
  for (let i = 0; i < 75; i++) {
    const edge = i < 46
    const x = edge ? (i % 2 ? 1 : -1) * (12.75 + g.rand() * 1.83) : (i - 59) * 1.33
    const z = edge ? Math.floor(i / 2) * 1.53 - 17 : -17.73 - g.rand() * 1.37
    const h = (edge ? 1.54 : 3.92) * (1 + g.rand() * (z > 8 ? 0.18 : 2.11))
    b.rock(g.pick([slate, 0x466083, 0x8493be]), [x, h * 0.32, z], [2.38, h * 0.86, 2.13], [0.12, 0.67, -0.16])
    b.rock(frost, [x - h * 0.097, h * 1.04, z], [2.03, 0.36 * h, 1.78], [0, 0.67, -0.06])
    if (i % 3 === 0) pine(g, x, z, 3.73, h * 0.86, 0x325482)
  }
  for (const d of sides) {
    for (let i = 0; i < 21; i++) {
      const x = i - 10,
        z = d > 0 ? (battle ? 6 : 13) : battle ? -6 : -14.5
      b.rock(slate, [x, 0.05, z], [0.91, 0.52, 0.62])
      b.bud(frost, [x, 0.45, z], [0.91, 0.19, 0.59])
      if (i % 5 === 0) post(b, x, z, 1.38)
      if (i % 5 === 0 && i) cable(b, [x - 5, 1.12, z], [x, 1.12, z], 0.037, 0.39)
    }
    lodge(g, [d * (battle ? 7.5 : 8), 0, battle ? -8.65 : -17.22], -0.19 * d, 1.13)
  }
}

// 缝线和轮廓均可独立辨别。旗面背风端绕扣件摆动。
function flag(g: Garden, i: number, p: V, battle = false) {
  const cloth = part(g, posts[i] + '旗', p, (b) => {
    if (!i) {
      b.tri(scarlet, [0, 0, 0], [0, -0.39, 0], [0.62, -0.17, 0.04])
      b.beam(rimGold, [0, -0.39, 0], [0.62, -0.17, 0.04], 0.029)
    }
    if (i === 1) {
      for (const n of [0, 0.375]) {
        sail(b, [n, -0.56, 0], [n + 0.33, -0.56, 0], [n, 0, 0], [n + 0.33, 0, 0], teal, 0.053)
        b.beam(brass, [n, 0, 0], [n, -0.71, 0], 0.036)
      }
    }
    if (i === 2) sail(b, [0, -1.08, 0], [0.38, -1.09, 0], [0, 0, 0], [0.42, 0, 0], scarlet, 0.068)
    for (let j = 0; j <= i; j++) {
      const y = -0.12 - j * (i === 1 ? 0.16 : 0.35)
      b.box(paper, [0.168, y, i === 2 ? 0.16 : i ? 0.119 : 0.018], [0.197, 0.034, 0.025])
    }
  })
  drive(
    g,
    (s) => battle || !!s.flags[posts[i]],
    (t) => {
      cloth.visible = t > 0
      cloth.scale.y = t
    },
    i === 1 ? 0.25 : 0.15
  )
  g.ticks.push((t) => {
    cloth.rotation.z = 0.14 + Math.sin(t * 4 + i) * 0.12
    cloth.rotation.y = 0.25 * Math.sin(t * 5 + i)
  })
}
function rails(b: Clay, a: V, q: V) {
  for (const d of sides) b.beam(iron, [a[0] + 0.21 * d, a[1], a[2]], [q[0] + 0.21 * d, q[1], q[2]], 0.062)
  for (let i = 0; i < 12; i++) {
    const t = i / 12
    b.box(
      i % 4 ? oak : brass,
      [a[0] + (q[0] - a[0]) * t, a[1] + (q[1] - a[1]) * t - 0.024, a[2] + (q[2] - a[2]) * t],
      [0.72, 0.06, 0.103]
    )
  }
}
function lamps(g: Garden) {
  const b = g.land
  for (let i = 0; i < 3; i++) {
    const x = [-6, -4, -6][i],
      z = 6 - i * 6,
      h = 0.59 + 0.439 * i,
      id = posts[i]
    foot(g, x, z, 0.62, 0.45)
    post(b, x, z, i === 2 ? 2.37 : h + 0.41, 0.098)
    const y = i === 2 ? 2.65 : h + 0.12
    b.bar(bronze, [x, y - 0.52, z], [x, y + 0.11, z], 0.048)
    b.bar(brass, [x - 0.53, h, z], [x + 0.06, h, z], 0.045)
    lamp(b, [x - 0.46, h, z], 0.76)
    for (let j = 0; j <= i; j++) b.cylinder(rimGold, [x, h - 0.08 - j * 0.16, z], 0.115, 0.118, 0.042, 10)
    const flame = part(
      g,
      id + '焰',
      [x - 0.46, h + 0.16, z + 0.03],
      (c) => {
        c.bud(0xff8d25, [0, 0.18, 0], [0.152, 0.27, 0.127])
        c.bud(0xffeb7b, [0.018, 0.11, 0.08], [0.095, 0.22, 0.082])
      },
      true
    )
    g.glow([x - 0.45, h + 0.22, z + 0.03], 1.72, 0.64)
    g.light.put(x - 0.34, z, 1.36, 1.47, 0xf58120, 0.56)
    g.ticks.push((t) => {
      flame.rotation.z = -0.86 + 0.18 * Math.sin(t * 8 + i)
    })
    flag(g, i, [x, y, z])
    if (i < 2) rails(b, [x, 0.019, z], [i === 0 ? -4 : -6, 0.019, z - 6])
    if (i === 0) {
      b.ball(0x5285a5, [x + 0.29, 0.022, z + 0.14], [0.73, 0.039, 0.39])
      const pile = part(g, '下岗浮雪', [x + 0.26, 0.03, z + 0.26], (c) =>
        c.rock(frost, [0, 0, 0], [0.79, 0.54, 0.41])
      )
      drive(
        g,
        (s) => !!s.flags.outpostLowSeen,
        (t) => {
          pile.scale.y = 1 - 0.87 * t
          pile.position.x = x + 0.26 + 0.88 * t
        }
      )
    } else if (i === 1) {
      for (const j of [0, 0.375]) post(b, x + j, z - 0.06, h + 0.23, 0.048)
      for (const d of sides) post(b, x + d * 1.24, z - 0.36, 1.91, 0.095)
      b.bar(oak, [x - 1.24, 1.76, z + 0.29], [x + 1.24, 1.76, z + 0.29], 0.069)
      const curtain = part(g, '防风帘', [x - 1.2, 1.75, z + 0.29], (c) =>
        sail(c, [0, -1.35, 0], [2.41, -1.35, 0], [0, 0, 0], [2.4, 0, 0], 0x265782)
      )
      drive(
        g,
        (s) => !!s.flags.outpostMidSeen,
        (t) => {
          curtain.scale.x = 1 - 0.85 * t
        }
      )
      foot(g, x, z, 1.36, 0.46)
    } else {
      for (let j = -2; j <= 2; j++) {
        b.rock(slate, [x + j * 0.67, 0.57, z - 0.42], [0.61, 0.89, 0.5])
        b.bud(frost, [x + j * 0.67, 1.37, z - 0.42], [0.66, 0.27, 0.53])
      }
      foot(g, x, z - 0.4, 1.6, 0.45)
    }
  }
  b.rock(slate, [-1, 0.38, -5.51], [1.5, 1.05, 0.68])
  b.bud(frost, [-1, 1.21, -5.46], [1.41, 0.55, 0.71])
  foot(g, -1, -5, 0.96, 0.66)
  plate(b, -1, 0.89, -5, 1.75, 1.06, ink)
  for (const i of sides) {
    const x = -1 + 0.41 * i
    b.cylinder(iron, [x, 0.91, -4.91], 0.29, 0.29, 0.063, 14, flat)
    b.ring(brass, [x, 0.91, -4.84], 0.261, 0.043)
    const tongue = part(g, i < 0 ? '岩后' : '风口', [x, 0.65, -4.74], (c) => {
      c.bar(brass, [0, 0, 0], [0, 0.61, 0], 0.056, 0.026)
      c.bud(rimGold, [0, 0.62, 0], [0.116, 0.132, 0.05])
    })
    let clipped = false
    g.sync.push((s) => {
      clipped = i > 0 && !!s.flags.outpostPulse
    })
    g.ticks.push((t) => {
      const n = t % 2.4
      tongue.rotation.z = clipped
        ? 0
        : i > 0
          ? -0.41 + 0.26 * Math.sin(t * 31)
          : 0.27 + 0.44 * (n < 0.91 || (n > 1.23 && n < 1.49) ? Math.sin(t * 22) : 0)
    })
  }
  reveal(
    g,
    '铜舌夹',
    [-0.59, 0.91, -4.65],
    (c) => c.box(scarlet, [0, 0, 0], [0.53, 0.09, 0.14]),
    (s) => !!s.flags.outpostPulse
  )
  foot(g, -8, -10, 0.93, 0.54)
  plate(b, -8, 0.86, -10, 1.57, 1.52, slate)
  const gearwheel = part(g, '末灯轮', [-8, 0.86, -9.85], (c) => gear(c, 0, 0, 0, 0.68))
  g.ticks.push((t) => {
    gearwheel.rotation.z = t * 0.32
  })
  reveal(
    g,
    '暖砖',
    [-8, 0.86, -9.57],
    (c) => {
      c.box(scarlet, [0, 0, 0], [0.46, 0.25, 0.19])
      c.box(rimGold, [0, 0, 0.097], [0.17, 0.17, 0.023], [0, 0, 0.785])
    },
    (s) => !!s.flags.outpostBrick
  )
  rails(b, [-6, 0.019, -6], [-4, 0.019, -10])
  foot(g, -4, -10, 0.72)
  reveal(
    g,
    '已交班',
    [-4, 0.13, -10],
    (c) => {
      post(c, 0, 0, 1.27)
      lamp(c, [0, 1.5, 0], 1.27)
    },
    (s) => !!s.flags.outpostLamp
  )
}

// 布面蘸的印泥在关节处断开，中指尖始终缺同一截。拓页保留同样的痕迹。
function hand(b: Clay, p: V, c: number, whole = false, index = 0) {
  const random = stream(index * 831 + 527)
  const lean = (random() - 0.5) * 0.58
  const at = (x: number, y: number): V => [
    p[0] + x * Math.cos(lean) - y * Math.sin(lean),
    p[1] + x * Math.sin(lean) + y * Math.cos(lean),
    p[2]
  ]
  function dab(x: number, y: number, w: number, h: number, tilt = 0) {
    const rim: V[] = []
    for (let i = 0; i < 12; i++) {
      const a = (i * TAU) / 12
      const dy = h * Math.sin(a) * (0.86 + 0.23 * random())
      rim.push(at(x + w * Math.cos(a) * (0.79 + 0.31 * random()) + tilt * dy, y + dy))
    }
    for (let i = 0; i < 12; i++) {
      b.tri(c, at(x, y), rim[i], rim[(i + 1) % 12], [1, 0.52 + random() * 0.5, 0.67])
    }
  }
  dab(0, -0.018, 0.122, 0.086)
  dab(-0.037, -0.111, 0.068, 0.05, -0.42)
  dab(0.064, -0.084, 0.051, 0.068, 0.36)
  dab(0.131, 0.008, 0.035, 0.064, 0.53)
  dab(0.168, 0.071, 0.029, 0.034, 0.51)
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.065
    const slope = x * 2.31
    const h = [0.125, 0.183, 0.219, 0.18][i]
    dab(x, 0.071, 0.029, 0.046, slope)
    if (i === 2 && !whole) continue
    dab(x + slope * (h - 0.07), h, 0.026, i ? 0.06 : 0.038, slope)
  }
  for (let j = 0; j < 10; j++) {
    const x = (random() - 0.5) * 0.31
    dab(x, -0.143 + random() * 0.1, 0.006, 0.009)
  }
}

function shelter(g: Garden) {
  const b = g.land
  planks(b, 6, 2, 9, 13, 0.016)
  // 灶边的半面背风墙留着挂旗的空位，北侧通向交班窗。
  for (let j = 0; j < 6; j++)
    b.bar(j % 2 ? 0x784033 : oak, [10.61, 0.154 + j * 0.263, -4.53], [10.61, 0.154 + j * 0.263, 8.47], 0.153)
  for (let j = 0; j < 16; j++) b.bud(frost, [10.61, 1.68, -4.45 + j * 0.841], [0.279, 0.225, 0.77])
  for (const z of [-4.2, 0.02, 4.11, 8.26]) {
    post(b, 10.39, z, 2.13)
    lamp(b, [10.39, 2.37, z])
    g.glow([10.38, 2.37, z], 1.64, 0.64)
  }
  for (const x of [-3.28, -0.72]) post(b, x, 10, 1.92)
  foot(g, -2, 10, 1.51, 0.38)
  plate(b, -2, 1.21, 10, 2.58, 1.52, 0x173742)
  hand(b, [-2.21, 1.61, 10.09], paper)
  const tints = [0xa0bdd3, 0xc3d6de, frost, 0x8eb6c3]
  for (let i = 0; i < 10; i++) {
    const x = -3.018 + (i % 5) * 0.401 + (i >= 5 ? 0.081 : 0)
    const y = (i >= 5 ? 1.112 : 0.687) + Math.sin(i * 5) * 0.042
    hand(b, [x, y, 10.087 + i * 0.0004], tints[i % 4], false, i + 1)
  }
  reveal(
    g,
    '另一只手',
    [-1.02, 0.813, 10.099],
    (c) => hand(c, [0, 0, 0], rimGold, true, 11),
    (s) => !!s.flags.outpostSigned
  )
  const drift = part(g, '黑板积雪', [-2, 0.48, 10.17], (c) => {
    const rand = stream(1167)
    for (let i = 0; i < 10; i++) {
      const x = (i - 4.5) * 0.276,
        h = 0.85 + rand() * 0.093
      c.rock(frost, [x, 0.101, 0], [0.41, h, 0.155], [0, 0, (rand() - 0.5) * 0.22])
      c.bud(
        frost,
        [x, 0.23 * rand(), 0.138],
        [0.25 + rand() * 0.28, 0.22 + rand() * 0.37, 0.187 + rand() * 0.11]
      )
      c.bud(frost, [x, 0.071, 0.36], [0.41, 0.11 + rand() * 0.24, 0.19 + rand() * 0.22])
    }
  })
  drive(
    g,
    (s) => !!s.flags.outpostBoard,
    (t) => {
      drift.position.y = 0.48 - 1.12 * t
      drift.scale.y = 1 - 0.8 * t
    }
  )
  reveal(
    g,
    '倒脚印',
    [-1.81, 0.028, 10.71],
    (c) => {
      for (let i = 0; i < 13; i++) {
        const x = i * 0.33 + (i % 2) * 0.176,
          z = -i * 0.36
        c.bud(slate, [x, 0, z], [0.075, 0.017, 0.154], [0, -0.73, 0])
        c.bud(slate, [x + 0.12, 0, z - 0.136], [0.053, 0.016, 0.057])
      }
    },
    (s) => !!s.flags.outpostBoard
  )
  fire(g, 4.18, 5.78)
  const boots = part(g, '倒烤靴', [4.21, 1.485, 6.086], (c) => {
    for (const i of sides)
      c.at([i * 0.208, 0, 0], i * 1.18, 1, () => {
        boot(c, 0, 0, 0, 1.061, 0x954732)
        c.bar(brass, [0, -0.121, 0], [0, 0.061, 0], 0.018)
      })
  })
  boots.rotation.x = Math.PI
  for (const i of sides) post(b, 4.21 + i * 0.53, 6.086, 1.726, 0.043)
  b.bar(ink, [3.68, 1.614, 6.086], [4.74, 1.614, 6.086], 0.045)
  foot(g, 3, 6, 0.36)
  bench(g, 6.54, 6, 0.79, 0.71, 0.71)
  bench(g, 7.56, 6, 0.68, 0.55, 0.42)
  reveal(
    g,
    '破洞',
    [6.54, 0.72, 6],
    (c) => c.bud(ink, [0, 0, 0], [0.236, 0.027, 0.19]),
    (s) => !s.journey?.evidence
  )
  reveal(
    g,
    '晾手套',
    [7.56, 0.51, 6],
    (c) => {
      for (const i of sides)
        c.at([i * 0.137, 0, 0], i * 0.25, 0.76, () => {
          c.ball(0xb9552f, [0, 0, 0], [0.15, 0.096, 0.182])
          for (let j = -1; j <= 2; j++)
            c.bud(paper, [j * 0.051, 0, 0.15], [0.044, 0.082, j === 1 ? 0.072 : 0.146])
          c.box(teal, [0, 0.01, -0.133], [0.25, 0.122, 0.077])
        })
    },
    (s) => !!s.journey?.evidence
  )
  for (let j = 0; j < 5; j++)
    b.box(j % 2 ? oak : bronze, [8, 0.114 + j * 0.21, 1], [1.96, 0.202, 1.13], undefined, 0.27)
  b.box(iron, [8, 1.087, 1], [2.08, 0.104, 1.24])
  b.cylinder(iron, [8.69, 1.87, 0.72], 0.152, 0.192, 1.58, 12)
  b.cylinder(brass, [8.69, 2.62, 0.72], 0.27, 0.17, 0.19, 12)
  b.box(ink, [8, 0.52, 1.581], [1.19, 0.71, 0.08])
  for (const i of sides) b.bar(brass, [8 + i * 0.64, 0.21, 1.64], [8 + i * 0.64, 0.83, 1.64], 0.036)
  for (let i = 0; i < 7; i++) {
    g.lit.bud(
      i % 2 ? 0xffc14a : 0xff7233,
      [7.54 + i * 0.15, 0.437, 1.642],
      [0.128, 0.21 + g.rand() * 0.17, 0.058]
    )
    b.bar(iron, [7.54 + i * 0.15, 0.19, 1.69], [7.54 + i * 0.15, 0.882, 1.69], 0.028)
    if (i < 3) b.box(rimGold, [7.21, 0.28 + i * 0.252, 1.59], [0.17, 0.042, 0.033])
  }
  g.glow([8, 0.51, 1.74], 2.29, 0.72)
  foot(g, 8, 1, 1.07, 0.63)
  reveal(
    g,
    '两份面',
    [8, 1.14, 1.09],
    (c) => {
      for (const d of sides) {
        const x = d * 0.354 - 0.128
        c.cylinder(teal, [x, 0.127, 0], 0.31, 0.147, 0.236, 14)
        c.cylinder(0xdd8532, [x, 0.241, 0], 0.294, 0.288, 0.024, 14)
        for (let j = 0; j < 8; j++) {
          const a = (TAU * j) / 8
          c.ring(paper, [x + 0.092 * Math.sin(a), 0.262, 0.115 * Math.cos(a)], 0.097, 0.013, flat, 9)
          c.bud(0x6caa42, [x + 0.16 * Math.cos(a), 0.28, 0.167 * Math.sin(a)], [0.037, 0.019, 0.032])
        }
        for (const i of sides)
          c.bar(ink, [x + 0.19 + i * 0.034, 0.28, 0.446], [x + 0.19 + i * 0.034, 0.28, -0.452], 0.017)
      }
    },
    (s) => !!s.flags.outpostNoodles
  )
  bench(g, 8, -3, 1.6, 0.86)
  b.cylinder(teal, [8, 1.03, -3], 0.206, 0.178, 0.43, 12)
  b.cylinder(ink, [8, 1.245, -3], 0.174, 0.173, 0.014, 12)
  for (const d of sides)
    b.bar(brass, [8 + d * 0.071, 1.21, -3], [8 + d * 0.102, d < 0 ? 1.93 : 1.58, -3], 0.033)
  reveal(
    g,
    '合缝',
    [8.102, 1.58, -3],
    (c) => c.bar(oak, [0, 0, 0], [0.032, 0.35, 0], 0.036),
    (s) => !!s.flags.outpostFit
  )
  post(b, 8.63, -3.19, 2.28)
  for (const [x, y, z] of [
    [8.63, 1.32, -3.04],
    [-8, 1.16, -0.73]
  ]) {
    const chip = x < 0
    reveal(
      g,
      chip ? '木片' : '身高',
      [x, y, z],
      (c) => {
        if (chip) c.box(oak, [0, 0, 0], [0.132, 0.51, 0.076])
        for (let i = 0; i < 5; i++)
          c.box(paper, [0, i * 0.079 - 0.15, 0.045], [i % 2 ? 0.096 : 0.154, 0.019, 0.024])
      },
      (s) => (chip ? !s.flags.outpostChip : !!s.flags.outpostTrace)
    )
  }
  for (const d of sides) post(b, -8 + d * 0.92, -1, 1.87)
  sail(b, [-8.9, 0.53, -1], [-7.1, 0.53, -1], [-8.9, 1.77, -1], [-7.1, 1.77, -1], 0x365582)
  foot(g, -8, -1, 1, 0.44)
  for (const d of sides) {
    b.box(oak, [3 + d * 0.91, 0.43, 1], [0.11, 0.78, 1.15])
    b.box(ink, [3, 0.43, 1 + d * 0.51], [1.8, 0.78, 0.13])
    b.box(brass, [3 + d * 0.63, 0.42, 1.59], [0.085, 0.78, 0.044])
  }
  b.box(oak, [3, 0.09, 1], [1.79, 0.12, 1.07])
  for (const [i, id] of posts.entries()) {
    reveal(
      g,
      '卷旗' + i,
      [2.57 + i * 0.39, 0.47, 0.94],
      (c) => {
        c.cylinder(i === 1 ? teal : scarlet, [0, 0, 0], 0.125, 0.134, 0.52, 10)
        for (let j = 0; j <= i; j++) c.cylinder(paper, [0, j * 0.103 - 0.115, 0], 0.142, 0.142, 0.033, 10)
      },
      (s) => !s.flags.outpostKit && !s.flags[id]
    )
    b.box(ink, [2.55 + i * 0.456, 0.831, 1.719], [0.147, 0.179, 0.044])
    reveal(
      g,
      '报岗' + i,
      [2.55 + i * 0.456, 0.832, 1.754],
      (c) => c.box(rimGold, [0, 0, 0], [0.103, 0.132, 0.024]),
      (s) => !!s.flags[id],
      true
    )
  }
  const lid = part(g, '值守箱盖', [3, 0.82, 0.43], (c) => {
    c.box(oak, [0, 0, 0.563], [1.97, 0.12, 1.17])
    for (const d of sides) c.box(brass, [d * 0.63, 0, 0.56], [0.089, 0.15, 1.17])
    c.box(paper, [0, -0.073, 0.561], [1.116, 0.031, 0.802])
    for (let i = 0; i < 3; i++) {
      c.box(ink, [(i - 1) * 0.316, -0.106, 0.47 + i * 0.079], [0.042, 0.032, 0.272 + i * 0.141])
      c.box(scarlet, [(i - 1) * 0.316 + 0.076, -0.104, 0.533 + i * 0.137], [0.148, 0.034, 0.129])
    }
  })
  drive(
    g,
    (s) => !!(s.flags.outpostKit || s.flags.outpostLamp),
    (t) => {
      lid.rotation.x = -1.76 * t
    }
  )
  reveal(
    g,
    '备用灯',
    [3, 0.54, 1],
    (c) => lamp(c, [0, 0, 0]),
    (s) => !!s.flags.outpostLamp
  )
  foot(g, 3, 1, 1.03, 0.63)
}

function listening(g: Garden) {
  const b = g.land
  planks(b, 4, -10, 12, 6, 0.016)
  bench(g, 8, -8, 2.63, 1.26)
  for (const d of sides) post(b, 8 + 1.28 * d, -8.58, 2.33)
  b.box(ink, [8, 2.28, -8.57], [3.09, 0.21, 0.65])
  b.box(frost, [8, 2.4, -8.57], [3.08, 0.101, 0.61])
  book(b, 8, -8)
  const cover = part(g, '值班簿封皮', [8, 0.976, -8], (c) => {
    c.box(ink, [0.363, 0, 0], [0.73, 0.074, 0.91])
    c.box(brass, [0.363, 0.051, 0], [0.24, 0.019, 0.24], [0, 0.785, 0])
  })
  drive(
    g,
    (s) => !!s.flags.outpostBook,
    (t) => {
      cover.rotation.z = Math.PI * t
    }
  )
  reveal(
    g,
    '拓页',
    [8, 1.052, -8],
    (c) => {
      for (let i = 0; i < 3; i++)
        c.box(i === 2 ? paper : bronze, [0.02 * i, 0, i * 0.031], [1.24, 0.8, 0.029], [0, 0, -0.061 * i])
      hand(c, [-0.28, 0, 0.087], ink)
      c.beam(ink, [-0.481, -0.257, 0.084], [0.537, -0.257, 0.084], 0.012)
      for (const d of sides) {
        const x = 0.315 + 0.089 * d,
          h = d < 0 ? 0.111 : 0.052
        c.beam(teal, [x - 0.062, -0.253, 0.092], [x, -0.253 + h, 0.092], 0.016)
        c.beam(teal, [x, -0.253 + h, 0.092], [x + 0.071, -0.253, 0.092], 0.016)
      }
    },
    (s) => !!s.flags.outpostStack
  ).rotation.x = -1.571
  reveal(
    g,
    '接班手印',
    [8.28, 1.174, -8],
    (c) => hand(c, [0, 0, 0], scarlet, true),
    (s) => !!s.flags.outpostSigned
  ).rotation.x = -1.571
  for (let i = 0; i < 3; i++) {
    const id = boards[i],
      x = 4 * i
    bench(g, x, -12, 2.97, 0.93)
    plate(b, x, 1.36, -12.13, 2.72, 1.09, teal)
    b.bar(bronze, [x, 1.99, -12.11], [x + 0.38 * (i - 1), 2.44, -12.11], 0.104, 0.247)
    const wheel = part(g, id + '轮', [x + 1.11, 1.37, -11.92], (c) => gear(c, 0, 0, 0, 0.31, 12))
    const sheet = part(g, id + '纸', [x - 0.21, 1.34, -12], (c) => {
      c.box(paper, [0, 0, 0], [1.76, 0.72, 0.049])
      for (let j = -1; j <= 1; j++) c.box(bronze, [j * 0.568, -0.246, 0.033], [0.017, 0.15, 0.021])
      c.box(ink, [0, -0.121, 0.036], [1.69, 0.018, 0.019])
      if (i === 0) c.tri(teal, [-0.89, 0.371, 0.038], [-0.64, 0.371, 0.038], [-0.89, 0.11, 0.038])
    })
    const mark = part(g, id + '问讯', [x - 0.77, 1.38, -11.94], (c) => {
      c.ring(scarlet, [0, 0, 0], 0.109, 0.035, undefined, 12)
      if (i === 2) c.ring(ink, [0.046, 0.124, 0], 0.109, 0.034, undefined, 12)
    })
    const waves = [0, 1].map((j) =>
      part(g, id + '波' + j, [x + 0.219 + j * 0.249, 1.234, -11.92], (c) => {
        const h = j ? 0.183 : 0.328
        c.beam(teal, [-0.115, 0, 0], [0, h, 0], 0.038)
        c.beam(teal, [0, h, 0], [0.106, 0, 0], 0.038)
      })
    )
    const needle = part(g, id + '针', [x - 0.77, 1.76, -11.92], (c) => {
      c.box(iron, [0, 0.021, 0], [0.085, 0.128, 0.051])
      c.tri(scarlet, [-0.087, 0, 0.037], [0, -0.121, 0.037], [0.087, 0, 0.037])
    })
    function markStep(n: number) {
      sheet.visible = n > 0
      needle.visible = n > 0
      needle.position.x = x - 0.77 + 0.568 * Math.max(0, n - 2)
      mark.visible = n >= 2
      waves[0].visible = waves[1].visible = !i && n >= 4
      wheel.rotation.z = -0.516 * n
    }
    gesture(g, id, ['again'], 1.38, (t) => {
      markStep(t < 0.267 ? 2 : t < 0.53 ? 3 : t < 1.38 ? 4 : 0)
      if (!i) {
        waves[0].visible = t >= 0.62 && t < 1.38
        waves[1].visible = t >= 1.09 && t < 1.38
      }
    })
    g.sync.push((s, before, a) => {
      if (before?.panel?.point !== id || a?.type !== 'choose' || a.id !== 'again') markStep(s.puzzle[id] || 0)
    })
    gesture(g, id, ['insert', 'turn', 'cover'], 0.21, (t, k) => {
      if (k === 'insert') sheet.position.y = 1.34 + 0.57 * (1 - t / 0.21)
      else if (k === 'turn') wheel.scale.setScalar(1 + 0.092 * Math.sin((Math.PI * t) / 0.21))
      else mark.scale.setScalar(0.8 + (0.2 * t) / 0.21)
    })
  }
}

function fight(g: Garden) {
  const b = g.land
  const z = -3.56
  for (let i = 0; i < 3; i++) {
    const x = -3.6 + i * 2.44,
      h = 1.61 + i * 0.55
    post(b, x, z, h, 0.121)
    flag(g, i, [x, h - 0.08, z + 0.17], true)
    plate(b, x, 0.79, z + 0.16, 0.58, 0.68, slate)
    reveal(
      g,
      posts[i] + '接住',
      [x, 0.79, z + 0.26],
      (c) => c.box(0xffd875, [0, 0, 0], [0.29, 0.29, 0.078], [0, 0, 0.785]),
      (s) => (s.battle?.field?.progress || 0) > i,
      true
    )
  }
  for (const d of sides) b.bar(iron, [-3.6, 0.47 + d * 0.11, z], [3.72, 2.12 + d * 0.11, z], 0.049)
  post(b, 3.72, z, 3.15)
  gear(b, 3.72, 2.12, z + 0.1, 0.56)
  reveal(
    g,
    '战场暖砖',
    [3.72, 2.12, z + 0.37],
    (c) => c.box(0xff8553, [0, 0, 0], [0.38, 0.23, 0.08]),
    (s) => !!s.flags.outpostBrick && !s.battle?.field?.used,
    true
  )
  const wagon = part(g, '护送雪灯', [0, 0, z + 0.42], (c) => lamp(c, [0, 0, 0], 1.62))
  const crack = reveal(
    g,
    '裂纹',
    [0, 0, 0],
    (c) => {
      c.beam(ink, [-0.106, 0.21, 0], [0.079, 0.017, 0], 0.043)
      c.beam(ink, [0.079, 0.017, 0], [-0.084, -0.04, 0], 0.041)
      c.beam(ink, [-0.084, -0.04, 0], [0.107, -0.277, 0], 0.039)
    },
    (s) => !!s.battle?.field?.misses
  )
  const glow = g.glow([0, 0, z + 0.55], 2.08, 0.83)
  drive(
    g,
    (s) => s.battle?.field?.progress || 0,
    (t) => {
      wagon.position.set(-3.6 + t * 2.44, 1.074 + t * 0.55, z + 0.42)
      glow.position.set(wagon.position.x, wagon.position.y, z + 0.55)
    }
  )
  const shield = part(g, '挡风板', [0, 0, 0], (c) =>
    sail(c, [-0.72, -0.41, 0], [0.73, -0.41, 0], [-0.72, 0.53, 0], [0.73, 0.53, 0], scarlet)
  )
  const gust = part(g, '风雪', [0, 0, 0], (c) => {
    for (let i = 0; i < 23; i++) c.bud(frost, [(g.rand() - 0.5) * 4, g.rand() * 1.3, 0], [0.35, 0.045, 0.042])
  })
  const ice = part(g, '结冰', [0, 0, 0], (c) => {
    for (let i = -2; i <= 2; i++)
      c.bud(0x8ad7ff, [i * 0.145, -0.21, 0.07], [0.12, 0.442, 0.186], [0, 0, -0.21 * i])
  })
  let last = '',
    t = 1,
    threat = ''
  g.scene.userData.contact = (skill: string) => {
    last = skill
    t = 0
  }
  g.sync.push((s, before) => {
    if (!before) t = 1
    threat = s.battle?.field?.threat || ''
  })
  g.ticks.push((_, dt) => {
    t = Math.min(1, t + dt * 1.56)
    const { x, y, z } = wagon.position
    const pulse = Math.sin(t * Math.PI)
    crack.position.set(x, y, z + 0.314)
    const heat = last === 'warm' || last === 'badge' || last === 'flag'
    shield.visible = last === 'block' && t < 1
    shield.position.set(x - 0.8, y, z)
    shield.rotation.y = 1.18 * pulse
    glow.scale.setScalar(2.08 + (heat ? 1.56 * pulse : 0))
    gust.visible = t < 1 && ['wind', 'snow', 'shovel'].includes(last)
    gust.position.set(x + 4 * t - 2, y + (last === 'snow' ? 1 - 2 * t : -0.46), z + 0.38)
    gust.rotation.z = last === 'wind' ? 0 : 0.84
    wagon.rotation.z = last === 'wind' ? -0.43 * pulse : threat === '风' ? -0.19 : 0
    ice.position.set(x, y, z + 0.29)
    ice.visible = threat === '结冰' || (last === 'ice' && t < 1)
    ice.scale.setScalar(last === 'warm' ? 1 - pulse : 1)
  })
  return deck
}

export const outpost: Landscape = (g, mode) => {
  ridge(g, mode === 'battle')
  if (mode === 'battle') return fight(g)
  shelter(g)
  lamps(g)
  listening(g)
  gatepost(g, 8, 10, scarlet)
  const spawn = { x: 6, z: 10 }
  const seat = close(7, 0.52, 6, 2.12, 0.98)
  const board = close(-2, 1.053, 10, 3.24, 0.8, -0.2)
  const camera = views('outpost', points, {
    Board: board,
    Yu: close(3.38, 0.97, 6, 2.74, 0.48, 0.165),
    Seat: seat,
    Box: close(3, 0.77, 1, 2.31, 1.61),
    Bowl: close(8.18, 1.43, -3, 1.99, 0.72),
    Chip: close(-8, 1.19, -0.8, 1.85, 0.35),
    Low: close(-5.93, 0.59, 6, 2.08, 0.79),
    Mid: close(-4, 1.02, 0, 2.92, 0.78),
    High: close(-5.95, 1.66, -6, 3.85, 0.21),
    Tongue: close(-1, 0.95, -4.8, 2.14, 0.56),
    Axle: close(-8, 0.91, -9.93, 2.28, 0.49),
    Window: close(8, 1.06, -8.02, 1.07, 1.82, 0.15),
    ...Object.fromEntries(boards.map((id, i) => [id.slice(7), close(i * 4, 1.47, -12, 3.16, 0.36, 0.01)]))
  })
  return {
    spawn,
    entries: {},
    arrivals: { church: spawn },
    canWalk: (x, z) => Math.abs(x) <= 10.06 && z >= -13.42 && z <= 12.16 && g.free(x, z),
    surface: ({ x, z }) =>
      (x >= 1.5 && z >= -4.5 && z <= 8.5) || (x >= -2 && z <= -7)
        ? 'wood'
        : z >= -10 && z <= 6 && Math.abs(x - (z < -6 ? -6 - (z + 6) * 0.5 : -4 - Math.abs(z) / 3)) < 0.41
          ? 'metal'
          : 'snow',
    cameraShot: (s) => {
      if (s.panel?.point === 'outpostHigh' && s.flags.outpostHighSeen)
        return shot([-5.69, 0.86, -2.86], [-5.87, 1.76, -6], 38)
      const view = camera(s)
      if (
        (view === seat && s.flags.outpostSeat && !s.journey?.evidence) ||
        (view === board && s.flags.outpostSigned)
      )
        return close(-2, 0.91, 10, 2.355, 0.04, 0.08)
      return view
    }
  }
}
