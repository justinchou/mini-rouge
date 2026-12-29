import { Finish as F, tau, sides, range, sin, cos, type Point } from '../sculpt'
import { Rig, edge, iron, brass, bronze, red, linen, enamel, leather, glow } from './rig'
import { foot, gear, lamp, spool } from './hardware'

export function press(w: Rig) {
  const seal = w.kind === 'sealKeeper',
    top = w.kind === 'driveBelt',
    lower = w.kind === 'echoShaft'
  const c = seal ? 0xb23638 : top ? 0x874530 : enamel,
    h = seal ? 2.141 : top ? 1.979 : 1.418
  w.loft(
    iron,
    F.Bronze,
    [
      [0, 0, 0, 0.691, 0.533],
      [0, 0.101, 0, 0.913, 0.692],
      [0, 0.295, 0, 0.819, 0.634],
      [0, 0.341, 0, 0.491, 0.351],
      [0, 0.346, 0, 0.01, 0.01]
    ],
    0,
    10
  )
  w.band(brass, [0, 0.147, 0], 0.873, 0.672, 0.041)
  for (const d of sides) {
    const x = d * 0.533
    w.rod([x, 0.232, -0.03], [x, h, -0.047], 0.177, c, F.Enamel, 10)
    for (const y of [0.362, 0.591, h - 0.295, h - 0.097]) w.band(edge, [x, y, -0.04], 0.171, 0.173, 0.033)
    w.rod([x, 0.273, 0.063], [x, h * 0.79, 0.172], 0.059, brass)
    for (let i = 0; i < 8; i++) {
      const y = 0.621 + ((h - 0.881) * i) / 8
      w.rod(
        [x - 0.052, y, 0.198],
        [x + (i % 2 ? 0.058 : 0.117), y, 0.197],
        0.011,
        i % 2 ? iron : edge,
        F.Brass,
        5
      )
    }
    w.relief(
      bronze,
      [
        [x, 0.316, -0.084, 0.111],
        [x, 0.573, -0.311, 0.134],
        [x, 0.681, -0.469, 0.106],
        [x, h, -0.129, 0.104]
      ],
      1,
      F.Bronze
    )
    w.rod([x - 0.182, 0.469, 0], [x + 0.181, 0.469, 0], 0.128, brass)
    w.pin([x, 0.467, 0.21], 0.064, edge)
  }
  w.pivot('Bridge', 'Root', [0, h, -0.091], (n, a) => {
    n.rotation.set(
      0.113 * a.hit - 0.128 * a.wind,
      0.173 * a.hurt,
      0.026 * a.wave + 0.116 * a.hurt + 0.281 * a.fall
    )
    n.position.y -= 0.087 * a.fall + 0.038 * a.block
  })
  w.rod([-0.748, h, -0.058], [0.748, h, -0.058], 0.201, c, F.Enamel)
  w.socket('Hit', 'Bridge', [0, h, 0.364])
  if (top) {
    for (const d of sides) {
      const y = d > 0 ? h : 0.804
      w.rod([-0.54, y, -0.029], [0.54, y, -0.029], 0.134, iron)
      w.pivot('Axis' + d, 'Bridge', [0, y, 0.226], (n, a) => {
        n.rotation.z = tau * a.turn + 0.46 * a.wind - 0.193 * a.hurt
      })
      w.rod([0, y, -0.092], [0, y, 0.348], 0.237, iron)
      gear(w, [0, y, 0.444], 0.434)
      if (d === 1) {
        w.relief(
          brass,
          [
            [-0.892, y - 0.066, 0.482, 0.038],
            [-0.501, y + 0.042, 0.484, 0.132],
            [0.131, y, 0.474, 0.081],
            [0.753, y - 0.118, 0.473, 0.073],
            [1.041, y + 0.077, 0.459, 0.014]
          ],
          0.424
        )
        w.socket('Tip', 'Axis1', [1.041, y + 0.077, 0.459])
      }
    }
    w.pivot('Belt', 'Bridge', [0, 1.351, 0.212], (n, a) => {
      n.scale.x = 1 + 0.461 * a.block + 0.371 * a.shift - (a.flag('tighten') ? 0.193 : 0.051) * a.hit
      n.rotation.z = -0.249 * a.hurt + 0.462 * a.calm
    })
    for (const d of sides) {
      w.rod([d * 0.382, 0.806, 0.22], [d * 0.382, h, 0.22], 0.072, leather, F.Hide)
      w.ring(
        leather,
        F.Hide,
        [0, d > 0 ? h : 0.806, 0.221],
        0.384,
        0.384,
        0.071,
        d > 0 ? -tau / 4 : tau / 4,
        d > 0 ? tau / 4 : tau * 0.75
      )
      for (let j = 0; j < 11; j++)
        w.rod([d * 0.381, 0.866 + j * 0.1, 0.154], [d * 0.382, 0.866 + j * 0.1, 0.298], 0.026, brass)
    }
    w.pivot('Roller', 'Bridge', [0, 1.373, 0.22], (n, a) => {
      n.position.x = 0.131 * a.wind - 0.117 * a.hit
      n.rotation.z = -3.1416 * a.turn
    })
    gear(w, [0, 1.373, 0.252], 0.263)
  } else {
    w.pivot('Arbor', 'Bridge', [0, h, 0.028], (n, a) => {
      n.rotation.x = tau * a.turn + 0.382 * a.wind + 0.184 * a.hurt * sin(a.p * 43)
    })
    spool(w, [0, h, 0.031], seal ? 0.321 : 0.45, 1.428, false)
    if (seal) {
      for (const d of sides) {
        w.bone = 'Bridge'
        const x = d * 0.662
        w.rod([x, h - 0.112, 0.032], [x, h - 0.511, 0.476], 0.123, iron)
        w.pivot('Cog' + d, 'Bridge', [x, h - 0.398, 0.472], (n, a) => {
          n.rotation.z = d * (tau * a.turn - 0.18 * a.hurt + 0.228 * a.wave)
        })
        gear(w, [x, h - 0.398, 0.472], 0.238, false, brass, 12)
      }
    }
    if (lower) {
      w.pivot('Shell', 'Root', [0, 0.881, 0.083], (n, a) => {
        n.rotation.x = 0.38 * a.wind - 0.47 * a.hit + 0.77 * a.shift + 0.39 * a.hurt
      })
      w.loft(
        enamel,
        F.Enamel,
        [
          [0, 0.366, 0.179, 0.672, 0.482],
          [0, 0.819, 0.121, 0.688, 0.521],
          [0, 1.083, 0.051, 0.515, 0.436],
          [0, 1.094, 0, 0.031, 0.057]
        ],
        0.024,
        12
      )
      for (const d of sides) {
        w.relief(brass, [
          [0.596 * d, 0.423, 0.383, 0.035],
          [0.403 * d, 0.651, 0.623, 0.052],
          [0, 0.892, 0.612, 0.014]
        ])
      }
      w.oval(glow, F.Glow, [0, 0.719, 0.658], [0.104, 0.113, 0.043])
      w.ring(edge, F.Brass, [0, 0.719, 0.658], 0.127, 0.127, 0.029)
    } else {
      w.bone = 'Bridge'
      w.ring(edge, F.Brass, [0, h + 0.356, -0.109], 0.511, 0.522, 0.06)
      for (let j = 0; j < 12; j++)
        w.pin([0.512 * sin((j * tau) / 12), h + 0.356 + 0.519 * cos((j * tau) / 12), -0.058], 0.046)
      lamp(w, [0, h + 0.44, -0.04], 0.196, 0xffab5a)
      for (const d of sides) {
        w.pivot('Tongs' + d, 'Bridge', [d * 0.617, h, 0.023], (n, a) => {
          n.rotation.z = d * (0.57 * a.wind - (a.flag('snuff') ? 0.677 : 0.293) * a.hit + 0.263 * a.block)
          n.rotation.x = a.flag('shake') ? 0.67 * sin(24 * a.p) * a.hit : 0.244 * a.wave
        })
        w.relief(bronze, [
          [d * 0.691, h, 0.085, 0.109],
          [d * 0.962, h - 0.317, 0.296, 0.142],
          [d * 1.042, h - 0.871, 0.506, 0.122],
          [d * 0.765, h - 1.23, 0.831, 0.089],
          [d * 0.483, h - 1.073, 1.016, 0.029]
        ])
        w.rope([d * 0.911, h - 0.273, 0.194], [d * 0.573, h - 0.133, -0.034], 0.047)
        w.rod([d * 0.861, h - 0.651, 0.446], [d * 1.17, h - 0.651, 0.446], 0.146, iron)
        w.rod([d * 1.151, h - 0.651, 0.446], [d * 1.212, h - 0.651, 0.446], 0.107, edge, F.Brass, 8)
        w.line(
          edge,
          F.Brass,
          [
            [d * 0.91, h - 0.308, 0.412],
            [d * 1.059, h - 0.644, 0.599],
            [d * 0.939, h - 1.054, 0.816],
            [d * 0.712, h - 1.195, 0.968]
          ],
          0.021,
          4
        )
        for (let j = 0; j < 4; j++) {
          const k = d * (0.497 + 0.052 * j)
          w.relief(edge, [
            [k, h - 1.129 - 0.018 * j, 1.004 - 0.034 * j, 0.046],
            [k - 0.051 * d, h - 1.058 - 0.023 * j, 1.019 - 0.035 * j, 0.008]
          ])
        }
      }
    }
    const y = seal ? 1.086 : 0.837,
      z = seal ? 0.544 : 0.917
    w.pivot('Stamp', 'Bridge', [0, h, 0.171], (n, a) => {
      n.position.y += 0.219 * a.wind - (seal ? 0.244 : 0.229) * a.hit - 0.089 * a.block - 0.116 * a.fall
      n.position.z += (a.flag('bash') ? 0.136 : 0.047) * a.hit - 0.081 * a.hurt
      n.rotation.x = -0.057 * a.shift + 0.109 * a.calm
    })
    w.rod([0, h + 0.364, z], [0, y, z], 0.113, brass, F.Brass)
    w.rod([0, h, 0.116], [0, h, z], 0.119, bronze)
    for (const v of [0.081, 0.161, h - y - 0.049, h - y + 0.037])
      w.band(iron, [0, y + v, z], 0.137, 0.138, 0.026)
    w.rod([0, h - 0.317, z], [0, h - 0.137, z], 0.168, bronze)
    w.line(
      edge,
      F.Brass,
      range(83).map((j) => [
        0.151 * sin(0.48 * j),
        y + 0.134 + ((h - y - 0.443) * j) / 82,
        z + 0.151 * cos(0.48 * j)
      ]),
      0.019,
      1,
      5
    )
    w.rod([-0.196, h, z], [0.196, h, z], 0.126, iron)
    for (const d of sides) w.pin([d * 0.177, h, z + 0.065], 0.049)
    w.rod([0, y, z], [0, y - 0.344, z], seal ? 0.366 : 0.189, red, F.Enamel, 8)
    w.rod([0, y - 0.259, z], [0, y - 0.361, z], seal ? 0.401 : 0.219, brass, F.Brass, 8)
    if (seal) {
      w.ring(edge, F.Brass, [0, y - 0.133, z + 0.339], 0.11, 0.102, 0.018)
      w.band(iron, [0, y - 0.249, z], 0.367, 0.367, 0.027)
      for (let j = 0; j < 12; j++) {
        const a = (tau * j) / 12
        w.pin([0.363 * sin(a), y - 0.134, z + 0.361 * cos(a)], 0.027)
        w.rod(
          [0.19 * sin(a), y - 0.359, z + 0.19 * cos(a)],
          [0.309 * sin(a), y - 0.361, z + 0.309 * cos(a)],
          0.021,
          c
        )
      }
      w.band(red, [0, y - 0.368, z], 0.173, 0.173, 0.026)
      w.bone = 'Bridge'
      w.rod([-0.491, h - 0.133, z], [0.491, h - 0.133, z], 0.064, iron)
      w.rod([0, h - 0.221, z], [0, h - 0.031, z], 0.182, enamel)
      w.band(edge, [0, h - 0.178, z], 0.179, 0.184, 0.019)
      w.pin([0, y - 0.133, z + 0.35], 0.043, glow)
      w.bone = 'Root'
      w.rod([0, 0.148, z], [0, 0.346, z], 0.419, bronze)
      w.band(iron, [0, 0.336, z], 0.413, 0.41, 0.038)
      w.rod([0, 0.346, z], [0, 0.363, z], 0.348, red, F.Hide)
    }
    w.socket('Tip', 'Stamp', [0, y - 0.351, z + 0.203])
  }
  return w.build(seal ? 1.041 : 1)
}

