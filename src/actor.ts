import * as T from 'three'
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { createEnemy, poseCreature, isCreature } from './world/creatures'
import type { Pos } from '../shared/game'
import { dressActor, type ActorLook } from './models'
import { createNpc, isNpc, poseNpc } from './models/npc'
import { Body } from './motion/body'
import { Travel } from './motion/travel'
import { combat, dragon } from './motion/combat'
import { footfall, type Footfall } from './motion/events'
import { scenePose, type Moment } from './motion/story'

const loader = new GLTFLoader()
const cache = new Map<string, Promise<GLTF>>()
export function model(id: string) {
  const existing = cache.get(id)
  if (existing) return existing
  const load = loader.loadAsync('/models/' + id + '.glb').catch((error) => {
    cache.delete(id)
    throw error
  })
  cache.set(id, load)
  return load
}
const shadow = new T.Mesh(
  new T.CircleGeometry(1, 22),
  new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader:
      'varying vec2 p;void main(){ p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:
      'varying vec2 p;void main(){gl_FragColor=vec4(.017,.012,.047,.5*(1.-smoothstep(.03,1.,length(p))));}'
  })
)
shadow.rotation.x = -Math.PI / 2
shadow.position.y = 0.043

export class Pawn extends T.Group {
  private body = new T.Group()
  private shade = shadow.clone()
  private rig?: Body
  private creature?: T.Group
  private npc?: T.Group
  private disposed = false
  private posing = false
  private travel = new Travel()
  private previous?: Pos
  private story?: Moment
  private knots = 11
  private clasps = 11
  private knotY = 0
  private claspX = 0
  private time = 0
  private step = 0
  private npcAction = 'Idle'
  private npcElapsed = 0
  get npcMove() {
    return this.npcAction
  }
  set npcMove(move: string) {
    // 仅在重新排演时计时，错答和再次听铃都要从举起三指开始。
    if (move !== this.npcAction || (this.variant === 'ridgeLetter' && move === 'CountBeats'))
      this.npcElapsed = 0
    this.npcAction = move
  }
  surface = 'stone'
  surfaceAt?: (at: Pos) => string
  audible = false
  suspended = false
  running = false
  walking = false
  charging = false
  down = false
  ally = false
  broken = false
  rope = true
  lock = true
  freed = false
  bellOnly = false
  readonly ready: Promise<void>
  constructor(
    public variant: string,
    scale = 1,
    readonly look: ActorLook = { id: variant, kind: variant, quality: 'field' }
  ) {
    super()
    this.shade.name = 'Ground'
    this.add(this.shade, this.body)
    this.scale.setScalar(scale)
    this.bellOnly = look.id === 'bell'
    this.gear()
    this.shadowSize()
    if (['hero', 'ranger', 'mage', 'healer', 'dragon'].includes(variant)) {
      this.ready = model(variant).then((g) => {
        if (this.disposed) return
        const copy = dressActor(g.scene, this.look)
        this.body.add(copy)
        this.rig = new Body(copy, this.look, g.animations)
        this.knotY = this.rig.b.KnotEnd?.position.y ?? 0
        this.claspX = this.rig.b.ClaspTongue?.position.x ?? 0
        this.gear()
        this.tick(0, 0)
      })
    } else {
      if (isCreature(variant)) {
        this.creature = createEnemy(variant, look)
        this.body.add(this.creature)
      } else if (isNpc(variant)) {
        this.npc = createNpc(variant, look)
        this.body.add(this.npc)
      } else this.shade.visible = false
      this.ready = Promise.resolve()
    }
  }
  private shadowSize() {
    this.shade.visible = !this.bellOnly && !this.suspended
    const size = this.variant === 'dragon' ? 1.69 : 0.68
    const lift = this.posing ? this.position.y / this.scale.y : 0
    const height = (this.rig?.b.Root.position.y ?? 0) + lift
    this.shade.position.y = 0.043 - lift
    const width = size / (1 + Math.max(0, height) * 0.98)
    this.shade.scale.set(width, width * 0.81, 1)
  }
  bindings(rope: number, lock: number) {
    this.knots = rope
    this.clasps = lock
    this.rope = rope > 0
    this.lock = lock > 0
    this.gear()
  }
  gear() {
    if (this.variant !== 'dragon') return
    this.shade.visible = !this.bellOnly
    if (this.bellOnly) this.body.position.set(0, -1.405, 0.4)
    else this.body.position.set(0, 0, 0)
    this.body.traverse((n) => {
      if (!(n instanceof T.Mesh)) return
      if (this.bellOnly) n.visible = n.name.startsWith('Bell')
      else if (n.name.startsWith('Knot')) n.visible = this.rope && !this.freed
      else if (n.name.startsWith('Clasp')) n.visible = this.lock && !this.freed
      else if (n.name.startsWith('Bell')) n.visible = !this.freed
    })
    this.slide()
  }
  private slide() {
    const b = this.rig?.b
    if (b?.KnotEnd) b.KnotEnd.position.y = this.knotY - (1 - this.knots / 11) * 0.16
    if (b?.ClaspTongue) b.ClaspTongue.position.x = this.claspX + (1 - this.clasps / 11) * 0.085
  }
  anchor(joint: string, x = 0, y = 0, z = 0) {
    const part = this.rig?.b[joint] ?? this.body.getObjectByName(joint)
    return (part ?? this).localToWorld(new T.Vector3(x, y, z))
  }
  jump() {
    if (
      this.rig &&
      !this.disposed &&
      this.visible &&
      !this.down &&
      !this.posing &&
      !this.story &&
      this.variant !== 'dragon'
    )
      this.travel.jump()
  }
  resetMotion() {
    this.travel = new Travel()
    this.previous = undefined
    this.walking = this.running = false
    this.story = undefined
    this.releasePose()
  }
  act(key?: Moment['key'], peer?: Pawn, instant = false) {
    if (!key) {
      this.story = undefined
      return
    }
    if (this.story?.key === key && this.story.peer === peer) return
    this.story = { key, peer, t: instant ? 2 : 0 }
    if (this.rig && instant) scenePose(this.rig, this.story, this.time)
  }
  // 挂物比持有者先更新时，取当前时刻持有者的姿态，不推进对方时钟。
  align(key: Moment['key'], t: number, clock: number) {
    if (this.rig && this.story?.key === key && this.story.t < t)
      scenePose(this.rig, { ...this.story, t }, clock)
  }
  private emit(kind: Footfall['kind'], foot: Footfall['foot'] = 'both') {
    if (!this.audible || !this.look.lead) return
    const at = foot === 'both' ? this.position : this.anchor('Ankle' + foot)
    const { x, z } = at
    footfall({
      kind,
      foot,
      x,
      z,
      surface: this.surfaceAt?.({ x, z }) ?? this.surface,
      variant: this.variant,
      armor: this.look.armor
    })
  }
  pose(key: string, phase: number, object?: string, at?: T.Vector3) {
    if (this.disposed || this.bellOnly) return
    const p = T.MathUtils.clamp(phase, 0, 1)
    this.posing = true
    if (this.creature) poseCreature(this.creature, this.variant, key, p, 0, this)
    else if (this.npc) poseNpc(this.npc, key, p, 0)
    else if (this.rig) {
      if (this.variant === 'dragon') {
        dragon(this.rig, key, p, p, this.rope || this.lock)
        this.slide()
      } else combat(this.rig, key, p, object, at)
    }
    this.shadowSize()
  }
  releasePose() {
    this.posing = false
    this.shade.position.y = 0.043
  }
  tick(dt: number, t: number) {
    if (this.disposed || !this.visible || this.posing) return
    if (this.bellOnly && !this.story) return
    this.time += dt
    if (this.npc) {
      this.npcElapsed += dt
      this.shade.visible = !this.suspended && (!this.parent || this.parent instanceof T.Scene)
      poseNpc(this.npc, this.npcMove, Math.min(1, this.npcElapsed / 0.85), t)
      return
    }
    if (this.creature) {
      if (this.walking) this.step = (this.step + dt * (this.running ? 2.1 : 1.32)) % 1
      const move = this.down
        ? 'Down'
        : this.ally
          ? 'Ally'
          : this.charging
            ? 'Ready'
            : this.walking
              ? this.running
                ? 'Run'
                : 'Walk'
              : this.npcMove
      poseCreature(this.creature, this.variant, move, move === 'Calm' ? 1 : this.step, t, this)
      return
    }
    const rig = this.rig
    if (!rig) return
    const { x, z } = this.position
    const distance = this.previous ? Math.hypot(x - this.previous.x, z - this.previous.z) / this.scale.x : 0
    this.previous = { x, z }
    if (this.walking || this.down) this.story = undefined
    if (this.story) {
      this.story.t += dt
      if (scenePose(rig, this.story, t)) {
        this.slide()
        this.shadowSize()
        return
      }
      this.story = undefined
    }
    if (this.variant === 'dragon') {
      dragon(
        rig,
        this.charging ? 'Ready' : this.walking ? 'Walk' : 'Idle',
        (this.time * (this.walking ? 1.7 : 0.39)) % 1,
        t,
        !this.freed && (this.rope || this.lock)
      )
      this.slide()
      this.shadowSize()
    } else if (this.down) {
      combat(rig, 'Down', 1)
    } else {
      const events = this.travel.advance(dt, distance, this.walking, this.running)
      this.travel.pose(rig)
      this.shadowSize()
      if (events.foot) this.emit(this.running ? 'run' : 'walk', events.foot)
      if (events.jump) this.emit('jump')
      if (events.air) this.emit('air')
      if (events.land) this.emit('land')
      if (events.rustle) this.emit('idle')
    }
  }
  dispose() {
    if (this.disposed) return
    this.disposed = true
    this.story = undefined
    this.rig?.dispose()
    // 同一蒙皮的各装备共享骨架与材质。阴影、原 GLB 由全局持有。
    const resources = new Set<{ dispose(): void }>()
    this.body.traverse((o) => {
      if (o instanceof T.Mesh) {
        resources.add(o.geometry)
        for (const m of [o.material].flat()) resources.add(m)
        if (o instanceof T.SkinnedMesh) resources.add(o.skeleton)
      }
    })
    for (const r of resources) r.dispose()
    this.removeFromParent()
  }
}
