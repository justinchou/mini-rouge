import { points, addresses, bins } from '../../../shared/lands/postroad'
import { type Clay, TAU } from '../clay'
import { type Garden, type Landscape, ground, pine, path, river, patch } from '../land'
import { brass, bronze, rimGold, ink, oak, paper, iron, bench, part, cable, envelope } from '../workshop'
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
  light,
  planks,
  reveal,
  wheel
} from './regions/craft'
import { close, views, gesture, gatepost, weather, plate } from './replay/fixtures'

const cinnabar = 0xb83822,
  moss = 0x607147,
  stone = 0x948890

// 水从东边折进旧桥底。新旧两道水痕在门楼处分开。
function canal(g: Garden) {
  const b = g.land
  light(g, 0xb7d7e5, 0xffc276, 0xff9460, 0x9eb3ad, 0.027, 0.94)
  weather(g, 'rain')
  b.box(0x595739, [0, -0.751, 0], [73, 0.28, 61])
  const trails = [
    path(1.84, [1.5, 8], [7, 10], [9, 9], [8, 4], [8, 0]),
    path(1.49, [-3.5, 8], [-8, 8], [-8, 1], [-5, -3], [-1, -4], [3, -4]),
    path(1.25, [-4, 8], [-4, 2], [-2, -1], [-2, -7])
  ]
  ground(g, trails, 'dusk', [1.5, 17, 0, 16])
  ground(g, trails, 'dusk', [-17, -3.5, -7.56, 16])
  ground(g, trails, 'dusk', [-3.5, -0.43, -7.56, 5])
  ground(g, trails, 'dusk', [-0.43, 17, -7.56, -1.72])
  river(g, -1, 10.5, 5, 11)
  river(g, 0.535, 1.64, 1.93, 6.72)
  river(g, 9.25, -0.86, 15.5, 1.72)
  for (let i = 0; i < 34; i++) {
    for (const d of sides) {
      const x = d * (12.71 + g.rand() * 2.19),
        z = i - 17
      b.rock(stone, [x, 0.33, z], [1.32, 1.48, 1.47])
      b.rock(moss, [d * 17.81, 0.108, z], [3.59, 1.19, 2.09])
      if (i % 3 === 0) pine(g, x, z, 3.4 + g.rand() * 4, 1, g.pick([0xb8552c, 0xa55038, 0x4e754a]))
      if (i % 2) patch(g, d * 11.97, z, 0.96)
    }
    if (i < 23) {
      const x = i - 11
      b.rock(stone, [x, 1.21, -17], [1.76, 2.15, 1.98])
      pine(g, x, -18, 4 + g.rand() * 4, 1.68, moss)
    }
    if (i < 15) {
      const z = 1 + i * 0.9
      for (const x of [1.5, z < 5 ? -0.43 : -3.5]) {
        if (z > 6.91 && z < 9.09) continue
        b.rock(0x706675, [x, -0.23, z], [0.24, 0.39, 0.79])
        b.bud(moss, [x, 0.05, z], [0.25, 0.11, 0.55])
      }
    }
  }
  for (let i = 0; i < 87; i++) {
    const x = g.rand() * 20 - 10,
      z = g.rand() * 17 - 5
    if (x > -3.6 && x < 1.6) continue
    const a = g.rand() * TAU
    b.bud(g.pick([0xe89c28, 0xffbf37, cinnabar]), [x, 0.017, z], [0.159, 0.018, 0.073], [0, a, 0])
  }
  for (const d of sides) {
    b.bar(iron, [-3 + d * 0.82, 0.027, 3], [-2 + d * 0.82, 0.027, -2], 0.039)
    for (let j = 0; j < 16; j++)
      b.bud(0x859190, [-3 + d * 0.84 + 0.062 * j, 0.031, 3 - j * 0.311], [0.139, 0.024, 0.114])
  }
}