export function gate(w: Rig) {
  // 高低水窗在同一对导柱内相向运动，两边链牙反向受力。
  for (const d of sides) {
    const x = d * 0.872
    foot(w, x, 0, 0.352)
    w.rod([x, 0.151, 0], [x, 2.113, 0], 0.196, enamel, F.Enamel, 8)
    w.rod([x * 0.799, 0.141, 0.064], [x * 0.799, 2.109, 0.064], 0.053, brass)
    w.band(edge, [x, 1.991, 0], 0.213, 0.212, 0.037)
    w.pivot('Chain' + d, 'Root', [x, 1.013, 0.279], (n, a) => {
      n.position.y += d * (0.252 * a.hit - 0.216 * a.wind + 0.063 * a.wave)
      n.rotation.z = -d * 0.156 * a.hurt
    })
    for (let j = 0; j < 12; j++) {
      const y = 0.282 + j * 0.146
      if (j % 2) w.ring(bronze, F.Brass, [x, y, 0.269], 0.076, 0.111, 0.027, 0, tau, w.res(14, 8))
      else w.rod([x, y - 0.136, 0.264], [x, y + 0.136, 0.267], 0.035, brass)
    }
    const port = 'Gate' + d
    w.pivot(port, 'Root', [0, 1 + d * 0.481, 0], (n, a) => {
      n.position.y +=
        d *
        (0.269 * a.wind -
          (a.flag('chain') ? 0.211 : 0.084) * a.hit +
          0.302 * a.shift +
          0.017 * a.wave +
          0.131 * a.block -
          0.104 * a.fall +
          0.353 * a.calm)
      n.rotation.z = d * 0.204 * a.hurt
    })
    for (let j = 0; j < 3; j++) {
      const y = 1.128 + d * (0.25 + j * 0.236)
      w.rod([-0.693, y, 0], [0.691, y, 0], 0.144, j % 2 ? 0x43667a : 0x3f837e, F.Enamel, 8)
      w.rod([-0.694, y + 0.121, 0.097], [0.696, y + 0.121, 0.097], 0.027, brass)
      for (let i = 0; i < 7; i++) w.pin([-0.588 + i * 0.192, y, 0.147], 0.021)
    }
    for (let j = -2; j <= 2; j++) {
      const x = 0.241 * j
      w.relief(
        edge,
        [
          [x, 1.126 + d * 0.294, 0.109, 0.098],
          [x, 1.143 + d * 0.171, 0.162, 0.071],
          [x, 1.118 + d * 0.059, 0.193, 0.006]
        ],
        0.728
      )
    }
    if (d === 1) w.socket('Tip', port, [0, 1.19, 0.193])
    w.bone = 'Root'
  }
  w.pivot('Head', 'Root', [0, 2.118, 0], (n, a) => {
    n.rotation.x = 0.169 * a.wind - 0.197 * a.hit + 0.206 * a.hurt
    n.position.y -= 0.156 * a.fall
  })
  w.relief(
    enamel,
    [
      [-1.306, 2.534, -0.039, 0.076],
      [-0.941, 2.193, 0, 0.206],
      [0, 2.173, 0, 0.29],
      [0.929, 2.193, 0, 0.207],
      [1.306, 2.534, -0.039, 0.076]
    ],
    1,
    F.Enamel
  )
  w.socket('Hit', 'Head', [0, 2.237, 0.36])
  for (const d of sides) {
    w.pivot('Signal' + d, 'Head', [0.711 * d, 2.231, 0], (n, a) => {
      n.scale.setScalar(1 + (a.flag('echo') ? 0.414 : 0.116) * a.hit + 0.12 * a.wave * d)
    })
    lamp(w, [0.711 * d, 2.434, 0.066], 0.143, d > 0 ? glow : 0xff8b4b)
  }
  w.pivot('Iris', 'Head', [0, 2.222, 0.252], (n, a) => {
    n.rotation.z = 0.52 * a.clock + tau * a.turn + 0.93 * a.wind + 0.711 * a.block
  })
  gear(w, [0, 2.222, 0.265], 0.53, false, bronze, 18)
  return w.build(1.103)
}

