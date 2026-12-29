import * as T from 'three'
import { homes, sites, roaming } from '../../../shared/lands/salt'
import { canRelay } from '../../../shared/journey'
import { windIndex } from '../../../shared/combat'
import { Clay, type V } from '../clay'
import { Garden, shot, type Landscape } from '../land'
import { bench, part, cable, brass, bronze, rimGold, iron, oak, ink, paper } from '../workshop'
import {
  arch,
  deck,
  drive,
  fire,
  flat,
  foot,
  lamp,
  pennant,
  post,
  reveal,
  sail,
  scarlet,
  sides,
  teal,
  wagon,
  wheel
} from './regions/craft'
import {
  canopy,
  cloth,
  crystal,
  cup,
  disappearing,
  flats,
  flask,
  sandstone,
  traces,
  drift,
  market
} from './regions/flats'

function pot(b: Clay, x: number, y: number, z: number, r: number) {
  b.ball(iron, [x, y + r * 0.594, z], [r, r * 0.681, r])
  b.cylinder(bronze, [x, y + r * 1.177, z], r * 0.574, r * 0.839, r * 0.122, 12)
  for (const d of sides) b.ring(brass, [x + r * d, y + r * 0.88, z], r * 0.214, r * 0.051, undefined, 12)
  b.bud(ink, [x, y + r * 1.399, z], [r * 0.112, r * 0.134, r * 0.138])
}

function account(b: Clay, key: string) {
  switch (key) {
    case 'saltPot':
      pot(b, -0.299, 0, 0, 0.382)
      pot(b, 0.36, 0, 0.119, 0.234)
      break
    case 'saltHoof':
      for (const d of sides) {
        b.bar(iron, [0.304 * d, 0.202, 0], [d * 0.245, d < 0 ? 0.414 : 0.787, 0], 0.081)
        b.bar(iron, [0.304 * d, 0.202, 0], [0, 0.085, 0], 0.081)
        b.ball(brass, [d * 0.294, 0.264, 0.068], [0.033, 0.031, 0.017])
      }
      break
    case 'saltPin':
      b.cylinder(brass, [0, 0.239, 0], 0.226, 0.303, 0.448, 10)
      b.bar(paper, [-0.041, 0, 0.145], [0.381, 0.89, 0.121], 0.042)
      b.ring(paper, [0.417, 0.949, 0.121], 0.077, 0.023)
      break
    case 'saltLight':
      lamp(b, [0, 0.385, 0], 1.673)
      break
    case 'saltFruit':
      for (let i = -1; i <= 1; i++) {
        b.ball(0xffb922, [i * 0.35, 0.242, 0.116 * (i % 2)], [0.185, 0.226, 0.194])
        b.bud(0x6c8829, [i * 0.35, 0.481, 0.111 * (i % 2)], [0.113, 0.158, 0.038], [0, 0, 0.646])
      }
      break
    case 'saltWheel':
      wheel(b, [0, 0.486, 0], 0.478)
      b.cylinder(iron, [0.566, 0.22, 0], 0.076, 0.147, 0.458)
      b.box(bronze, [0.566, 0.462, 0], [0.318, 0.073, 0.161])
  }
}

