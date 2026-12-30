import * as T from 'three'
import { createWorld, type World } from './world'
import { Cast, rescueShot } from './cast'
import { tileScenery } from './scenery'
import { shot } from './world/land'
import {
  objective,
  POINTS,
  visible,
  type GameState,
  type Pos,
  type MapId,
  type Action,
  type BattleEvent
} from '../shared/game'
import { pointName } from '../shared/roles'
import type { Role } from '../shared/game'
import { distance, pathTo, PartyTrail } from './path'
import { icon, actionIcon } from './ui'
import { music, updateAmbience, stopAmbience } from './music'
import { BattlePlayback } from './battle-playback'

type Mode = 'title' | 'explore' | 'battle' | 'rescue' | 'ending'
type Point = Pos & { id: string }
const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
const spot = (p: Pos, y = 0) => v(p.x, y, p.z)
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

export class Stage {
  readonly renderer = new T.WebGLRenderer({
    alpha: false,
    antialias: true,
    powerPreference: 'high-performance'
  })
  readonly camera = new T.PerspectiveCamera(42, 1, 0.065, 190)
  private w!: World
  private cast!: Cast
  private releaseTiles?: () => void
  private get pawns() {
    return this.cast.pawns
  }
  private map?: MapId
  private state?: GameState
  private previewing = false
  private previewFrame?: DOMRect
  private rotation?: { yaw: number; target: number }
  private mode: Mode = 'title'
  private aim = v()
  private time = 0
  private last = 0
  private marks: { el: HTMLElement; point: Point; height: number }[] = []
  private walk: Pos[] = []
  private route = ''
  private trail = new PartyTrail()
  private movedAt = 0
  onTravel = (stopped: boolean) => {}
  private glow = markerMesh(0.76, 0x68ffef)
  private goal = markerMesh(0.34, 0xffda73)
  private playback?: BattlePlayback
  input = { x: 0, z: 0 }
  markers = localStorage.getItem('markers') !== '0'
  canMove = false
  running = false
  paused = false
  menu = false
  private passage?: { id: string; time: number }
  private skipped = false
  private top = 0
  private bottom = 0
  private focus = ''
  private tools: DOMRect[] = []
  private frustum = new T.Frustum()
  private matrix = new T.Matrix4()
  private bound = new T.Sphere()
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
    this.renderer.setPixelRatio(
      Math.min(
        devicePixelRatio,
        1.75,
        Math.sqrt((matchMedia('(pointer:coarse)').matches ? 1200000 : 2450000) / (w * h))
      )
    )
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    if (this.w) {
      this.measure()
      this.cameraFrame(1)
    }
  }
  private prepare(map: MapId, mode: Mode) {
    this.skip()
    this.passage = undefined
    stopAmbience()
    const overlay = document.getElementById('motion')!
    overlay.className = ''
    overlay.textContent = ''
    this.glow.removeFromParent()
    this.goal.removeFromParent()
    this.glow.visible = this.goal.visible = false
    this.cancel()
    this.cast?.dispose()
    this.labels.replaceChildren()
    this.marks = []
    this.releaseTiles?.()
    this.w?.dispose()
    this.map = map
    this.mode = mode
    this.previewing = false
    this.rotation = undefined
    this.w = createWorld(
      map,
      mode === 'rescue' ? 'battle' : mode,
      mode === 'explore' ? this.state?.room : undefined,
      this.state
    )
    this.releaseTiles = mode === 'explore' || mode === 'battle' ? tileScenery(this.w.scene) : undefined
    this.cast = new Cast(this.w, this.error)
    this.w.scene.add(this.glow, this.goal)
    music(mode, this.state)
    this.nearest = ''
  }
  title() {
    this.state = undefined
    this.prepare('village', 'title')
    const p = this.w.spawn
    const hero = this.cast.place('hero', 'hero', p, Math.PI + 0.23, 1, { lead: true, quality: 'near' })
    this.cameraFrame(1)
    return hero.ready
  }
  preview(role: Role) {
    if (this.mode !== 'title') {
      this.state = undefined
      this.prepare('village', 'title')
    }
    this.previewing = true
    this.cast.place('hero', role, this.w.spawn, -0.38, 1, { id: role, lead: true, quality: 'near' })
    this.cameraFrame(1)
  }
  private get previewActor() {
    if (this.previewing) return this.pawns.get('hero')
    const s = this.state
    if (s?.panel?.point === 'mirror') return this.pawns.get(s.party[s.panel.step].id)
  }
  rotatePreview(delta?: number, drag = false) {
    const actor = this.previewActor
    if (!actor) return
    const yaw = actor.rotation.y
    const rotation = (this.rotation ??= { yaw, target: yaw })
    if (delta === undefined) rotation.target = Math.round(rotation.yaw / (2 * Math.PI)) * 2 * Math.PI
    else if (drag) {
      rotation.yaw += delta
      rotation.target = rotation.yaw
    } else rotation.target += delta
  }
  show(s: GameState, force = false, action?: Action) {
    this.movedAt = 0
    if (s.panel?.point !== 'mirror') this.rotation = undefined
    const mode = s.battle
      ? 'battle'
      : (s.panel?.kind === 'ending' && s.panel.step < 13) ||
          (s.panel?.point === 'dragonIntro' && s.panel.step >= 6)
        ? 'rescue'
        : s.panel?.kind === 'ending' || s.completed
          ? 'ending'
          : 'explore'
    const old = this.state
    const transfer =
      !!old &&
      !s.position &&
      (old.position !== null ||
        s.entry !== old.entry ||
        s.flags.ridgeLoop !== old.flags.ridgeLoop ||
        s.flags.ridgeProof !== old.flags.ridgeProof)
    const change =
      force ||
      !this.w ||
      mode !== this.mode ||
      this.map !== s.map ||
      s.room !== old?.room ||
      s.plays !== old?.plays ||
      s.battle?.id !== old?.battle?.id ||
      s.flags.dawn !== old?.flags.dawn ||
      s.flags.summitVillage !== old?.flags.summitVillage ||
      (s.map === 'summit' &&
        (s.journey?.core !== old?.journey?.core || s.journey?.finale !== old?.journey?.finale))
    this.state = s
    if (change) this.prepare(s.map, mode)
    else {
      music(mode, s)
      this.w.syncState?.(s, this.skipped ? undefined : old, action)
      this.w.syncRoom?.(s)
    }
    if (!force && old?.room && !s.room && old.map === s.map) this.w.closeDoor?.(old.room + 'Door')
    if (mode === 'explore') this.explore(s, transfer || change)
    if (transfer) for (const a of s.party) this.pawns.get(a.id)?.resetMotion()
    this.cast.arrange(s, mode, this.trail, force ? undefined : old, action)
    if (change || transfer || this.skipped || (s.panel && old?.panel?.point !== s.panel.point))
      this.cameraFrame(1)
    this.skipped = false
  }
  enterDoor(id: string) {
    this.w.openDoor?.(id)
    this.passage = { id, time: 0 }
    this.cameraFrame(1)
  }
  jump() {
    if (this.canMove && this.state) this.pawns.get(this.state.party[0].id)?.jump()
  }
  pause(paused: boolean) {
    this.paused = paused
    if (paused && this.state && !this.state.panel && !this.state.battle)
      for (const a of this.state.party) this.pawns.get(a.id)?.resetMotion()
  }
  measure() {
    const el = (name: string) => document.querySelector<HTMLElement>('#ui .' + name)?.getBoundingClientRect()
    this.previewFrame = document.querySelector('.turntable-grip')?.getBoundingClientRect()
    this.tools = Array.from(
      document.querySelectorAll('.hud .leftTop,.hud .party,.hud .tools,.hud #near,.hud #stick,.hud .jump'),
      (e) => e.getBoundingClientRect()
    ).filter((r) => r.height > 0)
    this.top = el('opponents')?.bottom || 0
    this.bottom = innerHeight - (el('battlebar')?.top ?? el('dialog')?.top ?? innerHeight)
  }
  get position(): Pos {
    const p =
      this.mode === 'explore'
        ? this.trail.behind(0)
        : this.pawns.get(this.state?.party[0].id ?? 'hero')?.position || this.w.spawn
    return { x: +p.x.toFixed(2), z: +p.z.toFixed(2) }
  }
  get points() {
    return this.w.points
  }
  private explore(s: GameState, transfer: boolean) {
    if (transfer) {
      this.cancel()
      this.nearest = ''
    }
    const entry = this.w.entries?.[s.entry] ?? this.w.spawn
    const spawn = s.position && this.w.canWalk(s.position.x, s.position.z) ? s.position : entry
    if (transfer || !this.w.canWalk(this.position.x, this.position.z)) this.trail.start(spawn, this.w.canWalk)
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
      if (!active) continue
      const highlighted = current.includes(id)
      const npc = landmark.kind === 'npc' || landmark.kind === 'shop'
      if (done && (landmark.kind === 'chest' || id === 'bridge')) continue
      const el = document.createElement('button')
      el.type = 'button'
      el.dataset.point = id
      el.ariaLabel = pointName(s, id)
      el.className = 'marker ' + (highlighted ? 'quest' : landmark.kind)
      el.innerHTML = `<i>${highlighted ? '!' : icon(actionIcon(id), 15)}</i><span>${pointName(s, id)}</span>`
      this.labels.append(el)
      this.marks.push({
        el,
        point,
        height:
          s.room && landmark.kind === 'exit'
            ? 0.03
            : s.room && !npc
              ? 2.65
              : id === 'altar' || id === 'echo'
                ? 3.05
                : id === 'wheel'
                  ? 5.25
                  : id === 'dragon'
                    ? 3.2
                    : npc
                      ? 2.16
                      : landmark.kind === 'enemy'
                        ? 1.94
                        : 1.4
      })
    }
    this.marks.sort((a, b) => Number(current.includes(b.point.id)) - Number(current.includes(a.point.id)))
    if (!this.marks.some((m) => m.point.id === this.nearest)) this.nearest = ''
    if (s.panel) this.cancel()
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
    this.running = false
    if (this.cast) for (const a of this.pawns.values()) a.walking = false
  }
  navigate(id: string) {
    if (this.mode !== 'explore' || !this.canMove) return
    const p = this.points.find((p) => p.id === id)
    if (!p || !this.state || !visible(this.state, id)) return
    this.cancel()
    if (distance(this.position, p) <= 2.5) {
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
    const hero = this.pawns.get(this.state?.party[0].id ?? 'hero')!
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
    hero.running = next ? this.walk.length > 2 : this.running
    const speed = (hero.running ? 4.6 : 2.12) * (next ? 1 : Math.min(1, length * 1.75))
    const amount = Math.min(dt * speed, next ? length : Infinity) / Math.max(length, 0.001)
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
    if (next && distance(where, next) <= 0.001) {
      where.set(next.x, 0, next.z)
      this.walk.shift()
      if (!this.walk.length) {
        this.goal.visible = false
        const id = this.route
        this.route = ''
        if (id) this.onArrival(id)
      }
    }
    this.trail.advance(where)
    const line = this.trail.formation(this.state!.party.length, this.w.canWalk)
    this.state!.party.slice(1).forEach((member, i) => {
      const actor = this.pawns.get(member.id)!
      const mark = line[i + 1]
      actor.visible = !!mark
      if (!mark) return
      actor.running = hero.running
      actor.walking = distance(actor.position, mark) > 0.001
      if (actor.walking && this.w.canWalk(mark.x, mark.z)) {
        actor.rotation.y = Math.atan2(mark.x - actor.position.x, mark.z - actor.position.z)
        actor.position.set(mark.x, 0, mark.z)
      }
    })
    let best = 2.5,
      id = ''
    for (const m of this.marks) {
      const d = distance(m.point, where)
      if (d < best) {
        best = d
        id = m.point.id
      }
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
    const width = innerWidth / innerHeight
    const s = this.state
    const panel = s?.panel
    const door = this.passage && this.points.find((pt) => pt.id === this.passage?.id)
    const plan =
      this.mode === 'rescue'
        ? rescueShot(panel!)
        : panel?.point === 'seal' && panel.kind === 'dialog' && panel.step >= 7
          ? shot([3.86, 1.45, 5.93], [3.27, 1.145, 4.34], 36)
          : panel?.point === 'mirror'
            ? shot([2.48, 1.41, 2.37], [2.56, 0.97, -1.02], 41)
            : door
              ? door.id === 'machineDoor'
                ? shot([door.x + 0.93, 2.16, door.z + 3.24], [door.x, 1.19, door.z - 0.52], 44)
                : shot([door.x + 1.56, 2.36, door.z + 4.1], [door.x, 1.19, door.z - 0.32], 39)
              : s && !this.playback
                ? (this.cast.releaseShot ?? this.w.cameraShot?.(s, this.position))
                : undefined
    if (this.previewing) {
      aim = spot(this.w.spawn, 1)
      position = aim.clone().add(v(0, 0.58, 3.95))
      fov = 35
    } else if (this.mode === 'title' || this.mode === 'ending') {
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
    } else if (plan) {
      aim = plan.target.clone()
      position = plan.position.clone()
      fov = plan.fov
      if (this.mode === 'battle') {
        aim.y = Math.max(aim.y, 1.04)
        aim.x -= 0.52
      }
    } else if (this.mode === 'battle') {
      const dist = Math.max(1, 1.65 / width)
      fov = 39
      position = v(0.23, 4.12 * dist, 10.52 * dist)
      aim = v(-0.67, 0.52, 0.2)
      if (!this.playback) aim.y = 1.04
      this.playback?.camera(position, aim, width)
    } else if (this.state?.room) {
      aim = v(0, 0.85, 0)
      position = v(0, 8.65, 9.7).multiplyScalar(Math.max(1, Math.min(1.65, 1.25 / width)))
      fov = 46
    } else {
      const hero = this.pawns.get(this.state?.party[0].id ?? 'hero')!
      aim = hero.position.clone()
      const p = this.state?.panel
      const subject =
        p?.point &&
        ({ metMage: 'mage', metHealer: 'healer', dragonIntro: 'dragon' } as Record<string, string>)[p.point]
      const at = this.points.find((obj) => obj.id === (subject || p?.point))
      if (at && p?.kind === 'dialog') {
        aim.lerp(spot(at), 0.52)
        aim.y = 0.91
        const angle = Math.atan2(hero.position.x - at.x, hero.position.z - at.z)
        const side = angle > 0 ? -1.04 : 1.04
        position = aim.clone().add(v(3.85 * Math.sin(angle + side), 2.14, 3.85 * Math.cos(angle + side)))
      } else {
        const extra = width < 1.25 ? 1.3 : 1
        position = aim.clone().add(v(0, 10.8 * extra, 10.1 * extra))
      }
    }
    // 让实景取景框的中线落在文字和面板让出的区域，避免抬高视线截断手部。
    const top = this.playback ? 0 : this.top
    const bottom = this.playback ? 0 : this.bottom
    const room = Math.max(0.31, 1 - (top + bottom) / innerHeight)
    const cut = panel?.point + '/' + (plan ? plan.fov : 0)
    if (this.focus !== cut && panel) speed = 1
    this.focus = cut
    const box = this.previewFrame
    if (this.previewActor && box?.width && box.height) {
      // 偏移取景框，保持视线对准人物。横竖屏都为武器和脚下控件留出位置。
      cam.zoom = Math.min(box.height, box.width * (this.previewing ? 1.06 : 0.92)) / innerHeight
      const x = (innerWidth - box.width) / 2 - box.left
      const y = (innerHeight - box.height) / 2 - box.top
      cam.setViewOffset(innerWidth, innerHeight, x, y, innerWidth, innerHeight)
    } else if (plan || top || bottom) {
      const window = Math.min(
        1,
        this.mode === 'battle'
          ? Math.min(width / 1.42, Math.max(0.55, room * (plan ? 2.28 : 1.93)))
          : Math.min(width / 1.35, room + 0.055)
      )
      cam.zoom = window
      cam.setViewOffset(innerWidth, innerHeight, 0, (bottom - top) * 0.5, innerWidth, innerHeight)
    } else {
      cam.zoom = 1
      cam.clearViewOffset()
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
    this.labels.hidden = !this.markers || this.mode !== 'explore' || !this.canMove
    if (this.labels.hidden) return
    const busy = this.tools.slice()
    const hero = spot(this.trail.behind(0), 0.9).project(this.camera)
    busy.push(
      new DOMRect(((hero.x + 1) * w) / 2 - h * 0.05, ((1 - hero.y) * h) / 2 - h * 0.08, h * 0.1, h * 0.16)
    )
    for (const { el, point, height } of this.marks) {
      const d = distance(this.trail.behind(0), point)
      const current = el.classList.contains('quest')
      const pos = spot(point, height).project(this.camera)
      const x = ((pos.x + 1) * w) / 2,
        y = ((1 - pos.y) * h) / 2
      const kind = POINTS[point.id].kind
      const small = !current && this.nearest !== point.id && (kind === 'object' || kind === 'chest')
      const edge = current && y < 60
      if (current) el.lastElementChild?.toggleAttribute('hidden', edge)
      const half = small || edge ? 18 : 12 + (el.ariaLabel?.length ?? 3) * (h < 500 ? 6 : 8)
      const y0 = y - (edge ? 37 : small ? 26 : current ? 60 : 52)
      el.hidden =
        x < half ||
        x > w - half ||
        y0 < 0 ||
        y > h - 10 ||
        (!current && d > (kind === 'chest' ? 3.7 : 8)) ||
        busy.some((r) => x + half > r.left && x - half < r.right && y0 < r.bottom && y > r.top)
      if (!el.hidden) {
        busy.push(new DOMRect(x - half, y0, 2 * half, y - y0))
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
    if (this.passage) {
      const hero = this.pawns.get(this.state!.party[0].id)!
      const door = this.points.find((p) => p.id === this.passage?.id)!
      this.passage.time += dt
      hero.rotation.y = Math.atan2(door.x - hero.position.x, door.z - hero.position.z)
      hero.walking = true
      hero.position.lerp(spot(door), Math.min(1, dt / Math.max(0.001, 0.42 - this.passage.time)))
    }
    if (this.state) {
      this.cast.tick(dt, this.canMove)
      if (this.mode === 'explore' && !this.menu) updateAmbience(this.state, this.position, dt)
    }
    this.w.update(dt, this.time)
    this.playback?.update(dt)
    this.cameraFrame(1 - Math.exp(-dt * (this.playback ? 18 : 7)))
    // 蒙皮件独立裁剪会截断动作。按整组人物的活动范围剔除镜外演员，避免持续蒙皮。
    this.frustum.setFromProjectionMatrix(
      this.matrix.multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse)
    )
    const outside = []
    const child = this.state?.panel?.point === 'summitMeal' && this.pawns.get('baby')
    const spoon = child && this.camera.position.distanceTo(child.position) < 3.5
    if (child) {
      const wide = child.getObjectByName('WideBody')
      if (wide) {
        wide.visible = !spoon
        child.getObjectByName('Body')!.visible = !!spoon
      }
    }
    for (const pawn of this.pawns.values()) {
      if (!pawn.visible) continue
      if (this.mode === 'explore' && pawn.parent === this.w.scene) {
        this.bound.center.copy(pawn.position).y += pawn.scale.y
        this.bound.radius = pawn.scale.y * (pawn.variant === 'dragon' ? 3.1 : 2)
        if ((spoon && pawn !== child) || !this.frustum.intersectsSphere(this.bound)) {
          pawn.visible = false
          outside.push(pawn)
          continue
        }
      }
      pawn.tick(dt, this.time)
    }
    this.playback?.project(this.camera)
    this.placeMarkers()
    // 只在绘制试穿或选角这一帧时转身，行走和场景编排仍使用原本的朝向。
    const model = this.rotation && this.previewActor
    const yaw = model?.rotation.y
    if (model && this.rotation) {
      const r = this.rotation
      r.yaw += (r.target - r.yaw) * (1 - Math.exp(-dt * 19))
      model.rotation.y = r.yaw
    }
    this.renderer.render(this.w.scene, this.camera)
    if (model) model.rotation.y = yaw!
    for (const pawn of outside) pawn.visible = true
  }
  skip() {
    if (!this.playback) return
    this.skipped = true
    this.playback.finish(true)
    this.playback = undefined
    this.cameraFrame(1)
  }
  async perform(events: BattleEvent[], speed: number) {
    if (!this.state?.battle || !events.length) return
    this.skip()
    this.skipped = false
    this.select('')
    const playback = new BattlePlayback(this.w.scene, this.pawns, this.state, events, speed)
    this.playback = playback
    await playback.done
    if (this.playback === playback) {
      this.playback = undefined
      this.cameraFrame(1)
    }
    return this.skipped
  }
}