function stamp(b: Clay, x: number, y: number, z: number, r: number, half = 0, missing = true, c = ink) {
  b.at([x, y, z], 0, r, () => {
    for (let i = 0; i < 13; i++) {
      if ((i === 6 && missing) || (half < 0 && i < 7) || (half > 0 && i > 5)) continue
      const a = ((i - 6) * Math.PI) / 13
      b.box(c, [Math.sin(a) * 0.81, 0.77 * Math.cos(a), 0], [0.158, 0.271, 0.06], [0, 0, -a])
    }
    for (const d of sides) {
      if (half && half === d) continue
      b.box(c, [0.81 * d, -0.31, 0], [0.237, 0.68, 0.086])
      b.box(c, [0.45 * d, -0.59, 0], [0.858, 0.159, 0.078])
    }
  })
}
function mailbox(g: Garden) {
  const b = g.land
  foot(g, 6, 10, 1, 0.73)
  b.box(ink, [6, 0.115, 10], [1.95, 0.219, 1.47])
  b.box(cinnabar, [6, 1.16, 9.38], [1.67, 2.044, 0.146])
  for (const d of sides) {
    b.box(cinnabar, [6 + 0.789 * d, 1.17, 10], [0.169, 2.061, 1.37], undefined, 0.31)
    b.box(brass, [6 + 0.781 * d, 1.29, 10.679], [0.172, 1.61, 0.073])
    b.box(ink, [6 + 0.498 * d, 2.39, 10], [1.26, 0.21, 1.78], [0, 0, -d * 0.493])
    b.box(bronze, [6 + 0.498 * d, 2.47, 10], [1.29, 0.072, 1.84], [0, 0, -d * 0.493])
  }
  plate(b, 6, 2.046, 10.64, 1.56, 0.314, cinnabar)
  stamp(b, 6, 2.035, 10.741, 0.147, 0, false, paper)
  for (const y of [0.33, 0.74]) b.cylinder(brass, [5.23, y, 10.74], 0.074, 0.074, 0.251, 8)
  const door = part(g, '信箱门', [5.23, 0.55, 10.71], (c) => {
    plate(c, 0.767, 0, 0, 1.453, 0.687, cinnabar)
    c.box(ink, [0.767, -0.216, 0.113], [0.962, 0.112, 0.049])
    c.box(brass, [0.767, -0.142, 0.126], [1.04, 0.04, 0.067])
    for (const i of sides) c.box(iron, [0.76 + i * 0.465, 0.06, 0.153], [0.128, 0.23, 0.095])
  })
  const bolt = part(g, '横栓', [6, 0.61, 10.95], (c) => {
    c.box(iron, [0, 0, 0], [1.859, 0.13, 0.099])
    c.ring(brass, [0.81, 0, 0.116], 0.119, 0.041)
  })
  const pad = part(g, '扁邮袋', [6, 0.23, 11.34], (c) => {
    c.rock(0xbc813d, [0, 0, 0], [0.404, 0.089, 0.323])
    c.box(ink, [0, 0.062, 0], [0.057, 0.072, 0.472])
  })
  const shelf = part(g, '搁板', [5.32, 0.409, 10.496], (c) => {
    c.box(oak, [0.667, 0, 0], [1.323, 0.098, 0.342])
    c.box(brass, [0.66, 0, 0.174], [1.321, 0.045, 0.027])
  })
  const bundle = part(g, '退件袋', [6.46, 0.886, 10.593], (c) => {
    c.rock(0xbd7951, [0, 0, 0], [0.194, 0.184, 0.19])
    c.ring(ink, [0, 0.113, 0], 0.145, 0.023, flat, 10)
    for (const d of sides) c.box(paper, [0, 0.206, 0.023 * d], [0.222, 0.144, 0.035], [0, 0, 0.31 * d])
  })
  drive(
    g,
    (s) => !!s.flags.postroadFoot,
    (t) => {
      bundle.position.y = 0.886 - 0.275 * t
      bundle.position.x = 6.46 + 0.103 * t
    }
  )
  drive(
    g,
    (s) => !!s.flags.postroadBag,
    (t) => {
      pad.position.z = 11.32 - 0.794 * t
      shelf.rotation.z = 0.314 * (1 - t)
    }
  )
  drive(
    g,
    (s) => !!s.flags.postroadBox,
    (t) => {
      bolt.position.x = 6 + 1.87 * Math.min(1, t * 4)
      bolt.position.y = 0.61 - 0.46 * Math.max(0, (t - 0.32) / 0.68)
      door.rotation.y = -1.97 * Math.max(0, (t - 0.25) / 0.75)
    },
    0.59
  )
  gesture(g, 'postroadBox', ['left', 'knock'], 0.23, (t) => {
    bolt.position.x = 6 - 0.077 * Math.sin((t / 0.23) * Math.PI)
  })
  for (let i = 0; i < 5; i++)
    envelope(b, [5.11 + g.rand() * 1.76, 0.035 + i * 0.029, 11.27 + g.rand() * 0.49], 0.88)
  foot(g, 9, 7, 0.35)
  bench(g, 8.19, 7.39, 0.87, 0.67, 0.71)
  const letter = part(g, '退信', [8.19, 0.771, 7.39], (c) => {
    envelope(c, [0, 0, 0])
    c.box(paper, [0, -0.023, 0], [0.664, 0.029, 0.44])
  })
  const mark = reveal(
    g,
    '缺齿邮戳',
    [8.19, 0.823, 7.39],
    (c) => stamp(c, 0, 0, 0, 0.201),
    (s) => !!s.flags.postroadLight && !s.flags.postroadLetter
  )
  mark.rotation.x = -Math.PI / 2
  drive(
    g,
    (s) => !!s.flags.postroadLight,
    (t) => {
      letter.rotation.x = Math.PI * t
      letter.position.y = 0.772 + 0.281 * Math.sin(t * Math.PI)
    }
  )
  g.sync.push((s) => {
    letter.visible = !s.flags.postroadLetter
  })
}
function milestone(g: Garden) {
  const b = g.land
  foot(g, 9, 1, 0.87, 0.69)
  b.box(stone, [9, 0.135, 1], [1.66, 0.28, 1.24])
  b.box(ink, [9, 0.282, 1], [0.123, 0.018, 1.26])
  function sign(c: Clay) {
    c.box(oak, [0, 0, 0], [0.821, 0.121, 1.39])
    for (const i of sides) {
      c.box(ink, [0.273, 0.066, 0.316 * i], [i > 0 ? 0.114 : 0.051, 0.018, 0.714])
      c.box(brass, [-0.29, 0.066, 0.316 * i], [0.048, 0.02, 0.708])
      c.box(brass, [0.29, -0.066, 0.316 * i], [0.048, 0.019, 0.708])
    }
    for (const d of sides) c.bar(paper, [0.167 * d, 0.092, -0.279], [0, 0.092, -0.548], 0.024)
    c.tri(rimGold, [-0.196, -0.082, 0.27], [0.186, -0.082, 0.27], [0, -0.082, 0.56])
    c.box(paper, [0, 0.086, -0.146], [0.205, 0.019, 0.036])
    for (let i = 0; i < 2; i++) c.box(paper, [0, -0.083, 0.146 - i * 0.112], [0.211, 0.019, 0.043])
  }
  const fallen = part(g, '翻倒里程牌', [9, 0.366, 1], sign)
  drive(
    g,
    (s) => !!s.flags.postroadFlip,
    (t) => {
      fallen.rotation.z = Math.PI * t
      fallen.position.y = 0.366 + 0.417 * Math.sin(t * Math.PI)
    }
  )
  g.sync.push((s) => {
    fallen.visible = !s.flags.postroadSign
  })
  foot(g, 5, 3, 0.87, 0.87)
  b.box(stone, [5, 0.341, 3], [1.47, 0.68, 1.86])
  b.box(ink, [5.27, 0.695, 3], [0.112, 0.029, 1.867])
  b.box(ink, [4.71, 0.695, 3], [0.049, 0.029, 1.867])
  const arrow = part(g, '接沟', [5, 0.778, 3], sign)
  g.sync.push((s) => {
    arrow.visible = !!s.puzzle.postroadArrow
    arrow.rotation.y = s.puzzle.postroadArrow === 2 ? Math.PI : 0
  })
  reveal(
    g,
    '排水',
    [5.27, 0.873, 3.28],
    (c) => c.bar(0x6acddb, [0, 0, -0.371], [0, 0, 0.664], 0.051),
    (s) => !!s.flags.postroadSeat
  )
  b.cylinder(teal, [4.48, 0.861, 2.47], 0.157, 0.137, 0.36, 9)
  b.ring(brass, [4.316, 0.87, 2.47], 0.093, 0.019)
}
function bridge(g: Garden) {
  const b = g.land
  for (const x of [-3.78, 1.78]) {
    const h = x < 0 ? 0.34 : 0.66
    b.box(iron, [x, -0.329, 8], [0.56, 0.62, 2.54])
    for (const d of sides) post(b, x, 8 + d * 1.26, h)
    for (const d of sides) b.box(brass, [x + 0.166 * d, -0.016, 8], [0.063, 0.042, 2.33])
  }
  for (let i = -3; i < 2; i++) b.bud(paper, [i, 0.249 + 0.059 * (i + 3), 6.74], [0.074, 0.074, 0.074])
  cable(b, [-3.78, 0.207, 6.74], [1.78, 0.535, 6.74], 0.029)
  reveal(
    g,
    '顶梁',
    [1.73, 0.03, 7],
    (c) => c.beam(brass, [0, 0.61, -0.22], [0.71, 0, -0.22], 0.131),
    (s) => !!s.flags.postroadBrace
  )
  reveal(
    g,
    '垫石',
    [-3.78, 0.504, 8],
    (c) => {
      for (const d of sides) {
        c.box(stone, [0, 0, d * 1.26], [0.46, 0.32, 0.396])
        c.box(brass, [0, 0.127, d * 1.26], [0.479, 0.047, 0.423])
      }
    },
    (s) => !!s.flags.postroadLevel
  )
  for (const [j, len] of [3, 4, 6].entries()) {
    const beam = part(g, '漂木' + len, [2 - len / 2, 0, 8], (c) => {
      c.box(j === 2 ? oak : bronze, [0, -0.052, 0], [len, 0.127, 1.93], undefined, 0.26)
      for (const d of sides) {
        c.box(ink, [0, 0.014, 0.89 * d], [len, 0.014, 0.099])
        c.box(brass, [(len / 2 - 0.27) * d, 0.014, 0], [0.071, 0.017, 1.89])
      }
      for (let i = 0; i < len; i++) {
        c.box(rimGold, [i + 0.5 - len / 2, 0.017, 0.75], [0.064, 0.021, 0.162])
        c.bud(0xa36337, [i + 0.517 - len / 2, 0.014, -0.41], [0.307, 0.012, 0.053])
      }
    })
    g.sync.push((s) => {
      beam.visible = s.flags.postroadBridge ? len === 6 : s.puzzle.postroadLength === len
    })
    drive(
      g,
      (s) => !!s.flags.postroadBridge,
      (t) => {
        beam.position.y = 0.74 * (1 - t)
        beam.rotation.z = 0.021 * (1 - t)
      },
      0.46
    )
    gesture(g, 'postroadBridge', ['lay'], 0.56, (t) => {
      beam.rotation.y = open ? 0 : 0.461 * Math.sin((t * Math.PI) / 0.56)
    })
  }
  const splash = part(g, '落桩水花', [-3.36, 0, 8], (c) => {
    for (const d of sides)
      for (let i = 0; i < 14; i++)
        c.bud(
          frostWater,
          [g.rand() * 0.77, g.rand() * 0.57, d * (1 + g.rand() * 0.34)],
          [0.03, 0.093, 0.04],
          [0, 0, -0.42]
        )
  })
  splash.visible = false
  let open = false
  g.sync.push((s) => {
    open = !!s.flags.postroadBridge
  })
  gesture(g, 'postroadBridge', ['lay'], 0.82, (t) => {
    splash.visible = open && t >= 0.46 && t < 0.82
    splash.scale.y = Math.sin((Math.PI * Math.max(0, t - 0.46)) / 0.36)
  })
  post(b, -4, 8.887, 1.17)
  for (let i = 0; i < 5; i++) b.ring(brass, [-4, 0.051 + i * 0.056, 9.32], 0.314, 0.037, flat, 12)
  reveal(
    g,
    '系索',
    [-4, 0.827, 8.887],
    (c) => {
      for (let i = 0; i < 4; i++) c.ring(bronze, [0, i * 0.051, 0], 0.144, 0.037, flat, 11)
      cable(c, [0, 0, 0], [5.77, -0.251, 0.373], 0.037, 0.208)
    },
    (s) => !!s.flags.postroadRope
  )
  for (const n of [3, 4, 6]) {
    b.bar(oak, [2.07, 0.051 * n, 6.502], [2.07 + n, 0.051 * n, 6.502], 0.137)
    for (let i = 0; i < n; i++)
      b.bar(brass, [2.28 + i, 0.051 * n, 6.502], [2.342 + i, 0.051 * n, 6.502], 0.147)
  }
  foot(g, 5.07, 6.5, 3.14, 0.163)
  return () => open
}
const frostWater = 0x90dbe0

