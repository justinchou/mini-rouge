import * as T from 'three'
import { Body, plant, foot, face, curl, follow, pulse, sides, ramp, sin, cos, PI } from './body'
import { operate, tasks } from './tasks'

export function dragon(body: Body, key: string, p: number, t: number, bound: boolean, blink = 0) {
  const ready = key === 'Ready'
  const strong = key === 'bellSurge'
  const toll = strong || key === 'bellWave'
  const easing = key === 'Relief' ? sin(PI * p) : 0
  const b = body.sample(key === 'Walk' ? 'Walk' : 'Idle', p)
  const cower = toll ? pulse(p, 0.14, 0.35, 0.55, 0.99) * (strong ? 1 : 0.62) : 0
  if (b.BellStriker && (bound || toll || easing)) {
    // 槌头在放声帧撞到钟沿，余摆逐渐衰减。幼龙收肩后缩，四爪留在地面。
    const sway = ready ? 0.15 * sin(t * 4) : 0.035 * sin(t * 2.5)
    const wind = pulse(p, 0, 0.215, 0.225, 0.36)
    const rebound = Math.max(0, p - 0.36)
    const drift = sin(rebound * 18) * Math.exp(-rebound * 5)
    const arc = strong ? 1.12 : 0.67
    b.BellRing.position.y += 0.088 + 0.109 * cower
    b.BellRing.rotation.z = -0.078 + (toll ? arc * (0.31 * wind - 0.27 * drift) : sway)
    b.BellRing.rotation.x = toll ? arc * (0.19 * drift - 0.09 * wind) : 0.025 * sin(t * 3)
    b.BellStriker.rotation.x = toll
      ? -arc * (wind + 0.62 * Math.abs(drift)) - 0.14 * (1 - pulse(p, 0, 0.19, 0.36, 0.54))
      : ready
        ? -0.46 + 0.25 * sin(4 * t - 0.72)
        : -0.14 + 0.062 * sin(2.5 * t - 0.72)
    b.Torso.position.y -= 0.034 + 0.084 * cower - 0.034 * easing
    b.Head.position.y -= 0.026 + 0.069 * cower
    b.Head.position.z -= 0.123 * cower
    b.Head.rotation.x -= 0.083 * cower + 0.06 * easing
    b.Head.rotation.z += 0.104 * cower
  }
  const gaze = t + (body.look.id === 'mother' ? 1.29 : 0.42)
  face(b, gaze, 0.78 * sin(t * 1.83), -cower, Math.max(blink, cower, easing * 0.83))
  b.TailMid.rotation.y = 0.22 * sin(t * 2.9 - 0.41)
  b.TailTip.rotation.y = 0.32 * sin(t * 2.9 - 1.13)
  for (const s of sides) {
    const k = s === 'L' ? 1 : -1
    const fold = bound && s === 'L' ? 1 : 0
    b['Wing' + s].rotation.z += k * (0.14 * easing - 0.26 * fold - 0.16 * cower)
    b['WingTip' + s].rotation.y = k * (0.12 * sin(t * 2.9 - 0.32) + 0.47 * fold + 0.26 * cower)
    for (let j = 0; j < 4; j++) b['Ray' + j + s].rotation.z = -k * (j - 1.5) * (0.084 * fold + 0.05 * cower)
  }
}

