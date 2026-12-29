import type { GameState } from '../../../../shared/game'
import { tideAt } from '../../../../shared/combat'
import { type V } from '../../clay'
import type { Garden } from '../../land'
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
} from '../../workshop'
import {
  drive,
  flat,
  sides,
  scarlet,
  teal,
  post,
  lamp,
  foot,
  planks,
  reveal,
  pennant,
  sail
} from '../regions/craft'
import { lens } from '../regions/sea'
import {
  archway,
  spire,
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
  pool,
  boat
} from './court'

export function watch(g: Garden, battle: boolean, ferry: boolean) {
  const b = g.land,
    x = battle ? 0 : -4,
    z = battle ? -4.8 : -5.31
  if (!battle) {
    bench(g, 0, 4, 2.09, 1.12)
    book(b, 0, 4)
    bench(g, 4, 2, 2.69, 1.07)
  }
  for (const d of sides) {
    spire(b, x + d * 1.8, z, 3.61, 0.482)
    b.box(night, [x + 0.73 * d, 1.91, z], [1.45, 3.85, 0.54])
    for (let j = 0; j < 6; j++) {
      b.box(
        j % 2 ? bronze : 0x906048,
        [x + 0.73 * d, 0.38 + j * 0.61, z + 0.294],
        [1.37, 0.54, 0.14],
        undefined,
        0.33
      )
      for (const s of sides)
        b.bud(rimGold, [x + (0.75 + s * 0.53) * d, 0.4 + j * 0.61, z + 0.39], [0.071, 0.071, 0.064])
    }
    lamp(b, [x + d * 1.8, 2.57, z + 0.51], 1.38)
    g.glow([x + d * 1.8, 2.57, z + 0.61], 2.81)
    if (!battle) foot(g, x + d * 1.8, z, 0.5, 0.35)
  }
  archway(b, x, 2.87, z, 1.81)
  orbit(b, x, 1.81, z + 0.527, 1.39)
  if (!battle) foot(g, x, z + 0.23, 1.54, 0.32)
  for (const d of sides) {
    const p: V = [x + d * 0.477, 1.86, z + 0.53]
    palm(b, p, ink, 1.89)
    reveal(
      g,
      d > 0 ? '内印' : '外印',
      [p[0], p[1], p[2] + 0.05],
      (b) => palm(b, [0, 0, 0], d > 0 ? jade : rimGold, 1.84),
      (s) =>
        battle
          ? (s.battle?.field?.progress || 0) % 2 === (d > 0 ? 1 : 0)
          : d < 0
            ? !s.flags.summitRelease
            : !!s.flags.summitRelease || s.puzzle.summitRelease >= 2,
      true
    )
  }
  for (let j = 0; j < 4; j++) {
    const p: V = battle ? [x + (j - 1.5) * 0.61, 3.66, z + 0.49] : [4 + (j - 1.5) * 0.61, 1.11, 2]
    b.box(night, p, [0.557, 0.63, 0.116])
    palm(b, [p[0], p[1], p[2] + 0.061], bronze, 0.79)
    reveal(
      g,
      '轮值' + j,
      [p[0], p[1], p[2] + 0.089],
      (b) => palm(b, [0, 0, 0], rimGold, 0.79),
      (s) => (battle ? (s.battle?.field?.progress || 0) > j : String(s.puzzle.summitDrill || '').length > j),
      true
    )
  }
  if (!battle) {
    b.box(oak, [-5.27, 0.84, -4.76], [1.03, 0.11, 0.76])
    reveal(
      g,
      '休班钳',
      [-5.24, 1.003, -4.82],
      (b) => tongs(b, [0, 0, 0], true),
      (s) => !!s.flags.summitRelease
    ).scale.setScalar(0.55)
  }
  if (ferry) {
    pool(g, battle ? -7.9 : -10.49, battle ? -5.5 : 1, 8, 10)
    for (let j = 0; j < 3; j++) {
      const vessel = boat(
        g,
        battle ? -5 - j * 1.71 : -10.24,
        battle ? -5 - j * 0.33 : -1.4 + j * 2.34,
        j === 2 ? 0.61 : 0.72,
        battle ? 1.31 : 0.06,
        j === 1
      )
      if (j === 0) {
        for (const d of sides) {
          const ring = reveal(
            g,
            '担架环',
            [0.84 * d, 1.16, 0.47],
            (b) => b.ring(rimGold, [0, 0, 0], 0.23, 0.061),
            (s) => battle || s.puzzle.summitRings >= (d < 0 ? 1 : 2)
          )
          vessel.add(ring)
        }
      }
      const x0 = vessel.position.x
      if (battle)
        drive(
          g,
          (s) => (s.battle?.field?.batches || 0) > j,
          (t) => (vessel.position.x = x0 - t * 5),
          1.11
        )
    }
    if (!battle) {
      for (let j = 0; j < 3; j++) {
        const x = -6.69 + 0.6 * j
        post(b, x, 3, 1.41)
        b.box(j === 1 ? scarlet : paper, [x, 0.59 + j * 0.24, 3.11], [0.258, 0.064, 0.07])
      }
      foot(g, -6, 3, 0.86, 0.27)
    }
  } else {
    for (const d of sides) {
      const xx = d * (battle ? 4 : 9)
      beacon(
        g,
        xx,
        battle ? -5 : 0,
        (s) =>
          battle
            ? d === -1
              ? !!s.battle?.field?.reported
              : !!s.battle?.field?.batches
            : !!s.flags[d === -1 ? 'summitHigh' : 'summitLow'],
        d === -1 ? 3.13 : 1.75
      )
    }
    if (!battle) {
      const tag = part(g, '换班方牌', [-9, 2.187, 0.184], (b) => {
        b.box(oak, [0, 0, 0], [0.612, 0.627, 0.073])
        b.box(brass, [0, 0, 0.057], [0.371, 0.371, 0.056], [0, 0, 0.78])
        for (const k of sides) b.bar(iron, [0.217 * k, 0.271, 0], [0, 0.564, -0.079], 0.029)
      })
      drive(
        g,
        (s) => !!s.flags.summitHigh,
        (t) => (tag.rotation.y = t * Math.PI)
      )
      const shield = part(g, '反光盾', [-2, 1.17, 2], (b) => {
        lens(b, 1)
        b.bar(bronze, [0, -0.2, 0], [0, -1.25, 0], 0.121)
      })
      drive(
        g,
        (s) => !!s.flags.summitTurn,
        (t) => (shield.rotation.y = -0.68 + t * 1.46)
      )
      foot(g, -2, 2, 0.68, 0.435)
      const flag = pennant(g, 7, -3, 2.73, scarlet)
      drive(
        g,
        (s) => !!s.puzzle.summitFlag,
        (t) => (flag.position.y = 2.57 - 0.76 * t)
      )
      reveal(
        g,
        '接班方牌',
        [7, 1.11, -2.84],
        (b) => b.box(rimGold, [0, 0, 0], [0.41, 0.41, 0.05]),
        (s) => !!s.flags.summitFlag
      )
      foot(g, 7, -3, 0.27)
    }
  }
}

