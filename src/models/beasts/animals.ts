import { SkinnedMesh, Vector3 } from 'three'
import { Finish as F, sides, range, sin, cos, PI, tau, type Point, type Knot } from '../sculpt'
import { Rig, brass, edge, bronze, iron, coal, glow, linen, red, leather } from './rig'

function grain(w: Rig, d: number, x: number, y: number, z: number, rye = false) {
  const c = rye ? 0x8c572c : 0xffb945
  w.line(
    c,
    F.Wool,
    [
      [x, y - 0.46, z],
      [x + d * 0.13, y, z],
      [x + 0.35 * d, y + 0.37, z]
    ],
    0.015,
    2
  )
  for (let j = 0; j < 5; j++)
    for (const k of sides) {
      const a = x + d * (0.1 + 0.04 * j),
        b = y + 0.063 * j
      w.relief(
        k === 1 ? c : rye ? brass : edge,
        [
          [a, b, z, 0.015],
          [a + 0.08 * d, b + 0.05, z + k * 0.054, 0.049],
          [a + d * 0.147, b + 0.14, z + k * 0.082, 0.003]
        ],
        0.83,
        F.Silk
      )
    }
}

function supplies(w: Rig) {
  const chest = w.lookId === 'boar1',
    flour = w.lookId === 'rat0' || w.lookId === 'rat',
    rye = w.lookId === 'rat1',
    ear = w.lookId === 'armor1'
  w.pivot('Sack', 'Rib', [0, 1, -0.39], (n, { wind, bounce, hurt, step }) => {
    n.rotation.set(-0.5 * wind + 0.31 * bounce, 0.31 * hurt, 0.41 * hurt + 0.17 * step)
  })
  if (chest) {
    w.loft(
      0x64302a,
      F.Hide,
      [
        [0, 1, -0.43, 0.05, 0.05],
        [0, 1.24, -0.44, 0.43, 0.39],
        [0, 1.53, -0.43, 0.4, 0.41],
        [0, 1.61, -0.43, 0.31, 0.33],
        [0, 1.55, -0.43, 0.12, 0.14]
      ],
      0.033
    )
    w.band(0xe09855, [0, 1.55, -0.43], 0.392, 0.38, 0.031)
    for (let j = 0; j < 14; j++) {
      const a = (tau * j) / 14,
        x = sin(a),
        z = cos(a)
      w.relief(
        0xb65a32,
        [
          [0.36 * x, 1.27, -0.43 + 0.36 * z, 0.08],
          [0.431 * x, 1.39, -0.43 + 0.431 * z, 0.065],
          [0.54 * x, 1.49, -0.43 + 0.54 * z, 0.001]
        ],
        1,
        F.Hide
      )
    }
    w.oval(0xc26932, F.Enamel, [0, 1.57, -0.43], [0.275, 0.214, 0.27])
    w.relief(0x70331e, [
      [0, 1.74, -0.43, 0.13],
      [-0.04, 1.84, -0.41, 0.042],
      [-0.15, 1.9, -0.48, 0.002]
    ])
  } else if (flour) {
    w.ring(iron, F.Brass, [0, 1.31, -0.32], 0.43, 0.531, 0.052, PI * 1.35, PI * 2.65)
    w.rod([-0.26, 1.25, -0.32], [0.26, 1.25, -0.32], 0.246, 0xa2a0a0)
    for (const d of sides) {
      w.rod([0.24 * d, 1.25, -0.32], [0.47 * d, 1.25, -0.32], 0.296, iron)
      w.rod([0.454 * d, 1.25, -0.32], [0.48 * d, 1.25, -0.32], 0.173, brass)
      w.rope([d * 0.14, 1.814, -0.32], [0, 1.49, -0.32], 0.037)
    }
  } else if (rye || ear) {
    w.rod([-0.395, 1.2, -0.38], [0.395, 1.2, -0.38], 0.149, leather, F.Hide)
    w.rope([-0.441, 1.21, -0.38], [0.441, 1.21, -0.38], 0.09)
    const count = rye ? 7 : 3
    for (let i = 0; i < count; i++)
      grain(w, rye ? (i % 2 ? 1 : -1) : 1, (i - 3) * 0.073, 1.4 + 0.22 * sin(i), -0.38 + 0.141 * cos(i), rye)
  } else {
    w.loft(
      linen,
      F.Wool,
      [
        [0, 0.78, -0.51, 0.21, 0.21, 0.5],
        [0, 1.11, -0.45, 0.48, 0.39, 0.82],
        [0.036, 1.37, -0.474, 0.425, 0.385],
        [0, 1.53, -0.44, 0.211, 0.22],
        [0.026, 1.582, -0.41, 0.095, 0.114],
        [0.069, 1.758, -0.41, 0.242, 0.19],
        [0.069, 1.723, -0.41, 0.032, 0.06, 0.44]
      ],
      0.074
    )
    w.band(leather, [0.026, 1.573, -0.41], 0.128, 0.132, 0.039, F.Hide)
    for (const d of sides)
      w.line(
        red,
        F.Wool,
        [
          [0.26 * d, 1.01, -0.74],
          [0.32 * d, 1.22, -0.757],
          [0.27 * d, 1.48, -0.673],
          [0.13 * d, 1.54, -0.46]
        ],
        0.022,
        2
      )
    w.oval(leather, F.Hide, [-0.036, 1.27, -0.854], [0.127, 0.084, 0.037])
    for (let i = 0; i < 4; i++) w.pin([-0.136 + 0.072 * i, 1.235 + 0.028 * sin(i), -0.88], 0.026)
  }
}