function camp(g: Garden) {
  const b = g.land
  const colors = [teal, 0xb74034, 0x45658d, 0xed9529, 0xca5635, 0x73529b]
  for (const [i, key] of homes.entries()) {
    const x = i < 3 ? -4 : 4,
      z = 11 - 3.5 * Math.min(i, 5 - i)
    const px = x + Math.sign(x) * (i % 3 === 1 ? 0.582 : 0.078),
      pz = z - 0.725 + 0.134 * (i % 2)
    disappearing(g, key, px, pz, (v) => {
      canopy(v, 0, 0, colors[i], -0.42 * Math.sign(x), 0.962)
      v.at([-0.331 * Math.sign(x), 0.041, 1.666], -0.168 * Math.sign(x), 0.927, () => account(v, key))
    })
    traces(b, px, pz, true)
    const shadow = part(
      g,
      key + '投影',
      [px + 0.258, 0.032, pz - 0.29],
      (v) => v.cylinder(0x53435f, [0, 0, 0], 1.424, 1.424, 0.013, 14),
      true
    )
    shadow.material.transparent = true
    shadow.material.opacity = 0.47
    shadow.material.depthWrite = false
    g.sync.push((s) => {
      shadow.visible = !roaming(s)
    })
    reveal(
      g,
      '发水牌' + i,
      [px - 0.87, 1.4, pz + 1.167],
      (v) => {
        v.box(oak, [0, 0, 0], [0.427, 0.408, 0.062], [0, 0, 0.785])
        v.at([0, -0.11, 0.063], 0, 0.319, () => account(v, key))
      },
      (s) => s.flags[key] && !roaming(s)
    )
  }
  arch(g, -8.54, 10.973, 3.883, 2.19)
  foot(g, -8.54, 10.973, 2.013, 0.222)
  const rope = part(g, '发水总绳', [-8.539, 1.704, 11.154], (v) => {
    cable(v, [-1.93, 0, 0], [1.939, 0, 0], 0.031, 0.634, 40)
    let i = 0
    for (const n of [2, 4, 2, 3, 2, 3, 2]) {
      for (let j = 0; j <= n; j++) {
        const t = i / 24,
          h = -t * (1 - t) * 2.536
        v.bud(
          j ? paper : brass,
          [-1.86 + t * 3.742, h, 0.039],
          j ? [0.051, 0.069, 0.055] : [0.105, 0.132, 0.092]
        )
        i++
      }
    }
    v.box(cloth, [1.444, -0.437, 0], [0.133, 0.496, 0.117])
    v.box(paper, [1.45, -0.597, 0.014], [0.135, 0.038, 0.113])
  })
  drive(
    g,
    (s) => !!s.flags.saltPulled,
    (t) => {
      rope.scale.y = 1 - 0.52 * t
    }
  )
  arch(g, 0, 4.52, 2.739, 2.206)
  foot(g, 0, 4.52, 1.386, 0.21)
  for (let j = 0; j < 7; j++) {
    const x = (j - 3) * 0.372
    b.ring(j === 6 ? rimGold : bronze, [x, 1.722, 4.571], 0.112, 0.029)
    reveal(
      g,
      '木勺' + j,
      [x, 1.537, 4.627],
      (v) => {
        v.bar(oak, [0, 0.157, 0], [0, -0.517, 0], 0.047)
        v.ball(0xc9833f, [0, -0.571, 0], [0.123, 0.179, 0.061])
      },
      (s) => !roaming(s) && (j < 6 ? s.flags[homes[j]] : s.flags.saltHang && !s.flags.saltGiven)
    )
  }
  reveal(
    g,
    '水壶',
    [1.08, 0, 4.617],
    (v) => {
      pot(v, 0, 0, 0, 0.454)
      v.bar(iron, [-0.341, 0.21, 0], [-0.554, 0.441, 0], 0.116, 0.063)
    },
    (s) => s.flags.saltHang && !roaming(s)
  )
  reveal(
    g,
    '小霁的杯子',
    [1.119, 1.26, 4.621],
    (v) => cup(v, [0, 0, 0], oak),
    (s) => s.flags.saltName && !roaming(s)
  )
  fire(g, 0, 8)
  disappearing(g, '石灶', 0, 8, (v) => {
    for (const d of sides) {
      post(v, d * 0.706, 0, 1.662, 0.067)
      v.rock(0x826566, [d * 0.692, 0.31, 0], [0.284, 0.44, 0.414])
    }
    v.bar(iron, [-0.74, 1.471, 0], [0.74, 1.471, 0], 0.048)
    v.ring(iron, [0, 1.205, 0], 0.291, 0.031)
    pot(v, 0, 0.619, 0, 0.469)
  })
  wagon(b, -5, 15.187, 0xa53433)
  foot(g, -5, 15.187, 1.422, 0.878)
  reveal(
    g,
    '两张车票',
    [-5, 1.22, 16.08],
    (v) => {
      for (const d of sides) {
        v.box(paper, [d * 0.33, 0, 0], [0.562, 0.279, 0.031], [0, 0, 0.123])
        v.cylinder(scarlet, [d * 0.363, 0, 0.027], 0.089, 0.084, 0.023, 10, flat)
      }
    },
    (s) => s.flags.saltSnow
  )
  reveal(
    g,
    '换水车',
    [6.997, 0, 15.734],
    (v) => {
      wagon(v, 0, 0, cloth)
      for (let i = 0; i < 7; i++) {
        v.box(colors[i] || cloth, [(i - 3) * 0.321, 1.264, 0.866], [0.251, 0.289, 0.055])
        cup(v, [(i - 3) * 0.321, 1.43, 0.805], oak, 0.552)
      }
    },
    roaming
  )
  for (const d of sides) post(b, d * 0.924, 15.576, 1.125)
  pennant(g, -0.923, 15.567, 2.047)
  bench(g, -10, 14.544, 1.503, 0.826, 0.591)
  reveal(
    g,
    '凳下的鞋',
    [-10, 0.096, 14.844],
    (v) => v.ball(ink, [0, 0, 0], [0.261, 0.112, 0.118]),
    (s) => !s.flags.saltShoe
  )
  for (let j = 0; j < 8; j++) {
    const z = 8 + (j - 4) * 0.53
    b.bud(0x87717a, [-11 + 0.127 * (j % 2), 0.015, z], [0.086, 0.011, 0.196])
    b.bud(0x9a7f73, [-10.53 + 0.121 * (j % 2), 0.021, z], [0.089, 0.015, 0.174])
  }
  bench(g, 8, 11, 1.738, 0.951)
  for (let i = -1; i < 2; i++) flask(b, [8 + i * 0.51, 1.164, 11.126])
  reveal(
    g,
    '折边补丁',
    [8, 1.221, 11.303],
    (v) => v.box(0xdcdcac, [0, 0, 0], [0.329, 0.173, 0.048]),
    (s) => s.flags.saltCross
  )
}

