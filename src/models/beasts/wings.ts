import { Finish as F, cos, sin, tau, sides, range, type Point } from '../sculpt'
import { Rig, glow, linen, brass, red } from './rig'

export function bird(w: Rig) {
  const chick = w.lookId === 'chick',
    fork = w.lookId === 'ridgeBirds1',
    white = 0xfff8e4,
    blue = 0x50869f
  w.pivot('Breast', 'Root', [0, 0.726, 0], (n, a) => {
    n.position.y +=
      0.013 * (1 + a.wave) + 0.561 * a.wind + (a.flag('peck') ? 0.041 : 0.201) * a.hit - 0.239 * a.fall
    n.rotation.set(
      -0.28 * a.wind + (a.flag('peck') ? 0.602 : 0.388) * a.hit - 0.21 * a.hurt,
      0.315 * a.hurt + 0.613 * a.shift,
      0.24 * a.fall - 0.28 * a.block
    )
  })
  w.loft(
    white,
    F.Wool,
    [
      [0, 0.285, 0.061, 0.065, 0.086],
      [0, 0.431, 0.081, 0.32, 0.331],
      [0, 0.682, 0, 0.47, 0.551],
      [0, 0.931, -0.042, 0.413, 0.433],
      [0, 1.051, 0.04, 0.243, 0.267],
      [0, 1.124, 0.191, 0.105, 0.084]
    ],
    0.013,
    w.res(32, 16),
    2
  )
  w.pivot('Tail', 'Breast', [0, 0.831, -0.328], (n, a) => {
    n.rotation.x = 0.342 * a.hit - 0.21 * a.wind
  })
  for (let j = -3; j <= 3; j++) {
    const l = fork ? 0.81 + 0.26 * Math.abs(j) : 0.964 - 0.04 * Math.abs(j)
    w.relief(
      j % 2 ? blue : 0xb8d5de,
      [
        [0.026 * j, 0.787, -0.36, 0.095],
        [0.081 * j, 0.848, -0.677, 0.171],
        [0.144 * j, 0.886 + 0.139 * l, -l, 0.004]
      ],
      0.276,
      F.Hair
    )
  }
  for (const d of sides) {
    w.pivot('Wing' + d, 'Breast', [0.312 * d, 0.843, 0.125], (n, a) => {
      n.rotation.z =
        d *
        (0.12 * a.wave +
          (1.414 + 0.27 * sin(a.clock * 8)) * a.wind +
          (a.flag('dive') ? -0.14 : 0.78) * a.hit -
          0.35 * a.fall +
          0.26 * a.hurt)
      n.rotation.y = d * (0.14 * a.block + 0.48 * a.wind)
    })
    const wing = chick ? 0.439 : 1
    w.relief(
      white,
      [
        [d * 0.266, 0.852, 0.116, 0.133],
        [d * 0.492, 0.737, 0.121, 0.206],
        [d * 0.577, 0.55, -0.198, 0.141],
        [d * 0.597, 0.47, -0.361, 0.004]
      ],
      0.95,
      F.Wool
    )
    for (let j = 0; j < 10; j++) {
      const t = j / 10,
        tip: Point = [
          d * (0.416 + 0.539 * wing * (1 - t)),
          0.261 + 0.121 * t,
          0.257 - wing * (1.259 - 0.989 * t)
        ]
      w.relief(
        blue,
        [
          [0.32 * d, 0.835, 0.122, 0.064],
          [0.594 * d, 0.69, 0.22 - 0.645 * (1 - t), 0.108],
          [...tip, 0.008]
        ],
        0.353,
        F.Silk,
        [0, 0, 1]
      )
      if (w.near)
        w.line(
          linen,
          F.Wool,
          [[0.41 * d, 0.797, 0.067], [0.645 * d, 0.68, 0.22 - 0.644 * (1 - t)], tip],
          0.007,
          3
        )
    }
    for (let j = 0; j < (chick ? 11 : 6); j++) {
      const t = j * 0.113
      w.relief(
        j % 3 ? white : 0xc1dce4,
        [
          [0.302 * d, 0.946, 0.167, 0.109],
          [0.536 * d, 0.779, 0.228 - t * 0.551, 0.122],
          [0.68 * d, 0.453 + 0.156 * t, 0.18 - t, 0.012]
        ],
        0.59,
        F.Hair,
        [0, 0, 1]
      )
    }
    w.pivot('Foot' + d, 'Breast', [0.161 * d, 0.359, 0], (n, a) => {
      n.rotation.x = 1.171 * a.wind - 0.216 * a.hit + 0.425 * a.fall
    })
    w.rod([0.161 * d, 0.433, 0], [0.193 * d, 0.091, 0.06], 0.046, brass, F.Scale)
    w.band(red, [0.181 * d, 0.215, 0.04], 0.056, 0.054, 0.03, F.Hide)
    for (let k = -1; k <= 1; k++)
      w.relief(
        brass,
        [
          [0.193 * d, 0.123, 0.057, 0.054],
          [0.196 * d + 0.066 * k, 0.06, 0.173, 0.035],
          [0.19 * d + 0.116 * k, 0.011, 0.241, 0.006]
        ],
        1,
        F.Scale
      )
  }
  if (chick) {
    w.bone = 'Foot1'
    w.band(linen, [0.19, 0.157, 0.044], 0.091, 0.086, 0.021, F.Wool)
    w.rope([0.211, 0.162, 0.127], [0.331, 0.089, 0.237], 0.033)
    w.pivot('Clip', 'Foot1', [0.331, 0.089, 0.237], (n, a) => {
      n.rotation.z = -1.01 * a.calm
      n.position.x += 0.195 * a.calm
    })
    w.ring(brass, F.Brass, [0.334, 0.091, 0.238], 0.079, 0.075, 0.021, 0, tau * 0.816)
  }
  w.pivot('Head', 'Breast', [0, 0.943, 0.202], (n, a) => {
    n.rotation.set(
      -0.159 * a.wind + 0.39 * a.hit - 0.257 * a.hurt - 0.186 * a.calm,
      0.206 * a.wave,
      -0.208 * a.wave + 0.115 * a.hurt
    )
    n.position.z += 0.158 * a.hit
  })
  w.socket('Hit', 'Head', [0, 1.173, 0.569])
  w.loft(
    white,
    F.Wool,
    [
      [0, 0.836, 0.266, 0.072, 0.089],
      [0, 0.905, 0.235, 0.27, 0.304],
      [0, 1.113, 0.189, 0.436, 0.415],
      [0, 1.319, 0.143, 0.377, 0.375],
      [0, 1.515, 0.103, 0.165, 0.154],
      [0, 1.521, 0.083, 0.022, 0.036]
    ],
    0.006,
    w.res(32, 18),
    2
  )
  const crest = fork ? 0.33 : chick ? 0.19 : 0.731
  for (let j = -2; j <= 2; j++) {
    const y = 1.449 + crest - 0.089 * Math.abs(j)
    w.relief(
      j % 2 ? 0xace0e2 : blue,
      [
        [0.073 * j, 1.377, 0.122, 0.066],
        [0.117 * j, 1.482, 0.038, 0.111],
        [0.146 * j, y, -0.471, 0.018]
      ],
      0.472,
      F.Hair
    )
  }
  for (const d of sides) {
    w.relief(
      blue,
      [
        [d * 0.052, 1.031, 0.503, 0.044],
        [d * 0.224, 1.121, 0.496, 0.171],
        [d * 0.382, 1.209, 0.346, 0.096],
        [d * 0.442, 1.337, 0.091, 0.003]
      ],
      0.432,
      F.Hair,
      [0, 1, 0]
    )
    w.eye('Head', d, 0.216, 1.141, 0.523, 0.122, 0x5bdde0, 0.596, false)
    for (let j = 0; j < 3; j++)
      w.relief(
        white,
        [
          [0.234 * d, 1.061 - 0.055 * j, 0.309, 0.095],
          [0.36 * d, 1.043 - 0.061 * j, 0.315, 0.079],
          [0.48 * d, 1.061 - 0.097 * j, 0.199, 0.008]
        ],
        0.61,
        F.Hair
      )
  }
  w.relief(
    0xffae42,
    [
      [0, 1.072, 0.456, 0.161],
      [0, 1.06, 0.657, 0.132],
      [0, 1.005, 0.792, 0.075],
      [0, 0.931, 0.824, 0.011]
    ],
    0.608,
    F.Scale
  )
  w.pivot('Jaw', 'Head', [0, 1.017, 0.524], (n, a) => {
    n.rotation.x = 0.42 * a.wind + 0.18 * a.hurt + 0.072 * a.wave
  })
  w.relief(
    0xcc6633,
    [
      [0, 0.967, 0.471, 0.144],
      [0, 0.961, 0.647, 0.105],
      [0, 0.975, 0.784, 0.01]
    ],
    0.65,
    F.Scale
  )
  w.socket('Tip', 'Head', [0, 0.931, 0.824])
  return w.build(chick ? 0.51 : 1)
}