function armour(w: Rig) {
  for (let i = 0; i < 4; i++) {
    const z = 0.16 - 0.33 * i,
      y = 1.014 - 0.041 * i
    w.pivot('Plate' + i, 'Rib', [0, y, z], (n, { hurt, wind, hit, shift, broken }) => {
      n.rotation.x = 0.28 * wind - 0.19 * hit + 0.18 * hurt * sin(i + 1)
      n.rotation.z = (i % 2 ? 0.19 : -0.19) * (hurt + shift + Number(broken))
      n.position.y += 0.12 * (shift + hurt)
    })
    const point = (a: number, v: number): Point => [
      sin(a) * (0.779 + 0.13 * v),
      y + cos(a) * (0.638 + 0.06 * v),
      z + 0.13 - 0.394 * v - 0.081 * cos(a * 5) * v
    ]
    w.surface(
      i % 2 ? bronze : 0xe29147,
      F.Bronze,
      w.res(36, 18),
      6,
      (u, v) => ({ p: point((u - 0.5) * 4.33, v), light: 0.53 + 0.57 * v }),
      false
    )
    w.line(
      edge,
      F.Brass,
      range(31).map((j) => point((j / 30 - 0.5) * 4.33, 1)),
      0.036
    )
    for (const d of sides) {
      w.relief(iron, [
        [...point(d * 2.16, 0.2), 0.03],
        [...point(d * 1.1, 0.22), 0.054],
        [...point(0, 0.04), 0.03]
      ])
      for (const a of [0.46, 1, 1.6, 1.94]) w.pin(point(a * d, 0.64), 0.044)
    }
  }
}