function paths(g: Garden) {
  const b = g.land
  for (let j = 0; j < 7; j++) {
    const z = -2.932 + j * 0.667,
      x = -11.092 + 0.296 * (j % 2)
    b.rock(0xac8271, [x, 0.011, z], [0.191, 0.028, 0.226])
    b.bud(paper, [x - 0.123, 0.033, z - 0.121], [0.106, 0.047, 0.089])
    b.bud(0x826656, [x + 0.527, 0.023, z + 1], [0.081, 0.023, 0.224])
  }
  b.rock(0x917374, [-11, 0.05, -3.274], [0.483, 0.092, 0.247])
  b.box(0xeee097, [-10.616, 0.094, -3.26], [0.287, 0.072, 0.294])
  reveal(
    g,
    '盐袋',
    [-8.29, 0.068, 5.491],
    (v) => v.box(0xe4b475, [0, 0, 0], [1.111, 0.079, 0.622]),
    (s) => s.flags.saltSack
  )
  reveal(
    g,
    '水碟',
    [-9, 0.187, 5.269],
    (v) => v.cylinder(teal, [0, 0, 0], 0.384, 0.251, 0.158),
    (s) => s.flags.saltDrink
  )
  arch(g, 0, 1.16, 1.491, 2.462)
  foot(g, 0, 1.16, 0.794, 0.212)
  for (const d of sides) {
    const y = d > 0 ? 1.827 : 1.196
    lamp(b, [d * 0.378, y, 1.248], 1.138)
    b.bar(iron, [d * 0.378, y, 1.248], [d * 0.378, 2.248, 1.244], 0.032)
  }
  crystal(b, [4, 0, 0], 1.037)
  foot(g, 4, 0, 0.491)
  for (const [x, z] of [
    [4, 0],
    [-2, 0],
    [0.04, -0.691]
  ]) {
    const lights = x === 4 ? [1] : [0, 1]
    for (const i of lights) {
      const halo = g.glow([x - 0.224 + i * 0.48, 0.437 + i * 0.579, z], 1.361, 0.767)
      g.sync.push((s) => {
        halo.visible = !!(s.flags.saltLow || s.flags.saltHigh)
      })
    }
  }
  post(b, 8, 5, 1.382)
  flask(b, [8, 0.854, 5.169])
  foot(g, 8, 5, 0.279)
  for (const d of sides) {
    post(b, 11 + d * 0.413, 1, 1.348)
    for (let i = 0; i < (d > 0 ? 2 : 1); i++)
      b.box(paper, [11 + d * 0.413 + 0.074 * i, 0.791, 1.121], [0.042, 0.321, 0.039], [0, 0, 0.235])
    post(b, 11 + d * 0.778, -3, 0.961)
  }
  b.bar(oak, [10.183, 0.776, -3], [11.822, 0.776, -3], 0.107)
  foot(g, 11, 1, 0.598, 0.124)
  foot(g, 11, -3, 0.878, 0.178)
  disappearing(g, '旧帐样本', -4, 0, (v) => canopy(v, 0, 0, scarlet, 0, 0.561))
  foot(g, -4, 0, 0.672)
  for (const [i, id] of sites.entries()) {
    const x = i * 7 - 7,
      z = i === 1 ? -2.5 : -3
    b.cylinder(0xd3c3af, [x, 0.008, z], 1.682, 1.642, 0.024, 12)
    reveal(
      g,
      id + '炉痕',
      [x, 0.026, z],
      (v) => {
        v.cylinder(0x504149, [0, 0.01, 0], 0.494, 0.499, 0.032, 13)
        if (i === 2) crystal(v, [0, 0, 0], 0.537)
        else v.rock(0x79594c, [-0.234, 0.124, -0.427], [0.342, 0.163, 0.177])
      },
      (s) => s.flags[id + 'Dust']
    )
    reveal(
      g,
      id + '桩孔',
      [x, 0, z],
      (v) => traces(v, 0, 0, i !== 0),
      (s) => s.flags[id + 'Print']
    )
    const shard = part(g, id + '盐壳', [x, 0, z], (v) =>
      v.rock(0xf1ded5, [0, 0.037, 0], [0.656, 0.099, 0.436])
    )
    drive(
      g,
      (s) => !!s.flags[id],
      (t) => {
        shard.position.x = x - t * 0.868
        shard.rotation.z = -0.643 * t
      }
    )
  }
  bench(g, -3.5, -4.5, 1.931, 1.097, 0.683)
  for (let i = 0; i < 3; i++) {
    const x = -4.112 + 0.606 * i
    b.box(paper, [x, 0.694, -4.5], [0.555, 0.025, 0.771])
    reveal(
      g,
      '拓印' + i,
      [x, 0.703, -4.5],
      (v) => v.at([0, 0, 0], 1.57, 0.195, () => traces(v, 0, 0, i !== 0)),
      (s) => s.flags[sites[i] + 'Print']
    )
  }
}

