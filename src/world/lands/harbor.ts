import * as T from 'three'
import { tower, windows } from '../../../shared/lands/harbor'
import { canRelay } from '../../../shared/journey'
import { Clay, TAU, type V } from '../clay'
import { shot, type Garden, type Landscape } from '../land'
import {
  bench,
  part,
  gear,
  cable,
  envelope,
  brass,
  bronze,
  rimGold,
  iron,
  oak,
  ink,
  paper
} from '../workshop'
import {
  arch,
  deck,
  drive,
  fire,
  flat,
  foot,
  lamp,
  light,
  planks,
  post,
  reveal,
  sail,
  scarlet,
  sides,
  teal
} from './regions/craft'
import { sea, beam, ship, lens, hull, quay, fittings, lighthouse } from './regions/sea'

function pier(g: Garden, x: number, z: number, w: number, d: number) {
  const b = g.land
  const n = Math.ceil(w / 3.1)
  for (let i = 0; i < n; i++)
    planks(b, x + w * ((i + 0.5) / n - 0.5), z, w / n - 0.015, d, 0, g.pick([0x855248, 0x8e5b46, 0x9e6952]))
  for (const s of sides) {
    for (let j = 0; j < d; j += 2.5) {
      const u = x + s * (w * 0.5 - 0.12),
        v = z + j - d / 2
      b.bar(ink, [u, -1.11, v], [u, 0.23, v], 0.155)
      b.cylinder(brass, [u, 0.21, v], 0.165, 0.157, 0.069, 9)
      b.ring(0x799e8d, [u, -0.47, v], 0.235, 0.031, flat, 9)
    }
  }
}

function bowl(b: Clay, p: V, r = 0.37) {
  b.at(p, 0, r, () => {
    b.cylinder(paper, [0, 0.34, 0], 0.99, 0.53, 0.67, 18)
    b.cylinder(0x893724, [0, 0.688, 0], 0.865, 0.865, 0.023, 18)
    b.ring(teal, [0, 0.651, 0], 0.986, 0.059, flat)
    b.box(ink, [0.64, 0.68, 0.706], [0.227, 0.196, 0.23], [0, 0.57, 0.77])
  })
}

function emblem(b: Clay, n: number) {
  if (n === 0) b.box(0xffdb63, [0, 0, 0.083], [1.12, 0.14, 0.038])
  if (n === 1)
    for (const d of sides) b.cylinder(0xffdc67, [0.31 * d, 0, 0.083], 0.204, 0.204, 0.043, 14, flat)
  if (n === 2) {
    b.tri(0xffda60, [-0.55, 0.19, 0.083], [0, -0.33, 0.083], [0.55, 0.19, 0.083])
    b.tri(ink, [0.13, 0.21, 0.094], [0.33, 0.21, 0.094], [0.16, 0.031, 0.094])
  }
}

