import { Finish as F, tau, cos, sin, sides, range, type Point } from '../sculpt'
import { Rig, edge, iron, brass, bronze, red, linen, enamel, leather } from './rig'
import { foot, gear, hook, lamp, spool } from './hardware'

export function riveter(w: Rig) {
  const right = w.lookId === 'ridgeRivets1',
    c = right ? red : enamel
  for (const d of sides) {
    for (const j of sides) foot(w, d * 0.46, j * 0.319, 0.241)
    w.rod([0.46 * d, 0.209, -0.471], [d * 0.46, 0.209, 0.515], 0.124, bronze)
    w.rod([d * 0.462, 0.231, -0.295], [d * 0.362, 1.143, -0.286], 0.113, c)
    w.rod([d * 0.46, 0.231, 0.415], [d * 0.361, 0.576, -0.213], 0.088, iron)
    w.pivot('Lever' + d, 'Root', [0.45 * d, 0.554, -0.29], (n, a) => {
      n.rotation.x = 0.938 * a.block + 0.352 * a.hurt - 0.46 * a.wind + 0.28 * a.hit
    })
    w.rod([0.462 * d, 0.554, -0.29], [d * 0.81, 1.049, 0.14], 0.039, brass, F.Brass)
    w.oval(red, F.Enamel, [0.81 * d, 1.049, 0.14], [0.106, 0.096, 0.099])
    w.bone = 'Root'
  }
  w.pivot('Motor', 'Root', [0, 0.68, -0.286], (n, a) => {
    n.rotation.set(
      -0.118 * a.wind + 0.156 * a.hit + 0.057 * a.block * sin(a.p * 41),
      0.122 * a.hurt,
      0.17 * a.hurt + 0.442 * a.fall + 0.27 * a.shift
    )
    n.position.y += 0.012 * a.wave - 0.168 * a.fall
  })
  w.rod([-0.463, 0.943, -0.289], [0.463, 0.943, -0.289], 0.419, c, F.Enamel, w.res(26, 14))
  for (const d of sides) {
    for (const x of [0.267, 0.387]) {
      const p = (a: number): Point => [d * x, 0.943 + 0.427 * cos(a), -0.289 + 0.427 * sin(a)]
      w.line(
        brass,
        F.Brass,
        range(24).map((i) => p((tau * i) / 23)),
        0.026
      )
      for (let j = 0; j < 8; j++) w.pin(p((tau * j) / 8), 0.031)
    }
    w.rod([0.18 * d, 1.352, -0.227], [0.18 * d, 1.396, -0.231], 0.066, bronze)
    w.pin([d * 0.18, 1.396, -0.227], 0.047)
  }
  if (!right) {
    w.rod([-0.239, 1.371, -0.143], [0.239, 1.371, -0.143], 0.044, iron)
    w.pin([0, 1.366, -0.143], 0.082, red)
  }
  w.socket('Hit', 'Motor', [0, 1.119, 0.158])
  w.pivot('Cam', 'Motor', [0, 0.94, -0.285], (n, a) => {
    n.rotation.x = tau * a.turn + 0.608 * a.wind + 0.217 * a.wave + 0.22 * a.hurt
  })
  for (const d of sides) {
    gear(w, [0.502 * d, right ? 0.998 : 0.943, -0.29], right ? 0.423 : 0.294, true)
    w.rod([d * 0.591, 1.092, -0.193], [d * 0.649, 1.092, -0.193], 0.064, iron)
  }
  w.bone = 'Motor'
  if (right) {
    w.rod([0, 1, -0.33], [0, 1.631, -0.367], 0.134, iron)
    w.relief(
      iron,
      [
        [0, 1.481, -0.343, 0.111],
        [0, 1.71, -0.324, 0.174],
        [0, 1.767, -0.64, 0.112]
      ],
      1,
      F.Enamel
    )
    w.rod([0, 1.752, -0.575], [0, 1.785, -0.695], 0.142, brass)
  }
  const rails = right ? [0] : sides
  for (const d of rails) {
    const x = 0.205 * d
    w.bone = 'Motor'
    w.rod([x, 0.873, 0.021], [x, 0.873, 0.64], right ? 0.188 : 0.103, iron, F.Enamel)
    w.pivot('Spring' + d, 'Motor', [x, 0.873, 0.108], (n, a) => {
      n.scale.z = 1 - 0.49 * a.wind + 0.886 * a.hit - 0.426 * a.block
    })
    const r = right ? 0.223 : 0.127
    w.line(
      brass,
      F.Brass,
      range(79).map((i) => [x + r * sin(0.473 * i), 0.873 + r * cos(0.473 * i), 0.123 + i * 0.00687]),
      0.021,
      1,
      w.res(7, 4)
    )
  }
  w.pivot('Ram', 'Motor', [0, 0.873, 0.444], (n, a) => {
    const pry = a.flag('pry')
    n.position.z += -0.221 * a.wind + 0.456 * a.hit - 0.217 * a.block - 0.179 * a.calm
    n.rotation.x = pry ? 0.309 * a.wind - 0.312 * a.hit : 0.073 * a.hit
    n.position.y += pry ? 0.118 * a.bounce : 0
  })
  for (const d of rails)
    w.rod([0.205 * d, 0.873, 0.174], [0.205 * d, 0.873, 0.817], right ? 0.134 : 0.085, edge, F.Brass)
  w.rod([-0.318, 0.873, 0.783], [0.318, 0.873, 0.783], 0.129, c)
  if (right) {
    w.pivot('Hook', 'Ram', [0, 0.879, 0.831], (n, a) => {
      n.rotation.z = -0.56 * a.wind + 0.649 * a.hit
    })
    hook(w, [0, 0.771, 0.854], 0.42)
    w.socket('Tip', 'Hook', [0.267, 0.554, 0.854])
  } else
    for (const d of sides) {
      w.pivot('Jaw' + d, 'Ram', [d * 0.241, 0.869, 0.799], (n, a) => {
        n.rotation.z = d * (0.593 * a.wind - 0.296 * a.hit + 0.082 * a.wave)
      })
      w.relief(
        c,
        [
          [d * 0.21, 0.873, 0.745, 0.131],
          [d * 0.309, 0.63, 0.952, 0.162],
          [d * 0.273, 0.33, 1.081, 0.127],
          [d * 0.067, 0.264, 1.073, 0.029]
        ],
        0.887,
        F.Enamel
      )
      w.rod([d * 0.197, 0.883, 0.904], [d * 0.198, 0.898, 0.971], 0.091, brass)
      w.pin([d * 0.199, 0.899, 0.988], 0.052)
      w.relief(brass, [
        [d * 0.238, 0.834, 0.931, 0.014],
        [d * 0.303, 0.634, 1.105, 0.029],
        [d * 0.251, 0.362, 1.208, 0.012]
      ])
      for (let j = 0; j < 3; j++)
        w.rod([d * 0.279, 0.351 + 0.061 * j, 1.074], [d * 0.108, 0.361 + 0.06 * j, 1.074], 0.029, brass)
      if (d === 1) w.socket('Tip', 'Jaw1', [0.118, 0.342, 1.079])
    }
  return w.build()
}

