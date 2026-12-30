import type { Object3D } from 'three'
import {
  ITEMS,
  POINTS,
  objective,
  visible,
  type Actor,
  type Action,
  type GameState,
  type Pos
} from '../shared/game'
import { battleOrder, frontCount } from '../shared/formation'
import { recruit } from '../shared/roles'
import { Pawn } from './actor'
import type { ActorLook } from './models'
import { npcCast } from './models/npc'
import { directStory } from './motion/story'
import { distance, type PartyTrail } from './path'
import type { World } from './world'
import { shot } from './world/land'

type Place = Pos & { y?: number }
type Look = Partial<ActorLook>
const facing = (from: Pos, to: Pos) => Math.atan2(to.x - from.x, to.z - from.z)

function costume(s: GameState, a: Actor): Look {
  const lead = a === s.party[0]
  const given = s.flags.dawn || s.completed || (s.panel?.kind === 'ending' && s.panel.step >= 9)
  const carried = s.flags.seal || s.flags.gate || (s.panel?.point === 'seal' && s.panel.step >= 3)
  return {
    lead,
    weapon: a.weapon,
    armor: a.armor,
    keepsake: lead ? (given ? 'empty' : carried ? 'full' : undefined) : undefined
  }
}

// 每次按当前存档排演员。只替换装束有变化的模型，离场时连同载具上的乘客一起回收。
export class Cast {
  readonly pawns = new Map<string, Pawn>()
  private used = new Set<string>()
  private watching: Pawn[] = []
  private netTime = 0
  private release = 0
  private lead!: Pawn
  constructor(
    private w: World,
    private error: (message: string) => void
  ) {}

  dispose() {
    for (const p of this.pawns.values()) p.dispose()
    this.pawns.clear()
  }

  place(
    key: string,
    kind: string,
    at: Place,
    yaw = 0,
    scale = 1,
    details: Look = {},
    parent: Object3D = this.w.scene
  ) {
    const look: ActorLook = { id: key, kind, quality: 'field', ...details }
    let pawn = this.pawns.get(key)
    if (!pawn || pawn.scale.x !== scale || JSON.stringify(pawn.look) !== JSON.stringify(look)) {
      pawn?.dispose()
      pawn = new Pawn(kind, scale, look)
      this.pawns.set(key, pawn)
      pawn.ready.catch(() => this.error('模型加载失败，请刷新页面'))
    }
    this.used.add(key)
    if (pawn.parent !== parent) parent.add(pawn)
    pawn.position.set(at.x, at.y ?? 0, at.z)
    pawn.rotation.set(0, yaw, 0)
    pawn.visible = true
    return pawn
  }

  arrange(
    s: GameState,
    mode: 'explore' | 'battle' | 'rescue' | 'ending',
    trail: PartyTrail,
    before?: GameState,
    action?: Action
  ) {
    this.used.clear()
    this.watching = []
    this.netTime = this.release = 0
    const a = s.party[0]
    if (mode === 'battle') this.battle(s)
    if (mode === 'rescue') this.rescue(s)
    if (mode === 'ending') this.place(a.id, a.id, this.w.spawn, Math.PI + 0.26, 1, costume(s, a))
    if (mode === 'explore') this.explore(s, trail, before)
    this.lead = this.pawns.get(a.id)!
    if (mode === 'battle' || mode === 'explore') {
      if (mode === 'explore' && s.map === 'postroad' && s.flags.postroadVoice && !s.flags.postroadBox) {
        this.place('cast:postroadQing', 'postroadQing', { x: 6, y: -0.23, z: 10 }, 0, 1, {
          id: 'postroadQing',
          quality: s.panel ? 'near' : 'field'
        }).npcMove = 'Empty'
      }
      const camera = s.panel && this.w.cameraShot?.(s, this.lead.position)
      for (const n of npcCast(s, this.w.points)) {
        const parent = n.anchor ? this.w.scene.getObjectByName(n.anchor) : this.w.scene
        if (!parent) continue
        const close = !!n.point && n.point === s.panel?.point && n.point !== 'summitMeal'
        const actor = this.place(
          'cast:' + n.id,
          n.variant,
          n,
          n.yaw ??
            (camera && ['postroad', 'outpost', 'seabed'].includes(s.map)
              ? 0
              : facing(n, camera?.position ?? this.lead.position)),
          n.scale,
          { id: n.id, quality: close ? 'near' : 'field' },
          parent
        )
        actor.npcMove = n.move
        if (n.yaw === undefined && !n.anchor) this.watching.push(actor)
        if (s.panel?.point === 'capitalLeaf' && n.variant === 'capitalMedic') actor.visible = false
      }
    }
    for (const [key, pawn] of this.pawns)
      if (!this.used.has(key)) {
        this.pawns.delete(key)
        pawn.dispose()
      }
    if (mode !== 'battle') directStory(s, this.pawns, before, action)
    if (!s.panel && s.map === 'summit' && !s.flags.summitVillage && s.flags.summitLamp)
      this.pawns.get('baby')?.act('Guide', this.lead, !before)
  }

