import type { GameState } from '../../../../shared/game'
import { TAU, type V } from '../../clay'
import type { Garden } from '../../land'
import { brass, bronze, rimGold, iron, ink, oak, paper, part, gear, cable, bench } from '../../workshop'
import { drive, flat, sides, scarlet, teal, post, foot, planks, reveal } from '../regions/craft'
import { boat, beacon, palm, night, stone, jade, pool, orbit, book, flower } from './court'

// 同一套传动机构的上轴发片，下轴抢印。摘下皮带之后两组轴独立运动。
export function shafts(g: Garden, x: number, z: number, battle = false, practice = false) {
  const b = g.land,
    w = practice ? 1.73 : 4.39,
    h = practice ? 0.58 : 1.19
  const state = (s: GameState) => (battle ? s.battle?.field?.progress || 0 : s.flags.capitalEcho ? 4 : 0)
  const belt = part(g, '共带', [x, 0, z + 0.2], (b) => {
    for (const d of sides) {
      b.box(ink, [d * w * 0.43, h * 1.42, 0], [0.084, h * 1.16, 0.17])
      b.box(brass, [d * w * 0.43, h * 1.42, 0.1], [0.027, h * 1.16, 0.027])
    }
  })
  drive(
    g,
    (s) => state(s) > 0,
    (t) => {
      belt.rotation.z = t * 0.51
      belt.position.y = -t * h * 2.52
    }
  )
  for (const d of sides) {
    const xp = x + d * 0.5 * w
    post(b, xp, z, h * 2.74, 0.184)
    b.cylinder(brass, [xp, h * 2.54, z], 0.135, 0.312, 0.39)
    for (let j = 0; j < 2; j++) {
      const y = h * (0.91 + j * 1.15)
      b.bar(bronze, [xp, y, z], [x, y, z], h * 0.091)
      b.ring(brass, [xp, y, z], h * 0.21, 0.06)
    }
  }
  for (let j = 0; j < 2; j++) {
    const y = h * (0.91 + j * 1.15)
    const drum = part(g, j ? '上轴' : '下轴', [x, y, z], (b) => {
      b.cylinder(j ? teal : bronze, [0, 0, 0], h * 0.44, h * 0.44, w * 0.78, 18, [0, 0, 1.571])
      for (let k = -4; k <= 4; k++) {
        const dx = w * k * 0.094
        b.ring(k % 2 ? brass : rimGold, [dx, 0, 0], h * 0.452, 0.025, [0, 1.57, 0], 16)
        for (let n = 0; n < 8; n++) {
          const a = (n * TAU) / 8
          b.box(
            k % 3 === 0 ? rimGold : brass,
            [dx, h * Math.sin(a) * 0.445, h * Math.cos(a) * 0.445],
            [w * 0.057, 0.093, 0.11],
            [-a, 0, 0]
          )
        }
      }
    })
    const wheel = part(g, '齿轮', [x + w * 0.5, y, z + 0.23], (b) => gear(b, 0, 0, 0, h * 0.437, 12))
    let moving = true
    g.sync.push((s) => {
      moving = practice
        ? !!s.flags.capitalBlank &&
          (!s.flags.capitalUpper || !!s.flags.capitalLower) &&
          (j === 1 || !s.flags.capitalLower)
        : state(s) < (j ? 1 : 2)
    })
    g.ticks.push((_, dt) => {
      if (moving) {
        drum.rotation.x += dt * (j ? 1 : -1)
        wheel.rotation.z += dt * 1.47
      }
    })
  }
  const pawl = part(g, '锁轴杆', [x - w * 0.47, 0.91 * h, z + 0.29], (b) => {
    b.bar(iron, [0, 0, 0], [w * 0.32, 0, 0.08], 0.083)
    b.cylinder(scarlet, [w * 0.32, 0, 0.08], 0.14, 0.14, 0.227, 8, flat)
  })
  drive(
    g,
    (s) => state(s) >= 2 || !!(practice && s.flags.capitalLower),
    (t) => (pawl.rotation.z = (1 - t) * 1.21)
  )
  reveal(
    g,
    '真人回片',
    [x, h * 1.49, z + h * 0.56],
    (b) => {
      b.box(paper, [0, 0, 0], [0.98, 1, 0.045])
      palm(b, [0, 0, 0.028], scarlet)
      b.bud(ink, [0.31, -0.29, 0.033], [0.069, 0.093, 0.033])
    },
    (s) => state(s) >= 3 || !!(practice && s.flags.capitalLower)
  )
  foot(g, x, z, w * 0.55, 0.51)
}

