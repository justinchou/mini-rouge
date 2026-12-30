import * as T from 'three'
import type { BattleEvent, GameState } from '../shared/game'
import { battleSound, clearBattleSounds } from './music'
import type { Pawn } from './actor'
import { impactLevel } from './motion/events'
import { isCreature } from './world/creatures'
import { BattleFx, contact } from './battle-fx'
import './battle-captions.css'

const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
const ease = T.MathUtils.smoothstep
const remains = (p: Pawn) => p.variant === 'bridgeGuard' || p.variant === 'driveBelt'
const clips: Record<string, string> = {
  attack: 'Attack',
  guard: 'Guard',
  cover: 'Cover',
  slash: 'Slash',
  arrow: 'Arrow',
  lightning: 'Lightning',
  glow: 'Glow',
  prayer: 'Prayer',
  tea: 'Item',
  herb: 'Item',
  shoot: 'Shoot',
  spark: 'Spark',
  untie: 'Untie',
  hit: 'Attack',
  charge: 'Charge'
}

type Anchor = { at: T.Vector3; yaw: number }
type Impact = {
  ev: BattleEvent
  target: Pawn
  time: number
  home: T.Vector3
  struck?: boolean
  label?: HTMLElement
}
type Move = {
  actor: Pawn
  mate?: Pawn
  aim: T.Vector3
  start: Anchor
  end: T.Vector3
  fx: BattleFx
  hits: Impact[]
  time: number
  duration: number
  released: boolean
}

// 协议里群攻对每位队员产生独立的受击记录，镜头与攻击动作只推进一次。
export function groupMoves(events: BattleEvent[]) {
  const groups: BattleEvent[][] = []
  for (const e of events) {
    const last = groups.at(-1)
    if (e.group && last?.[0].group === e.group && last[0].actor === e.actor) last.push(e)
    else groups.push([e])
  }
  return groups
}

function moveDuration(group: BattleEvent[]) {
  const e = group[0]
  if (e.partner) return 1.26
  if (e.revived) return 1.28
  if (e.kind === 'rescue') return e.remaining === 0 ? 1.41 : 1.16
  if (e.kind === 'hazard') return e.skill === 'bellSurge' ? 1.74 : 1.42
  if (group.some((ev) => ev.fell)) return 1.34
  if (e.skill === 'charge') return 1.23
  return ['attack', 'hit', 'guard'].includes(e.skill) ? 0.73 : 0.97
}

function approach(a: Pawn, e: BattleEvent, at: T.Vector3) {
  const reach =
    e.skill === 'lever'
      ? 0.89
      : e.skill === 'untie'
        ? 0.67
        : e.group
          ? (
              {
                rat: 1.21,
                wolf: 1.45,
                guard: 1.41,
                sentinel: 1.51,
                boar: 1.54,
                armor: 1.53,
                lynx: 1.26,
                snowbird: 0.97,
                sailCrab: 1.33,
                packBeast: 1.42,
                saltClaw: 1.31,
                sluiceBeast: 1.46
              } as Record<string, number>
            )[a.variant]
          : a.variant === 'hero' && (e.skill === 'attack' || e.skill === 'slash')
            ? 1.17
            : 0
  if (!reach) return a.position.clone()
  const d = at.clone().sub(a.position).setY(0)
  const distance = d.length()
  return a.position.clone().addScaledVector(d.normalize(), Math.max(0, distance - reach))
}

function label(ev: BattleEvent) {
  const el = document.createElement('span')
  el.className = 'combat-value ' + ev.kind
  const armor = (ev.armorBefore ?? 0) - (ev.armorAfter ?? 0)
  if (ev.kind === 'rescue') el.textContent = ev.remaining === 0 ? '已解开' : '剩余 ' + ev.remaining
  else if (ev.targetMp !== undefined) el.textContent = '魔力 +' + ev.targetMp
  else if (ev.kind === 'guard') el.textContent = ev.mp > 0 ? '魔力 +' + ev.mp : ''
  else if (ev.kind === 'heal' || ev.kind === 'item')
    el.textContent = (ev.revived ? '苏醒 ' : '') + '+' + ev.hp
  else {
    const state =
      armor > 0
        ? ev.armorAfter === 0
          ? '破甲'
          : '护甲 −' + armor
        : ev.covered
          ? '掩护'
          : ev.guarded
            ? '格挡'
            : ''
    el.textContent = (state ? state + '  ' : '') + '−' + Math.abs(ev.hp)
    if (ev.guarded || armor > 0) el.classList.add('shield')
  }
  document.getElementById('game')!.append(el)
  return el
}

