import type { GameState } from '../../../shared/game'
import { lines } from '../../../shared/lands/capital'
import { TAU, type V } from '../clay'
import { shot, type Garden, type Landscape, type Shot } from '../land'
import {
  brass,
  bronze,
  rimGold,
  iron,
  ink,
  oak,
  paper,
  part,
  cable,
  bench,
  envelope,
  motion
} from '../workshop'
import {
  drive,
  flat,
  sides,
  scarlet,
  teal,
  post,
  foot,
  planks,
  reveal,
  wagon,
  deck,
  sail
} from './regions/craft'
import { basket } from './regions/woods'
import {
  city,
  compass,
  frames,
  contact,
  night,
  stone,
  jade,
  orbit,
  palm,
  pave,
  book,
  tongs,
  flower,
  beacon,
  pool
} from './royal/court'
import { sluice, shafts, stations } from './royal/works'

function well(g: Garden) {
  const b = g.land
  wagon(b, 11.34, 13.93, teal)
  foot(g, 11.34, 13.93, 1.51, 0.91)
  b.cylinder(night, [6, 0.38, 14], 1.38, 1.43, 0.79, 24)
  b.cylinder(bronze, [6, 0.798, 14], 1.36, 1.32, 0.113, 24)
  for (let i = 0; i < 24; i++) {
    const a = (i * TAU) / 24
    b.bud(rimGold, [6 + Math.sin(a) * 1.215, 0.868, 14 + Math.cos(a) * 1.215], [0.056, 0.023, 0.056])
  }
  b.box(paper, [6, 0.874, 14], [1.76, 0.046, 1.76])
  for (let i = 0; i < 6; i++)
    for (const d of sides) {
      const t = (i - 2.5) * 0.31
      b.box(
        0x754632,
        [6 + (d === 1 ? t : 0), 0.899, 14 + (d === 1 ? 0 : t)],
        d === 1 ? [0.013, 0.009, 1.56] : [1.56, 0.009, 0.013]
      )
    }
  const rulers = Object.entries(lines).map(([id, l], i) => {
    const x = (l.x - 3) * 0.31,
      z = (3 - l.y) * 0.31
    const ruler = part(g, id + '尺', [6, 0.917 + i * 0.022, 14], (b) => {
      b.box(
        [teal, 0x617936, scarlet][i],
        [0, 0, 0],
        [Math.hypot(x, z) * 2.25, 0.018, 0.076],
        [0, Math.atan2(-z, x), 0]
      )
      b.cylinder(rimGold, [x, 0.016, z], 0.061, 0.061, 0.029, 6)
    })
    return { ruler, id }
  })
  g.sync.push((s) => {
    const count = s.flags.capitalThird ? 3 : s.flags.capitalSight ? 2 : s.flags.capitalGrid ? 1 : 0
    for (const { id, ruler } of rulers)
      ruler.visible = !!s.journey?.regions.slice(0, count).some((r) => r === id)
  })
  const sticker = part(g, '井盖贴纸', [6, 0.984, 14], (b) => {
    b.cylinder(ink, [0, 0, 0], 0.143, 0.139, 0.037, 12)
    b.ring(brass, [0, 0.023, 0], 0.096, 0.018, flat)
  })
  drive(
    g,
    (s) => !!s.flags.capitalPeel,
    (t) => {
      sticker.position.z = 14 + t * 0.63
      sticker.rotation.x = t * Math.PI
    }
  )
  reveal(
    g,
    '三线交点',
    [6, 0.986, 14],
    (b) => b.cylinder(jade, [0, 0, 0], 0.095, 0.095, 0.028, 12),
    (s) => !!s.flags.capitalCross,
    true
  )
  foot(g, 6, 14, 1.28)
  // 值班室门从右侧转开，箱盖有一双可以翻的手。
  const door = part(g, '侧门', [10.77, 0.045, 10], (b) => {
    for (let i = 0; i < 5; i++)
      b.box(i % 2 ? oak : 0x996149, [-0.15 - i * 0.293, 1.12, 0], [0.286, 2.24, 0.157])
    for (const d of sides) b.box(iron, [-0.717, 1.08 + d * 0.72, 0.09], [1.53, 0.132, 0.081])
    b.ring(brass, [-1.17, 1.07, 0.147], 0.139, 0.031)
    palm(b, [-0.62, 1.26, 0.097], brass)
  })
  drive(
    g,
    (s) => !!s.flags.capitalDoor,
    (t) => (door.rotation.y = -1.66 * t)
  )
  for (const d of sides) post(b, 10 + d * 0.905, 10, 2.34, 0.144)
  b.box(night, [10, 2.38, 10], [2.45, 0.216, 0.57])
  b.box(brass, [10, 2.49, 10], [2.48, 0.069, 0.59])
  foot(g, 10, 10, 1, 0.31)
  b.box(oak, [10, 0.37, 6], [1.73, 0.76, 1.04])
  b.box(ink, [10, 0.761, 6], [1.55, 0.023, 0.92])
  const lid = part(g, '器材箱盖', [10, 0.77, 5.51], (b) => {
    b.box(teal, [0, 0, 0.49], [1.73, 0.14, 1.03])
    for (const d of sides) b.box(brass, [d * 0.717, 0, 0.49], [0.124, 0.201, 1.04])
  })
  for (const d of sides) {
    const hand = part(g, '交班手势', [d * 0.36, 0.131, 0.49], (b) => palm(b, [0, 0, 0], paper, 0.97))
    hand.rotation.x = -Math.PI / 2
    lid.add(hand)
    drive(
      g,
      (s) => !!s.flags[d === 1 ? 'capitalPalm' : 'capitalSleeve'],
      (t) => (hand.rotation.z = Math.PI * (1 - t))
    )
  }
  drive(
    g,
    (s) => !!s.flags.capitalBox,
    (t) => (lid.rotation.x = -1.68 * t)
  )
  foot(g, 10, 6, 0.89, 0.53)
}