function web(b: Clay, x: number, y: number, z: number, r: number, c = ink) {
  b.at([x, y, z], 0, r, () => {
    for (const i of sides) b.tri(c, [0, -0.86, 0], [0.89 * i, 0.37, 0], [0, 0.738, 0])
    for (const i of [-1, 0, 1]) b.beam(c, [0, -0.81, 0], [0.913 * i, 0.81 - 0.33 * Math.abs(i), 0], 0.139)
  })
}
function duck(b: Clay, x: number, z: number) {
  b.at([x, 0, z], 0.497, 1, () => {
    for (const i of sides) {
      b.cylinder(brass, [0.137 * i, 0.151, 0], 0.04, 0.051, 0.29, 8)
      b.bud(0xe78022, [0.137 * i, 0.058, 0.052], [0.112, 0.064, 0.167])
    }
    b.ball(paper, [0, 0.321, -0.02], [0.291, 0.222, 0.421])
    for (const i of sides) b.rock(0xb66530, [i * 0.24, 0.36, -0.066], [0.102, 0.121, 0.286])
    b.ball(teal, [0, 0.606, 0.147], [0.221, 0.207, 0.198])
    b.bud(0xff9e26, [0, 0.564, 0.358], [0.142, 0.073, 0.171])
    for (const i of sides) {
      b.ball(ink, [i * 0.133, 0.651, 0.289], [0.036, 0.046, 0.034])
      b.bud(paper, [i * 0.138, 0.662, 0.316], [0.015, 0.018, 0.012])
    }
  })
}
function arch(b: Clay, x: number, z: number, w: number) {
  for (let i = 0; i < 13; i++) {
    const a = ((i - 6) * Math.PI) / 13
    b.box(
      i % 2 ? stone : 0xb9a08e,
      [x + Math.sin(a) * w, 1.42 + Math.cos(a) * w, z],
      [w * 0.214, 0.39, 0.566],
      [0, 0, -a],
      0.38
    )
    if (i % 3 === 0)
      b.bud(moss, [x + Math.sin(a) * w, 1.61 + Math.cos(a) * w, z + 0.19], [0.308, 0.131, 0.293])
  }
  for (const d of sides)
    for (let j = 0; j < 4; j++) {
      b.box(
        j % 2 ? stone : 0x7c737a,
        [x + d * w, 0.191 + j * 0.361, z],
        [0.415, 0.351, 0.544],
        undefined,
        0.2
      )
      if (j === 2) b.box(0x277476, [x + d * w, 0.786, z + 0.296], [0.408, 0.063, 0.111])
    }
}