export class BattlePlayback {
  readonly done: Promise<void>
  private resolve!: () => void
  private queue: BattleEvent[][]
  private current?: Move
  private origins = new Map<Pawn, Anchor>()
  private guards = new Map<Pawn, string>()
  private rope: number
  private lock: number
  private caption = document.getElementById('motion')!
  private ready = false
  private stopped = false
  private returning = 0

  constructor(
    private scene: T.Scene,
    private pawns: Map<string, Pawn>,
    private state: GameState,
    events: BattleEvent[],
    private speed: number
  ) {
    this.done = new Promise((resolve) => {
      this.resolve = resolve
    })
    this.queue = groupMoves(events)
    this.rope = state.battle?.rope ?? 0
    this.lock = state.battle?.lock ?? 0
    for (const p of this.pawns.values()) this.origins.set(p, { at: p.position.clone(), yaw: p.rotation.y })
    Promise.all([...this.pawns.values()].map((p) => p.ready)).then(
      () => {
        this.ready = true
      },
      () => this.finish(true)
    )
  }

  private start(group: BattleEvent[]) {
    const e = group[0],
      actor = this.pawns.get(e.kind === 'hazard' ? this.state.battle!.enemies[0].id : e.actor)
    if (!actor) return
    const hits: Impact[] = []
    for (const ev of group) {
      const target = this.pawns.get(ev.kind === 'rescue' ? this.state.battle!.enemies[0].id : ev.target)
      if (!target) return
      const interval = group.length <= 2 ? 0.142 : 0.071
      const time = ev.kind === 'hazard' ? 0.66 : 0.56 + interval * hits.length
      hits.push({ ev, target, time, home: target.position.clone() })
    }
    const target = hits[0].target
    const start = { at: actor.position.clone(), yaw: actor.rotation.y }
    if (e.kind === 'rescue') target.pose('Relief', 0)
    const aim = contact(e, target)
    const mate = e.partner ? this.pawns.get(e.partner) : undefined
    const end = approach(actor, e, aim)
    if (e.skill === 'untie') {
      const away = aim.clone().sub(target.anchor('BellRing')).setY(0).normalize()
      end.copy(aim).setY(0).addScaledVector(away, 0.73)
    }
    if (e.skill === 'cover') {
      const friends = this.state.party.map((m) => this.pawns.get(m.id)!).filter((p) => p !== actor && !p.down)
      if (friends.length) {
        const front = friends.reduce((p, q) => (p.position.x > q.position.x ? p : q))
        end.set(Math.max(-1.32, front.position.x + 0.93), 0, front.position.z - 0.23)
      }
    }
    const duration = moveDuration(group)
    this.caption.className = 'active ' + e.kind
    // 只在接触时显示数值，起手先给出技能名。
    this.caption.textContent =
      e.kind === 'item'
        ? e.skill === 'tea'
          ? '星露茶'
          : '回春草'
        : e.kind === 'heal'
          ? '祈愿'
          : e.text.split('　')[0]
    const fx = new BattleFx(this.scene)
    fx.begin(e, actor, target, hits[0].time, mate)
    for (const hit of hits.slice(1)) {
      fx.shockwave(target, hit.target, hit.ev, hits[0].time, hit.time)
    }
    this.current = { actor, mate, aim, start, end, fx, hits, time: 0, duration, released: false }
    actor.charging = false
    battleSound(e, 'windup', this.state)
  }