  private dragon(
    id: 'baby' | 'mother' | 'bell',
    at: Place,
    yaw: number,
    scale: number,
    token = false,
    freed = true,
    near: boolean | 'both' = true
  ) {
    const pawn = this.place(id, 'dragon', at, yaw, scale, {
      quality: near ? 'near' : 'field',
      wide: near === 'both' || undefined,
      keepsake: token ? 'full' : undefined
    })
    pawn.freed = freed
    pawn.bindings(freed ? 0 : 11, freed ? 0 : 11)
    return pawn
  }

  private rescue(s: GameState) {
    const p = s.panel!
    const free = p.kind === 'ending'
    const hero = s.party[0]
    this.place(hero.id, hero.id, { x: -0.704, z: 0.074 }, 1.26, 1, {
      ...costume(s, hero),
      quality: 'near',
      emptyHand: true
    })
    this.dragon('baby', { x: 1.029, z: -0.097 }, -1.135, 0.668, free && p.step >= 9, free)
    if (free) this.dragon('bell', { x: -0.13, z: -1.15 }, 0, 0.74)
    if (free && p.step >= 6) this.dragon('mother', { x: 0.16, z: -2.214 }, 0, 1.17).visible = p.step !== 8
  }

  private explore(s: GameState, trail: PartyTrail, before?: GameState) {
    const p = s.panel,
      id = p?.point
    const focus = this.w.cameraShot?.(s, trail.behind(0))
    const meal = id === 'summitMeal',
      mirror = id === 'mirror'
    const print = id === 'summitPalm'
    const locket = id === 'seal' && p?.kind === 'dialog' && p.step >= 7
    const releasing = id === 'summitAside' && before?.panel?.point === 'summitPalm'
    this.release = releasing ? 1.3 : 0
    const seats = [
      [3.602, 5.577, 1.211],
      [5.192, 5.893, 0.884],
      [2.559, 3.771, 0.91],
      [6.214, 4.546, 0.481]
    ]
    const at = this.w.points.find((pt) => pt.id === id)
    const line = trail.formation(s.party.length, this.w.canWalk)
    s.party.forEach((a, i) => {
      const location = line[i] ?? trail.behind(i)
      const look = costume(s, a)
      let yaw = this.pawns.get(a.id)?.rotation.y ?? Math.PI
      let spot = location,
        scale = 0.91,
        show = (!p && !!line[i]) || (!focus && !mirror && i === 0)
      if (meal || ((print || releasing) && !i)) {
        const [x, z, angle] = meal ? seats[i] : [-3.85, 0.39, 1.26]
        spot = { x, z }
        yaw = angle
        show = true
        scale = 1
        look.emptyHand = true
        look.quality = meal || i ? 'field' : 'near'
      } else if (locket && !i) {
        spot = { x: 3.268, z: 4.27 }
        yaw = 0.13
        scale = 1
        show = true
        look.emptyHand = true
        look.quality = 'near'
      } else if (mirror && p?.step === i) {
        spot = { x: 2.48, z: -0.86 }
        const item = p.preview && ITEMS[p.preview]
        if (item && (item.slot === 'armor' || item.slot === 'weapon')) look[item.slot] = item.id
        yaw = p.preview === 'cape' ? 2.56 : -0.41
        scale = 1
        show = true
        look.quality = 'near'
      } else if (p && !i && at && !focus) {
        yaw = facing(location, at)
        look.emptyHand = p.kind === 'dialog'
      }
      const pawn = this.place(a.id, a.id, spot, yaw, scale, look)
      pawn.visible = show
    })
    if (s.room) return
    if (s.map === 'village' && s.flags.dawn) {
      this.dragon('baby', { x: 3.644, z: 4.116 }, 0.781, 0.698, true, true, !!p)
      this.dragon('mother', { x: 10.5, z: -1 }, -0.9, 1.2, false, true, false)
    }
    if (s.map === 'summit') {
      if (meal || (s.flags.summitVillage && s.flags.summitDoor)) {
        this.dragon('baby', { x: 8.29, z: 5.32 }, -1.37, 0.68, true, true, meal ? 'both' : false)
        this.dragon('mother', { x: 8.289, z: 3.493 }, -0.683, 0.92, false, true, false)
      } else if (id === 'summitDoor' && s.flags.ridgePaw && s.puzzle.summitDoor === 1) {
        this.dragon('baby', { x: 6.803, y: 0.756, z: 2.18 }, -1.29, 0.71, true)
      } else if (s.flags.summitVillage && (!s.flags.summitPalm || releasing)) {
        this.dragon('baby', { x: -2.11, z: 0.22 }, -1.135, 0.668, true, true, print || releasing)
        if (!s.puzzle.summitPalm) this.dragon('mother', { x: -3.32, z: -2.6 }, 0.2, 1.02, false, true, false)
      } else if (!s.flags.summitVillage && s.journey?.finale === 'chorus') {
        const route = id || objective(s).ids[0]
        const guide = at ?? this.w.points.find((point) => point.id === route)
        if (guide && (route?.startsWith('summitGuide') || route === 'summitDescent')) {
          this.dragon('baby', { x: guide.x - 0.96, z: guide.z + 0.44 }, 0.45, 0.49, true)
        } else if (s.flags.chorusDrum && !s.flags.summitLamp)
          this.dragon('baby', { x: 5, z: -4 }, -0.51, 0.89, true)
      }
    }
    this.encounters(s, before)
  }