function canal(g: Garden) {
  const b = g.land
  b.box(bronze, [1, 0.22, 14], [3, 0.44, 1.04])
  pool(g, 1, 14, 2.92, 0.83, 0.459)
  const log = part(g, '浮木', [1, 0.5, 14], (b) => b.bar(oak, [-0.32, 0, 0], [0.32, 0, 0], 0.106, 0.088))
  drive(
    g,
    (s) => !!s.flags.capitalCanal,
    (t) => (log.position.x = 0.21 + t * 1.62)
  )
  foot(g, 1, 14, 1.48, 0.51)
  b.bud(0x6d4937, [-3, 0.024, 14], [1.13, 0.067, 0.91])
  for (let i = 0; i < 9; i++)
    b.bud(0x9b6944, [-3 + g.rand() * 1.4 - 0.68, 0.067, 14 + g.rand() - 0.5], [0.11, 0.048, 0.164])
  for (const [x, y, z] of [
    [0, 1.43, 10],
    [-3, 0.108, 14]
  ]) {
    const fish = part(g, '鱼形牌', [x, y, z], (b) => {
      b.ball(0x188b82, [0, 0, 0], [0.683, 0.34, 0.114])
      b.tri(brass, [-0.45, 0, 0], [-0.91, 0.399, 0], [-0.91, -0.399, 0])
      for (const d of sides) {
        b.ball(paper, [0.343, 0.083, d * 0.095], [0.111, 0.112, 0.047])
        b.bud(night, [0.38, 0.089, d * 0.119], [0.055, 0.065, 0.056])
        for (let i = 0; i < 3; i++)
          b.bud(rimGold, [-0.366 + 0.16 * i, 0, d * 0.113], [0.049, 0.159, 0.019], [0, 0, 0.31])
      }
    })
    if (x === 0)
      drive(
        g,
        (s) => !!s.flags.capitalFish,
        (t) => (fish.rotation.y = t * Math.PI)
      )
    else fish.rotation.set(-1.57, 0, Math.PI)
  }
  post(b, 0, 10, 1.32)
  foot(g, 0, 10, 0.51)
  b.box(teal, [5, 0.985, 10], [0.76, 1.97, 0.27])
  for (let i = 0; i < 3; i++) {
    b.box(brass, [5, 1.67 - 0.61 * i, 10.163], [0.67, 0.055, 0.047])
    for (const d of sides)
      b.bud(rimGold, [5 + 0.128 * d, 1.437 - 0.61 * i, 10.166], [0.082, 0.169, 0.041], [0, 0, d * 0.28])
  }
  reveal(
    g,
    '水尺指针',
    [4.7, 0.213, 10.2],
    (b) => b.box(jade, [0, 0, 0], [0.37, 0.062, 0.043]),
    (s) => !!s.flags.capitalGauge,
    true
  )
  foot(g, 5, 10, 0.43, 0.31)
  b.box(night, [6, 0.89, 6], [1.51, 1.78, 0.445])
  for (let i = 0; i < 4; i++) {
    const p: V = [i < 2 ? 5.61 : 6.39, i % 2 ? 0.61 : 1.29, 6.266]
    b.ring(brass, p, 0.236, 0.062)
    reveal(
      g,
      '木塞',
      p,
      (b) => b.cylinder(0xe8944b, [0, 0, 0.091], 0.209, 0.182, 0.281, 12, flat),
      (s) =>
        s.puzzle.capitalHole === i + 1 ||
        (!!s.flags.capitalPressure && Math.floor((s.puzzle.capitalHole - 1) / 2) === Math.floor(i / 2))
    )
  }
  foot(g, 6, 6, 0.79, 0.36)
  for (const side of sides) {
    const x = side < 0 ? -8 : 7.95,
      z = 5.45
    const ladder = part(g, '折梯', [x, -0.033, 4.14], (b) => {
      for (const d of sides) b.box(iron, [d * 0.652, 0, 0.74], [0.13, 0.105, 1.51])
      for (let j = 0; j < 5; j++) b.box(0xb8744a, [0, 0, j * 0.29 + 0.13], [1.39, 0.105, 0.22])
    })
    drive(
      g,
      (s) => !!s.flags.capitalLadder,
      (t) => (ladder.rotation.x = (t - 1) * 1.57),
      0.81
    )
    for (const d of sides) post(b, x + d * 0.817, z, 0.53)
  }
}