function addressesOnRoad(g: Garden) {
  const b = g.land
  arch(b, -3, 3, 1.137)
  foot(g, -3, 3, 1.26, 0.36)
  plate(b, -3, 1.27, 3, 1.74, 0.84, teal)
  stamp(b, -3.37, 1.26, 3.1, 0.32, 0, false, paper)
  for (let i = 0; i < 4; i++)
    b.box(rimGold, [-2.614, 1.47 - i * 0.128, 3.094], [0.516 - 0.02 * i, 0.034, 0.027])
  for (const d of sides) {
    b.bar(ink, [-3 + d * 1.137, 0.752, 3.331], [-3 + d * 1.256, 0.462, 3.331], 0.024)
    b.bar(brass, [-3 + d * 1.256, 0.462, 3.331], [-3 + d * 1.062, 0.511, 3.331], 0.022)
  }
  reveal(
    g,
    '旧水痕',
    [-3, 0.789, 3.304],
    (c) => c.beam(frostWater, [-1.27, 0, 0], [1.27, 0, 0], 0.032),
    (s) => !!s.flags.postroadLine
  )
  addresses.forEach((id, i) => {
    const x = i === 2 ? -2 : -9,
      z = [8, -1, -2][i]
    foot(g, x, z, 1.29, 0.616)
    if (i === 2) arch(b, x, z, 1.136)
    else {
      for (const d of sides) {
        post(b, x + d * 0.996, z, 2.19)
        b.box(i ? teal : scarlet, [x + d * 0.59, 2.261, z], [1.39, 0.15, 1.07], [0, 0, -d * 0.266])
        b.box(ink, [x + d * 0.59, 2.204, z + 0.534], [1.41, 0.114, 0.111], [0, 0, -d * 0.266])
      }
    }
    for (let n = 0; n < 7; n++)
      b.box(n % 2 ? oak : 0xa15e39, [x + (n - 3) * 0.23, 1.026, z], [0.224, 1.952, 0.234], undefined, 0.33)
    for (const d of sides) {
      const y = 1.11 + d * 0.499
      b.box(iron, [x - 0.53, y, z + 0.148], [0.699, 0.096, 0.093])
      b.cylinder(brass, [x - 0.864, y, z + 0.168], 0.069, 0.071, 0.286, 9)
      b.bud(rimGold, [x - 0.233, y, z + 0.206], [0.044, 0.048, 0.027])
    }
    b.box(ink, [x + 0.186, 0.711, z + 0.131], [0.904, 0.134, 0.1])
    b.box(brass, [x + 0.186, 0.801, z + 0.136], [0.967, 0.048, 0.111])
    const board = part(g, id + '门牌', [x + 0.117, 1.392, z + 0.241], (c) => {
      plate(c, 0, 0, 0, 0.879, 0.711, paper)
      c.beam(ink, [-0.15, 0.237, 0.096], [-0.24, -0.253, 0.096], 0.047)
      c.beam(ink, [-0.26, 0.067, 0.096], [0.147, 0.067, 0.096], 0.047)
      c.beam(ink, [0.147, 0.068, 0.096], [0.076, -0.224, 0.096], 0.045)
      c.beam(ink, [0.076, -0.224, 0.096], [0.27, -0.209, 0.096], 0.048)
      c.box(paper, [0, 0, -0.056], [0.861, 0.694, 0.031])
      if (!i) {
        c.bud(teal, [0.046, 0, -0.084], [0.281, 0.15, 0.029])
        c.bud(rimGold, [0.19, 0.039, -0.113], [0.028, 0.029, 0.021])
        c.tri(teal, [-0.092, 0, -0.1], [-0.311, 0.167, -0.1], [-0.311, -0.167, -0.1])
      } else stamp(c, 0, -0.022, -0.091, 0.306, i === 2 ? 1 : 0, i === 2)
    })
    drive(
      g,
      (s) => !!s.flags[id + 'flip'],
      (t) => {
        board.rotation.y = t * Math.PI
        board.position.z = z + 0.239 + Math.sin(t * Math.PI) * 0.426
      }
    )
    reveal(
      g,
      id + '铰链',
      [x - 0.836, 1.61, z + 0.264],
      (c) => {
        c.ring(rimGold, [0, 0, 0], 0.112, 0.019)
        if (i === 1) {
          c.beam(paper, [-0.222, -0.315, 0], [-0.074, -0.174, 0], 0.023)
          c.beam(paper, [-0.074, -0.174, 0], [0.089, -0.315, 0], 0.023)
          c.box(paper, [-0.057, -0.315, 0], [0.131, 0.023, 0.024])
          c.box(paper, [-0.123, -0.398, 0], [0.023, 0.173, 0.024])
          c.box(paper, [-0.051, -0.477, 0], [0.158, 0.023, 0.024])
        }
      },
      (s) => !!s.flags[id + 'hinge']
    )
    const print = reveal(
      g,
      id + '痕',
      [x, 0.041, z + 0.666],
      (c) => {
        if (!i) for (const d of sides) web(c, d * 0.17, d * 0.112, 0, 0.125)
        if (i === 1) for (const d of sides) c.box(ink, [d * 0.461, -0.159, 0], [0.12, 1.22, 0.019])
        if (i === 2) c.bud(ink, [0, 0, 0], [0.334, 0.219, 0.031])
      },
      (s) => !!s.flags[id + 'track']
    )
    print.rotation.x = -Math.PI / 2
    const trial = part(g, id + '投纸', [x + 0.186, 0.711, z + 0.138], (c) =>
      c.box(paper, [0, 0, 0.221], [0.591, 0.019, 0.401])
    )
    trial.visible = false
    gesture(g, id, ['paper'], 0.183, (t) => {
      trial.visible = t < 0.182
      trial.position.z = z + 0.597 - 0.52 * (t / 0.183)
    })
    const proof = reveal(
      g,
      id + '回执',
      [x + 0.324, 0.086, z + 0.782],
      (c) => {
        c.box(paper, [0, 0, 0], [0.774, 0.482, 0.021])
        if (!i) web(c, 0, 0, 0.026, 0.178)
        else if (i === 1)
          for (let j = 0; j < 3; j++) c.box(ink, [0, j * 0.071 - 0.081, 0.017], [0.42, 0.021, 0.023])
        else stamp(c, 0, 0, 0.021, 0.218)
      },
      (s) => !!s.flags[id] && (i !== 2 || !!s.flags.postroadSeal)
    )
    proof.rotation.x = -Math.PI / 2
  })
  const patch = reveal(
    g,
    '半拱',
    [-2, 0.142, -1.42],
    (c) => stamp(c, 0, -0.022, 0, 0.306, 1),
    (s) => !!s.flags.postroadDig
  )
  drive(
    g,
    (s) => !!s.flags.postroadPatch,
    (t) => {
      patch.position.set(-2 + 0.117 * t, 0.142 + t * 1.25, -1.42 - 0.25 * t)
      patch.rotation.x = -1.57 * (1 - t)
    }
  )
  const match = reveal(
    g,
    '比戳',
    [-1.883, 1.392, -1.645],
    (c) => stamp(c, 0, -0.022, 0, 0.306, 0, true, scarlet),
    (s) => !!s.flags.postroadArch
  )
  drive(
    g,
    (s) => !!s.flags.postroadAligned,
    (t) => {
      match.rotation.z = 1.57 * (1 - t)
    }
  )
  wheel(b, [-9.803, 0.473, -0.596], 0.43)
  foot(g, -10, -5, 0.91, 0.54)
  post(b, -10, -5.21, 1.69)
  b.bar(brass, [-10.87, 1.48, -5], [-9.13, 1.48, -5], 0.046)
  for (const d of sides) {
    b.cylinder(bronze, [-10 + d * 0.652, 0.69, -5], 0.233, 0.119, 0.133, 9)
    for (const i of sides)
      b.bar(brass, [-10 + d * 0.652, 1.48, -5], [-10 + d * 0.652 + i * 0.21, 0.738, -5], 0.013)
  }
  reveal(
    g,
    '木签',
    [-10, 0.16, -4.639],
    (c) => c.box(oak, [0, 0, 0], [0.64, 0.21, 0.083]),
    (s) => !s.flags.postroadWood
  )
  for (const d of sides) post(b, -10 + 0.843 * d, 4, 0.95)
  b.bar(oak, [-10.84, 0.632, 4], [-9.16, 0.632, 4], 0.123)
  foot(g, -10, 4, 0.968, 0.33)
  const tag = reveal(
    g,
    '低栏',
    [-10, 0.634, 4.149],
    (c) => {
      plate(c, 0, 0, 0, 0.664, 0.312, paper)
      web(c, 0, 0, 0.113, 0.139)
    },
    (s) => !!s.flags.postroadWeb
  )
  drive(
    g,
    (s) => !!s.flags.postroadRail,
    (t) => {
      tag.position.y = 0.94 - 0.339 * t
    }
  )
  const bird = part(g, '鸭塘住户', [-9.677, 0, 8.547], (c) => duck(c, 0, 0))
  drive(
    g,
    (s) => !!s.flags.postroadWood,
    (t) => {
      bird.position.z = 8.547 - 4.088 * t
    }
  )
  for (let i = 0; i < 3; i++) {
    const trail = reveal(
      g,
      '湿脚印' + i,
      [-9.641 + (i % 2) * 0.21, 0.04, 5.38 - i * 0.26],
      (c) => web(c, 0, 0, 0, 0.089),
      (s) => !!s.flags.postroadRail
    )
    trail.rotation.x = -Math.PI / 2
    gesture(g, 'postroadRail', ['low'], 0.47, (t) => {
      trail.visible = t >= i * 0.174
    })
  }
  reveal(
    g,
    '泥点',
    [-9.82, 0.556, 4.271],
    (c) => c.bud(oak, [0, 0, 0], [0.059, 0.054, 0.025]),
    (s) => !!s.flags.postroadRail
  )
}