function kitchens(g: Garden) {
  const b = g.land
  windows.forEach((key, i) => {
    const x = (i - 1) * 5,
      c = [0x307883, 0x426a92, 0xbd4832][i]
    foot(g, x, 6, 1.69, 1.08)
    b.at([x, 0, 6], 0, 1, () => {
      b.box(0xd09461, [0, 1.11, 0], [3.24, 2.23, 1.97], undefined, 0.37)
      b.box(ink, [0, 1.35, 1.01], [2.6, 1.49, 0.19])
      for (const d of sides) {
        b.box(oak, [d * 1.54, 1.13, 1.01], [0.19, 2.27, 0.22])
        b.beam(ink, [d * 1.53, 1.67, 1.07], [d * 1.53, 2.31, 1.51], 0.135)
        b.box(brass, [d * 1.53, 0.22, 1.025], [0.237, 0.17, 0.245])
        b.box(0x6b382c, [d * 1.01, 1.41, 1.13], [0.082, 1.19, 0.096])
      }
      for (let j = 0; j < 7; j++) {
        const y = 2.36 + 0.108 * Math.min(j, 6 - j)
        b.box(
          j % 2 ? c : new T.Color(c).multiplyScalar(1.32),
          [0, y, (j - 3) * 0.42],
          [3.59, 0.15, 0.51],
          [j > 3 ? 0.22 : -0.22, 0, 0]
        )
      }
      b.cylinder(ink, [0.99, 2.77, -0.33], 0.216, 0.325, 0.99, 8)
      b.cylinder(bronze, [0.99, 3.262, -0.33], 0.31, 0.301, 0.145, 8)
      for (let j = -4; j <= 4; j++) {
        const p = j * 0.373
        b.box(j % 2 ? paper : c, [p, 2.18, 1.536], [0.364, 0.337, 0.103], [0.21, 0, 0.018 * j])
        b.bud(j % 2 ? paper : c, [p, 2.034, 1.52], [0.2, 0.098, 0.073])
      }
      b.box(oak, [0, 0.711, 1.198], [3.52, 0.19, 0.716])
      if (i === 0)
        for (let j = 0; j < 3; j++) {
          const u = j * 0.75 - 0.77
          b.ball(j % 2 ? 0x519c9f : 0x83a7b3, [u, 0.894, 1.33], [0.256, 0.108, 0.131])
          b.bud(0xd05d45, [u + 0.245, 0.907, 1.33], [0.083, 0.142, 0.09])
          b.bud(ink, [u - 0.147, 0.925, 1.422], [0.034, 0.037, 0.031])
        }
      if (i === 1) for (const s of sides) b.ring(brass, [s * 0.55, 0.944, 1.337], 0.233, 0.051)
      if (i === 2) for (const s of sides) bowl(b, [s * 0.5, 0.82, 1.37], 0.312)
    })
    const lit = part(
      g,
      key + '灯',
      [x, 1.419, 7.106],
      (v) => v.box(0xffb548, [0, 0, 0], [2.35, 1.055, 0.044]),
      true
    )
    const halo = g.glow([x, 1.29, 7.38], 3.67, 0.59)
    const blind = part(
      g,
      key + '罩',
      [x, 1.427, 7.23],
      (v) => {
        v.box(ink, [0, 0, 0], [1.65, 0.893, 0.088])
        emblem(v, i)
      },
      true
    )
    drive(
      g,
      (s) => !!(s.flags[key + 'Down'] || s.flags[key]),
      (v) => {
        blind.visible = v > 0.03
        blind.position.y = 1.427 + (1 - v) * 0.436
        blind.scale.y = v
      }
    )
    g.sync.push((s) => {
      const dark = canRelay(s, 'harbor') && s.puzzle.relayHarborDark > i
      lit.visible = halo.visible = !dark
      blind.material.color.setScalar(dark ? 0.031 : 1)
    })
    const hand = reveal(
      g,
      key + '招手',
      [x + 0.99, 1.16, 7.39],
      (v) => {
        v.box(c, [0, 0.13, 0], [0.134, 0.33, 0.122])
        v.ball(paper, [0, 0.357, 0], [0.102, 0.126, 0.076])
        for (let k = -2; k < 3; k++)
          v.bar(paper, [0, 0.4, 0], [k * 0.053, 0.56 - 0.02 * Math.abs(k), 0], 0.029)
      },
      (s) => s.flags.harborPaper
    )
    g.ticks.push((t) => {
      hand.rotation.z = 0.72 * Math.sin(t * 4 - i * 1.6)
    })
  })
  reveal(
    g,
    '菜单',
    [6.39, 1.411, 7.35],
    (v) => {
      v.box(paper, [0, 0, 0], [0.62, 0.79, 0.046])
      for (let j = 0; j < 3; j++) v.box(j ? oak : scarlet, [0, 0.25 - 0.134 * j, 0.027], [0.36, 0.04, 0.032])
    },
    (s) => s.flags.harborMenu
  )
  arch(g, -4, 14, 1.88, 2.25)
  foot(g, -4, 14, 0.994, 0.22)
  for (let j = 0; j < 3; j++) {
    const label = part(g, '船名牌' + j, [-4, 1.55 - j * 0.518, 14], (v) => {
      v.box(0x954737, [0, 0, 0], [1.53, 0.447, 0.113])
      v.box(rimGold, [0, 0, 0.065], [1.134, 0.047, 0.01])
      v.at([0, 0, -0.058], Math.PI, 0.52, () => emblem(v, (j + 2) % 3))
    })
    drive(
      g,
      (s) => s.flags.harborTags || false,
      (v) => {
        label.rotation.y = v * Math.PI
      }
    )
  }
  fire(g, 4, 14)
  bench(g, 8, 11, 1.62, 1)
  bowl(b, [8, 0.82, 11], 0.547)
  for (const d of sides) {
    b.bar(brass, [8 + d * 0.57, 0.82, 11.4], [8 + d * 0.58, 0.847, 10.67], 0.036)
    b.ball(brass, [8 + d * 0.582, 0.849, 10.66], [0.108, 0.051, 0.157])
  }
  bench(g, -11, 12, 1.76, 1)
  for (let j = 0; j < 3; j++) lamp(b, [-11.55 + j * 0.56, 1.09, 12], 1.14)
  foot(g, -7.5, 10, 0.72)
  b.cylinder(oak, [-7.5, 0.29, 10], 0.73, 0.59, 0.56)
  b.cylinder(teal, [-7.5, 0.61, 10], 0.674, 0.7, 0.088)
  reveal(
    g,
    '显纹窗纸',
    [-7.5, 0.662, 10],
    (v) => v.box(paper, [0, 0, 0], [0.61, 0.018, 0.624]),
    (s) => s.flags.harborBasin
  )
}