  private encounters(s: GameState, before?: GameState) {
    const panel = s.panel
    const beast = (kind: string, id: string, x: number, z: number, scale = 0.8, y = 0, yaw = 0.3) => {
      const pawn = this.place('poi:' + id, kind, { x, y, z }, yaw, scale, { id })
      return pawn
    }
    for (const point of this.w.points) {
      const { id, x, z } = point
      if (!visible(s, id)) continue
      if (id === 'net' || id === 'mage' || id === 'healer') {
        const role = recruit(s, id)
        const near =
          panel?.point === id ||
          (id === 'mage' && panel?.point === 'metMage') ||
          (id === 'healer' && panel?.point === 'metHealer')
        const pawn = this.place('poi:' + id, role, point, 0.41, 0.91, {
          id: role,
          emptyHand: id === 'net' || (id === 'mage' && !s.flags.wheel),
          quality: near ? 'near' : 'field'
        })
        if (id === 'net') {
          const released = panel?.point === 'net' && panel.kind === 'dialog' && panel.step >= 4
          this.netTime = released ? (before?.panel?.step === 3 ? 0.76 : 0) : -1
          if (released) this.w.setPointState('net', 'done')
          this.netPose(0)
        }
        this.watching.push(pawn)
      } else if (id === 'ridgeBirds') {
        beast('snowbird', 'ridgeBirds0', x - 0.62, z, 0.65)
        beast('snowbird', 'ridgeBirds1', x + 0.62, z, 0.65, 0, -0.42)
      } else if (id === 'ridgeRivets') {
        beast('riveter', 'ridgeRivets0', 5.36, 1, 0.69, 0.327)
        beast('riveter', 'ridgeRivets1', 6.67, 1, 0.69, 0.327, -0.2)
      } else if (id === 'harborCrab' && !s.flags.harborCrab) beast('sailCrab', 'harborCrab0', x, z)
      else if (id === 'saltBeast') beast('packBeast', 'old', x, z, 0.88)
      else if (id === 'dragon') beast('dragon', 'dragon0', x, z, 0.88, 0, -0.45)
      else if (POINTS[id].kind === 'enemy' && POINTS[id].monster && !s.flags[id]) {
        const kind = POINTS[id].monster!
        const key = (id === 'summitDrum' ? 'chorusDrum' : id) + '0'
        const pawn = beast(kind, key, x, z)
        if (['wolf', 'boar', 'rat', 'lynx', 'packBeast'].includes(kind)) this.watching.push(pawn)
        if (id === 'rat' || id === 'watcher' || id === 'ghost')
          beast(kind, id + '1', x + 1.12, z - 0.58, 0.73, 0, -0.31)
      }
    }
    if (s.map === 'ridge' && s.flags.ridgeLadder) beast('snowbird', 'chick', -11, 2.9, 0.68, 1.76)
    if (s.map === 'harbor' && s.flags.harborCrab) beast('sailCrab', 'fry', 3.5, 3.5, 0.63)
    if (s.map === 'forest' && s.flags.friend_wolf) {
      beast('wolf', 'pup0', 4, 2.32, 0.59)
      beast('wolf', 'pup1', 4.79, 2.42, 0.57, 0, -0.51)
    }
  }