function station(g: Garden) {
  const b = g.land
  bench(g, 3, -4, 2.76, 1.67)
  for (const d of sides) {
    post(b, 3 + 1.61 * d, -4.73, 2.86)
    lamp(b, [3 + 1.61 * d, 1.748, -4.547], 1)
    g.glow([3 + 1.61 * d, 1.738, -4.39], 1.55, 0.53)
  }
  sail(b, [1.36, 2.28, -4.25], [4.69, 2.28, -4.25], [1.36, 2.95, -5.46], [4.69, 2.95, -5.46], 0x833720, 0.179)
  const map = part(g, '旧路图', [3, 0.89, -4], (c) => {
    c.box(paper, [0, 0, 0], [2.27, 0.064, 1.38])
    for (const d of sides) {
      for (let j = 0; j < 5; j++) {
        c.box(bronze, [-0.814 + j * 0.385, 0.038, d * 0.469], [0.247, 0.024, 0.197], [0, j * 0.213, 0])
        c.box(ink, [-0.921 + j * 0.414, -0.046, d * 0.39], [0.186, 0.036, 0.258])
      }
      c.beam(teal, [-1, 0.042, -0.18 + d * 0.131], [0.97, 0.042, 0.214 + d * 0.131], 0.047)
    }
    envelope(c, [-0.409, -0.043, -0.217], 0.71)
  })
  drive(
    g,
    (s) => !!s.flags.postroadMap,
    (t) => {
      map.rotation.x = Math.PI * t
      map.position.y = 0.908 + 0.73 * Math.sin(t * Math.PI)
    }
  )
  reveal(
    g,
    '旧图拓印',
    [3.112, 0.995, -4],
    (c) => stamp(c, 0, 0, 0, 0.298, 0, true, scarlet),
    (s) => !!s.flags.postroadPrint
  ).rotation.x = -1.57
  reveal(
    g,
    '山内第一室',
    [3.81, 0.993, -4],
    (c) => plate(c, 0, 0, 0, 0.38, 0.29, teal),
    (s) => !!s.journey?.evidence
  ).rotation.x = -1.57
  foot(g, -2, -6, 1.29, 0.44)
  b.box(stone, [-2, 0.63, -6], [2.65, 0.24, 0.772])
  for (const d of sides) b.box(iron, [-2 + d * 0.83, 0.259, -6], [0.267, 0.54, 0.616])
  b.box(ink, [-2, 0.629, -5.606], [0.682, 0.095, 0.047])
  const latch = part(g, '暗闩', [-2.312, 0.626, -5.547], (c) => c.box(brass, [0, 0, 0], [0.334, 0.051, 0.1]))
  for (const d of sides) {
    b.box(iron, [d * 7.274, 0.537, -7.56], [11.83, 1.08, 0.63])
    b.box(stone, [d * 7.274, 1.103, -7.56], [11.83, 0.122, 0.81])
    post(b, d * 1.31, -7.56, 2.34)
    b.beam(ink, [1.28 * d, 1.249, -7.56], [2.12 * d, 1.249, -7.56], 0.169)
    lamp(b, [d * 1.31, 2.52, -7.56])
    const bar = part(g, '山门', [d * 1.31, 1.02, -7.56], (c) => {
      for (let i = 0; i < 6; i++)
        c.box(i % 2 ? oak : bronze, [-d * 0.642, i * 0.262 - 0.798, 0], [1.28, 0.25, 0.189])
      c.ring(brass, [-d * 1.079, -0.171, 0.152], 0.1, 0.021)
    })
    drive(
      g,
      (s) => !!s.flags.postroadBench,
      (t) => {
        bar.position.x = d * (1.31 + 1.33 * t)
      }
    )
  }
  drive(
    g,
    (s) => !!s.flags.postroadBench,
    (t) => {
      latch.position.x = -2.312 + 0.621 * t
    }
  )
  planks(b, 0, -12.14, 24, 9.16, 0, 0x784e3d)
  bins.forEach((id, i) => {
    const x = i * 4 - 8,
      z = i < 3 ? -10 : -9
    foot(g, x, z, 1.01, 0.449)
    for (const d of sides) {
      post(b, x + d * 0.893, z, 1.987)
      b.bar(iron, [x + d * 0.573, 1.871, z], [x + d * 0.573, 1.429, z], 0.035)
    }
    b.box(ink, [x, 1.901, z], [2.176, 0.151, 0.294])
    b.box(i === 3 ? stone : ink, [x, 1.141, z], [1.497, 0.872, 0.651])
    plate(b, x, 1.113, z + 0.34, 1.41, 0.769, [teal, cinnabar, moss, iron][i])
    b.box(ink, [x, 1.066, z + 0.448], [i === 3 ? 0.731 : 1.09, 0.102, 0.129])
    b.box(brass, [x, 1.133, z + 0.465], [i === 3 ? 0.808 : 1.22, 0.051, 0.132])
    if (!i) b.ring(paper, [x, 1.341, z + 0.445], 0.072, 0.019, undefined, 9)
    if (i === 1)
      b.tri(paper, [x - 0.14, 1.438, z + 0.437], [x + 0.14, 1.338, z + 0.437], [x - 0.14, 1.238, z + 0.437])
    if (i === 2) {
      b.beam(rimGold, [x - 0.111, 1.339, z + 0.453], [x - 0.029, 1.246, z + 0.453], 0.039)
      b.beam(rimGold, [x - 0.029, 1.246, z + 0.453], [x + 0.127, 1.428, z + 0.453], 0.039)
    }
    const sheet = part(g, id + '纸', [x, 1.051, z + 0.442], (c) => {
      c.box(paper, [0, 0, 0.268], [0.592, 0.026, 0.459])
      c.ring(teal, [0, 0.021, 0.232], 0.114, 0.029, flat, 12)
    })
    sheet.visible = false
    gesture(g, id, ['paper', 'send'], 0.183, (t) => {
      sheet.visible = t < 0.183
      sheet.position.z = z + 0.756 - (0.834 * t) / 0.183
    })
    if (i < 3)
      reveal(
        g,
        id + '结果',
        [x, 0.517, z + 0.37],
        (c) => {
          c.box(ink, [0, -0.131, 0], [1.221, 0.142, 0.616])
          if (i === 1) {
            c.tri(brass, [-0.26, 0.073, 0.039], [0.256, 0.073, 0.039], [0, -0.151, 0.337])
            return
          }
          c.box(paper, [0, 0, 0], [0.682, 0.029, 0.469], [0.417, 0, 0])
          if (i === 0) c.ring(teal, [0, 0.024, 0.01], 0.121, 0.027, [1.9, 0, 0], 12)
          else {
            c.beam(scarlet, [-0.176, 0.048, 0.021], [-0.044, 0.01, 0.143], 0.041)
            c.beam(scarlet, [-0.044, 0.01, 0.143], [0.161, 0.111, -0.139], 0.041)
          }
        },
        (s) => !!s.flags[id]
      )
  })
  for (const hatch of [true, false]) {
    const x = hatch ? 8 : 3,
      z = hatch ? -11 : -14
    foot(g, x, z, 1, 0.49)
    b.box(oak, [x, 0.851, z - 0.266], [1.729, 1.702, 0.341])
    b.box(ink, [x, 1.124, z - 0.054], [1.28, 0.951, 0.13])
    for (const d of sides) b.box(bronze, [x, 0.541 * d + 1.117, z + 0.11], [1.72, 0.131, 0.731])
    const door = part(g, hatch ? '收信门' : '待领格', [x - 0.71, 1.094, z + 0.44], (c) => {
      plate(c, 0.692, 0, 0, 1.372, 0.921, hatch ? teal : cinnabar)
      c.ring(brass, [1.08, 0, 0.143], 0.084, 0.022)
    })
    drive(
      g,
      (s) => (hatch ? !!s.flags.postroadInside && !s.flags.postroadCaught : !s.flags.postroadClosed),
      (t) => {
        door.rotation.y = -1.604 * t
      }
    )
  }
  reveal(
    g,
    '圈印纸',
    [8, 0.661, -10.78],
    (c) => {
      c.box(paper, [0, 0, 0], [0.743, 0.018, 0.428])
      c.ring(teal, [0, 0.014, 0], 0.138, 0.037, flat)
    },
    (s) => !!s.flags.postroadInside && !s.flags.postroadSent
  )
  const letter = reveal(
    g,
    '实信',
    [8, 1.17, -10.78],
    (c) => envelope(c, [0, 0, 0]),
    (s) => !!s.flags.postroadSent && !s.flags.postroadCaught
  )
  let still = false
  g.sync.push((s) => {
    still = !!s.flags.postroadStill
  })
  g.ticks.push((t) => {
    letter.position.y = still ? 0.664 : 1.078 + Math.sin(t * 4) * 0.104
    letter.rotation.y = still ? 0 : Math.sin(t * 4.7) * 0.77
  })
  reveal(
    g,
    '待领信',
    [3, 0.684, -13.77],
    (c) => envelope(c, [0, 0, 0]),
    (s) => !!s.flags.postroadPut
  )
  reveal(
    g,
    '新邮戳',
    [3, 1.097, -13.41],
    (c) => stamp(c, 0, 0, 0, 0.373, 0, true, paper),
    (s) => !!s.flags.postroadClosed
  )
  reveal(
    g,
    '拓印',
    [3.94, 1.068, -13.389],
    (c) => {
      c.box(paper, [0, 0, 0], [0.651, 0.751, 0.037])
      stamp(c, 0, 0, 0.028, 0.253)
    },
    (s) => !!s.flags.postroadRub
  )
}