function rebuild(g: Garden) {
  const b = g.land
  reveal(
    g,
    '围帐线',
    [0, 0.031, -5.611],
    (v) => {
      for (const d of sides) {
        v.bar(ink, [d * 2.521, 0, -1.873], [d * 2.521, 0, 1.873], 0.038)
        v.bar(ink, [-2.521, 0, 1.873 * d], [2.521, 0, 1.873 * d], 0.039)
      }
    },
    (s) => s.flags.saltFrame && !roaming(s)
  )
  for (const d of sides) {
    for (const e of sides) b.cylinder(0x785447, [2.544 * d, 0.019, -5.611 + e * 1.873], 0.137, 0.137, 0.031)
    const x = d * 1.686
    reveal(
      g,
      '垫石' + d,
      [x, 0, -5.663],
      (v) => {
        v.rock(sandstone, [0, 0.077, 0], [0.461, 0.173, 0.399])
        v.cylinder(ink, [0, 0.193, 0], 0.157, 0.157, 0.056)
        for (let i = 0; i < (d > 0 ? 1 : 2); i++)
          v.box(ink, [-0.108 + i * 0.14, 0.103, 0.302], [0.053, 0.133, 0.042])
      },
      (s) => s.flags[d === 1 ? 'saltStone' : 'saltWall']
    )
    const pole = part(g, '脊杆' + d, [x, 0.128, -5.663], (v) => {
      post(v, 0, 0, 2.626, 0.112)
      v.cylinder(brass, [0, 1.313, 0], 0.131, 0.131, 0.123)
      for (const j of sides) v.beam(oak, [0, 2.188, 0], [j * 0.273, 2.827, 0], 0.089)
    })
    drive(
      g,
      (s) => !!s.flags.saltLevel && !roaming(s),
      (t) => {
        pole.visible = t > 0.017
        pole.scale.y = t
      }
    )
    const door = part(g, '门框' + d, [2.603, 0, -5.624 + d * 0.706], (v) => post(v, 0, 0, 2.083))
    drive(
      g,
      (s) => !!s.flags.saltEastDoor && !roaming(s),
      (t) => {
        door.visible = t > 0.014
        door.scale.y = t
      }
    )
    reveal(
      g,
      '铜脚' + d,
      [2.603, 0.211, -5.624 + d * 0.706],
      (v) => v.cylinder(brass, [0, 0, 0], 0.164, 0.189, 0.392, 9),
      (s) => !!s.flags.saltEastDoor && (d > 0 || s.flags.saltSocket) && !roaming(s)
    )
  }
  const beam = part(g, '横梁', [0, 2.81, -5.673], (v) => v.bar(oak, [-2.631, 0, 0], [2.619, 0, 0], 0.107))
  drive(
    g,
    (s) => !!s.flags.saltPoles && !roaming(s),
    (t) => {
      beam.visible = t > 0.02
      beam.position.y = 0.097 + 2.65 * t
    }
  )
  reveal(
    g,
    '梁上铜针',
    [1.119, 2.947, -5.647],
    (v) => v.bar(brass, [-0.46, 0, 0], [0.45, 0, 0], 0.053, 0.007),
    (s) => s.flags.saltPoles && !s.flags.saltNeedle
  )
  const roof = part(g, '第七顶帐篷', [0, 0, -5.673], (v) => {
    for (const d of sides) {
      for (let j = 0; j < 8; j++) {
        const x = -2.68 + 0.67 * j
        sail(
          v,
          [x, 1.223, d * 1.792],
          [x + 0.67, 1.223, d * 1.792],
          [x, 2.857, 0],
          [x + 0.67, 2.857, 0],
          j % 3 ? 0xf3d79a : cloth,
          0.031 * d
        )
        sail(
          v,
          [x, 0.067, d * 1.925],
          [x + 0.67, 0.067, d * 1.925],
          [x, 1.233, d * 1.792],
          [x + 0.67, 1.233, d * 1.792],
          j % 2 ? 0xd4a16b : 0xdcad74,
          0.046 * d
        )
      }
      v.tri(cloth, [2.673, 2.874, 0], [2.673, 1.246, d * 1.818], [2.673, 1.246, 0])
      for (const e of sides)
        cable(v, [e * 2.518, 1.39, 1.694 * d], [e * 2.789, 0.036, 2.173 * d], 0.044, 0.039)
    }
  })
  drive(
    g,
    (s) => !!s.flags.saltShade && !roaming(s),
    (t) => {
      roof.visible = t > 0.019
      roof.scale.y = t
    }
  )
  for (const d of sides) {
    const flap = part(g, '内帘' + d, [2.709, 2.136, -5.67 + d * 0.764], (v) =>
      v.at([0, 0, 0], 1.57, 1, () =>
        sail(v, [0, -2, 0], [d * 0.79, -1.99, 0], [0, 0, 0], [d * 0.791, 0, 0], cloth, 0.071)
      )
    )
    drive(
      g,
      (s) => (roaming(s) || !s.flags.saltShade ? 0 : s.flags.saltWind ? 0.281 : 1),
      (t) => {
        flap.visible = t > 0.038
        flap.scale.z = t
      }
    )
    reveal(
      g,
      '灯下凳' + d,
      [3.071, 0, -5.671 + d * 0.712],
      (v) => v.cylinder(oak, [0, d > 0 ? 0.32 : 0.19, 0], 0.284, 0.21, d > 0 ? 0.644 : 0.377, 9),
      (s) => s.flags.saltStools && !roaming(s)
    )
  }
  reveal(
    g,
    '矮凳的碗',
    [3.071, 0.469, -6.386],
    (v) => v.cylinder(paper, [0, 0, 0], 0.236, 0.141, 0.171),
    (s) => s.flags.saltBowl && !roaming(s)
  )
  foot(g, 4, -9, 0.348)
  post(b, 4, -9, 2.367)
  reveal(
    g,
    '灯罩',
    [4, 1.769, -8.706],
    (v) => lamp(v, [0, 0, 0], 1.412),
    (s) => s.flags.saltLightSet && !roaming(s)
  )
  const glow = g.glow([4, 1.738, -8.583], 3.824, 0.794)
  g.sync.push((s) => {
    glow.visible = !!s.flags.saltShade && !roaming(s)
  })
  const flag = pennant(g, -4, -8, 2.11)
  drive(
    g,
    (s) => [0, 0, -1.57, 1.57][s.puzzle.saltGust || 0],
    (t) => {
      flag.rotation.y = t
    }
  )
  foot(g, -4, -8, 0.189)
  for (let i = 0; i < 3; i++) {
    const x = i * 1.22 - 1.161,
      z = -11.684
    b.beam(0x93777d, [0, 0.035, -9.698], [x, 0.035, z], 0.107, 0.057)
    b.cylinder(i === 1 ? teal : i === 2 ? 0x573840 : sandstone, [x, 0.021, z], 0.286, 0.279, 0.037)
    const bead = part(g, '试沟盐珠' + i, [0, 0.143, -9.698], (v) =>
      v.ball(0xfffabc, [0, 0, 0], [0.119, 0.119, 0.119])
    )
    drive(
      g,
      (s) => !!s.flags['saltBall' + (i + 1)],
      (t) => {
        bead.visible = t > 0.008
        bead.position.set(t * x, 0.151, -9.698 - 1.986 * t)
      },
      1.072
    )
    if (i !== 2)
      reveal(
        g,
        '堵沟' + i,
        [x * 0.48, 0.115, -10.674],
        (v) => v.rock(0xb88d58, [0, 0, 0], [0.239, 0.132, 0.189]),
        (s) => s.flags['saltBlock' + (i + 1)]
      )
  }
}

