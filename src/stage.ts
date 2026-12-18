import * as T from 'three'
import { createWorld, type World } from './world'
import { Pawn } from './actor'
import {
  objective,
  POINTS,
  visible,
  type GameState,
  type Pos,
  type MapId,
  type BattleEvent
} from '../shared/game'
import { distance, pathTo } from './path'
import { sound, music } from './music'

type Mode = 'title' | 'explore' | 'battle' | 'rescue' | 'ending'
type Point = Pos & { id: string }
const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
const spot = (p: Pos, y = 0) => v(p.x, y, p.z)
const clamp = T.MathUtils.clamp
const frame = new T.Raycaster()
const ground = new T.Plane(v(0, 1, 0), 0)
const markerMesh = (r: number, color: number) => {
  const o = new T.Mesh(
    new T.RingGeometry(r - 0.053, r, 48),
    new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, side: T.DoubleSide })
  )
  o.rotation.x = -Math.PI / 2
  o.position.y = 0.066
  o.visible = false
  return o
}
const nap = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

export class Stage {
  readonly renderer = new T.WebGLRenderer({
    alpha: false,
    antialias: true,
    powerPreference: 'high-performance'
  })
  readonly camera = new T.PerspectiveCamera(42, 1, 0.065, 190)
  private w!: World
  private pawns = new Map<string, Pawn>()
  private map?: MapId
  private state?: GameState
  private mode: Mode = 'title'
  private index = 0
  private aim = v()
  private time = 0
  private last = 0
  private marks: { el: HTMLElement; point: Point; height: number }[] = []
  private walk: Pos[] = []
  private route = ''
  private movedAt = 0
  onTravel = (stopped: boolean) => {}
  private glow = markerMesh(0.76, 0x68ffef)
  private goal = markerMesh(0.34, 0xffda73)
  private focus?: { where: T.Vector3; pos: T.Vector3 }
  private cancelMotion = 0
  input = { x: 0, z: 0 }
  canMove = false
  paused = false
  nearest = ''
  onNear = (id: string) => {}
  onArrival = (id: string) => {}
  error = (s: string) => {}
  private labels = document.getElementById('labels')!
  private canvas = this.renderer.domElement
  constructor() {
    document.getElementById('stage')!.append(this.canvas)
    this.renderer.outputColorSpace = T.SRGBColorSpace
    window.addEventListener('resize', () => this.resize())
    this.resize()
    this.renderer.setAnimationLoop((now) => this.animate(now))
  }
  private resize() {
    const { clientWidth: w, clientHeight: h } = this.canvas.parentElement!
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75, Math.sqrt(2450000 / (w * h))))
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    if (this.w) this.cameraFrame(1)
  }
  private add(id: string, model: string, p: Pos, yaw = 0, scale = 1) {
    const before = this.pawns.get(id)
    if (before && before.variant === model) return before
    before?.dispose()
    const actor = new Pawn(model, scale)
    actor.position.copy(spot(p))
    actor.rotation.y = yaw
    this.w.scene.add(actor)
    this.pawns.set(id, actor)
    actor.ready.catch(() => this.error('模型加载失败，请刷新页面'))
    return actor
  }
  private prepare(map: MapId, mode: Mode) {
    this.cancelMotion++
    const overlay = document.getElementById('motion')!
    overlay.className = ''
    overlay.textContent = ''
    this.focus = undefined
    this.glow.removeFromParent()
    this.goal.removeFromParent()
    this.glow.visible = this.goal.visible = false
    this.cancel()
    for (const a of this.pawns.values()) a.dispose()
    this.pawns.clear()
    this.labels.replaceChildren()
    this.marks = []
    this.w?.dispose()
    this.map = map
    this.mode = mode
    this.index++
    this.w = createWorld(map, mode === 'rescue' ? 'battle' : mode)
    this.w.scene.add(this.glow, this.goal)
    music(mode)
    this.nearest = ''
  }
  title() {
    this.state = undefined
    this.prepare('village', 'title')
    const p = this.w.spawn
    const hero = this.add('hero', 'hero', p, Math.PI + 0.23)
    this.cameraFrame(1)
    return hero.ready
  }
  show(s: GameState, force = false) {
    this.movedAt = 0
    const mode = s.battle
      ? 'battle'
      : s.panel?.kind === 'ending' && s.panel.step < 13
        ? 'rescue'
        : s.panel?.kind === 'ending' || s.completed
          ? 'ending'
          : 'explore'
    const change =
      force || !this.w || mode !== this.mode || this.map !== s.map || s.plays !== this.state?.plays
    this.state = s
    if (change) this.prepare(s.map, mode)
    if (mode === 'battle') this.battle(s)
    else if (mode === 'rescue') {
      const step = s.panel!.step
      const hero = this.add('hero', 'hero', { x: -1.56, z: 0.24 }, 1.28)
      const baby = this.add('baby', 'dragon', { x: 0.62, z: 0.18 }, -1.16)
      const bell = this.add('bell', 'dragon', { x: -0.65, z: -1.23 }, -0.3)
      bell.bellOnly = true
      bell.gear()
      baby.rope = baby.lock = false
      baby.freed = true
      baby.gear()
      if (step >= 6) {
        const mother = this.add('mother', 'dragon', { x: 2.24, z: -1.94 }, -1.14, 1.72)
        mother.rope = mother.lock = false
        mother.freed = true
        mother.gear()
        baby.rotation.y = 0.86 * Math.PI
        hero.rotation.y = 2.14
      }
    } else if (mode === 'ending') {
      this.add('hero', 'hero', this.w.spawn, Math.PI + 0.26)
    } else this.explore(s)
    if (change) this.cameraFrame(1)
  }
  get position(): Pos {
    const p = this.pawns.get('hero')?.position || this.w.spawn
    return { x: +p.x.toFixed(2), z: +p.z.toFixed(2) }
  }
  get points() {
    return this.w.points
  }
  private explore(s: GameState) {
    if (s.map === 'forest') this.w.setPointState('bridge', s.flags.bridge ? 'done' : 'inactive')
    if (s.map === 'tower') this.w.setPointState('star', s.flags.star ? 'done' : 'inactive')
    const entry = this.w.entries?.[s.entry] ?? this.w.spawn
    const spawn = s.position && this.w.canWalk(s.position.x, s.position.z) ? s.position : entry
    s.party.forEach((a, i) => {
      const p = this.add(a.id, a.id, spawn, Math.PI, 0.91)
      if (i && distance(this.position, p.position) < 0.2) {
        const offsets = [
          [0, 1.14],
          [-1.15, 0.85],
          [1.15, 0.85],
          [-1.15, -0.65],
          [1.15, -0.65],
          [0, -1.25],
          [0, 2.28],
          [0, -2.5]
        ]
        for (const [dx, dz] of offsets) {
          const pos = { x: this.position.x + dx, z: this.position.z + dz }
          if (
            this.w.canWalk(pos.x, pos.z) &&
            s.party.slice(0, i).every((m) => distance(this.pawns.get(m.id)!.position, pos) > 0.98)
          ) {
            p.position.copy(spot(pos))
            break
          }
        }
      }
    })
    this.labels.replaceChildren()
    this.marks = []
    const current = objective(s).ids
    for (const point of this.w.points) {
      const id = point.id,
        landmark = POINTS[id]
      if (!landmark) continue
      const active = visible(s, id)
      const done = !!s.flags[id]
      this.w.setPointState(id, done ? 'done' : active ? 'active' : 'inactive')
      if (!active) {
        this.pawns.get('poi:' + id)?.dispose()
        this.pawns.delete('poi:' + id)
        continue
      }
      const highlighted = current.includes(id)
      const npc = landmark.kind === 'npc' || landmark.kind === 'shop'
      if (npc || landmark.kind === 'enemy') {
        const key = npc ? (id === 'net' ? 'ranger' : id) : landmark.monster!
        const obj = this.add('poi:' + id, key, point, 0, 0.93)
        obj.rotation.y = Math.atan2(this.position.x - point.x, this.position.z - point.z)
      }
      if (done && landmark.kind === 'chest') continue
      const el = document.createElement('button')
      el.type = 'button'
      el.dataset.point = id
      el.ariaLabel = landmark.name
      el.className = 'marker ' + (highlighted ? 'quest' : landmark.kind)
      el.innerHTML = `<i>${highlighted ? '!' : landmark.kind === 'exit' ? '➜' : landmark.kind === 'enemy' ? '⚔' : landmark.kind === 'chest' ? '✦' : landmark.kind === 'rest' ? '✚' : landmark.kind === 'shop' ? '◇' : '•'}</i><span>${landmark.name}</span>`
      this.labels.append(el)
      this.marks.push({
        el,
        point,
        height: id === 'dragon' ? 3.2 : npc ? 2.16 : landmark.kind === 'enemy' ? 1.94 : 1.4
      })
    }
    if (s.panel) this.cancel()
  }
  private battle(s: GameState) {
    const b = s.battle!
    const slots = [
      [-2.32, 0.65],
      [-3.94, 1.45],
      [-3.75, -0.54],
      [-2.68, -1.72]
    ]
    s.party.forEach((a, i) => {
      const [x, z] = slots[i]
      const actor = this.add(a.id, a.id, { x, z }, Math.PI / 2 + Math.atan2(z, -x + 2))
      actor.down = !a.hp
    })
    b.enemies.forEach((e, i) => {
      const z = (i - (b.enemies.length - 1) / 2) * 2.26
      const x = b.enemies.length === 1 ? 2.54 : i % 2 === 0 ? 2.35 : 3.54
      const a = this.add(
        e.id,
        e.kind,
        { x, z },
        e.kind === 'dragon' ? -0.81 : -Math.PI / 2 - Math.atan2(z, x + 2),
        e.kind === 'dragon' ? 1.15 : 1.18
      )
      a.visible = e.hp > 0
      if (e.kind === 'dragon') {
        a.rope = b.rope > 0
        a.lock = b.lock > 0
        a.gear()
      }
    })
  }
  select(id: string) {
    const obj = this.pawns.get(id)
    this.glow.visible = !!obj && this.mode === 'battle'
    if (obj) this.glow.position.set(obj.position.x, 0.09, obj.position.z)
  }
  cancel() {
    this.walk = []
    this.route = ''
    this.goal.visible = false
    this.input.x = this.input.z = 0
    for (const a of this.pawns.values()) a.walking = false
  }
  navigate(id: string) {
    if (this.mode !== 'explore' || !this.canMove) return
    const p = this.points.find((p) => p.id === id)
    if (!p) return
    this.cancel()
    if (distance(this.position, p) < 2.28) {
      this.onArrival(id)
      return
    }
    this.walk = pathTo(this.position, p, (x, z) => this.w.canWalk(x, z), 1.72)
    if (!this.walk.length) this.walk = pathTo(this.position, p, (x, z) => this.w.canWalk(x, z), 2.45)
    if (!this.walk.length) {
      this.error('这里还无法通行，看看附近有没有机关')
      return
    }
    this.route = id
    this.goal.visible = true
    this.goal.position.set(p.x, 0.09, p.z)
  }
  clickAt(x: number, y: number) {
    if (!this.canMove) return
    frame.setFromCamera(new T.Vector2((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight), this.camera)
    const at = frame.ray.intersectPlane(ground, v())
    if (!at) return
    const clicked = this.marks.find((m) => distance(at, m.point) < 1.22)
    if (clicked) {
      this.navigate(clicked.point.id)
      return
    }
    this.cancel()
    if (this.w.canWalk(at.x, at.z)) {
      this.walk = pathTo(this.position, at, (x, z) => this.w.canWalk(x, z), 0.38)
      this.goal.position.set(at.x, 0.083, at.z)
      this.goal.visible = !!this.walk.length
    }
  }
  private move(dt: number) {
    const hero = this.pawns.get('hero')!
    const where = hero.position
    let { x, z } = this.input
    if (x || z) {
      this.walk = []
      this.route = ''
      this.goal.visible = false
    }
    const next = this.walk[0]
    if (next) {
      x = next.x - where.x
      z = next.z - where.z
    }
    const length = Math.hypot(x, z)
    const amount = (next ? Math.min(dt * 4.6, length) : dt * 4.6) / Math.max(length, 0.001)
    hero.walking = length > 0.001
    if (hero.walking) {
      const a = where.x + x * amount,
        b = where.z + z * amount
      if (this.w.canWalk(a, b)) where.set(a, 0, b)
      else if (next) this.cancel()
      else if (this.w.canWalk(a, where.z)) where.x = a
      else if (this.w.canWalk(where.x, b)) where.z = b
      else hero.walking = false
      if (hero.walking) hero.rotation.y = Math.atan2(x, z)
    }
    if (hero.walking) {
      if (!this.movedAt) this.onTravel(false)
      this.movedAt = this.time
    } else if (this.movedAt && this.time - this.movedAt > 0.9 && !next && !length) {
      this.movedAt = 0
      this.onTravel(true)
    }
    if (next && distance(where, next) < 0.04) {
      this.walk.shift()
      if (!this.walk.length) {
        this.goal.visible = false
        const id = this.route
        this.route = ''
        if (id) this.onArrival(id)
      }
    }
    let leader = where
    for (const member of this.state!.party.slice(1)) {
      const a = this.pawns.get(member.id)!
      const d = leader.distanceTo(a.position)
      a.walking = d > 1.12
      if (a.walking) {
        a.rotation.y = Math.atan2(leader.x - a.position.x, leader.z - a.position.z)
        a.position.lerp(leader, Math.min((d - 1.08) / d, (dt * 5.75) / d))
      }
      leader = a.position
    }
    let best = 2.5,
      id = ''
    for (const m of this.marks) {
      const d = distance(m.point, where)
      if (d < best) {
        best = d
        id = m.point.id
      }
      const npc = this.pawns.get('poi:' + m.point.id)
      if (npc && d < 4) npc.rotation.y = Math.atan2(where.x - m.point.x, where.z - m.point.z)
    }
    if (id !== this.nearest) {
      this.nearest = id
      this.onNear(id)
    }
  }
  private cameraFrame(speed: number) {
    const cam = this.camera
    let position = v(),
      aim = v(),
      fov = 42
    const width = cam.aspect
    if (this.mode === 'title' || this.mode === 'ending') {
      const plan = this.w.titleCamera
      aim = plan?.target.clone() ?? spot(this.w.spawn, 1.35).add(v(0, 0, -5))
      position = plan?.position.clone() ?? spot(this.w.spawn, 2.6).add(v(0, 0, 4.9))
      fov = plan?.fov ?? 53
      aim.y += 0.055 * Math.sin(this.time * 0.23)
      position.x += 0.18 * Math.sin(this.time * 0.19)
      if (width < 1.2) {
        aim.x += 0.8
        position.z += 1
      }
    } else if (this.mode === 'rescue') {
      const reunion = (this.state?.panel?.step ?? 0) >= 6
      aim = reunion ? v(0.44, 0.93, -0.64) : v(-0.29, 0.63, 0)
      position = reunion ? v(-0.53, 3.04, 7.35) : v(-0.34, 2.5, 5.25)
      if (width < 1.3) position.z *= 1.35 / width
      if (innerHeight < 545) aim.y -= 0.38
    } else if (this.mode === 'battle') {
      const dist = Math.max(1, 1.65 / width)
      fov = 39
      position = v(1.25, 4.82 * dist, 10.52 * dist)
      aim = v(-0.36, 0.12, 0.2)
      if (this.focus) {
        position = this.focus.pos
        aim = this.focus.where
      }
    } else {
      const hero = this.pawns.get('hero')!
      aim = hero.position.clone()
      const p = this.state?.panel
      const subject =
        p?.point &&
        ({ metMage: 'mage', metHealer: 'healer', dragonIntro: 'dragon' } as Record<string, string>)[p.point]
      const at = this.points.find((obj) => obj.id === (subject || p?.point))
      if (at && p?.kind === 'dialog') {
        aim.lerp(spot(at), 0.52)
        aim.y = 0.54
        position = aim.clone().add(v(2.9, 3.4, 4.1))
      } else {
        const extra = width < 1.25 ? 1.3 : 1
        position = aim.clone().add(v(0, 10.8 * extra, 10.1 * extra))
      }
    }
    this.aim.lerp(aim, speed)
    cam.position.lerp(position, speed)
    cam.fov = fov
    cam.lookAt(this.aim)
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
  }
  private placeMarkers() {
    const w = innerWidth,
      h = innerHeight
    this.labels.hidden = this.mode !== 'explore' || !this.canMove
    if (this.labels.hidden) return
    for (const { el, point, height } of this.marks) {
      const d = distance(this.position, point)
      const current = el.classList.contains('quest')
      const pos = spot(point, height).project(this.camera)
      const x = ((pos.x + 1) * w) / 2,
        y = ((1 - pos.y) * h) / 2
      const hide =
        x < 15 ||
        x > w - 15 ||
        y < 42 ||
        y > h - 10 ||
        (!current && d > (POINTS[point.id].kind === 'chest' ? 3.7 : 8))
      el.hidden = hide
      if (!hide) {
        el.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px) translate(-50%,-91%)`
        el.classList.toggle('close', this.nearest === point.id)
      }
    }
  }
  private animate(now: number) {
    const dt = Math.min(0.06, Math.max(0, (now - this.last) / 1000))
    this.last = now
    if (!this.w || this.paused || document.hidden) return
    this.time += dt
    if (this.mode === 'explore' && this.canMove) this.move(dt)
    this.w.update(dt, this.time)
    for (const pawn of this.pawns.values()) pawn.tick(dt, this.time)
    this.cameraFrame(1 - Math.exp(-dt * (this.focus ? 10 : 7)))
    this.placeMarkers()
    this.renderer.render(this.w.scene, this.camera)
  }
  skip() {
    this.cancelMotion++
  }
  async perform(events: BattleEvent[], speed: number) {
    const token = ++this.cancelMotion,
      instance = this.index
    const overlay = document.getElementById('motion')!
    const fx = (actor: Pawn, target: Pawn, e: BattleEvent) => {
      const heal = ['heal', 'guard', 'item'].includes(e.kind)
      const color = heal ? 0x6cfec1 : e.kind === 'magic' ? 0xb5a2ff : 0xffd170
      const burst = new T.Group()
      const mat = new T.MeshBasicMaterial({
        color,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending
      })
      const gem = new T.OctahedronGeometry(0.092)
      for (let i = 0; i < 16; i++) {
        const spark = new T.Mesh(gem, mat)
        const theta = i * 2.4
        spark.position.set(Math.cos(theta), Math.sin(theta) * 0.82, 0.48 * Math.sin(i * 4))
        spark.scale.y = 1.9
        spark.rotation.z = theta - Math.PI / 2
        burst.add(spark)
      }
      const old = actor.position.clone(),
        end = target.position.clone()
      const pulse = e.kind === 'attack' || e.kind === 'rescue'
      const delta = end.clone().sub(old)
      if (pulse) delta.multiplyScalar(Math.max(0, 1 - 1.85 / delta.length()))
      else delta.set(0, 0, 0)
      const origin = target.position.clone().add(v(0, target.variant === 'dragon' ? 1.6 : 1, 0))
      burst.position.copy(origin)
      this.w.scene.add(burst)
      const duration = (['attack', 'guard', 'hit'].includes(e.skill) ? 710 : 1020) / speed
      const start = this.time
      let hit = false
      return new Promise<void>((done) => {
        const tick = () => {
          const t = clamp(((this.time - start) * 1000) / duration, 0, 1)
          if (t >= 1 || token !== this.cancelMotion) {
            actor.position.copy(old)
            burst.removeFromParent()
            mat.dispose()
            gem.dispose()
            done()
            return
          }
          const k = Math.sin(Math.PI * t)
          actor.position.copy(old).addScaledVector(delta, k * k)
          actor.position.y += pulse ? 0.28 * k : 0
          if (!hit && t > 0.34) {
            hit = true
            sound(e.kind)
            actor.play('Attack')
          }
          burst.visible = t > 0.35
          burst.scale.setScalar(0.012 + Math.max(0, t - 0.35) * 2.65)
          mat.opacity = Math.min(1, (1 - t) * 3)
          requestAnimationFrame(tick)
        }
        tick()
      })
    }
    for (const e of events) {
      if (token !== this.cancelMotion) break
      const actor = this.pawns.get(e.actor)
      const target = this.pawns.get(e.target) || this.pawns.get(this.state?.battle?.enemies[0].id ?? '')
      if (!actor || !target) continue
      this.select(e.actor)
      const center = target.position
        .clone()
        .lerp(actor.position, 0.32)
        .add(v(0, 1, 0))
      if (e.skill === 'charge' || e.kind === 'rescue')
        this.focus = { where: v(2.3, 1, 0), pos: v(-6.85, 2.96, 1.2) }
      else if (!['attack', 'hit', 'guard'].includes(e.skill)) {
        this.focus = { where: center, pos: center.clone().add(v(-2, 2.2, 6.2)) }
      } else this.focus = undefined
      overlay.textContent = e.text
      overlay.className = 'active ' + e.kind
      await fx(actor, target, e)
    }
    if (instance === this.index) {
      this.focus = undefined
      overlay.textContent = ''
      overlay.className = ''
      if (token === this.cancelMotion) this.cameraFrame(1)
      else await nap(320)
    }
  }
}