function mail(g: Garden) {
  const b = g.land
  for (const [x, z] of [
    [-7, 1],
    [-4, 4],
    [5, 3],
    [-11, -3],
    [-7, -8]
  ])
    bench(g, x, z, 1.72, 0.96)
  book(b, -4, 4)
  envelope(b, [-7, 0.875, 1], 1.44)
  basket(b, [-7, 0.83, -8])
  reveal(
    g,
    '馅饼回信',
    [-7, 1.33, -8],
    (b) => envelope(b, [0, 0, 0]),
    (s) => !!s.flags.capitalPosted && !s.flags.capitalBasket
  )
  for (const d of sides) {
    b.cylinder(0xd48739, [-11 + d * 0.36, 0.899, -3], 0.325, 0.332, 0.133, 16)
    for (let i = 0; i < 5; i++)
      b.box(0xffc574, [-11 + d * 0.36, 0.981, -3 + (i - 2) * 0.089], [0.49, 0.027, 0.042], [0, 0.33, 0])
  }
  reveal(
    g,
    '油纸',
    [-11, 1.03, -3],
    (b) => envelope(b, [0, 0, 0]),
    (s) => !!s.flags.capitalBasket
  )
  for (let i = 0; i < 3; i++) {
    const x = [2, 6, 8][i],
      z = [1, -1, 1][i]
    const id = ['capitalCord', 'capitalLeaf', 'capitalFoot'][i]
    b.box([teal, 0x669042, 0x944036][i], [x, 0.89, z], [1.169, 1.77, 0.733])
    b.box(iron, [x, 1.01, z + 0.372], [0.941, 0.124, 0.046])
    for (const d of sides) b.box(brass, [x + d * 0.406, 0.921, z + 0.382], [0.048, 1.57, 0.037])
    if (i === 0) cable(b, [x - 0.31, 1.62, z + 0.45], [x + 0.31, 1.62, z + 0.45], 0.049, 0.309)
    else if (i === 1) b.bud(0xc9dd63, [x, 1.433, z + 0.38], [0.129, 0.291, 0.092], [0, 0, -0.72])
    else
      for (const d of sides)
        b.bud(rimGold, [x + d * 0.167, 1.421, z + 0.4], [0.122, 0.213, 0.066], [0, 0, d * 0.23])
    foot(g, x, z, 0.621, 0.37)
    const letter = part(g, '信封' + id, [5 + (i - 1) * 0.421, 0.879 + i * 0.046, 3], (b) =>
      envelope(b, [0, 0, 0], 1.08)
    )
    drive(
      g,
      (s) => !!s.flags[id],
      (t) =>
        letter.position.set(
          5 + (i - 1) * 0.421 + (x - 5 - (i - 1) * 0.421) * t,
          0.879 + (1 - t) * i * 0.046 + 0.134 * t + Math.sin(t * Math.PI) * 0.89,
          3 + (z - 2.49) * t
        ),
      0.83
    )
  }
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 7; j++) {
      const x = 3.83 + 0.39 * j,
        y = 1.15 + i * 0.292
      b.box(j % 2 ? bronze : oak, [x, y, 2.61], [0.36, 0.273, 0.36])
      b.box(ink, [x, y + 0.027, 2.796], [0.271, 0.067, 0.023])
      b.box(brass, [x, y - 0.058, 2.803], [0.117, 0.031, 0.034])
    }
  }
  for (const d of sides) post(b, 5 + 1.421 * d, 2.61, 1.95)
  b.box(iron, [5, 1.97, 2.61], [3.184, 0.121, 0.492])
  b.box(rimGold, [5, 2.04, 2.61], [3.191, 0.028, 0.521])
  foot(g, 5, 2.61, 1.41, 0.22)
  // 九格刻度和两只铜舌可对照射出、停球、反掷的时间差。
  bench(g, 6, -5, 2.12, 0.842)
  b.box(teal, [6, 1.28, -5.2], [2.1, 0.9, 0.134])
  for (let i = 0; i < 9; i++) b.box(rimGold, [5.15 + i * 0.21, 1.48, -5.122], [0.052, 0.22, 0.035])
  const ball = part(g, '纸球', [5.15, 1, -4.93], (b) => b.rock(paper, [0, 0, 0], [0.139, 0.139, 0.144]))
  const play = motion(g, 0.66, (t) =>
    ball.position.set(5.15 + 1.68 * Math.min(1, t), 1.02 + 0.68 * Math.sin(Math.PI * t), -4.88)
  )
  g.sync.push((s, old) => play(s.flags.capitalThrow ? 1 : 0, !!old))
  reveal(
    g,
    '松子',
    [5.34, 0.889, -4.89],
    (b) => b.bud(bronze, [0, 0, 0], [0.067, 0.092, 0.057]),
    (s) => !!s.flags.capitalCatch
  )
  for (const d of sides) {
    const pin = part(g, '铜舌', [5.15, 1.48, -5.069], (b) => b.box(scarlet, [0, 0, 0], [0.112, 0.38, 0.044]))
    drive(
      g,
      (s) =>
        d < 0
          ? s.flags.capitalCatch || s.flags.capitalThrow
            ? 5
            : 0
          : s.flags.capitalCatch
            ? 8
            : s.flags.capitalHold
              ? 6
              : 0,
      (t) => (pin.position.x = 5.15 + 0.21 * t)
    )
  }
  bench(g, 2, -4, 2.35, 1.16)
  for (let i = 0; i < 3; i++) {
    const sheet = part(g, '压印' + i, [1.26 + 0.736 * i, 0.86 + 0.019 * i, -4], (b) => {
      b.box(paper, [0, 0, 0], [0.686, 0.031, 0.832])
      for (const d of sides)
        b.cylinder(ink, [d * 0.163, 0.019, -0.265 + (i === 2 && d === 1 ? 0.18 : 0)], 0.041, 0.041, 0.015)
      if (i < 2) b.ring(scarlet, [0, 0.02, 0.081], 0.174, 0.024, flat)
      else {
        b.bud(0xa87b4d, [0.17, 0.025, 0.25], [0.074, 0.015, 0.099])
        b.tri(teal, [-0.226, 0.026, 0.09], [0.27, 0.026, 0.09], [0, 0.026, 0.229])
        b.tri(teal, [-0.189, 0.026, 0.051], [0, 0.026, 0.047], [-0.022, 0.026, -0.247])
      }
    })
    if (!i)
      drive(
        g,
        (s) => !!s.flags.capitalSame,
        (t) => (sheet.position.x = 1.26 + 0.736 * t)
      )
  }
}

