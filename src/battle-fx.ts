import * as T from 'three'
import type { BattleEvent } from '../shared/game'
import type { Pawn } from './actor'
import { softTexture } from './world/clay'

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
  if (e.kind === 'rescue')
    return e.target === 'rope'
      ? target.anchor('Head', 0.43, 0.98, 0.82)
      : target.anchor('Head', -0.45, 0.72, 0.93)
  if (e.guarded && target.variant === 'hero') return target.anchor('GripL', 0, 0.078, 0.19)
  if (e.kind === 'item' || e.kind === 'heal')
    return target.position.clone().add(v(0, target.down ? 0.38 : 1, 0.1))
  if (['boar', 'wolf', 'armor', 'rat'].includes(target.variant)) {
    return target.anchor('Head', -0.19, 0.21, 0.71)
  }
  const height =
    target.variant === 'rat' ? 0.73 : target.variant === 'guard' || target.variant === 'sentinel' ? 1.31 : 1
  return target.position.clone().add(v(target.position.x < 0 ? 0.21 : -0.41, height, 0.14))
}
function origin(a: Pawn, e: BattleEvent) {
  if (e.kind === 'item' || e.skill === 'untie') return a.anchor('GripR')
  if (heal(a) || mage(a)) return a.anchor('GripL', 0.059, 0.8, 0.05)
  if (a.variant === 'ranger') return a.anchor('GripL', 0, 0.02, 0.07)
  if (a.variant === 'hero') return a.anchor('GripR', -0.31, 0.46, 0.64)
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
  begin(e: BattleEvent, a: Pawn, target: Pawn, hit: number) {
    const skill = e.skill,
      archer = a.variant === 'ranger'
    const at = contact(e, target),
      feet = target.position.clone().setY(0.105)
    const color = tint(a)
    if (e.kind === 'guard') {
      const shield = new T.Mesh(new T.TorusGeometry(0.36, 0.024, 5, 38), glow(color))
      shield.rotation.y = 1.31
      this.during(shield, 0.18, 0.99, (p) => {
        if (a.variant === 'hero') shield.position.copy(a.anchor('GripL', 0, 0.08, 0.19))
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
      this.projectile(a, e, at, skill === 'shoot' ? mint : silver, true, hit)
    } else if (skill === 'prayer' || skill === 'glow') {
      this.wave(feet, skill === 'glow' ? gold : mint, 0.19, hit, 1.07, true, true)
      this.projectile(a, e, at, skill === 'glow' ? gold : mint, false, hit)
    } else if (skill === 'lightning') {
      for (let i = -1; i <= 1; i++) {
        this.bolt(at.clone().add(v(i * 0.38, 3 + 0.31 * i, i * 0.18)), at, hit + i * 0.016, 0.35)
      }
    } else if (skill === 'spark') {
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
    if (e.kind === 'rescue') {
      const rope = e.target === 'rope',
        color = rope ? 0xff5340 : gold
      this.fragments(at, color, t, rope ? 'thread' : 'chips', 0.52)
      this.flash(at, rope ? 0xff9a69 : sunlight, t, e.remaining === 0 ? 1.8 : 0.9)
      if (!e.remaining) this.wave(at, color, t, 1, 0.64)
    } else if (e.kind === 'item' || e.kind === 'heal') {
      const tea = e.skill === 'tea'
      this.fragments(tea ? at : feet, tea ? blue : mint, t, tea ? 'light' : 'leaves')
      this.flash(at, tea ? blue : mint, t, 1.82)
      if (e.revived) this.wave(feet, gold, t, 1, 1.24, true)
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