function routes(g: Garden) {
  const b = g.land
  arch(g, -8.34, 4.27, 2.96, 2.34)
  cable(b, [-9.82, 1.92, 4.39], [-6.87, 1.92, 4.39], 0.033, 0.227)
  for (let j = 0; j < 4; j++) {
    const x = -9.32 + j * 0.637
    const towel = part(g, '晒衣绳' + j, [x, 1.737, 4.42], (v) =>
      sail(v, [-0.25, -0.66, 0], [0.25, -0.66, 0], [-0.25, 0, 0], [0.25, 0, 0], j % 2 ? paper : teal, 0.066)
    )
    g.ticks.push((t) => {
      towel.rotation.x = Math.sin(3 * t + j) * 0.23
    })
  }
  foot(g, -8.34, 4.27, 1.55, 0.22)
  const cog = part(g, '缆盘', [-4.4, 0.72, 3], (v) => gear(v, 0, 0, 0, 0.76))
  drive(
    g,
    (s) => !!s.flags.harborSlack,
    (v) => {
      cog.rotation.z = v * 0.4
    }
  )
  foot(g, -4.4, 3, 0.73, 0.34)
  reveal(
    g,
    '空壳',
    [-3.65, 0.15, 3.77],
    (v) => {
      for (let j = -2; j < 3; j++)
        v.rock(0xe7d7b7, [j * 0.12, 0.043, 0], [0.125, 0.21 - 0.056 * Math.abs(j), 0.252])
    },
    (s) => s.flags.harborCrab
  )
  for (const d of sides) {
    post(b, 3.5 + d, 0.362 + 3, 1.35)
    foot(g, 3.5 + d, 3.362, 0.138)
  }
  reveal(
    g,
    '小蟹帆屋',
    [3.5, 1.21, 3.34],
    (v) => sail(v, [-1, -0.29, 0.643], [1, -0.29, 0.643], [-1, 0, -0.49], [1, 0, -0.49], paper),
    (s) => s.flags.harborPegs
  )
  for (let j = 0; j < 4; j++) {
    const x = 7.44 + (j % 2),
      z = 3.412 + Math.floor(j / 2) * 0.94
    b.box(0xa96140, [x, 0.44, z], [0.899, 0.86, 0.86], undefined, 0.19)
    for (const d of sides) b.box(iron, [x + d * 0.314, 0.44, z], [0.078, 0.9, 0.89])
  }
  foot(g, 7.94, 3.871, 0.966, 0.944)
  arch(g, 0, -0.21, 2, 3.77)
  foot(g, 0, -0.21, 1.04, 0.68)
  for (const d of sides) b.bar(iron, [d * 0.807, 0, -0.21], [d * 0.807, 3.39, -0.21], 0.034)
  const cage = part(g, '升降笼', [0, 0, -0.21], (v) => {
    planks(v, 0, 0, 1.49, 1.3)
    for (const d of sides)
      for (let j = -2; j <= 2; j++) v.bar(brass, [0.684 * d, 0, j * 0.27], [0.684 * d, 1.79, j * 0.27], 0.036)
    v.box(teal, [0, 1.82, 0], [1.52, 0.104, 1.35])
    for (let j = -1; j <= 1; j++) v.ring(rimGold, [j * 0.226, 1.8, 0.683], 0.071, 0.021)
  })
  drive(
    g,
    (s) => (s.flags.harborCage ? 1.36 : s.flags.harborBalance ? 0.52 : s.flags.harborBlock ? 0.134 : 0.21),
    (t) => {
      cage.position.y = t
    }
  )
  for (let j = 0; j < 3; j++) {
    const mass = 1 << j
    const weight = part(g, '配重' + mass, [-1.4 - j * 0.48, 0, -0.123], (v) => {
      v.cylinder(iron, [0, 0.185, 0], 0.122, 0.182, 0.29)
      v.ring(brass, [0, 0.343, 0], 0.106, 0.026)
      for (let k = 0; k < mass; k++)
        v.box(paper, [0, 0.083 + 0.052 * k, 0.159 - k * 0.009], [0.083, 0.025, 0.024])
    })
    drive(
      g,
      (s) => !!(s.puzzle.harborWeights & mass),
      (t) => {
        weight.position.y = t * (2 - j * 0.38)
      }
    )
    foot(g, weight.position.x, -0.12, 0.17)
    b.bar(iron, [weight.position.x, 0.01, -0.156], [weight.position.x, 2.54, -0.156], 0.012)
  }
  b.beam(iron, [-2.48, 2.54, -0.151], [-1, 2.54, -0.151], 0.107)
  gear(b, 0, 3.41, 0.07, 0.438)
  reveal(
    g,
    '引线',
    [0, 0, 0],
    (v) => cable(v, [-1.2, 1.75, 0.184], [0, 3.42, 0.163], 0.036),
    (s) => s.flags.harborArrow
  )
  reveal(
    g,
    '吊笼试灯',
    [0, 3.4, 0.26],
    (v) => lamp(v, [0, 0, 0], 0.837),
    (s) => s.flags.harborLamp,
    true
  )
  for (const d of sides) {
    const x = d * 8
    arch(g, x, -3.66, 1.49, 2.53)
    foot(g, x, -3.66, 0.791, 0.19)
    if (d === 1) {
      const hatch = part(g, '浮桥门', [7.252, 1.09, -3.56], (v) => {
        for (let j = 0; j < 6; j++) v.box(j % 2 ? oak : ink, [j * 0.24 + 0.12, 0, 0], [0.234, 2.11, 0.144])
        v.box(brass, [0.75, 0.14, 0.112], [1.46, 0.157, 0.11])
      })
      drive(
        g,
        (s) => !!s.flags.harborHatch,
        (t) => {
          hatch.rotation.y = t * 1.31
        }
      )
    } else {
      const ladder = part(g, '索梯', [x, 2.29, -3.41], (v) => {
        for (const side of sides) cable(v, [side * 0.45, 0, 0], [side * 0.45, -2.26, 0], 0.041)
        for (let j = 0; j < 7; j++) v.box(bronze, [0, -0.29 - j * 0.31, 0], [1.02, 0.075, 0.08])
      })
      drive(
        g,
        (s) => !!s.flags.harborWalk,
        (t) => {
          ladder.scale.y = 0.17 + t * 0.83
        }
      )
    }
  }
  for (let j = 0; j < 3; j++) {
    const z = 0.83 - j * 1.21
    const pontoon = part(g, '浮筒' + j, [8.39, 0, z], (v) => {
      planks(v, 0, 0, 2.51, 1.16)
      for (const d of sides) {
        if (j === 1) v.box(0xc5442f, [d * 1.06, -0.362, 0], [0.64, 0.63, 1.134])
        else v.cylinder(teal, [d * 1.06, -0.379, 0], 0.319, 0.322, 1.14, 10, flat)
      }
    })
    drive(
      g,
      (s) => s.flags.harborPontoon || s.puzzle.harborFloats > j,
      (t) => {
        pontoon.position.y = (t - 1) * 1.4
        pontoon.rotation.z = 0.31 * (1 - t)
      }
    )
    b.cylinder(iron, [11, 0.067, z], 0.257, 0.288, 0.134, j === 1 ? 4 : 16, [0, j === 1 ? 0.785 : 0, 0])
  }
  reveal(
    g,
    '浮桥横索',
    [0, 0, 0],
    (v) => cable(v, [7.22, 0.668, 1.42], [7.256, 0.656, -2.331], 0.051, 0.229),
    (s) => s.flags.harborPontoon
  )
  for (const d of sides) {
    post(b, 7.248, d > 0 ? 1.42 : -2.33, 0.76)
    post(b, -11 + d * 0.448, 1, 1.22)
    for (let j = 0; j < (d === 1 ? 2 : 1); j++)
      b.box(paper, [-11 + d * 0.448 + j * 0.077, 0.71, 1.124], [0.046, 0.31, 0.035], [0, 0, -0.23])
  }
  foot(g, -11, 1, 0.65, 0.22)
  reveal(g, '塔内梯', [2, 0, -0.66], (v) => planks(v, 0, 0, 1.696, 4.78), tower)
}