export function ancient(w: Rig) {
  const body = 0x234569,
    rim = 0x6096a2,
    aperture = 0xf4b780
  w.pivot('Mantle', 'Root', [0, 1.57, 0], (n, a) => {
    n.position.y += 0.121 * a.wave + 0.29 * a.wind - 0.21 * a.hit
    n.rotation.set(
      0.09 * a.wave - 0.19 * a.wind + 0.22 * a.hurt,
      0.37 * a.calm + 0.51 * a.shift,
      -0.18 * a.block
    )
  })
  w.sweep(
    body,
    F.Scale,
    [
      [0, 1.325, -1.524, 0.15],
      [0, 1.62, -0.641, 0.89],
      [0, 1.677, 0.735, 1.091],
      [0, 1.343, 1.731, 0.872],
      [0, 1.246, 2.091, 0.548],
      [0, 1.22, 2.247, 0.097]
    ],
    w.res(38, 19),
    4,
    0.914
  )
  w.sweep(
    0xf5ba83,
    F.Scale,
    [
      [0, 0.756, 0.164, 0.244],
      [0, 0.594, 1.014, 0.717],
      [0, 0.717, 1.641, 0.689],
      [0, 0.937, 2.026, 0.45],
      [0, 1.049, 2.21, 0.188]
    ],
    w.res(28, 16),
    4,
    0.412
  )
  w.line(
    0x211e34,
    F.Hide,
    [
      [-0.723, 1.199, 1.913],
      [-0.394, 1.137, 2.174],
      [0, 1.089, 2.231],
      [0.406, 1.122, 2.164],
      [0.707, 1.188, 1.882]
    ],
    0.023,
    4
  )
  for (const d of sides) {
    w.relief(
      rim,
      [
        [d * 0.047, 1.291, 2.167, 0.082],
        [d * 0.308, 1.516, 2.112, 0.068],
        [d * 0.385, 1.903, 1.769, 0.061],
        [d * 0.435, 2.354, 1.331, 0.196],
        [d * 0.318, 2.879, 0.737, 0.013]
      ],
      0.425,
      F.Enamel
    )
    w.relief(
      aperture,
      [
        [d * 0.023, 1.588, 2.115, 0.006],
        [d * 0.123, 1.864, 1.991, 0.052],
        [d * 0.152, 2.274, 1.556, 0.064],
        [d * 0.089, 2.61, 1.063, 0.008]
      ],
      0.579,
      F.Scale
    )
    for (let j = 0; j < 6; j++) {
      const x = 0.231 + j * 0.067
      w.oval(
        glow,
        F.Glow,
        [d * x, 1.385 + 0.049 * sin(j), 2.199 - x * 0.343],
        [0.016, 0.023, 0.021],
        w.res(10, 6)
      )
    }
    for (let j = 0; j < 4; j++) {
      const k = j * 0.247
      w.relief(
        j % 2 ? aperture : rim,
        [
          [d * 0.421, 1.038 + k, 1.993 - 0.264 * k, 0.023],
          [d * 0.838, 1.137 + k, 1.697 - 0.37 * k, 0.078],
          [d * 1.094, 1.198 + k, 1.202 - k * 0.434, 0.051],
          [d * 1.246, 1.149 + k, 0.761 - k, 0.003]
        ],
        0.949,
        F.Scale
      )
    }
  }
  for (const d of sides) {
    w.pivot('Fin' + d, 'Mantle', [d * 0.756, 1.317, 0.521], (n, a) => {
      n.rotation.z = d * (0.212 * a.wave + 1.083 * a.wind - 0.67 * a.hit - 0.94 * a.calm)
      n.rotation.y = d * (0.224 * a.wave + 0.618 * a.calm)
    })
    w.surface(
      rim,
      F.Silk,
      w.res(42, 22),
      w.res(12, 7),
      (u, v) => {
        const l = v * (1 - 0.148 * cos(6.283 * u * 5) ** 10)
        return {
          p: [
            d * (0.55 + l * 1.87),
            1.327 - 0.377 * l + 0.073 * cos(u * tau * 5) + 0.293 * l * l,
            0.702 - 0.841 * l - u * 1.323
          ],
          light: 0.614 + 0.31 * cos(u * tau * 5)
        }
      },
      false
    )
    for (let j = 0; j < 6; j++) {
      const z = 0.714 - 0.264 * j
      w.relief(
        body,
        [
          [d * 0.575, 1.366, z, 0.126],
          [d * 1.609, 1.241, z - 0.531, 0.078],
          [d * 2.292, 1.295, z - 0.866, 0.068],
          [d * (2.496 + 0.135 * sin(j)), 1.61, z - 1.29, 0.006]
        ],
        0.831,
        F.Scale
      )
    }
    w.bone = 'Mantle'
    for (let j = 0; j < 5; j++) {
      const k = 1.324 + 0.128 * j
      w.relief(
        aperture,
        [
          [0.023 * d, 0.68 + 0.064 * j, k, 0.082],
          [0.394 * d, 0.765 + 0.05 * j, k, 0.116],
          [0.728 * d, 1.08 + 0.051 * j, k - 0.164, 0.021]
        ],
        0.711,
        F.Scale
      )
    }
    w.eye('Mantle', d, 0.774, 1.476, 1.783, 0.242, 0xffbf61, 0.943, false)
    w.relief(
      body,
      [
        [d * 0.439, 1.396, 1.874, 0.121],
        [d * 0.763, 1.807, 1.642, 0.241],
        [d * 0.893, 1.837, 0.792, 0.093],
        [d * 1.132, 1.974, 0.379, 0.016]
      ],
      0.553,
      F.Scale
    )
  }
  w.socket('Hit', 'Mantle', [0, 1.617, 2.12])
  w.socket('Tip', 'Mantle', [0, 1.237, 2.233])
  for (let i = 0; i < 8; i++) {
    const z = 1.378 - i * 0.354,
      r = 1.164 - 0.061 * i
    w.pivot('Rib' + i, 'Mantle', [0, 1.55, z], (n, a) => {
      n.scale.y = 1 + 0.072 * sin(a.clock * 2.1 - i * 0.41) + 0.131 * a.wind - 0.14 * a.hit - 0.13 * a.calm
    })
    const point = (u: number, v: number): Point => {
      const a = (u - 0.5) * 4.77,
        k = r + 0.079 * sin(7 * a) + 0.155 * v
      return [sin(a) * k, 1.659 + cos(a) * k * 1.033, z - 0.442 * v - 0.152 * cos(a * 3)]
    }
    w.surface(
      i % 2 ? 0x397687 : 0x426184,
      F.Scale,
      w.res(43, 24),
      7,
      (u, v) => ({ p: point(u, v), light: 0.39 + 0.67 * v }),
      false
    )
    const line = (v: number) => range(39).map((j) => point(j / 38, v))
    w.line(glow, F.Glow, line(0.872), 0.021)
    w.line(aperture, F.Scale, line(1), 0.04)
    for (let j = 1; j < 10; j++) w.pin(point(j / 10, 0.568), 0.038, glow)
  }
  w.pivot('Tail', 'Mantle', [0, 1.498, -1.147], (n, a) => {
    n.rotation.y = 0.384 * a.wave - 0.63 * a.calm
  })
  for (const d of sides)
    w.relief(
      body,
      [
        [0, 1.518, -1.113, 0.275],
        [d * 0.322, 1.493, -1.876, 0.356],
        [d * 0.919, 1.746, -2.468, 0.283],
        [d * 1.163, 2.031, -2.989, 0.02]
      ],
      0.391,
      F.Scale
    )
  return w.build()
}
