import * as T from 'three'
import { Sculpt, clamp, sin, cos, PI, tau, range, type Point, type Knot, Finish as F } from '../sculpt'

export const brass = 0xe69c48,
  edge = 0xffdd86,
  bronze = 0xb6633c,
  iron = 0x344055,
  enamel = 0x126176,
  coal = 0x231f35,
  glow = 0x5df2dc,
  linen = 0xf4d6a3,
  red = 0xae3033,
  leather = 0x743c32
export type Condition = { broken?: boolean; ally?: boolean }
export function sample(move: string, p: number, clock: number, state: Condition = {}) {
  p = clamp(p)
  const flag = (...ids: string[]) => ids.includes(move)
  const wave = sin(clock * 2.94),
    read = flag('Ready')
  const fall = flag('Down')
    ? 1
    : flag('Fall')
      ? T.MathUtils.smoothstep(p, 0.04, 0.76)
      : flag('Rise')
        ? 1 - T.MathUtils.smoothstep(p, 0.07, 0.9)
        : 0
  const hurt = flag('Heavy', 'Recoil', 'Hurt', 'Blocked', 'Fall')
    ? sin(PI * Math.sqrt(p)) * (flag('Heavy', 'Fall') ? 1.55 : flag('Blocked') ? 0.62 : 1)
    : 0
  const block = flag('Guard', 'Blocked', 'shelter', 'crouch') ? sin(PI * p) ** 0.65 : 0
  const shift = flag('Shift') ? sin(PI * p) : 0
  const calm = flag('Calm') ? T.MathUtils.smoothstep(p, 0.05, 0.86) : 0
  const ally = flag('Ally', 'answer') || state.ally ? 1 : 0
  const drive = !flag(
    'Walk',
    'Run',
    'Idle',
    'Ready',
    'Heavy',
    'Recoil',
    'Hurt',
    'Fall',
    'Down',
    'Rise',
    'Guard',
    'Blocked',
    'Shift',
    'Ally',
    'Calm',
    'shelter',
    'crouch',
    'answer'
  )
  const strong = flag('Charge', 'charge', 'rush', 'pounce', 'dive', 'ram', 'bash', 'crash', 'flood', 'claw')
  const wind = read ? 0.8 + 0.14 * wave : drive ? sin(PI * clamp(p / 0.46)) : 0
  const hit = drive ? sin(PI * clamp((p - 0.31) / 0.5)) ** 2 * (strong ? 1.24 : 1) : 0
  const turn = drive ? T.MathUtils.smoothstep(p, 0.28, 0.87) : 0
  const stride = flag('Run') ? 1 : 0.55
  const step = flag('Walk', 'Run')
    ? stride * sin(tau * p)
    : drive
      ? sin(PI * p * (strong ? 8 : 4)) * sin(PI * p)
      : 0
  const bounce = drive ? sin(PI * clamp((p - 0.39) / 0.56)) ** 2 : 0
  return {
    move,
    flag,
    p,
    clock,
    wave,
    fall,
    hurt,
    block,
    shift,
    calm,
    ally,
    wind,
    hit,
    turn,
    step,
    bounce,
    strong,
    broken: !!state.broken
  }
}
export type Frame = ReturnType<typeof sample>
type Motion = (node: T.Bone, pose: Frame) => void
const animators = new WeakMap<T.Group, (pose: Frame) => void>()
export function animate(g: T.Group, pose: Frame) {
  animators.get(g)?.(pose)
}