  private impact(hit: Impact, move: Move, t: number) {
    const { ev, target } = hit
    if (!hit.struck) {
      hit.struck = true
      if (ev.kind !== 'miss' && !ev.object && (ev.kind !== 'guard' || ev.mp > 0)) hit.label = label(ev)
      this.caption.textContent = ev.text
      move.fx.impact(ev, move.actor, target, hit.time)
      if (hit === move.hits[0]) this.scene.userData.contact?.(ev.skill)
      battleSound(ev, 'impact', this.state)
      if (ev.revived) target.down = false
      if (ev.fell) {
        this.guards.delete(target)
        if (remains(target)) target.broken = true
        else target.down = true
      }
      if (ev.skill === 'answer') move.actor.ally = true
      if (target.variant === 'armor' && ev.armorBefore && ev.armorAfter === 0) target.broken = true
    }
    const phase = T.MathUtils.clamp(
      (t - hit.time) / Math.min(ev.fell || ev.revived ? 0.435 : 0.37, 1 - hit.time),
      0,
      1
    )
    if (target === move.actor) return
    if (ev.kind === 'rescue') {
      const slide = ease(phase, 0, 0.48)
      if (ev.remaining !== undefined) {
        const remaining = ev.remaining - ev.hp * (1 - slide)
        if (ev.target === 'rope') this.rope = remaining
        else this.lock = remaining
        target.bindings(this.rope, this.lock)
      }
      target.pose('Relief', phase * (ev.remaining === 0 ? 1 : 0.32))
    } else if (ev.revived) target.pose('Rise', phase)
    else if (ev.hp < 0) {
      const grade = impactLevel(ev, this.state)
      const heavy = grade === 'heavy' || grade === 'fall'
      const fixed =
        isCreature(target.variant) &&
        !['rat', 'lynx', 'boar', 'snowbird', 'wolf', 'packBeast'].includes(target.variant)
      const reaction =
        grade === 'block'
          ? 'Blocked'
          : grade === 'light'
            ? 'Hurt'
            : grade === 'fall' && !remains(target)
              ? 'Fall'
              : 'Heavy'
      target.pose(reaction, phase)
      const push = fixed ? 0 : grade === 'block' ? 0.072 : heavy ? 0.31 : 0.134
      const bounce = Math.sin(Math.PI * Math.sqrt(phase))
      const direction = hit.home.clone().sub(move.start.at).setY(0).normalize()
      target.position.copy(hit.home).addScaledVector(direction, push * bounce)
    }
  }