function study(g: Garden) {
  const b = g.land
  for (const [x, z, id] of [
    [10, -2, 'capitalWindow'],
    [-2, 6, 'capitalSun'],
    [10, 2, 'capitalShaft']
  ] as const) {
    b.box(night, [x, 1.29, z - 0.24], [1.789, 2.58, 0.272])
    b.box(0x5eabbb, [x, 1.61, z - 0.07], [1.43, 1.61, 0.083])
    for (let i = -1; i <= 1; i++) b.box(brass, [x + i * 0.731, 1.62, z], [0.058, 1.82, 0.066])
    b.box(oak, [x, 0.794, z + 0.139], [1.98, 0.131, 0.617])
    foot(g, x, z, 0.99, 0.39)
    reveal(
      g,
      '窗边花',
      [x, 0.863, z + 0.15],
      (b) => flower(b, [0, 0, 0]),
      (s) => !!s.flags.capitalPot && (s.flags.capitalFlower ? id === 'capitalSun' : s.panel?.point === id)
    )
    if (id === 'capitalSun') {
      g.glow([x, 1.92, z + 0.27], 3.2, 0.49)
      reveal(
        g,
        '日影',
        [x, 0.871, z + 0.15],
        (b) => b.ring(rimGold, [0, 0, 0], 0.313, 0.026, flat),
        (s) => !!s.flags.capitalFlower
      )
    }
  }
  b.box(oak, [-11, 0.25, -7], [1.42, 0.49, 2.38])
  b.box(0x255677, [-11, 0.571, -7], [1.39, 0.166, 2.34])
  b.ball(paper, [-11, 0.713, -7.82], [0.54, 0.113, 0.29])
  foot(g, -11, -7, 0.72, 1.23)
  for (const d of sides) post(b, 1 + d * 0.87, -8, 1.63)
  const line = part(g, '练习索', [1, 1.53, -8], (b) => cable(b, [-0.87, 0, 0], [0.87, 0, 0], 0.064, 0.81, 26))
  drive(
    g,
    (s) => (s.flags.capitalGesture ? 0.24 : s.flags.capitalPull ? 0.71 : 0),
    (t) => (line.scale.y = 1 - t)
  )
  foot(g, 1, -8, 0.89, 0.22)
  compass(g, 0, 0.2, 3.1)
  b.cylinder(night, [0, 0.51, 2.782], 0.286, 0.431, 1.02, 12)
  const season = part(g, '季节盘', [0, 1.41, 3], (b) => {
    b.cylinder(night, [0, 0, 0], 1.171, 1.171, 0.31, 32, flat)
    orbit(b, 0, 0, 0.165, 1.17)
    b.ball(rimGold, [0, 0, 0.21], [0.24, 0.24, 0.091])
    for (let i = 0; i < 5; i++) {
      const a = (i * TAU) / 5
      b.tri(
        rimGold,
        [-0.62 + 0.22 * Math.sin(a), 0.22 * Math.cos(a), 0.221],
        [-0.62 + 0.107 * Math.sin(a + 1.97), 0.107 * Math.cos(a + 1.97), 0.221],
        [-0.62 + 0.107 * Math.sin(a - 1.97), 0.107 * Math.cos(a - 1.97), 0.221]
      )
    }
    b.ball(0x8cffe7, [0.61, 0, 0.228], [0.24, 0.24, 0.034])
    b.ball(night, [0.7, 0.039, 0.258], [0.21, 0.21, 0.031])
  })
  drive(
    g,
    (s) => !!s.flags.capitalSeason,
    (t) => (season.rotation.z = (1 - t) * Math.PI)
  )
  reveal(
    g,
    '遮布',
    [0, 1.43, 3.37],
    (b) => sail(b, [-1.11, -0.96, 0], [1.11, -0.96, 0], [-1.11, 1, 0], [1.11, 1, 0], teal),
    (s) => !s.flags.capitalCloth
  )
  foot(g, 0, 3, 1.13, 0.39)
  for (const d of sides) {
    const x = -2 + d * 0.76
    b.rock(stone, [x, 0.51, -5], [0.716, 0.822, 0.64])
    b.cylinder(brass, [x, 1.34, -5], 0.142, 0.461, 1.08, 8)
    b.cylinder(bronze, [x, 1.523, -4.62], 0.476, 0.144, 0.722, 16, flat)
    b.ring(rimGold, [x, 1.523, -4.24], 0.466, 0.038)
    reveal(
      g,
      '峰顶回声',
      [x, 1.523, -4.229],
      (b) => b.cylinder(jade, [0, 0, 0], 0.301, 0.382, 0.04, 12, flat),
      (s) =>
        !!s.flags.capitalProjection ||
        (s.panel?.point === 'capitalPeaks' && s.panel.step === (d < 0 ? 1 : 2)),
      true
    )
    foot(g, x, -5, 0.61, 0.57)
  }
  bench(g, -1, -1, 2.11, 0.929)
  for (let i = 0; i < 4; i++) {
    b.box(iron, [-1.72 + i * 0.479, 0.83, -1], [0.432, 0.048, 0.624])
    reveal(
      g,
      '刻片' + i,
      [-1.72 + i * 0.479, 0.874, -1],
      (b) => {
        b.box(brass, [0, 0, 0], [0.38, 0.031, 0.52])
        for (let j = 0; j <= i; j++) b.box(ink, [0, 0.034, 0.062 * j], [0.221, 0.021, 0.032])
      },
      (s) => s.puzzle.capitalDay > i
    )
  }
  bench(g, -5, -5, 2.04, 1.16)
  const weld = (s: GameState) =>
    !!s.flags.capitalWax || (s.panel?.point === 'capitalShears' && s.panel.step === 3)
  for (const m of [false, true])
    reveal(
      g,
      m ? '补焊' : '缺齿',
      [-5, 0.994, -5.15],
      (b) => tongs(b, [0, 0, 0], m),
      (s) => weld(s) === m
    )
  for (const d of sides) b.box(bronze, [-5 + d * 0.413, 0.864, -5], [0.766, 0.047, 1.079])
  for (let k = 0; k < 3; k++) {
    const x = -8 + (k - 1) * 0.77
    b.box(iron, [x, 0.024, -3], [0.72, 0.078, 1.14])
    b.box([0x497e77, 0x99492a, 0xb59d76][k], [x, 0.072, -3], [0.618, 0.027, 1.03])
    for (const d of sides)
      b.beam(k === 2 ? paper : ink, [x - 0.18, 0.091, -3.4], [x + d * 0.176, 0.091, -2.66], 0.057, 0.039)
    reveal(
      g,
      '年表' + k,
      [x, 0.094, -2.55],
      (b) => b.box(jade, [0, 0, 0], [0.437, 0.024, 0.081]),
      (s) => s.puzzle.capitalTrack > k,
      true
    )
  }
  shafts(g, 5, -9, false, true)
  shafts(g, -3, -10.4)
}