export function sluice(g: Garden, battle = false) {
  const b = g.land,
    x = battle ? 0 : -5.59,
    z = battle ? -4.42 : 6.22
  const water = pool(g, x, z, battle ? 16 : 13.44, battle ? 3.66 : 2.5)
  const afloat = battle ? boat(g, 2.83, z, 0.57) : boat(g, -0.406, z, 0.354, 1.56)
  const drain = (s: GameState) =>
    battle ? (s.battle?.field?.progress || 0) / 3 : Number(!!s.flags.capitalLock)
  drive(
    g,
    drain,
    (t) => {
      water.position.y = 0.19 - 1.11 * t
      afloat.position.y = 0.18 - 1.08 * t
    },
    1.1
  )
  const steps = part(g, '沉阶', [x, 0, z], (b) => {
    for (let j = 0; j < 6; j++) {
      const dz = j * 0.4 - 1
      b.box(j % 2 ? stone : 0x778694, [0, -0.238, dz], [2.93, 0.47, 0.394])
      b.box(brass, [0, -0.019, dz + 0.17], [2.89, 0.041, 0.036])
    }
    for (let k = 0; k < 4; k++)
      for (const d of sides) {
        const dx = (k - 1.5) * 0.65 + d * 0.115,
          dz = (k % 2) * 0.23 + d * 0.17
        const size = k === 3 ? 0.62 : 1
        b.bud(0x285866, [dx, 0.014, dz], [0.11 * size, 0.012, 0.181 * size], [0, d * -0.18, 0])
        b.bud(0x193b54, [dx, 0.015, dz + 0.181 * size], [0.077 * size, 0.012, 0.056 * size])
      }
  })
  drive(g, drain, (t) => (steps.position.y = (t - 1) * 0.54), 0.92)
  for (const d of sides) {
    const px = x + d * (battle ? 4.33 : 1.65)
    b.cylinder(iron, [px, 0.45, z], 0.23, 0.35, 2.63, 10)
    for (let i = 0; i < 3; i++)
      b.cylinder(i === 2 ? rimGold : brass, [px, 0.18 + i * 0.43, z], 0.27, 0.27, 0.072)
    b.ring(brass, [px, 1.84, z], 0.24, 0.062)
    const end: V = [px + 0.12 * d, 1.32, z + 1.84]
    post(b, end[0], end[2], 1.32, 0.087)
    cable(b, [px, 1.84, z], end, 0.038, 0.34)
    const pull = part(g, '警绳', [px, 1.68, z], (b) => {
      b.bar(scarlet, [0, 0, 0], [d * 0.28, -0.323, 0.31], 0.043)
      b.ring(rimGold, [d * 0.28, -0.46, 0.31], 0.14, 0.03)
    })
    drive(
      g,
      (s) => !!s.flags.capitalNear || battle,
      (t) => (pull.position.y = 1.68 - 0.31 * t)
    )
    if (battle) {
      b.bar(iron, [px, 1, z - 0.83], [px, 1, z + 0.42], 0.67)
      b.ring(brass, [px, 1, z + 0.49], 0.62, 0.11)
      b.cylinder(night, [px, 1, z + 0.48], 0.53, 0.53, 0.041, 14, flat)
      const valve = part(g, d < 0 ? '左闸' : '右管', [px, 1, z + 0.54], (b) => gear(b, 0, 0, 0, 0.53, 12))
      drive(g, drain, (t) => (valve.rotation.z = d * t * 4.3))
    }
  }
}