function towerDeck(g: Garden) {
  const b = g.land
  // 回廊与砖塔同心，答灯从灯室向外观测。
  for (const d of sides) {
    const x = 3.32 * d
    b.cylinder(0x748794, [x, 2.96, -18.972], 0.336, 0.76, 7.32, 12)
    for (let j = 0; j < 6; j++)
      b.cylinder(
        j % 2 ? 0xa44838 : iron,
        [x, 0.22 + j * 1.151, -18.972],
        0.741 - j * 0.066,
        0.8 - j * 0.066,
        0.23,
        12
      )
    b.beam(bronze, [x, 4.2, -18.93], [x * 0.41, 6.33, -18.93], 0.388)
    lamp(b, [x, 2.44, -18.398], 1.78)
    g.glow([x, 2.45, -18.326], 2.55, 0.55)
  }
  b.cylinder(iron, [0, 6.44, -18.972], 3.91, 3.58, 0.4, 16)
  b.cylinder(0xc65236, [0, 7.56, -18.972], 2.43, 3.37, 2.02, 16)
  for (let i = 0; i < 10; i++) {
    const a = (i * TAU) / 10
    b.bar(
      ink,
      [2.26 * Math.sin(a), 8.42, -18.972 + 2.26 * Math.cos(a)],
      [2.26 * Math.sin(a), 10.53, -18.972 + 2.26 * Math.cos(a)],
      0.111
    )
  }
  b.cylinder(brass, [0, 8.58, -18.972], 2.664, 2.54, 0.244, 16)
  b.cylinder(teal, [0, 11.144, -18.972], 0.68, 2.82, 1.56, 16)
  b.cylinder(brass, [0, 12.49, -18.972], 0.055, 0.49, 1.51)
  g.lit.cylinder(0xffbe59, [0, 9.47, -18.972], 1.76, 1.86, 1.69, 16)
  const watch = g.glow([0, 9.39, -17.089], 6.21, 0.8)
  g.sync.push((s) => {
    watch.visible = s.journey?.choices.harbor !== 'ship'
  })
  for (const d of sides) {
    const x = d * 5,
      key = d === -1 ? 'harborWest' : 'harborEast'
    arch(g, x, -12, 1.845, 2.39)
    foot(g, x, -12, 0.97, 0.34)
    b.box(iron, [x, 0.76, -12], [1.557, 1.22, 0.15])
    const mirror = part(g, key, [x, 1.35, -11.926], (v) => lens(v, 0.93))
    drive(
      g,
      (s) => !!s.flags[key],
      (t) => {
        mirror.rotation.y = 0.71 * d * t
      }
    )
    reveal(
      g,
      key + '盐霜',
      [x, 1.4, -11.49],
      (v) => {
        for (let j = -1; j < 2; j++)
          v.rock(0xb4d3d1, [j * 0.19, 0.03 * j, 0], [0.173, 0.39, 0.071], [0, 0, 0.21 * j])
      },
      (s) => !s.flags[key + 'Clean']
    )
    const glow = g.glow([x, 1.39, -11.6], 3.36, 0.92)
    const ray = beam(g, [x, 1.39, -12.22], 10, 0.696)
    g.sync.push((s) => {
      glow.visible = ray.visible =
        s.puzzle.harborWindow === (d < 0 ? 1 : 2) &&
        (!s.flags.harborTurn || s.flags.harborAgain) &&
        !s.flags.harborTow
    })
  }
  post(b, 0, -12, 3.73, 0.083)
  foot(g, 0, -12, 0.17)
  const flag = part(g, '掉头环旗', [0, 0, -12], (v) => {
    sail(v, [0, 0, 0], [1.48, 0.09, 0], [0, 1, 0], [1.49, 1.158, 0], scarlet, 0.11)
    v.ring(paper, [0.737, 0.524, 0.259], 0.287, 0.057)
  })
  drive(
    g,
    (s) => !!s.flags.harborTurn,
    (t) => {
      flag.position.y = 0.37 + 2.17 * t
    }
  )
  g.ticks.push((t) => {
    flag.rotation.y = 0.122 * Math.sin(2.74 * t)
  })
  foot(g, 0, -8.5, 0.818)
  b.cylinder(iron, [0, 0.486, -8.5], 0.417, 0.88, 0.956, 12)
  b.cylinder(bronze, [0, 1, -8.5], 0.89, 0.733, 0.16, 16)
  for (let i = 0; i < 8; i++)
    b.cylinder(
      ink,
      [0.645 * Math.sin(i * 0.785), 1.083, -8.5 + 0.645 * Math.cos(i * 0.785)],
      0.067,
      0.065,
      0.024,
      8
    )
  const remote = part(g, '远光镜', [0, 2.123, -8.5], (v) => lens(v, 1.37))
  const ray = beam(g, [0, 2.123, -8.5], 16, 2.38)
  let installed = false,
    afloat = false,
    angle = 0
  drive(
    g,
    (s) => s.journey?.choices.harbor === 'ship',
    (t) => {
      remote.position.set(t * 14.56, 2.123 + 0.24 * t, -8.5 + 0.892 * t)
      ray.position.copy(remote.position)
    },
    1.05
  )
  g.sync.push((s) => {
    installed = !!s.journey?.choices.harbor
    afloat = s.journey?.choices.harbor === 'ship'
    angle = s.flags.harborBearing ? Math.PI * 0.5 : 0
    ray.visible = installed
  })
  g.ticks.push((t) => {
    ray.rotation.y = afloat ? -1.96 + Math.sin(t * 0.935) * 0.52 : 0.624
    remote.rotation.y = installed ? ray.rotation.y + Math.PI : angle
  })
  const old = part(g, '岸脚旧镜', [-11, 1.31, -3.5], (v) => lens(v, 0.85))
  foot(g, -11, -3.5, 0.464)
  post(b, -11, -3.5, 0.756)
  const stray = beam(g, [-11, 1.31, -3.5], 6, 1)
  drive(
    g,
    (s) => !!s.flags.relayHarborTurn,
    (t) => {
      old.rotation.y = 0.87 + t * 1.57
      stray.rotation.y = old.rotation.y - Math.PI
    }
  )
  g.sync.push((s) => {
    stray.visible = !!s.flags.relayHarborStart
  })
  bench(g, 0, -5, 2.23, 1)
  for (let i = 0; i < 3; i++) {
    const x = i * 0.461 - 0.462
    b.cylinder(iron, [x, 0.888, -5], 0.17, 0.204, 0.154)
    b.cylinder(brass, [x, 1, -5], 0.086, 0.121, 0.161)
    b.beam(iron, [x, 0.052, -5.497], [[-4, 4, 4.5][i], 0.052, [-4.5, -5, -8][i]], 0.058)
  }
  for (const [i, id] of ['wave', 'well'].entries()) {
    const x = i ? -0.824 : 0.824
    const source = reveal(
      g,
      '备用灯' + id,
      [x, 1.18, -5],
      (v) => lamp(v, [0, 0, 0], 0.92),
      (s) => s.flags.harborDesk,
      true
    )
    g.sync.push((s, _, a) => {
      source.visible =
        !!s.flags.harborDesk && (s.flags.harborSlip ? id === 'wave' : !(a?.type === 'choose' && a.id === id))
    })
  }
  bench(g, -4, -4.5, 1.76, 0.96)
  b.cylinder(ink, [-4, 1.1, -4.5], 0.234, 0.234, 1.28, 12, [0, 0, 1.57])
  envelope(b, [-4, 0.864, -4.12], 0.84)
  arch(g, 4, -5, 1.83, 1.96)
  foot(g, 4, -5, 0.94, 0.24)
  for (let j = 0; j < 4; j++)
    b.ball(j % 2 ? 0xb16139 : brass, [3.41 + 0.378 * j, 1.331, -5], [0.116, 0.338, 0.09], [0.024, 0, -0.2])
  const shaft = part(g, '石阶热轴', [4.5, 0.624, -8], (v) => gear(v, 0, 0, 0, 0.69))
  foot(g, 4.5, -8, 0.728, 0.312)
  let moving = true
  g.sync.push((s) => {
    moving = !s.flags.harborSlip
  })
  g.ticks.push((_, dt) => {
    if (moving) shaft.rotation.z += dt * 0.698
  })
  bench(g, -4.5, -8, 2.196, 1.34)
  const boat = part(g, '木船沙盘', [-4.5, 0.94, -8], (v) => v.at([0, 0, 0], 0, 0.375, () => hull(v)))
  drive(
    g,
    (s) => !!s.flags.harborModel,
    (t) => {
      boat.rotation.y = Math.PI * t
    }
  )
  bench(g, 0, -15.59, 2.31, 0.94)
  for (const d of sides) gear(b, d * 0.655, 1.16, -15.529, 0.418)
}

