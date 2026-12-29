import { Finish as F, tau, cos, sin, sides, range, type Point } from '../sculpt'
import { Rig, edge, iron, bronze, brass, enamel, linen, glow, leather } from './rig'

// 齿轮和绳盘共用轴颈规格；齿顶、轮腹、两面轮辐和护圈分开受光。
export function gear(w: Rig, [x, y, z]: Point, r: number, side = false, c = bronze, teeth = 14) {
  const p = (a: number, l: number, t: number): Point =>
    side
      ? [x + r * t, y + r * l * cos(a), z + r * l * sin(a)]
      : [x + r * l * sin(a), y + r * l * cos(a), z + r * t]
  const n = teeth * 4
  w.surface(c, F.Bronze, n, 5, (u, v) => {
    const t = Math.round(5 * v)
    const cut = Math.round(u * n) % 4 < 2 ? 0.865 : 1
    const length = [0.683, 0.807, cut, cut, 0.811, 0.683][t]
    return {
      p: p(tau * u, length, [-0.139, -0.148, -0.086, 0.086, 0.148, 0.139][t]),
      light: [0.46, 0.81, 0.81, 1, 1.15, 0.82][t]
    }
  })
  const ring = (t: number) => range(teeth * 2 + 1).map((i) => p((tau * i) / (teeth * 2), 0.694, t))
  for (const d of sides) w.line(brass, F.Brass, ring(0.114 * d), r * 0.047)
  for (let j = 0; j < 6; j++) {
    const a = (j * tau) / 6
    w.relief(
      j === 0 ? edge : c,
      [
        [...p(a, 0.159, 0), r * 0.121],
        [...p(a + 0.18, 0.429, 0), r * 0.073],
        [...p(a, 0.736, 0), r * 0.091]
      ],
      1,
      F.Brass
    )
  }
  w.rod(p(0, 0, -0.195), p(0, 0, 0.195), 0.271 * r, iron, F.Enamel)
  w.rod(p(0, 0, -0.232), p(0, 0, 0.232), 0.158 * r, edge, F.Brass, 6)
}

export function spool(w: Rig, [x, y, z]: Point, r: number, length: number, rope = true) {
  const at = (d: number): Point => [x + length * d, y, z]
  w.rod(at(-0.655), at(0.655), r * 0.404, iron, F.Enamel)
  w.rod(at(-0.46), at(0.46), r * 0.714, leather, F.Hide)
  const loops = Math.ceil((length / r) * 4)
  if (rope) {
    const n = w.res(18, 9) * loops
    w.line(
      linen,
      F.Wool,
      range(n + 1).map((i) => [
        x + length * (i / n - 0.5) * 0.874,
        y + 0.731 * r * cos((i * tau * loops) / n),
        z + 0.731 * r * sin((i * tau * loops) / n)
      ]),
      r * 0.115,
      1,
      w.res(7, 4)
    )
  } else
    for (let i = 0; i < 12; i++) {
      const a = (tau * i) / 12
      const p = (d: number): Point => [x + d * length * 0.484, y + r * 0.731 * cos(a), z + r * 0.731 * sin(a)]
      w.rod(p(-1), p(1), 0.059 * r, brass)
    }
  for (const d of sides) {
    w.rod(at(0.447 * d), at(0.538 * d), r * 0.945, enamel, F.Enamel, w.res(32, 16))
    gear(w, at(0.549 * d), r * 1.04, true)
  }
}

export function lamp(w: Rig, [x, y, z]: Point, r: number, light = glow) {
  const p = (i: number, j: number, k: number): Point => [x + r * i, y + r * j, z + r * k]
  w.oval(light, F.Glow, [x, y, z], [r, r * 1.491, r])
  for (const d of sides) {
    w.band(edge, p(0, 1.158 * d, 0), r * 0.775, r * 0.775, 0.145 * r)
    w.rod(p(0, 1.247 * d, 0), p(0, 1.456 * d, 0), 0.868 * r, bronze)
  }
  for (let i = 0; i < 6; i++) {
    const a = (i * tau) / 6 + 0.45
    w.line(
      iron,
      F.Brass,
      [-1, 0, 1].map((j) => p(sin(a) * (j ? 0.777 : 1.04), j * 1.2, cos(a) * (j ? 0.777 : 1.04))),
      0.081 * r,
      3
    )
  }
  w.ring(brass, F.Brass, p(0, 1.93, 0), 0.437 * r, 0.548 * r, 0.107 * r)
}

export function hook(w: Rig, [x, y, z]: Point, r: number, d = 1) {
  const p = (a: number, b: number): Point => [x + a * r * d, y + r * b, z]
  w.rod(p(0, 0.62), p(0, -0.153), r * 0.248, iron, F.Enamel)
  w.rod(p(0, 0.431), p(0, 0.222), r * 0.337, brass, F.Brass)
  w.relief(
    bronze,
    [
      [...p(0, 0), 0.21 * r],
      [...p(-0.429, -0.634), 0.211 * r],
      [...p(-0.061, -1.204), 0.17 * r],
      [...p(0.498, -1.077), 0.133 * r],
      [...p(0.69, -0.472), 0.008 * r]
    ],
    1,
    F.Brass
  )
}

export function foot(w: Rig, x: number, z: number, r: number, c = iron) {
  w.loft(
    c,
    F.Bronze,
    [
      [x, 0, z, r * 0.887, r * 0.91, 0.434],
      [x, 0.064, z, r, r],
      [x, 0.138, z, r, r],
      [x, 0.203, z, r * 0.844, r * 0.84],
      [x, 0.285, z, r * 0.655, r * 0.676],
      [x, 0.294, z, 0.016, 0.019]
    ],
    0.004,
    w.res(18, 9)
  )
  w.band(brass, [x, 0.142, z], r, r, 0.019)
}
