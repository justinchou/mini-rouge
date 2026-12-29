import { Finish as F, cos, sin, tau, sides } from '../sculpt'
import { Rig, brass, edge, bronze, iron, coal, glow, red, enamel, leather } from './rig'
import { gear, spool, lamp, foot } from './hardware'

function shield(w: Rig, x: number, y: number, z: number) {
  w.rod([x, y, z], [x, y, z + 0.083], 0.546, enamel, F.Enamel, w.res(46, 22))
  w.ring(edge, F.Brass, [x, y, z + 0.089], 0.544, 0.544, 0.041)
  w.ring(brass, F.Brass, [x, y, z + 0.111], 0.452, 0.452, 0.016)
  for (let j = 0; j < 12; j++)
    w.pin([x + 0.492 * sin((j * tau) / 12), y + 0.492 * cos((j * tau) / 12), z + 0.091], 0.025)
  for (const d of sides) {
    const h = d > 0 ? 0.158 : 0.061,
      k = d > 0 ? 0.174 : 0.139
    w.pin([x + d * k, y + h, z + 0.123], d > 0 ? 0.093 : 0.063)
    w.relief(
      brass,
      [
        [x + d * k, y + h - 0.093, z + 0.122, 0.063],
        [x + d * k, y - 0.058, z + 0.123, 0.081],
        [x + d * k, y - 0.228, z + 0.108, 0.125]
      ],
      0.32
    )
  }
  w.relief(edge, [
    [x + 0.19, y + 0.049, z + 0.139, 0.04],
    [x + 0.031, y + 0.197, z + 0.144, 0.043],
    [x - 0.131, y + 0.212, z + 0.131, 0.042],
    [x - 0.27, y + 0.156, z + 0.109, 0.007]
  ])
  w.line(
    edge,
    F.Brass,
    [
      [x - 0.282, y - 0.224, z + 0.117],
      [x - 0.011, y - 0.314, z + 0.124],
      [x + 0.284, y - 0.217, z + 0.127]
    ],
    0.028,
    3
  )
}