function bridge(g: Garden, x: number, y: number, z: number, scale: number, model: boolean, battle = false) {
  const count = (s: GameState) =>
    model ? s.puzzle.summitModel || 0 : battle ? s.battle?.field?.progress || 0 : s.flags.summitRoad ? 3 : 0
  const piles = part(g, '西岸长桩', [x, y, z], (b) => {
    for (const d of sides) {
      for (let i = 0; i < 2; i++) {
        const a = -2.36 + i * 0.759
        b.cylinder(oak, [a, -0.7, d * 0.84], 0.144, 0.182, 2.32, 9)
        for (let k = 0; k < 2; k++) b.cylinder(iron, [a, 0.12 + 0.26 * k, d * 0.84], 0.163, 0.155, 0.081, 9)
      }
    }
    planks(b, -1.98, 0, 1.03, 1.69)
  })
  const span = part(g, '河心卧梁', [x, y, z], (b) => {
    for (const d of sides) {
      b.box(oak, [0, -0.16, d * 0.674], [3.42, 0.29, 0.265])
      b.box(paper, [d * 1.461, -0.064, 0], [0.077, 0.17, 1.82])
      cable(b, [-1.64, 0.41, d * 0.854], [1.634, 0.4, d * 0.854], 0.033, 0.17)
    }
    planks(b, 0, 0, 2.97, 1.719)
  })
  const plank = part(g, '东岸铰板', [x + scale * 1.47, y, z], (b) => {
    planks(b, 0.531, 0, 1.07, 1.71)
    for (const d of sides) {
      b.bar(brass, [0, 0, d * 0.55], [0, 0, d * 0.93], 0.091)
      post(b, 0.951, d * 0.839, 0.49, 0.073)
    }
  })
  for (const [i, m] of [piles, span, plank].entries()) {
    m.scale.setScalar(scale)
    g.sync.push((s) => (m.visible = count(s) > i || !!(model && i === 2 && s.flags.summitFixed)))
    drive(
      g,
      (s) => count(s) > i || !!(model && i === 2 && s.flags.summitFixed),
      (t) => (m.position.y = y + (1 - t) * scale * 1.17)
    )
  }
  drive(
    g,
    (s) => model && !!s.flags.summitModel,
    (t) => (plank.rotation.z = 0.224 * t)
  )
  if (model) {
    const nail = reveal(
      g,
      '固定钉',
      [x + scale * 2.17, y + 0.04, z],
      (b) => b.cylinder(iron, [0, 0, 0], 0.061, 0.032, 0.14, 8),
      (s) => !!s.flags.summitFixed
    )
    const breakOff = motion(g, 0.46, (t) => {
      plank.visible = t < 1
      plank.rotation.z = t * 1.21
      nail.visible = t < 0.28
    })
    g.sync.push((s, old) => {
      if (old?.flags.summitFixed && !s.flags.summitFixed) {
        breakOff(0)
        breakOff(1, true)
      }
    })
  }
  if (!model) {
    for (const d of sides) {
      const px = x + d * 1.465 * scale
      g.land.cylinder(stone, [px, y - 0.786, z], 0.522 * scale, 0.713 * scale, 1.24, 8)
      g.land.box(paper, [px, y - 0.178, z], [0.822 * scale, 0.117, 1.581 * scale])
    }
  }
}