  private advance(move: Move, t: number) {
    const { hits, actor, start, end, mate, aim } = move
    const { ev: e, target } = hits[0]
    const braced = e.skill === 'guard' || e.skill === 'cover'
    const lunge = ease(t, 0.106, 0.545)
    const retreat = ease(t, hits.at(-1)!.time + 0.035, 1)
    const factor = lunge * (1 - retreat)
    const turn = ease(t, 0.018, 0.244) * (1 - retreat)
    const faceFrom = e.skill === 'untie' ? end : start.at
    const yaw = Math.atan2(aim.x - faceFrom.x, aim.z - faceFrom.z) - start.yaw
    if (!braced && actor !== target && e.kind !== 'hazard')
      actor.rotation.y = start.yaw + Math.atan2(Math.sin(yaw), Math.cos(yaw)) * turn
    actor.position.copy(start.at).lerp(end, braced ? lunge : factor)
    if (start.at.distanceToSquared(end) > 0.2) {
      const leap = Math.sin(Math.PI * lunge)
      actor.position.y =
        leap * ({ wolf: 0.73, rat: 0.49, lynx: 0.88, snowbird: 0.71 }[actor.variant] ?? 0.094)
      if (actor.variant === 'wolf') actor.position.z += leap * 0.85
    }
    const skill = isCreature(actor.variant) ? e.skill : (clips[e.skill] ?? e.skill)
    if (e.skill === 'lever' && target.variant === 'riveter') {
      target.pose('Guard', ease(t, 0.48, 0.92))
      aim.copy(contact(e, target))
    }
    if (e.skill === 'untie') {
      const lift = Math.sin(Math.PI * ease(t, 0.19, 0.92))
      actor.position.y = Math.max(0, aim.y - 1.23) * lift
    }
    actor.pose(
      e.kind === 'miss' && e.guarded && t >= 0.56 ? 'Blocked' : skill,
      braced ? Math.min(0.63, t) : e.kind === 'miss' && e.guarded && t >= 0.56 ? (t - 0.56) / 0.44 : t,
      e.object,
      aim
    )
    if (actor.variant === 'hero' && (e.skill === 'slash' || e.skill === 'attack') && t > 0.33 && t < 0.78) {
      const wrist = actor.anchor('GripR'),
        blade = wrist.distanceTo(actor.anchor('WeaponTip'))
      const offset = aim.clone().sub(wrist)
      const reach = Math.sqrt(Math.max(0.01, blade * blade - offset.y * offset.y))
      const stride = T.MathUtils.clamp(offset.setY(0).length() - reach, -0.41, 0.41)
      actor.position.addScaledVector(
        offset.normalize(),
        stride * ease(t, 0.33, 0.55) * (1 - ease(t, 0.58, 0.78))
      )
      actor.pose(skill, t, e.object, aim)
    }
    if (e.skill === 'untie' || e.skill === 'lever') {
      const wrist = actor.anchor('GripR', 0, 0.017, 0.061)
      const toward = aim.clone().sub(wrist)
      if (e.skill === 'lever') toward.y = 0
      actor.position.addScaledVector(toward, ease(t, 0.42, 0.553) * (1 - ease(t, 0.58, 0.734)))
    }
    if (mate) {
      mate.pose(e.skill === 'steady' ? 'anchor' : 'prism', t, e.object)
      const from = this.origins.get(mate)!
      const offset = e.skill === 'steady' ? 0.46 : 0.29
      mate.position
        .copy(from.at)
        .addScaledVector(v(offset, 0, from.at.z <= start.at.z ? -0.22 : 0.22), factor)
    }
    if (!move.released && t >= 0.36) {
      move.released = true
      battleSound(e, 'release', this.state)
    }
    for (const h of hits) if (t >= h.time) this.impact(h, move, t)
    move.fx.frame(t)
  }

  private clearMove() {
    const m = this.current
    if (!m) return
    for (const { ev, home, target, label, struck } of m.hits) {
      label?.remove()
      if (m.actor === target) continue
      target.position.copy(home)
      const guard = this.guards.get(target)
      if (guard) target.pose(guard, 0.63)
      else target.releasePose()
      if (struck && ev.fell && !ev.group && !remains(target)) target.visible = false
    }
    const e = m.hits[0].ev
    if (e.skill === 'guard' || e.skill === 'cover') this.guards.set(m.actor, clips[e.skill])
    else {
      m.actor.releasePose()
      m.actor.position.copy(m.start.at)
      m.actor.rotation.y = m.start.yaw
    }
    if (m.mate) {
      m.mate.releasePose()
      m.mate.position.copy(this.origins.get(m.mate)!.at)
    }
    m.fx.dispose()
    this.current = undefined
  }