function outside(g: Garden) {
  const b = g.land
  arch(g, -11, -7.5, 2.091, 2.227)
  foot(g, -11, -7.5, 1.08, 0.37)
  for (const d of sides) {
    const shutter = part(g, '雾窗' + d, [-11 + d, 1, -7.5], (v) => {
      v.box(teal, [-0.481 * d, 0, 0], [0.952, 1.856, 0.148])
      for (let j = -2; j < 3; j++) v.box(bronze, [-0.481 * d, 0.347 * j, 0.095], [0.927, 0.066, 0.027])
    })
    drive(
      g,
      (s) => !!s.flags[d < 0 ? 'harborLeft' : 'harborRight'],
      (t) => {
        shutter.rotation.y = -d * t * 1.53
      }
    )
  }
  for (let j = 1; j <= 4; j++) {
    const x = -12 + j * 0.4
    b.cylinder(iron, [x, 0.243, -7.04], 0.166, 0.14, 0.41)
    reveal(
      g,
      '弹簧暗格' + j,
      [x, 0.49, -7.042],
      (v) => v.cylinder(0xffdd76, [0, 0, 0], 0.128, 0.121, 0.118),
      (s) => s.puzzle.harborGap !== j,
      true
    )
  }
  for (const [x, z, n, h] of [
    [-11, -12, 4, 0],
    [-8, -15, 3, 2],
    [11, -14.5, 4, 1],
    [11, 7.5, 2, 0]
  ]) {
    post(b, x, z, 2, 0.111)
    foot(g, x, z, 0.224)
    for (let j = 0; j < n; j++) b.box(paper, [x, 0.263 + 0.301 * j, z + 0.096], [0.229, 0.076, 0.074])
    if (h) {
      arch(g, x, z - 0.66, 2.133, h * 0.66 + 1.46)
      for (let j = 0; j < h; j++) b.ring(brass, [x + 0.39 * j, h * 0.66 + 0.989, z - 0.648], 0.123, 0.033)
    }
  }
  for (let i = 0; i < 3; i++)
    g.land.rock(0x415967, [-8.87 - i * 0.59, -0.36, -16.824], [0.967, 0.84 + 0.472 * i, 0.993])
  for (let i = 0; i < 22; i++) {
    const d = i % 2 ? 1 : -1
    if (d === 1 && i < 10) continue
    const x = d * (13.68 + g.rand()),
      z = g.rand() * 34 - 17
    b.rock(
      0x526376,
      [x, -0.573, z],
      [0.623 + g.rand(), 0.549 + g.rand() * 0.74, 0.967],
      [0.043, g.rand(), 0.241]
    )
  }
  // 归家的小船在留岸时排队，出海时并行结伴。
  for (let j = 0; j < 4; j++) {
    const skiff = part(g, '渔船' + j, [-16, 0, 0], (v) =>
      v.at([0, 0, 0], 1.57, 0.536, () => {
        hull(v)
        lamp(v, [1, 1.49, 0], 1.36)
      })
    )
    g.sync.push((s) => {
      skiff.visible = !!s.journey?.choices.harbor
      const pair = s.journey?.choices.harbor === 'ship'
      skiff.position.z = -11 + (pair ? Math.floor(j / 2) * 5 : 4 * j)
      skiff.position.x = pair && j % 2 ? -18 : -15.69
    })
    g.ticks.push((t) => {
      skiff.position.y = -0.56 + Math.sin(j + t * 1.8) * 0.074
    })
  }
  b.at([0, -0.57, 18.4], 0, 1, () => {
    hull(b)
    fittings(b)
    lamp(b, [1, 1.36, 0])
  })
  for (const d of sides) post(b, d * 0.96, 15.81, 1.062)
}