export const postroad: Landscape = (g) => {
  canal(g)
  gatepost(g, 10, 11, cinnabar)
  mailbox(g)
  milestone(g)
  const crossed = bridge(g)
  addressesOnRoad(g)
  station(g)
  let opened = false
  g.sync.push((s) => {
    opened = !!s.flags.postroadBench
  })
  const spawn = { x: 8, z: 11 }
  return {
    spawn,
    entries: {},
    arrivals: { church: spawn },
    canWalk: (x, z) => {
      if (Math.abs(x) > 11.43 || z > 13.97 || z < -15.82 || !g.free(x, z)) return false
      if (Math.abs(z + 7.56) < 0.49) return opened && Math.abs(x) < 1.02
      if (z >= 4.83 && x > -3.71 && x < 1.71) return crossed() && Math.abs(z - 8) < 0.824
      if (z >= -1.884 && x > -0.605 && (x < 1.713 || z < 0.161)) return false
      return true
    },
    surface: ({ x, z }) =>
      z < -7.54 || (x > -3.91 && x < 1.92 && Math.abs(z - 8) < 1)
        ? 'wood'
        : z >= -2 && z <= 3 && Math.abs(x + 2 + (z + 2) / 5) < 1.09
          ? 'stone'
          : g.groundAt(x, z),
    cameraShot: views('postroad', points, {
      Box: close(6, 1.188, 10.37, 4.38, 0.892, 0.329),
      Qing: close(8.701, 0.941, 7.229, 2.11, 1.04, -0.438),
      Sign: close(9, 0.281, 1, 0.815, 1.927),
      Seat: close(5, 0.728, 3, 1.245, 2.324),
      Bridge: close(-1, 0.164, 8, 4.716, 5.087, -0.636),
      Rope: close(-4, 0.452, 9, 2.18, 1.38),
      Duck: close(-9, 0.749, 8.532, 3.556, 1.904),
      Yard: close(-9, 0.749, -0.468, 3.556, 1.904),
      Arch: close(-2, 0.754, -1.491, 3.131, 2.043, 0.607),
      ...Object.fromEntries(
        bins.slice(0, 3).map((id, i) => [id.slice(8), close(i * 4 - 8, 0.988, -9.488, 2.577, 1.58, 0.243)])
      ),
      Rail: close(-10, 0.553, 4.345, 2.382, 0.61),
      Map: close(3, 0.92, -4, 1.47, 1.991, 0.366),
      Bench: close(-2, 0.713, -6, 3.521, 0.836),
      Inside: close(4, 1.101, -8.534, 1.934, 1.291, 0.255),
      Hatch: close(8, 1.04, -10.771, 2.557, 1.024, 0.143),
      Hold: close(3.096, 1.111, -13.668, 2.73, 0.876)
    })
  }
}
