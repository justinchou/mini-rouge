import { Finish as F, tau, sides, range, sin, cos, type Point } from '../sculpt'
import { Rig, edge, brass, bronze, enamel, coal, glow, linen, red } from './rig'
import { gear, spool } from './hardware'

export function claw(w: Rig) {
  const salt = w.kind === 'saltClaw',
    c = salt ? 0xba6842 : 0xcb3d33,
    dark = salt ? 0x804339 : 0x671e31
  w.pivot('Shell', 'Root', [0, 0.713, 0], (n, a) => {
    n.rotation.set(
      0.21 * a.hit - 0.124 * a.wind - 0.188 * a.hurt,
      a.flag('sand') ? 0.86 * a.hit : 0.19 * a.hurt,
      0.168 * a.wind + 0.32 * a.shift + 0.279 * a.hurt
    )
    n.position.y += 0.029 * a.wave + 0.135 * a.wind - 0.184 * a.block - 0.328 * a.fall
  })
  w.socket('Hit', 'Shell', [0, 0.861, 0.711])
  w.loft(
    dark,
    F.Scale,
    [
      [0, 0.251, 0, 0.08, 0.04],
      [0, 0.442, 0, 0.653, 0.486],
      [0, 0.731, 0.034, 0.886, 0.623],
      [0, 0.886, 0.011, 0.692, 0.501],
      [0, 0.942, 0, 0.032, 0.03]
    ],
    0.017,
    w.res(30, 16),
    2
  )
  w.loft(
    c,
    F.Enamel,
    [
      [0, 0.659, 0, 0.921, 0.628],
      [0, 0.748, 0, 0.994, 0.716],
      [0, 0.936, -0.054, 0.836, 0.561],
      [0, 1.114, -0.071, 0.483, 0.471],
      [0, 1.195, -0.115, 0.044, 0.04]
    ],
    0.022,
    w.res(36, 17),
    2
  )
  w.band(salt ? linen : edge, [0, 0.712, 0], 0.968, 0.691, 0.039, F.Scale)
  for (const d of sides) {
    for (let j = 0; j < 3; j++) {
      const k = 0.146 - 0.342 * j,
        x = d * (1.56 - 0.115 * j)
      const name = 'Strut' + d + j
      w.pivot(name, 'Root', [d * 0.589, 0.562, k], (n, a) => {
        n.rotation.z = d * (0.132 * a.wind + 0.17 * a.hurt + 0.116 * a.step * (j % 2 ? -1 : 1))
        n.rotation.y = d * (0.109 * a.hit + 0.135 * a.block + 0.136 * a.fall)
      })
      w.relief(
        dark,
        [
          [d * 0.523, 0.514, k, 0.144],
          [x * 0.612, 0.567, k - 0.157, 0.128],
          [x * 0.741, 0.715, k - 0.293, 0.11]
        ],
        1,
        F.Scale
      )
      w.oval(linen, F.Scale, [x * 0.741, 0.715, k - 0.293], [0.126, 0.132, 0.141], w.res(13, 7))
      w.relief(
        c,
        [
          [x * 0.741, 0.715, k - 0.293, 0.121],
          [x * 0.879, 0.434, k - 0.367, 0.141],
          [x, 0.027, k - 0.422, 0.031]
        ],
        0.81,
        F.Enamel
      )
      if (salt) {
        w.loft(
          0xdddcc7,
          F.Scale,
          [
            [x, 0, k - 0.422, 0.211, 0.148],
            [x, 0.053, k - 0.422, 0.229, 0.163],
            [x * 0.959, 0.196, k - 0.412, 0.109, 0.143],
            [x * 0.929, 0.234, k - 0.4, 0.033, 0.044]
          ],
          0.029,
          6
        )
        for (let i = 0; i < 3; i++)
          w.relief(
            linen,
            [
              [x * 0.836, 0.419 + 0.07 * i, k - 0.33, 0.063],
              [x * 0.917, 0.49 + 0.075 * i, k - 0.33, 0.011]
            ],
            0.83,
            F.Scale
          )
      }
    }
    w.pivot('Stalk' + d, 'Shell', [0.31 * d, 0.866, 0.523], (n, a) => {
      n.rotation.z = d * (0.12 * a.wave - 0.379 * a.wind + 0.614 * a.hurt)
    })
    w.relief(
      c,
      [
        [0.312 * d, 0.869, 0.489, 0.089],
        [0.386 * d, 1.066, 0.614, 0.102],
        [0.426 * d, 1.236, 0.698, 0.146]
      ],
      1,
      F.Scale
    )
    w.eye('Stalk' + d, d, 0.454, 1.243, 0.752, 0.142, salt ? glow : 0xffce56)
    const arm = 'Pincer' + d
    w.pivot(arm, 'Shell', [d * 0.562, 0.579, 0.29], (n, a) => {
      const main = d === 1 || a.strong
      n.rotation.set(
        -0.694 * a.wind + (main ? 0.14 : -0.301) * a.hit,
        0.51 * d * a.wind - (main ? 0.831 : 0.059) * d * a.hit,
        -d * (0.43 * a.block + 0.27 * a.hurt + 0.524 * a.calm)
      )
    })
    w.relief(
      dark,
      [
        [0.536 * d, 0.583, 0.241, 0.159],
        [1.148 * d, 0.454, 0.513, 0.197],
        [1.286 * d, 0.61, 0.792, 0.156]
      ],
      1,
      F.Scale
    )
    w.relief(
      c,
      [
        [1.243 * d, 0.598, 0.726, 0.156],
        [1.279 * d, 0.733, 0.967, 0.321],
        [1.122 * d, 0.782, 1.174, 0.238],
        [0.723 * d, 0.858, 1.357, 0.111],
        [0.58 * d, 1.033, 1.314, 0.011]
      ],
      0.912,
      F.Enamel
    )
    for (let j = 0; j < 3; j++)
      w.relief(
        linen,
        [
          [d * (0.827 + 0.115 * j), 0.844, 1.267 - 0.047 * j, 0.062],
          [d * (0.869 + 0.099 * j), 0.994 + 0.015 * j, 1.224 - 0.048 * j, 0.009]
        ],
        1,
        F.Scale
      )
    w.pivot('Jaw' + d, arm, [1.232 * d, 0.882, 1.013], (n, a) => {
      n.rotation.z = d * (0.452 * a.hit - 0.49 * a.wind + 0.056 * a.wave + 0.331 * a.block)
    })
    w.relief(
      salt ? linen : c,
      [
        [d * 1.279, 0.849, 0.956, 0.166],
        [d * 1.213, 1.216, 1.008, 0.194],
        [d * 0.819, 1.357, 1.144, 0.124],
        [d * 0.537, 1.121, 1.257, 0.012]
      ],
      0.924,
      F.Enamel
    )
    if (d === 1) w.socket('Tip', 'Jaw1', [0.537, 1.121, 1.257])
  }
  if (salt) {
    for (let j = 0; j < 15; j++) {
      const a = (j * tau) / 15,
        x = 0.679 * sin(a),
        z = 0.413 * cos(a) - 0.118,
        h = 1.183 + 0.317 * sin(j * 4) ** 2
      w.bone = 'Shell'
      w.loft(
        j % 2 ? 0xfbe3ae : 0xc1e7db,
        F.Scale,
        [
          [x, 0.837, z, 0.21, 0.19],
          [x, 1.098, z, 0.133, 0.181],
          [x * 1.186, h, z, 0.109, 0.102],
          [x * 1.267, h + 0.16, z, 0.006, 0.009]
        ],
        0.014,
        6
      )
    }
    w.pivot('Scorpion', 'Shell', [0, 0.713, -0.51], (n, a) => {
      n.rotation.x = -0.51 * a.wind + (a.flag('sand') ? 0.981 : 0.201) * a.hit
      n.rotation.z = 0.208 * a.wave
    })
    for (let i = 0; i < 7; i++) {
      const a = i * 0.491
      w.oval(
        i % 2 ? dark : c,
        F.Scale,
        [0, 1.38 - 0.647 * cos(a), -0.723 - 0.71 * sin(a)],
        [0.236, 0.239, 0.247]
      )
    }
    w.relief(
      linen,
      [
        [0, 2.019, -0.889, 0.182],
        [0, 2.183, -0.387, 0.267],
        [0, 2.097, 0.079, 0.152],
        [0, 1.771, 0.301, 0.004]
      ],
      0.863,
      F.Scale
    )
  } else {
    w.pivot('Mast', 'Shell', [0, 1, -0.279], (n, a) => {
      n.rotation.x = -0.26 * a.wind + 0.417 * a.hit + 0.158 * a.hurt
    })
    w.rod([0, 0.792, -0.29], [0, 2.497, -0.29], 0.049, bronze, F.Hide)
    w.pin([0, 2.497, -0.29], 0.085)
    for (const d of sides) {
      w.pivot('Sail' + d, 'Mast', [0, 1.216, -0.303], (n, a) => {
        n.scale.x = Math.max(
          0.113,
          1 - (a.flag('furl') ? 0.83 : 0.316) * a.hit - 0.47 * a.wind - 0.78 * a.block - 0.52 * a.calm
        )
        n.rotation.y = d * (0.133 * a.wave + 0.524 * a.shift)
      })
      const point = (u: number, v: number): Point => [
        d * u * (1 - v * 0.913),
        1.177 + v * 1.182 + 0.17 * u,
        -0.289 - 0.269 * sin(u * 3.1416)
      ]
      w.surface(
        linen,
        F.Wool,
        w.res(20, 11),
        w.res(13, 8),
        (u, v) => ({ p: point(u, v), color: (v > 0.23 && v < 0.357) || v > 0.78 ? red : linen }),
        false
      )
      for (let j = 0; j < 3; j++)
        w.line(
          enamel,
          F.Hide,
          range(12).map((i) => point(i / 11, j / 2)),
          0.02
        )
      w.rope(point(1, 0), point(1, 1), 0.022)
      w.rope(point(1, 0), [d * 0.661, 0.874, -0.414], 0.029)
    }
  }
  return w.build(w.lookId === 'fry' ? 0.247 : salt ? 1 : 0.941)
}