function slot(g: Garden, name: 'Ferry' | 'Relay', x: number, z: number) {
  const b = g.land,
    key = 'capital' + name
  b.box(iron, [x, 0.61, z], [1.32, 1.21, 0.72])
  b.cylinder(night, [x, 1.13, z + 0.16], 0.684, 0.684, 0.58, 24, flat)
  orbit(b, x, 1.13, z + 0.467, 0.67)
  b.ring(0x081329, [x, 1.13, z + 0.466], 0.321, 0.142)
  const wheel = part(g, name + '机芯', [x, 1.13, z + 0.61], (b) => {
    gear(b, 0, 0, 0, 0.47, 12)
    b.bud(jade, [0, 0, 0.11], [0.153, 0.153, 0.091])
  })
  const glow = g.glow([x, 1.13, z + 0.914], 2, 0.74, 0x39fdea)
  const wood = reveal(
    g,
    name + '木模',
    [x, 1.13, z + 0.573],
    (b) => {
      b.cylinder(oak, [0, 0, 0], 0.423, 0.423, 0.158, 12, flat)
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3
        b.box(paper, [Math.sin(a) * 0.31, Math.cos(a) * 0.31, 0.091], [0.076, 0.126, 0.029], [0, 0, -a])
      }
    },
    (s) => !!s.flags[key + 'Model']
  )
  g.sync.push((s) => {
    const live = s.journey?.core === (name === 'Relay' ? 'relay' : 'ferry')
    wheel.visible = live
    glow.visible = live || !!(s.flags[key + 'Model'] && s.flags[key + 'Test'])
  })
  g.ticks.push((t) => {
    wheel.rotation.z = t
    if (wood.visible && glow.visible) wood.rotation.z = t
  })
  foot(g, x, z, 0.67, 0.58)
}