function ridge(g: Garden) {
  const b = g.land
  for (let i = 0; i < 2; i++) {
    const z = i === 0 ? -10 : -14
    b.rock(0x975441, [11, 0.18, z], [1.274, 0.298, 1.213])
    for (let j = -1; j < 2; j++)
      canopy(b, 11 + 0.62 * j, z + 0.36 * (j % 2), i ? scarlet : teal, 0.12 * j, 0.231)
    reveal(
      g,
      '换水' + i,
      [11, 0.483, z + 0.857],
      (v) => flask(v, [0, 0, 0]),
      (s) => s.flags[i ? 'saltDune' : 'saltSpring']
    )
    foot(g, 11, z, 1, 0.91)
  }
  b.cylinder(0x7e6c6f, [3.617, 0.382, -15.236], 0.861, 0.963, 0.836, 12)
  b.cylinder(teal, [3.617, 0.807, -15.236], 0.742, 0.741, 0.035, 12)
  crystal(b, [2.784, 0, -15.964], 1.65)
  foot(g, 3.617, -15.236, 0.883, 0.771)
  reveal(
    g,
    '封井',
    [3.617, 0.903, -15.236],
    (v) => v.cylinder(oak, [0, 0, 0], 0.983, 0.904, 0.144, 12),
    roaming
  )
  reveal(
    g,
    '井灯',
    [4.527, 0, -15.283],
    (v) => {
      post(v, 0, 0, 1.61)
      lamp(v, [0, 1.954, 0], 1.413)
    },
    (s) => s.journey?.choices.salt === 'station'
  )
  const glow = g.glow([4.527, 1.92, -15.19], 3.264, 0.674)
  g.sync.push((s) => {
    glow.visible = s.journey?.choices.salt === 'station'
  })
  b.box(oak, [8, 0.339, -6.5], [1.874, 0.657, 0.863])
  b.box(ink, [8, 0.684, -6.5], [1.688, 0.031, 0.713])
  foot(g, 8, -6.5, 0.968, 0.481)
  reveal(
    g,
    '清水',
    [8, 0.715, -6.5],
    (v) => v.box(teal, [0, 0, 0], [1.69, 0.034, 0.717]),
    (s) => s.flags.saltWater
  )
  b.cylinder(bronze, [0, 0.382, -14], 0.49, 0.65, 0.748)
  b.cylinder(iron, [0, 0.812, -14], 0.768, 0.69, 0.139, 12)
  foot(g, 0, -14, 0.744)
  const needle = reveal(
    g,
    '定向铜针',
    [0, 0.981, -14],
    (v) => {
      v.bar(brass, [-0.564, 0, 0], [0.969, 0, 0], 0.087, 0.016)
      v.tri(scarlet, [0.612, 0.022, -0.178], [1, 0.022, 0], [0.612, 0.022, 0.178])
    },
    (s) => s.flags.saltNeedle
  )
  drive(
    g,
    (s) => (s.flags.saltScreen ? -0.785 : s.flags.saltVane ? 0 : 1.516),
    (t) => {
      needle.rotation.y = t
    }
  )
  post(b, 7.542, -15, 1.046)
  reveal(
    g,
    '暗钩',
    [7.542, 0.423, -14.829],
    (v) => v.ring(bronze, [0, 0, 0], 0.126, 0.043),
    (s) => !s.flags.relaySaltHook
  )
  const flag = pennant(g, 7.566, -11.616, 2.714, cloth)
  flag.rotation.y = -1.57
  foot(g, 7.55, -11, 0.891, 0.612)
  reveal(
    g,
    '接力双杆',
    [7.55, 0, -11],
    (v) => {
      for (const d of sides) post(v, d * 0.931, 0, 2.018)
    },
    (s) => canRelay(s, 'salt') && s.flags.relaySaltStart && (!roaming(s) || s.flags.relaySaltPoles)
  )
  for (let i = 0; i < 3; i++) {
    const y = 0.293 + i * 0.573
    reveal(
      g,
      '耳布' + i,
      [7.55, y, -11],
      (v) => {
        sail(
          v,
          [-0.93, 0, 0],
          [0.93, 0, 0],
          [-0.93, 0.572, 0],
          [0.93, 0.572, 0],
          i === 1 ? cloth : paper,
          0.131 + i * 0.037
        )
        if (i === 2) v.ring(ink, [0, 0.25, 0.414], 0.169, 0.021)
      },
      (s) => canRelay(s, 'salt') && s.puzzle.relaySaltCloth > i
    )
  }
  reveal(
    g,
    '递信绳',
    [0, 0, 0],
    (v) => cable(v, [7.55, 1.749, -10.63], [7.541, 0.473, -14.87], 0.041, 0.092),
    (s) => canRelay(s, 'salt') && s.flags.relaySaltThread
  )
  reveal(
    g,
    '小霁的耳朵',
    [7.55, 0.897, -11.032],
    (v) => {
      v.box(paper, [0, 0, 0], [0.762, 0.911, 0.043])
      v.ring(ink, [0, 0.081, 0.039], 0.206, 0.037)
      v.ring(bronze, [-0.038, -0.142, 0.052], 0.141, 0.027)
    },
    (s) => s.flags.relaySaltSent
  )
}