// 力竭时先卸膝，再折身，最后垂手。起身从同一支撑姿势开始。
function reaction(body: Body, key: string, p: number) {
  const fall = key === 'Fall' || key === 'Down' || key === 'Rise'
  const t = key === 'Rise' ? 1 - p : key === 'Down' ? 1 : p
  const knees = fall ? ramp(t, 0.11, 0.55) : 0,
    fold = fall ? ramp(t, 0.36, 0.93) : 0
  const heavy = key === 'Heavy' || fall
  const block = key === 'Blocked'
  const force = pulse(t, 0, 0.17, 0.24, 0.84)
  const bend = heavy ? pulse(t, 0.12, 0.38, 0.51, 0.88) : 0
  const b = body.sample(block ? 'Guard' : key === 'Rise' ? 'Rise' : 'Recoil', block ? 0.54 : p)
  const rise = key === 'Rise' ? pulse(p, 0, 0.26, 0.32, 0.8) : 0
  b.Torso.rotation.set(
    (block ? 0.2 : 0) - force * (block ? 0.17 : 0.28) + 0.61 * bend + 0.86 * fold,
    force * 0.26 - 0.19 * fold,
    force * 0.115 - 0.24 * fold
  )
  b.Head.rotation.set(-0.17 * force + 0.24 * bend + 0.45 * fold, -0.21 * force, -0.12 * fold)
  b.Cape.rotation.x += 0.43 * bend + 0.29 * fold
  if (block) {
    b.GripL.rotation.x += 0.295 * force
    b.ElbowL.rotation.x -= 0.35 * force
  } else {
    for (const s of sides) {
      b['Arm' + s].rotation.x += 0.23 * force - 0.6 * bend - 1.05 * fold - 0.58 * rise
      b['Arm' + s].rotation.z += (s === 'L' ? 1 : -1) * (0.26 * bend + 0.41 * fold)
      b['Elbow' + s].rotation.x -= 0.36 * bend
    }
    if (knees > 0.74) body.weapons(false, false)
  }
  if (block) braceStaff(body, force)
  const strain = Math.max(knees, pulse(t, 0, 0.13, heavy ? 0.62 : 0.46, 0.97))
  const pain = strain * (block ? 0.72 : heavy ? 1 : 0.89)
  face(b, p, force * 0.26, force, Math.max(fold, block ? 0 : force))
  // 挨打时眉心抬起、嘴角下垂，举盾承力时收眉咬紧嘴唇。
  b.Lip.scale.y = 1 + (heavy ? 0.96 : 0.45) * pain
  b.Lip.position.y += 0.004 * pain
  b.Lip.position.z += 0.003 * pain
  for (const s of sides) {
    const k = s === 'L' ? 1 : -1
    b['Lip' + s].position.y -= (0.036 + k * (body.look.kind === 'ranger' ? 0.008 : 0.002)) * pain
    b['Lip' + s].position.z -= 0.008 * pain
    b['Shut' + s].rotation.z -= k * 0.24 * pain
    b['Brow' + s].rotation.z -= k * (block ? -0.13 : 0.74) * pain
    b['Brow' + s].position.y -= 0.018 * pain
  }
  plant(
    b,
    0.538 - 0.082 * force - 0.069 * bend - 0.315 * knees,
    foot(0.012 + 0.108 * force + 0.158 * knees),
    foot(0.012 - 0.094 * force + 0.251 * knees, 0.067 * bend, 0.18 * bend)
  )
}

// 长杖格挡时用握点和杖首的实际轴线立杖，杖头偏向身体外侧。
function braceStaff(body: Body, force: number) {
  if (body.look.kind !== 'mage' && body.look.kind !== 'healer') return
  const { ArmL, GripL, WeaponTip } = body.b
  ArmL.rotation.z += 0.28 * force
  const axis = WeaponTip.position.clone().normalize()
  const forward = new T.Vector3(0.18 + 0.21 * force, 1, 0.34 - 0.23 * force).normalize()
  const turn = new T.Quaternion().setFromUnitVectors(axis, forward)
  GripL.quaternion
    .copy(GripL.parent!.getWorldQuaternion(new T.Quaternion()).invert())
    .multiply(body.mesh.getWorldQuaternion(new T.Quaternion()))
    .multiply(turn)
}

export function handHeight(body: Body, point: T.Vector3, height: number, weight: number) {
  // 从肩部上抬或下压手腕，够不着时保持手臂长度。
  const { ArmR, GripR } = body.b
  const shoulder = ArmR.getWorldPosition(new T.Vector3())
  const fore = GripR.localToWorld(point).sub(shoulder)
  const h = T.MathUtils.clamp(height - shoulder.y, -fore.length(), fore.length())
  const dst = fore
    .clone()
    .setY(0)
    .setLength(Math.sqrt(Math.max(0, fore.lengthSq() - h * h)))
    .setY(h)
  const q = new T.Quaternion().setFromUnitVectors(fore.normalize(), dst.normalize())
  const local = ArmR.parent!.getWorldQuaternion(new T.Quaternion())
  const rotation = local.clone().invert().multiply(q).multiply(local)
  ArmR.quaternion.premultiply(new T.Quaternion().slerp(rotation, weight))
}