export function guard(w: Rig) {
  const commander = w.kind === 'sentinel',
    bridge = w.kind === 'bridgeGuard',
    c = bridge ? enamel : commander ? 0x374c83 : bronze
  const h = bridge ? 1.421 : commander ? 1.218 : 1.061
  const width = bridge ? 0.676 : commander ? 0.489 : 0.392
  for (const d of sides) {
    const x = d * width * 0.763
    w.pivot('Thigh' + d, 'Root', [x, h - 0.258, 0], (n, a) => {
      n.rotation.x = d * 0.39 * a.step - 0.241 * a.wind - 0.196 * a.block - 0.761 * a.fall
      n.position.y -= 0.139 * a.fall
    })
    w.rod([x, h - 0.265, 0], [x, 0.531, -0.059], 0.156, iron)
    w.pivot('Knee' + d, 'Thigh' + d, [x, 0.511, -0.061], (n, a) => {
      n.rotation.x = 0.274 * a.wind + 0.207 * a.block + 0.863 * a.fall
    })
    w.loft(
      c,
      F.Bronze,
      [
        [x, 0.076, 0.141, 0.213, 0.303],
        [x, 0.19, 0.169, 0.227, 0.306],
        [x, 0.278, 0.01, 0.198, 0.205],
        [x, 0.472, -0.027, 0.235, 0.202],
        [x, 0.537, 0, 0.184, 0.173],
        [x, 0.551, 0.021, 0.031, 0.022]
      ],
      0.005,
      w.res(20, 11)
    )
    w.band(edge, [x, 0.471, -0.022], 0.226, 0.195, 0.029)
    foot(w, x, 0.191, 0.247, coal)
    if (bridge) gear(w, [x, 0.53, 0.145], 0.207)
  }
  w.pivot('Torso', 'Root', [0, h, 0], (n, a) => {
    n.position.y +=
      0.017 * a.wave - 0.103 * a.wind - 0.128 * a.block - 0.327 * a.fall + 0.047 * Math.abs(a.step)
    n.rotation.set(
      0.226 * a.hit - 0.242 * a.hurt + 0.432 * a.fall,
      -0.318 * a.wind + 0.519 * a.hit - 0.32 * a.shift + 0.746 * a.ally,
      0.139 * a.hurt - 0.106 * a.wind
    )
  })
  w.loft(iron, F.Enamel, [
    [0, h - 0.571, 0, width, 0.256],
    [0, h - 0.414, 0, 0.335, 0.262],
    [0, h + 0.236, -0.039, width, 0.381],
    [0, h + 0.383, 0, 0.203, 0.237]
  ])
  for (let i = 0; i < 4; i++) {
    const y = h - 0.46 + 0.201 * i,
      r = width * (0.739 + i * 0.097)
    w.loft(i % 2 ? c : bronze, F.Bronze, [
      [0, y, 0, r, 0.379],
      [0, y + 0.075, 0.014, r * 1.067, 0.413],
      [0, y + 0.174, 0, r, 0.397],
      [0, y + 0.274, 0, r * 0.775, 0.236]
    ])
    w.band(i === 3 ? edge : brass, [0, y + 0.034, 0], r, 0.399, 0.022)
  }
  w.socket('Hit', 'Torso', [0, h, 0.52])
  w.pivot('Escapement', 'Torso', [0, h, 0.451], (n, a) => {
    n.rotation.z = 3.13 * a.turn + 0.517 * a.wind + 0.38 * a.hurt * sin(38 * a.p) + a.clock * 0.219
  })
  gear(w, [0, h, 0.451], bridge ? 0.331 : 0.216, false, brass)
  w.oval(glow, F.Glow, [0, h, 0.512], [0.068, 0.068, 0.058])
  const y = h + 0.687
  w.pivot('Head', 'Torso', [0, y - 0.27, 0], (n, a) => {
    n.rotation.set(
      0.203 * a.wind - 0.23 * a.hurt + 0.493 * a.fall + 0.429 * a.calm,
      0.114 * a.wave - 0.377 * a.hit + 0.337 * a.ally + 0.296 * a.calm,
      0.262 * a.hurt
    )
  })
  w.oval(coal, F.Hide, [0, y, 0], [0.416, 0.396, 0.388], w.res(26, 14))
  w.loft(c, F.Bronze, [
    [0, y + 0.034, -0.024, 0.481, 0.481],
    [0, y + 0.136, -0.017, 0.458, 0.449],
    [0, y + 0.331, -0.046, 0.347, 0.338],
    [0, y + 0.437, -0.04, 0.171, 0.169],
    [0, y + 0.459, 0, 0.016, 0.016]
  ])
  w.band(edge, [0, y + 0.037, -0.017], 0.492, 0.476, 0.038)
  w.loft(bronze, F.Bronze, [
    [0, y - 0.366, 0.168, 0.217, 0.201],
    [0, y - 0.263, 0.127, 0.369, 0.31],
    [0, y - 0.186, 0.052, 0.409, 0.383],
    [0, y - 0.164, 0.051, 0.382, 0.349]
  ])
  for (let j = -2; j <= 2; j++)
    w.rod(
      [0.074 * j, y - 0.311, 0.429 - 0.021 * j * j],
      [0.084 * j, y - 0.187, 0.453 - 0.021 * j * j],
      0.014,
      coal,
      F.Hide
    )
  for (const d of sides) {
    w.oval(glow, F.Glow, [d * 0.157, y - 0.057, 0.354], [0.061, 0.104, 0.042], w.res(16, 9), 0.37 * d)
    w.relief(brass, [
      [d * 0.036, y - 0.044, 0.467, 0.043],
      [d * 0.189, y + 0.019, 0.453, 0.052],
      [d * 0.42, y + 0.143, 0.259, 0.014]
    ])
    w.rod([0.311 * d, y - 0.066, 0], [0.473 * d, y - 0.066, 0], 0.187, c)
    gear(w, [0.481 * d, y - 0.066, 0], 0.181, true, brass, 10)
    if (commander) {
      for (let j = 0; j < 3; j++)
        w.relief(
          j % 2 ? brass : edge,
          [
            [d * 0.391, y + 0.123, 0.027, 0.107],
            [d * (0.519 + 0.067 * j), y + 0.259, 0.047, 0.081],
            [d * (0.558 + 0.088 * j), y + 0.534 - 0.058 * j, -0.098, 0.007]
          ],
          0.48
        )
    }
  }
  if (!bridge) {
    w.pivot('Crest', 'Head', [0, y + 0.411, 0], (n, a) => {
      n.rotation.x = 0.239 * a.hit - 0.308 * a.wind + 0.18 * a.hurt
    })
    for (let i = -1; i <= 1; i++)
      w.relief(
        i === 0 ? 0xfb6433 : red,
        [
          [0.06 * i, y + 0.372, -0.047, 0.089],
          [0.053 * i, y + 0.58, 0.031, 0.116],
          [0.05 * i, y + 0.662, -0.173, 0.108],
          [0.022 * i, y + 0.533, -0.421, 0.069],
          [0, y + 0.233, -0.541, 0.002]
        ],
        0.661,
        F.Hair
      )
  } else {
    w.bone = 'Torso'
    w.rod([0, h + 0.142, -0.408], [0, y + 0.602, -0.414], 0.184, iron)
    w.relief(
      bronze,
      [
        [-1.006, y + 0.371, -0.394, 0.111],
        [-0.622, y + 0.569, -0.394, 0.137],
        [0.622, y + 0.569, -0.394, 0.137],
        [1.006, y + 0.371, -0.394, 0.111]
      ],
      0.842,
      F.Bronze
    )
    for (const d of sides) {
      w.pivot('Beacon' + d, 'Torso', [0.949 * d, y + 0.423, -0.392], (n, a) => {
        n.rotation.z = -0.245 * a.hurt + 0.115 * a.wave + 0.231 * a.hit
      })
      w.ring(edge, F.Brass, [0.949 * d, y + 0.398, -0.392], 0.111, 0.119, 0.025)
      lamp(w, [d * 0.949, y + 0.087, -0.392], 0.136, d === 1 ? 0xff7641 : glow)
    }
  }
  for (const d of sides) {
    const arm = d === 1 ? 'Spear' : 'Shield',
      x = (width + 0.159) * d,
      sy = h + 0.193
    w.pivot(arm, 'Torso', [x, sy, 0], (n, a) => {
      const swing = bridge && a.flag('retract', 'answer', 'Ally')
      n.rotation.x = swing
        ? -0.973 - 0.406 * a.wave
        : (d === 1 ? -0.191 * a.wind - 0.586 * a.hit : -0.437 * a.block - 0.661 * a.hit) + 0.373 * a.hurt
      n.rotation.z = d * (0.314 * a.wind + 0.23 * a.hurt + 0.139 * a.wave + 0.185 * a.block)
    })
    w.rod([x, sy, 0.004], [x, h - 0.23, 0.116], 0.149, iron)
    const count = commander ? 3 : bridge ? 2 : 1
    for (let j = 0; j < count; j++) {
      const yc = sy + 0.108 * j,
        r = (bridge ? 0.318 : 0.252) - 0.028 * j
      w.loft(
        c,
        F.Bronze,
        [
          [x, yc - 0.174, 0, r, r],
          [x, yc - 0.063, 0, r * 1.174, r * 1.062],
          [x, yc + 0.108, 0, r * 0.869, r * 0.843],
          [x, yc + 0.212, 0, 0.061, 0.05]
        ],
        0.008,
        w.res(19, 10)
      )
      w.band(edge, [x, yc - 0.084, 0], r * 1.134, r * 1.074, 0.019)
    }
    const elbow = 'Elbow' + d
    w.pivot(elbow, arm, [x, h - 0.211, 0.118], (n, a) => {
      n.rotation.x = -0.433 * a.wind + 0.412 * a.hit - 0.19 * a.ally
      n.position.z += d < 0 && a.strong ? 0.263 * a.hit : 0
    })
    w.rod([x, h - 0.211, 0.059], [x, h - 0.038, 0.491], 0.136, bronze)
    if (bridge) {
      w.pivot('Winch' + d, elbow, [x, h - 0.161, 0.131], (n, a) => {
        n.rotation.x = -tau * (a.flag('retract') ? 1 : 1 / 3) * a.turn - a.clock * 0.383 * a.ally
      })
      spool(w, [x, h - 0.161, 0.131], 0.231, 0.452)
    }
    const hand = 'Grip' + d
    w.pivot(hand, elbow, [x, h - 0.043, 0.514], (n, a) => {
      n.rotation.x =
        d === 1 ? -0.611 * a.wind + (commander ? 1.621 : 1.489) * a.hit + 0.267 * a.fall : -0.371 * a.block
      n.rotation.z = d * (0.072 + 0.23 * a.hit + 0.129 * a.hurt - 0.33 * a.calm)
    })
    w.oval(iron, F.Hide, [x, h - 0.034, 0.476], [0.159, 0.171, 0.167])
    for (let j = 0; j < 4; j++) {
      const hv = h + 0.066 - j * 0.071
      w.relief(brass, [
        [x + d * 0.132, hv, 0.437, 0.047],
        [x + d * 0.14, hv, 0.586, 0.046],
        [x + d * 0.074, hv, 0.661, 0.038],
        [x - d * 0.035, hv, 0.647, 0.032]
      ])
    }
    w.relief(bronze, [
      [x - d * 0.12, h, 0.466, 0.066],
      [x - d * 0.115, h + 0.022, 0.619, 0.047],
      [x - d * 0.046, h + 0.083, 0.664, 0.036]
    ])
    if (d === -1) {
      if (!bridge) shield(w, x, h - 0.026, 0.685)
      else w.ring(edge, F.Brass, [x, h - 0.144, 0.737], 0.171, 0.153, 0.041)
      continue
    }
    const len = commander ? 1.52 : bridge ? 1.061 : 0.881,
      r = bridge ? 0.098 : 0.05
    w.pivot('Drive', hand, [x, h, 0.554], (n, a) => {
      n.rotation.z = a.broken ? 1.29 : 0
      n.scale.y = a.broken ? 0.21 : 1
    })
    w.rod([x, h - 0.733, 0.554], [x, h + len, 0.554], r, leather, F.Hide)
    for (const v of [-0.729, -0.272, 0.174, len - 0.068])
      w.rod([x, h + v, 0.554], [x, h + v + 0.077, 0.554], r + 0.033, edge, F.Brass)
    if (bridge) {
      gear(w, [x, h + len, 0.558], 0.357, true)
      w.rod([x - 0.202, h + len, 0.558], [x + 0.199, h + len, 0.558], 0.212, brass)
      w.socket('Tip', 'Drive', [x, h + len + 0.341, 0.558])
    } else {
      const apex = h + len + (commander ? 0.537 : 0.423)
      for (const k of sides)
        w.relief(
          k === 1 ? edge : 0xc5e3ea,
          [
            [x, h + len - 0.048, 0.554, 0.089],
            [x + k * 0.066, h + len + 0.16, 0.554, 0.081],
            [x, apex, 0.554, 0.002]
          ],
          0.42
        )
      w.socket('Tip', 'Drive', [x, apex, 0.554])
      if (commander) {
        w.pivot('Weight', 'Drive', [x, h - 0.724, 0.554], (n, a) => {
          n.rotation.x = -0.216 * a.wave - 0.722 * a.hit
        })
        w.rod([x, h - 0.714, 0.554], [x, h - 0.933, 0.554], 0.029, iron)
        w.ring(edge, F.Brass, [x, h - 0.981, 0.554], 0.119, 0.114, 0.027)
        w.oval(glow, F.Glow, [x, h - 0.981, 0.554], [0.08, 0.086, 0.034])
      }
    }
  }
  return w.build(bridge ? 1.126 : commander ? 0.939 : 0.91)
}