function battle(g: Garden, tow: boolean) {
  const b = g.land
  quay(g, true)
  pier(g, 0, 0.47, 13.63, 7.063)
  for (const d of sides) {
    post(b, d * 5.82, -2.63, 2.262, 0.203)
    lamp(b, [d * 5.82, 2.579, -2.63], 1.41)
    g.glow([d * 5.82, 2.48, -2.63], 2.14)
    cable(b, [d * 5.84, 1.48, -2.58], [d * 6.53, 1.38, 2.69], 0.048, 0.437)
  }
  if (!tow) {
    pier(g, 0, -5.47, 17.66, 4.734)
    arch(g, 0, -4.24, 8, 4.11)
    cable(b, [-4, 3.42, -4.13], [4, 3.42, -4.13], 0.052, 0.359)
    const canvas = part(g, '破帆', [1, 3.26, -4.11], (v) =>
      sail(v, [-1.66, -2.63, 0], [1.67, -1.77, 0], [-1.44, 0, 0], [1.59, 0, 0], paper, 0.27)
    )
    drive(
      g,
      (s) => (s.battle?.field?.exposed && !s.battle.field.interrupted) || false,
      (t) => {
        canvas.scale.y = 1 - 0.66 * t
      }
    )
    for (let j = 0; j < 5; j++) b.cylinder(0x996944, [-5 + j * 0.66, 0.491, -3.73], 0.426, 0.426, 1.01, 10)
    gear(b, -2.94, 1.026, -3.12, 1.074)
    return
  }
  ship(g, false, true)
  const ray = beam(g, [-4.4, 1.112, -3], 7, 1.52)
  ray.rotation.y = -1.11
  g.sync.push((s) => {
    ray.visible = !!s.battle?.field?.seen
  })
  reveal(
    g,
    '举灯',
    [-4.4, 1.12, -3],
    (v) => lamp(v, [0, 0, 0], 1.72),
    (s) => !!(s.battle?.field?.lamp || s.battle?.field?.seen),
    true
  )
  for (const d of sides) {
    const ring = reveal(
      g,
      '缆环' + d,
      [d * 2, 0.817, -4.873],
      (v) => v.ring(rimGold, [0, 0, 0], 0.31, 0.056),
      (s) => !!s.battle?.field?.seen
    )
    const tied = reveal(
      g,
      '套缆' + d,
      [0, 0, 0],
      (v) => cable(v, [d * 5.82, 1.34, -2.63], [d * 2, 0.817, -4.871], 0.054, 0.306),
      (s) => !!s.battle?.field?.[d > 0 ? 'bow' : 'stern']
    )
    g.ticks.push((t) => {
      ring.rotation.y = tied.visible ? 0 : Math.sin(t * 2) * 0.41
    })
  }
  const rope = part(g, '逆缆', [0, 0.829, -3.37], (v) =>
    cable(v, [-5.82, 0, 0], [5.82, 0, 0], 0.068, 1.31, 33)
  )
  drive(
    g,
    (s) => !!s.battle?.field?.loose,
    (t) => {
      rope.scale.y = 0.148 + t * 0.852
    }
  )
}