const shots: Record<string, Shot> = {
  Pier: shot([-7.22, 3.15, 12.74], [-11.671, 0.763, 9.11], 46),
  Keeper: shot([-8.75, 2.31, 3.48], [-11, 1.16, 1], 43),
  Letter: shot([-6.87, 2.73, 2.08], [-7, 0.887, 1]),
  Roll: shot([-3.817, 2.636, 5.16], [-4, 0.918, 4]),
  Pie: shot([-10.31, 2.39, -1.77], [-11, 0.935, -3]),
  Basket: shot([-5.866, 2.634, -5.707], [-7, 1.36, -8]),
  Cord: shot([2.57, 1.91, 3.38], [2, 1.137, 1.257], 42),
  Leaf: shot([6.63, 1.934, 1.34], [6, 1.137, -0.74], 42),
  Foot: shot([8.582, 1.866, 3.38], [8, 1.137, 1.257], 42),
  Rope: shot([1.34, 2.269, -5.68], [1, 1.203, -8], 44),
  Old: shot([10.34, 2.47, -4.72], [10, 0.876, -6]),
  Bed: shot([-8.21, 2.793, -5.477], [-11, 0.61, -7], 46),
  Well: shot([6, 3.61, 14.93], [6, 0.86, 14], 44),
  Cart: shot([8.7, 2.72, 17.85], [11, 1.16, 14]),
  Lock: shot([-3.24, 4.91, 12.88], [-5.27, 0.66, 6.55], 49),
  Ladder: shot([-8.63, 3.291, 8.366], [-8, 0.485, 4.879], 44),
  Box: shot([10, 3.22, 8.48], [10, 0.74, 6]),
  Door: shot([8.27, 2.39, 13.11], [10, 1.12, 10]),
  Gauge: shot([4.53, 1.95, 12.44], [5, 0.92, 10]),
  Boatman: shot([3.21, 2.38, 8.38], [2, 1.04, 6]),
  Fish: shot([0.24, 1.81, 12.42], [0, 1.25, 10]),
  Holes: shot([6.21, 2.13, 8.52], [6, 0.92, 6]),
  Canal: shot([2, 2.83, 16.6], [1, 0.53, 14]),
  Mud: shot([-3, 2.17, 15.22], [-3, 0.11, 14]),
  Ferry: shot([-6.2, 4.81, 17.63], [-12, 1.11, 12.97], 47),
  Relay: shot([3.87, 2.93, -8.42], [2, 1.29, -12]),
  Desk: shot([-5, 2.78, -11.03], [-5, 0.858, -12]),
  Book: shot([-1.86, 2.69, -13.43], [-2, 0.99, -15]),
  High: shot([-6.51, 3.92, -9.87], [-10, 1.4, -14]),
  Low: shot([-7.66, 2.85, -8.54], [-10, 1.31, -11]),
  Trial: shot([6.28, 2.14, -6.26], [5, 0.922, -9]),
  Echo: shot([-0.4, 3.56, -4.84], [-3, 1.581, -9.62], 45),
  Drum: shot([11.17, 2.13, -6.68], [10, 1.35, -10], 48),
  Roof: shot([7, 3.85, -10.2], [8, 1.27, -15]),
  Shears: shot([-4.79, 2.931, -4.217], [-5.128, 1.032, -5.138], 49),
  Track: shot([-8, 2.67, -1.046], [-8, 0.182, -3], 44),
  Season: shot([0.4, 2.36, 6.77], [0, 1.411, 3], 43),
  Peaks: shot([-1.57, 2.44, -1.88], [-2, 1.11, -4.86], 44),
  Wen: shot([-2.66, 1.87, 2.14], [-4, 1.07, -1]),
  Wall: shot([6.34, 2.72, 5.59], [5, 1.224, 3]),
  Catch: shot([7.24, 2.424, -2.28], [6, 1.144, -5], 47),
  Print: shot([2.28, 2.66, -2.16], [2, 0.91, -4]),
  Day: shot([-0.63, 2.74, 0.44], [-1, 0.95, -1]),
  Sun: shot([-1.29, 2.42, 9.46], [-2, 1.23, 6]),
  Shaft: shot([8.16, 2.34, 4.92], [10, 1.26, 2], 48),
  Window: shot([8.16, 2.34, 0.92], [10, 1.26, -2], 48)
}