// 同图东门换位。独立的帐内模型只在门内可见，室内朝向和外面相同。
function interior(g: Garden) {
  const room = new Garden(),
    b = room.land
  // 满帐只从门内看得见，门外经过时留出盐坡。
  b.box(0x823e2f, [-8, 0.011, -13.74], [9.761, 0.031, 7.017])
  for (let i = -5; i <= 5; i++) {
    b.box(i % 2 ? cloth : paper, [-8, 0.035, -13.688 + i * 0.579], [8.713, 0.012, 0.069])
    for (const d of sides)
      b.box(sandstone, [-8 + d * 4.231, 0.039, -13.689 + i * 0.579], [0.396, 0.014, 0.395], [0, 0.785, 0])
  }
  for (let j = 0; j < 7; j++) {
    const x = -12.912 + 1.383 * j
    sail(
      b,
      [x, 0, -17.132],
      [x + 1.383, 0, -17.132],
      [x, 3.274, -16.489],
      [x + 1.383, 3.274, -16.489],
      j % 2 ? cloth : 0xe1b785,
      0.126
    )
    post(b, x, -16.566, 3.341)
    if (j % 2) {
      lamp(b, [x, 2.063, -16.296], 1.45)
      room.glow([x, 2.147, -16.143], 4.031, 0.68)
    }
  }
  for (const d of sides) {
    b.box(cloth, [-8 + d * 4.641, 0.653, -13.624], [0.266, 1.313, 6.291])
    post(b, -3.519, -13 + d, 2.724)
  }
  b.box(oak, [-3.55, 2.611, -13], [0.164, 0.154, 2.401])
  fire(room, -5.552, -11.763)
  bench(room, -9.741, -13.915, 2, 0.88, 0.682)
  bench(room, -11, -11.259, 1.727, 1.07, 0.547)
  b.cylinder(paper, [-10.282, 0.786, -13.994], 0.253, 0.16, 0.212)
  b.cylinder(0xc66336, [-10.282, 0.897, -13.994], 0.211, 0.208, 0.011)
  b.ring(teal, [-10.282, 0.889, -13.994], 0.249, 0.023, flat)
  b.box(cloth, [-9.759, 0.69, -13.968], [1.92, 0.009, 0.564])
  for (let j = 0; j < 10; j++)
    b.box(paper, [-10.56 + j * 0.18, 0.697, -13.744], [0.066, 0.011, 0.066], [0, 0.785, 0])
  cup(b, [-11.523, 0.551, -11.217], iron, 1.235)
  cup(b, [-11.027, 0.551, -11.213], paper)
  reveal(
    room,
    '行李中的杯子',
    [-10.492, 0.552, -11.211],
    (v) => cup(v, [0, 0, 0], oak),
    (s) => !s.flags.saltCup
  )
  for (const d of sides) {
    reveal(
      room,
      '两人份' + d,
      [-7.967 + d * 0.276, 0.089, -11.913],
      (v) => cup(v, [0, 0, 0], paper),
      (s) => s.flags.saltCups
    )
    reveal(
      room,
      '筷子' + d,
      [-8.042, 0.838, -14.553],
      (v) => v.bar(oak, [d * 0.051, -0.771, 0.339], [d * 0.074, -0.767, 0.779], 0.023),
      (s) => s.flags.saltChop
    )
  }
  const handle = reveal(
    room,
    '左手木杯',
    [-9.561, 0.686, -13.975],
    (v) => cup(v, [0, 0, 0], oak, 1.358),
    (s) => s.flags.saltCup
  )
  drive(
    room,
    (s) => !!s.flags.saltTurn,
    (t) => {
      handle.rotation.y = (1 - t) * Math.PI
      handle.position.x = -9.586 + 0.207 * t
    }
  )
  reveal(
    room,
    '漏雪的帽子',
    [-7.497, 0.132, -14.73],
    (v) => {
      v.ball(cloth, [0, 0, 0], [0.379, 0.202, 0.37])
      v.ring(bronze, [0, 0.099, 0], 0.381, 0.044, flat)
    },
    (s) => s.flags.saltHat
  )
  const embroidery = room.land
  for (const d of sides) {
    for (let i = 0; i < 10; i++) {
      const z = -16.381 + i * 0.609
      embroidery.box(paper, [-8 + 4.159 * d, 0.058, z], [0.193, 0.015, 0.183], [0, 0.785, 0])
    }
    embroidery.box(0xa54e38, [-8 + d * 4.122, 0.074, -13.73], [0.134, 0.021, 5.81])
  }
  embroidery.box(ink, [-6.739, 0.163, -15.986], [1.672, 0.317, 0.88])
  for (let i = 0; i < 4; i++)
    embroidery.box(i % 2 ? cloth : paper, [-6.742, 0.369 + i * 0.116, -15.978], [1.484, 0.121, 0.741])
  const warm = new T.PointLight(0xff9a52, 8.26, 8.2)
  warm.position.set(-7.4, 2.797, -13.114)
  room.scene.add(warm)
  room.finish()
  const inside = new T.Group()
  inside.add(...room.scene.children.slice())
  inside.name = '第七帐内'
  inside.visible = false
  g.scene.add(inside)
  g.sync.push((s, old, a) => {
    inside.visible = s.entry === 'saltLan'
    if (inside.visible) for (const set of room.sync) set(s, old?.entry === 'saltLan' ? old : undefined, a)
  })
  g.ticks.push((t, dt) => {
    if (inside.visible) for (const tick of room.ticks) tick(t, dt)
  })
  return room
}

