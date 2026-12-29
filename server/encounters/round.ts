import { OBJECTIVES, threatAt, type ExtraFightId } from '../../shared/balance'
import { battleOrder, frontCount } from '../../shared/formation'
import type { Field } from '../../shared/combat'
import type { Actor, Battle, BattleEvent, Enemy, GameState, Move } from '../../shared/game'

export function field(id: ExtraFightId): Field {
  const { goal, fail } = OBJECTIVES[id]
  return { id, progress: 0, goal, misses: 0, limit: fail, threat: '', status: '', note: '' }
}

export class Scene {
  b: Battle
  f: Field
  enemies: Enemy[]
  alive: Actor[]
  front: Actor[]
  back: Actor[]
  phase: string
  constructor(readonly s: GameState) {
    this.b = s.battle!
    this.f = this.b.field!
    this.enemies = this.b.enemies
    const order = battleOrder(s)
    this.alive = order.filter((p) => p.hp > 0)
    this.front = order.slice(0, frontCount(order.length)).filter((p) => p.hp > 0)
    this.back = order.slice(frontCount(order.length)).filter((p) => p.hp > 0)
    this.phase = threatAt(this.f.id, this.b.round, this.f.progress === 2)
  }
  // 人物目标按当前阵型选取，操作物和天气预告单独显示。
  mark(e: Enemy, intent: string, target: string | Actor, charge = false) {
    e.intent = intent
    e.charge = charge
    if (typeof target === 'string') {
      e.target = 'all'
      e.aimName = target
    } else {
      e.target = target.id
      delete e.aimName
    }
  }
  pick(row = this.front, index = this.b.round - 1) {
    const candidates = row.length ? row : this.alive
    return candidates[index % candidates.length]
  }
  describe(status: string, hint: string, threat: string = this.phase) {
    this.f.threat = threat
    this.f.status = status
    this.b.hint = hint
  }
}

export class Round extends Scene {
  constructor(
    s: GameState,
    readonly moves: Move[],
    readonly events: BattleEvent[],
    readonly strike: (e: Enemy, skill: string, victims?: Actor[]) => void
  ) {
    super(s)
    this.f.note = ''
  }
  action(...ids: string[]) {
    return this.moves.find((m) => ids.includes(m.skill))
  }
  hit(e: Enemy) {
    return this.events.some((ev) => ev.target === e.id && ev.hp < 0)
  }
  note(skill: string, text: string, e = this.enemies[0], guarded = false) {
    this.f.note += (this.f.note ? '　' : '') + text
    // 同一记攻击或操作的后果随原动作播放，不能把命中与判定各演一遍。
    const result = this.events.find((ev) => ev.skill === skill)
    if (result) result.text += '　' + text
    else this.events.push({ actor: e.id, target: e.id, kind: 'miss', skill, hp: 0, mp: 0, text, guarded })
  }
  blocked(skill: string, e = this.enemies[0]) {
    this.note(skill, this.phase + '被挡住了。', e, true)
  }
  miss(skill: string, text: string, e = this.enemies[0]) {
    this.f.misses++
    this.note(skill, text + '（' + this.f.misses + '/' + this.f.limit + '）', e)
  }
}
