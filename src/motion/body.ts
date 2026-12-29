import * as T from 'three'
import type { ActorLook } from '../models'

export const { smoothstep: ramp, lerp: mix } = T.MathUtils
export const { PI, sin, cos, sqrt } = Math
export const sides = ['L', 'R'] as const
export type Side = (typeof sides)[number]
export type Bones = Record<string, T.Bone>
export function pulse(t: number, a: number, b: number, c: number, d: number) {
  return ramp(t, a, b) * (1 - ramp(t, c, d))
}

// 混合器只改写与上帧不同的轨道。先还原叠加前的局部变换，避免暂停或重采样时二次累加。
export class Body {
  readonly b: Bones = {}
  private mixer: T.AnimationMixer
  private actions = new Map<string, T.AnimationAction>()
  private current?: T.AnimationAction
  private previous: { bone: T.Bone; p: T.Vector3; q: T.Quaternion; s: T.Vector3 }[] = []
  constructor(
    readonly mesh: T.Group,
    readonly look: ActorLook,
    clips: T.AnimationClip[]
  ) {
    mesh.traverse((o) => {
      if (o instanceof T.Bone) {
        this.b[o.name] = o
        this.previous.push({ bone: o, p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone() })
      }
    })
    this.mixer = new T.AnimationMixer(mesh)
    for (const clip of clips) this.actions.set(clip.name, this.mixer.clipAction(clip))
  }
  sample(key: string, p: number) {
    const a = this.actions.get(key) ?? this.actions.get('Idle')!
    for (const { bone, p, q, s } of this.previous) {
      bone.position.copy(p)
      bone.quaternion.copy(q)
      bone.scale.copy(s)
    }
    if (this.current !== a) {
      this.current?.stop()
      this.current = a
      a.reset().play()
      a.paused = true
    }
    a.time = T.MathUtils.clamp(p, 0, 0.99999) * a.getClip().duration
    this.mixer.update(0)
    for (const { bone, p, q, s } of this.previous) {
      p.copy(bone.position)
      q.copy(bone.quaternion)
      s.copy(bone.scale)
    }
    this.weapons(true, true)
    return this.b
  }
  weapons(left: boolean, right: boolean) {
    for (const piece of this.mesh.children) {
      if (piece.name === 'WeaponL') piece.visible = left && !this.look.emptyHand
      if (piece.name === 'WeaponR') piece.visible = right && !this.look.emptyHand
    }
  }
  dispose() {
    this.mixer.stopAllAction()
    this.mixer.uncacheRoot(this.mesh)
  }
}

export function face(b: Bones, t: number, look: number, effort = 0, closed = 0) {
  const blink = ramp(cos(t * 1.92 + 0.34), 0.986, 0.9998)
  for (const s of sides) {
    const k = s === 'L' ? 1 : -1
    const shut = b['Shut' + s]
    if (shut) {
      const amount = Number(Math.max(blink, closed) > 0.48)
      b['Lid' + s].position.z -= (b.WingL ? 0.151 : 0.093) * amount
      shut.position.z += 0.072 * amount
      b['Eye' + s].position.x += 0.0027 * look
      b['Eye' + s].position.z += 0.0008 - k * 0.0013 * look
    } else {
      b['Lid' + s].scale.y = 1 - 0.95 * Math.max(blink, closed)
      b['Eye' + s].position.x += 0.009 * look
    }
    b['Brow' + s].rotation.z += k * (0.23 * effort + 0.042 * sin(t * 2))
    b['Brow' + s].position.y -= 0.008 * effort
  }
  b.Jaw.rotation.x += 0.086 * effort
}

export function curl(b: Bones, s: Side, force: number) {
  const sign = s === 'L' ? 1 : -1
  for (let i = 1; i <= 4; i++) {
    b['Finger' + i + s].rotation.y += sign * force * (0.24 + i * 0.063)
    b['Tip' + i + s].rotation.y += sign * force * (0.59 + i * 0.026)
  }
  b['Finger0' + s].rotation.x += force * 0.38
}

// 腿在矢状面内求两段逆解。鞋跟、前掌交替着地，脚尖上扬时以后跟为支点。
export type Step = { z: number; lift: number; pitch: number }
export const foot = (z = 0.012, lift = 0, pitch = 0): Step => ({ z, lift, pitch })
function ankle(step: Step) {
  return 0.145 * cos(step.pitch) + sin(step.pitch) * (step.pitch > 0 ? 0.205 : -0.111) + step.lift
}
export function plant(b: Bones, height: number, left: Step, right: Step) {
  const a = Math.hypot(0.272, 0.01),
    c = Math.hypot(0.148, 0.002)
  const thigh = Math.atan2(-0.01, 0.272),
    calf = Math.atan2(-0.002, 0.148)
  const max = (step: Step) => ankle(step) + sqrt(Math.max(0, (a + c) ** 2 - step.z ** 2))
  height = Math.min(height, max(left), max(right))
  b.Root.position.y = height - 0.566
  for (const s of sides) {
    const f = s === 'L' ? left : right
    const h = height - ankle(f)
    const beta = Math.acos(T.MathUtils.clamp((h * h + f.z * f.z - a * a - c * c) / (2 * a * c), -1, 1))
    const alpha = Math.atan2(-f.z, h) - Math.atan2(c * sin(beta), a + c * cos(beta))
    b['Leg' + s].rotation.set(alpha - thigh, 0, 0)
    b['Boot' + s].rotation.set(beta + thigh - calf, 0, 0)
    b['Ankle' + s].rotation.set(f.pitch - alpha - beta + calf, 0, 0)
  }
}

export function worldRotation(part: T.Object3D, x: number, y: number, z: number, weight = 1) {
  const local = part.parent!.getWorldQuaternion(new T.Quaternion()).invert()
  local.multiply(new T.Quaternion().setFromEuler(new T.Euler(x, y, z, 'YXZ')))
  part.quaternion.slerp(local, weight)
}
export function follow(part: T.Object3D, at: T.Vector3, weight = 1) {
  part.position.lerp(part.parent!.worldToLocal(at), weight)
}