// 同一动物的肢体与随身物共用蒙皮。位置用站姿世界坐标雕刻，动作只改局部变换。
export class Rig extends Sculpt {
  private actions: ((pose: Frame) => void)[] = []
  private sockets: (() => void)[] = []
  constructor(
    readonly kind: string,
    readonly lookId: string,
    near: boolean
  ) {
    const root = new T.Bone()
    root.name = 'Root'
    super(root, near)
    this.bone = 'Root'
    this.group.name = lookId
  }
  pivot(name: string, parent: string, at: Point, motion?: Motion) {
    this.joint(name, parent, at)
    this.bone = name
    if (motion) {
      const b = this.bones[this.bones.length - 1],
        bind = b.position.clone()
      this.actions.push((pose) => {
        b.position.copy(bind)
        b.rotation.set(0, 0, 0)
        b.scale.setScalar(1)
        motion(b, pose)
      })
    }
  }
  // 对外提供两个根下的采样点，可直接取挂点坐标，无需更新整个场景矩阵。
  socket(name: 'Tip' | 'Hit', parent: string, at: Point) {
    const node = new T.Object3D()
    node.name = name
    this.group.add(node)
    const bones: T.Bone[] = []
    let b = this.bones.find((n) => n.name === parent)!
    const bind = b.worldToLocal(new T.Vector3(...at))
    while (b instanceof T.Bone) {
      bones.push(b)
      b = b.parent as T.Bone
    }
    this.sockets.push(() => {
      node.position.copy(bind)
      for (const bone of bones)
        node.position.multiply(bone.scale).applyQuaternion(bone.quaternion).add(bone.position)
    })
  }
  build(scale = 1) {
    const result = this.finish()
    result.scale.setScalar(scale)
    const { actions, sockets } = this
    animators.set(result, (pose) => {
      for (const fn of actions) fn(pose)
      for (const fn of sockets) fn()
    })
    animate(result, sample('Idle', 0, 0))
    return result
  }
  pin(p: Point, r = 0.04, c = edge) {
    this.oval(c, F.Brass, p, [r, r, r * 0.74], this.res(9, 5))
  }
  band(c: number, p: Point, x: number, z: number, r: number, f = F.Brass) {
    const n = this.res(24, 13)
    this.line(
      c,
      f,
      range(n + 1).map((i) => [p[0] + x * cos((tau * i) / n), p[1], p[2] + z * sin((tau * i) / n)]),
      r
    )
  }
  relief(c: number, path: Knot[], flat = 1, f = F.Brass, axis: Point = [1, 0, 0]) {
    this.sweep(c, f, path, this.res(10, 6), this.res(3, 1), flat, axis)
  }
  rod(a: Point, b: Point, r: number, c = bronze, f = F.Bronze, n = this.res(15, 8)) {
    this.sweep(
      c,
      f,
      [
        [...a, r],
        [...b, r]
      ],
      n
    )
  }
  rope(a: Point, b: Point, r: number, c = linen) {
    if (!this.near) {
      this.rod(a, b, r, c, F.Wool, 6)
      return
    }
    const start = new T.Vector3(...a),
      d = new T.Vector3(...b).sub(start)
    const x = new T.Vector3(1, 0, 0)
    if (Math.abs(d.x) > 0.98 * d.length()) x.set(0, 0, 1)
    const y = d.clone().cross(x).normalize()
    x.crossVectors(y, d).normalize()
    const n = Math.min(128, Math.ceil((d.length() * 1.7) / r))
    for (let j = 0; j < 3; j++)
      this.line(
        c,
        F.Wool,
        range(n + 1).map((i) => {
          const t = i / n,
            u = i * 0.65 + (tau * j) / 3
          const v = start
            .clone()
            .addScaledVector(d, t)
            .addScaledVector(x, 0.49 * r * cos(u))
            .addScaledVector(y, 0.49 * r * sin(u))
          return [v.x, v.y, v.z]
        }),
        r * 0.53,
        1,
        5
      )
  }
  // 彩釉环、细放射纹、虹膜下缘、映光点，睑骨以眼角为轴开合。
  eye(
    parent: string,
    d: number,
    x: number,
    y: number,
    z: number,
    r: number,
    tint = 0xf3993b,
    yaw = 0.34,
    angry = true
  ) {
    const s = d * sin(yaw),
      c = cos(yaw)
    const at = (i: number, j: number, k: number): Point => [
      d * x + r * (d * i * c + s * k),
      y + j * r,
      z + r * (k * c - i * d * s)
    ]
    const prefix = parent === 'CalfHead' ? 'Calf' : ''
    const id = prefix + 'Eye' + d
    const animal = this.kind
    this.pivot(id, parent, at(0, 0, 0), (n, { wave, hurt, fall, clock, wind }) => {
      n.rotation.y = 0.09 * wave
      n.scale.y =
        Math.max(
          0.058,
          1 - fall - 0.75 * hurt - 1.15 * Math.max(0, cos(2.1 * clock - 2)) ** 110 - 0.1 * wind
        ) * (animal === 'wolf' ? 0.72 : animal === 'boar' ? 0.669 : 1)
      if (animal === 'wolf') n.rotation.z = d * 0.189
    })
    const lens = (
      color: number,
      i: number,
      j: number,
      k: number,
      w: number,
      h: number,
      l: number,
      f = F.Iris
    ) => this.oval(color, f, at(i, j, k), [r * w, r * h, r * l], this.res(21, 10), yaw * d)
    lens(coal, 0, 0, -0.084, 1, 1.058, 0.487, F.Hide)
    // 角膜连续覆盖瞳孔、虹膜和巩膜。沿半径设色，避免多层椭球相交时的锯齿黑边。
    const bands = [0, 0.435, 0.487, 0.509, 0.677, 0.706, 0.777, 0.817, 0.989, 1]
    this.surface(tint, F.Iris, this.res(36, 18), bands.length - 1, (u, v) => {
      const j = Math.round(v * (bands.length - 1)),
        b = bands[j],
        a = u * tau
      const t = sin(a) * b * (this.kind === 'lynx' && j < 3 ? 0.504 : 1),
        l = cos(a) * b
      const color = j <= 2 ? 0x241427 : j <= 5 ? tint : j <= 6 ? 0x58332e : j === 9 ? 0x392335 : 0xffe6c7
      return {
        p: at(t * 0.928 - 0.047, l * 0.97 - 0.052, 0.04 + 0.556 * Math.sqrt(1 - b * b)),
        color,
        light: j === 3 || j === 4 ? 1.1 - 0.62 * cos(a) + 0.191 * sin(a * 13) : 1
      }
    })
    lens(0xfff4cf, -0.371, 0.296, 0.523, 0.151, 0.15, 0.062, F.Glow)
    lens(0xffeb9a, 0.171, -0.548, 0.514, 0.069, 0.075, 0.045, F.Glow)
    this.pivot(prefix + 'Brow' + d, parent, at(0, 0.89, 0), (n, a) => {
      n.rotation.z = d * (0.28 * a.wind - 0.31 * a.calm + 0.19 * a.hurt)
    })
    const line: Knot[] = [
      [-1, 0.29, 0.13, 0.057],
      [-0.56, angry ? 0.62 : 0.88, 0.39, 0.155],
      [0.2, 0.977, 0.313, 0.162],
      [0.87, angry ? 1 : 0.57, 0.131, 0.12],
      [1.23, 0.69, 0.06, 0.016]
    ]
    this.relief(
      coal,
      line.map(([i, j, k, w]) => [...at(i, j, k), w * r]),
      1,
      F.Hide
    )
    this.bone = parent
  }
}