  update(dt: number) {
    if (!this.ready || this.stopped || dt <= 0) return
    let left = dt * this.speed
    while (left > 0) {
      while (!this.current && this.queue.length) this.start(this.queue.shift()!)
      const m = this.current
      if (!m) {
        this.returning += left
        for (const [p, o] of this.origins) p.position.lerp(o.at, ease(this.returning, 0, 0.18))
        if (this.returning >= 0.18) this.finish(false)
        break
      }
      const available = (1 - m.time) * m.duration
      const next = left >= available ? 1 : m.time + left / m.duration
      // 即使跨过多个声点也以正确的骨架帧提取离手和接触坐标。
      for (const key of [0.36, ...m.hits.map((h) => h.time)]) {
        if (m.time < key && key < next) this.advance(m, key)
      }
      left -= available
      m.time = next
      this.advance(m, next)
      if (next === 1) this.clearMove()
    }
  }
  // 取景在同一招内移动。原镜头在普通动作与回合结束时保留。
  camera(pos: T.Vector3, aim: T.Vector3, width: number) {
    const m = this.current
    if (!m) return
    const { ev: e, target } = m.hits[0],
      t = m.time
    if (['guard', 'attack', 'hit', 'herb', 'tea'].includes(e.skill) && !e.revived) return
    const at = contact(e, target)
    const point = m.start.at.clone().add(v(0, 1.17, 0))
    const speedFactor = this.speed > 1 ? 0.49 : 1
    let offset = v(-1.8, 1.75, 5.8)
    let focus = point.lerp(at, 0.12 + 0.76 * ease(t, 0.19, 0.63))
    if (e.kind === 'hazard') {
      // 先看槌头撞钟，再拉开到声波所经过的队员和盾牌。
      const rim = m.actor.anchor('BellRim')
      const wide = ease(t, 0.32, 0.62)
      focus = rim.clone().lerp(at, 0.64 * wide)
      focus.y -= 0.21
      offset = v(-1.25, 0.79, 3.8 + wide * rim.distanceTo(at) * 0.78)
    } else if (m.mate) {
      focus = m.actor.position
        .clone()
        .lerp(m.mate.position, 0.5)
        .add(v(0.48, 1.05, 0))
      offset = v(1.72, 1.16, 4.74 + Math.max(0, m.actor.position.distanceTo(m.mate.position) - 2))
    } else if (e.skill === 'lever') {
      focus = m.actor.position.clone().lerp(at, 0.42)
      focus.y = 1.07
      offset = v(-1.57, 2.84, 3.05)
    } else if (e.kind === 'miss' || e.object) {
      focus = m.actor.position.clone().add(v(0.41, 1.08, 0))
      offset = v(1.94, 1.13, 4.96)
    } else if (e.kind === 'rescue') {
      focus = at
      const radial = at.clone().sub(target.anchor('BellRing')).setY(0).normalize()
      offset = radial
        .applyAxisAngle(v(0, 1, 0), 1.08)
        .multiplyScalar(3.86)
        .setY(0.86)
    } else if (e.skill === 'charge' || e.skill === 'cover') {
      // 保留队员与盾牌的前后关系，群攻不会随受击记录再次切镜头。
      focus = v(-1.71, 0.85, 0)
      offset = v(1.75, 2.41, 6.53)
    } else if (e.skill === 'slash') {
      focus = at.clone().add(v(-0.78, 0, 0))
      offset = v(-1.35, 1.12, 4.84)
    } else if (e.revived) {
      focus.y += 0.26
      offset = v(1.6, 1.31, 4.97)
    }
    offset.multiplyScalar(Math.max(1, 1.34 / width))
    const blend = speedFactor * ease(t, 0.02, 0.38) * (1 - ease(t, 0.76, 0.98))
    aim.lerp(focus, blend)
    pos.lerp(focus.add(offset), blend)
  }

  project(camera: T.Camera) {
    const m = this.current
    if (!m) return
    for (const [i, { label, target, time, ev }] of m.hits.entries()) {
      if (!label) continue
      const delta = m.time - time
      const center =
        ev.kind === 'rescue' ? contact(ev, target) : target.position.clone().add(v(0, 1.63, 0.23))
      const same = m.hits.filter((h) => h.target === target)
      const lane = same.length > 1 ? i : 0
      center.project(camera)
      const x = T.MathUtils.clamp(
        (1 + center.x) * 0.5 * innerWidth + ((lane % 2) * 2 - 1) * (same.length > 1 ? 52 : 0),
        65,
        innerWidth - 65
      )
      const y =
        Math.max(0.28 * innerHeight, (1 - center.y) * 0.5 * innerHeight - Math.sqrt(delta) * 59) +
        Math.floor(lane / 2) * 28
      label.style.transform =
        'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px) translate(-50%,-50%)'
      label.style.opacity = String(1 - ease(m.time, 0.94, 1))
    }
  }
  finish(interrupted: boolean) {
    if (this.stopped) return
    this.stopped = true
    this.clearMove()
    for (const [pawn, anchor] of this.origins) {
      pawn.position.copy(anchor.at)
      pawn.rotation.set(0, anchor.yaw, 0)
      pawn.releasePose()
    }
    if (interrupted) clearBattleSounds()
    this.caption.className = ''
    this.caption.textContent = ''
    this.resolve()
  }
}