export function harbor(w: Rig) {
  const buoy = w.kind === 'winchBuoy'
  w.pivot('Hull', 'Root', [0, 0.362, 0], (n, a) => {
    n.rotation.set(
      (a.flag('bowWave') ? 0.32 : a.flag('sternWave') ? -0.32 : 0.084) * a.hit + 0.118 * a.hurt,
      0.296 * a.wind,
      0.036 * a.wave + 0.207 * a.block - 0.19 * a.shift + 0.319 * a.fall
    )
    n.position.y += 0.034 * a.wave + 0.117 * a.wind + 0.092 * a.hit
  })
  if (buoy) {
    w.loft(
      red,
      F.Enamel,
      [
        [0, 0.035, 0, 0.381, 0.383],
        [0, 0.173, 0, 0.861, 0.878],
        [0, 0.293, 0, 1.017, 1.017],
        [0, 0.444, 0, 0.981, 0.982],
        [0, 0.616, 0, 0.661, 0.658],
        [0, 0.636, 0, 0.051, 0.053]
      ],
      0,
      w.res(34, 19)
    )
    w.band(linen, [0, 0.333, 0], 1.013, 1.016, 0.087, F.Wool)
    for (let j = 0; j < 8; j++) {
      const x = sin((tau * j) / 8),
        z = cos((tau * j) / 8)
      w.relief(iron, [
        [0.548 * x, 0.612, 0.548 * z, 0.06],
        [0.955 * x, 0.486, 0.955 * z, 0.063],
        [1.102 * x, 0.317, 1.102 * z, 0.046],
        [0.893 * x, 0.146, 0.893 * z, 0.034]
      ])
    }
    w.rod([0, 0.518, -0.217], [0, 2.173, -0.228], 0.149, bronze)
    w.rod([-0.439, 1.761, -0.228], [0.439, 1.761, -0.228], 0.071, brass)
    lamp(w, [0, 2.177, -0.223], 0.219, 0xff8729)
  } else {
    for (const d of sides) {
      w.rod([d * 0.731, 0.149, -0.684], [d * 0.731, 0.149, 0.674], 0.171, leather, F.Hide, 8)
      w.relief(
        enamel,
        [
          [d * 0.714, 0.195, -0.488, 0.164],
          [d * 0.672, 0.848, 0.048, 0.183],
          [d * 0.71, 0.112, 0.621, 0.138]
        ],
        0.928,
        F.Enamel
      )
      for (const j of sides)
        w.rod([d * 0.724, 0.131, 0.593 * j], [d * 0.767, 0.613, 0.597 * j], 0.068, bronze)
    }
    w.rod([-0.911, 0.201, 0.516], [0.913, 0.204, 0.514], 0.129, brass)
    w.rod([-0.911, 0.201, -0.516], [0.913, 0.204, -0.514], 0.129, brass)
  }
  const y = buoy ? 1.141 : 0.964
  for (const d of sides) {
    const x = (buoy ? 0.549 : 0.713) * d
    w.rod([x, 0.379, 0.091], [x, y, 0.091], 0.117, enamel, F.Enamel)
  }
  for (const d of sides) {
    const x = d * (buoy ? 0.647 : 0.827)
    w.relief(
      bronze,
      [
        [x, 0.143, -0.047, 0.102],
        [x, 0.41, 0.484, 0.133],
        [x, y, 0.112, 0.126]
      ],
      1,
      F.Bronze
    )
    w.rod([x, y, 0.112], [x + d * 0.099, y, 0.112], 0.226, enamel, F.Enamel)
    const p = (a: number): Point => [x + d * 0.117, y + 0.179 * cos(a), 0.112 + 0.179 * sin(a)]
    w.line(
      brass,
      F.Brass,
      range(19).map((i) => p((tau * i) / 18)),
      0.029
    )
    for (let i = 0; i < 8; i++) w.pin(p((i * tau) / 8), 0.026)
    w.rod([x + 0.088 * d, y, 0.112], [x + 0.149 * d, y, 0.112], 0.081, brass, F.Brass, 6)
    w.pivot('Pawl' + d, 'Hull', [x, y - 0.486, 0.518], (n, a) => {
      n.rotation.x =
        0.517 * a.wind - 0.219 * a.hit + 0.116 * sin(49 * a.p) * a.hit + 0.374 * a.shift - 0.328 * a.block
    })
    w.relief(
      red,
      [
        [x, y - 0.639, 0.492, 0.042],
        [x, y - 0.483, 0.513, 0.106],
        [x - d * 0.089, y - 0.281, 0.553, 0.07],
        [x - d * 0.133, y - 0.233, 0.497, 0.025]
      ],
      1,
      F.Enamel
    )
    w.pin([x, y - 0.487, 0.616], 0.047)
    w.bone = 'Hull'
  }
  w.socket('Hit', 'Hull', [0, y, 0.652])
  w.pivot('Barrel', 'Hull', [0, y, 0.113], (n, a) => {
    n.rotation.x =
      (a.flag('rewind', 'unwind') ? -1 : 1) * tau * a.turn +
      0.429 * a.wind -
      0.381 * a.hurt +
      0.066 * a.wave -
      0.59 * a.block
  })
  spool(w, [0, y, 0.113], buoy ? 0.489 : 0.684, buoy ? 0.868 : 1.203)
  if (!buoy) {
    for (let j = 0; j < 8; j++) {
      const angle = (tau * j) / 8
      const p = (r: number): Point => [0.823, y + r * cos(angle), 0.113 + r * sin(angle)]
      w.rod(p(0.583), p(0.889), 0.058, bronze)
      w.pin(p(0.901), 0.092)
    }
    w.bone = 'Hull'
    w.rod([-0.758, 0.831, -0.267], [-0.751, 1.982, -0.543], 0.076, bronze)
    w.surface(
      red,
      F.Wool,
      14,
      7,
      (u, v) => ({ p: [-0.74 + u * 0.594, 1.969 - 0.369 * v - 0.104 * u * u, -0.539 + 0.074 * sin(9 * u)] }),
      false
    )
  }
  w.pivot('Tow', 'Hull', [0, y + 0.283, 0.361], (n, a) => {
    n.rotation.x = -0.813 * a.wind + 0.273 * a.block - 0.371 * a.fall
    n.position.z += (a.flag('hook', 'crash') ? 0.862 : 0.237) * a.hit
    n.rotation.z = 0.422 * a.hurt - 0.739 * a.calm
  })
  const path: Point[] = [
    [0, y + 0.284, 0.386],
    [0, y + 0.166, 0.694],
    [0, y - 0.164, buoy ? 1.209 : 0.97]
  ]
  w.sweep(
    linen,
    F.Wool,
    path.map((pt) => [...pt, 0.058]),
    w.res(11, 6),
    5,
    1,
    [1, 0, 0],
    (t) => ['Hull', 'Tow', Math.min(1, t * 2)]
  )
  hook(w, [0, y - 0.25, buoy ? 1.209 : 0.97], 0.352)
  w.socket('Tip', 'Tow', [0.232, y - 0.423, buoy ? 1.209 : 0.97])
  return w.build(buoy ? 1.047 : 1.276)
}