export function drum(w: Rig) {
  for (const d of sides) {
    foot(w, 0.617 * d, 0, 0.377, leather)
    w.rod([d * 0.636, 0.142, 0], [d * 0.984, 1.622, 0], 0.114, bronze)
    w.rope([0.671 * d, 0.241, 0], [-0.569 * d, 0.861, -0.226], 0.061)
  }
  w.pivot('BodyCore', 'Root', [0, 1.478, 0], (n, a) => {
    n.rotation.set(
      -0.183 * a.wind + 0.143 * a.hit - 0.19 * a.hurt,
      0.224 * a.wave + 0.431 * a.shift,
      0.18 * a.hurt + 0.272 * a.fall
    )
    n.position.y -= 0.122 * a.block + 0.231 * a.fall
  })
  w.socket('Hit', 'BodyCore', [0, 1.478, 0.482])
  w.rod([0, 1.478, -0.424], [0, 1.478, 0.424], 0.874, red, F.Enamel, w.res(42, 21))
  for (const d of sides) {
    w.ring(brass, F.Brass, [0, 1.478, 0.404 * d], 0.881, 0.879, 0.071)
    w.rod([0, 1.478, 0.419 * d], [0, 1.478, 0.437 * d], 0.817, linen, F.Hide, w.res(48, 26))
    for (let i = 0; i < 20; i++) {
      const a = (i * tau) / 20
      const pt = (offset: number, z: number): Point => [
        0.886 * sin(a + offset),
        1.478 + 0.886 * cos(a + offset),
        z
      ]
      w.pin([0.762 * sin(a), 1.478 + 0.762 * cos(a), 0.441 * d], 0.033, bronze)
      w.line(brass, F.Wool, [pt(0, 0.366 * d), pt(0.157, 0)], 0.018)
    }
  }
  w.pivot('Echo', 'BodyCore', [0, 1.478, 0.439], (n, a) => {
    n.rotation.z = 0.138 * a.clock + tau * a.turn - 0.546 * a.wind
    n.scale.setScalar(1 + 0.146 * a.bounce - 0.244 * a.block - 0.087 * a.hurt)
  })
  for (let i = 0; i < 3; i++) {
    const a = (i * tau) / 3,
      x = sin(a),
      y = cos(a)
    w.ring(i === 0 ? red : enamel, F.Brass, [0.307 * x, 1.478 + 0.307 * y, 0.455], 0.293, 0.29, 0.035)
    gear(w, [0.344 * x, 1.478 + 0.344 * y, 0.468], 0.211, false, bronze, 10)
  }
  w.pin([0, 1.478, 0.548], 0.147, glow)
  for (let i = 0; i < 3; i++) {
    const a = (tau * i) / 3
    w.relief(
      bronze,
      [
        [0.062 * sin(a + 0.091), 1.478 + 0.062 * cos(a + 0.091), 0.549, 0.039],
        [0.351 * sin(a + 0.94), 1.478 + 0.351 * cos(a + 0.94), 0.479, 0.061],
        [0.652 * sin(a + 0.237), 1.478 + 0.652 * cos(a + 0.237), 0.452, 0.018]
      ],
      0.521
    )
  }
  w.bone = 'BodyCore'
  w.ring(bronze, F.Brass, [0, 1.478, 0.446], 0.697, 0.697, 0.017)
  for (let i = 0; i < 36; i++) {
    const a = (tau * i) / 36
    w.rod(
      [0.666 * sin(a), 1.478 + 0.666 * cos(a), 0.45],
      [0.721 * sin(a), 1.478 + 0.721 * cos(a), 0.45],
      i % 3 ? 0.008 : 0.017,
      i % 3 ? brass : leather
    )
  }
  for (const d of sides) {
    w.bone = 'BodyCore'
    const x = d * 0.989,
      y = 1.439
    w.rod([x * 0.812, y, 0], [x, y, 0], 0.208, bronze)
    w.rod([x, y, -0.136], [x, y, 0.768], 0.139, enamel, F.Enamel)
    w.rod([x, y, 0.382], [x, y, 0.512], 0.189, edge, F.Brass)
    w.pivot('Pinion' + d, 'BodyCore', [x, y, 0.157], (n, a) => {
      n.rotation.z = d * (0.207 * a.clock + 0.526 * a.wind - 1.114 * a.hit + 0.143 * a.block)
    })
    gear(w, [x, 1.213, 0.368], 0.232)
    w.pivot('Hammer' + d, 'BodyCore', [x, y, 0.689], (n, a) => {
      n.rotation.set(
        -0.102 * a.wave + 0.217 * a.hurt,
        d * (0.329 * a.wind + 0.115 * a.hit + 0.431 * a.calm),
        d * (-0.613 * a.wind + 0.993 * a.hit + 0.343 * a.block - 0.614 * a.calm - 0.49 * a.fall)
      )
      n.position.y += (a.flag('rock') ? 0.24 : a.flag('crosswind') ? -0.171 : 0) * a.hit
    })
    gear(w, [x, y, 0.626], 0.292, false, brass, 12)
    w.rod([x, y, 0.724], [x + d * 0.156, 2.196, 0.712], 0.078, leather, F.Hide)
    w.rod([x - d * 0.091, y, 0.668], [x + 0.031 * d, 1.936, 0.668], 0.037, brass)
    w.rod([x + d * 0.097, 1.893, 0.722], [x + 0.121 * d, 2.017, 0.722], 0.119, bronze)
    const hx = x + 0.145 * d
    w.rod([hx, 2.158, 0.461], [hx, 2.158, 0.922], 0.155, bronze)
    w.rod([hx, 2.158, 0.712], [hx, 2.158, 0.874], 0.191, enamel, F.Enamel)
    w.rod([hx, 2.158, 0.447], [hx, 2.158, 0.638], 0.193, red, F.Wool)
    w.ring(edge, F.Brass, [hx, 2.158, 0.664], 0.167, 0.166, 0.036)
    w.ring(edge, F.Brass, [hx, 2.158, 0.877], 0.17, 0.174, 0.026)
    w.pin([hx, 2.158, 0.924], 0.066)
    if (d === 1) w.socket('Tip', 'Hammer1', [hx, 2.158, 0.447])
  }
  return w.build(1.175)
}