export function combat(body: Body, key: string, p: number, object?: string, at?: T.Vector3) {
  if (['Hurt', 'Recoil', 'Heavy', 'Blocked', 'Fall', 'Down', 'Rise'].includes(key))
    return reaction(body, key, p)
  if (Object.hasOwn(tasks, key)) {
    operate(body, key, p, object)
    if (key === 'lever' && at) {
      handHeight(body, new T.Vector3(0, 0.017, 0.061), at.y, pulse(p, 0.31, 0.53, 0.71, 0.89))
    }
    return
  }
  const kind = body.look.kind
  const arrow = kind === 'ranger' && ['Attack', 'Arrow', 'Shoot', 'towArrow'].includes(key)
  const b = body.sample(key === 'towArrow' ? 'Shoot' : key, p)
  const load = pulse(p, 0, 0.29, 0.35, 0.54),
    hit = pulse(p, 0.32, 0.56, 0.64, 0.96)
  const hold = pulse(p, 0.025, 0.316, 0.63, 0.98),
    step = sin(p * PI) ** 2
  const slash = key === 'Slash',
    guard = key === 'Guard' || key === 'Cover'
  const stance = guard ? 0.107 : slash ? 0.131 : key === 'Arrow' ? 0.084 : 0.058
  plant(
    b,
    0.546 - stance * step,
    foot(0.012 + (slash ? 0.238 : 0.14) * step, 0.047 * load),
    foot(0.012 - 0.061 * step, 0, 0.19 * hit)
  )
  face(b, p, -load * 0.5, 0.26 * load + 0.67 * hit)
  b.Cape.rotation.z += 0.17 * step * cos(p * 2 * PI)
  if (guard) braceStaff(body, step)
  if (arrow) {
    const aim = key === 'Shoot' ? -0.21 : key === 'towArrow' ? 0.125 : key === 'Arrow' ? 0.075 : 0.013
    b.ArmL.rotation.x += aim * hold
    b.ElbowR.rotation.x -= (key === 'Arrow' ? 0.74 : 0.41) * load
    b.ArmR.rotation.z += key === 'Shoot' ? -0.21 * load : 0.12 * load
    b.GripL.rotation.x -= aim * hold
    // 先将弦结贴在右手护指上，松弦后独立震颤。
    const draw = pulse(p, 0.05, 0.289, 0.36, 0.418)
    follow(b.String, b.GripR.localToWorld(new T.Vector3(0.017, 0.037, 0.083)), draw)
    b.String.position.z += 0.061 * sin(p * PI * 52) * pulse(p, 0.41, 0.43, 0.46, 0.63)
    curl(b, 'R', draw * 0.59)
    if (key === 'towArrow') b.Reel.rotation.z = PI * 8 * ramp(p, 0.36, 0.76)
  } else if (kind === 'hero' && (key === 'Attack' || slash)) {
    b.ElbowR.rotation.x -= 0.44 * load
    b.GripR.rotation.y += slash ? 0.26 * hit : 0.15 * load
    if (at) {
      // 挥刃轨迹经过受击挂点，腕部只在过刃区校准。
      const wrist = b.GripR
      const y = wrist.getWorldPosition(new T.Vector3()).y
      const limit = b.WeaponTip.position.length() * 0.77
      const reach = T.MathUtils.clamp(y, at.y - limit, at.y + limit)
      if (y !== reach) handHeight(body, new T.Vector3(), reach, pulse(p, 0.31, 0.55, 0.61, 0.76))
      const dst = wrist.worldToLocal(at.clone()).normalize()
      const blade = b.WeaponTip.position.clone().normalize()
      const align = new T.Quaternion().setFromUnitVectors(blade, dst)
      wrist.quaternion.multiply(new T.Quaternion().slerp(align, pulse(p, 0.38, 0.55, 0.57, 0.72)))
    }
  } else if (kind === 'mage') {
    b.Crystal.rotation.y += 2 * PI * step
    b.Tassel.rotation.z += 0.56 * sin(p * PI * 3) * step
    if (key === 'Spark') curl(b, 'R', 0.53 * load)
    else if (key === 'Lightning') b.ElbowL.rotation.x -= 0.25 * load
    else if (key === 'Attack') b.GripL.rotation.x += 0.51 * hit
  } else if (kind === 'healer') {
    if (key === 'Prayer') {
      b.ElbowL.rotation.x -= 0.47 * load
      b.ElbowR.rotation.x -= 0.52 * load
      b.ArmR.rotation.y += 0.49 * load
      b.ArmL.rotation.y -= 0.41 * load
    } else if (key === 'Attack') b.ElbowL.rotation.x -= 0.33 * load
    else if (key === 'Glow') b.ArmR.rotation.z -= 0.67 * hit
  }
  if (key === 'Untie' || key === 'Item') {
    body.weapons(key === 'Item', false)
    curl(b, 'R', key === 'Untie' ? hit : 0.5 * load)
    b.ElbowR.rotation.x -= 0.41 * load
    if (key === 'Untie') {
      b.Torso.rotation.x -= 0.61 * hit
      b.Head.rotation.x -= 0.31 * hit
      b.ArmR.rotation.x -= 0.235 * hit
      b.GripR.rotation.x += 1.02 * hit
      b.ArmL.rotation.z += 0.38 * step
      plant(
        b,
        0.533 - 0.122 * load,
        foot(0.21 * step, 0.063 * step, 0.23 * step),
        foot(-0.179 * step, 0.114 * step, 0.39 * step)
      )
    } else b.ArmR.rotation.x += 0.18 * hit
  }
}