  private netPose(dt: number) {
    const pawn = this.pawns.get('poi:net')!
    this.netTime = this.netTime < 0 ? -1 : Math.max(0, this.netTime - dt)
    const t = this.netTime < 0 ? 0 : 1 - this.netTime / 0.76
    const flip = t * t * (3 - 2 * t)
    pawn.suspended = t !== 1
    pawn.rotation.z = (1 - flip) * Math.PI
    pawn.position.y = (1 - flip) * 2.19 + Math.sin(Math.PI * t) * 0.52
    pawn.position.x = -6.67 + flip * 0.57
  }

  tick(dt: number, moving: boolean) {
    if (this.netTime > 0) this.netPose(dt)
    if (this.release > 0) {
      this.release = Math.max(0, this.release - dt)
      if (!this.release) this.lead.visible = this.pawns.get('baby')!.visible = false
    }
    this.lead.audible = moving
    if (moving) {
      this.lead.surface = this.w.surface?.(this.lead.position) ?? 'stone'
      this.lead.surfaceAt = this.w.surface
      for (const p of this.watching)
        if (distance(p.position, this.lead.position) < 4)
          p.rotation.y = facing(p.position, this.lead.position)
    }
  }
  get releaseShot() {
    return this.release > 0 ? shot([-2.56, 1.64, 4.43], [-2.98, 1.03, 0], 39) : undefined
  }

  private battle(s: GameState) {
    const b = s.battle!
    const front = frontCount(s.party.length)
    battleOrder(s).forEach((a, i) => {
      const close = i < front
      const rowCount = close ? front : s.party.length - front
      // 前后排在屏幕上各错开半个身位，远处队员的脸和握具从近处肩侧露出。
      const far = rowCount > 1 && i % front === 1
      const x = close ? (far ? -2.91 : -1.39) : far ? -5.74 : -3.88
      const z = rowCount === 1 ? (close ? -0.25 : 0.6) : far ? -0.57 : 0.64
      const yaw = 1.23 + Math.atan2(z, -x + 2)
      const actor = this.place(a.id, a.id, { x, z }, yaw, 1, costume(s, a))
      actor.down = !a.hp
    })
    b.enemies.forEach((e, i) => {
      const z = (i - (b.enemies.length - 1) / 2) * 2.26
      const x = b.enemies.length === 1 ? 2.54 : i % 2 === 0 ? 2.35 : 3.54
      const a = this.place(
        e.id,
        e.kind,
        { x, z },
        e.kind === 'dragon' ? -0.81 : -1.04 - Math.atan2(z, x + 2),
        1
      )
      a.ally = e.kind === 'bridgeGuard' && !!b.field?.ally
      a.broken =
        (e.kind === 'armor' && e.armor === 0) ||
        (!e.hp && (e.kind === 'bridgeGuard' || e.kind === 'driveBelt'))
      a.visible = e.hp > 0 || a.ally || a.broken
      a.down = !a.visible
      a.charging = e.charge
      if (e.kind === 'dragon') a.bindings(b.rope, b.lock)
    })
  }
}

export function rescueShot(p: NonNullable<GameState['panel']>) {
  const step = p.step
  if (p.point === 'dragonIntro' && step === 7) return shot([0.47, 1.03, 3.15], [0.12, 0.832, 0.21], 30)
  if (p.kind === 'ending') {
    if (step === 3) return shot([1.62, 2.13, 3.83], [0, 0.68, 0], 31)
    if (step === 6 || step === 7) return shot([0.177, 1.99, 6.711], [0, 1.79, -0.58], 35)
    if (step >= 9) return shot([3.27, 2.52, 6.53], [0, 1.32, -0.63], 34)
  }
  return shot([0.067, 1.066, 3.905], [0.056, 0.823, 0.024], 26)
}