// 水位改变时翻起铜鳃，泄水由喉管和脊背两路传导。
export function sluice(w: Rig) {
  w.pivot('BodyCore', 'Root', [0, 1.159, -0.152], (n, a) => {
    n.rotation.set(
      0.195 * a.hit - 0.238 * a.hurt,
      0.427 * a.wind - 0.464 * a.hit,
      0.18 * a.hurt + 0.23 * a.block
    )
    n.position.y += 0.029 * a.wave - 0.091 * a.wind - 0.338 * a.fall
  })
  w.loft(
    enamel,
    F.Enamel,
    [
      [0, 0.092, -0.327, 0.528, 0.433],
      [0, 0.417, -0.248, 0.796, 0.741],
      [0, 0.771, -0.136, 0.644, 0.608],
      [0, 1.198, -0.08, 0.889, 0.681],
      [0, 1.454, 0.016, 0.741, 0.616],
      [0, 1.569, 0, 0.255, 0.237]
    ],
    0.008
  )
  for (let j = 0; j < 5; j++)
    w.band(brass, [0, 0.304 + 0.195 * j, -0.132], 0.702 + 0.071 * cos(j), 0.655 + 0.051 * cos(j), 0.049)
  w.pivot('Pump', 'BodyCore', [0, 1.558, -0.482], (n, a) => {
    n.rotation.x = 0.22 * a.clock + tau * a.turn + 0.584 * a.wind
  })
  spool(w, [0, 1.558, -0.482], 0.674, 1.483, false)
  w.pivot('Head', 'BodyCore', [0, 1.411, 0.074], (n, a) => {
    n.rotation.x = -0.31 * a.wind + 0.369 * a.hit - 0.36 * a.hurt + 0.445 * a.calm
    n.rotation.y = 0.141 * a.wave
  })
  w.loft(
    0x2c868c,
    F.Bronze,
    [
      [0, 1.038, 0.506, 0.179, 0.189],
      [0, 1.292, 0.403, 0.563, 0.599],
      [0, 1.623, 0.343, 0.632, 0.641],
      [0, 1.958, 0.316, 0.527, 0.549],
      [0, 2.094, 0.278, 0.074, 0.126]
    ],
    0.012
  )
  w.rod([0, 1.431, 0.819], [0, 1.431, 1.208], 0.332, bronze)
  w.ring(edge, F.Brass, [0, 1.431, 1.218], 0.332, 0.329, 0.044)
  w.rod([0, 1.431, 1.207], [0, 1.431, 1.219], 0.274, coal, F.Hide)
  w.pivot('Valve', 'Head', [0, 1.431, 1.222], (n, a) => {
    n.rotation.z = -tau * a.turn + 0.236 * a.wave
    n.scale.setScalar(a.flag('flood') ? 1 - 0.55 * a.hit : 1)
  })
  gear(w, [0, 1.431, 1.233], 0.249)
  w.socket('Hit', 'Head', [0, 1.431, 1.245])
  for (const d of sides) {
    w.bone = 'Head'
    w.eye('Head', d, 0.421, 1.768, 0.804, 0.137, glow, 0.573)
    w.relief(
      edge,
      [
        [d * 0.12, 1.866, 0.914, 0.079],
        [d * 0.455, 2.013, 0.805, 0.119],
        [d * 0.718, 2.35, 0.629, 0.019]
      ],
      0.395
    )
    w.relief(
      enamel,
      [
        [d * 0.31, 1.293, 0.953, 0.058],
        [d * 0.714, 1.089, 0.918, 0.054],
        [d * 0.731, 1.241, 0.486, 0.027],
        [d * 0.842, 1.531, 0.329, 0.006]
      ],
      1,
      F.Silk
    )
    w.pivot('Gill' + d, 'Head', [d * 0.456, 1.771, 0.326], (n, a) => {
      n.rotation.y =
        -d * (0.107 * a.wave + 0.732 * a.wind + (a.flag('pressure') ? 0.88 : 0.47) * a.hit + 0.519 * a.shift)
    })
    for (let j = 0; j < 6; j++) {
      const a = j * 0.392,
        x = 0.697 * sin(a) + 0.413,
        y = 1.579 + 0.789 * cos(a)
      w.relief(
        j % 2 ? 0x96dcca : 0x327782,
        [
          [0.448 * d, 1.633, 0.393, 0.11],
          [d * (0.397 + x * 0.473), 1.548 + 0.537 * cos(a), 0.219, 0.18],
          [d * x, y, 0.047, 0.039]
        ],
        0.409,
        F.Enamel
      )
      w.pin([d * x, y, 0.053], 0.045)
    }
    const paw = 'Paw' + d
    w.pivot(paw, 'BodyCore', [0.713 * d, 1.078, 0.074], (n, a) => {
      n.rotation.x =
        (d === 1 ? -0.927 : 0.214) * a.wind -
        0.158 * a.block +
        (a.flag('paw') && d === 1 ? -0.49 : 0.16) * a.hit
      n.position.z += d === 1 ? 0.689 * a.hit : 0
    })
    w.relief(
      enamel,
      [
        [d * 0.548, 1.144, 0.044, 0.168],
        [d * 0.971, 0.912, 0.212, 0.268],
        [d * 0.913, 0.432, 0.451, 0.226],
        [d * 0.873, 0.241, 0.692, 0.161]
      ],
      1,
      F.Enamel
    )
    w.band(brass, [d * 0.929, 0.46, 0.435], 0.242, 0.262, 0.042)
    for (let j = -1; j <= 1; j++)
      w.relief(
        bronze,
        [
          [d * (0.868 + 0.133 * j), 0.287, 0.616, 0.102],
          [d * (0.886 + 0.154 * j), 0.214, 0.871, 0.126],
          [d * (0.883 + 0.202 * j), 0.021, 1.016 - 0.1 * j * j, 0.014]
        ],
        1,
        F.Brass
      )
    if (d === 1) w.socket('Tip', paw, [0.883, 0.132, 1.016])
  }
  return w.build(1.115)
}