export function stations(g: Garden) {
  const b = g.land
  slot(g, 'Ferry', -9.85, 12.77)
  slot(g, 'Relay', 2, -12)
  bench(g, -5, -12, 2.07, 1.07)
  b.ring(iron, [-5, 0.847, -12], 0.437, 0.069, flat)
  reveal(
    g,
    '检修桌唯一机芯',
    [-5, 0.974, -12],
    (b) => {
      gear(b, 0, 0, 0, 0.418, 12)
      b.bud(jade, [0, 0, 0.112], [0.16, 0.17, 0.13])
    },
    (s) => !s.journey?.core
  ).rotation.x = -Math.PI / 2
  for (const i of sides) {
    beacon(
      g,
      2 + i * 1.31,
      -12.43,
      (s) => s.journey?.core === 'relay' || !!(s.flags.capitalRelayModel && s.flags.capitalRelayTest),
      2.22
    )
    const z = -13 + i * 2
    beacon(
      g,
      -10,
      z,
      (s) => s.journey?.core === 'relay' && !!s.flags[i > 0 ? 'capitalLow' : 'capitalHigh'],
      i > 0 ? 1.62 : 2.52
    )
  }
  const cot = part(g, '山路担架', [-8.87, 0.45, -15], (b) => {
    for (const d of sides) b.box(oak, [d * 0.37, 0, 0], [0.063, 0.09, 2.21])
    b.box(paper, [0, 0, 0], [0.71, 0.07, 1.63])
    b.box(teal, [0, 0.091, -0.64], [0.65, 0.17, 0.31])
  })
  drive(
    g,
    (s) => !!s.flags.capitalDown && !(s.journey?.core === 'relay' && s.flags.capitalDepart),
    (t) => (cot.position.z = -15 + 4 * t),
    1.3
  )
  reveal(
    g,
    '回岗方牌',
    [-9.8, 1.39, -10.68],
    (b) => {
      b.box(teal, [0, 0, 0], [0.53, 0.53, 0.078])
      b.box(rimGold, [0, 0, 0.05], [0.28, 0.28, 0.024], [0, 0, 0.785])
    },
    (s) => !!s.flags.capitalSquare
  )
  cable(b, [-10, 2.39, -15], [-10, 1.5, -11], 0.041, 0.37)
  // 船腰、跳板和担架随船一起离岸，梁单独卸到岸架。
  pool(g, -16, 12.3, 9, 10, -0.44)
  const ferry = boat(g, -13.79, 13, 1.04, -1.57)
  ferry.name = '首班大船'
  boat(g, -12.79, 8.97, 0.55, -1.32)
  const rack = part(g, '桥梁', [-13.76, 0.73, 13], (b) => {
    for (const d of sides) b.box(0xbb7542, [d * 0.172, 0, 0], [0.312, 0.313, 3.67])
    for (const d of sides) b.box(iron, [0, 0, d * 1.36], [0.722, 0.353, 0.131])
  })
  drive(
    g,
    (s) => !!s.flags.capitalRack,
    (t) => {
      rack.position.x = -13.76 + 5.76 * t
      rack.position.y = 0.73 + Math.sin(t * Math.PI) * 1.4
    }
  )
  for (const d of sides) b.box(ink, [-8, 0.314, 13 + d * 1.33], [1.03, 0.62, 0.28])
  foot(g, -8, 13, 0.42, 1.65)
  const seat = reveal(
    g,
    '中舱担架',
    [0, 0.996, 0],
    (b) => {
      b.box(paper, [0, 0, 0], [1.8, 0.12, 0.8])
      b.box(scarlet, [0.69, 0.14, 0], [0.34, 0.14, 0.76])
    },
    (s) => !!s.flags.capitalMiddle
  )
  ferry.add(seat)
  const bridge = part(g, '跳板', [0.64, 0.84, -0.61], (b) => planks(b, 0, 0.94, 0.71, 1.88))
  bridge.rotation.order = 'YXZ'
  bridge.rotation.y = Math.PI
  ferry.add(bridge)
  drive(
    g,
    (s) => !!s.flags.capitalBoard,
    (t) => (bridge.rotation.x = (t - 1) * 1.37)
  )
  drive(
    g,
    (s) => s.journey?.core === 'ferry' && !!s.flags.capitalDepart,
    (t) => (ferry.position.x = -13.79 - 4.34 * t),
    1.41
  )
  const pilot = (s: GameState) => !!(s.flags.capitalFerryModel && s.flags.capitalFerryTest)
  drive(g, pilot, (t) => {
    ferry.position.z = 13 - 0.87 * t
    rack.position.z = 13 - 0.87 * t
  })
  bench(g, -2, -15, 2.16, 1.25)
  book(b, -2, -15)
  for (let i = 0; i < 3; i++)
    reveal(
      g,
      '补记' + i,
      [-2.45 + 0.45 * i, 0.995, -14.76],
      (b) => b.cylinder(scarlet, [0, 0, 0], 0.082, 0.082, 0.014),
      (s) => !!s.flags[['capitalWaiting', 'capitalPass', 'capitalHandover'][i]]
    )
  reveal(
    g,
    '交班花',
    [-1.16, 0.84, -15.23],
    (b) => flower(b, [0, 0, 0], 0.69),
    (s) => !!s.flags.capitalHandover
  )
  // 手摇旧鼓的曲柄不受分配机芯的影响。
  const handle = part(g, '手摇铜鼓', [10, 1.37, -10], (b) => {
    b.cylinder(bronze, [0, 0, 0], 1.19, 1.19, 1, 36, flat)
    orbit(b, 0, 0, 0.52, 1.19)
    gear(b, 0, 0, 0.62, 0.7)
    b.bar(iron, [0, 0, 0.87], [0.33, 0.21, 0.87], 0.083)
    b.bar(oak, [0.33, 0.21, 0.87], [0.33, 0.21, 1.24], 0.097)
  })
  for (const d of sides) post(b, 10 + d * 1.15, -10, 1.53)
  drive(
    g,
    (s) =>
      [
        s.flags.chorusTurn,
        s.flags.chorusLift,
        s.flags.chorusReplay,
        s.flags.chorusExtend,
        s.flags.chorusWax
      ].filter(Boolean).length,
    (t) => (handle.rotation.z = t * 1.92)
  )
  foot(g, 10, -10, 1.3, 0.83)
  bench(g, 10, -6, 1.73, 0.85)
  for (let i = 0; i < 3; i++)
    b.box(i === 1 ? brass : bronze, [9.54 + i * 0.46, 0.868, -6], [0.37, 0.069, 0.49])
  reveal(
    g,
    '读头',
    [10, 1.03, -6],
    (b) => b.box(jade, [0, 0, 0], [1.47, 0.084, 0.094]),
    (s) => !!s.flags.chorusReader,
    true
  )
  compassPosts(g)
}

function compassPosts(g: Garden) {
  for (const d of sides) {
    const x = 8 + d * 0.82
    beacon(g, x, -15.4, (s) => (s.journey?.relays.length || 0) > (d < 0 ? 0 : 1), 2.09)
    const mark = part(g, '接力信物', [x, 1.21, -15.15], (b) => {
      b.ring(rimGold, [0, 0, 0], 0.31, 0.044)
      b.box(teal, [0, 0, 0], [0.31, 0.31, 0.067], [0, 0, 0.78])
    })
    g.sync.push((s) => {
      const from = s.journey?.relays[d < 0 ? 0 : 1]
      mark.visible = !!from
      mark.rotation.z = from === 'grove' ? 0.79 : from === 'salt' ? 1.16 : 0
    })
  }
}
