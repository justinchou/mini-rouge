import * as T from 'three'
import type { BattleEvent } from '../shared/game'
import type { Pawn } from './actor'
import { softTexture } from './world/clay'
import { tasks } from './motion/tasks'
import { handTool } from './motion/tools'

const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
const gold = 0xffcb68,
  lilac = 0xb388ff,
  blue = 0x60cdff,
  mint = 0x76ffb8
const silver = 0xd5f6ff,
  sunlight = 0xfff1a5
const mage = (a: Pawn) => a.variant === 'mage'
const heal = (a: Pawn) => a.variant === 'healer'
const tint = (a: Pawn) => (mage(a) ? blue : heal(a) ? sunlight : a.variant === 'ranger' ? silver : gold)

// 使用动态骨骼坐标。被挡下的一击锁定举盾者，救援则锁定钟上的实际部件。
export function contact(e: BattleEvent, target: Pawn) {
  if (e.skill === 'lever' && target.variant === 'riveter') return target.anchor('Lever1', 0.36, 0.495, 0.43)
  if (e.kind === 'rescue')
    return e.target === 'rope' ? target.anchor('KnotEnd') : target.anchor('ClaspTongue')
  if (e.guarded && target.variant === 'hero') return target.anchor('ShieldFace')
  if (e.kind === 'item' || e.kind === 'heal')
    return target.position.clone().add(v(0, target.down ? 0.38 : 1, 0.1))
  if (target.getObjectByName('Hit')) return target.anchor('Hit')
  return target.anchor('Torso', 0, 0.342, 0.186)
}
function origin(a: Pawn, e: BattleEvent) {
  if (e.kind === 'item' || e.skill === 'untie') return a.anchor('GripR')
  if (e.skill === 'spark') return a.anchor('Tip1R', 0, 0, 0.07)
  if (a.getObjectByName('WeaponTip')) return a.anchor('WeaponTip')
  if (a.getObjectByName('Tip')) return a.anchor('Tip')
  if (a.variant === 'dragon') return a.anchor('BellRim')
  return a.position.clone().add(v(0, 1.27, 0.14))
}
function glow(color: number) {
  return new T.MeshBasicMaterial({
    color,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide
  })
}