export function frost(w: Rig) {
  for (const d of sides) {
    w.relief(iron, [
      [d * 0.317, 0.162, -0.696, 0.074],
      [d * 0.317, 0.084, 0.111, 0.087],
      [d * 0.317, 0.147, 0.567, 0.081],
      [d * 0.317, 0.368, 0.761, 0.031]
    ])
    w.rod([d * 0.318, 0.133, 0.309], [0, 0.924, 0], 0.073, leather, F.Hide)
    w.rod([d * 0.318, 0.134, -0.491], [0, 0.819, 0.014], 0.074, leather, F.Hide)
  }
  w.rod([0, 0.128, 0.041], [0, 0.917, 0], 0.157, bronze)
  w.rod([-0.501, 0.627, 0.036], [0.51, 0.627, 0.036], 0.129, enamel, F.Enamel)
  for (const d of sides) {
    gear(w, [0.449 * d, 0.634, 0.037], 0.218, true, brass, 11)
    w.rod([d * 0.451, 0.578, 0.023], [d * 0.302, 0.113, 0.314], 0.041, brass)
    w.rope([d * 0.447, 0.598, 0.007], [d * 0.294, 0.137, -0.552], 0.029)
  }
  w.pivot('Brake', 'Root', [0, 0.628, 0.162], (n, a) => {
    n.rotation.z = -0.57 * a.wind + 0.77 * a.hit - 0.362 * a.block
  })
  gear(w, [0, 0.64, 0.229], 0.284)
  w.rod([0, 0.641, 0.319], [0.348, 0.736, 0.318], 0.047, iron)
  w.pin([0.348, 0.736, 0.352], 0.071, red)
  w.pivot('Mast', 'Root', [0, 0.741, 0], (n, a) => {
    n.rotation.z = -0.19 + 0.194 * a.wind - 0.27 * a.hit + 0.361 * a.hurt - 0.475 * a.fall + 0.161 * a.calm
    n.rotation.x = 0.062 * a.wave - 0.18 * a.block
  })
  w.rod([0, 0.671, 0], [0, 2.471, 0], 0.106, enamel, F.Enamel)
  w.rod([-0.682, 2.233, 0], [0.808, 2.233, 0], 0.096, leather, F.Hide)
  for (const y of [1.041, 1.253, 1.475, 2.314]) w.band(brass, [0, y, 0], 0.113, 0.113, 0.027)
  for (let j = 0; j < 5; j++) {
    const x = -0.472 + 0.27 * j
    w.relief(
      0xbfe9fc,
      [
        [x, 2.312, 0.011, 0.123],
        [x, 2.179, 0.069, 0.082],
        [x, 2.038 - 0.21 * sin(j) ** 2, 0.132, 0.003]
      ],
      0.791,
      F.Enamel
    )
  }
  w.pivot('Light', 'Mast', [0.538, 2.207, 0.023], (n, a) => {
    n.rotation.z = 0.24 + 0.217 * a.wave + 0.637 * a.wind - 0.44 * a.hit + 0.41 * a.hurt
    n.position.y += (a.flag('snow') ? -0.246 : 0.163) * a.hit + 0.268 * a.shift
  })
  lamp(w, [0.537, 1.665, 0.022], 0.269, 0xff8731)
  w.rope([0.533, 2.241, 0.021], [0.533, 2.031, 0.012], 0.043)
  w.band(iron, [0.537, 1.665, 0.022], 0.269, 0.273, 0.021)
  for (let j = 0; j < 8; j++) {
    const a = (j * tau) / 8
    w.relief(brass, [
      [0.537 + 0.216 * sin(a), 1.298, 0.023 + 0.216 * cos(a), 0.024],
      [0.537 + 0.269 * sin(a), 1.604, 0.023 + 0.26 * cos(a), 0.037],
      [0.537 + 0.253 * sin(a), 1.734, 0.023 + 0.251 * cos(a), 0.002]
    ])
  }
  w.pin([0.537, 1.239, 0.021], 0.088, bronze)
  w.socket('Hit', 'Light', [0.535, 1.662, 0.297])
  w.pivot('Flag', 'Mast', [0, 2.109, 0], (n, a) => {
    n.rotation.x = 0.19 * a.wave + 0.67 * a.wind + 0.54 * a.hit
    n.scale.x = a.flag('ice') ? 1 - 0.46 * a.hit : 1
  })
  w.surface(
    red,
    F.Wool,
    w.res(24, 12),
    w.res(14, 8),
    (u, v) => ({
      p: [-0.81 * u, 2.127 - v * (0.582 - 0.213 * sin(u * 2.23)), 0.126 + 0.143 * sin(u * 9 - v * 2)],
      color: v > 0.734 && v < 0.91 ? linen : red
    }),
    false
  )
  for (let j = 0; j < 5; j++) {
    const x = -0.036 - 0.15 * j
    w.pin([x, 2.101, 0.156 + 0.139 * sin(-10 * x)], 0.028)
  }
  w.rope([0.055, 2.228, 0.142], [-0.74, 2.142, 0.192], 0.022)
  w.socket('Tip', 'Flag', [-0.83, 1.855, 0.147])
  return w.build()
}