export function crane(w: Rig) {
  const arm = w.kind === 'craneArm',
    pulley = w.kind === 'pulley'
  const r = arm ? 0.594 : pulley ? 0.483 : 0.449
  for (const d of sides) {
    foot(w, d * r, 0, 0.296, leather)
    w.rod([d * r, 0.191, 0], [d * r * 0.528, 1.881, -0.139], 0.117, leather, F.Hide, 9)
    for (let i = 0; i < 4; i++) {
      const y = 0.416 + 0.342 * i
      w.band(
        i % 2 ? brass : bronze,
        [d * r * (1 - (y - 0.191) * 0.28), y, -0.082 * (y - 0.191)],
        0.119,
        0.121,
        0.024
      )
    }
    w.rod([d * 0.637, 1.812, -0.131], [d * 0.744, 1.812, -0.131], 0.179, brass)
    w.pin([d * 0.742, 1.812, -0.131], 0.072, iron)
    w.rod([d * r * 0.73, 0.861, -0.012], [d * r, 0, -0.634], 0.074, bronze)
    w.rope([d * r * 0.823, 0.676, -0.179], [0, 1.763, -0.211], 0.049)
  }
  w.rod([-0.718, 1.812, -0.131], [0.722, 1.812, -0.131], 0.154, leather, F.Hide, 9)
  for (let j = -1; j <= 1; j++)
    w.rod([0.168 * j - 0.05, 1.817, -0.123], [0.168 * j + 0.05, 1.817, -0.123], 0.172, brass)
  w.pivot('Hub', 'Root', [0, 1.534, 0.044], (n, a) => {
    n.rotation.z = 0.154 * a.hurt + 0.036 * a.wave + 0.12 * a.block + 0.448 * a.fall
    n.rotation.x = 0.187 * a.hit - 0.176 * a.wind - 0.177 * a.calm
  })
  w.socket('Hit', 'Hub', [0, 1.52, 0.331])
  w.rod([0, 1.514, -0.19], [0, 1.514, 0.238], 0.182, iron)
  if (pulley) {
    w.pivot('Wheel', 'Hub', [0, 1.376, 0.177], (n, a) => {
      n.rotation.z =
        -tau * a.turn + 0.931 * a.wind - 0.589 * a.shift + (a.flag('jam') ? 0.129 * sin(61 * a.p) * a.hit : 0)
    })
    for (const z of [0.128, 0.343]) gear(w, [0, 1.376, z], 0.634)
    w.ring(linen, F.Wool, [0, 1.376, 0.231], 0.598, 0.598, 0.068)
    w.bone = 'Hub'
    for (const d of sides) w.rope([d * 0.611, 1.371, 0.231], [d * 0.611, 0.276, 0.244], 0.061)
    w.pivot('Pawl', 'Hub', [-0.524, 0.61, 0.31], (n, a) => {
      n.rotation.z = 0.646 * a.wind - 1.09 * a.hit - 0.419 * a.block
    })
    w.relief(
      red,
      [
        [-0.621, 0.526, 0.343, 0.146],
        [-0.434, 0.612, 0.345, 0.113],
        [-0.367, 0.929, 0.357, 0.044]
      ],
      0.609,
      F.Enamel
    )
    w.socket('Tip', 'Pawl', [-0.367, 0.926, 0.357])
  } else {
    w.pivot('Boom', 'Hub', [0, 1.514, 0.187], (n, a) => {
      n.rotation.z = 0.189 + 0.519 * a.wind - (a.flag('lowSweep') ? 0.432 : 0.961) * a.hit + 0.219 * a.block
      n.rotation.y = 0.783 * a.wind - 1.096 * a.hit - 0.242 * a.shift
      n.rotation.x = a.flag('highSweep') ? -0.716 * a.hit : a.flag('lowSweep') ? 0.302 * a.hit : 0
    })
    gear(w, [0, 1.528, 0.203], 0.263)
    if (arm) {
      w.rod([-0.93, 1.987, 0.247], [1.156, 0.973, 0.261], 0.161, leather, F.Hide, 8)
      for (let j = 0; j < 8; j++) {
        const x = -0.794 + j * 0.246
        w.pin([x, 1.534 - 0.486 * x, 0.41], 0.042, brass)
      }
      w.line(
        brass,
        F.Brass,
        [
          [-0.851, 2.042, 0.336],
          [1.022, 1.132, 0.341]
        ],
        0.026
      )
      w.rod([0.646, 1.224, 0.151], [0.646, 1.224, 0.481], 0.119, bronze)
      w.pin([0.646, 1.224, 0.489], 0.058)
      w.rod([-0.95, 1.82, 0.252], [-0.941, 2.183, 0.269], 0.211, bronze)
      w.rope([-0.891, 2.061, 0.217], [0.836, 1.419, 0.223], 0.036)
      w.rod([0.843, 1.445, 0.226], [1.18, 0.667, 0.277], 0.146, brass)
      w.pivot('Maul', 'Boom', [1.067, 0.945, 0.259], (n, a) => {
        n.rotation.x = -0.587 * a.wind + 0.46 * a.hit
      })
      w.rod([1.054, 0.817, 0.138], [1.054, 0.843, 0.826], 0.204, iron)
      w.ring(edge, F.Brass, [1.054, 0.846, 0.821], 0.183, 0.179, 0.034)
      w.socket('Tip', 'Maul', [1.054, 0.846, 0.827])
    } else {
      w.pivot('Hook', 'Boom', [0, 1.529, 0.245], (n, a) => {
        n.rotation.x = -0.731 * a.hit - 0.141 * a.wave
        n.rotation.z = a.flag('slice') ? 0.918 * a.hit : -0.386 * a.hit
      })
      w.rope([0, 1.529, 0.261], [0, 0.82, 0.263], 0.057)
      hook(w, [0, 0.696, 0.288], 0.426)
      w.socket('Tip', 'Hook', [0.302, 0.439, 0.278])
      for (const d of sides) {
        w.bone = 'Root'
        w.rope([d * 0.59, 1.814, -0.083], [d * 0.59, 1.571, -0.087], 0.024)
        w.pivot('Bell' + d, 'Root', [0.59 * d, 1.571, -0.087], (n, a) => {
          n.rotation.z = 0.263 * a.wave + d * (0.472 * a.hit + 0.263 * a.hurt)
        })
        w.loft(bronze, F.Bronze, [
          [d * 0.59, 1.029, 0, 0.239, 0.231],
          [d * 0.59, 1.132, 0, 0.177, 0.163],
          [d * 0.59, 1.421, 0, 0.156, 0.157],
          [d * 0.59, 1.578, -0.083, 0.041, 0.05]
        ])
        w.band(edge, [d * 0.59, 1.041, 0], 0.234, 0.233, 0.028)
        w.pin([d * 0.59, 1.031, 0], 0.097)
      }
    }
  }
  return w.build(arm ? 0.961 : 1)
}
