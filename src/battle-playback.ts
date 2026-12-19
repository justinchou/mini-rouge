import * as T from 'three'
import type { BattleEvent, GameState } from '../shared/game'
import { battleSound, clearBattleSounds } from './music'
import type { Pawn } from './actor'
import { BattleFx, contact } from './battle-fx'
import './battle-captions.css'

const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
const ease = T.MathUtils.smoothstep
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
type Impact = { ev: BattleEvent; target: Pawn; time: number; home: T.Vector3; label?: HTMLElement }
type Move = {
  actor: Pawn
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

function approach(a: Pawn, e: BattleEvent, at: T.Vector3) {
  const reach =
    e.skill === 'untie'
      ? 0.67
      : e.group
        ? (
            {
              rat: 1.21,
              wolf: 1.45,
              guard: 1.41,
              sentinel: 1.51,
              boar: 1.54,
              dragon: 1.75,
              armor: 1.53
            } as Record<string, number>
          )[a.variant]
        : a.variant === 'hero' && (e.skill === 'attack' || e.skill === 'slash')
          ? 1.28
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
      actor = this.pawns.get(e.actor)
    if (!actor) return
    const hits: Impact[] = []
    for (const ev of group) {
      const target = this.pawns.get(ev.kind === 'rescue' ? this.state.battle!.enemies[0].id : ev.target)
      if (!target) return
      const interval = group.length <= 2 ? 0.142 : 0.071
      hits.push({ ev, target, time: 0.56 + interval * hits.length, home: target.position.clone() })
    }
    const target = hits[0].target
    const start = { at: actor.position.clone(), yaw: actor.rotation.y }
    const end = approach(actor, e, contact(e, target))
    if (e.skill === 'cover') {
      const friends = this.state.party.map((m) => this.pawns.get(m.id)!).filter((p) => p !== actor && !p.down)
      if (friends.length) {
        const front = friends.reduce((p, q) => (p.position.x > q.position.x ? p : q))
        end.set(Math.max(-1.32, front.position.x + 0.93), 0, front.position.z - 0.23)
      }
    }
    const duration =
      e.skill === 'charge'
        ? 1.23
        : e.revived
          ? 1.28
          : ['attack', 'hit', 'guard'].includes(e.skill)
            ? 0.67
            : e.kind === 'rescue' && e.remaining === 0
              ? 1.41
              : 0.97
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
    fx.begin(e, actor, target, hits[0].time)
    for (const hit of hits.slice(1)) {
      fx.shockwave(target, hit.target, hit.ev, hits[0].time, hit.time)
    }
    this.current = { actor, start, end, fx, hits, time: 0, duration, released: false }
    actor.charging = false
    battleSound(e, 'windup', this.state)
  }

  private impact(hit: Impact, move: Move, t: number) {
    const { ev, target } = hit
    if (!hit.label) {
      hit.label = label(ev)
      this.caption.textContent = ev.text
      move.fx.impact(ev, move.actor, target, hit.time)
      battleSound(ev, 'impact', this.state)
      if (ev.revived) target.down = false
      if (ev.fell) target.down = true
      if (ev.remaining === 0) {
        if (ev.target === 'rope') target.rope = false
        if (ev.target === 'lock') target.lock = false
        target.gear()
      }
    }
    const phase = T.MathUtils.clamp((t - hit.time) / Math.min(0.34, 1 - hit.time), 0, 1)
    if (phase >= 1 || target === move.actor) return
    if (ev.kind === 'rescue') {
      if (ev.remaining === 0) target.pose('Relief', phase)
    } else if (ev.revived) target.pose('Rise', phase)
    else if (ev.hp < 0) {
      if (!ev.guarded) target.pose('Recoil', phase)
      const push = ev.guarded ? 0.072 : target.variant === 'ranger' ? 0.37 : 0.215
      const bounce = Math.sin(Math.PI * Math.sqrt(phase))
      target.position.x = hit.home.x + (ev.group ? -1 : 1) * push * bounce
      if (ev.guarded) target.rotation.z = 0.14 * bounce
    }
  }

  private advance(move: Move, t: number) {
    const { hits, actor, start, end } = move
    const { ev: e, target } = hits[0]
    const lunge = ease(t, 0.17, 0.55),
      retreat = ease(t, hits.at(-1)!.time + 0.016, 1)
    const factor = lunge * (1 - retreat)
    const braced = e.kind === 'guard',
      turn = ease(t, 0.03, 0.26) * (1 - retreat)
    const destination = target.position
    const yaw = Math.atan2(destination.x - start.at.x, destination.z - start.at.z) - start.yaw
    if (!braced && actor !== target)
      actor.rotation.y = start.yaw + Math.atan2(Math.sin(yaw), Math.cos(yaw)) * turn
    actor.position.copy(start.at).lerp(end, braced ? lunge : factor)
    if (start.at.distanceToSquared(end) > 0.2) {
      const leap = Math.sin(Math.PI * lunge)
      actor.position.y = leap * (actor.variant === 'wolf' ? 0.73 : actor.variant === 'rat' ? 0.49 : 0.108)
      if (actor.variant === 'wolf') actor.position.z += leap * 0.85
      if (e.skill === 'untie') actor.position.y += 0.54 * factor
    }
    actor.pose(clips[e.skill], braced ? Math.min(0.63, t) : t)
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
    for (const { ev, home, target, label } of m.hits) {
      label?.remove()
      if (m.actor === target) continue
      target.position.copy(home)
      target.rotation.z = 0
      if (!ev.guarded && (ev.hp < 0 || ev.revived)) target.releasePose()
      if (ev.fell && !ev.group) target.visible = false
    }
    if (m.hits[0].ev.kind !== 'guard') {
      m.actor.releasePose()
      m.actor.position.copy(m.start.at)
      m.actor.rotation.y = m.start.yaw
    }
    m.fx.dispose()
    this.current = undefined
  }

  update(dt: number) {
    if (!this.ready || this.stopped) return
    if (!this.current && this.queue.length) this.start(this.queue.shift()!)
    const m = this.current
    if (!m) {
      this.returning += dt * this.speed
      for (const [p, o] of this.origins) {
        p.position.lerp(o.at, ease(this.returning, 0, 0.18))
      }
      if (this.returning >= 0.18) this.finish(false)
      return
    }
    m.time = Math.min(1, m.time + (dt * this.speed) / m.duration)
    this.advance(m, m.time)
    if (m.time >= 1) this.clearMove()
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
    if (e.kind === 'rescue') {
      focus = at
      offset = e.target === 'rope' ? v(-1.62, 0.94, 3.82) : v(-3.48, 0.64, 1.89)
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
