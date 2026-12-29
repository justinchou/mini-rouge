import { Finish as F, sin, cos, tau, PI, sides, range, type Point } from '../sculpt'
import { Rig, brass, edge, bronze, iron, coal, glow, linen, red } from './rig'
import { gear } from './hardware'

export function spirit(w: Rig) {
  const wick = w.lookId === 'ghost1',
    watch = w.kind === 'watcher',
    small = w.lookId === 'watcher1',
    double = w.lookId === 'sentinel1'
  const light = watch ? 0xffb65c : glow
  w.pivot('Core', 'Root', [0, 1.141, 0], (n, a) => {
    n.position.y += 0.078 * a.wave + 0.246 * a.wind - 0.119 * a.hit + 0.276 * a.calm - 0.429 * a.fall
    n.rotation.set(
      0.126 * a.hit - 0.34 * a.hurt,
      -0.36 * a.wind + 0.528 * a.hit - 0.443 * a.shift + 0.287 * a.calm,
      0.097 * a.wave + 0.531 * a.hurt + 0.28 * a.block - 0.074 * a.wind
    )
  })
  w.socket('Hit', 'Core', [0, 1.144, 0.253])
  w.oval(watch ? 0x442869 : 0x193657, F.Silk, [0, 1.14, 0], [0.328, 0.364, 0.23])
  for (const d of sides) {
    w.oval(light, F.Glow, [d * 0.135, 1.152, 0.205], [0.052, 0.089, 0.051])
    w.relief(edge, [
      [d * 0.051, 1.238, 0.24, 0.016],
      [d * 0.191, 1.287, 0.181, 0.023],
      [d * 0.292, 1.372, 0.133, 0.003]
    ])
  }
  if (watch) {
    const radius = small ? 0.662 : double ? 0.531 : 0.607
    for (const d of sides) {
      w.ring(d > 0 ? brass : bronze, F.Brass, [0, 1.14, d * 0.076], radius, radius, 0.047)
      w.ring(iron, F.Brass, [0, 1.14, d * 0.075], radius - 0.08, radius - 0.08, 0.036)
      for (let j = 0; j < 12; j++) {
        const point = (i: number, z: number): Point => [
          i * sin((j * tau) / 12),
          1.14 + i * cos((j * tau) / 12),
          z * d
        ]
        w.rod(
          point(radius - 0.084, 0.112),
          point(radius + (j % 3 ? 0.028 : 0.142), 0.112),
          j % 3 ? 0.024 : 0.043,
          brass,
          F.Brass,
          6
        )
        if (j % 3 === 0) w.pin(point(radius + 0.081, 0.144), 0.036, light)
      }
    }
    w.pivot('Escape', 'Core', [0, 1.14, 0], (n, a) => {
      n.rotation.z = tau * (a.turn + 0.066 * a.clock) + 0.312 * a.hurt * sin(39 * a.p)
    })
    gear(w, [0, 1.14, 0], radius - 0.113, false, 0xf7af53, 17)
    w.pivot('Needle', 'Core', [0, 1.14, -0.133], (n, a) => {
      n.rotation.z = small
        ? 2.03 - 0.916 * a.wind + 1.978 * a.hit
        : double
          ? 0.331 * a.wave - 1.621 * a.wind + tau * a.turn
          : -0.793 + 0.873 * a.wind - 1.079 * a.hit
      n.rotation.y = 0.42 * a.hurt + 0.699 * a.block
      n.position.z += small ? 0.058 * a.hit : 0
    })
    if (small) {
      w.relief(
        edge,
        [
          [0, 0.64, -0.138, 0.049],
          [0, 1.36, -0.138, 0.123],
          [0, 1.87, -0.138, 0.224],
          [0, 2.111, -0.138, 0.017]
        ],
        0.39
      )
      w.relief(
        0x9f3147,
        [
          [0, 1.63, -0.031, 0.026],
          [0, 1.864, -0.031, 0.1],
          [0, 2.049, -0.031, 0.001]
        ],
        0.274,
        F.Enamel
      )
      w.relief(brass, [
        [-0.435, 0.706, -0.139, 0.007],
        [-0.241, 0.436, -0.139, 0.083],
        [0, 0.39, -0.139, 0.124],
        [0.23, 0.436, -0.139, 0.084],
        [0.435, 0.706, -0.139, 0.007]
      ])
    } else if (!double) {
      w.rod([0, 0.268, -0.143], [0, 2.106, -0.143], 0.053, edge, F.Brass)
      for (const d of sides)
        w.relief(
          edge,
          [
            [0, 1.813, -0.143, 0.063],
            [d * 0.138, 2.094, -0.143, 0.061],
            [d * 0.142, 2.463, -0.147, 0.004]
          ],
          0.468
        )
      w.ring(brass, F.Brass, [0, 0.382, -0.15], 0.128, 0.144, 0.041)
    } else {
      for (const d of sides) {
        w.rod([0, 1.15, -0.127], [d * 0.25, 0.454, -0.127], 0.038, brass)
        w.ring(edge, F.Brass, [d * 0.25, 0.414, -0.127], 0.154, 0.192, 0.037)
        w.oval(light, F.Glow, [d * 0.25, 0.414, -0.117], [0.062, 0.081, 0.061])
      }
    }
    w.socket('Tip', 'Needle', [0, double ? 0.462 : small ? 2.116 : 2.474, -0.128])
    w.pivot('Pendulum', 'Core', [0, 0.851, -0.243], (n, a) => {
      n.rotation.z = 0.486 * sin(4 * a.clock) + a.wind - 0.55 * a.hit + 0.83 * a.hurt * sin(a.p * 39)
    })
    w.line(
      brass,
      F.Brass,
      [
        [0, 0.851, -0.243],
        [0, 0.292, -0.231]
      ],
      0.017
    )
    w.pin([0, 0.33, -0.242], 0.082)
  } else {
    for (let j = 0; j < 3; j++) {
      const center = ((j - 1) * tau) / 3
      w.pivot('Page' + j, 'Core', [0.281 * sin(center), 0.825, 0.281 * cos(center)], (n, a) => {
        const flare =
          0.662 * a.hit - 0.273 * a.wind - 0.291 * a.block + 0.16 * a.hurt * sin(j + 1) + 0.18 * a.calm
        n.rotation.x = cos(center) * flare
        n.rotation.z = -sin(center) * flare
        n.position.y -= 0.144 * a.hurt * j
      })
      const pt = (u: number, v: number): Point => {
        const a = center + u * 1.883 - 0.831 + 0.319 * v,
          r = 0.374 + 0.108 * sin(PI * v) + 0.052 * sin(u * 3.3) + 0.21 * v ** 4
        return [
          sin(a) * r,
          0.612 + v * (j === 1 ? 0.322 : 0.956) + 0.098 * u + 0.064 * sin(7 * u + j) * v,
          r * cos(a)
        ]
      }
      w.surface(
        wick ? 0x804c3a : linen,
        F.Wool,
        w.res(21, 11),
        w.res(13, 7),
        (u, v) => ({ p: pt(u, v), light: 0.44 + 0.58 * sin(PI * v) ** 0.4 }),
        false
      )
      for (const k of [0, 1]) {
        w.line(
          wick ? coal : brass,
          F.Hide,
          range(21).map((i) => pt(i / 20, k)),
          0.017
        )
        w.line(
          bronze,
          F.Hide,
          range(8).map((i) => pt(k, i / 7)),
          0.015
        )
      }
      if (!wick) {
        for (let i = 0; i < 5; i++)
          w.line(
            0x69392a,
            F.Hide,
            range(16).map((k) => pt(k / 18 + 0.06, 0.282 + i * 0.081)),
            0.006
          )
        for (let i = 0; i < 4; i++) {
          const u = 0.172 + 0.199 * i,
            v = 0.347 + 0.08 * (i % 3)
          w.pin(pt(u, v), 0.027, coal)
          w.line(coal, F.Hide, [pt(u, v), pt(u, v + 0.181)], 0.008)
        }
      }
    }
    w.bone = 'Core'
    w.band(brass, [0, 0.682, 0], 0.44, 0.441, 0.041)
    w.ring(brass, F.Brass, [0, 1.601, -0.178], 0.35, 0.37, 0.036)
    w.pivot('Light', 'Core', [0, 1.363, 0], (n, a) => {
      n.scale.y = Math.max(
        0.119,
        1 + 0.133 * a.wave - 0.67 * a.wind + 0.5 * a.hit - 0.48 * a.hurt - 0.59 * a.fall
      )
      n.rotation.z = 0.112 * a.wave + 0.42 * a.hit
    })
    for (let j = -1; j <= 1; j++)
      w.relief(
        j === 0 ? 0x9cffff : 0x4ecdd0,
        [
          [j * 0.046, 1.342, 0, 0.131],
          [j * 0.099, 1.629, 0.051, 0.168],
          [j * 0.155 + 0.063, 1.94, 0.019, 0.092],
          [j * 0.227 - 0.016, 2.194 - 0.219 * Math.abs(j), -0.144, 0.001]
        ],
        0.92,
        F.Glow
      )
    w.socket('Tip', 'Light', [0, 1.774, 0.233])
    w.pivot('Tassel', 'Core', [0, 0.624, 0], (n, a) => {
      n.rotation.z = 0.213 * a.wave - 0.27 * a.hit
    })
    for (let i = -2; i <= 2; i++)
      w.relief(
        i === 0 ? red : 0xf3733b,
        [
          [0, 0.701, 0, 0.04],
          [i * 0.041, 0.411, 0, 0.03],
          [i * 0.062, 0.257, 0.062, 0.006]
        ],
        1,
        F.Silk
      )
  }
  return w.build(wick ? 0.652 : 1)
}