function battle(g: Garden, wind: boolean) {
  const b = g.land
  for (const d of sides) {
    crystal(b, [d * 6.453, 0, -2], 1.71)
    canopy(b, d * 7, -5, cloth, d * 0.38, 1.482)
  }
  if (!wind) {
    canopy(b, -2, -6, teal, 0.083, 1.644)
    b.box(oak, [3, 0.356, -3.83], [3.8, 0.718, 0.884])
    b.box(teal, [3, 0.731, -3.83], [3.588, 0.051, 0.727])
    const flap = part(g, '驮队挡布', [1.417, 0.788, -3.241], (v) =>
      sail(v, [-1, -0.777, 0], [1.148, -0.681, 0], [-1, 0, 0], [1.147, 0, 0], cloth)
    )
    drive(
      g,
      (s) => !!s.battle?.field?.exposed,
      (t) => {
        flap.rotation.x = t * 1.164
      }
    )
    return
  }
  arch(g, 0, -4.754, 4.173, 3.477)
  for (const d of sides)
    sail(
      b,
      [d * 0.863, 0, -4.543],
      [d * 2.54, 0, -4.449],
      [0, 3.221, -4.693],
      [d * 2.034, 3.266, -4.694],
      cloth
    )
  const flag = pennant(g, -2.135, -4.758, 3.873)
  drive(
    g,
    (s) => [0, -1.571, 1.571][windIndex(s.battle?.round || 1)],
    (t) => {
      flag.rotation.y = t
    }
  )
  for (const [i, x] of [-3.87, 0, 3.87].entries()) {
    const stake = part(g, '外桩' + i, [x, 0, -3.213], (v) => {
      post(v, 0, 0, 1.713, 0.184)
      for (let j = 0; j <= i; j++) v.cylinder(rimGold, [0, 1.261 - j * 0.136, 0], 0.191, 0.191, 0.052)
      v.box(scarlet, [0, 1.735, 0], [0.454, 0.149, 0.467])
    })
    drive(
      g,
      (s) => s.battle?.field?.stakes?.[i] ?? 0,
      (t) => {
        stake.rotation.z = -0.817 * Math.max(0, 1 - t)
        stake.position.y = -0.538 * Math.max(0, t - 1)
      }
    )
    reveal(
      g,
      '锁钩' + i,
      [x, 0.454, -3.213],
      (v) => v.ring(brass, [0, 0, 0], 0.287, 0.069, flat),
      (s) => s.battle?.field?.stakes?.[i] === 2
    )
    reveal(
      g,
      '朔的护索' + i,
      [x, 0.13, -2.931],
      (v) => v.box(cloth, [0, 0, 0], [0.57, 0.227, 0.433]),
      (s) => s.puzzle.saltBrace === i + 1 && !s.battle?.field?.used
    )
  }
  lamp(b, [1.92, 1.898, -4.14], 1.893)
  const glow = g.glow([1.971, 1.934, -3.923], 3.661, 0.806)
  g.sync.push((s) => {
    glow.scale.setScalar(s.battle?.field?.misses ? 1.196 : 3.66)
  })
  reveal(
    g,
    '灯罩裂纹',
    [1.894, 1.989, -3.741],
    (v) => v.beam(ink, [0.064, 0.174, 0], [-0.086, -0.332, 0], 0.052),
    (s) => !!s.battle?.field?.misses
  )
  reveal(
    g,
    '老兽守灯',
    [2, 0.127, -3.541],
    (v) => v.rock(0xa48979, [0, 0, 0], [0.722, 0.312, 0.428]),
    (s) => s.flags.saltLamp && !s.battle?.field?.shadeUsed
  )
  reveal(
    g,
    '托梁叉',
    [0, 0, -4.384],
    (v) => {
      post(v, 0, 0, 2.948)
      for (const d of sides) v.beam(oak, [0, 2.683, 0], [d * 0.31, 3.241, 0], 0.127)
    },
    (s) => !!s.battle?.field?.forked
  )
}