export function road(g: Garden, battle: boolean) {
  const b = g.land
  if (battle) {
    pool(g, 0, -6.36, 31, 7.68)
    bridge(g, 0, 0.56, -4.67, 1.44, false, true)
    const ship = boat(g, -5, -6.32, 1.24, 0.12, true)
    drive(
      g,
      (s) => !!s.battle?.field?.delivered,
      (t) => (ship.position.x = -5 + 4.21 * t)
    )
    for (const d of sides) {
      pave(g, d * 6.96, -4.79, 7.23, 2.54, 0x716251)
      pennant(g, d * 4.42, -4.61, 2.26, scarlet)
    }
    return
  }
  pool(g, 0, -3.23, 4.86, 6.5, -0.53)
  bridge(g, 0, 0.012, -4, 1, false)
  planks(b, 0, -0.924, 1.92, 1.926)
  // 两端各插一支量杆，河心量杆横放在桥墩间。
  for (const d of sides) {
    const x = d * 10
    b.bud(d < 0 ? 0x765242 : 0x346e85, [x, 0.029, -1], [1.11, 0.036, 0.884])
    const rod = part(g, '量杆', [x, 0, -1], (b) => {
      b.bar(0xd19156, [0, 0, 0], [0, 2.05, 0], 0.075)
      for (let i = 0; i < 6; i++)
        b.cylinder(i % 2 ? scarlet : paper, [0, 0.181 + i * 0.279, 0], 0.09, 0.09, 0.09, 7)
    })
    drive(
      g,
      (s) => !!s.flags[d < 0 ? 'summitMud' : 'summitRise'],
      (t) => {
        rod.rotation.z = (1 - t) * d * 1.5
        rod.position.y = d < 0 ? -0.47 * t : 0
      }
    )
    foot(g, x, -1, 0.34)
  }
  reveal(
    g,
    '河心量杆',
    [0, 0.27, -1.36],
    (b) => b.bar(paper, [-1.46, 0, 0], [0.33, 0, 0], 0.047),
    (s) => !!s.flags.summitSpan
  )
  b.rock(0x806c54, [-9, 1.02, 4], [0.78, 1.27, 0.527])
  b.ring(brass, [-9, 1.45, 4.282], 0.27, 0.053)
  reveal(
    g,
    '界碑遮布',
    [-9, 1.19, 4.54],
    (b) => sail(b, [-0.75, -0.82, 0], [0.75, -0.88, 0], [-0.71, 1.1, 0], [0.74, 1.08, 0], 0x8868aa),
    (s) => !!s.flags.summitStone
  )
  foot(g, -9, 4, 0.69, 0.46)
  post(b, -5, 2, 1.47)
  b.box(scarlet, [-5, 1.34, 2], [1.12, 0.91, 0.51])
  b.box(ink, [-5, 1.41, 2.27], [0.889, 0.126, 0.078])
  b.box(brass, [-5, 1.84, 2], [1.28, 0.13, 0.65])
  reveal(
    g,
    '试路信',
    [-5, 1.39, 2.45],
    (b) => envelope(b, [0, 0, 0]),
    (s) => s.puzzle.summitPost === 1
  )
  foot(g, -5, 2, 0.57, 0.36)
  bench(g, 4, 1, 2.13, 1.21)
  b.box(0x378b95, [4, 0.847, 1], [2.12, 0.069, 1.14])
  bridge(g, 4, 1.045, 1, 0.38, true)
  bench(g, 4, -2.78, 1.986, 0.619)
  for (const d of sides) {
    const x = 4 + 0.546 * d
    const key = d < 0 ? 'summitRest' : 'summitDock'
    post(b, x, -2.78, 1.61, 0.067)
    reveal(
      g,
      '沙盘路标',
      [x, 1.432, -2.78],
      (b) => {
        b.box(teal, [0, 0, 0], [0.713, 0.541, 0.074])
        b.box(paper, [0, 0, 0.049], [0.23, 0.23, 0.043], [0, 0, 0.785])
      },
      (s) => !!s.flags[key]
    )
  }
  for (let i = 0; i < 3; i++) {
    reveal(
      g,
      '料架' + i,
      [8, 0.28 + i * 0.333, 3],
      (b) => {
        if (i === 0) for (const d of sides) b.bar(oak, [-1.3, 0, d * 0.25], [1.32, 0, d * 0.25], 0.159)
        else b.box(i === 1 ? 0x935838 : 0xc48542, [0, 0, 0], [i === 1 ? 3.24 : 1.47, 0.27, 0.862])
        if (i === 2) b.bar(brass, [-0.618, 0.137, -0.44], [-0.618, 0.137, 0.44], 0.066)
      },
      (s) => (s.puzzle.summitCargo || 0) <= i
    )
  }
  for (const d of sides) b.box(ink, [8 + d * 0.51, 0.117, 3], [0.23, 0.23, 1.24])
  foot(g, 8, 3, 1.53, 0.541)
  bench(g, -7, -3, 1.67, 0.86)
  reveal(
    g,
    '通行牌',
    [-7, 0.884, -3],
    (b) => {
      b.box(brass, [0, 0, 0], [0.54, 0.072, 0.374])
      b.ring(ink, [0, 0.066, 0], 0.104, 0.031, flat)
    },
    (s) => s.puzzle.summitPass > 0
  )
  post(b, -3, -5, 1.69)
  const sign = part(g, '货郎路牌', [-3, 1.55, -5], (b) => {
    b.box(teal, [0, 0, 0], [1.16, 0.424, 0.118])
    b.tri(teal, [0.551, -0.36, 0.04], [1, 0, 0.04], [0.551, 0.36, 0.04])
    for (const d of sides) b.box(rimGold, [0.21, 0, 0.07 * d], [0.71, 0.087, 0.026])
  })
  drive(
    g,
    (s) => !!s.flags.summitPedlar,
    (t) => (sign.rotation.y = t * Math.PI)
  )
  foot(g, -3, -5, 0.437, 0.18)
}