export const harbor: Landscape = (g, mode, initial) => {
  light(g, 0x94dcf2, 0xffd19a, 0x88dedb, 0x68a3af, 0.0233, 0.862)
  sea(g)
  if (mode === 'battle') {
    battle(g, initial?.battle?.id === 'harborTow')
    return deck
  }
  quay(g)
  lighthouse(g)
  pier(g, 0, 9.1, 25.53, 15.39)
  pier(g, 0, 0.64, 14.57, 1.57)
  pier(g, -9.96, -7.49, 5.614, 17.83)
  pier(g, 10.98, -7.49, 3.488, 17.83)
  pier(g, 8.2, -9.28, 2.107, 14.26)
  const b = g.land
  b.box(iron, [0, -0.743, -10.083], [12.47, 1.05, 14.02])
  for (let j = 0; j < 17; j++)
    for (let i = 0; i < 12; i++) {
      b.box(
        g.pick([0x70636a, 0x706773, 0x7d737c, 0x827278]),
        [(i - 5.5) * 1.034, -0.114, -16.627 + j * 0.816],
        [1.017, 0.228, 0.801],
        undefined,
        0.31
      )
    }
  b.ring(brass, [0, 0.003, -8.5], 1.661, 0.043, flat, 36)
  kitchens(g)
  routes(g)
  outside(g)
  towerDeck(g)
  ship(g, true)
  ship(g, false)
  let open = false,
    joined = false
  g.sync.push((s) => {
    open = tower(s)
    joined = !!s.flags.harborPontoon
  })
  return {
    spawn: { x: 0, z: 13.5 },
    entries: { harborDesk: { x: 1.93, z: -4.62 } },
    canWalk(x, z) {
      if (x < -12.39 || x > 12.37 || z > 16.22 || z < -16.02 || !g.free(x, z)) return false
      if (z >= 1.65 || x < -7.46 || x > 9.57) return true
      if (x > 7.46) return joined || z < -2.46
      if (Math.abs(x) < 6.83 && z >= 0.16) return true
      return open && ((Math.abs(x) < 5.94 && z < -3.37) || (Math.abs(x - 2) < 0.65 && z < 1.65))
    },
    surface: ({ x, z }) => (Math.abs(x) < 6 && z < -3 ? 'stone' : 'wood'),
    cameraShot(s) {
      const id = s.panel?.point
      if (id === 'harborFlag' || (id === 'harborAside' && s.flags.harborModel && !s.flags.harborTail))
        return shot([0, 3.34, -22.07], [0, 0.726, -29.61], 64)
      if (id === 'harborCage') return shot([2.41, 3.11, 5.66], [-0.51, 1.45, 0], 38)
      if (id === 'harborPontoon') return shot([10.59, 5.36, 4.04], [8.77, -0.37, -0.88], 41)
      if (id === 'harborLens' && s.journey?.choices.harbor === 'ship')
        return shot([9.59, 4.48, -2.26], [14.52, 1.06, -8.93], 42)
      if (id === 'harborDesk') return shot([1.68, 3.41, -1.62], [0, 0.93, -5], 37)
    }
  }
}