export const salt: Landscape = (g, mode, initial) => {
  flats(g, mode === 'battle')
  drift(g, mode === 'battle')
  if (mode === 'battle') {
    battle(g, initial?.battle?.id === 'saltWind')
    return deck
  }
  camp(g)
  paths(g)
  rebuild(g)
  ridge(g)
  market(g, 8.188, 13.187, true)
  market(g, -8.242, 8.284, false)
  const room = interior(g)
  let indoors = false,
    roam = false,
    frame = false
  g.sync.push((s) => {
    indoors = s.entry === 'saltLan'
    roam = roaming(s)
    frame = !!s.flags.saltShade && !roam
  })
  return {
    spawn: { x: 0, z: 13.5 },
    entries: { saltLan: { x: -4.592, z: -13.067 }, saltDoor: { x: 4.742, z: -5.714 } },
    canWalk(x, z) {
      if (indoors) return x >= -12.186 && x <= -3.716 && z >= -16.283 && z <= -10.581 && room.free(x, z)
      if (Math.abs(x) > 12.381 || z > 16.528 || z < -16.329 || (x <= -3 && z < -9.876) || !g.free(x, z))
        return false
      if (!roam && Math.abs(x) < 2.02 && Math.abs(z + 5.664) < 0.338) return false
      if (frame && Math.abs(x) < 2.955 && Math.abs(z + 5.673) < 1.98) return false
      if (
        !roam &&
        Math.abs(Math.abs(x) - 4.278) < 1.43 &&
        [3.275, 6.775, 10.275].some((v) => Math.abs(z - v) < 1.273)
      )
        return false
      return !roam || Math.abs(x - 7.146) > 1.698 || Math.abs(z - 15.734) > 0.917
    },
    surface: ({ x, z }) =>
      indoors ? 'wood' : x > 9 ? 'sand' : Math.abs(x) < 3 && z < -9.717 && z > -11.653 ? 'water' : 'salt',
    cameraShot(s) {
      const id = s.panel?.point
      if (indoors) {
        if (id === 'saltJi' && s.flags.saltSat) {
          if (s.puzzle.saltView && !s.flags.saltTurn)
            return shot([-9.826, 1.931, -14.744], [-9.775, 0.876, -13.944], 48)
          return shot([-9.478, 2.295, -11.624], [-9.757, 0.885, -14.267], 38)
        }
        return shot([-7.49, 7.617, -6.948], [-7.691, 0.125, -13.74], 43)
      }
      if (id === 'saltRope') return shot([-8.526, 2.179, 14.793], [-8.538, 1.319, 11.062], 39)
      if (id === 'saltPoles' || id === 'saltDoor')
        return shot([7.639, 4.669, -1.49], [0.964, 0.856, -5.489], 41)
      if (id === 'saltDitch') return shot([0, 5.138, -7.882], [0, 0.059, -10.738], 36)
      if (id === 'saltMap') return shot([0, 10.547, 3.817], [0, 0, -3], 46)
    }
  }
}