// 每招持有自己的特效和时间表。所有几何体、实例缓冲、材质在收势或跳过时统一释放。
export class BattleFx {
  private root = new T.Group()
  private phase = 0
  private tracks: ((phase: number) => void)[] = []
  constructor(scene: T.Scene) {
    this.root.name = 'BattleEffects'
    scene.add(this.root)
  }
  private during(object: T.Object3D, from: number, to: number, frame: (p: number) => void) {
    object.visible = false
    this.root.add(object)
    this.tracks.push((t) => {
      object.visible = t >= from && t < to
      if (object.visible) frame((t - from) / (to - from))
    })
  }
  frame(t: number) {
    this.phase = t
    for (const update of this.tracks) update(t)
  }
  dispose() {
    this.root.removeFromParent()
    this.root.traverse((node) => {
      if (node instanceof T.Mesh) node.geometry.dispose()
      if (node instanceof T.InstancedMesh) node.dispose()
      if (node instanceof T.Mesh || node instanceof T.Sprite) node.material.dispose()
    })
  }
  private flare(color: number) {
    return new T.Sprite(
      new T.SpriteMaterial({
        map: softTexture(),
        color,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending
      })
    )
  }
  private flash(at: T.Vector3, color: number, t: number, r: number) {
    const light = this.flare(color)
    light.material.depthTest = false
    light.position.copy(at)
    this.during(light, t, t + 0.25, (p) => {
      light.scale.setScalar(r * (1 + p))
      light.material.opacity = (1 - p) ** 2
    })
  }
  private wave(
    at: T.Vector3,
    color: number,
    start: number,
    end: number,
    r: number,
    flat = false,
    contract = false
  ) {
    const line = new T.Mesh(new T.TorusGeometry(1, 0.035, 5, 48), glow(color))
    if (flat) line.rotation.x = Math.PI / 2
    line.position.copy(at)
    this.during(line, start, end, (p) => {
      line.scale.setScalar(0.08 + r * (contract ? 1 - p : p))
      line.material.opacity = contract ? 0.3 + p * 0.7 : 1 - p
    })
  }
  // 一次性生成一批实例。麦粒与叶片按弧线抛落，金属火星沿命中方向射出。
  private fragments(
    at: T.Vector3,
    color: number,
    t: number,
    effect: 'chips' | 'leaves' | 'dust' | 'sparks' | 'thread' | 'shell' | 'light' | 'grains',
    strength = 1
  ) {
    const count = effect === 'shell' ? 6 : effect === 'grains' ? 9 : 16
    const size = {
      sparks: [0.021, 0.15, 0.023],
      chips: [0.05, 0.09, 0.046],
      dust: [0.127, 0.083, 0.121],
      shell: [0.16, 0.24, 0.071],
      leaves: [0.075, 0.138, 0.039],
      thread: [0.022, 0.17, 0.025],
      light: [0.032, 0.074, 0.034],
      grains: [0.034, 0.063, 0.03]
    }[effect]
    const geometry = effect === 'shell' ? new T.BoxGeometry() : new T.OctahedronGeometry(1)
    const material = new T.MeshBasicMaterial({ color, depthWrite: false, transparent: true })
    const particles = new T.InstancedMesh(geometry, material, count),
      helper = new T.Object3D()
    particles.frustumCulled = false
    particles.position.copy(at)
    this.during(particles, t, 1, (p) => {
      for (let i = 0; i < count; i++) {
        const angle = i * 2.4
        const drift = 0.58 + (i % 4) * 0.16
        const up = effect === 'leaves' || effect === 'light'
        const radius = up ? 0.29 + p * 0.44 : (0.06 + Math.sqrt(p) * drift) * strength
        let y = up ? p * drift * 1.97 : Math.sin(angle) * radius
        if (effect === 'chips' || effect === 'shell' || effect === 'grains' || effect === 'thread')
          y += p * (1.15 - 2.2 * p)
        if (effect === 'dust') y = 0.23 * p * drift
        helper.position.set(Math.cos(angle) * radius, y, Math.sin(angle * (up ? 1 : 3)) * radius * 0.66)
        helper.rotation.set(
          effect === 'sparks' ? 0 : p * 6 + angle,
          p * 4,
          effect === 'sparks' ? angle - Math.PI / 2 : angle - p * 6
        )
        helper.scale.set(size[0], size[1], size[2]).multiplyScalar(drift * (1 - 0.6 * p))
        helper.updateMatrix()
        particles.setMatrixAt(i, helper.matrix)
      }
      particles.instanceMatrix.needsUpdate = true
      material.opacity = (effect === 'dust' ? 0.43 : 1) * Math.min(1, (1 - p) * 2)
    })
  }
  private arc(at: T.Vector3, vertical: boolean, color: number, t: number) {
    const strip = new T.BufferGeometry()
    const vertices: number[] = []
    for (let i = 0; i <= 28; i++) {
      const a = 0.12 + (3.02 * i) / 28
      const width = 0.18 * Math.sin((Math.PI * i) / 28)
      for (const radius of [1 - width, 1]) {
        vertices.push(Math.sin(a) * radius - 0.84, Math.cos(a) * radius, 0.13 * Math.sin(a))
      }
    }
    strip.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    strip.setIndex(
      Array.from({ length: 28 }, (_, i) => [
        2 * i,
        2 * i + 1,
        2 * i + 2,
        2 * i + 1,
        2 * i + 3,
        2 * i + 2
      ]).flat()
    )
    const swoop = new T.Mesh(strip, glow(color))
    swoop.position.copy(at)
    swoop.rotation.x = vertical ? 0.15 : 1.12
    swoop.scale.y = vertical ? -1 : 0.84
    this.during(swoop, t - 0.18, t + 0.23, (p) => {
      strip.setDrawRange(0, 6 * Math.ceil(Math.min(1, p * 1.6) * 28))
      swoop.rotation.z = (vertical ? 1 : -1) * (0.75 - p)
      swoop.material.opacity = Math.min(1, (1 - p) * 2)
    })
  }
  private bolt(a: T.Vector3, b: T.Vector3, t: number, size: number) {
    const pts = [a]
    for (let i = 1; i < 9; i++) {
      const r = Math.sin(i * 77) * size
      pts.push(
        a
          .clone()
          .lerp(b, i / 9)
          .add(v(r, 0.16 * r, Math.cos(i * 9) * size))
      )
    }
    pts.push(b)
    const bolt = new T.Mesh(
      new T.TubeGeometry(new T.CatmullRomCurve3(pts, false, 'catmullrom', 0.05), 30, size * 0.095, 4),
      glow(0xe7daff)
    )
    this.during(bolt, t - 0.045, t + 0.26, (p) => {
      bolt.material.opacity = p < 0.34 || p > 0.55 ? 1 - p : 0.08
      bolt.scale.x = 1 + 0.015 * Math.sin(p * 42)
    })
  }
  private projectile(actor: Pawn, e: BattleEvent, at: T.Vector3, color: number, arrow: boolean, hit: number) {
    const object = new T.Group()
    const streak = new T.Mesh(new T.ConeGeometry(arrow ? 0.034 : 0.093, arrow ? 0.95 : 0.48, 6), glow(color))
    streak.rotation.x = -Math.PI / 2
    streak.position.z = arrow ? -0.46 : -0.28
    object.add(streak)
    const core = new T.Mesh(
      arrow ? new T.ConeGeometry(0.066, 0.2, 5) : new T.IcosahedronGeometry(0.115, 1),
      glow(color)
    )
    core.rotation.x = Math.PI / 2
    object.add(core)
    const light = this.flare(color)
    light.scale.setScalar(arrow ? 0.42 : 0.97)
    object.add(light)
    let start: T.Vector3 | undefined
    this.during(object, 0.36, hit, (p) => {
      start ??= origin(actor, e)
      object.position.copy(start).lerp(at, p)
      object.position.y += Math.sin(Math.PI * p) * (arrow ? 0.12 : 0.43)
      object.lookAt(at)
    })
  }
  private cord(
    from: () => T.Vector3,
    to: () => T.Vector3,
    start: number,
    end: number,
    color: number,
    light = false
  ) {
    const cord = new T.Mesh(
      new T.CylinderGeometry(0.014, 0.018, 1, 8),
      light ? glow(color) : new T.MeshStandardMaterial({ color })
    )
    const up = v(0, 1, 0)
    this.during(cord, start, end, (p) => {
      const a = from(),
        b = to()
      cord.position.copy(a).lerp(b, 0.5)
      cord.scale.y = a.distanceTo(b)
      cord.scale.x = cord.scale.z = Math.min(1, p * 7, (1 - p) * 6)
      cord.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize())
    })
  }
  private operation(e: BattleEvent, a: Pawn, target: Pawn, mate: Pawn | undefined, hit: number) {
    const skill = e.skill,
      tool = tasks[skill]?.[0]
    const side = ['west', 'bow', 'early'].includes(e.object!)
      ? -1
      : ['east', 'stern', 'late', 'south'].includes(e.object!)
        ? 1
        : 0
    const hand = () => a.anchor('GripR', 0, 0.018, 0.041)
    const tip = () => a.anchor('WeaponTip')
    const goal =
      target === a
        ? a.position
            .clone()
            .add(v(2.18, e.object === 'high' ? 1.4 : e.object === 'low' ? 0.33 : 0.79, side * 1.37))
        : contact(e, target)
    const color = tint(a)
    if (skill === 'towArrow') {
      this.projectile(a, e, goal, mint, true, hit)
      this.cord(
        () => a.anchor('Reel'),
        () => tip().lerp(goal, T.MathUtils.smoothstep(this.phase, 0.36, hit)),
        0.36,
        0.91,
        0xf1bf87
      )
      this.wave(goal, gold, hit, 0.95, 0.56)
    } else if (tool === 'line' || tool === 'loop') {
      this.cord(hand, () => goal, 0.14, 0.88, 0xe7b470)
      this.cord(hand, () => a.anchor('GripL'), 0.14, 0.88, 0xcc8241)
    }
    if (tool && !['hand', 'line', 'staff'].includes(tool) && !(tool === 'shield' && a.variant === 'hero')) {
      const prop = handTool(tool, e.object)
      const grip = a.getObjectByName('GripR')!
      this.during(prop, 0.02, 0.99, (p) => {
        prop.scale.setScalar(Math.min(1, p * 8, (1 - p) * 8))
        prop.position.copy(hand())
        grip.getWorldQuaternion(prop.quaternion)
      })
    }
    if (tool === 'lamp' || tool === 'bell') {
      const glow = this.flare(tool === 'lamp' ? sunlight : silver)
      this.during(glow, 0.28, 0.91, (p) => {
        glow.position.copy(a.anchor('GripR', 0, -0.247, 0.04))
        glow.scale.setScalar(0.81 * Math.sin(Math.PI * p))
      })
    }
    if (skill === 'steady' && mate) {
      const shield = () => a.anchor('ShieldFace')
      this.cord(() => mate.anchor('GripR'), shield, 0.16, 0.88, 0xffc168)
      this.cord(shield, () => goal, 0.17, 0.93, 0xf4bd7b)
      this.wave(goal, gold, hit, 0.97, 0.52)
    } else if (skill === 'mist' && mate) {
      goal.y = 2.56
      const crystal = () => mate.anchor('WeaponTip')
      this.cord(tip, crystal, 0.13, 0.73, blue, true)
      this.cord(crystal, () => goal, 0.36, 0.87, lilac, true)
      this.cord(tip, () => goal, 0.36, 0.88, sunlight, true)
      this.wave(goal, silver, hit, 0.98, 1.02)
    } else if (tool === 'shield' || tool === 'hammer' || tool === 'plate') {
      const center = a.position.clone().add(v(0.42, 0.087, 0))
      this.wave(center, color, hit, 0.93, 0.61, true)
    }
  }
  private toll(a: Pawn, e: BattleEvent, at: T.Vector3, hit: number) {
    const strong = e.skill === 'bellSurge'
    const color = strong ? 0xff9a4d : gold
    const spark = this.flare(sunlight)
    this.during(spark, 0.09, 0.58, (p) => {
      spark.position.copy(a.anchor('BellHammer'))
      spark.scale.setScalar((strong ? 1.54 : 1.06) * Math.sin(p * Math.PI) ** 2)
      spark.material.opacity = Math.sin(p * Math.PI) * 0.81
    })
    // 撞钟时记住钟沿位置，让波纹脱离回摆的钟，依次传到预告的受力点。
    let from: T.Vector3
    for (let i = 0; i < (strong ? 5 : 3); i++) {
      const ring = new T.Mesh(
        new T.TorusGeometry(1, strong ? 0.048 : 0.035, 6, 56),
        glow(i % 2 ? sunlight : color)
      )
      ring.name = 'BellWave'
      const delay = i * 0.034
      this.during(ring, 0.36 + delay, hit + delay, (p) => {
        from ??= origin(a, e)
        ring.position.copy(from).lerp(at, p)
        ring.lookAt(at)
        ring.scale.setScalar(0.16 + (strong ? 0.93 : 0.63) * Math.sqrt(p))
        ring.material.opacity = 1 - 0.62 * p
      })
    }
  }
  begin(e: BattleEvent, a: Pawn, target: Pawn, hit: number, mate?: Pawn) {
    const skill = e.skill,
      archer = a.variant === 'ranger'
    const at = contact(e, target),
      feet = target.position.clone().setY(0.105)
    const color = tint(a)
    if (e.kind === 'hazard') return this.toll(a, e, at, hit)
    if (e.object) {
      this.operation(e, a, target, mate, hit)
      return
    }
    if (e.kind === 'miss') {
      this.wave(at, e.guarded ? gold : blue, 0.27, 0.87, 0.83, false, true)
      return
    }
    if (e.kind === 'guard') {
      const shield = new T.Mesh(new T.TorusGeometry(0.36, 0.024, 5, 38), glow(color))
      shield.rotation.y = 1.31
      this.during(shield, 0.18, 0.99, (p) => {
        if (a.variant === 'hero') shield.position.copy(a.anchor('ShieldFace'))
        else shield.position.copy(a.position).add(v(0.34, 0.86, 0))
        shield.scale.setScalar((0.24 + Math.min(1, p * 3)) * (a.variant === 'hero' ? 0.64 : 1.22))
        shield.material.opacity = Math.sin(Math.PI * p)
      })
      if (mage(a)) {
        const bubble = new T.Mesh(new T.SphereGeometry(0.78, 14, 8), glow(blue))
        this.during(bubble, 0.2, 1, (p) => {
          bubble.position.copy(a.position).add(v(0, 0.87, 0))
          bubble.scale.setScalar(0.7 + p * 0.42)
          bubble.material.opacity = 0.25 * Math.sin(Math.PI * p)
        })
      }
      if (heal(a)) this.petals(a)
      return
    }
    if (skill === 'slash' || (a.variant === 'hero' && skill === 'attack')) {
      this.arc(at, skill === 'slash', gold, hit)
      return
    }
    if (e.group) {
      if (a.variant === 'ghost') this.projectile(a, e, at, 0x69fce4, false, hit)
      else if (a.variant === 'watcher') {
        for (let i = 0; i < 3; i++) {
          const wave = new T.Mesh(new T.TorusGeometry(0.71, 0.049, 6, 42), glow(0xe2b3ff))
          wave.rotation.y = 1.27
          const from = origin(a, e)
          this.during(wave, 0.24 + i * 0.06, hit + i * 0.045, (p) => {
            wave.position.copy(from).lerp(at, p)
            wave.scale.setScalar(0.2 + p)
          })
        }
      } else if (
        a.getObjectByName('Tip') &&
        [
          'bridgeGuard',
          'echoShaft',
          'driveBelt',
          'craneArm',
          'bellRig',
          'tideGate',
          'winchBuoy',
          'sealKeeper',
          'riveter',
          'ferryWinch',
          'replyDrum'
        ].includes(a.variant)
      ) {
        this.cord(
          () => origin(a, e),
          () => origin(a, e).lerp(at, T.MathUtils.smoothstep(this.phase, 0.36, hit)),
          0.36,
          0.66,
          0xffb263,
          true
        )
      } else if (e.skill === 'charge' || a.variant === 'wolf') {
        this.fragments(a.position.clone().setY(0.11), 0xdcb285, 0.24, 'dust', 1.21)
      }
      return
    }
    if (e.kind === 'item') {
      this.projectile(a, e, at, skill === 'tea' ? blue : mint, false, hit)
    } else if (skill === 'untie') {
      this.wave(at, e.target === 'rope' ? 0xff574b : gold, 0.24, hit, 0.34, false, true)
    } else if (archer) {
      this.cord(
        () => a.anchor('String'),
        () => a.anchor('WeaponTip', 0, 0, 0.247),
        0.16,
        0.36,
        0xeac696
      )
      this.projectile(a, e, at, skill === 'shoot' ? mint : silver, true, hit)
    } else if (skill === 'prayer' || skill === 'glow') {
      this.wave(feet, skill === 'glow' ? gold : mint, 0.19, hit, 1.07, true, true)
      this.projectile(a, e, at, skill === 'glow' ? gold : mint, false, hit)
    } else if (skill === 'lightning') {
      for (let i = -1; i <= 1; i++) {
        this.bolt(at.clone().add(v(i * 0.38, 3 + 0.31 * i, i * 0.18)), at, hit + i * 0.016, 0.35)
      }
    } else if (skill === 'spark') {
      this.cord(
        () => origin(a, e),
        () => origin(a, e).lerp(at, T.MathUtils.smoothstep(this.phase, 0.36, hit)),
        0.36,
        0.64,
        lilac,
        true
      )
      for (let i = -1; i <= 1; i++)
        this.bolt(at.clone().add(v(0.33 * i, 0.45, 0.04)), at, hit + i * 0.022, 0.114)
    } else if (mage(a) || heal(a)) {
      this.projectile(a, e, at, color, false, hit)
    }
    if (mage(a) || heal(a) || archer) {
      const light = this.flare(skill === 'lightning' || skill === 'spark' ? lilac : color)
      this.during(light, 0.09, 0.46, (p) => {
        light.position.copy(origin(a, e))
        light.scale.setScalar((archer ? 0.57 : 1.24) * Math.sin(Math.PI * p))
      })
    }
  }
  private petals(a: Pawn) {
    for (let i = 0; i < 6; i++) {
      const petal = new T.Mesh(new T.OctahedronGeometry(), glow(sunlight))
      this.during(petal, 0.13, 0.99, (p) => {
        const angle = (i * Math.PI) / 3 + p
        petal.position
          .copy(a.position)
          .add(v(0.19 + 0.32 * p, 0.97 + 0.48 * Math.cos(angle) * (1 - p), 0.48 * Math.sin(angle) * (1 - p)))
        petal.rotation.x = angle
        petal.scale.set(0.09, 0.32, 0.125)
        petal.material.opacity = Math.sin(Math.PI * p)
      })
    }
  }
  shockwave(from: Pawn, to: Pawn, ev: BattleEvent, start: number, end: number) {
    const a = from.position.clone().setY(0.12),
      b = to.position.clone().setY(0.12)
    if (a.distanceTo(b) < 0.2) return
    const ring = new T.Mesh(new T.TorusGeometry(0.55, 0.034, 6, 32), glow(ev.guarded ? gold : 0xff8e5e))
    ring.rotation.x = Math.PI / 2
    this.during(ring, start, end + 0.08, (p) => {
      ring.position.copy(a).lerp(b, Math.min(1, p * 1.46))
      ring.material.opacity = 1 - p
      ring.scale.setScalar(0.4 + 1.3 * p)
    })
  }
  impact(e: BattleEvent, a: Pawn, target: Pawn, t: number) {
    const at = contact(e, target)
    const feet = target.position.clone().setY(0.09)
    const kind = target.variant
    if (e.kind === 'guard') return
    if (e.kind === 'miss') {
      if (e.guarded) this.fragments(at, gold, t, 'sparks', 0.48)
      return
    }
    if (e.kind === 'rescue') {
      const rope = e.target === 'rope',
        color = rope ? 0xff9770 : gold
      this.fragments(at, color, t, rope ? 'thread' : 'light', 0.31)
      this.flash(at, sunlight, t, e.remaining === 0 ? 1.23 : 0.69)
      if (!e.remaining) this.wave(at, color, t, 1, 0.64)
    } else if (e.kind === 'item' || e.kind === 'heal') {
      const tea = e.skill === 'tea'
      this.fragments(tea ? at : feet, tea ? blue : mint, t, tea ? 'light' : 'leaves')
      this.flash(at, tea ? blue : mint, t, 1.82)
      if (e.revived) this.wave(feet, gold, t, 1, 1.24, true)
    } else if (e.kind === 'hazard') {
      const strong = e.skill === 'bellSurge'
      const color = e.guarded ? tint(target) : strong ? 0xffae5c : gold
      this.flash(at, color, t, strong ? 2.23 : 1.33)
      this.wave(at, color, t, 1, e.guarded ? 0.69 : 1.05)
      this.wave(feet, color, t, 1, strong ? 1.47 : 0.83, true)
      this.fragments(feet, 0xebcb91, t, 'dust', strong ? 1.16 : 0.64)
    } else if (e.guarded) {
      this.flash(at, tint(target), t, 1.52)
      this.fragments(at, tint(target), t, heal(target) ? 'leaves' : 'sparks', 0.79)
      this.fragments(feet, 0xd5ae82, t, 'dust', 0.49)
      if (mage(target)) for (let i = 0; i < 3; i++) this.wave(at, blue, t + i * 0.046, 1, 0.63)
    } else {
      const color =
        e.skill === 'lightning' ? lilac : e.skill === 'glow' ? sunlight : e.group ? 0xff8051 : tint(a)
      this.flash(at, color, t, e.skill === 'attack' ? 1.34 : 2.31)
      this.fragments(at, color, t, 'sparks', e.skill === 'slash' ? 1.22 : 0.78)
      if (e.skill === 'glow') this.fragments(feet, gold, t, 'light')
      if (e.skill === 'charge') this.wave(feet, 0xffc392, t, 1, 1.21, true)
      if ((e.armorBefore ?? 0) > (e.armorAfter ?? 0)) {
        this.fragments(at, 0xffaf62, t, e.armorAfter === 0 ? 'shell' : 'chips', 0.9)
        if (e.armorAfter === 0) this.wave(at, 0xffdb81, t, 1, 0.94)
      }
      if (kind === 'rat') this.fragments(target.anchor('Sack', 0, 0.42, 0), gold, t, 'grains')
      else if (kind === 'wolf') this.fragments(feet, 0x7fa357, t, 'leaves', 0.49)
      else if (kind === 'boar' || kind === 'ranger') this.fragments(feet, 0xd8ad84, t, 'dust')
      else if (kind === 'ghost' || kind === 'watcher') this.fragments(at, 0xb2fcf7, t, 'light', 0.7)
      else if (['guard', 'armor', 'sentinel'].includes(kind)) this.fragments(at, 0xff9049, t, 'sparks', 0.61)
    }
  }
}