function signal(g: Garden, x: number, z: number, right: boolean) {
  const b = g.land
  b.box(night, [x, 1.09, z], [1.81, 2.22, 0.44])
  for (const d of sides) {
    const xx = x + d * 0.366
    b.box(ink, [xx, 1.41, z + 0.27], [0.631, 1.08, 0.133])
    const lit = (s: GameState) => s.puzzle[right ? 'summitReply' : 'summitAsk'] > 0
    reveal(g, '灯窗', [xx, 1.41, z + 0.343], (b) => b.box(jade, [0, 0, 0], [0.548, 0.95, 0.062]), lit, true)
    const shutter = part(g, '遮片', [xx, 1.97, z + 0.413], (b) => {
      for (let i = 0; i < 6; i++)
        b.box(i % 2 ? brass : bronze, [0, -0.097 - i * 0.168, 0], [0.579, 0.159, 0.054])
    })
    drive(
      g,
      (s) => (!lit(s) ? 1 : right && d > 0 ? 0.5 : 0.08),
      (t) => (shutter.scale.y = t)
    )
  }
  foot(g, x, z, 0.943, 0.423)
}

// 首格只能发问。浮板和门槛跟随真实潮位，任何漏窗都立即落闩。
export function tide(g: Garden, battle: boolean) {
  const b = g.land,
    z = battle ? -5 : -4.86
  if (!battle) {
    for (const d of sides) {
      signal(g, d * 7, 0, d > 0)
      post(b, d * 9, 3, 2.21, 0.183)
      for (let i = 1; i <= 6; i++) {
        const safe = d < 0 ? i >= 2 && i <= 5 : i >= 3
        b.box(safe ? jade : scarlet, [d * 9, 0.136 + i * 0.292, 3.173], [safe ? 0.61 : 0.31, 0.092, 0.062])
      }
      foot(g, d * 9, 3, 0.286)
    }
    bench(g, 3, -2, 1.32, 0.838)
    book(b, 3, -2)
    const strip = part(g, '潮图', [3, 0.996, -2], (b) => {
      b.box(teal, [0, 0, 0], [0.361, 0.021, 0.674])
      for (let j = 0; j < 6; j++)
        b.box(
          j < 2 || j > 4 ? brass : paper,
          [0, 0.016, 0.086 * (j - 2.5)],
          [0.049 + j * 0.047, 0.014, 0.035]
        )
    })
    drive(
      g,
      (s) => !!s.flags.summitStuck,
      (t) => (strip.position.x = 3 + 0.46 * t)
    )
    bench(g, -6, -4, 1.946, 0.969)
    book(b, -6, -4)
    reveal(
      g,
      '日历半印',
      [-6, 1.001, -4],
      (b) => {
        for (let i = 0; i < 10; i++) {
          const a = (Math.PI * i) / 10
          b.box(scarlet, [Math.sin(a) * 0.22, 0, Math.cos(a) * 0.22], [0.042, 0.017, 0.075], [0, a, 0])
        }
      },
      (s) => !!s.flags.summitCalendar
    )
    bench(g, 8, -4, 2.094, 1.18)
    for (let i = 0; i < 3; i++) {
      b.box(paper, [7.36 + i * 0.64, 0.88, -4], [0.572, 0.09, 0.83])
      for (let j = 0; j <= i; j++)
        b.box(scarlet, [7.22 + i * 0.64 + j * 0.11, 0.94, -4], [0.057, 0.023, 0.19])
    }
    reveal(
      g,
      '花与潮牌',
      [8, 0.954, -4],
      (b) => flower(b, [0, 0, 0], 0.44),
      (s) => !!s.flags.summitDates
    )
  }
  const water = pool(g, 0, z, battle ? 29 : 4.31, battle ? 6 : 2.97)
  const gate = part(g, '潮闸', [0, 1.47, z], (b) => {
    for (let i = -4; i <= 4; i++) b.box(i % 2 ? teal : 0x1c5864, [0.437 * i, 0, 0], [0.424, 3.55, 0.371])
    for (const d of sides) b.box(brass, [0, d * 1.09, 0.23], [4.03, 0.171, 0.131])
    orbit(b, 0, 0.01, 0.286, 0.91)
    for (let j = 0; j < 3; j++) b.box(paper, [0, j * 0.184 - 0.21, 0.324], [0.883, 0.081, 0.044])
  })
  for (const d of sides) {
    spire(b, d * 2.316, z, 3.47, 0.412)
    b.bar(bronze, [d * 1.52, 2.69, z + 0.26], [d * 1.52, 4.43, z + 0.26], 0.051)
    for (let i = 0; i < 8; i++)
      b.ring(brass, [d * 1.52, 2.71 + i * 0.227, z + 0.291], 0.12, 0.027, [0, i % 2, 0], 8)
  }
  archway(b, 0, 2.72, z, 2.31)
  const open = (s: GameState) =>
    battle
      ? !!s.battle?.field?.progress && !s.battle?.field?.missed
      : !!s.flags.summitTides && !s.flags.summitTide
  drive(g, open, (t) => (gate.position.y = 1.31 + t * 2.17), 0.93)
  const level = (s: GameState) =>
    battle ? tideAt(s.battle?.round || 1) : [5, 4, 3].find((i) => s.flags['summitTidet' + i]) || 1
  drive(g, level, (t) => (water.position.y = -0.55 + 0.099 * t))
  for (let i = 1; i <= 6; i++) {
    const x = (i - 3.5) * 0.424,
      z0 = battle ? z + 0.79 : 3
    const board = part(g, '潮板' + i, [x, 0.15, z0], (b) => {
      b.box(battle && i >= 3 && i <= 5 ? teal : oak, [0, 0.599, 0], [0.37, 1.17, 0.192])
      for (let j = 1; j <= i; j++) b.box(paper, [0, j * 0.112 + 0.27, 0.106], [0.213, 0.052, 0.033])
      b.box(brass, [0, 1.14, 0], [0.391, 0.085, 0.23])
    })
    drive(
      g,
      (s) => (battle ? level(s) === i : !!s.flags['summitTidet' + i]),
      (t) => (board.position.y = 0.06 + t * 0.421)
    )
  }
  if (!battle) foot(g, 0, 3, 1.32, 0.32)
  if (battle)
    for (const d of sides) {
      const vessel = boat(g, d * 3.84, z + 0.16, 0.47, d * 0.65)
      drive(
        g,
        (s) => (s.battle?.field?.progress || 0) >= (d < 0 ? 1 : 2),
        (t) => {
          vessel.position.x = d * 3.84 * (1 - t)
          vessel.position.z = z + 0.16 - t * 2.1
        }
      )
    }
}