export const capital: Landscape = (g, mode, initial) => {
  const battle = mode === 'battle'
  city(g, battle)
  if (battle) {
    contact(g)
    pave(g, 0, 2.9, 20, 11.41)
    compass(g, 0, 0.35, 3.03)
    if (initial?.battle?.id === 'capitalEcho') {
      pave(g, 0, -6.1, 22, 6.51)
      shafts(g, 0, -4.33, true)
    } else sluice(g, true)
    return { ...deck, surface: () => 'stone' }
  }
  pave(g, 0, -6.27, 24.66, 20.91)
  pave(g, 0.39, 12.12, 23.82, 9.36, 0x4e6677)
  pave(g, 6.65, 6.46, 11.28, 1.96, 0x4e6677)
  pool(g, 0, 4.83, 24.6, 1.28)
  planks(g.land, -8.002, 6.19, 2.76, 2.49)
  planks(g.land, -2.11, 6.47, 3.542, 1.958)
  planks(g.land, -10.17, 11.91, 2.74, 8.91, 0.026)
  for (const z of [-13.41, -6.68, 0.23])
    for (const d of sides) {
      const x = 11.91 * d
      beacon(g, x, z, (s) => !!s.flags.capitalLock, 2.71)
      g.land.box(0x18394b, [x, 0.38, z - 1.52], [0.39, 0.77, 2.74])
    }
  well(g)
  canal(g)
  sluice(g)
  mail(g)
  study(g)
  stations(g)
  for (let i = 0; i < 10; i++) {
    const x = -10.86 + i * 2.448
    post(g.land, x, 16.72, 0.89, 0.122)
    if (i) cable(g.land, [x - 2.448, 0.847, 16.72], [x, 0.847, 16.72], 0.046, 0.228, 9)
    if (i % 2 === 1) {
      g.lit.bud(rimGold, [x, 1.063, 16.72], [0.107, 0.213, 0.106])
      g.glow([x, 1.09, 16.71], 1.791, 0.53)
    }
  }
  pool(g, 0, 10.741, 48, 32.412, -1.62)
  const entries = { capitalCart: { x: 8, z: 14.5 }, capitalLadder: { x: -8, z: 3.47 } }
  let drained = false,
    open = false
  const frame = frames(g, shots, 'capital')
  return {
    spawn: entries.capitalCart,
    entries,
    canWalk(x, z) {
      if (Math.abs(x) > 11.48 || z > 16.23 || z < -16.26 || !g.free(x, z)) return false
      if (z >= 7.46) return true
      if (z >= 5.52 && x >= 1.21) return true
      if (z > 4.08 && z < 5.52) return open && (Math.abs(x + 8) < 0.54 || Math.abs(x - 7.95) < 0.54)
      if (z <= 4.08) return open
      return drained && ((x > -9.03 && x < -4.39) || (x >= -3.729 && x <= -0.51))
    },
    surface: ({ x, z }) =>
      x < -8.8 && z > 7.45
        ? 'wood'
        : z > 4.09 && z < 5.54
          ? 'metal'
          : z > 5.54 && z < 7.45 && x < -0.4 && (x < -7.06 || x > -4.127)
            ? 'wood'
            : 'stone',
    syncState(s) {
      drained = !!s.flags.capitalLock
      open = !!s.flags.capitalLadder
    },
    cameraShot(s, hero) {
      if (s.panel?.point === 'capitalLock' && s.flags.capitalLock)
        return shot([-5.61, 4.58, 7.66], [-5.6, 0, 6.22])
      if (!s.panel && hero && hero.z > 4.18 && hero.z < 6 && open && Math.abs(hero.x + 8) < 0.71)
        return shot([-7.71, 3.08, 9.44], [-3.12, 3.67, -12.16], 52)
      if (s.panel?.point === 'capitalWell' && s.flags.capitalWell && !s.flags.capitalLock)
        return shot([4.11, 4.648, 14.83], [0.42, 3.632, -11], 54)
      return frame(s)
    }
  }
}