export function animal(w: Rig) {
  const rat = w.kind === 'rat',
    wolf = w.kind === 'wolf',
    boar = w.kind === 'boar',
    armored = w.kind === 'armor',
    lynx = w.kind === 'lynx',
    pack = w.kind === 'packBeast'
  const pup = w.lookId.startsWith('pup'),
    flour = rat && ['rat', 'rat0'].includes(w.lookId),
    rye = w.lookId === 'rat1'
  const fur = rat
    ? flour
      ? 0xdcc6ad
      : rye
        ? 0x765366
        : 0xb57253
    : wolf
      ? 0x52708e
      : lynx
        ? 0xd77d36
        : boar
          ? 0x845055
          : pack
            ? 0x7c5c62
            : 0xa55132
  const dark = rat ? (flour ? 0xa87767 : 0x6e3b3e) : wolf ? 0x293358 : lynx ? 0x542f2c : 0x442937
  const cream = boar ? 0xd48371 : pack ? 0xd8bfaa : 0xffe3bc
  const hoof = boar || pack,
    lean = wolf && !pup,
    chest = w.lookId === 'boar1',
    top = w.lookId === 'armor1'
  const h = pack
    ? 1.33
    : lean
      ? 1.08
      : lynx
        ? 0.845
        : rat
          ? flour
            ? 0.636
            : rye
              ? 0.762
              : 0.69
          : boar
            ? 0.836
            : 0.88
  const reach = pack ? 0.814 : lean ? 0.745 : rat ? 0.413 : 0.55,
    wide = pack
      ? 0.731
      : armored
        ? 0.695
        : rat
          ? flour
            ? 0.54
            : rye
              ? 0.417
              : 0.475
          : boar
            ? 0.59
            : lynx
              ? 0.499
              : 0.438
  const y = pack ? 1.584 : rat ? h + 0.182 : boar ? 0.886 : armored ? 0.89 : lynx ? 1.172 : 1.34
  const z = rat ? 0.405 : pack ? 0.891 : lynx ? 0.518 : lean ? 0.883 : 0.57
  const leap = wolf || lynx || rat
  w.pivot('Rib', 'Root', [0, h, 0], (n, a) => {
    const { wave, hit, wind, hurt, block, step, fall, calm } = a
    n.rotation.set(
      0.095 * wind - (leap ? 0.192 : 0.083) * hit - 0.146 * hurt + 0.079 * block,
      armored ? 0.42 * hit : lynx ? -0.24 * wind + 0.28 * hit : -0.08 * calm,
      0.135 * hurt + (armored ? 0.51 : 0.062) * hit + 0.24 * fall
    )
    n.position.y +=
      0.016 * wave -
      (leap ? 0.166 : 0.084) * wind +
      (leap ? 0.31 : 0.074) * hit +
      0.054 * Math.abs(step) -
      0.12 * block -
      (h - 0.41) * fall
    n.position.z += 0.149 * hit - 0.078 * hurt
  })
  const dz = pack ? 0.973 : lean ? 0.967 : rat ? 0.629 : 0.777
  if (lean) {
    w.sweep(
      fur,
      F.Wool,
      [
        [0, h - 0.043, -1.213, 0.163],
        [0, h, -0.806, 0.41],
        [0, h + 0.103, -0.301, 0.307],
        [0, h + 0.058, 0.338, 0.438],
        [0, h + 0.116, 0.664, 0.443],
        [0, h + 0.231, 0.929, 0.244]
      ],
      w.res(28, 16),
      3,
      1.066
    )
    for (const d of sides)
      for (let i = 0; i < 6; i++) {
        const x = 0.183 + 0.044 * i,
          k = 0.741 - 0.107 * i
        w.relief(
          i < 2 ? cream : dark,
          [
            [d * x, h + 0.187, k, 0.106],
            [d * (x + 0.123), h + 0.069, k - 0.133, 0.124],
            [d * (x + 0.145), h - 0.149, k - 0.335, 0.006]
          ],
          0.716,
          F.Hair
        )
        w.relief(
          dark,
          [
            [d * 0.156, h + 0.204, k, 0.124],
            [d * 0.224, h + 0.352, k - 0.106, 0.138],
            [d * 0.206, h + 0.496, k - 0.274, 0.004]
          ],
          0.926,
          F.Hair
        )
      }
  } else
    w.loft(
      fur,
      F.Hair,
      [
        [0, h - 0.47, -0.015, wide * 0.38, dz * 0.52, 0.51],
        [0, h - 0.311, -0.074, wide * 0.84, dz * 1.08, 0.72],
        [0, h + 0.011, -0.112, wide, dz * 1.2, 0.934],
        [0, h + 0.31, -0.114, wide * 0.89, dz * 1.083],
        [0, h + 0.459, -0.19, wide * 0.541, dz * 0.795],
        [0, h + 0.518, -0.16, 0.025, 0.05]
      ],
      0.009,
      lynx ? w.res(72, 36) : w.res(28, 15),
      lynx ? 6 : 2
    )
  w.oval(cream, F.Wool, [0, h - 0.07, z * 0.622], [wide * 0.866, 0.496, 0.343])
  if (rat)
    for (const d of sides) {
      w.relief(
        rye ? linen : leather,
        [
          [0.126 * d, 1.34, -0.487, 0.059],
          [0.353 * d, 1.093, 0.089, 0.061],
          [wide * d, h, 0.112, 0.062],
          [0.226 * d, h - 0.28, 0.147, 0.051]
        ],
        0.481,
        F.Hide
      )
    }
  for (const d of sides)
    for (const j of sides) {
      const key = 'Leg' + d + ':' + j,
        x = d * wide * 0.712,
        lz = reach * j
      const front = j === 1,
        foot = hoof ? 0.172 : rat ? 0.108 : lynx ? 0.131 : 0.149
      const ankle = lean && !front ? -0.296 : rat && !front ? -0.18 : front ? -0.023 : -0.165
      w.pivot(key, 'Root', [x, h, lz], (n, a) => {
        const { hit, wind, step, fall, hurt, block, calm, clock } = a
        const paw =
          front && d === 1 ? (wolf ? 0.93 * calm : boar ? 0.47 * wind * Math.max(0, sin(clock * 10)) : 0) : 0
        n.rotation.x =
          -j * step * d * 0.52 -
          j * (leap ? 0.75 : 0.348) * hit +
          j * (0.115 * wind + 0.231 * block) -
          paw +
          0.137 * hurt * j -
          j * 0.72 * fall
        n.position.y += 0.03 * Math.abs(step) + 0.078 * hit + 0.13 * paw - 0.046 * wind - 0.202 * fall
        n.rotation.z = d * (0.053 * block + 0.087 * hurt + 0.354 * fall)
      })
      const thick = wide * (front ? (pack ? 0.519 : lean ? 0.375 : 0.47) : lean ? 0.491 : 0.592),
        knee = h * (lean ? 0.628 : 0.643)
      const haunch: Knot[] = [
        [x, h + 0.306, lz, 0.056],
        [x, h + 0.055, lz, thick],
        [x, knee, lz + (front ? -0.063 : 0.087), thick * 0.849],
        [x, knee - 0.151, lz + ankle * 0.6, thick * 0.464]
      ]
      if (lynx) w.sweep(fur, F.Wool, haunch, w.res(24, 16), 5)
      else w.relief(fur, haunch, 1, F.Hair)
      if (pack || lean)
        for (let i = 0; i < 4; i++) {
          const a = 0.344 * i - 0.511
          w.relief(
            i === 0 ? cream : fur,
            [
              [x + d * 0.032, h + 0.191, lz + thick * sin(a), 0.105],
              [x + d * thick * 0.827, h - 0.059, lz + thick * sin(a), 0.106],
              [x + d * thick * 0.98, knee - 0.066, lz + thick * sin(a) - 0.036, 0.005]
            ],
            0.775,
            F.Hair
          )
        }
      w.pivot('Hock' + d + ':' + j, key, [x, knee, lz], (n, a) => {
        n.rotation.x = j * (0.298 * a.wind + 0.19 * a.step * d + 0.303 * a.fall)
      })
      const radius = pack ? 0.151 : lean ? 0.096 : rat ? 0.089 : 0.12
      w.relief(
        hoof ? dark : lean ? fur : cream,
        [
          [x, knee + 0.04, lz, radius * 1.233],
          [x, h * 0.381, lz + ankle, radius * 1.134],
          [x, foot + 0.071, lz + ankle * 0.544, radius],
          [x, foot * 0.651, lz + 0.072, radius * 0.868]
        ],
        1,
        F.Hide
      )
      const fx = x + d * 0.026,
        temp = new Vector3()
      // 蓄力时跗节折起，反向转踝使掌面贴地。离地后由髋部前摆带动，避免脚趾穿过地面。
      w.pivot('Foot' + d + ':' + j, 'Hock' + d + ':' + j, [fx, foot, lz + 0.081], (n, a) => {
        const shin = n.parent!,
          thigh = shin.parent!
        n.quaternion.copy(thigh.quaternion).multiply(shin.quaternion).invert()
        const lifted = Math.min(1, a.hit + 0.5 * a.fall + (wolf && front && d === 1 ? a.calm : 0))
        n.rotation.x *= 1 - 0.47 * lifted
        temp
          .copy(n.position)
          .applyQuaternion(shin.quaternion)
          .add(shin.position)
          .applyQuaternion(thigh.quaternion)
          .add(thigh.position)
        thigh.position.y += Math.max(0, foot - temp.y)
      })
      if (hoof) {
        const r = pack ? 0.126 : 0.091
        for (const k of sides)
          w.loft(pack ? 0x664e4a : iron, F.Hide, [
            [fx + r * k, 0, lz + 0.09, r, r * 1.72],
            [fx + r * 0.89 * k, 0.052, lz + 0.08, r * 1.08, r * 1.98],
            [fx + r * 0.57 * k, 0.214, lz, r * 0.834, r * 1.27]
          ])
        if (pack) {
          w.band(linen, [fx, 0.193, lz + 0.023], 0.174, 0.174, 0.021, F.Scale)
          for (let i = 0; i < 6; i++)
            w.relief(
              cream,
              [
                [x, 0.369, lz, 0.07],
                [x + 0.134 * d * cos(i), 0.301, lz + 0.126 * sin(i), 0.074],
                [x + 0.189 * d * cos(i), 0.154, lz + 0.189 * sin(i), 0.006]
              ],
              0.818,
              F.Hair
            )
        }
      } else {
        const pad = lynx ? 0.241 : rat && front ? 0.117 : 0.155,
          spread = pad * 0.59
        w.oval(cream, F.Wool, [fx, foot, lz + 0.081], [pad, foot, lynx ? 0.256 : 0.191])
        for (let t = -1; t <= 1; t++) {
          const tc = rat ? 0xd7876a : cream,
            tz = lz + (lynx ? 0.246 : 0.189) + 0.046 * (1 - Math.abs(t))
          w.oval(
            tc,
            F.Hide,
            [fx + t * spread, 0.078, tz],
            [pad * 0.43, 0.076, rat && !front ? 0.147 : pad * 0.631],
            w.res(12, 6)
          )
          if (!rat)
            w.relief(lynx ? iron : dark, [
              [fx + t * spread, 0.101, tz + 0.073, 0.031],
              [fx + t * spread, 0.088, tz + 0.13, 0.026],
              [fx + t * spread * 1.093, 0.028, tz + (lynx ? 0.19 : 0.146), 0.002]
            ])
        }
      }
    }
  w.pivot('Tail', 'Rib', [0, h, -dz], (n, a) => {
    n.rotation.set(0.24 * a.hit - 0.21 * a.wind, 0.312 * sin(a.clock * 3) + 0.38 * a.step, 0.2 * a.hurt)
  })
  if (rat) {
    w.relief(
      0xe39786,
      [
        [0, h, -0.67, 0.081],
        [0.207, 0.391, -1, 0.075],
        [0.572, 0.145, -1.2, 0.058],
        [0.824, 0.234, -1.124, 0.041],
        [0.94, 0.491, -1.004, 0.024],
        [0.789, 0.596, -0.9, 0.008]
      ],
      1,
      F.Skin
    )
    if (w.lookId === 'armor1') grain(w, 1, 0.781, 0.577, -1)
  } else if (boar) {
    w.line(
      dark,
      F.Hide,
      [
        [0, h, -0.868],
        [0.03, 1.176, -1.138],
        [0.216, 1.13, -1.126],
        [0.172, 0.997, -1.134],
        [0.046, 1.06, -1.17],
        [0.153, 1.332, -1.107]
      ],
      0.037,
      3
    )
  } else {
    const end = lynx ? -1.21 : lean ? -1.935 : -1.548
    w.relief(
      fur,
      [
        [0, h, -dz, 0.119],
        [0.145, h * 0.94, -1.173, lean ? 0.23 : 0.171],
        [0.27, h * 0.945, end + 0.132, lean ? 0.293 : 0.213],
        [0.416, h + 0.327, end, 0.063]
      ],
      1,
      F.Hair
    )
    w.relief(
      lynx ? dark : cream,
      [
        [0.265, h * 0.91, end + 0.13, 0.143],
        [0.383, h + 0.157, end, 0.175],
        [0.472, h + 0.483, end + 0.039, 0.007]
      ],
      1,
      F.Hair
    )
  }
  if (rat) supplies(w)
  if (armored) armour(w)
  if (boar || pack) {
    w.pivot('Mane', 'Rib', [0, h + 0.3, 0], (n, a) => {
      n.rotation.x = 0.27 * a.wind - 0.36 * a.hit + 0.21 * a.hurt * sin(22 * a.p)
    })
    for (let j = 0; j < (pack ? 10 : 8); j++)
      for (let d = -1; d <= 1; d++) {
        const l = 0.69 - 0.055 * j - 0.12 * Math.abs(d),
          x = 0.187 * d,
          k = 0.48 - 0.15 * j
        w.relief(
          j % 3 === 0 ? fur : dark,
          [
            [x, h + 0.191, k, 0.177],
            [x, h + 0.287 + 0.429 * l, k - 0.047, 0.173],
            [x * 1.17, h + 0.317 + l, k - 0.239, 0.006]
          ],
          1,
          F.Hair
        )
      }
  }
  if (pack) {
    for (const d of sides) {
      w.bone = 'Rib'
      w.rope([0, 1.856, -0.4], [d * 0.746, 1.26, -0.464], 0.061)
      for (let j = 0; j < 4; j++) {
        const k = 0.29 - 0.313 * j
        w.loft(
          j % 2 ? 0xa2bec3 : 0xe7d4bc,
          F.Scale,
          [
            [0.81 * d, 1.16, k, 0.08, 0.07],
            [0.762 * d, 1.32, k, 0.203, 0.26],
            [0.574 * d, 1.632, k, 0.273, 0.27],
            [0.42 * d, 1.854 - j * 0.039, k, 0.162, 0.185],
            [0.325 * d, 1.927 - j * 0.021, k, 0.043, 0.08]
          ],
          0.024,
          8
        )
      }
      w.relief(
        red,
        [
          [0.51 * d, 1.8, -0.5, 0.105],
          [0.91 * d, 1.45, -0.48, 0.128],
          [1.013 * d, 0.944, -0.561, 0.106],
          [0.961 * d, 0.65, -0.391, 0.119]
        ],
        0.224,
        F.Wool,
        [0, 0, 1]
      )
    }
    // 幼兽藏到后蹄内侧，母兽进入护幼姿势时探头。
    w.pivot('Calf', 'Root', [0, 0.47, 0], (n, a) => {
      n.position.x = -0.24 * a.block
      n.rotation.y = -0.43 * a.block
    })
    w.loft(0xb16c49, F.Wool, [
      [0, 0.171, -0.077, 0.079, 0.214],
      [0, 0.291, -0.061, 0.226, 0.361],
      [0, 0.443, -0.053, 0.253, 0.411],
      [0, 0.578, -0.1, 0.177, 0.314],
      [0, 0.606, -0.09, 0.052, 0.087]
    ])
    for (const d of sides)
      for (const j of sides) {
        const x = 0.134 * d,
          k = 0.228 * j
        w.relief(
          0xb16c49,
          [
            [x, 0.419, k, 0.104],
            [x, 0.248, k, 0.079],
            [x, 0.078, k - 0.023, 0.045]
          ],
          1,
          F.Hair
        )
        for (const toe of sides)
          w.oval(dark, F.Hide, [x + 0.032 * toe, 0.053, k + 0.009], [0.042, 0.05, 0.085], w.res(11, 6))
      }
    w.pivot('CalfHead', 'Calf', [0, 0.466, 0.219], (n, a) => {
      n.rotation.y = 0.26 * sin(a.clock * 2.44) - 0.51 * a.block
      n.rotation.x = -0.203 * a.wave
    })
    w.oval(0xb98363, F.Wool, [0, 0.484, 0.314], [0.218, 0.191, 0.228])
    for (const d of sides) {
      w.eye('CalfHead', d, 0.116, 0.516, 0.488, 0.057, 0x996132, 0.484, false)
      w.relief(
        dark,
        [
          [d * 0.099, 0.578, 0.309, 0.072],
          [d * 0.211, 0.631, 0.236, 0.067],
          [d * 0.337, 0.582, 0.17, 0.004]
        ],
        0.529,
        F.Hide
      )
      w.relief(
        linen,
        [
          [d * 0.123, 0.598, 0.378, 0.057],
          [d * 0.183, 0.706, 0.347, 0.044],
          [d * 0.179, 0.785, 0.274, 0.006]
        ],
        1,
        F.Scale
      )
      w.relief(
        cream,
        [
          [d * 0.091, 0.607, 0.46, 0.026],
          [d * 0.127, 0.627, 0.449, 0.061],
          [d * 0.161, 0.572, 0.391, 0.008]
        ],
        0.511,
        F.Hair
      )
    }
    w.oval(linen, F.Hide, [0, 0.408, 0.522], [0.131, 0.084, 0.095])
    for (const d of sides) w.pin([d * 0.052, 0.421, 0.608], 0.021, dark)
  }
  w.pivot('Head', 'Rib', [0, y - 0.057, z - 0.267], (n, a) => {
    n.rotation.set(
      (boar ? 0.4 : 0.182) * a.wind +
        (boar ? -0.54 : 0.144) * a.hit -
        0.26 * a.hurt +
        0.248 * a.block +
        0.112 * a.calm,
      0.072 * a.wave + 0.141 * a.hurt - 0.49 * a.shift + 0.339 * a.calm,
      0.122 * a.calm
    )
    n.position.y += 0.016 * a.wave
  })
  const face = pack ? 0.463 : lean ? 0.438 : rat ? 0.473 : boar ? 0.556 : lynx ? 0.551 : 0.513
  w.socket('Hit', 'Head', [0, y + 0.106, z + face * 0.963])
  w.loft(
    fur,
    F.Wool,
    [
      [0, y - (pack ? 0.584 : 0.389), z, 0.142, 0.192, 0.44],
      [0, y - (pack ? 0.421 : 0.293), z + 0.015, face * (pack ? 0.693 : 0.86), 0.389],
      [0, y - 0.024, z, face * 1.05, 0.485],
      [0, y + 0.224, z - 0.045, face * 0.949, 0.411],
      [0, y + 0.43, z - 0.078, face * 0.669, 0.29],
      [0, y + 0.489, z - 0.077, 0.022, 0.026]
    ],
    0.008,
    w.res(36, 19),
    2
  )
  const muzzle = lean ? 0.929 : pack ? 0.725 : boar ? 0.728 : rat ? 0.561 : lynx ? 0.571 : 0.536
  const noseZ = z + muzzle,
    noseY = y - (pack ? 0.458 : lynx ? 0.049 : 0.119)
  for (const d of sides) {
    const ear = 'Ear' + d,
      ex = d * face * 0.724
    w.pivot(ear, 'Head', [ex, y + 0.223, z], (n, a) => {
      n.rotation.set(
        -0.48 * a.wind - 0.84 * a.hurt + 0.18 * a.wave,
        0.139 * d * a.calm,
        -d * (0.27 * a.hit + 0.58 * a.block)
      )
    })
    if (rat) {
      const r = rye ? 0.473 : 0.292
      w.oval(fur, F.Skin, [ex * 1.26, y + 0.393, z - 0.061], [0.286, r, 0.099], w.res(24, 13), d * 0.51)
      w.oval(
        0xdb8573,
        F.Skin,
        [ex * 1.313, y + 0.383, z - 0.021],
        [0.237, r * 0.852, 0.097],
        w.res(24, 13),
        d * 0.51
      )
      w.relief(
        0xffb594,
        [
          [ex, y + 0.251, z + 0.09, 0.053],
          [ex * 1.283, y + 0.398, z + 0.09, 0.032],
          [ex * 1.466, y + 0.449, z + 0.082, 0.006]
        ],
        1,
        F.Skin
      )
    } else if (hoof) {
      const dx = pack ? 0.981 : 0.66
      for (const k of [0, 1]) {
        const z0 = z + 0.013 + k * 0.068
        w.relief(
          k ? 0xca7964 : dark,
          [
            [d * 0.203, y + 0.19, z0, 0.077],
            [d * 0.489, y + 0.336, z0 - 0.132, 0.199 - 0.075 * k],
            [d * dx * 0.858, y + (pack ? 0.227 : 0.433), z0 - 0.149, 0.179 - 0.057 * k],
            [d * dx, y + (pack ? 0.018 : 0.317), z0 - 0.095, 0.007]
          ],
          0.441,
          k ? F.Skin : F.Hair,
          [0, 1, 0]
        )
      }
    } else {
      const ey = y + (lean ? 0.681 : 0.793),
        dx = ex * (lean ? 1.446 : 1.26)
      for (const k of [0, 1]) {
        const t = 1 - k * 0.35
        w.relief(
          k ? 0xd78870 : dark,
          [
            [ex, y + 0.192, z - 0.108 + 0.071 * k, 0.21 * t],
            [ex * 1.145, y + 0.459, z - 0.146 + 0.089 * k, 0.173 * t],
            [dx, ey - 0.09 * k, z - 0.208 + 0.086 * k, 0.014]
          ],
          0.449,
          k ? F.Skin : F.Hair
        )
      }
      if (lynx)
        for (let j = 0; j < 4; j++)
          w.relief(
            coal,
            [
              [dx, ey - 0.12, z - 0.211, 0.035],
              [dx + d * 0.013 * j, ey + 0.032, z - 0.24, 0.031],
              [dx + d * 0.051 * j, ey + 0.188 - j * 0.017, z - 0.398, 0.001]
            ],
            1,
            F.Hair
          )
    }
    w.bone = 'Head'
    if (lean) {
      for (let i = 0; i < 5; i++) {
        const yt = y + 0.162 - 0.087 * i
        w.relief(
          i % 2 ? cream : fur,
          [
            [d * 0.251, yt, z + 0.276, 0.084],
            [d * 0.418, yt - 0.028, z + 0.12, 0.091],
            [d * (0.561 + 0.036 * sin(i)), yt - 0.072, z - 0.169, 0.009]
          ],
          0.827,
          F.Hair
        )
      }
      w.relief(
        cream,
        [
          [d * 0.088, y + 0.091, z + 0.444, 0.037],
          [d * 0.183, y + 0.194, z + 0.403, 0.067],
          [d * 0.359, y + 0.244, z + 0.117, 0.005]
        ],
        0.751,
        F.Hair
      )
    } else if (lynx) {
      for (let j = 0; j < 7; j++) {
        const t = j / 6,
          yt = y + 0.172 - 0.29 * t
        w.relief(
          j % 3 ? cream : dark,
          [
            [d * 0.351, yt, z + 0.229, 0.066],
            [d * 0.529, yt - 0.096 * t, z + 0.271, 0.097],
            [d * (0.73 - 0.13 * t), yt - 0.354 * t, z + 0.054, 0.004]
          ],
          0.94,
          F.Hair
        )
      }
      for (let i = 0; i < 4; i++) {
        const b = i * 0.069
        w.relief(
          dark,
          [
            [d * (0.147 + b), y + 0.191, z + 0.352 - b, 0.011],
            [d * (0.155 + b), y + 0.31, z + 0.264 - b, 0.046],
            [d * (0.127 + b), y + 0.419, z + 0.111 - b, 0.004]
          ],
          0.579,
          F.Hair
        )
      }
    } else if (boar || pack) {
      for (let i = 0; i < 5; i++) {
        const x = face * (0.535 + 0.098 * i),
          yt = y + 0.11 - 0.057 * i
        w.relief(
          i % 2 ? dark : fur,
          [
            [d * x, yt, z + 0.008, 0.107],
            [d * x, yt - 0.19, z + 0.124, 0.154],
            [d * x, yt - (pack ? 0.694 : 0.426), z - 0.084, 0.004]
          ],
          1,
          F.Hair
        )
      }
    } else if (rat) {
      const spot = flour ? 0xffecce : chest ? 0x61282a : top ? 0xffb963 : 0xea9672
      w.oval(spot, F.Wool, [d * 0.318, y - 0.043, z + 0.329], [0.11, 0.067, 0.078], w.res(14, 7), d * 0.646)
      if (flour || rye)
        w.relief(
          cream,
          [
            [d * 0.064, y + 0.231, z + 0.371, 0.005],
            [d * 0.123, y + 0.307, z + 0.291, 0.028],
            [d * 0.212, y + 0.362, z + 0.211, 0.006]
          ],
          0.417,
          F.Wool
        )
    }
    w.eye(
      'Head',
      d,
      face * (boar ? 0.668 : 0.541),
      y + (pack ? 0.141 : 0.082),
      z + (boar ? 0.314 : 0.387),
      rat ? 0.125 : boar ? 0.086 : pack ? 0.099 : lean ? 0.132 : 0.143,
      lynx ? 0x9bdc66 : wolf ? 0x7ae8f4 : 0xffa23f,
      boar ? 0.783 : 0.524,
      !(rat || pup || pack)
    )
    if (pack) {
      w.relief(
        0xf1d49e,
        [
          [d * 0.29, y + 0.262, z + 0.011, 0.164],
          [d * 0.586, y + 0.516, z, 0.138],
          [d * 0.854, y + 0.81, z - 0.17, 0.08],
          [d * 0.808, y + 1.016, z - 0.407, 0.004]
        ],
        1,
        F.Scale
      )
      w.relief(
        0xd49654,
        [
          [d * 0.596, y + 0.57, z - 0.051, 0.087],
          [d * 0.823, y + 0.629, z - 0.166, 0.066],
          [d * 0.974, y + 0.802, z - 0.226, 0.003]
        ],
        1,
        F.Scale
      )
    }
  }
  if (pack) {
    w.relief(
      cream,
      [
        [0, y + 0.151, z + 0.323, 0.106],
        [0, y - 0.157, z + 0.461, 0.218],
        [0, noseY, z + 0.586, 0.247]
      ],
      0.85,
      F.Wool
    )
    for (let i = -2; i <= 2; i++)
      w.relief(
        i % 2 ? dark : fur,
        [
          [i * 0.098, y + 0.363, z + 0.051, 0.139],
          [i * 0.109, y + 0.392, z + 0.254, 0.103],
          [i * 0.078, y + 0.196 - 0.101 * cos(i), z + 0.454, 0.009]
        ],
        0.78,
        F.Hair
      )
    w.line(
      red,
      F.Wool,
      [
        [-0.408, y - 0.014, z + 0.264],
        [-0.236, noseY + 0.136, z + 0.538],
        [0, noseY + 0.134, z + 0.692],
        [0.236, noseY + 0.136, z + 0.538],
        [0.408, y - 0.014, z + 0.264]
      ],
      0.035,
      3
    )
  } else if (lean) {
    w.relief(
      cream,
      [
        [0, y - 0.106, z + 0.211, 0.298],
        [0, y - 0.127, z + 0.476, 0.258],
        [0, noseY - 0.044, noseZ - 0.134, 0.181],
        [0, noseY, noseZ, 0.103]
      ],
      0.683,
      F.Wool
    )
    w.relief(
      fur,
      [
        [0, y + 0.179, z + 0.301, 0.128],
        [0, y + 0.029, z + 0.536, 0.153],
        [0, noseY + 0.054, noseZ - 0.075, 0.107]
      ],
      0.694,
      F.Wool
    )
  } else if (lynx) {
    for (const d of sides) {
      w.oval(cream, F.Wool, [d * 0.117, y - 0.127, z + 0.451], [0.169, 0.128, 0.143])
      for (let i = 0; i < 3; i++)
        w.pin([d * (0.099 + 0.042 * i), y - 0.119 - 0.027 * sin(i), z + 0.586 - 0.014 * i], 0.014, dark)
    }
  } else
    w.oval(cream, F.Wool, [0, y - 0.144, noseZ - 0.211], [rat ? 0.244 : boar ? 0.316 : 0.269, 0.182, 0.25])
  const nr = boar ? 0.281 : pack ? 0.255 : rat ? 0.084 : lynx ? 0.088 : 0.122
  const tint = rat || boar ? 0xc56460 : lynx ? 0x6f3332 : pack ? 0x573536 : coal
  if (lynx || rat)
    w.loft(
      tint,
      F.Hide,
      [
        [0, noseY - 0.049, noseZ, 0.018, 0.019],
        [0, noseY + 0.004, noseZ, nr, 0.064],
        [0, noseY + 0.036, noseZ, nr, 0.043],
        [0, noseY + 0.052, noseZ, 0.019, 0.026]
      ],
      0,
      w.res(15, 8)
    )
  else w.oval(tint, F.Hide, [0, noseY, noseZ], [nr, nr * 0.706, nr * 0.592], w.res(24, 12))
  for (const d of sides) {
    if (!lynx && !rat)
      w.oval(
        coal,
        F.Hide,
        [nr * 0.482 * d, noseY + 0.01, noseZ + nr * 0.479],
        [nr * 0.18, nr * 0.281, nr * 0.113],
        w.res(12, 7)
      )
    if (rat || lynx || pup)
      for (let j = 0; j < 3; j++) {
        const path: Knot[] = [
          [0.177 * d, y - 0.127 - j * 0.036, noseZ - 0.01, 0.006],
          [0.359 * d, y - 0.128 - j * 0.052, noseZ + 0.038, 0.005],
          [0.667 * d, y + 0.036 - j * 0.133, noseZ + 0.012, 0.001]
        ]
        w.relief(0x633833, path, 1, F.Hair)
      }
  }
  w.pivot('Jaw', 'Head', [0, y - 0.239, z + 0.195], (n, a) => {
    n.rotation.x = 0.234 * a.wind + 0.204 * a.hurt + 0.04 * a.wave
  })
  w.oval(
    cream,
    F.Hide,
    [0, noseY - (pack ? 0.109 : 0.171), noseZ - 0.232],
    [0.204, 0.109, lean ? 0.301 : 0.219]
  )
  w.oval(coal, F.Hide, [0, noseY - 0.127, noseZ - 0.201], [0.177, 0.04, lean ? 0.242 : 0.205])
  if (boar || armored)
    for (const d of sides) {
      w.relief(
        linen,
        [
          [d * 0.184, y - 0.29, z + 0.415, 0.135],
          [d * 0.359, y - 0.217, z + 0.655, 0.103],
          [d * 0.419, y - 0.079, z + 0.741, 0.065],
          [d * 0.403, y + (d === 1 && boar ? 0.029 : 0.158), z + 0.715, d === 1 && boar ? 0.049 : 0.002]
        ],
        1,
        F.Scale
      )
    }
  if (wolf && !pup) {
    w.pivot('Ribbon', 'Jaw', [0.059, y - 0.234, noseZ], (n, a) => {
      n.rotation.z = 0.19 * a.wave + 0.25 * a.hit
      n.scale.y = 1 - 0.99 * a.calm
    })
    w.sweep(
      red,
      F.Wool,
      [
        [0.022, y - 0.226, noseZ, 0.047],
        [0.231, 0.887, noseZ - 0.104, 0.133],
        [0.341, 0.655, noseZ - 0.281, 0.164],
        [0.336, 0.266, reach + 0.164, 0.096]
      ],
      w.res(14, 7),
      5,
      0.164,
      [1, 0, 0],
      (t) => ['Ribbon', 'Hock1:1', Math.max(0, t - 0.66) / 0.34]
    )
    w.ring(edge, F.Brass, [0.327, 0.698, noseZ - 0.179], 0.062, 0.064, 0.01)
    for (let i = 0; i < 8; i++) {
      const a = (tau * i) / 8
      w.pin([0.327 + 0.092 * sin(a), 0.698 + 0.092 * cos(a), noseZ - 0.181], 0.011)
    }
    w.bone = 'Hock1:1'
    for (let j = 0; j < 3; j++)
      w.band(linen, [0.311, 0.226 + 0.037 * j, reach + 0.041], 0.134, 0.14, 0.014, F.Wool)
  }
  w.bone = 'Head'
  if (rat)
    for (const d of sides) w.oval(linen, F.Scale, [d * 0.04, y - 0.253, noseZ + 0.007], [0.043, 0.08, 0.031])
  if (armored) {
    w.loft(bronze, F.Bronze, [
      [0, y + 0.218, z - 0.033, 0.618, 0.538],
      [0, y + 0.308, z - 0.04, 0.617, 0.531],
      [0, y + 0.534, z - 0.114, 0.437, 0.43],
      [0, y + 0.615, z - 0.129, 0.037, 0.047]
    ])
    w.band(edge, [0, y + 0.224, z - 0.039], 0.616, 0.549, 0.031)
    w.ring(edge, F.Brass, [0, y + 0.304, z + 0.494], 0.12, 0.121, 0.032)
    w.oval(glow, F.Glow, [0, y + 0.304, z + 0.49], [0.117, 0.117, 0.067])
  } else {
    if (!pack && !lean && !lynx && !boar)
      for (let i = -1; i <= 1; i++)
        w.relief(
          i === 0 ? dark : fur,
          [
            [0.116 * i, y + 0.361, z - 0.129, 0.127],
            [0.099 * i, y + 0.454, z + 0.036, 0.109],
            [0.062 * i, y + 0.58 - 0.044 * i, z + 0.141, 0.007]
          ],
          0.72,
          F.Hair
        )
  }
  w.socket('Tip', 'Head', [0, noseY, noseZ + nr * 0.571])
  const mesh = w.build(rat ? 0.754 : pup ? 0.484 : pack ? 1.026 : 1)
  if (lynx) {
    // 斑纹绘制在毛面顶点上，随肩胛与肘部运动。
    for (const body of mesh.children)
      if (body instanceof SkinnedMesh) {
        const { position, color, skinIndex } = body.geometry.attributes
        for (let i = 0; i < position.count; i++) {
          const joint = body.skeleton.bones[skinIndex.getX(i)].name
          if (joint !== 'Rib' && !joint.startsWith('Leg')) continue
          const x = position.getX(i),
            y = position.getY(i),
            z = position.getZ(i)
          const u = sin(21 * x + 29 * z + 2.4 * sin(12 * y)),
            v = cos(31 * y + 11 * z + 3.25 * cos(x * 9))
          const value = 1 - 0.813 * Math.min(1, Math.max(0, (u + v - 1.04) * 2))
          color.setXYZ(i, color.getX(i) * value, color.getY(i) * value, color.getZ(i) * value)
        }
      }
  }
  return mesh
}
